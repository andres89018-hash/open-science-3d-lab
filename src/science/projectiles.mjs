/**
 * @fileoverview Pure 2D/3D projectile kinematics and mechanical energy conservation
 * models for high-school physics (Fisica de Bachillerato).
 * Zero external dependencies.
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const ENERGY_SCALE = 1e6;
const ENERGY_STEP = 1 / ENERGY_SCALE;
const KINEMATIC_SCALE = 1e12;

/**
 * Frozen preset map of planetary gravity worlds and sky backdrop colors.
 * @type {Readonly<Record<'TIERRA' | 'LUNA' | 'MARTE', Readonly<{
 *   id: 'TIERRA' | 'LUNA' | 'MARTE',
 *   nameEs: string,
 *   g: number,
 *   skyHex: string
 * }>>>}
 */
export const GRAVITY_WORLDS = Object.freeze({
  TIERRA: Object.freeze({
    id: 'TIERRA',
    nameEs: 'Tierra (9.81 m/s²)',
    g: 9.81,
    skyHex: '#0b1528',
  }),
  LUNA: Object.freeze({
    id: 'LUNA',
    nameEs: 'Luna (1.62 m/s²)',
    g: 1.62,
    skyHex: '#090b10',
  }),
  MARTE: Object.freeze({
    id: 'MARTE',
    nameEs: 'Marte (3.72 m/s²)',
    g: 3.72,
    skyHex: '#1f100d',
  }),
});

function requireFiniteNumber(value, name) {
  if (value === null || typeof value === 'boolean' || (typeof value === 'string' && value.trim() === '')) {
    throw new RangeError(`${name} debe ser un numero finito.`);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new RangeError(`${name} debe ser un numero finito.`);
  }
  return num;
}

function roundClean(value, scale) {
  const rounded = Math.round(value * scale) / scale;
  return rounded === 0 ? 0 : rounded;
}

function resolveProjectileModel(params = {}) {
  if (params === null || typeof params !== 'object') {
    throw new TypeError('params debe ser un objeto.');
  }

  const {
    v0 = 18,
    angleDeg = 45,
    gravity = 9.81,
    y0 = 0,
    massKg = 1.0,
    targetDistanceM = 28,
    targetToleranceM = 1.8,
  } = params;

  const v0Num = requireFiniteNumber(v0, 'v0');
  const angleNum = requireFiniteNumber(angleDeg, 'angleDeg');
  const gNum = requireFiniteNumber(gravity, 'gravity');
  const y0Num = requireFiniteNumber(y0, 'y0');
  const massNum = requireFiniteNumber(massKg, 'massKg');
  const targetDistNum = requireFiniteNumber(targetDistanceM, 'targetDistanceM');
  const targetTolNum = requireFiniteNumber(targetToleranceM, 'targetToleranceM');

  if (v0Num < 0) {
    throw new RangeError('v0 debe ser >= 0.');
  }
  if (angleNum < 0 || angleNum > 90) {
    throw new RangeError('angleDeg debe estar entre 0 y 90 grados.');
  }
  if (gNum <= 0) {
    throw new RangeError('gravity debe ser > 0.');
  }
  if (y0Num < 0) {
    throw new RangeError('y0 debe ser >= 0.');
  }
  if (massNum <= 0) {
    throw new RangeError('massKg debe ser > 0.');
  }
  if (targetTolNum < 0) {
    throw new RangeError('targetToleranceM debe ser >= 0.');
  }

  const angleRad = angleNum * DEG_TO_RAD;
  const vx0Raw = angleNum === 90 ? 0 : v0Num * Math.cos(angleRad);
  const vy0Raw = angleNum === 0 ? 0 : v0Num * Math.sin(angleRad);
  const flightTimeRaw = (vy0Raw + Math.sqrt(vy0Raw * vy0Raw + 2 * gNum * y0Num)) / gNum;
  const maxHeightRaw = y0Num + (vy0Raw * vy0Raw) / (2 * gNum);
  const rangeRaw = vx0Raw * flightTimeRaw;
  const totalEnergyJ = roundClean(0.5 * massNum * v0Num * v0Num + massNum * gNum * y0Num, ENERGY_SCALE);

  return {
    v0: v0Num,
    angleDeg: angleNum,
    gravity: gNum,
    y0: y0Num,
    massKg: massNum,
    targetDistanceM: targetDistNum,
    targetToleranceM: targetTolNum,
    vx0Raw,
    vy0Raw,
    flightTimeRaw,
    maxHeightRaw,
    rangeRaw,
    totalEnergyJ,
  };
}

function splitConservedEnergy(totalEnergyJ, rawPotentialJ) {
  if (totalEnergyJ === 0) {
    return { kineticEnergyJ: 0, potentialEnergyJ: 0 };
  }

  const clampedRaw = Math.min(totalEnergyJ, Math.max(0, rawPotentialJ));
  if (clampedRaw === 0) {
    return { kineticEnergyJ: totalEnergyJ, potentialEnergyJ: 0 };
  }
  if (clampedRaw === totalEnergyJ) {
    return { kineticEnergyJ: 0, potentialEnergyJ: totalEnergyJ };
  }

  const potentialEnergyJ = Math.min(totalEnergyJ, Math.max(0, roundClean(clampedRaw, ENERGY_SCALE)));
  if (potentialEnergyJ === 0) {
    return { kineticEnergyJ: totalEnergyJ, potentialEnergyJ: 0 };
  }
  if (potentialEnergyJ === totalEnergyJ) {
    return { kineticEnergyJ: 0, potentialEnergyJ: totalEnergyJ };
  }

  const kineticEnergyJ = roundClean(totalEnergyJ - potentialEnergyJ, ENERGY_SCALE);
  if (kineticEnergyJ + potentialEnergyJ === totalEnergyJ) {
    return { kineticEnergyJ, potentialEnergyJ };
  }

  for (let step = 1; step <= 8; step++) {
    for (const sign of [1, -1]) {
      const candidatePot = roundClean(potentialEnergyJ + sign * step * ENERGY_STEP, ENERGY_SCALE);
      if (candidatePot >= 0 && candidatePot <= totalEnergyJ) {
        const candidateKin = roundClean(totalEnergyJ - candidatePot, ENERGY_SCALE);
        if (candidateKin + candidatePot === totalEnergyJ) {
          return { kineticEnergyJ: candidateKin, potentialEnergyJ: candidatePot };
        }
      }
    }
  }

  const exactKin = totalEnergyJ - potentialEnergyJ;
  if (exactKin + potentialEnergyJ === totalEnergyJ) {
    return { kineticEnergyJ: exactKin, potentialEnergyJ };
  }
  const exactPot = totalEnergyJ - exactKin;
  if (exactKin + exactPot === totalEnergyJ) {
    return { kineticEnergyJ: exactKin, potentialEnergyJ: exactPot };
  }
  return { kineticEnergyJ: totalEnergyJ, potentialEnergyJ: 0 };
}

/**
 * Computes projectile launch metrics, target hit evaluation, and total mechanical energy.
 *
 * @param {object} [params]
 * @param {number} [params.v0=18] Initial speed in m/s (>= 0)
 * @param {number} [params.angleDeg=45] Launch angle in degrees [0, 90]
 * @param {number} [params.gravity=9.81] Gravitational acceleration in m/s^2 (> 0)
 * @param {number} [params.y0=0] Initial launch height in m (>= 0)
 * @param {number} [params.massKg=1.0] Projectile mass in kg (> 0)
 * @param {number} [params.targetDistanceM=28] Target horizontal distance in m
 * @param {number} [params.targetToleranceM=1.8] Target hit half-width tolerance in m (>= 0)
 * @returns {{
 *   vx0: number,
 *   vy0: number,
 *   flightTimeS: number,
 *   maxHeightM: number,
 *   rangeM: number,
 *   hitsTarget: boolean,
 *   totalEnergyJ: number
 * }}
 */
export function computeProjectileMetrics(params = {}) {
  const model = resolveProjectileModel(params);
  const rangeM = roundClean(model.rangeRaw, KINEMATIC_SCALE);

  return {
    vx0: roundClean(model.vx0Raw, KINEMATIC_SCALE),
    vy0: roundClean(model.vy0Raw, KINEMATIC_SCALE),
    flightTimeS: roundClean(model.flightTimeRaw, KINEMATIC_SCALE),
    maxHeightM: roundClean(model.maxHeightRaw, KINEMATIC_SCALE),
    rangeM,
    hitsTarget: Math.abs(rangeM - model.targetDistanceM) <= model.targetToleranceM,
    totalEnergyJ: model.totalEnergyJ,
  };
}

/**
 * Samples projectile kinematics and conserved mechanical energy at instant t in [0, flightTimeS].
 *
 * @param {number} t Time in seconds
 * @param {object} [params] Projectile launch parameters
 * @returns {{
 *   t: number,
 *   x: number,
 *   y: number,
 *   vx: number,
 *   vy: number,
 *   speedMs: number,
 *   angleInstantDeg: number,
 *   kineticEnergyJ: number,
 *   potentialEnergyJ: number,
 *   totalEnergyJ: number
 * }}
 */
export function sampleProjectileAt(t, params = {}) {
  const tInput = requireFiniteNumber(t, 't');
  const model = resolveProjectileModel(params);
  const safeT = Math.max(0, Math.min(model.flightTimeRaw, tInput));
  const atImpact = model.flightTimeRaw === 0 || Math.abs(safeT - model.flightTimeRaw) <= 1e-12;

  const xRaw = atImpact ? model.rangeRaw : model.vx0Raw * safeT;
  const yRaw = atImpact ? 0 : Math.max(0, model.y0 + model.vy0Raw * safeT - 0.5 * model.gravity * safeT * safeT);
  const vxRaw = model.vx0Raw;
  const vyRaw = model.vy0Raw - model.gravity * safeT;
  const speedRaw = Math.hypot(vxRaw, vyRaw);
  const angleInstantRaw = speedRaw === 0 ? 0 : Math.atan2(vyRaw, vxRaw) * RAD_TO_DEG;

  const rawPotentialJ = model.massKg * model.gravity * yRaw;
  const { kineticEnergyJ, potentialEnergyJ } = splitConservedEnergy(model.totalEnergyJ, rawPotentialJ);

  return {
    t: roundClean(safeT, KINEMATIC_SCALE),
    x: roundClean(xRaw, KINEMATIC_SCALE),
    y: roundClean(yRaw, KINEMATIC_SCALE),
    vx: roundClean(vxRaw, KINEMATIC_SCALE),
    vy: roundClean(vyRaw, KINEMATIC_SCALE),
    speedMs: roundClean(speedRaw, KINEMATIC_SCALE),
    angleInstantDeg: roundClean(angleInstantRaw, KINEMATIC_SCALE),
    kineticEnergyJ,
    potentialEnergyJ,
    totalEnergyJ: model.totalEnergyJ,
  };
}

/**
 * Builds an evenly sampled trajectory array of projectile states from t = 0 to t = flightTimeS.
 *
 * @param {object} [params] Projectile launch parameters
 * @param {number} [samples=40] Number of trajectory sample points (integer >= 2)
 * @returns {Array<ReturnType<typeof sampleProjectileAt>>}
 */
export function buildProjectileTrajectory(params = {}, samples = 40) {
  const count = requireFiniteNumber(samples, 'samples');
  if (!Number.isInteger(count) || count < 2) {
    throw new RangeError('samples debe ser un entero >= 2.');
  }

  const model = resolveProjectileModel(params);
  const points = new Array(count);

  for (let i = 0; i < count; i++) {
    const t = i === count - 1 ? model.flightTimeRaw : (i / (count - 1)) * model.flightTimeRaw;
    points[i] = sampleProjectileAt(t, params);
  }

  return points;
}
