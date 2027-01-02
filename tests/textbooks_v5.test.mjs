import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  OSMOSIS_CELL_PRESETS,
  SOLUTE_PRESETS,
  computeOsmosisState,
  buildOsmosisTimeCourse,
} from '../src/science/osmosis.mjs';
import {
  REACTION_PRESETS,
  checkEquationBalance,
  computeLimitingReactant,
} from '../src/science/stoichiometry.mjs';
import {
  REFERENCE_BULB_POWER_W,
  CIRCUIT_TOPOLOGIES,
  computeCircuitState,
} from '../src/science/circuits_ohm.mjs';
import {
  BIO_MISCONCEPTIONS,
  detectBioMisconception,
} from '../src/pedagogy/misconceptions_bio.mjs';
import {
  CHEM_MISCONCEPTIONS,
  detectChemMisconception,
} from '../src/pedagogy/misconceptions_chem.mjs';
import {
  PHYS_MISCONCEPTIONS,
  detectPhysMisconception,
} from '../src/pedagogy/misconceptions_phys.mjs';
import { buildWorkedProblem } from '../src/pedagogy/worked_problems.mjs';

const EM_DASH = '\u2014';

const BIO_IDS = ['bio-dna', 'bio-neuron', 'bio-microscopy', 'bio-cell', 'bio-osmosis', 'bio-mendel'];
const CHEM_IDS = ['chem-vsepr', 'chem-kinetics', 'chem-ph', 'chem-gas', 'chem-stoich', 'chem-atomic'];
const PHYS_IDS = ['phys-waves', 'phys-kepler', 'phys-projectile', 'phys-optics', 'phys-circuits', 'phys-energy'];
const ALL_MODULE_IDS = [...BIO_IDS, ...CHEM_IDS, ...PHYS_IDS];

function assertNoEmDashDeep(value, context = 'value') {
  if (typeof value === 'string') {
    assert.equal(
      value.includes(EM_DASH),
      false,
      `Se encontro raya larga (em-dash) en ${context}: "${value}"`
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

function assertValidTrapAlert(alert, moduleId) {
  assert.ok(alert && typeof alert === 'object', `Alerta nula o invalida para ${moduleId}`);
  for (const field of ['id', 'mythEs', 'truthEs', 'bookSourceEs']) {
    assert.equal(typeof alert[field], 'string', `Campo ${field} debe ser string en ${moduleId}`);
    assert.ok(alert[field].trim().length > 0, `Campo ${field} vacio en ${moduleId}`);
  }
  assertNoEmDashDeep(alert, `alert(${moduleId})`);
}

describe('osmosis.mjs (Modulo 1E)', () => {
  it('1. eritrocito en medio isotonico (~0.16 M NaCl / 300 mOsm/L) permanece NORMAL con V/V0 ~ 1.0', () => {
    const state = computeOsmosisState({
      cellType: 'eritrocito',
      soluteId: 'NaCl',
      extConcentrationM: 0.16,
      intOsmolarityMosm: 300,
    });
    assert.equal(state.tonicity, 'ISOTONICO');
    assert.equal(state.waterFlowDirection, 'EQUILIBRIO');
    assert.equal(state.cellState, 'NORMAL');
    assert.ok(Math.abs(state.volumeRatio - 1.0) < 0.05);
    assert.equal(state.turgorPressureMpa, 0);
  });

  it('2. eritrocito en medio hipotonico (0.04 M NaCl) sufre LISIS_HEMOLISIS con entrada de agua', () => {
    const state = computeOsmosisState({
      cellType: 'eritrocito',
      soluteId: 'NaCl',
      extConcentrationM: 0.04,
      intOsmolarityMosm: 300,
    });
    assert.equal(state.tonicity, 'HIPOTONICO');
    assert.equal(state.waterFlowDirection, 'ENTRANDO');
    assert.equal(state.cellState, 'LISIS_HEMOLISIS');
    assert.ok(state.deltaPiAtm > 0);
    assert.ok(state.volumeRatio > OSMOSIS_CELL_PRESETS.eritrocito.lysisVolumeRatio);
  });

  it('3. eritrocito en medio hipertonico (0.35 M NaCl) sufre CRENACION con salida de agua', () => {
    const state = computeOsmosisState({
      cellType: 'eritrocito',
      soluteId: 'NaCl',
      extConcentrationM: 0.35,
      intOsmolarityMosm: 300,
    });
    assert.equal(state.tonicity, 'HIPERTONICO');
    assert.equal(state.waterFlowDirection, 'SALIENDO');
    assert.equal(state.cellState, 'CRENACION');
    assert.ok(state.deltaPiAtm < 0);
    assert.ok(state.volumeRatio < OSMOSIS_CELL_PRESETS.eritrocito.crenationVolumeRatio);
  });

  it('4. celula vegetal en medio hipotonico entra en TURGENTE con turgorPressureMpa > 0 sin estallar', () => {
    const state = computeOsmosisState({
      cellType: 'vegetal',
      soluteId: 'NaCl',
      extConcentrationM: 0.04,
      intOsmolarityMosm: 300,
    });
    assert.equal(state.tonicity, 'HIPOTONICO');
    assert.equal(state.cellState, 'TURGENTE');
    assert.ok(state.turgorPressureMpa > 0);
    assert.ok(state.volumeRatio >= 1.0);
    assert.ok(state.volumeRatio <= OSMOSIS_CELL_PRESETS.vegetal.maxVolumeRatio);
  });

  it('5. celula vegetal en medio hipertonico (0.35 M NaCl) entra en PLASMOLISIS sin turgencia', () => {
    const state = computeOsmosisState({
      cellType: 'vegetal',
      soluteId: 'NaCl',
      extConcentrationM: 0.35,
      intOsmolarityMosm: 300,
    });
    assert.equal(state.tonicity, 'HIPERTONICO');
    assert.equal(state.cellState, 'PLASMOLISIS');
    assert.equal(state.turgorPressureMpa, 0);
    assert.ok(state.volumeRatio < OSMOSIS_CELL_PRESETS.vegetal.plasmolysisVolumeRatio);
  });

  it('6. buildOsmosisTimeCourse converge de forma suave y monotona hacia el equilibrio', () => {
    const params = { cellType: 'eritrocito', soluteId: 'NaCl', extConcentrationM: 0.35 };
    const target = computeOsmosisState(params);
    const series = buildOsmosisTimeCourse(params, 60, 20);

    assert.equal(series.length, 21);
    assert.equal(series[0].t, 0);
    assert.equal(series[0].volumeRatio, 1);
    assert.equal(series[series.length - 1].t, 60);

    for (let i = 1; i < series.length; i += 1) {
      assert.ok(series[i].t > series[i - 1].t);
      assert.ok(
        series[i].volumeRatio <= series[i - 1].volumeRatio,
        'En medio hipertonico el volumen debe decrecer monotonamente'
      );
      assert.ok(
        Math.abs(series[i].netFlux) <= Math.abs(series[i - 1].netFlux),
        'La magnitud del flujo neto debe decaer con el tiempo'
      );
    }
    const lastDiff = Math.abs(series[series.length - 1].volumeRatio - target.volumeRatio);
    assert.ok(lastDiff < 0.03, `La serie no convergio suficientemente cerca: diff=${lastDiff}`);
  });

  it('7. factores de van t Hoff (real vs ideal) y validacion de entradas en osmosis', () => {
    const realCaCl2 = computeOsmosisState({ soluteId: 'CaCl2', extConcentrationM: 0.1, useIdealVanTHoff: false });
    const idealCaCl2 = computeOsmosisState({ soluteId: 'CaCl2', extConcentrationM: 0.1, useIdealVanTHoff: true });
    assert.equal(realCaCl2.iFactor, SOLUTE_PRESETS.CaCl2.iReal);
    assert.equal(idealCaCl2.iFactor, SOLUTE_PRESETS.CaCl2.iIdeal);
    assert.ok(idealCaCl2.extOsmolarityMosm > realCaCl2.extOsmolarityMosm);

    assert.throws(() => computeOsmosisState({ cellType: 'hongos' }), RangeError);
    assert.throws(() => computeOsmosisState({ soluteId: 'KCl' }), RangeError);
  });
});

describe('stoichiometry.mjs (Modulo 2E)', () => {
  it('8. los 5 REACTION_PRESETS con sus coeficientes reales pasan checkEquationBalance como minimos', () => {
    const keys = Object.keys(REACTION_PRESETS);
    assert.equal(keys.length, 5);

    for (const id of keys) {
      const preset = REACTION_PRESETS[id];
      const rCoeffs = preset.reactants.map((sp) => sp.trueCoeff);
      const pCoeffs = preset.products.map((sp) => sp.trueCoeff);
      const res = checkEquationBalance(id, rCoeffs, pCoeffs);

      assert.equal(res.isBalanced, true, `${id} deberia estar balanceada`);
      assert.equal(res.isMinimalInteger, true, `${id} deberia tener coeficientes enteros minimos`);
      assert.equal(res.gcd, 1);
    }
  });

  it('9. multiplos no minimos (4 H2 + 2 O2 -> 4 H2O) marcan isBalanced=true e isMinimalInteger=false', () => {
    const res = checkEquationBalance('AGUA', [4, 2], [4]);
    assert.equal(res.isBalanced, true);
    assert.equal(res.isMinimalInteger, false);
    assert.equal(res.gcd, 2);
  });

  it('10. coeficientes desbalanceados son rechazados con isBalanced=false', () => {
    const res = checkEquationBalance('AGUA', [1, 1], [1]);
    assert.equal(res.isBalanced, false);
    assert.equal(res.isMinimalInteger, false);
    assert.equal(res.atomBalance.O.equal, false);
  });

  it('11. computeLimitingReactant identifica reactivo limitante y en exceso en AMONIACO', () => {
    const res = computeLimitingReactant({ reactionId: 'AMONIACO', reactantMoles: [1.0, 2.0] });
    assert.equal(res.limitingFormula, 'H2');
    assert.equal(res.isStoichiometricMix, false);
    assert.equal(res.excessReactants.length, 1);
    assert.equal(res.excessReactants[0].formula, 'N2');
    assert.ok(Math.abs(res.productsFormed[0].molesFormed - 4 / 3) < 1e-6);
    assert.ok(Math.abs(res.totalMassBeforeG - res.totalMassAfterG) < 1e-5);
    assert.equal(res.massConserved, true);
  });

  it('12. conservacion exacta de masa de Lavoisier (< 1e-5 g) en los 5 presets', () => {
    const inputs = {
      AGUA: [3.2, 1.1],
      METANO: [2.5, 4.0],
      AMONIACO: [1.5, 5.2],
      NEUTRALIZACION: [1.2, 0.8],
      FOTOSINTESIS: [9.0, 7.5],
    };
    for (const [id, moles] of Object.entries(inputs)) {
      const res = computeLimitingReactant({ reactionId: id, reactantMoles: moles });
      assert.ok(
        Math.abs(res.totalMassBeforeG - res.totalMassAfterG) < 1e-5,
        `Masa no conservada en ${id}: diff=${res.massDifferenceG}`
      );
      assert.equal(res.massConserved, true);
    }
  });

  it('13. computeLimitingReactant calcula correctamente el porcentaje de rendimiento (% yield)', () => {
    const baseline = computeLimitingReactant({ reactionId: 'AGUA', reactantMoles: [2.0, 1.0] });
    const theoMass = baseline.productsFormed[0].theoreticalMassG;
    const withYield = computeLimitingReactant({
      reactionId: 'AGUA',
      reactantMoles: [2.0, 1.0],
      actualYieldG: theoMass * 0.75,
    });
    assert.ok(Math.abs(withYield.percentYield - 75) < 1e-6);
    assert.equal(baseline.percentYield, null);
  });

  it('14. mezcla estequiometrica exacta marca isStoichiometricMix=true y 0 reactivos en exceso', () => {
    const res = computeLimitingReactant({ reactionId: 'METANO', reactantMoles: [1.0, 2.0] });
    assert.equal(res.isStoichiometricMix, true);
    assert.equal(res.excessReactants.length, 0);
    assert.deepEqual(res.limitingFormulas, ['CH4', 'O2']);
  });
});

describe('circuits_ohm.mjs (Modulo 3E)', () => {
  it('15. topologia serie (6, 12, 12 Ohm a 12 V) produce Req=30 Ohm, I=0.4 A y P=4.8 W', () => {
    const state = computeCircuitState({
      voltageV: 12,
      resistancesOhm: [6, 12, 12],
      topology: 'serie',
    });
    assert.ok(Math.abs(state.equivalentResistanceOhm - 30) < 1e-6);
    assert.ok(Math.abs(state.totalCurrentA - 0.4) < 1e-6);
    assert.ok(Math.abs(state.totalPowerW - 4.8) < 1e-6);
    assert.equal(state.kvlCheckOk, true);
    assert.equal(state.kclCheckOk, true);
    assert.equal(state.fuseBlown, false);
  });

  it('16. topologia paralelo (6, 12, 12 Ohm a 12 V) produce Req=3 Ohm, I=4 A y P=48 W', () => {
    const state = computeCircuitState({
      voltageV: 12,
      resistancesOhm: [6, 12, 12],
      topology: 'paralelo',
    });
    assert.ok(Math.abs(state.equivalentResistanceOhm - 3) < 1e-6);
    assert.ok(Math.abs(state.totalCurrentA - 4) < 1e-6);
    assert.ok(Math.abs(state.totalPowerW - 48) < 1e-6);
    assert.equal(state.kvlCheckOk, true);
    assert.equal(state.kclCheckOk, true);
  });

  it('17. topologia mixto (6 + (12 || 12)) a 12 V produce Req=12 Ohm, I=1 A y P=12 W', () => {
    const state = computeCircuitState({
      voltageV: 12,
      resistancesOhm: [6, 12, 12],
      topology: 'mixto',
    });
    assert.ok(Math.abs(state.equivalentResistanceOhm - 12) < 1e-6);
    assert.ok(Math.abs(state.totalCurrentA - 1) < 1e-6);
    assert.ok(Math.abs(state.totalPowerW - 12) < 1e-6);
    assert.equal(state.kvlCheckOk, true);
    assert.equal(state.kclCheckOk, true);
    assert.ok(Math.abs(state.elements[1].currentA - 0.5) < 1e-6);
    assert.ok(Math.abs(state.elements[2].currentA - 0.5) < 1e-6);
  });

  it('18. invariantes KVL y KCL se cumplen en las 3 topologias con 2 y 3 resistencias', () => {
    assert.equal(CIRCUIT_TOPOLOGIES.length, 3);
    for (const topo of CIRCUIT_TOPOLOGIES) {
      const s2 = computeCircuitState({ voltageV: 18, resistancesOhm: [6, 12], topology: topo.id, fuseLimitA: 20 });
      const s3 = computeCircuitState({ voltageV: 18, resistancesOhm: [4, 8, 12], topology: topo.id, fuseLimitA: 20 });
      assert.equal(s2.kvlCheckOk, true, `KVL fallo en ${topo.id} (2R)`);
      assert.equal(s2.kclCheckOk, true, `KCL fallo en ${topo.id} (2R)`);
      assert.equal(s3.kvlCheckOk, true, `KVL fallo en ${topo.id} (3R)`);
      assert.equal(s3.kclCheckOk, true, `KCL fallo en ${topo.id} (3R)`);
    }
  });

  it('19. interruptor abierto corta la corriente, potencia y brillo a cero', () => {
    const state = computeCircuitState({
      voltageV: 12,
      resistancesOhm: [6, 12, 12],
      topology: 'paralelo',
      switchClosed: false,
    });
    assert.equal(state.switchClosed, false);
    assert.equal(state.rawCurrentA, 0);
    assert.equal(state.totalCurrentA, 0);
    assert.equal(state.totalPowerW, 0);
    assert.equal(state.fuseBlown, false);
    assert.equal(state.electronDriftVisualSpeed, 0);
    assert.ok(state.elements.every((el) => el.currentA === 0 && el.powerW === 0 && el.brightnessRatio === 0));
  });

  it('20. fusible se funde cuando rawCurrentA > fuseLimitA y apaga el circuito', () => {
    const state = computeCircuitState({
      voltageV: 12,
      resistancesOhm: [6, 12, 12],
      topology: 'paralelo',
      fuseLimitA: 3.5,
      switchClosed: true,
    });
    assert.ok(state.rawCurrentA > 3.5);
    assert.equal(state.fuseBlown, true);
    assert.equal(state.overload, true);
    assert.equal(state.totalCurrentA, 0);
    assert.equal(state.totalPowerW, 0);
    assert.equal(state.electronDriftVisualSpeed, 0);
  });

  it('21. brillo normalizado usa REFERENCE_BULB_POWER_W=24 W y valida entradas invalidas', () => {
    assert.equal(REFERENCE_BULB_POWER_W, 24);
    const state = computeCircuitState({
      voltageV: 12,
      resistancesOhm: [6, 12, 12],
      topology: 'paralelo',
    });
    assert.ok(Math.abs(state.elements[0].powerW - 24) < 1e-6);
    assert.ok(Math.abs(state.elements[0].brightnessRatio - 1) < 1e-6);

    assert.throws(() => computeCircuitState({ voltageV: -5 }), RangeError);
    assert.throws(() => computeCircuitState({ resistancesOhm: [6] }), RangeError);
    assert.throws(() => computeCircuitState({ topology: 'estrella' }), RangeError);
    assert.throws(() => computeCircuitState({ fuseLimitA: 0 }), RangeError);
  });
});

describe('misconceptions_bio/chem/phys.mjs (54 trampas de examen)', () => {
  it('22. BIO_MISCONCEPTIONS tiene 6 modulos, 3 trampas cada uno (18) y 0 em-dashes', () => {
    assert.deepEqual(Object.keys(BIO_MISCONCEPTIONS).sort(), [...BIO_IDS].sort());
    let count = 0;
    for (const id of BIO_IDS) {
      assert.equal(BIO_MISCONCEPTIONS[id].length, 3, `${id} debe tener 3 trampas`);
      count += BIO_MISCONCEPTIONS[id].length;
    }
    assert.equal(count, 18);
    assertNoEmDashDeep(BIO_MISCONCEPTIONS, 'BIO_MISCONCEPTIONS');
  });

  it('23. CHEM_MISCONCEPTIONS tiene 6 modulos, 3 trampas cada uno (18) y 0 em-dashes', () => {
    assert.deepEqual(Object.keys(CHEM_MISCONCEPTIONS).sort(), [...CHEM_IDS].sort());
    let count = 0;
    for (const id of CHEM_IDS) {
      assert.equal(CHEM_MISCONCEPTIONS[id].length, 3, `${id} debe tener 3 trampas`);
      count += CHEM_MISCONCEPTIONS[id].length;
    }
    assert.equal(count, 18);
    assertNoEmDashDeep(CHEM_MISCONCEPTIONS, 'CHEM_MISCONCEPTIONS');
  });

  it('24. PHYS_MISCONCEPTIONS tiene 6 modulos, 3 trampas cada uno (18) y 0 em-dashes', () => {
    assert.deepEqual(Object.keys(PHYS_MISCONCEPTIONS).sort(), [...PHYS_IDS].sort());
    let count = 0;
    for (const id of PHYS_IDS) {
      assert.equal(PHYS_MISCONCEPTIONS[id].length, 3, `${id} debe tener 3 trampas`);
      count += PHYS_MISCONCEPTIONS[id].length;
    }
    assert.equal(count, 18);
    assertNoEmDashDeep(PHYS_MISCONCEPTIONS, 'PHYS_MISCONCEPTIONS');
  });

  it('25. el catalogo total suma exactamente 54 trampas con IDs unicos y sin em-dashes', () => {
    const allTraps = [
      ...Object.values(BIO_MISCONCEPTIONS).flat(),
      ...Object.values(CHEM_MISCONCEPTIONS).flat(),
      ...Object.values(PHYS_MISCONCEPTIONS).flat(),
    ];
    assert.equal(allTraps.length, 54);
    const uniqueIds = new Set(allTraps.map((t) => t.id));
    assert.equal(uniqueIds.size, 54);
  });

  it('26. detectBioMisconception devuelve alertas validas y reacciona al estado en vivo', () => {
    for (const id of BIO_IDS) {
      assertValidTrapAlert(detectBioMisconception(id, {}), id);
    }
    assert.equal(detectBioMisconception('bio-dna', { isSilentMutation: true }).id, 'dna-silent-mutation-no-mrna-change');
    assert.equal(detectBioMisconception('bio-neuron', { myelinated: false }).id, 'neuron-myelin-blocks-signal');
    assert.equal(detectBioMisconception('bio-microscopy', { focusZ: 0.9 }).id, 'microscopy-out-of-focus-means-low-na');
    assert.equal(detectBioMisconception('bio-cell', { cellType: 'vegetal' }).id, 'cell-plant-only-chloroplasts');
    assert.equal(detectBioMisconception('bio-osmosis', { tonicity: 'hipotonico' }).id, 'osmosis-plant-bursts-hypotonic');
    assert.equal(detectBioMisconception('bio-inexistente', {}), null);
  });

  it('27. detectChemMisconception devuelve alertas validas y reacciona al estado en vivo', () => {
    for (const id of CHEM_IDS) {
      assertValidTrapAlert(detectChemMisconception(id, {}), id);
    }
    assert.equal(detectChemMisconception('chem-vsepr', { molId: 'H2O' }).id, 'vsepr-lone-pairs-water');
    assert.equal(detectChemMisconception('chem-kinetics', { catalyst: true }).id, 'kinetics-catalyst-yield');
    assert.equal(detectChemMisconception('chem-ph', { acidId: 'CH3COOH', nearEquivalence: true }).id, 'ph-weak-acid-equivalence');
    assert.equal(detectChemMisconception('chem-gas', { gasId: 'CO2' }).id, 'gas-ek-vs-vrms');
    assert.equal(detectChemMisconception('chem-stoich', { subscriptChanged: true }).id, 'stoich-subscripts-balance');
    assert.equal(detectChemMisconception('chem-inexistente', {}), null);
  });

  it('28. detectPhysMisconception devuelve alertas validas y reacciona al estado en vivo', () => {
    for (const id of PHYS_IDS) {
      assertValidTrapAlert(detectPhysMisconception(id, {}), id);
    }
    assert.equal(detectPhysMisconception('phys-waves', { phaseRad: 3.14 }).id, 'waves-destructive-energy-lost');
    assert.equal(detectPhysMisconception('phys-kepler', { eccentricity: 1.1 }).id, 'kepler-escape-means-no-gravity');
    assert.equal(detectPhysMisconception('phys-projectile', { angleDeg: 80 }).id, 'proj-angle-90-max-range');
    assert.equal(detectPhysMisconception('phys-optics', { n1: 1.0, n2: 1.52, theta1Deg: 50 }).id, 'optics-tir-air-to-glass');
    assert.equal(detectPhysMisconception('phys-circuits', { topology: 'paralelo' }).id, 'circuits-parallel-increases-r');
    assert.equal(detectPhysMisconception('phys-inexistente', {}), null);
  });
});

describe('worked_problems.mjs (Solucionador paso a paso)', () => {
  it('29. los 6 modulos de Biologia generan 4 pasos no vacios y finalAnswerEs', () => {
    for (const id of BIO_IDS) {
      const wp = buildWorkedProblem(id, {});
      assert.equal(wp.moduleId, id);
      assert.equal(Array.isArray(wp.stepsEs), true);
      assert.equal(wp.stepsEs.length, 4, `${id} debe tener 4 pasos`);
      for (const step of wp.stepsEs) {
        assert.ok(typeof step === 'string' && step.trim().length > 0);
      }
      assert.ok(typeof wp.finalAnswerEs === 'string' && wp.finalAnswerEs.trim().length > 0);
    }
  });

  it('30. los 6 modulos de Quimica generan 4 pasos no vacios y finalAnswerEs', () => {
    for (const id of CHEM_IDS) {
      const wp = buildWorkedProblem(id, {});
      assert.equal(wp.moduleId, id);
      assert.equal(wp.stepsEs.length, 4, `${id} debe tener 4 pasos`);
      for (const step of wp.stepsEs) {
        assert.ok(typeof step === 'string' && step.trim().length > 0);
      }
      assert.ok(typeof wp.finalAnswerEs === 'string' && wp.finalAnswerEs.trim().length > 0);
    }
  });

  it('31. los 6 modulos de Fisica generan 4 pasos no vacios y finalAnswerEs', () => {
    for (const id of PHYS_IDS) {
      const wp = buildWorkedProblem(id, {});
      assert.equal(wp.moduleId, id);
      assert.equal(wp.stepsEs.length, 4, `${id} debe tener 4 pasos`);
      for (const step of wp.stepsEs) {
        assert.ok(typeof step === 'string' && step.trim().length > 0);
      }
      assert.ok(typeof wp.finalAnswerEs === 'string' && wp.finalAnswerEs.trim().length > 0);
    }
  });

  it('32. cero em-dashes en todos los campos de los 18 problemas resueltos', () => {
    for (const id of ALL_MODULE_IDS) {
      const wp = buildWorkedProblem(id, {});
      assertNoEmDashDeep(wp, `workedProblem(${id})`);
    }
  });

  it('33. los valores vivos cambian deterministicamente la solucion en bio, chem y phys', () => {
    const wpOsmHypo = buildWorkedProblem('bio-osmosis', { cInM: 0.3, cOutM: 0.05, tempK: 310 });
    const wpOsmHyper = buildWorkedProblem('bio-osmosis', { cInM: 0.1, cOutM: 0.4, tempK: 310 });
    assert.ok(wpOsmHypo.finalAnswerEs.includes('hipotonica'));
    assert.ok(wpOsmHyper.finalAnswerEs.includes('hipertonica'));

    const wpPhAcid = buildWorkedProblem('chem-ph', { ph: 2.0 });
    const wpPhBase = buildWorkedProblem('chem-ph', { ph: 11.5 });
    assert.ok(wpPhAcid.finalAnswerEs.includes('acida'));
    assert.ok(wpPhBase.finalAnswerEs.includes('basica'));

    const wpSerie = buildWorkedProblem('phys-circuits', { voltageV: 12, r1Ohm: 6, r2Ohm: 12, topology: 'serie' });
    const wpPar = buildWorkedProblem('phys-circuits', { voltageV: 12, r1Ohm: 6, r2Ohm: 12, topology: 'paralelo' });
    assert.ok(wpSerie.finalAnswerEs.includes('18.00 ohm'));
    assert.ok(wpPar.finalAnswerEs.includes('4.00 ohm'));
  });

  it('34. buildWorkedProblem devuelve null ante un moduleId desconocido', () => {
    assert.equal(buildWorkedProblem('modulo-desconocido', {}), null);
  });
});
