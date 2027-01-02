import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  BOOK_CASES,
  getBookCasesForModule,
  findBookCaseById,
} from '../src/pedagogy/book_cases.mjs';
import {
  HOME_LAB_EXPERIMENTS,
  getHomeLabExperiment,
} from '../src/pedagogy/home_labs.mjs';
import {
  CONCEPT_BRIDGES,
  SCIENCE_GLOSSARY,
  getConceptBridge,
  getGlossaryForModule,
  searchGlossaryTerms,
} from '../src/pedagogy/concept_bridges.mjs';
import { getTextbookTutorInsight } from '../src/pedagogy/textbook_tutor.mjs';
import { generateStudentLabReportMarkdown } from '../src/pedagogy/bachillerato.mjs';

const EM_DASH = '\u2014';

const MODULE_DISCIPLINE_MAP = Object.freeze({
  'bio-dna': 'bio',
  'bio-neuron': 'bio',
  'bio-microscopy': 'bio',
  'bio-cell': 'bio',
  'bio-osmosis': 'bio',
  'bio-mendel': 'bio',
  'chem-vsepr': 'chem',
  'chem-kinetics': 'chem',
  'chem-ph': 'chem',
  'chem-gas': 'chem',
  'chem-stoich': 'chem',
  'chem-atomic': 'chem',
  'phys-waves': 'phys',
  'phys-kepler': 'phys',
  'phys-projectile': 'phys',
  'phys-optics': 'phys',
  'phys-circuits': 'phys',
  'phys-energy': 'phys',
});

const ALL_MODULE_IDS = Object.freeze(Object.keys(MODULE_DISCIPLINE_MAP));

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

describe('book_cases.mjs (Casos Reales 1-Clic)', () => {
  it('1. BOOK_CASES cubre exactamente los 18 modulos con 2 casos cada uno (36 casos totales)', () => {
    const keys = Object.keys(BOOK_CASES).sort();
    assert.deepEqual(keys, [...ALL_MODULE_IDS].sort());

    let total = 0;
    for (const id of ALL_MODULE_IDS) {
      assert.equal(Array.isArray(BOOK_CASES[id]), true);
      assert.equal(BOOK_CASES[id].length, 2, `${id} debe tener exactamente 2 casos`);
      total += BOOK_CASES[id].length;
    }
    assert.equal(total, 36);
  });

  it('2. todos los 36 casos tienen IDs unicos y moduleId consistente con su clave', () => {
    const allCases = Object.values(BOOK_CASES).flat();
    const ids = new Set(allCases.map((c) => c.id));
    assert.equal(ids.size, 36);

    for (const modId of ALL_MODULE_IDS) {
      for (const item of BOOK_CASES[modId]) {
        assert.equal(item.moduleId, modId);
        assert.ok(typeof item.id === 'string' && item.id.trim().length > 0);
      }
    }
  });

  it('3. todos los casos cumplen shortLabelEs.length <= 28 y campos de texto no vacios', () => {
    for (const item of Object.values(BOOK_CASES).flat()) {
      assert.equal(typeof item.shortLabelEs, 'string');
      assert.ok(item.shortLabelEs.trim().length > 0, `shortLabelEs vacio en ${item.id}`);
      assert.ok(
        item.shortLabelEs.length <= 28,
        `shortLabelEs excede 28 caracteres en ${item.id}: "${item.shortLabelEs}" (${item.shortLabelEs.length})`,
      );
      for (const field of ['titleEs', 'narrativeEs', 'bookSourceEs']) {
        assert.ok(
          typeof item[field] === 'string' && item[field].trim().length > 0,
          `Campo ${field} invalido en ${item.id}`,
        );
      }
      assert.ok(item.params && typeof item.params === 'object' && Object.keys(item.params).length > 0);
    }
  });

  it('4. BOOK_CASES, cada lista, cada caso y cada objeto params estan congelados', () => {
    assert.equal(Object.isFrozen(BOOK_CASES), true);
    for (const modId of ALL_MODULE_IDS) {
      const list = BOOK_CASES[modId];
      assert.equal(Object.isFrozen(list), true);
      for (const item of list) {
        assert.equal(Object.isFrozen(item), true);
        assert.equal(Object.isFrozen(item.params), true);
      }
    }
  });

  it('5. getBookCasesForModule devuelve 2 casos validos o arreglo vacio congelado si no existe', () => {
    for (const modId of ALL_MODULE_IDS) {
      const list = getBookCasesForModule(modId);
      assert.equal(list.length, 2);
      assert.equal(list, BOOK_CASES[modId]);
    }
    const missing = getBookCasesForModule('modulo-inexistente');
    assert.deepEqual(missing, []);
    assert.equal(Object.isFrozen(missing), true);
    assert.deepEqual(getBookCasesForModule(null), []);
  });

  it('6. findBookCaseById resuelve IDs existentes y devuelve null en inexistentes o invalidos', () => {
    const existing = findBookCaseById('dna-sickle-cell-hbb');
    assert.ok(existing !== null);
    assert.equal(existing.moduleId, 'bio-dna');

    const opticsCase = findBookCaseById('optics-fiber-tir-glass');
    assert.ok(opticsCase !== null);
    assert.equal(opticsCase.moduleId, 'phys-optics');

    assert.equal(findBookCaseById('caso-que-no-existe'), null);
    assert.equal(findBookCaseById(''), null);
    assert.equal(findBookCaseById(undefined), null);
    assert.equal(findBookCaseById('toString'), null);
  });

  it('7. BOOK_CASES contiene 0 rayas largas en todos sus textos', () => {
    assertNoEmDashDeep(BOOK_CASES, 'BOOK_CASES');
  });
});

describe('home_labs.mjs (Experimentos Caseros Seguros)', () => {
  it('8. HOME_LAB_EXPERIMENTS cubre exactamente los 18 modulos con moduleId consistente', () => {
    const keys = Object.keys(HOME_LAB_EXPERIMENTS).sort();
    assert.deepEqual(keys, [...ALL_MODULE_IDS].sort());

    for (const modId of ALL_MODULE_IDS) {
      assert.equal(HOME_LAB_EXPERIMENTS[modId].moduleId, modId);
    }
  });

  it('9. durationMin esta entre 5 y 20 minutos para todos los 18 experimentos', () => {
    for (const modId of ALL_MODULE_IDS) {
      const lab = HOME_LAB_EXPERIMENTS[modId];
      assert.equal(typeof lab.durationMin, 'number');
      assert.ok(
        lab.durationMin >= 5 && lab.durationMin <= 20,
        `durationMin fuera de rango [5, 20] en ${modId}: ${lab.durationMin}`,
      );
    }
  });

  it('10. materialsEs tiene entre 3 y 4 items no vacios en los 18 experimentos', () => {
    for (const modId of ALL_MODULE_IDS) {
      const { materialsEs } = HOME_LAB_EXPERIMENTS[modId];
      assert.equal(Array.isArray(materialsEs), true);
      assert.ok(
        materialsEs.length >= 3 && materialsEs.length <= 4,
        `materialsEs en ${modId} debe tener 3 o 4 items (tiene ${materialsEs.length})`,
      );
      for (const item of materialsEs) {
        assert.ok(typeof item === 'string' && item.trim().length > 0);
      }
    }
  });

  it('11. stepsEs tiene exactamente 3 pasos no vacios en los 18 experimentos', () => {
    for (const modId of ALL_MODULE_IDS) {
      const { stepsEs } = HOME_LAB_EXPERIMENTS[modId];
      assert.equal(Array.isArray(stepsEs), true);
      assert.equal(stepsEs.length, 3, `stepsEs en ${modId} debe tener exactamente 3 pasos`);
      for (const step of stepsEs) {
        assert.ok(typeof step === 'string' && step.trim().length > 0);
      }
    }
  });

  it('12. safetyEs, titleEs, observationEs y bookSourceEs son cadenas no vacias', () => {
    for (const modId of ALL_MODULE_IDS) {
      const lab = HOME_LAB_EXPERIMENTS[modId];
      for (const field of ['titleEs', 'observationEs', 'safetyEs', 'bookSourceEs']) {
        assert.ok(
          typeof lab[field] === 'string' && lab[field].trim().length > 0,
          `Campo ${field} vacio en ${modId}`,
        );
      }
    }
  });

  it('13. HOME_LAB_EXPERIMENTS y sus estructuras internas estan congelados', () => {
    assert.equal(Object.isFrozen(HOME_LAB_EXPERIMENTS), true);
    for (const modId of ALL_MODULE_IDS) {
      const lab = HOME_LAB_EXPERIMENTS[modId];
      assert.equal(Object.isFrozen(lab), true);
      assert.equal(Object.isFrozen(lab.materialsEs), true);
      assert.equal(Object.isFrozen(lab.stepsEs), true);
    }
  });

  it('14. getHomeLabExperiment devuelve la ficha valida o null ante modulo inexistente', () => {
    for (const modId of ALL_MODULE_IDS) {
      const lab = getHomeLabExperiment(modId);
      assert.equal(lab, HOME_LAB_EXPERIMENTS[modId]);
    }
    assert.equal(getHomeLabExperiment('no-existe'), null);
    assert.equal(getHomeLabExperiment(null), null);
    assert.equal(getHomeLabExperiment('constructor'), null);
  });

  it('15. HOME_LAB_EXPERIMENTS contiene 0 rayas largas', () => {
    assertNoEmDashDeep(HOME_LAB_EXPERIMENTS, 'HOME_LAB_EXPERIMENTS');
  });
});

describe('concept_bridges.mjs (Puentes Interdisciplinarios + Glosario)', () => {
  it('16. CONCEPT_BRIDGES cubre exactamente los 18 modulos y esta congelado', () => {
    assert.deepEqual(Object.keys(CONCEPT_BRIDGES).sort(), [...ALL_MODULE_IDS].sort());
    assert.equal(Object.isFrozen(CONCEPT_BRIDGES), true);
    for (const modId of ALL_MODULE_IDS) {
      assert.equal(Object.isFrozen(CONCEPT_BRIDGES[modId]), true);
      assert.equal(CONCEPT_BRIDGES[modId].moduleId, modId);
    }
  });

  it('17. cada uno de los 18 puentes conecta con un modulo valido de otra disciplina', () => {
    for (const modId of ALL_MODULE_IDS) {
      const bridge = CONCEPT_BRIDGES[modId];
      assert.ok(
        Object.prototype.hasOwnProperty.call(MODULE_DISCIPLINE_MAP, bridge.connectedModuleId),
        `connectedModuleId invalido en ${modId}: ${bridge.connectedModuleId}`,
      );
      assert.notEqual(
        MODULE_DISCIPLINE_MAP[modId],
        MODULE_DISCIPLINE_MAP[bridge.connectedModuleId],
        `El puente de ${modId} debe cruzar disciplinas (conecta con ${bridge.connectedModuleId})`,
      );
      for (const field of ['connectedLabelEs', 'bridgeTitleEs', 'bridgeInsightEs', 'bookSourceEs']) {
        assert.ok(typeof bridge[field] === 'string' && bridge[field].trim().length > 0);
      }
    }
  });

  it('18. getConceptBridge devuelve puente valido o null si el modulo no existe', () => {
    assert.equal(getConceptBridge('bio-neuron').connectedModuleId, 'phys-circuits');
    assert.equal(getConceptBridge('modulo-desconocido'), null);
    assert.equal(getConceptBridge(undefined), null);
  });

  it('19. SCIENCE_GLOSSARY contiene exactamente 36 terminos (2 por cada uno de los 18 modulos) congelados', () => {
    assert.equal(Array.isArray(SCIENCE_GLOSSARY), true);
    assert.equal(SCIENCE_GLOSSARY.length, 36);
    assert.equal(Object.isFrozen(SCIENCE_GLOSSARY), true);

    const uniqueIds = new Set();
    const countsByModule = Object.create(null);
    const countsByDiscipline = { bio: 0, chem: 0, phys: 0 };

    for (const entry of SCIENCE_GLOSSARY) {
      assert.equal(Object.isFrozen(entry), true);
      uniqueIds.add(entry.termId);
      countsByModule[entry.moduleId] = (countsByModule[entry.moduleId] || 0) + 1;
      countsByDiscipline[entry.discipline] += 1;
      assert.equal(entry.discipline, MODULE_DISCIPLINE_MAP[entry.moduleId]);
      for (const field of ['termId', 'termEs', 'plainDefinitionEs', 'siUnitOrSymbol']) {
        assert.ok(typeof entry[field] === 'string' && entry[field].trim().length > 0);
      }
    }

    assert.equal(uniqueIds.size, 36);
    assert.deepEqual(countsByDiscipline, { bio: 12, chem: 12, phys: 12 });
    for (const modId of ALL_MODULE_IDS) {
      assert.equal(countsByModule[modId], 2, `${modId} debe tener exactamente 2 terminos en glosario`);
    }
  });

  it('20. getGlossaryForModule devuelve 2 terminos para cada modulo y [] para desconocidos', () => {
    for (const modId of ALL_MODULE_IDS) {
      const terms = getGlossaryForModule(modId);
      assert.equal(terms.length, 2);
      assert.ok(terms.every((t) => t.moduleId === modId));
    }
    assert.deepEqual(getGlossaryForModule('desconocido'), []);
    assert.deepEqual(getGlossaryForModule(''), []);
  });

  it('21. searchGlossaryTerms es insensible a mayusculas y tildes en terminos y definiciones', () => {
    const codonHits = searchGlossaryTerms('CÓDÓN');
    assert.ok(codonHits.some((t) => t.termId === 'bio-codon'));

    const osmosisHits = searchGlossaryTerms('osmótica');
    assert.ok(osmosisHits.some((t) => t.termId === 'bio-osmotic-pressure'));

    const refractionHits = searchGlossaryTerms('ÍNDICE DE REFRACCIÓN');
    assert.ok(refractionHits.some((t) => t.termId === 'phys-refractive-index'));

    const defHits = searchGlossaryTerms('polimerasa');
    assert.ok(defHits.some((t) => t.termId === 'bio-transcription'));

    assert.equal(searchGlossaryTerms('').length, 36);
    assert.equal(searchGlossaryTerms('   ').length, 36);
    assert.deepEqual(searchGlossaryTerms('termino-inexistente-xyz'), []);
  });

  it('22. CONCEPT_BRIDGES y SCIENCE_GLOSSARY contienen 0 rayas largas', () => {
    assertNoEmDashDeep(CONCEPT_BRIDGES, 'CONCEPT_BRIDGES');
    assertNoEmDashDeep(SCIENCE_GLOSSARY, 'SCIENCE_GLOSSARY');
  });
});

describe('textbook_tutor.mjs y generateStudentLabReportMarkdown (v6.0.0)', () => {
  it('23. getTextbookTutorInsight devuelve todas las capas pedagogicas para los 18 modulos', () => {
    for (const modId of ALL_MODULE_IDS) {
      const insight = getTextbookTutorInsight(modId, {});
      assert.equal(insight.moduleId, modId);
      assert.ok(insight.trap && typeof insight.trap === 'object', `Falta trap en ${modId}`);
      assert.ok(insight.workedProblem && typeof insight.workedProblem === 'object', `Falta workedProblem en ${modId}`);
      assert.equal(Array.isArray(insight.cases), true);
      assert.equal(insight.cases.length, 2, `Faltan cases en ${modId}`);
      assert.ok(insight.homeLab && insight.homeLab.moduleId === modId, `Falta homeLab en ${modId}`);
      assert.ok(insight.bridge && insight.bridge.moduleId === modId, `Falta bridge en ${modId}`);
      assert.equal(Array.isArray(insight.glossary), true);
      assert.equal(insight.glossary.length, 2, `Falta glossary en ${modId}`);
      assertNoEmDashDeep(insight, `insight(${modId})`);
    }
  });

  it('24. getTextbookTutorInsight maneja de forma segura un moduleId desconocido', () => {
    const unknown = getTextbookTutorInsight('modulo-inexistente', {});
    assert.equal(unknown.moduleId, 'modulo-inexistente');
    assert.equal(unknown.trap, null);
    assert.equal(unknown.workedProblem, null);
    assert.deepEqual(unknown.cases, []);
    assert.equal(unknown.homeLab, null);
    assert.equal(unknown.bridge, null);
    assert.deepEqual(unknown.glossary, []);
  });

  it('25. generateStudentLabReportMarkdown soporta racha 18/18 y acota valores fuera de rango', () => {
    const full = generateStudentLabReportMarkdown({
      studentName: 'Lucia Gomez',
      moduleId: 'phys-circuits',
      completedCount: 18,
      missionCompleted: true,
    });
    assert.match(full, /- \*\*Racha de misiones:\*\* 18\/18/);

    const clampedHigh = generateStudentLabReportMarkdown({
      moduleId: 'bio-osmosis',
      completedCount: 99,
    });
    assert.match(clampedHigh, /- \*\*Racha de misiones:\*\* 18\/18/);

    const clampedLow = generateStudentLabReportMarkdown({
      moduleId: 'chem-stoich',
      completedCount: -4,
    });
    assert.match(clampedLow, /- \*\*Racha de misiones:\*\* 0\/18/);
  });

  it('26. generateStudentLabReportMarkdown incluye Puente Interdisciplinario y Experimento Casero antes de Pregunta de reflexion', () => {
    for (const modId of ALL_MODULE_IDS) {
      const md = generateStudentLabReportMarkdown({
        studentName: 'Carlos Ruiz',
        moduleId: modId,
        metrics: [{ label: 'Prueba', value: '1.0', unit: 'SI' }],
        readout: 'Lectura nominal',
        missionCompleted: true,
        completedCount: 18,
        shareUrl: `https://example.org/?mod=${modId}`,
      });

      const bridgeIdx = md.indexOf('## Puente Interdisciplinario');
      const homeLabIdx = md.indexOf('## Experimento Casero Seguro');
      const quizIdx = md.indexOf('## Pregunta de reflexión');

      assert.ok(bridgeIdx > -1, `Falta Puente Interdisciplinario en ${modId}`);
      assert.ok(homeLabIdx > -1, `Falta Experimento Casero Seguro en ${modId}`);
      assert.ok(quizIdx > -1, `Falta Pregunta de reflexion en ${modId}`);
      assert.ok(bridgeIdx < homeLabIdx && homeLabIdx < quizIdx, `Orden de secciones invalido en ${modId}`);
      assert.equal(md.includes(EM_DASH), false, `Raya larga detectada en Ficha Lab de ${modId}`);
    }
  });

  it('27. Ficha Lab inserta datos exactos del puente y del experimento casero (duracion, materiales, 3 pasos y seguridad)', () => {
    const modId = 'bio-dna';
    const bridge = getConceptBridge(modId);
    const homeLab = getHomeLabExperiment(modId);

    const md = generateStudentLabReportMarkdown({
      studentName: 'Sofia Mendez',
      moduleId: modId,
      completedCount: 12,
      missionCompleted: false,
    });

    assert.ok(md.includes(bridge.bridgeTitleEs));
    assert.ok(md.includes(bridge.bridgeInsightEs));
    assert.ok(md.includes(bridge.connectedLabelEs));
    assert.ok(md.includes(homeLab.titleEs));
    assert.ok(md.includes(`(${homeLab.durationMin} min)`));
    for (const mat of homeLab.materialsEs) {
      assert.ok(md.includes(`- ${mat}`));
    }
    homeLab.stepsEs.forEach((step, idx) => {
      assert.ok(md.includes(`${idx + 1}. ${step}`));
    });
    assert.ok(md.includes(homeLab.observationEs));
    assert.ok(md.includes(homeLab.safetyEs));
    assert.equal(md.includes(EM_DASH), false);
  });
});
