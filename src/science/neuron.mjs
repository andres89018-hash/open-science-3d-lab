/** Pure neurophysiology model: action potential waveform, phases & myelination conduction speed. */

export const MEMBRANE = Object.freeze({
  RESTING_MV: -70,
  THRESHOLD_MV: -55,
  PEAK_MV: 40,
  HYPERPOLARIZATION_MV: -80,
});

export const CONDUCTION_MS = Object.freeze({
  MYELINATED: 95,      // m/s (saltatory conduction across Nodes of Ranvier)
  DEMYELINATED: 12,    // m/s (slow continuous conduction with signal attenuation)
});

/**
 * Computes membrane potential (mV) for a normalized action potential phase t in [0, 1].
 * 0.00 - 0.12: Resting -> Threshold (-70 -> -55 mV)
 * 0.12 - 0.34: Depolarization (-55 -> +40 mV, Na+ influx)
 * 0.34 - 0.62: Repolarization (+40 -> -70 mV, K+ efflux)
 * 0.62 - 0.82: Hyperpolarization (-70 -> -80 mV, refractory undershoot)
 * 0.82 - 1.00: Recovery (-80 -> -70 mV, Na+/K+ ATPase)
 */
export function membranePotentialMv(t, demyelinated = false) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  const peak = demyelinated ? 18 : MEMBRANE.PEAK_MV;

  if (x <= 0.12) {
    const u = x / 0.12;
    return MEMBRANE.RESTING_MV + (MEMBRANE.THRESHOLD_MV - MEMBRANE.RESTING_MV) * u;
  }
  if (x <= 0.34) {
    const u = (x - 0.12) / 0.22;
    const eased = 1 - (1 - u) ** 2;
    return MEMBRANE.THRESHOLD_MV + (peak - MEMBRANE.THRESHOLD_MV) * eased;
  }
  if (x <= 0.62) {
    const u = (x - 0.34) / 0.28;
    return peak + (MEMBRANE.RESTING_MV - peak) * u;
  }
  if (x <= 0.82) {
    const u = (x - 0.62) / 0.2;
    const dip = Math.sin(u * Math.PI);
    return MEMBRANE.RESTING_MV + (MEMBRANE.HYPERPOLARIZATION_MV - MEMBRANE.RESTING_MV) * dip;
  }
  return MEMBRANE.RESTING_MV;
}

export function classifyPhase(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  if (x <= 0.02 || x >= 0.96) return { id: 'resting', labelEs: 'Reposo (-70 mV)', ionEs: 'Bomba Na+/K+ estable' };
  if (x <= 0.12) return { id: 'threshold', labelEs: 'Umbral (-55 mV)', ionEs: 'Apertura inicial de canales Na+' };
  if (x <= 0.34) return { id: 'depolarization', labelEs: 'Despolarización (+40 mV)', ionEs: 'Entrada masiva de Na+' };
  if (x <= 0.62) return { id: 'repolarization', labelEs: 'Repolarización', ionEs: 'Salida de K+ restaura polaridad' };
  return { id: 'hyperpolarization', labelEs: 'Hiperpolarización (-80 mV)', ionEs: 'Período refractario' };
}

export function conductionMetrics(demyelinated = false) {
  const speedMs = demyelinated ? CONDUCTION_MS.DEMYELINATED : CONDUCTION_MS.MYELINATED;
  const attenuation = demyelinated ? 0.55 : 0.0;
  const modeEs = demyelinated ? 'Conducción continua lenta (desmielinizada)' : 'Conducción saltatoria (Nodos de Ranvier)';
  return { speedMs, attenuation, modeEs };
}

// ─── Biophysical Electrophysiology (Nernst, GHK & Ion Channel Pharmacology) ───

const R_GAS = 8.314462618; // J / (mol * K)
const FARADAY = 96485.33212; // C / mol

/**
 * Exact Nernst equilibrium potential (mV):
 * E = (R * T / (z * F)) * ln([out] / [in]) * 1000
 */
export function nernstPotentialMv({ z, concOutMm, concInMm, tempK = 310.15 } = {}) {
  const valence = Number(z);
  const outMm = Number(concOutMm);
  const inMm = Number(concInMm);
  const T = Number(tempK);

  if (!Number.isFinite(valence) || valence === 0) {
    throw new Error('La valencia ionica z debe ser un numero finito distinto de cero.');
  }
  if (!Number.isFinite(outMm) || outMm <= 0 || !Number.isFinite(inMm) || inMm <= 0) {
    throw new Error('Las concentraciones concOutMm y concInMm deben ser > 0.');
  }
  if (!Number.isFinite(T) || T <= 0) {
    throw new Error('La temperatura tempK debe ser > 0 K.');
  }

  return ((R_GAS * T) / (valence * FARADAY)) * Math.log(outMm / inMm) * 1000;
}

/**
 * Full Goldman-Hodgkin-Katz (GHK) steady-state membrane potential (mV)
 * for monovalent physiological ions K+, Na+, and Cl- (valence -1 inverts [in]/[out]).
 */
export function goldmanHodgkinKatzMv({
  pK = 1.0,
  pNa = 0.04,
  pCl = 0.45,
  kOut = 4,
  kIn = 140,
  naOut = 145,
  naIn = 12,
  clOut = 110,
  clIn = 10,
  tempK = 310.15,
} = {}) {
  const PK = Number(pK);
  const PNa = Number(pNa);
  const PCl = Number(pCl);
  const Ko = Number(kOut);
  const Ki = Number(kIn);
  const Nao = Number(naOut);
  const Nai = Number(naIn);
  const Clo = Number(clOut);
  const Cli = Number(clIn);
  const T = Number(tempK);

  if ([PK, PNa, PCl].some((p) => !Number.isFinite(p) || p < 0) || PK + PNa + PCl <= 0) {
    throw new Error('Las permeabilidades pK, pNa y pCl deben ser >= 0 y al menos una > 0.');
  }
  if ([Ko, Ki, Nao, Nai, Clo, Cli].some((c) => !Number.isFinite(c) || c <= 0)) {
    throw new Error('Todas las concentraciones ionicas (mM) deben ser > 0.');
  }
  if (!Number.isFinite(T) || T <= 0) {
    throw new Error('La temperatura tempK debe ser > 0 K.');
  }

  const numerator = PK * Ko + PNa * Nao + PCl * Cli;
  const denominator = PK * Ki + PNa * Nai + PCl * Clo;
  return ((R_GAS * T) / FARADAY) * Math.log(numerator / denominator) * 1000;
}

/**
 * Simulates pharmacological ion-channel blockade on the action potential waveform:
 * - TTX (Tetrodotoxin): blocks voltage-gated Na+ channels, attenuating or abolishing depolarization spike.
 * - TEA (Tetraethylammonium): blocks delayed-rectifier K+ channels, prolonging repolarization plateau & suppressing undershoot.
 */
export function simulateChannelBlockers(t, { ttxBlock = 0, teaBlock = 0, demyelinated = false } = {}) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  const ttx = Math.max(0, Math.min(1, Number(ttxBlock) || 0));
  const tea = Math.max(0, Math.min(1, Number(teaBlock) || 0));

  const naDrive = 1 - ttx;
  const kDrive = 1 - tea;

  const gNaBase = x > 0.05 && x < 0.5 ? Math.sin(((x - 0.05) / 0.45) * Math.PI) ** 2 : 0;
  const gKBase = x > 0.28 && x < 0.9 ? Math.sin(((x - 0.28) / 0.62) * Math.PI) ** 2 : 0;
  const gNaNorm = gNaBase * naDrive;
  const gKNorm = gKBase * kDrive;

  const basePeak = demyelinated ? 18 : MEMBRANE.PEAK_MV;
  const thresholdMv = MEMBRANE.RESTING_MV + (MEMBRANE.THRESHOLD_MV - MEMBRANE.RESTING_MV) * (1 - 0.45 * ttx);
  const effectivePeak = thresholdMv + (basePeak - thresholdMv) * (naDrive ** 1.3);
  const repolEnd = 0.62 + 0.32 * tea;
  const hyperEnd = Math.min(0.98, repolEnd + 0.2 * (1 - 0.8 * tea));

  let voltageMv = MEMBRANE.RESTING_MV;
  if (x <= 0.12) {
    const u = x / 0.12;
    voltageMv = MEMBRANE.RESTING_MV + (thresholdMv - MEMBRANE.RESTING_MV) * u;
  } else if (x <= 0.34) {
    const u = (x - 0.12) / 0.22;
    const eased = 1 - (1 - u) ** 2;
    voltageMv = thresholdMv + (effectivePeak - thresholdMv) * eased;
  } else if (x <= repolEnd) {
    const u = (x - 0.34) / (repolEnd - 0.34);
    const plateauU = u ** (1 + 1.5 * tea);
    voltageMv = effectivePeak + (MEMBRANE.RESTING_MV - effectivePeak) * plateauU;
  } else if (x <= hyperEnd) {
    const u = (x - repolEnd) / Math.max(1e-6, hyperEnd - repolEnd);
    const dip = Math.sin(u * Math.PI) * kDrive * naDrive;
    voltageMv = MEMBRANE.RESTING_MV + (MEMBRANE.HYPERPOLARIZATION_MV - MEMBRANE.RESTING_MV) * dip;
  }

  let blockedStatusEs = 'Control fisiológico (canales Na+ y K+ intactos)';
  if (ttx > 0 && tea > 0) {
    blockedStatusEs = 'Bloqueo dual TTX + TEA (espiga Na+ atenuada y meseta K+ prolongada)';
  } else if (ttx >= 0.75) {
    blockedStatusEs = 'Bloqueo TTX severo: canales Na+ cerrados (fallo de espiga)';
  } else if (ttx > 0) {
    blockedStatusEs = 'TTX parcial: conductancia Na+ reducida (pico atenuado)';
  } else if (tea >= 0.75) {
    blockedStatusEs = 'Bloqueo TEA severo: canales K+ cerrados (meseta prolongada)';
  } else if (tea > 0) {
    blockedStatusEs = 'TEA parcial: salida de K+ lenta (repolarización prolongada)';
  } else if (demyelinated) {
    blockedStatusEs = 'Sin fármacos · Axón desmielinizado (conducción continua lenta)';
  }

  return { voltageMv, gNaNorm, gKNorm, blockedStatusEs };
}
