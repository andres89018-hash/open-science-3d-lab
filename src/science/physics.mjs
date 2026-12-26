/** Pure 3D Wave Interference & Keplerian Gravitation / Orbital Mechanics models. */

export const DEFAULT_WAVE_PARAMS = Object.freeze({
  frequency: 1.6,
  amplitude: 0.95,
  phaseOffset: 0.0,
  sourceSeparation: 4.2,
  waveSpeedMs: 3.2,
});

export function wavelengthMeters(waveSpeedMs, freqHz) {
  const f = Math.max(0.01, Number(freqHz) || 1);
  const v = Math.max(0.01, Number(waveSpeedMs) || DEFAULT_WAVE_PARAMS.waveSpeedMs);
  return Math.round((v / f) * 100) / 100;
}

export function waveHeightAt(x, z, timeSec, params = DEFAULT_WAVE_PARAMS) {
  const freq = Number(params.frequency) || DEFAULT_WAVE_PARAMS.frequency;
  const amp = Number(params.amplitude) || DEFAULT_WAVE_PARAMS.amplitude;
  const phase = Number(params.phaseOffset) || 0;
  const halfSep = (Number(params.sourceSeparation) || DEFAULT_WAVE_PARAMS.sourceSeparation) / 2;

  const r1 = Math.hypot(x + halfSep, z);
  const r2 = Math.hypot(x - halfSep, z);
  const k = freq * 1.15;
  const omega = freq * 2.4;

  const w1 = Math.sin(k * r1 - omega * timeSec) / (1 + 0.14 * r1);
  const w2 = Math.sin(k * r2 - omega * timeSec + phase) / (1 + 0.14 * r2);
  return amp * (w1 + w2);
}

export function interferenceType(phaseOffsetRad) {
  const norm = Math.abs(Math.cos(phaseOffsetRad / 2));
  if (norm >= 0.85) return { id: 'constructive', labelEs: 'Constructiva (en fase)', factor: norm };
  if (norm <= 0.25) return { id: 'destructive', labelEs: 'Destructiva (en contrafase)', factor: norm };
  return { id: 'partial', labelEs: 'Interferencia parcial', factor: norm };
}

// ─── Keplerian Gravitation & Orbits ───────────────────────────────────────────

/** Computes circular velocity, escape velocity, specific energy & orbital regime. */
export function orbitalMetrics(gm, r0, v0) {
  const mu = Math.max(0.1, Number(gm) || 25);
  const r = Math.max(0.5, Number(r0) || 6);
  const v = Math.max(0, Number(v0) || 0);

  const vCircular = Math.sqrt(mu / r);
  const vEscape = Math.sqrt((2 * mu) / r);
  const specificEnergy = 0.5 * v * v - mu / r;
  const ratio = v / vCircular;

  let regime = 'elliptical';
  let labelEs = 'Órbita elíptica';
  if (v >= vEscape * 0.995) {
    regime = 'escape';
    labelEs = 'Trayectoria de escape (hiperbólica)';
  } else if (Math.abs(ratio - 1) <= 0.06) {
    regime = 'circular';
    labelEs = 'Órbita circular estable';
  }

  return {
    vCircular: Math.round(vCircular * 100) / 100,
    vEscape: Math.round(vEscape * 100) / 100,
    specificEnergy: Math.round(specificEnergy * 100) / 100,
    regime,
    labelEs,
  };
}

/** Specific mechanical energy E = 0.5*v^2 - GM/r for numerical conservation checks. */
export function specificMechanicalEnergy(pos, vel, gm) {
  const r = Math.max(0.85, Math.hypot(pos.x, pos.y, pos.z));
  const v2 = vel.x * vel.x + vel.y * vel.y + vel.z * vel.z;
  return 0.5 * v2 - gm / r;
}

/** Symplectic semi-implicit Euler step for 2D/3D central-force gravity with max dt guard. */
export function stepKeplerOrbit(pos, vel, gm, dt) {
  const safeDt = Math.max(0, Math.min(0.05, Number(dt) || 0));
  const r2 = pos.x * pos.x + pos.y * pos.y + pos.z * pos.z;
  const r = Math.max(0.85, Math.sqrt(r2));
  const accelMag = -gm / (r * r * r);
  const vx = vel.x + accelMag * pos.x * safeDt;
  const vy = vel.y + accelMag * pos.y * safeDt;
  const vz = vel.z + accelMag * pos.z * safeDt;
  return {
    pos: { x: pos.x + vx * safeDt, y: pos.y + vy * safeDt, z: pos.z + vz * safeDt },
    vel: { x: vx, y: vy, z: vz },
  };
}
