import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CELL_TYPES,
  MITOSIS_STAGES,
  computeMitosisState,
  computeMitoticIndex,
  getOrganellesForCell,
} from '../src/science/cell_mitosis.mjs';
import {
  ACID_PRESETS,
  buildTitrationCurve,
  computeTitrationPoint,
  indicatorColorHex,
} from '../src/science/acid_base.mjs';
import {
  GAS_SPECIES,
  buildIsothermCurve,
  computeIdealGasState,
} from '../src/science/ideal_gas.mjs';
import {
  GRAVITY_WORLDS,
  buildProjectileTrajectory,
  computeProjectileMetrics,
  sampleProjectileAt,
} from '../src/science/projectiles.mjs';
import {
  OPTICAL_MEDIA,
  computeOpticalFiber,
  computeSnellRefraction,
} from '../src/science/optics_snell.mjs';
import {
  BACHILLERATO_GUIDES,
  evaluateMission,
  generateStudentLabReportMarkdown,
} from '../src/pedagogy/bachillerato.mjs';

const EXPECTED_MODULE_IDS = [
  'bio-dna',
  'bio-neuron',
  'bio-microscopy',
  'bio-cell',
  'chem-vsepr',
  'chem-kinetics',
  'chem-ph',
  'chem-gas',
  'phys-waves',
  'phys-kepler',
  'phys-projectile',
  'phys-optics',
];

function collectStrings(value, acc = []) {
  if (typeof value === 'string') {
    acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, acc);
    }
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      collectStrings(value[key], acc);
    }
  }
  return acc;
}

// ---------------------------------------------------------------------------
// 1. cell_mitosis.mjs
// ---------------------------------------------------------------------------

test('cell_mitosis: organelos animal vs vegetal (cloroplasto y pared_celular solo en vegetal)', () => {
  const animal = getOrganellesForCell(CELL_TYPES.ANIMAL);
  const vegetal = getOrganellesForCell(CELL_TYPES.VEGETAL);

  const animalIds = new Set(animal.map((o) => o.id));
  const vegetalIds = new Set(vegetal.map((o) => o.id));

  assert.equal(animalIds.has('cloroplasto'), false);
  assert.equal(animalIds.has('pared_celular'), false);
  assert.equal(animalIds.has('lisosoma'), true);

  assert.equal(vegetalIds.has('cloroplasto'), true);
  assert.equal(vegetalIds.has('pared_celular'), true);
  assert.equal(vegetalIds.has('lisosoma'), false);

  const animalVacuola = animal.find((o) => o.id === 'vacuola');
  const vegetalVacuola = vegetal.find((o) => o.id === 'vacuola');
  assert.ok(vegetalVacuola.radius > animalVacuola.radius);
});

test('cell_mitosis: cubre las 6 etapas de mitosis en [0, 1]', () => {
  assert.equal(MITOSIS_STAGES.length, 6);
  assert.deepEqual(
    MITOSIS_STAGES.map((s) => s.id),
    ['interfase', 'profase', 'metafase', 'anafase', 'telofase', 'citocinesis'],
  );

  assert.equal(computeMitosisState(0.0).stageId, 'interfase');
  assert.equal(computeMitosisState(0.25).stageId, 'profase');
  assert.equal(computeMitosisState(0.45).stageId, 'metafase');
  assert.equal(computeMitosisState(0.62).stageId, 'anafase');
  assert.equal(computeMitosisState(0.80).stageId, 'telofase');
  assert.equal(computeMitosisState(0.95).stageId, 'citocinesis');
});

test('cell_mitosis: duplicacion y reparto de ADN (2C -> 4C -> 2C) y celulas hijas', () => {
  const g1 = computeMitosisState(0.0, 4);
  const sPhase = computeMitosisState(0.10, 4);
  const meta = computeMitosisState(0.45, 4);
  const ana = computeMitosisState(0.62, 4);
  const cyto = computeMitosisState(0.95, 4);

  assert.equal(g1.dnaContentC, 2);
  assert.equal(g1.daughterCells, 1);

  assert.ok(sPhase.dnaContentC > 2 && sPhase.dnaContentC < 4);

  assert.equal(meta.dnaContentC, 4);
  assert.equal(meta.daughterCells, 1);

  assert.equal(ana.dnaContentC, 4);
  assert.equal(ana.daughterCells, 1);

  assert.equal(cyto.dnaContentC, 2);
  assert.equal(cyto.daughterCells, 2);
});

test('cell_mitosis: alineacion en metafase y separacion de cromatidas en anafase', () => {
  const meta = computeMitosisState(0.45, 4);
  assert.equal(meta.chromosomeCoords.length, 4);
  assert.equal(meta.chromatidSeparationUm, 0);
  for (const chr of meta.chromosomeCoords) {
    assert.equal(chr.centromere[0], 0);
    assert.equal(chr.left[0], 0);
    assert.equal(chr.right[0], 0);
  }

  const ana = computeMitosisState(0.62, 4);
  assert.ok(ana.chromatidSeparationUm > 0);
  for (const chr of ana.chromosomeCoords) {
    assert.ok(chr.left[0] < 0);
    assert.ok(chr.right[0] > 0);
  }
});

test('cell_mitosis: calculo de indice mitotico y clasificacion tisular', () => {
  const reposo = computeMitoticIndex({ dividingCells: 0, totalCells: 100 });
  assert.equal(reposo.mitoticIndexPct, 0);
  assert.match(reposo.tissueActivity, /Reposo/);

  const baja = computeMitoticIndex({ dividingCells: 3, totalCells: 100 });
  assert.equal(baja.mitoticIndexPct, 3);
  assert.match(baja.tissueActivity, /Baja/);

  const moderada = computeMitoticIndex({ dividingCells: 10, totalCells: 100 });
  assert.equal(moderada.mitoticIndexPct, 10);
  assert.match(moderada.tissueActivity, /Moderada/);

  const alta = computeMitoticIndex({ dividingCells: 25, totalCells: 100 });
  assert.equal(alta.mitoticIndexPct, 25);
  assert.match(alta.tissueActivity, /Alta/);

  assert.throws(() => computeMitoticIndex({ dividingCells: 120, totalCells: 100 }), RangeError);
});

// ---------------------------------------------------------------------------
// 2. acid_base.mjs
// ---------------------------------------------------------------------------

test('acid_base: titulacion HCl + NaOH (pH < 2 inicio, pH = 7.0 exacto en 25 mL, pH > 11 exceso)', () => {
  const inicio = computeTitrationPoint({
    acidId: 'HCL',
    acidVolMl: 25,
    acidConcM: 0.10,
    baseConcM: 0.10,
    baseAddedMl: 0,
  });
  assert.ok(inicio.ph < 2);
  assert.ok(Math.abs(inicio.ph - 1.0) < 1e-6);
  assert.equal(inicio.classificationEs, 'Ácido');

  const equiv = computeTitrationPoint({
    acidId: 'HCL',
    acidVolMl: 25,
    acidConcM: 0.10,
    baseConcM: 0.10,
    baseAddedMl: 25,
  });
  assert.equal(equiv.equivalenceVolMl, 25);
  assert.equal(equiv.ph, 7.0);
  assert.equal(equiv.nearEquivalence, true);
  assert.equal(equiv.classificationEs, 'Neutro');

  const exceso = computeTitrationPoint({
    acidId: 'HCL',
    acidVolMl: 25,
    acidConcM: 0.10,
    baseConcM: 0.10,
    baseAddedMl: 35,
  });
  assert.ok(exceso.ph > 11);
  assert.equal(exceso.classificationEs, 'Básico');
});

test('acid_base: buffer Henderson-Hasselbalch en CH3COOH (pH == pKa = 4.76 a 12.5 mL)', () => {
  const halfEquiv = computeTitrationPoint({
    acidId: 'CH3COOH',
    acidVolMl: 25,
    acidConcM: 0.10,
    baseConcM: 0.10,
    baseAddedMl: 12.5,
  });

  assert.equal(ACID_PRESETS.CH3COOH.pKa, 4.76);
  assert.ok(Math.abs(halfEquiv.ph - ACID_PRESETS.CH3COOH.pKa) < 0.01);
  assert.equal(halfEquiv.classificationEs, 'Ácido');
});

test('acid_base: punto de equivalencia en CH3COOH + NaOH tiene pH > 8', () => {
  const equivWeak = computeTitrationPoint({
    acidId: 'CH3COOH',
    acidVolMl: 25,
    acidConcM: 0.10,
    baseConcM: 0.10,
    baseAddedMl: 25,
  });

  assert.equal(equivWeak.equivalenceVolMl, 25);
  assert.ok(equivWeak.ph > 8);
  assert.equal(equivWeak.classificationEs, 'Básico');
});

test('acid_base: colores de indicadores fenolftaleina, bromotimol y universal', () => {
  assert.equal(indicatorColorHex(4.0, 'fenolftaleina'), '#e2e8f0');
  assert.equal(indicatorColorHex(10.5, 'fenolftaleina'), '#ec4899');
  const transFeno = indicatorColorHex(9.1, 'fenolftaleina');
  assert.notEqual(transFeno, '#e2e8f0');
  assert.notEqual(transFeno, '#ec4899');

  assert.equal(indicatorColorHex(5.0, 'bromotimol'), '#facc15');
  assert.equal(indicatorColorHex(7.0, 'bromotimol'), '#10b981');
  assert.equal(indicatorColorHex(8.5, 'bromotimol'), '#3b82f6');

  assert.equal(indicatorColorHex(2.0, 'universal'), '#ef4444');
  assert.equal(indicatorColorHex(7.0, 'universal'), '#22c55e');
  assert.equal(indicatorColorHex(12.0, 'universal'), '#8b5cf6');
});

test('acid_base: buildTitrationCurve genera curva estrictamente creciente', () => {
  const curve = buildTitrationCurve({ acidId: 'HCL', acidVolMl: 25, acidConcM: 0.10, baseConcM: 0.10 }, 50, 2.5);
  assert.equal(curve.length, 21);
  assert.equal(curve[0].baseAddedMl, 0);
  assert.equal(curve[curve.length - 1].baseAddedMl, 50);

  for (let i = 1; i < curve.length; i++) {
    assert.ok(curve[i].ph > curve[i - 1].ph);
  }
});

// ---------------------------------------------------------------------------
// 3. ideal_gas.mjs
// ---------------------------------------------------------------------------

test('ideal_gas: volumen molar estandar (1 mol, 273.15 K, 22.414 L) da ~1.00 atm', () => {
  const std = computeIdealGasState({
    moles: 1.0,
    temperatureK: 273.15,
    volumeL: 22.414,
    gasId: 'N2',
  });

  assert.ok(Math.abs(std.pressureAtm - 1.0) < 1e-4);
  assert.ok(Math.abs(std.temperatureC - 0) < 1e-9);
  assert.equal(std.safetyWarning, null);
});

test('ideal_gas: Ley de Boyle (P1 * V1 == P2 * V2) a T y n constantes', () => {
  const s1 = computeIdealGasState({ moles: 1.5, temperatureK: 310, volumeL: 12 });
  const s2 = computeIdealGasState({ moles: 1.5, temperatureK: 310, volumeL: 36 });

  assert.ok(Math.abs(s1.pressureAtm * s1.volumeL - s2.pressureAtm * s2.volumeL) < 1e-12);
  assert.ok(Math.abs(s1.pressureAtm / s2.pressureAtm - 3) < 1e-12);

  const isotherm = buildIsothermCurve({ moles: 1.5, temperatureK: 310, minVolL: 10, maxVolL: 40, steps: 10 });
  const pv0 = isotherm[0].pressureAtm * isotherm[0].volumeL;
  for (const pt of isotherm) {
    assert.ok(Math.abs(pt.pressureAtm * pt.volumeL - pv0) < 1e-12);
  }
});

test('ideal_gas: vRmsMs mayor en Helio (4 g/mol) que en CO2 (44 g/mol)', () => {
  const he = computeIdealGasState({ gasId: 'HE', temperatureK: 300, volumeL: 24.6 });
  const co2 = computeIdealGasState({ gasId: 'CO2', temperatureK: 300, volumeL: 24.6 });

  assert.equal(GAS_SPECIES.HE.molarMassG, 4.0);
  assert.ok(GAS_SPECIES.CO2.molarMassG > 44.0);
  assert.ok(he.vRmsMs > co2.vRmsMs);

  const expectedRatio = Math.sqrt(GAS_SPECIES.CO2.molarMassG / GAS_SPECIES.HE.molarMassG);
  assert.ok(Math.abs(he.vRmsMs / co2.vRmsMs - expectedRatio) < 1e-12);
  assert.ok(Math.abs(he.avgKineticKjMol - co2.avgKineticKjMol) < 1e-12);
});

test('ideal_gas: advertencia de alta presion sobre 4.5 atm y validacion de entradas', () => {
  const safe = computeIdealGasState({ moles: 1, temperatureK: 300, volumeL: 10 });
  assert.ok(safe.pressureAtm <= 4.5);
  assert.equal(safe.safetyWarning, null);

  const over = computeIdealGasState({ moles: 2, temperatureK: 350, volumeL: 5 });
  assert.ok(over.pressureAtm > 4.5);
  assert.match(over.safetyWarning, /alta presion/i);

  assert.throws(() => computeIdealGasState({ volumeL: 0 }), Error);
  assert.throws(() => computeIdealGasState({ gasId: 'AR' }), Error);
});

// ---------------------------------------------------------------------------
// 4. projectiles.mjs
// ---------------------------------------------------------------------------

test('projectiles: alcance maximo a 45 grados en suelo plano y simetria complementaria', () => {
  const base = { v0: 25, gravity: GRAVITY_WORLDS.TIERRA.g, y0: 0 };
  const r15 = computeProjectileMetrics({ ...base, angleDeg: 15 }).rangeM;
  const r30 = computeProjectileMetrics({ ...base, angleDeg: 30 }).rangeM;
  const r45 = computeProjectileMetrics({ ...base, angleDeg: 45 }).rangeM;
  const r60 = computeProjectileMetrics({ ...base, angleDeg: 60 }).rangeM;
  const r75 = computeProjectileMetrics({ ...base, angleDeg: 75 }).rangeM;

  assert.ok(r45 > r15);
  assert.ok(r45 > r30);
  assert.ok(r45 > r60);
  assert.ok(r45 > r75);
  assert.ok(Math.abs(r30 - r60) < 1e-9);
});

test('projectiles: mayor alcance en LUNA que en MARTE y TIERRA', () => {
  const shot = { v0: 20, angleDeg: 45, y0: 0 };
  const tierra = computeProjectileMetrics({ ...shot, gravity: GRAVITY_WORLDS.TIERRA.g });
  const marte = computeProjectileMetrics({ ...shot, gravity: GRAVITY_WORLDS.MARTE.g });
  const luna = computeProjectileMetrics({ ...shot, gravity: GRAVITY_WORLDS.LUNA.g });

  assert.ok(luna.rangeM > marte.rangeM);
  assert.ok(marte.rangeM > tierra.rangeM);
  assert.ok(luna.flightTimeS > tierra.flightTimeS);
});

test('projectiles: deteccion hitsTarget dentro y fuera de tolerancia', () => {
  const base = { v0: 20, angleDeg: 45, gravity: 9.81, y0: 0 };
  const exactRange = computeProjectileMetrics(base).rangeM;

  const hit = computeProjectileMetrics({
    ...base,
    targetDistanceM: exactRange + 1.0,
    targetToleranceM: 1.5,
  });
  assert.equal(hit.hitsTarget, true);

  const miss = computeProjectileMetrics({
    ...base,
    targetDistanceM: exactRange + 2.0,
    targetToleranceM: 1.5,
  });
  assert.equal(miss.hitsTarget, false);
});

test('projectiles: conservacion exacta de energia mecanica Ec + Ep == Em en todo instante t', () => {
  const params = { v0: 24, angleDeg: 53, gravity: 9.81, y0: 4.5, massKg: 2.3 };
  const trajectory = buildProjectileTrajectory(params, 50);
  assert.equal(trajectory.length, 50);

  const em0 = trajectory[0].totalEnergyJ;
  for (const pt of trajectory) {
    assert.equal(pt.totalEnergyJ, em0);
    assert.equal(pt.kineticEnergyJ + pt.potentialEnergyJ, pt.totalEnergyJ);
    assert.ok(pt.kineticEnergyJ >= 0);
    assert.ok(pt.potentialEnergyJ >= 0);
  }
});

test('projectiles: sampleProjectileAt acota t e impacta en y = 0 y x = rangeM', () => {
  const params = { v0: 18, angleDeg: 40, gravity: 9.81, y0: 2 };
  const metrics = computeProjectileMetrics(params);

  const start = sampleProjectileAt(-5, params);
  assert.equal(start.t, 0);
  assert.equal(start.x, 0);
  assert.equal(start.y, 2);

  const impact = sampleProjectileAt(metrics.flightTimeS + 10, params);
  assert.equal(impact.t, metrics.flightTimeS);
  assert.equal(impact.y, 0);
  assert.equal(impact.x, metrics.rangeM);
});

// ---------------------------------------------------------------------------
// 5. optics_snell.mjs
// ---------------------------------------------------------------------------

test('optics_snell: refraccion aire -> vidrio cumple refractedDeg < incidentDeg y Ley de Snell', () => {
  const res = computeSnellRefraction({
    n1: OPTICAL_MEDIA.AIRE.n,
    n2: OPTICAL_MEDIA.VIDRIO.n,
    incidentDeg: 40,
    laserNm: 532,
  });

  assert.equal(res.totalInternalReflection, false);
  assert.equal(res.criticalAngleDeg, null);
  assert.ok(res.refractedDeg < res.incidentDeg);
  assert.ok(res.speed2KmS < res.speed1KmS);

  const lhs = res.n1 * Math.sin((res.incidentDeg * Math.PI) / 180);
  const rhs = res.n2 * Math.sin((res.refractedDeg * Math.PI) / 180);
  assert.ok(Math.abs(lhs - rhs) < 1e-12);
});

test('optics_snell: angulo critico vidrio (1.52) -> aire (1.0003) es ~41.16 grados', () => {
  const res = computeSnellRefraction({
    n1: OPTICAL_MEDIA.VIDRIO.n,
    n2: OPTICAL_MEDIA.AIRE.n,
    incidentDeg: 25,
  });

  assert.ok(res.criticalAngleDeg !== null);
  assert.ok(Math.abs(res.criticalAngleDeg - 41.16) < 0.02);
  assert.equal(res.totalInternalReflection, false);
});

test('optics_snell: reflexion interna total a 50 grados con reflectancePct === 100', () => {
  const res = computeSnellRefraction({
    n1: OPTICAL_MEDIA.VIDRIO.n,
    n2: OPTICAL_MEDIA.AIRE.n,
    incidentDeg: 50,
  });

  assert.equal(res.totalInternalReflection, true);
  assert.equal(res.reflectancePct, 100);
  assert.equal(res.transmittancePct, 0);
  assert.equal(res.refractedDeg, null);
  assert.equal(res.rays.refractedDir, null);
  assert.equal(res.reflectionDeg, 50);
});

test('optics_snell: balance energetico de Fresnel (reflectancePct + transmittancePct === 100)', () => {
  const normal = computeSnellRefraction({ n1: 1.0, n2: 1.5, incidentDeg: 0 });
  assert.ok(Math.abs(normal.reflectancePct - 4.0) < 1e-9);
  assert.equal(normal.reflectancePct + normal.transmittancePct, 100);

  const oblique = computeSnellRefraction({ n1: 1.333, n2: 1.52, incidentDeg: 60 });
  assert.ok(Math.abs(oblique.reflectancePct + oblique.transmittancePct - 100) < 1e-12);
});

test('optics_snell: fibra optica guia rayos dentro del cono de aceptacion y falla fuera', () => {
  const guided = computeOpticalFiber({
    nCore: 1.52,
    nCladding: 1.46,
    nExternal: 1.0003,
    launchDeg: 15,
    coreDiameterUm: 50,
    lengthMm: 20,
  });
  assert.equal(guided.guidedByTir, true);
  assert.ok(guided.launchDeg < guided.acceptanceAngleDeg);
  assert.ok(guided.bounceCount > 0);

  const escaped = computeOpticalFiber({
    nCore: 1.52,
    nCladding: 1.46,
    nExternal: 1.0003,
    launchDeg: 40,
  });
  assert.equal(escaped.guidedByTir, false);
  assert.ok(escaped.launchDeg > escaped.acceptanceAngleDeg);
});

// ---------------------------------------------------------------------------
// 6. bachillerato.mjs
// ---------------------------------------------------------------------------

test('bachillerato: BACHILLERATO_GUIDES contiene las guias completas con 0 rayas largas', () => {
  const keys = Object.keys(BACHILLERATO_GUIDES).sort();
  assert.ok(keys.length >= 12);
  for (const expId of EXPECTED_MODULE_IDS) {
    assert.ok(keys.includes(expId), `Falta guia para ${expId}`);
  }

  for (const id of keys) {
    const g = BACHILLERATO_GUIDES[id];
    assert.ok(g.gradeLevelEs.length > 0);
    assert.ok(g.everydayAnalogyEs.length > 0);
    assert.ok(g.plainFormulaEs.length > 0);
    assert.ok(g.mission && g.mission.id && g.mission.titleEs && g.mission.goalEs && g.mission.badgeEs);
    assert.ok(g.quiz && g.quiz.q && Array.isArray(g.quiz.options) && g.quiz.options.length === 3);
    assert.ok(Number.isInteger(g.quiz.correct) && g.quiz.correct >= 0 && g.quiz.correct < 3);
  }

  const allStrings = collectStrings(BACHILLERATO_GUIDES);
  for (const str of allStrings) {
    assert.equal(str.includes('\u2014'), false, `Raya larga detectada en guia: ${str}`);
  }
});

test('bachillerato: evaluateMission devuelve false en estado neutro para los 12 modulos', () => {
  const neutralSnapshots = {
    'bio-dna': { dnaMutIdx: -1, dnaProg: 0.0 },
    'bio-neuron': { impulseActive: false, demyelinated: false },
    'bio-microscopy': { microObj: '40x', cellCount: 2 },
    'bio-cell': { mitosisStageId: 'interfase', cellType: 'animal', mitosisProgress: 0.0 },
    'chem-vsepr': { molId: 'H2O', chemTempK: 300 },
    'chem-kinetics': { catalyzed: false, kinTempK: 300 },
    'chem-ph': { ph: 1.0, baseAddedMl: 0 },
    'chem-gas': { pressureAtm: 1.0 },
    'phys-waves': { phaseRad: 0.0 },
    'phys-kepler': { regime: 'elliptical', eccentricity: 0.35 },
    'phys-projectile': { hitsTarget: false },
    'phys-optics': { totalInternalReflection: false },
  };

  for (const id of EXPECTED_MODULE_IDS) {
    assert.equal(evaluateMission(id, {}), false, `Fallo estado vacio en ${id}`);
    assert.equal(evaluateMission(id, neutralSnapshots[id]), false, `Fallo estado neutro en ${id}`);
  }
  assert.equal(evaluateMission('modulo-inexistente', { hitsTarget: true }), false);
});

test('bachillerato: evaluateMission devuelve true al cumplir el reto en los 12 modulos', () => {
  const winningSnapshots = {
    'bio-dna': { dnaMutIdx: -1, dnaProg: 0.95 },
    'bio-neuron': { impulseActive: true, demyelinated: false },
    'bio-microscopy': { microObj: '100x-oil', cellCount: 5 },
    'bio-cell': { mitosisStageId: 'anafase', cellType: 'animal', mitosisProgress: 0.62 },
    'chem-vsepr': { molId: 'CO2', chemTempK: 300 },
    'chem-kinetics': { catalyzed: true, kinTempK: 420 },
    'chem-ph': { ph: 7.0, baseAddedMl: 25 },
    'chem-gas': { pressureAtm: 2.8 },
    'phys-waves': { phaseRad: 3.14 },
    'phys-kepler': { regime: 'elliptical', eccentricity: 0.02 },
    'phys-projectile': { hitsTarget: true },
    'phys-optics': { totalInternalReflection: true },
  };

  for (const id of EXPECTED_MODULE_IDS) {
    assert.equal(evaluateMission(id, winningSnapshots[id]), true, `Fallo reto cumplido en ${id}`);
  }
});

test('bachillerato: generateStudentLabReportMarkdown genera ficha sin rayas largas en los 12 modulos', () => {
  for (const id of EXPECTED_MODULE_IDS) {
    const md = generateStudentLabReportMarkdown({
      studentName: 'María Pérez',
      moduleId: id,
      metrics: [{ label: 'Presión', value: '1.00', unit: 'atm' }],
      readout: 'Estado estable',
      missionCompleted: true,
      completedCount: 6,
      shareUrl: 'https://example.org/?mod=' + id,
      exportedAt: '2027-01-02T01:00:00.000Z',
    });

    assert.equal(md.includes('\u2014'), false, `Raya larga en reporte de ${id}`);
    assert.match(md, /# Ficha de Laboratorio:/);
    assert.match(md, /Completada \(Insignia:/);
    assert.match(md, /\| Presión \| 1\.00 atm \|/);
  }
});

test('bachillerato: generateStudentLabReportMarkdown sanitiza rayas largas externas y maneja metricas vacias', () => {
  const md = generateStudentLabReportMarkdown({
    studentName: 'Ana — Sección B',
    moduleId: 'phys-optics',
    metrics: [],
    readout: 'Reflexión interna — 100%',
    missionCompleted: false,
    completedCount: 0,
    shareUrl: '',
    exportedAt: '2027-01-02',
  });

  assert.equal(md.includes('\u2014'), false);
  assert.match(md, /Sin mediciones registradas/);
  assert.match(md, /En progreso \(Pista:/);
  assert.match(md, /Sin enlace adjunto/);
});
