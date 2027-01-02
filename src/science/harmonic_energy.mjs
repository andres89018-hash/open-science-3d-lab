/**
 * Modulo 3F: Oscilaciones, Ley de Hooke y conservacion de energia.
 * ES Module puro sin dependencias externas.
 * Fuente: OpenStax College Physics 2e (Cap. 7 y 16), CC BY 4.0.
 */

export const OSCILLATOR_WORLDS = Object.freeze({
  TIERRA: Object.freeze({ id: 'TIERRA', nameEs: 'Tierra', gMs2: 9.81 }),
  LUNA: Object.freeze({ id: 'LUNA', nameEs: 'Luna', gMs2: 1.62 }),
  MARTE: Object.freeze({ id: 'MARTE', nameEs: 'Marte', gMs2: 3.72 }),
  JUPITER: Object.freeze({ id: 'JUPITER', nameEs: 'Jupiter', gMs2: 24.79 }),
});

/**
 * Calcula el estado instantaneo de un oscilador armonico simple o subamortiguado.
 *
 * @param {object} [params]
 * @param {'spring'|'pendulum'} [params.system='spring']
 * @param {number} [params.massKg=1.0]
 * @param {number} [params.springKNm=25.0]
 * @param {number} [params.lengthM=1.5]
 * @param {number} [params.amplitudeM=0.6]
 * @param {number} [params.dampingRatio=0.0]
 * @param {'TIERRA'|'LUNA'|'MARTE'|'JUPITER'} [params.worldId='TIERRA']
 * @param {number} [params.timeS=0.0]
 */
export function computeOscillatorState({
  system = 'spring',
  massKg = 1.0,
  springKNm = 25.0,
  lengthM = 1.5,
  amplitudeM = 0.6,
  dampingRatio = 0.0,
  worldId = 'TIERRA',
  timeS = 0.0,
} = {}) {
  if (system !== 'spring' && system !== 'pendulum') {
    throw new RangeError(`system invalido: ${system}. Debe ser 'spring' o 'pendulum'.`);
  }
  if (!Number.isFinite(massKg) || massKg <= 0) {
    throw new RangeError(`massKg debe ser > 0. Recibido: ${massKg}`);
  }
  if (!Number.isFinite(springKNm) || springKNm <= 0) {
    throw new RangeError(`springKNm debe ser > 0. Recibido: ${springKNm}`);
  }
  if (!Number.isFinite(lengthM) || lengthM <= 0) {
    throw new RangeError(`lengthM debe ser > 0. Recibido: ${lengthM}`);
  }
  if (!Number.isFinite(amplitudeM) || amplitudeM < 0) {
    throw new RangeError(`amplitudeM debe ser >= 0. Recibido: ${amplitudeM}`);
  }
  if (!Number.isFinite(dampingRatio) || dampingRatio < 0 || dampingRatio >= 1) {
    throw new RangeError(`dampingRatio debe estar en [0, 1). Recibido: ${dampingRatio}`);
  }
  if (!Number.isFinite(timeS) || timeS < 0) {
    throw new RangeError(`timeS debe ser >= 0. Recibido: ${timeS}`);
  }

  const gravityMs2 = OSCILLATOR_WORLDS[worldId]?.gMs2 ?? 9.81;

  let omega0;
  let kEff;
  let x0;

  if (system === 'spring') {
    omega0 = Math.sqrt(springKNm / massKg);
    kEff = springKNm;
    x0 = amplitudeM;
  } else {
    omega0 = Math.sqrt(gravityMs2 / lengthM);
    const theta0Rad = Math.min(0.75, amplitudeM / Math.max(0.5, lengthM));
    kEff = (massKg * gravityMs2) / lengthM;
    x0 = lengthM * theta0Rad;
  }

  const zeta = dampingRatio;
  const sqrtFactor = Math.sqrt(1 - zeta * zeta);
  const omegaD = omega0 * sqrtFactor;
  const env = Math.exp(-zeta * omega0 * timeS);
  const cosTerm = Math.cos(omegaD * timeS);
  const sinTerm = Math.sin(omegaD * timeS);

  const x = x0 * env * (cosTerm + (zeta / sqrtFactor) * sinTerm);
  const v = -(x0 * omega0 / sqrtFactor) * env * sinTerm;
  const a = -(omega0 * omega0) * x - 2 * zeta * omega0 * v;

  const totalInitialEnergyJ = 0.5 * kEff * x0 * x0;
  const potentialEnergyJ = 0.5 * kEff * x * x;
  const kineticEnergyJ = 0.5 * massKg * v * v;
  const mechanicalEnergyJ = potentialEnergyJ + kineticEnergyJ;
  const thermalDissipatedJ = Math.max(0, totalInitialEnergyJ - mechanicalEnergyJ);

  return {
    system,
    worldId,
    gravityMs2,
    periodS: (2 * Math.PI) / omega0,
    frequencyHz: omega0 / (2 * Math.PI),
    omegaRadS: omega0,
    displacementM: x,
    angleRad: system === 'pendulum' ? x / lengthM : 0,
    velocityMs: v,
    accelerationMs2: a,
    kineticEnergyJ,
    potentialEnergyJ,
    mechanicalEnergyJ,
    thermalDissipatedJ,
    totalInitialEnergyJ,
    energyConservedOk: Math.abs((mechanicalEnergyJ + thermalDissipatedJ) - totalInitialEnergyJ) < 1e-6,
  };
}

/**
 * Muestrea la trayectoria temporal de un oscilador en steps + 1 instantes.
 *
 * @param {object} [params]
 * @param {number} [durationS=6.0]
 * @param {number} [steps=60]
 */
export function sampleOscillatorTrajectory(params = {}, durationS = 6.0, steps = 60) {
  if (!Number.isFinite(durationS) || durationS < 0) {
    throw new RangeError(`durationS debe ser >= 0. Recibido: ${durationS}`);
  }
  if (!Number.isInteger(steps) || steps <= 0) {
    throw new RangeError(`steps debe ser un entero > 0. Recibido: ${steps}`);
  }

  const samples = [];
  for (let i = 0; i <= steps; i += 1) {
    const timeS = (durationS * i) / steps;
    samples.push({
      timeS,
      ...computeOscillatorState({ ...params, timeS }),
    });
  }
  return samples;
}
