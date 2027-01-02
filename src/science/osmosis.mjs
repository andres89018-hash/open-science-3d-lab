/**
 * @fileoverview Pure deterministic model for module 1E: Osmosis, Tonicity,
 * and Plasma Membrane dynamics (high-school / 1st-year university level).
 * Implements van 't Hoff osmotic pressure, animal vs. plant cell volume
 * constraints, turgor pressure, and exponential approach to equilibrium.
 * Zero external dependencies.
 */

const GAS_CONSTANT_ATM = 0.082057; // L * atm / (mol * K)
const ATM_TO_MPA = 0.101325;

/**
 * Frozen cell presets for animal (erythrocyte) and plant cells.
 */
export const OSMOSIS_CELL_PRESETS = Object.freeze({
  eritrocito: Object.freeze({
    id: 'eritrocito',
    nameEs: 'Eritrocito (globulo rojo humano)',
    hasCellWall: false,
    defaultIntOsmolarityMosm: 300,
    lysisVolumeRatio: 1.45,
    crenationVolumeRatio: 0.72,
    plasmolysisVolumeRatio: null,
    minVolumeRatio: 0.45,
    maxVolumeRatio: 1.55,
  }),
  vegetal: Object.freeze({
    id: 'vegetal',
    nameEs: 'Celula vegetal (con pared rigida)',
    hasCellWall: true,
    defaultIntOsmolarityMosm: 300,
    lysisVolumeRatio: null,
    crenationVolumeRatio: null,
    plasmolysisVolumeRatio: 0.78,
    minVolumeRatio: 0.45,
    maxVolumeRatio: 1.12,
  }),
});

/**
 * Frozen solute presets with van 't Hoff dissociation factors.
 * `iReal` accounts for ionic pairing in non-ideal dilute solutions;
 * `iIdeal` is the theoretical stoichiometric particle count.
 */
export const SOLUTE_PRESETS = Object.freeze({
  NaCl: Object.freeze({
    id: 'NaCl',
    nameEs: 'Cloruro de sodio (NaCl)',
    iReal: 1.85,
    iIdeal: 2.0,
  }),
  Glucosa: Object.freeze({
    id: 'Glucosa',
    nameEs: 'Glucosa (C6H12O6)',
    iReal: 1.0,
    iIdeal: 1.0,
  }),
  CaCl2: Object.freeze({
    id: 'CaCl2',
    nameEs: 'Cloruro de calcio (CaCl2)',
    iReal: 2.6,
    iIdeal: 3.0,
  }),
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, decimals = 4) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes the equilibrium osmotic state for a given cell and external medium.
 *
 * Sign convention:
 * - `deltaPiAtm = intPiAtm - extPiAtm`
 * - Positive `deltaPiAtm` means higher internal osmotic pressure (hypotonic
 *   exterior), so net water flows INTO the cell (`'ENTRANDO'`).
 * - Negative `deltaPiAtm` means higher external osmotic pressure (hypertonic
 *   exterior), so net water flows OUT of the cell (`'SALIENDO'`).
 *
 * @param {object} [params]
 * @param {'eritrocito' | 'vegetal'} [params.cellType='eritrocito']
 * @param {'NaCl' | 'Glucosa' | 'CaCl2'} [params.soluteId='NaCl']
 * @param {number} [params.extConcentrationM=0.15] External solute molarity (mol/L).
 * @param {number} [params.intOsmolarityMosm=300] Internal cell osmolarity (mOsm/L).
 * @param {number} [params.temperatureK=310.15] Absolute temperature (K).
 * @param {boolean} [params.useIdealVanTHoff=false] Use ideal stoichiometric `i`.
 */
export function computeOsmosisState({
  cellType = 'eritrocito',
  soluteId = 'NaCl',
  extConcentrationM = 0.15,
  intOsmolarityMosm = 300,
  temperatureK = 310.15,
  useIdealVanTHoff = false,
} = {}) {
  const cell = OSMOSIS_CELL_PRESETS[cellType];
  if (!cell) {
    throw new RangeError(`Tipo de celula desconocido: ${cellType}`);
  }
  const solute = SOLUTE_PRESETS[soluteId];
  if (!solute) {
    throw new RangeError(`Soluto desconocido: ${soluteId}`);
  }

  const safeExtM = Math.max(0, Number(extConcentrationM) || 0);
  const safeIntMosm = Math.max(1, Number(intOsmolarityMosm) || cell.defaultIntOsmolarityMosm);
  const safeTempK = Math.max(1, Number(temperatureK) || 310.15);

  const iFactor = useIdealVanTHoff ? solute.iIdeal : solute.iReal;
  const extOsmolarityMosm = safeExtM * 1000 * iFactor;

  // van 't Hoff: Pi (atm) = (Osm / 1000) * R * T
  const extPiAtm = (extOsmolarityMosm / 1000) * GAS_CONSTANT_ATM * safeTempK;
  const intPiAtm = (safeIntMosm / 1000) * GAS_CONSTANT_ATM * safeTempK;
  const deltaPiAtm = intPiAtm - extPiAtm;
  const deltaPiMpa = deltaPiAtm * ATM_TO_MPA;

  const osmRatio = extOsmolarityMosm / safeIntMosm;

  let tonicity;
  let waterFlowDirection;
  if (osmRatio < 0.93) {
    tonicity = 'HIPOTONICO';
    waterFlowDirection = 'ENTRANDO';
  } else if (osmRatio > 1.07) {
    tonicity = 'HIPERTONICO';
    waterFlowDirection = 'SALIENDO';
  } else {
    tonicity = 'ISOTONICO';
    waterFlowDirection = 'EQUILIBRIO';
  }

  // Boyle-van 't Hoff ideal volume ratio (V_eq / V_0 = Osm_int / Osm_ext)
  const rawVolumeRatio = extOsmolarityMosm <= 1e-6
    ? Number.POSITIVE_INFINITY
    : safeIntMosm / extOsmolarityMosm;

  let volumeRatio;
  let turgorPressureMpa = 0;
  let cellState;

  if (cell.hasCellWall) {
    if (tonicity === 'HIPOTONICO') {
      // Rigid cell wall limits swelling and converts excess osmotic pressure into turgor.
      const swellingFraction = clamp((safeIntMosm - extOsmolarityMosm) / safeIntMosm, 0, 1);
      volumeRatio = clamp(1 + swellingFraction * (cell.maxVolumeRatio - 1), 1, cell.maxVolumeRatio);
      turgorPressureMpa = Math.max(0, deltaPiMpa);
      cellState = 'TURGENTE';
    } else if (tonicity === 'ISOTONICO') {
      volumeRatio = clamp(rawVolumeRatio, 0.95, 1.05);
      turgorPressureMpa = 0;
      cellState = 'NORMAL';
    } else {
      volumeRatio = clamp(rawVolumeRatio, cell.minVolumeRatio, 1);
      turgorPressureMpa = 0;
      cellState = volumeRatio < cell.plasmolysisVolumeRatio ? 'PLASMOLISIS' : 'NORMAL';
    }
  } else {
    // Animal cell without cell wall: swells until lysis or shrinks into crenation.
    volumeRatio = clamp(rawVolumeRatio, cell.minVolumeRatio, cell.maxVolumeRatio);
    turgorPressureMpa = 0;
    if (volumeRatio > cell.lysisVolumeRatio) {
      cellState = 'LISIS_HEMOLISIS';
    } else if (volumeRatio < cell.crenationVolumeRatio) {
      cellState = 'CRENACION';
    } else {
      cellState = 'NORMAL';
    }
  }

  const extWaterPotentialMpa = -extPiAtm * ATM_TO_MPA;
  const intWaterPotentialMpa = -intPiAtm * ATM_TO_MPA + turgorPressureMpa;

  return {
    cellType: cell.id,
    soluteId: solute.id,
    iFactor,
    useIdealVanTHoff: Boolean(useIdealVanTHoff),
    extConcentrationM: round(safeExtM, 4),
    intOsmolarityMosm: round(safeIntMosm, 2),
    extOsmolarityMosm: round(extOsmolarityMosm, 2),
    temperatureK: round(safeTempK, 2),
    extPiAtm: round(extPiAtm, 4),
    intPiAtm: round(intPiAtm, 4),
    deltaPiAtm: round(deltaPiAtm, 4),
    deltaPiMpa: round(deltaPiMpa, 4),
    extWaterPotentialMpa: round(extWaterPotentialMpa, 4),
    intWaterPotentialMpa: round(intWaterPotentialMpa, 4),
    turgorPressureMpa: round(turgorPressureMpa, 4),
    tonicity,
    waterFlowDirection,
    volumeRatio: round(volumeRatio, 4),
    cellState,
  };
}

/**
 * Generates an exponential approach time course from V/V0 = 1.0 toward
 * equilibrium so 2D charts and 3D cell animations stay smooth.
 *
 * @param {object} [params] Parameters passed to `computeOsmosisState`.
 * @param {number} [durationS=60] Total simulation time in seconds.
 * @param {number} [steps=25] Number of intervals (returns `steps + 1` points).
 * @returns {Array<{ t: number, volumeRatio: number, netFlux: number }>}
 */
export function buildOsmosisTimeCourse(params = {}, durationS = 60, steps = 25) {
  const safeDuration = Math.max(1, Number(durationS) || 60);
  const safeSteps = Math.max(1, Math.round(Number(steps) || 25));
  const target = computeOsmosisState(params);

  // Choose time constant so equilibrium is ~97% reached by the end of the window.
  const tau = safeDuration / 3.5;
  const deltaV = target.volumeRatio - 1;
  const points = [];

  for (let idx = 0; idx <= safeSteps; idx += 1) {
    const t = (safeDuration * idx) / safeSteps;
    const decay = Math.exp(-t / tau);
    const volumeRatio = 1 + deltaV * (1 - decay);
    // d(V/V0)/dt = (deltaV / tau) * exp(-t / tau)
    const netFlux = (deltaV / tau) * decay;

    points.push({
      t: round(t, 2),
      volumeRatio: round(volumeRatio, 4),
      netFlux: round(netFlux, 5),
    });
  }

  return points;
}
