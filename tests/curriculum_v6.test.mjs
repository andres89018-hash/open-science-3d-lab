import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  TRAIT_PRESETS,
  computeMendelCross,
  computeDihybridCross,
  computeChiSquareGenetics,
} from '../src/science/mendel_genetics.mjs';
import {
  ELEMENT_CATALOG,
  computeAtomState,
  computeBohrTransition,
} from '../src/science/atomic_orbitals.mjs';
import {
  OSCILLATOR_WORLDS,
  computeOscillatorState,
  sampleOscillatorTrajectory,
} from '../src/science/harmonic_energy.mjs';
import {
  EXAM_TRAINER_BANK,
  TOTAL_EXAM_QUESTIONS,
  getExamQuestionsForModule,
  findExamQuestionById,
  gradeExamAttempt,
} from '../src/pedagogy/exam_trainer.mjs';
import { evaluateMission } from '../src/pedagogy/bachillerato.mjs';
import { getTextbookTutorInsight } from '../src/pedagogy/textbook_tutor.mjs';
import { runScilabCli } from '../bin/scilab.mjs';

const EM_DASH = '\u2014';

const ALL_18_MODULE_IDS = Object.freeze([
  'bio-dna',
  'bio-neuron',
  'bio-microscopy',
  'bio-cell',
  'bio-osmosis',
  'bio-mendel',
  'chem-vsepr',
  'chem-kinetics',
  'chem-ph',
  'chem-gas',
  'chem-stoich',
  'chem-atomic',
  'phys-waves',
  'phys-kepler',
  'phys-projectile',
  'phys-optics',
  'phys-circuits',
  'phys-energy',
]);

function assertNoEmDashDeep(value, context = 'value') {
  if (typeof value === 'string') {
    assert.equal(
      value.includes(EM_DASH),
      false,
      `Se encontro raya larga (\\u2014) en ${context}: "${value}"`,
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertNoEmDashDeep(item, `${context}[${idx}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      assertNoEmDashDeep(val, `${context}.${key}`);
    }
  }
}

async function runCliCaptureJson(args) {
  const originalLog = console.log;
  const captured = [];
  console.log = (...chunks) => {
    captured.push(chunks.join(' '));
  };
  try {
    const result = await runScilabCli(args);
    const stdoutText = captured.join('\n').trim();
    const parsed = JSON.parse(stdoutText);
    return { result, parsed, stdoutText };
  } finally {
    console.log = originalLog;
  }
}

describe('mendel_genetics.mjs (Modulo 1F)', () => {
  it('1. TRAIT_PRESETS esta congelado profundamente y define los 4 rasgos esperados', () => {
    assert.equal(Object.isFrozen(TRAIT_PRESETS), true);
    assert.deepEqual(
      Object.keys(TRAIT_PRESETS).sort(),
      ['DALTONISMO_X', 'FLOR_INCOMPLETA', 'GUISANTE_COLOR', 'SANGRE_ABO'],
    );
    for (const preset of Object.values(TRAIT_PRESETS)) {
      assert.equal(Object.isFrozen(preset), true);
      if (preset.parentOptions) assert.equal(Object.isFrozen(preset.parentOptions), true);
      if (preset.alleles) assert.equal(Object.isFrozen(preset.alleles), true);
      if (preset.motherOptions) assert.equal(Object.isFrozen(preset.motherOptions), true);
      if (preset.fatherOptions) assert.equal(Object.isFrozen(preset.fatherOptions), true);
    }
    assertNoEmDashDeep(TRAIT_PRESETS, 'TRAIT_PRESETS');
  });

  it('2. cruce mendeliano Aa x Aa produce proporcion 3:1 fenotipica y 1:2:1 genotipica', () => {
    const res = computeMendelCross({ traitId: 'GUISANTE_COLOR', parent1: 'Aa', parent2: 'Aa' });
    assert.equal(res.grid.length, 4);
    assert.equal(res.ratioLabelEs, '3:1');
    assert.deepEqual(res.genotypeCounts, { AA: 1, Aa: 2, aa: 1 });
    assert.deepEqual(res.phenotypeCounts, { Amarillo: 3, Verde: 1 });
    assert.equal(res.phenotypeFrequencies.Amarillo, 0.75);
    assert.equal(res.phenotypeFrequencies.Verde, 0.25);
    assert.equal(res.affectedPct, 25);
    assert.equal(res.carrierPct, 50);
    assertNoEmDashDeep(res, 'mendel(Aa x Aa)');
  });

  it('3. cruce mendeliano homocigoto AA x aa produce 100% heterocigotos Aa portadores', () => {
    const res = computeMendelCross({ traitId: 'GUISANTE_COLOR', parent1: 'AA', parent2: 'aa' });
    assert.deepEqual(res.genotypeCounts, { Aa: 4 });
    assert.deepEqual(res.phenotypeCounts, { Amarillo: 4 });
    assert.equal(res.ratioLabelEs, '1');
    assert.equal(res.affectedPct, 0);
    assert.equal(res.carrierPct, 100);
  });

  it('4. dominancia incompleta FLOR_INCOMPLETA Rr x Rr produce 1:2:1 Roja/Rosada/Blanca', () => {
    const res = computeMendelCross({ traitId: 'FLOR_INCOMPLETA', parent1: 'Rr', parent2: 'Rr' });
    assert.equal(res.ratioLabelEs, '1:2:1');
    assert.deepEqual(res.phenotypeCounts, { Roja: 1, Rosada: 2, Blanca: 1 });
    assert.equal(res.phenotypeFrequencies.Roja, 0.25);
    assert.equal(res.phenotypeFrequencies.Rosada, 0.5);
    assert.equal(res.phenotypeFrequencies.Blanca, 0.25);

    const f1 = computeMendelCross({ traitId: 'FLOR_INCOMPLETA', parent1: 'RR', parent2: 'rr' });
    assert.deepEqual(f1.phenotypeCounts, { Rosada: 4 });
  });

  it('5. grupo sanguineo ABO IAi x IBi produce 25% de A, B, AB y O', () => {
    const res = computeMendelCross({ traitId: 'SANGRE_ABO', parent1: 'IAi', parent2: 'IBi' });
    assert.equal(res.ratioLabelEs, '1:1:1:1');
    assert.deepEqual(res.phenotypeCounts, {
      'Grupo AB': 1,
      'Grupo A': 1,
      'Grupo B': 1,
      'Grupo O': 1,
    });
    assert.equal(res.phenotypeFrequencies['Grupo A'], 0.25);
    assert.equal(res.phenotypeFrequencies['Grupo B'], 0.25);
    assert.equal(res.phenotypeFrequencies['Grupo AB'], 0.25);
    assert.equal(res.phenotypeFrequencies['Grupo O'], 0.25);
  });

  it('6. alias cortos ABO (AO x BO y AB x OO) producen resultados equivalentes a la notacion canonica', () => {
    const canon = computeMendelCross({ traitId: 'SANGRE_ABO', parent1: 'IAi', parent2: 'IBi' });
    const alias = computeMendelCross({ traitId: 'SANGRE_ABO', parent1: 'AO', parent2: 'BO' });
    assert.equal(alias.parent1, 'IAi');
    assert.equal(alias.parent2, 'IBi');
    assert.deepEqual(alias.phenotypeCounts, canon.phenotypeCounts);
    assert.deepEqual(alias.genotypeCounts, canon.genotypeCounts);

    const abOo = computeMendelCross({ traitId: 'SANGRE_ABO', parent1: 'AB', parent2: 'OO' });
    assert.equal(abOo.parent1, 'IAIB');
    assert.equal(abOo.parent2, 'ii');
    assert.deepEqual(abOo.phenotypeCounts, { 'Grupo A': 2, 'Grupo B': 2 });
    assert.equal(abOo.ratioLabelEs, '1:1');
  });

  it('7. daltonismo ligado al X (XDXd x XDY) produce 25% hombre daltonico y 25% mujer portadora', () => {
    const res = computeMendelCross({ traitId: 'DALTONISMO_X', parent1: 'XDXd', parent2: 'XDY' });
    assert.deepEqual(res.phenotypeCounts, {
      'Mujer sana': 1,
      'Hombre sano': 1,
      'Mujer portadora': 1,
      'Hombre daltonico': 1,
    });
    assert.equal(res.affectedPct, 25);
    assert.equal(res.carrierPct, 25);
  });

  it('8. daltonismo ligado al X (XDXD x XdY) produce 0% afectados y 50% mujeres portadoras', () => {
    const res = computeMendelCross({ traitId: 'DALTONISMO_X', parent1: 'XDXD', parent2: 'XdY' });
    assert.deepEqual(res.phenotypeCounts, {
      'Mujer portadora': 2,
      'Hombre sano': 2,
    });
    assert.equal(res.affectedPct, 0);
    assert.equal(res.carrierPct, 50);
  });

  it('9. cruce dihibrido AaBb x AaBb genera 16 celdas y proporcion fenotipica 9:3:3:1', () => {
    const res = computeDihybridCross({ parent1: 'AaBb', parent2: 'AaBb' });
    assert.equal(res.gridSize, 16);
    assert.equal(res.cells.length, 16);
    assert.equal(res.gametes1.length, 4);
    assert.equal(res.gametes2.length, 4);
    assert.equal(res.ratioLabelEs, '9:3:3:1');
    assert.deepEqual(res.phenotypeCounts, {
      'Amarilla y lisa': 9,
      'Amarilla y rugosa': 3,
      'Verde y lisa': 3,
      'Verde y rugosa': 1,
    });
  });

  it('10. computeChiSquareGenetics acepta datos mendelianos consistentes y rechaza desviaciones fuertes', () => {
    const accepted = computeChiSquareGenetics([315, 108, 101, 32], [312.75, 104.25, 104.25, 34.75]);
    assert.equal(accepted.degreesOfFreedom, 3);
    assert.equal(accepted.critical05, 7.815);
    assert.ok(accepted.chiSquare < 1.0);
    assert.equal(accepted.pApproxRejectedAt05, false);

    const rejected = computeChiSquareGenetics([90, 10], [50, 50]);
    assert.equal(rejected.degreesOfFreedom, 1);
    assert.equal(rejected.critical05, 3.841);
    assert.equal(rejected.chiSquare, 64);
    assert.equal(rejected.pApproxRejectedAt05, true);
  });

  it('11. validacion de errores lanza RangeError ante rasgos, genotipos o arreglos invalidos', () => {
    assert.throws(() => computeMendelCross({ traitId: 'NO_EXISTE' }), RangeError);
    assert.throws(() => computeMendelCross({ traitId: 'GUISANTE_COLOR', parent1: 'ZZ', parent2: 'Aa' }), RangeError);
    assert.throws(() => computeMendelCross({ traitId: 'SANGRE_ABO', parent1: 'XY', parent2: 'OO' }), RangeError);
    assert.throws(() => computeMendelCross({ traitId: 'DALTONISMO_X', parent1: 'XDY', parent2: 'XDY' }), RangeError);
    assert.throws(() => computeDihybridCross({ parent1: 'AaB', parent2: 'AaBb' }), RangeError);
    assert.throws(() => computeChiSquareGenetics([10], [10]), RangeError);
    assert.throws(() => computeChiSquareGenetics([10, 20], [15]), RangeError);
    assert.throws(() => computeChiSquareGenetics([-1, 10], [5, 5]), RangeError);
    assert.throws(() => computeChiSquareGenetics([10, 20], [0, 20]), RangeError);
  });
});

describe('atomic_orbitals.mjs (Modulo 2F)', () => {
  it('12. ELEMENT_CATALOG esta profundamente congelado y contiene 10 elementos', () => {
    assert.equal(Object.isFrozen(ELEMENT_CATALOG), true);
    const symbols = Object.keys(ELEMENT_CATALOG);
    assert.equal(symbols.length, 10);
    assert.deepEqual(symbols, ['H', 'He', 'Li', 'C', 'N', 'O', 'Na', 'Cl', 'Ca', 'Cu']);
    for (const el of Object.values(ELEMENT_CATALOG)) {
      assert.equal(Object.isFrozen(el), true);
      assert.equal(Object.isFrozen(el.shells), true);
      assert.equal(Object.isFrozen(el.flameTest), true);
    }
    assertNoEmDashDeep(ELEMENT_CATALOG, 'ELEMENT_CATALOG');
  });

  it('13. excepcion Aufbau del Cobre neutro (Cu, Z=29) da capas [2, 8, 18, 1] y 4s1 3d10', () => {
    const cu = computeAtomState({ symbol: 'Cu', charge: 0 });
    assert.equal(cu.protons, 29);
    assert.equal(cu.electrons, 29);
    assert.equal(cu.ionTypeEs, 'Atomo neutro');
    assert.deepEqual([...cu.shells], [2, 8, 18, 1]);
    assert.ok(cu.electronConfig.endsWith('4s1 3d10'));
    assert.equal(cu.valenceElectrons, 1);
  });

  it('14. formacion de cation Na+ produce 10 electrones, capas [2, 8] y configuracion 1s2 2s2 2p6', () => {
    const naPlus = computeAtomState({ symbol: 'Na', charge: 1 });
    assert.equal(naPlus.protons, 11);
    assert.equal(naPlus.electrons, 10);
    assert.equal(naPlus.charge, 1);
    assert.equal(naPlus.ionTypeEs, 'Cation');
    assert.deepEqual([...naPlus.shells], [2, 8]);
    assert.equal(naPlus.electronConfig, '1s2 2s2 2p6');
    assert.equal(naPlus.valenceElectrons, 8);
  });

  it('15. formacion de anion Cl- produce 18 electrones, capas [2, 8, 8] y configuracion de gas noble', () => {
    const clMinus = computeAtomState({ symbol: 'Cl', charge: -1 });
    assert.equal(clMinus.protons, 17);
    assert.equal(clMinus.electrons, 18);
    assert.equal(clMinus.charge, -1);
    assert.equal(clMinus.ionTypeEs, 'Anion');
    assert.deepEqual([...clMinus.shells], [2, 8, 8]);
    assert.equal(clMinus.electronConfig, '1s2 2s2 2p6 3s2 3p6');
    assert.equal(clMinus.valenceElectrons, 8);
  });

  it('16. isotopo Carbono-14 (massNumber: 14) tiene 6 protones, 8 neutrones y 6 electrones', () => {
    const c14 = computeAtomState({ symbol: 'C', massNumber: 14 });
    assert.equal(c14.protons, 6);
    assert.equal(c14.neutrons, 8);
    assert.equal(c14.electrons, 6);
    assert.equal(c14.massNumber, 14);
  });

  it('17. emision a la llama (excited: true) reproduce longitudes de onda de Na, Cu y Li', () => {
    const na = computeAtomState({ symbol: 'Na', excited: true });
    const cu = computeAtomState({ symbol: 'Cu', excited: true });
    const li = computeAtomState({ symbol: 'Li', excited: true });

    assert.equal(na.photonWavelengthNm, 589.3);
    assert.equal(cu.photonWavelengthNm, 515.0);
    assert.equal(li.photonWavelengthNm, 670.8);
    assert.ok(na.photonEnergyEv > 2.0 && na.photonEnergyEv < 2.2);
    assert.ok(cu.photonEnergyEv > 2.3 && cu.photonEnergyEv < 2.5);
    assert.ok(li.photonEnergyEv > 1.8 && li.photonEnergyEv < 1.9);
    assert.equal(na.flameColorHex, '#facc15');
    assert.equal(cu.flameColorHex, '#10b981');
    assert.equal(li.flameColorHex, '#dc2626');
  });

  it('18. estado fundamental (excited: false) no emite foton', () => {
    const ground = computeAtomState({ symbol: 'Na', excited: false });
    assert.equal(ground.excited, false);
    assert.equal(ground.photonWavelengthNm, null);
    assert.equal(ground.photonEnergyEv, null);
  });

  it('19. transicion de Bohr en Hidrogeno 3 -> 2 corresponde a Balmer visible (~656.1 nm)', () => {
    const balmer = computeBohrTransition({ nInitial: 3, nFinal: 2, atomicNumber: 1 });
    assert.equal(balmer.mode, 'emission');
    assert.ok(Math.abs(balmer.wavelengthNm - 656.11) < 0.3, `wavelengthNm=${balmer.wavelengthNm}`);
    assert.equal(balmer.spectralRegionEs, 'Visible (Balmer)');
    assert.match(balmer.visibleColorHex, /^#[0-9a-f]{6}$/);
    assert.ok(balmer.deltaEnergyEv > 1.85 && balmer.deltaEnergyEv < 1.92);
  });

  it('20. transiciones de Bohr 2 -> 1 (Lyman UV) y 4 -> 3 (Paschen IR) clasifican su region espectral', () => {
    const lyman = computeBohrTransition({ nInitial: 2, nFinal: 1, atomicNumber: 1 });
    assert.equal(lyman.mode, 'emission');
    assert.equal(lyman.spectralRegionEs, 'Ultravioleta (Lyman)');
    assert.ok(lyman.wavelengthNm < 130);
    assert.equal(lyman.visibleColorHex, null);

    const paschen = computeBohrTransition({ nInitial: 4, nFinal: 3, atomicNumber: 1 });
    assert.equal(paschen.mode, 'emission');
    assert.equal(paschen.spectralRegionEs, 'Infrarrojo (Paschen+)');
    assert.ok(paschen.wavelengthNm > 1800);
    assert.equal(paschen.visibleColorHex, null);
  });

  it('21. transicion de Bohr en absorcion 2 -> 3 coincide en energia y longitud de onda con 3 -> 2', () => {
    const emit = computeBohrTransition({ nInitial: 3, nFinal: 2, atomicNumber: 1 });
    const absorb = computeBohrTransition({ nInitial: 2, nFinal: 3, atomicNumber: 1 });
    assert.equal(absorb.mode, 'absorption');
    assert.equal(absorb.wavelengthNm, emit.wavelengthNm);
    assert.equal(absorb.deltaEnergyEv, emit.deltaEnergyEv);
    assert.equal(absorb.spectralRegionEs, emit.spectralRegionEs);
  });

  it('22. validacion de errores en computeAtomState y computeBohrTransition', () => {
    assert.throws(() => computeAtomState({ symbol: 'Au' }), RangeError);
    assert.throws(() => computeAtomState({ symbol: 'Na', charge: 1.5 }), TypeError);
    assert.throws(() => computeAtomState({ symbol: 'H', charge: 2 }), RangeError);
    assert.throws(() => computeAtomState({ symbol: 'C', massNumber: 4 }), RangeError);
    assert.throws(() => computeBohrTransition({ nInitial: 2, nFinal: 2 }), RangeError);
    assert.throws(() => computeBohrTransition({ nInitial: 0, nFinal: 2 }), RangeError);
    assert.throws(() => computeBohrTransition({ nInitial: 3, nFinal: 2, atomicNumber: 0 }), RangeError);
  });
});

describe('harmonic_energy.mjs (Modulo 3F)', () => {
  it('23. OSCILLATOR_WORLDS esta profundamente congelado con los 4 mundos SI', () => {
    assert.equal(Object.isFrozen(OSCILLATOR_WORLDS), true);
    assert.deepEqual(Object.keys(OSCILLATOR_WORLDS), ['TIERRA', 'LUNA', 'MARTE', 'JUPITER']);
    for (const world of Object.values(OSCILLATOR_WORLDS)) {
      assert.equal(Object.isFrozen(world), true);
      assert.ok(world.gMs2 > 0);
    }
    assertNoEmDashDeep(OSCILLATOR_WORLDS, 'OSCILLATOR_WORLDS');
  });

  it('24. periodo de resorte T = 2*pi*sqrt(m/k) es exacto e invariante entre Tierra y Luna', () => {
    const tierra = computeOscillatorState({ system: 'spring', massKg: 2.0, springKNm: 50.0, worldId: 'TIERRA' });
    const luna = computeOscillatorState({ system: 'spring', massKg: 2.0, springKNm: 50.0, worldId: 'LUNA' });
    const expectedT = 2 * Math.PI * Math.sqrt(2.0 / 50.0);

    assert.ok(Math.abs(tierra.periodS - expectedT) < 1e-9);
    assert.ok(Math.abs(tierra.periodS - luna.periodS) < 1e-12);
    assert.ok(Math.abs(tierra.frequencyHz - 1 / expectedT) < 1e-9);
  });

  it('25. periodo de pendulo T = 2*pi*sqrt(L/g) es invariante a la masa', () => {
    const light = computeOscillatorState({ system: 'pendulum', massKg: 0.5, lengthM: 2.0, worldId: 'TIERRA' });
    const heavy = computeOscillatorState({ system: 'pendulum', massKg: 5.0, lengthM: 2.0, worldId: 'TIERRA' });
    const expectedT = 2 * Math.PI * Math.sqrt(2.0 / OSCILLATOR_WORLDS.TIERRA.gMs2);

    assert.ok(Math.abs(light.periodS - expectedT) < 1e-9);
    assert.ok(Math.abs(light.periodS - heavy.periodS) < 1e-12);
  });

  it('26. periodo de pendulo es mayor en Luna que en Tierra y menor en Jupiter', () => {
    const luna = computeOscillatorState({ system: 'pendulum', lengthM: 1.5, worldId: 'LUNA' });
    const marte = computeOscillatorState({ system: 'pendulum', lengthM: 1.5, worldId: 'MARTE' });
    const tierra = computeOscillatorState({ system: 'pendulum', lengthM: 1.5, worldId: 'TIERRA' });
    const jupiter = computeOscillatorState({ system: 'pendulum', lengthM: 1.5, worldId: 'JUPITER' });

    assert.ok(luna.periodS > marte.periodS);
    assert.ok(marte.periodS > tierra.periodS);
    assert.ok(tierra.periodS > jupiter.periodS);
  });

  it('27. conservacion exacta de energia sin amortiguamiento (zeta=0) en t = 0, 0.4, 1.5 y 4.0 s', () => {
    for (const timeS of [0, 0.4, 1.5, 4.0]) {
      const s = computeOscillatorState({
        system: 'spring',
        massKg: 1.5,
        springKNm: 30.0,
        amplitudeM: 0.8,
        dampingRatio: 0,
        timeS,
      });
      assert.equal(s.energyConservedOk, true, `Fallo conservacion en t=${timeS}`);
      assert.ok(Math.abs(s.thermalDissipatedJ) < 1e-9);
      assert.ok(Math.abs(s.mechanicalEnergyJ - s.totalInitialEnergyJ) < 1e-9);
    }
  });

  it('28. conservacion exacta de energia en pendulo sin amortiguamiento y coherencia de angleRad', () => {
    for (const timeS of [0, 0.4, 1.5, 4.0]) {
      const s = computeOscillatorState({
        system: 'pendulum',
        massKg: 1.2,
        lengthM: 1.8,
        amplitudeM: 0.5,
        dampingRatio: 0,
        worldId: 'MARTE',
        timeS,
      });
      assert.equal(s.energyConservedOk, true);
      assert.ok(Math.abs(s.angleRad - s.displacementM / 1.8) < 1e-12);
    }
  });

  it('29. subamortiguamiento (zeta=0.15) conserva energia total, cumple v(0)=0 y disipa calor monotonamente', () => {
    const times = [0, 0.4, 1.5, 4.0];
    let prevThermal = -1;
    for (const timeS of times) {
      const s = computeOscillatorState({
        system: 'spring',
        massKg: 1.0,
        springKNm: 25.0,
        amplitudeM: 0.6,
        dampingRatio: 0.15,
        timeS,
      });
      if (timeS === 0) {
        assert.ok(s.velocityMs === 0);
        assert.equal(s.thermalDissipatedJ, 0);
      }
      assert.equal(s.energyConservedOk, true, `Fallo balance energetico en t=${timeS}`);
      assert.ok(s.thermalDissipatedJ >= prevThermal, `thermalDissipatedJ no crecio en t=${timeS}`);
      prevThermal = s.thermalDissipatedJ;
    }
    assert.ok(prevThermal > 0);
  });

  it('30. condiciones iniciales en t=0: x = A, v = 0, Ec = 0 y a = -omega0^2 * A', () => {
    const s = computeOscillatorState({
      system: 'spring',
      massKg: 2.0,
      springKNm: 32.0,
      amplitudeM: 0.5,
      dampingRatio: 0,
      timeS: 0,
    });
    assert.equal(s.displacementM, 0.5);
    assert.ok(s.velocityMs === 0);
    assert.equal(s.kineticEnergyJ, 0);
    assert.ok(Math.abs(s.potentialEnergyJ - 4.0) < 1e-12);
    assert.ok(Math.abs(s.accelerationMs2 - (-16 * 0.5)) < 1e-12);
  });

  it('31. sampleOscillatorTrajectory devuelve steps + 1 muestras ordenadas en el tiempo', () => {
    const traj = sampleOscillatorTrajectory(
      { system: 'spring', massKg: 1.0, springKNm: 25.0, amplitudeM: 0.6, dampingRatio: 0.1 },
      5.0,
      25,
    );
    assert.equal(traj.length, 26);
    assert.equal(traj[0].timeS, 0);
    assert.equal(traj[25].timeS, 5.0);
    for (let i = 1; i < traj.length; i += 1) {
      assert.ok(traj[i].timeS > traj[i - 1].timeS);
      assert.equal(traj[i].energyConservedOk, true);
    }
  });

  it('32. validacion de errores en computeOscillatorState y sampleOscillatorTrajectory', () => {
    assert.throws(() => computeOscillatorState({ system: 'torsion' }), RangeError);
    assert.throws(() => computeOscillatorState({ massKg: 0 }), RangeError);
    assert.throws(() => computeOscillatorState({ springKNm: -10 }), RangeError);
    assert.throws(() => computeOscillatorState({ lengthM: 0 }), RangeError);
    assert.throws(() => computeOscillatorState({ amplitudeM: -0.2 }), RangeError);
    assert.throws(() => computeOscillatorState({ dampingRatio: 1.0 }), RangeError);
    assert.throws(() => computeOscillatorState({ timeS: -0.1 }), RangeError);
    assert.throws(() => sampleOscillatorTrajectory({}, -1, 10), RangeError);
    assert.throws(() => sampleOscillatorTrajectory({}, 5, 0), RangeError);
  });
});

describe('exam_trainer.mjs, pedagogia v6 y scilab CLI v6', () => {
  it('33. TOTAL_EXAM_QUESTIONS === 54 y EXAM_TRAINER_BANK cubre 18 modulos x 3 niveles congelados', () => {
    assert.equal(TOTAL_EXAM_QUESTIONS, 54);
    assert.equal(Object.isFrozen(EXAM_TRAINER_BANK), true);
    assert.deepEqual(Object.keys(EXAM_TRAINER_BANK).sort(), [...ALL_18_MODULE_IDS].sort());

    let total = 0;
    for (const modId of ALL_18_MODULE_IDS) {
      const list = EXAM_TRAINER_BANK[modId];
      assert.equal(Object.isFrozen(list), true);
      assert.equal(list.length, 3, `${modId} debe tener 3 niveles`);
      assert.deepEqual(list.map((q) => q.level), [1, 2, 3]);
      for (const q of list) {
        assert.equal(Object.isFrozen(q), true);
        assert.equal(Object.isFrozen(q.optionsEs), true);
        assert.equal(Object.isFrozen(q.demoParams), true);
        assert.equal(q.moduleId, modId);
      }
      total += list.length;
    }
    assert.equal(total, 54);
  });

  it('34. todas las 54 preguntas tienen IDs unicos, 3 opciones validas y 0 rayas largas', () => {
    const allQuestions = Object.values(EXAM_TRAINER_BANK).flat();
    const ids = new Set(allQuestions.map((q) => q.id));
    assert.equal(ids.size, 54);

    for (const q of allQuestions) {
      assert.equal(q.optionsEs.length, 3);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 2);
      for (const field of ['id', 'levelLabelEs', 'promptEs', 'explanationEs', 'bookSourceEs']) {
        assert.ok(typeof q[field] === 'string' && q[field].trim().length > 0, `Campo ${field} vacio en ${q.id}`);
      }
      for (const opt of q.optionsEs) {
        assert.ok(typeof opt === 'string' && opt.trim().length > 0);
      }
    }
    assertNoEmDashDeep(EXAM_TRAINER_BANK, 'EXAM_TRAINER_BANK');
  });

  it('35. distribucion balanceada de correctIndex (0, 1, 2) en las 54 preguntas', () => {
    const counts = [0, 0, 0];
    for (const q of Object.values(EXAM_TRAINER_BANK).flat()) {
      counts[q.correctIndex] += 1;
    }
    assert.equal(counts[0] + counts[1] + counts[2], 54);
    assert.ok(counts[0] >= 15 && counts[1] >= 15 && counts[2] >= 15, `Distribucion desbalanceada: ${counts.join(',')}`);
  });

  it('36. getExamQuestionsForModule y findExamQuestionById resuelven validos e invalidos', () => {
    assert.equal(getExamQuestionsForModule('bio-mendel').length, 3);
    assert.equal(getExamQuestionsForModule('chem-atomic').length, 3);
    assert.equal(getExamQuestionsForModule('phys-energy').length, 3);
    assert.deepEqual(getExamQuestionsForModule('modulo-inexistente'), []);
    assert.deepEqual(getExamQuestionsForModule(null), []);

    const found = findExamQuestionById('exam-phys-energy-l2');
    assert.ok(found !== null);
    assert.equal(found.moduleId, 'phys-energy');
    assert.equal(found.level, 2);

    assert.equal(findExamQuestionById('no-existe'), null);
    assert.equal(findExamQuestionById(undefined), null);
  });

  it('37. gradeExamAttempt evalua intentos acertados, fallidos e invalidos', () => {
    const q = findExamQuestionById('exam-bio-mendel-l2');
    const right = gradeExamAttempt(q.id, q.correctIndex);
    assert.equal(right.valid, true);
    assert.equal(right.correct, true);
    assert.ok(right.feedbackEs.startsWith('Correcto:'));
    assert.equal(right.demoParams, q.demoParams);

    const wrongIndex = (q.correctIndex + 1) % 3;
    const wrong = gradeExamAttempt(q.id, wrongIndex);
    assert.equal(wrong.valid, true);
    assert.equal(wrong.correct, false);
    assert.ok(wrong.feedbackEs.startsWith('Incorrecto:'));

    const invalidIdx = gradeExamAttempt(q.id, 9);
    assert.equal(invalidIdx.valid, false);
    assert.equal(invalidIdx.correct, false);

    const unknownQ = gradeExamAttempt('exam-inexistente', 0);
    assert.equal(unknownQ.valid, false);
    assert.equal(unknownQ.correct, false);
  });

  it('38. evaluateMission para bio-mendel (1F) valida interaccion y criterios geneticos', () => {
    assert.equal(evaluateMission('bio-mendel', { interacted: false, hasRecessiveOffspring: true }), false);
    assert.equal(evaluateMission('bio-mendel', { interacted: true, hasRecessiveOffspring: true }), true);
    assert.equal(evaluateMission('bio-mendel', { interacted: true, traitId: 'SANGRE_ABO' }), true);
    assert.equal(evaluateMission('bio-mendel', { interacted: true, traitId: 'DALTONISMO_X' }), true);
    assert.equal(evaluateMission('bio-mendel', { interacted: true, traitId: 'GUISANTE_COLOR', hasRecessiveOffspring: false }), false);
  });

  it('39. evaluateMission para chem-atomic (2F) y phys-energy (3F)', () => {
    assert.equal(evaluateMission('chem-atomic', { excited: false, photonWavelengthNm: 589.3 }), false);
    assert.equal(evaluateMission('chem-atomic', { excited: true, photonWavelengthNm: 0 }), false);
    assert.equal(evaluateMission('chem-atomic', { excited: true, photonWavelengthNm: 589.3 }), true);

    assert.equal(evaluateMission('phys-energy', { interacted: false, system: 'pendulum', worldId: 'LUNA' }), false);
    assert.equal(evaluateMission('phys-energy', { interacted: true, system: 'pendulum', worldId: 'LUNA' }), true);
    assert.equal(evaluateMission('phys-energy', { interacted: true, system: 'spring', worldId: 'TIERRA', totalInitialEnergyJ: 4.5 }), true);
    assert.equal(evaluateMission('phys-energy', { interacted: true, system: 'spring', worldId: 'TIERRA', totalInitialEnergyJ: 2.0 }), false);
  });

  it('40. getTextbookTutorInsight para 1F, 2F y 3F incluye todas las capas y 3 examQuestions sin rayas largas', () => {
    for (const modId of ['bio-mendel', 'chem-atomic', 'phys-energy']) {
      const insight = getTextbookTutorInsight(modId, {});
      assert.equal(insight.moduleId, modId);
      assert.ok(insight.trap && typeof insight.trap === 'object');
      assert.ok(insight.workedProblem && insight.workedProblem.stepsEs.length === 4);
      assert.equal(insight.cases.length, 2);
      assert.ok(insight.homeLab && insight.homeLab.moduleId === modId);
      assert.ok(insight.bridge && insight.bridge.moduleId === modId);
      assert.equal(insight.glossary.length, 2);
      assert.equal(insight.examQuestions.length, 3);
      assertNoEmDashDeep(insight, `insight(${modId})`);
    }
  });

  it('41. runScilabCli mendel --json ejecuta cruce monohibrido y dihibrido correctamente', async () => {
    const mono = await runCliCaptureJson(['mendel', '--trait', 'GUISANTE_COLOR', '--p1', 'Aa', '--p2', 'Aa', '--json']);
    assert.equal(mono.parsed.ratioLabelEs, '3:1');
    assert.deepEqual(mono.parsed.phenotypeCounts, { Amarillo: 3, Verde: 1 });
    assert.equal(mono.result.ratioLabelEs, '3:1');

    const di = await runCliCaptureJson(['mendel', '--dihybrid', '--p1', 'AaBb', '--p2', 'AaBb', '--json']);
    assert.equal(di.parsed.gridSize, 16);
    assert.equal(di.parsed.ratioLabelEs, '9:3:3:1');
  });

  it('42. runScilabCli atom --symbol Na --excited --json emite foton de 589.3 nm', async () => {
    const { parsed, result } = await runCliCaptureJson(['atom', '--symbol', 'Na', '--excited', '--json']);
    assert.equal(parsed.symbol, 'Na');
    assert.equal(parsed.excited, true);
    assert.equal(parsed.photonWavelengthNm, 589.3);
    assert.equal(result.photonWavelengthNm, 589.3);
  });

  it('43. runScilabCli atom --symbol H --bohr --n1 3 --n2 2 --z 1 --json devuelve transicion Balmer visible', async () => {
    const { parsed } = await runCliCaptureJson([
      'atom', '--symbol', 'H', '--bohr', '--n1', '3', '--n2', '2', '--z', '1', '--json',
    ]);
    assert.equal(parsed.symbol, 'H');
    assert.ok(parsed.bohrTransition);
    assert.equal(parsed.bohrTransition.mode, 'emission');
    assert.equal(parsed.bohrTransition.spectralRegionEs, 'Visible (Balmer)');
    assert.ok(Math.abs(parsed.bohrTransition.wavelengthNm - 656.11) < 0.3);
  });

  it('44. runScilabCli oscillator --system pendulum --world LUNA --length 1.5 --t 0.4 --json calcula periodo lunar y conserva energia', async () => {
    const { parsed } = await runCliCaptureJson([
      'oscillator', '--system', 'pendulum', '--world', 'LUNA', '--length', '1.5', '--t', '0.4', '--json',
    ]);
    assert.equal(parsed.system, 'pendulum');
    assert.equal(parsed.worldId, 'LUNA');
    assert.equal(parsed.energyConservedOk, true);
    assert.ok(parsed.periodS > 5.5);
  });
});
