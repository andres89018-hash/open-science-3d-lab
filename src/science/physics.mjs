/** Pure 3D wave interference & harmonic superposition model for Physics Lab. */

export const DEFAULT_WAVE_PARAMS = Object.freeze({
  frequency: 1.6,
  amplitude: 0.95,
  phaseOffset: 0.0,
  sourceSeparation: 4.2,
});

/**
 * Superposition height y(x, z, t) of two coherent circular wave sources at (-d/2, 0) and (+d/2, 0).
 */
export function waveHeightAt(x, z, timeSec, params = DEFAULT_WAVE_PARAMS) {
  const freq = Number(params.frequency) || DEFAULT_WAVE_PARAMS.frequency;
  const amp = Number(params.amplitude) || DEFAULT_WAVE_PARAMS.amplitude;
  const phase = Number(params.phaseOffset) || 0;
  const halfSep = (Number(params.sourceSeparation) || DEFAULT_WAVE_PARAMS.sourceSeparation) / 2;

  const r1 = Math.hypot(x + halfSep, z);
  const r2 = Math.hypot(x - halfSep, z);
  const k = freq * 1.15;
  const omega = freq * 2.4;

  const atten1 = 1 / (1 + 0.14 * r1);
  const atten2 = 1 / (1 + 0.14 * r2);

  const w1 = Math.sin(k * r1 - omega * timeSec) * atten1;
  const w2 = Math.sin(k * r2 - omega * timeSec + phase) * atten2;
  return amp * (w1 + w2);
}

/** Classifies interference regime at the midpoint (x = 0, z = 0) based on phaseOffset (radians). */
export function interferenceType(phaseOffsetRad) {
  const norm = Math.abs(Math.cos(phaseOffsetRad / 2));
  if (norm >= 0.85) {
    return { id: 'constructive', labelEs: 'Constructiva (en fase)', factor: norm };
  }
  if (norm <= 0.25) {
    return { id: 'destructive', labelEs: 'Destructiva (en contrafase)', factor: norm };
  }
  return { id: 'partial', labelEs: 'Interferencia parcial', factor: norm };
}
