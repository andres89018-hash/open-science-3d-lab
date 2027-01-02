/**
 * @fileoverview Tutor unificado de libro de texto para los 15 modulos de open-science-3d-lab.
 * Combina detectores de errores conceptuales (trampas de examen) y problemas resueltos paso a paso.
 * ES module puro, 0 dependencias externas y sin rayas largas.
 */

import { detectBioMisconception } from './misconceptions_bio.mjs';
import { detectChemMisconception } from './misconceptions_chem.mjs';
import { detectPhysMisconception } from './misconceptions_phys.mjs';
import { buildWorkedProblem } from './worked_problems.mjs';
import { getBookCasesForModule } from './book_cases.mjs';
import { getHomeLabExperiment } from './home_labs.mjs';
import { getConceptBridge, getGlossaryForModule } from './concept_bridges.mjs';

/**
 * Obtiene la trampa conceptual activa, problema resuelto paso a paso,
 * casos reales 1-clic, experimento casero seguro, puente interdisciplinario
 * y glosario para cualquiera de los 15 modulos (bio-*, chem-*, phys-*).
 *
 * @param {string} moduleId
 * @param {Record<string, unknown>} [liveState={}]
 * @returns {{
 *   moduleId: string,
 *   trap: object | null,
 *   workedProblem: object | null,
 *   cases: readonly object[],
 *   homeLab: object | null,
 *   bridge: object | null,
 *   glossary: Array<object>
 * }}
 */
export function getTextbookTutorInsight(moduleId, liveState = {}) {
  const id = String(moduleId ?? '');
  const state = liveState && typeof liveState === 'object' ? liveState : {};

  let trap = null;
  if (id.startsWith('bio-')) {
    trap = detectBioMisconception(id, state);
  } else if (id.startsWith('chem-')) {
    trap = detectChemMisconception(id, state);
  } else if (id.startsWith('phys-')) {
    trap = detectPhysMisconception(id, state);
  }

  const workedProblem = buildWorkedProblem(id, state);
  const cases = getBookCasesForModule(id);
  const homeLab = getHomeLabExperiment(id);
  const bridge = getConceptBridge(id);
  const glossary = getGlossaryForModule(id);

  return {
    moduleId: id,
    trap,
    workedProblem,
    cases,
    homeLab,
    bridge,
    glossary,
  };
}
