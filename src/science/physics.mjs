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

/**
 * 2nd-order symplectic Velocity Verlet step for 3D Newtonian central gravity.
 * Conserves specific mechanical energy to O(dt^2) and angular momentum L = r x v to machine precision.
 */
export function stepKeplerVerlet(pos, vel, gm, dt) {
  const mu = Number(gm);
  if (!Number.isFinite(mu) || mu <= 0) {
    throw new Error('El parametro gravitacional gm (GM) debe ser > 0.');
  }
  const safeDt = Math.max(0, Math.min(0.25, Number(dt) || 0));

  const r0 = Math.max(1e-6, Math.hypot(pos.x, pos.y, pos.z));
  const invR0Cubed = -mu / (r0 * r0 * r0);
  const ax0 = invR0Cubed * pos.x;
  const ay0 = invR0Cubed * pos.y;
  const az0 = invR0Cubed * pos.z;

  const hdt = 0.5 * safeDt;
  const vhx = vel.x + ax0 * hdt;
  const vhy = vel.y + ay0 * hdt;
  const vhz = vel.z + az0 * hdt;

  const x1 = pos.x + vhx * safeDt;
  const y1 = pos.y + vhy * safeDt;
  const z1 = pos.z + vhz * safeDt;

  const r1 = Math.max(1e-6, Math.hypot(x1, y1, z1));
  const invR1Cubed = -mu / (r1 * r1 * r1);
  const ax1 = invR1Cubed * x1;
  const ay1 = invR1Cubed * y1;
  const az1 = invR1Cubed * z1;

  return {
    pos: { x: x1, y: y1, z: z1 },
    vel: {
      x: vhx + ax1 * hdt,
      y: vhy + ay1 * hdt,
      z: vhz + az1 * hdt,
    },
  };
}

/**
 * Analytical 3D conic orbital elements from state vectors (pos, vel) and GM:
 * - angularMomentumMag: |L| = |r x v|
 * - eccentricity: |e| = |(v x L)/GM - r/|r||
 * - semiMajorAxis: a = -GM / (2 * eps)
 * - periapsis: r_p = L^2 / (GM * (1 + e))
 * - apoapsis: r_a = a * (1 + e) for bound orbits (Infinity for escape)
 * - orbitalPeriod: T = 2 * pi * sqrt(a^3 / GM) verifying Kepler's 3rd Law T^2 / a^3 = 4*pi^2 / GM
 */
export function orbitalElements3D(pos, vel, gm) {
  const mu = Number(gm);
  if (!Number.isFinite(mu) || mu <= 0) {
    throw new Error('El parametro gravitacional gm (GM) debe ser > 0.');
  }
  const r = Math.hypot(pos.x, pos.y, pos.z);
  if (!Number.isFinite(r) || r <= 0) {
    throw new Error('El vector posicion debe tener radio |r| > 0.');
  }

  const v2 = vel.x * vel.x + vel.y * vel.y + vel.z * vel.z;
  const rDotV = pos.x * vel.x + pos.y * vel.y + pos.z * vel.z;

  // Specific angular momentum h = r x v
  const hx = pos.y * vel.z - pos.z * vel.y;
  const hy = pos.z * vel.x - pos.x * vel.z;
  const hz = pos.x * vel.y - pos.y * vel.x;
  const h2 = hx * hx + hy * hy + hz * hz;
  const angularMomentumMag = Math.sqrt(h2);

  // Eccentricity vector e = ((v^2 - mu/r)*r - (r.v)*v) / mu
  const coeffR = v2 - mu / r;
  const ex = (coeffR * pos.x - rDotV * vel.x) / mu;
  const ey = (coeffR * pos.y - rDotV * vel.y) / mu;
  const ez = (coeffR * pos.z - rDotV * vel.z) / mu;
  const eccentricity = Math.hypot(ex, ey, ez);

  const specificEnergy = 0.5 * v2 - mu / r;
  const isParabolic = Math.abs(specificEnergy) <= 1e-12;
  const semiMajorAxis = isParabolic ? Infinity : -mu / (2 * specificEnergy);
  const periapsis = h2 / (mu * (1 + eccentricity));

  const isBound = specificEnergy < -1e-12 && eccentricity < 1;
  const apoapsis = isBound ? semiMajorAxis * (1 + eccentricity) : Infinity;
  const orbitalPeriod = isBound ? 2 * Math.PI * Math.sqrt((semiMajorAxis ** 3) / mu) : Infinity;

  return {
    angularMomentumMag,
    eccentricity,
    semiMajorAxis,
    periapsis,
    apoapsis,
    orbitalPeriod,
  };
}
