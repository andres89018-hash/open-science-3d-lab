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
