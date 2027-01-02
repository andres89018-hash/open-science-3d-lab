/**
 * Pure Ideal Gas Law (PV = nRT) and Kinetic Molecular Theory model
 * for high-school chemistry and physics (0 external dependencies).
 */

/** Ideal gas constant in L*atm / (mol*K). */
export const R_LATM = 0.082057;

/** Ideal gas constant in SI units: J / (mol*K). */
export const R_SI = 8.31446;

const KPA_PER_ATM = 101.325;
const KELVIN_OFFSET = 273.15;
const HIGH_PRESSURE_ATM = 4.5;

/**
 * Frozen catalog of supported ideal gas species.
 * @type {Readonly<Record<string, Readonly<{
 *   id: string,
 *   nameEs: string,
 *   molarMassG: number,
 *   colorHex: string,
 *   radiusScale: number
 * }>>>}
 */
export const GAS_SPECIES = Object.freeze({
  HE: Object.freeze({
    id: 'HE',
    nameEs: 'Helio',
    molarMassG: 4.00,
    colorHex: '#38bdf8',
    radiusScale: 0.72,
  }),
  N2: Object.freeze({
    id: 'N2',
    nameEs: 'Nitrógeno',
    molarMassG: 28.01,
    colorHex: '#3b82f6',
    radiusScale: 1.0,
  }),
  O2: Object.freeze({
    id: 'O2',
    nameEs: 'Oxígeno',
    molarMassG: 32.00,
    colorHex: '#ef4444',
    radiusScale: 0.96,
  }),
  CO2: Object.freeze({
    id: 'CO2',
    nameEs: 'Dióxido de carbono',
    molarMassG: 44.01,
    colorHex: '#94a3b8',
    radiusScale: 1.25,
  }),
});

const REF_COLLISION_FACTOR =
  (1.0 / 24.6) * Math.sqrt((3 * R_SI * 300) / (GAS_SPECIES.N2.molarMassG / 1000));

function assertPositiveFinite(value, label) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`${label} debe ser un numero finito > 0 (recibido: ${value}).`);
  }
  return num;
}

function resolveGasSpecies(gasId) {
  const key = String(gasId ?? '').trim().toUpperCase();
  const species = GAS_SPECIES[key];
  if (!species) {
    const valid = Object.keys(GAS_SPECIES).join(', ');
    throw new Error(`Especie gaseosa desconocida: "${gasId}". Opciones validas: ${valid}.`);
  }
  return species;
}

/**
 * Computes thermodynamic state and kinetic molecular properties for an ideal gas.
 * @param {object} [params]
 * @param {number} [params.moles=1.0]
 * @param {number} [params.temperatureK=300]
 * @param {number} [params.volumeL=24.6]
 * @param {string} [params.gasId='N2']
 */
export function computeIdealGasState({
  moles = 1.0,
  temperatureK = 300,
  volumeL = 24.6,
  gasId = 'N2',
} = {}) {
  const n = assertPositiveFinite(moles, 'moles');
  const tempK = assertPositiveFinite(temperatureK, 'temperatureK');
  const volL = assertPositiveFinite(volumeL, 'volumeL');
  const species = resolveGasSpecies(gasId);

  const pressureAtm = (n * R_LATM * tempK) / volL;
  const pressureKpa = pressureAtm * KPA_PER_ATM;
  const temperatureC = tempK - KELVIN_OFFSET;
  const densityGL = (n * species.molarMassG) / volL;
  const vRmsMs = Math.sqrt((3 * R_SI * tempK) / (species.molarMassG / 1000));
  const avgKineticKjMol = (1.5 * R_SI * tempK) / 1000;
  const collisionRateIndex = ((n / volL) * vRmsMs) / REF_COLLISION_FACTOR;

  const safetyWarning =
    pressureAtm > HIGH_PRESSURE_ATM
      ? 'Advertencia: alta presion (> 4.5 atm), riesgo de sobrepresion en el recipiente.'
      : null;

  return {
    gasId: species.id,
    gas: species,
    moles: n,
    temperatureK: tempK,
    temperatureC,
    volumeL: volL,
    pressureAtm,
    pressureKpa,
    densityGL,
    vRmsMs,
    avgKineticKjMol,
    collisionRateIndex,
    safetyWarning,
  };
}

/**
 * Generates Boyle's Law isotherm curve points { volumeL, pressureAtm } at constant T and n.
 * @param {object} [params]
 * @param {number} [params.moles=1.0]
 * @param {number} [params.temperatureK=300]
 * @param {number} [params.minVolL=5]
 * @param {number} [params.maxVolL=50]
 * @param {number} [params.steps=25]
 * @returns {Array<{ volumeL: number, pressureAtm: number }>}
 */
export function buildIsothermCurve({
  moles = 1.0,
  temperatureK = 300,
  minVolL = 5,
  maxVolL = 50,
  steps = 25,
} = {}) {
  const n = assertPositiveFinite(moles, 'moles');
  const tempK = assertPositiveFinite(temperatureK, 'temperatureK');
  const vMin = assertPositiveFinite(minVolL, 'minVolL');
  const vMax = assertPositiveFinite(maxVolL, 'maxVolL');

  if (vMax <= vMin) {
    throw new Error(`maxVolL (${vMax}) debe ser mayor que minVolL (${vMin}).`);
  }

  const count = Number(steps);
  if (!Number.isInteger(count) || count < 2) {
    throw new Error(`steps debe ser un entero >= 2 (recibido: ${steps}).`);
  }

  const nRT = n * R_LATM * tempK;
  const points = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const volumeL = vMin + t * (vMax - vMin);
    points.push({
      volumeL,
      pressureAtm: nRT / volumeL,
    });
  }
  return points;
}
