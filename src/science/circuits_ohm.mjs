/**
 * @fileoverview Pure deterministic DC Circuits model (3E: Circuitos Electricos 3D,
 * Ley de Ohm, Serie y Paralelo) for 4th-5th year Bachillerato Physics.
 * Zero external dependencies.
 */

/**
 * Reference bulb power in watts used to normalize visual brightness (0..1).
 * A 12 V source across a 6 ohm bulb dissipates exactly 24 W (brightnessRatio = 1).
 * @type {number}
 */
export const REFERENCE_BULB_POWER_W = 24;

/**
 * Frozen catalog of supported circuit topologies.
 */
export const CIRCUIT_TOPOLOGIES = Object.freeze([
  Object.freeze({
    id: 'serie',
    nameEs: 'Serie',
    descriptionEs: 'R1, R2 y R3 en una sola malla; la corriente es igual y el voltaje se reparte.',
  }),
  Object.freeze({
    id: 'paralelo',
    nameEs: 'Paralelo',
    descriptionEs: 'R1, R2 y R3 en ramas independientes conectadas a la misma fuente V.',
  }),
  Object.freeze({
    id: 'mixto',
    nameEs: 'Mixto',
    descriptionEs: 'R1 en serie con la combinacion en paralelo (R2 || R3).',
  }),
]);

const VALID_TOPOLOGY_IDS = new Set(CIRCUIT_TOPOLOGIES.map((t) => t.id));
const CHECK_TOLERANCE = 1e-6;

/**
 * Computes equivalent resistance, per-element electrical quantities (voltage drop,
 * current, power, normalized brightness), Kirchhoff law verification flags, fuse
 * overload state, and electron drift visual speed for a DC resistive circuit.
 *
 * @param {object} [params]
 * @param {number} [params.voltageV=12] Source voltage in volts (>= 0)
 * @param {number[]} [params.resistancesOhm=[6, 12, 12]] Array of 2 or 3 resistances in ohms (each > 0)
 * @param {'serie' | 'paralelo' | 'mixto'} [params.topology='paralelo'] Circuit topology
 * @param {number} [params.fuseLimitA=8.0] Maximum safe current in amperes before fuse blows (> 0)
 * @param {boolean} [params.switchClosed=true] Whether the main circuit switch is closed
 * @returns {{
 *   topology: 'serie' | 'paralelo' | 'mixto',
 *   voltageV: number,
 *   resistancesOhm: number[],
 *   equivalentResistanceOhm: number,
 *   switchClosed: boolean,
 *   fuseLimitA: number,
 *   rawCurrentA: number,
 *   fuseBlown: boolean,
 *   overload: boolean,
 *   totalCurrentA: number,
 *   totalPowerW: number,
 *   elements: Array<{
 *     index: number,
 *     label: string,
 *     resistanceOhm: number,
 *     voltageDropV: number,
 *     currentA: number,
 *     powerW: number,
 *     brightnessRatio: number
 *   }>,
 *   kvlCheckOk: boolean,
 *   kclCheckOk: boolean,
 *   electronDriftVisualSpeed: number
 * }}
 */
export function computeCircuitState({
  voltageV = 12,
  resistancesOhm = [6, 12, 12],
  topology = 'paralelo',
  fuseLimitA = 8.0,
  switchClosed = true,
} = {}) {
  const v = Number(voltageV);
  if (!Number.isFinite(v) || v < 0) {
    throw new RangeError('voltageV debe ser un numero finito >= 0.');
  }

  if (!Array.isArray(resistancesOhm) || resistancesOhm.length < 2 || resistancesOhm.length > 3) {
    throw new RangeError('resistancesOhm debe ser un arreglo de 2 o 3 resistencias.');
  }

  const rs = resistancesOhm.map((val, idx) => {
    const r = Number(val);
    if (!Number.isFinite(r) || r <= 0) {
      throw new RangeError(`resistancesOhm[${idx}] debe ser un numero finito > 0.`);
    }
    return r;
  });

  if (!VALID_TOPOLOGY_IDS.has(topology)) {
    throw new RangeError("topology debe ser 'serie', 'paralelo' o 'mixto'.");
  }

  const fuse = Number(fuseLimitA);
  if (!Number.isFinite(fuse) || fuse <= 0) {
    throw new RangeError('fuseLimitA debe ser un numero finito > 0.');
  }

  const closed = Boolean(switchClosed);

  let equivalentResistanceOhm;
  if (topology === 'serie') {
    equivalentResistanceOhm = rs.reduce((acc, r) => acc + r, 0);
  } else if (topology === 'paralelo') {
    const invSum = rs.reduce((acc, r) => acc + 1 / r, 0);
    equivalentResistanceOhm = 1 / invSum;
  } else {
    // mixto: R1 en serie con (R2 || R3); con 2 resistencias equivale a R1 + R2
    if (rs.length === 2) {
      equivalentResistanceOhm = rs[0] + rs[1];
    } else {
      const parallelBranchOhm = (rs[1] * rs[2]) / (rs[1] + rs[2]);
      equivalentResistanceOhm = rs[0] + parallelBranchOhm;
    }
  }

  const rawCurrentA = closed ? v / equivalentResistanceOhm : 0;
  const fuseBlown = closed && rawCurrentA > fuse;
  const overload = fuseBlown;
  const active = closed && !fuseBlown;
  const totalCurrentA = active ? rawCurrentA : 0;

  let elements;
  let kvlCheckOk = true;
  let kclCheckOk = true;

  if (!active) {
    elements = rs.map((r, index) => ({
      index,
      label: `R${index + 1}`,
      resistanceOhm: r,
      voltageDropV: 0,
      currentA: 0,
      powerW: 0,
      brightnessRatio: 0,
    }));
  } else if (topology === 'serie') {
    elements = rs.map((r, index) => {
      const currentA = totalCurrentA;
      const voltageDropV = currentA * r;
      const powerW = voltageDropV * currentA;
      const brightnessRatio = Math.max(0, Math.min(1, powerW / REFERENCE_BULB_POWER_W));
      return {
        index,
        label: `R${index + 1}`,
        resistanceOhm: r,
        voltageDropV,
        currentA,
        powerW,
        brightnessRatio,
      };
    });
    const sumVoltage = elements.reduce((acc, el) => acc + el.voltageDropV, 0);
    kvlCheckOk = Math.abs(sumVoltage - v) <= CHECK_TOLERANCE;
    kclCheckOk = elements.every((el) => Math.abs(el.currentA - totalCurrentA) <= CHECK_TOLERANCE);
  } else if (topology === 'paralelo') {
    elements = rs.map((r, index) => {
      const voltageDropV = v;
      const currentA = voltageDropV / r;
      const powerW = voltageDropV * currentA;
      const brightnessRatio = Math.max(0, Math.min(1, powerW / REFERENCE_BULB_POWER_W));
      return {
        index,
        label: `R${index + 1}`,
        resistanceOhm: r,
        voltageDropV,
        currentA,
        powerW,
        brightnessRatio,
      };
    });
    const sumCurrent = elements.reduce((acc, el) => acc + el.currentA, 0);
    kvlCheckOk = elements.every((el) => Math.abs(el.voltageDropV - v) <= CHECK_TOLERANCE);
    kclCheckOk = Math.abs(sumCurrent - totalCurrentA) <= CHECK_TOLERANCE;
  } else {
    // mixto: R1 en serie con (R2 || R3); si rs.length === 2, R1 en serie con R2
    if (rs.length === 2) {
      elements = rs.map((r, index) => {
        const currentA = totalCurrentA;
        const voltageDropV = currentA * r;
        const powerW = voltageDropV * currentA;
        const brightnessRatio = Math.max(0, Math.min(1, powerW / REFERENCE_BULB_POWER_W));
        return {
          index,
          label: `R${index + 1}`,
          resistanceOhm: r,
          voltageDropV,
          currentA,
          powerW,
          brightnessRatio,
        };
      });
      const sumVoltage = elements[0].voltageDropV + elements[1].voltageDropV;
      kvlCheckOk = Math.abs(sumVoltage - v) <= CHECK_TOLERANCE;
      kclCheckOk = elements.every((el) => Math.abs(el.currentA - totalCurrentA) <= CHECK_TOLERANCE);
    } else {
      const v1 = totalCurrentA * rs[0];
      const vParallel = Math.max(0, v - v1);
      const i2 = vParallel / rs[1];
      const i3 = vParallel / rs[2];

      const rawSpecs = [
        { resistanceOhm: rs[0], voltageDropV: v1, currentA: totalCurrentA },
        { resistanceOhm: rs[1], voltageDropV: vParallel, currentA: i2 },
        { resistanceOhm: rs[2], voltageDropV: vParallel, currentA: i3 },
      ];

      elements = rawSpecs.map((spec, index) => {
        const powerW = spec.voltageDropV * spec.currentA;
        const brightnessRatio = Math.max(0, Math.min(1, powerW / REFERENCE_BULB_POWER_W));
        return {
          index,
          label: `R${index + 1}`,
          resistanceOhm: spec.resistanceOhm,
          voltageDropV: spec.voltageDropV,
          currentA: spec.currentA,
          powerW,
          brightnessRatio,
        };
      });

      kvlCheckOk = Math.abs(v1 + vParallel - v) <= CHECK_TOLERANCE;
      kclCheckOk = Math.abs(i2 + i3 - totalCurrentA) <= CHECK_TOLERANCE;
    }
  }

  const totalPowerW = elements.reduce((acc, el) => acc + el.powerW, 0);
  // Smooth visual speed (0..1+) scaled monotonically with active total current
  const electronDriftVisualSpeed = active ? Math.min(3.0, totalCurrentA * 0.35) : 0;

  return {
    topology,
    voltageV: v,
    resistancesOhm: rs,
    equivalentResistanceOhm,
    switchClosed: closed,
    fuseLimitA: fuse,
    rawCurrentA,
    fuseBlown,
    overload,
    totalCurrentA,
    totalPowerW,
    elements,
    kvlCheckOk,
    kclCheckOk,
    electronDriftVisualSpeed,
  };
}
