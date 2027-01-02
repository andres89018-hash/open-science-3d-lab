/**
 * @fileoverview Pure deterministic cell biology & mitosis model (animal vs plant
 * organelles, 6-stage mitotic progression, 3D chromatid coordinates, mitotic index).
 * Zero external dependencies.
 */

/**
 * Frozen cell type constants.
 * @type {Readonly<{ ANIMAL: 'animal', VEGETAL: 'vegetal' }>}
 */
export const CELL_TYPES = Object.freeze({
  ANIMAL: 'animal',
  VEGETAL: 'vegetal',
});

const VALID_CELL_TYPES = new Set(Object.values(CELL_TYPES));

/**
 * Deep-freezes an organelle descriptor.
 * @param {object} item
 */
function freezeOrganelle(item) {
  return Object.freeze({
    ...item,
    presentIn: Object.freeze([...item.presentIn]),
    pos: Object.freeze([...item.pos]),
  });
}

/**
 * Frozen catalog of eukaryotic cell organelles for 3D visualization and study.
 */
export const ORGANELLE_CATALOG = Object.freeze([
  freezeOrganelle({
    id: 'nucleo',
    nameEs: 'Nucleo celular',
    analogyEs: 'La direccion o biblioteca central que guarda los planos del edificio',
    functionEs: 'Almacena el ADN y coordina la expresion genetica y la division celular.',
    presentIn: ['animal', 'vegetal'],
    colorHex: '#6366f1',
    pos: [0, 0, 0],
    radius: 0.85,
  }),
  freezeOrganelle({
    id: 'mitocondria',
    nameEs: 'Mitocondria',
    analogyEs: 'La central electrica que convierte combustible en energia util',
    functionEs: 'Produce ATP mediante la respiracion celular aerobia.',
    presentIn: ['animal', 'vegetal'],
    colorHex: '#ef4444',
    pos: [1.35, -0.55, 0.65],
    radius: 0.38,
  }),
  freezeOrganelle({
    id: 'ribosomas',
    nameEs: 'Ribosomas',
    analogyEs: 'Las impresoras 3D que ensamblan piezas siguiendo el manual del ARN',
    functionEs: 'Sintetizan proteinas traduciendo la secuencia del ARNm.',
    presentIn: ['animal', 'vegetal'],
    colorHex: '#a855f7',
    pos: [0.65, 0.85, -0.5],
    radius: 0.16,
  }),
  freezeOrganelle({
    id: 'reticulo',
    nameEs: 'Reticulo endoplasmatico',
    analogyEs: 'La linea de montaje y red de pasillos conectada al nucleo',
    functionEs: 'Sintetiza y pliega proteinas (rugoso) y fabrica lipidos (liso).',
    presentIn: ['animal', 'vegetal'],
    colorHex: '#38bdf8',
    pos: [0.95, 0.2, 0.3],
    radius: 0.55,
  }),
  freezeOrganelle({
    id: 'golgi',
    nameEs: 'Aparato de Golgi',
    analogyEs: 'El centro de empaque y correos que etiqueta paquetes para enviarlos',
    functionEs: 'Modifica, clasifica y empaqueta proteinas y lipidos en vesiculas.',
    presentIn: ['animal', 'vegetal'],
    colorHex: '#f59e0b',
    pos: [-1.05, 0.45, 0.4],
    radius: 0.45,
  }),
  freezeOrganelle({
    id: 'lisosoma',
    nameEs: 'Lisosoma',
    analogyEs: 'La planta de reciclaje que descompone desechos y piezas viejas',
    functionEs: 'Digiere macromoleculas, organelos danados y particulas extranas con enzimas acidas.',
    presentIn: ['animal'],
    colorHex: '#ec4899',
    pos: [-1.25, -0.65, 0.5],
    radius: 0.3,
  }),
  freezeOrganelle({
    id: 'cloroplasto',
    nameEs: 'Cloroplasto',
    analogyEs: 'Los paneles solares que fabrican alimento usando luz del sol',
    functionEs: 'Realiza la fotosintesis transformando energia luminosa, CO2 y agua en glucosa.',
    presentIn: ['vegetal'],
    colorHex: '#22c55e',
    pos: [-1.45, 0.35, -0.75],
    radius: 0.46,
  }),
  freezeOrganelle({
    id: 'vacuola',
    nameEs: 'Vacuola',
    analogyEs: 'El tanque de agua y almacen que mantiene firme la estructura (gigante en vegetales)',
    functionEs: 'Almacena agua, iones y reservas; en celulas vegetales ocupa gran parte del volumen y da turgencia.',
    presentIn: ['animal', 'vegetal'],
    colorHex: '#06b6d4',
    pos: [-0.35, -0.35, -0.85],
    radius: 1.35,
  }),
  freezeOrganelle({
    id: 'pared_celular',
    nameEs: 'Pared celular',
    analogyEs: 'La armadura rigida de ladrillos que protege y da forma fija por fuera',
    functionEs: 'Capa externa de celulosa que protege la celula vegetal y evita que estalle por presion osmotica.',
    presentIn: ['vegetal'],
    colorHex: '#15803d',
    pos: [0, 0, 0],
    radius: 2.8,
  }),
]);

/**
 * Returns a frozen array of organelles present in the requested cell type.
 * For animal cells, the vacuole is scaled down to reflect small temporary vacuoles,
 * whereas plant cells retain the large central vacuole.
 *
 * @param {'animal' | 'vegetal'} [cellType='animal']
 * @returns {ReadonlyArray<object>}
 */
export function getOrganellesForCell(cellType = CELL_TYPES.ANIMAL) {
  if (typeof cellType !== 'string') {
    throw new TypeError(`cellType debe ser una cadena ("animal" o "vegetal"), recibido: ${typeof cellType}.`);
  }
  const normalized = cellType.trim().toLowerCase();
  if (!VALID_CELL_TYPES.has(normalized)) {
    throw new RangeError(`Tipo de celula desconocido: "${cellType}". Valores validos: "animal", "vegetal".`);
  }

  const filtered = ORGANELLE_CATALOG
    .filter((org) => org.presentIn.includes(normalized))
    .map((org) => {
      if (normalized === CELL_TYPES.ANIMAL && org.id === 'vacuola') {
        return freezeOrganelle({
          ...org,
          radius: 0.32,
          pos: [-0.75, -0.45, -0.65],
        });
      }
      return org;
    });

  return Object.freeze(filtered);
}

/**
 * Frozen catalog of the 6 stages of the mitotic cell cycle over progress [0, 1].
 */
export const MITOSIS_STAGES = Object.freeze([
  Object.freeze({
    id: 'interfase',
    nameEs: 'Interfase',
    range: Object.freeze([0.0, 0.18]),
    dnaContentC: 2,
    chromosomesVisible: false,
    nuclearEnvelopeFactor: 1.0,
    summaryEs: 'La celula crece, realiza sus funciones normales y duplica su ADN (de 2C a 4C) antes de dividirse.',
  }),
  Object.freeze({
    id: 'profase',
    nameEs: 'Profase',
    range: Object.freeze([0.18, 0.36]),
    dnaContentC: 4,
    chromosomesVisible: true,
    nuclearEnvelopeFactor: 0.4,
    summaryEs: 'El ADN se compacta en cromosomas visibles de dos cromatidas hermanas, la envoltura nuclear se desarma y aparece el huso mitotico.',
  }),
  Object.freeze({
    id: 'metafase',
    nameEs: 'Metafase',
    range: Object.freeze([0.36, 0.54]),
    dnaContentC: 4,
    chromosomesVisible: true,
    nuclearEnvelopeFactor: 0.0,
    summaryEs: 'Los cromosomas se alinean ordenadamente en el ecuador de la celula (x = 0), listos para repartirse por igual.',
  }),
  Object.freeze({
    id: 'anafase',
    nameEs: 'Anafase',
    range: Object.freeze([0.54, 0.74]),
    dnaContentC: 4,
    chromosomesVisible: true,
    nuclearEnvelopeFactor: 0.0,
    summaryEs: 'Las cromatidas hermanas se separan y viajan hacia polos opuestos (-x y +x) jaladas por las fibras del huso.',
  }),
  Object.freeze({
    id: 'telofase',
    nameEs: 'Telofase',
    range: Object.freeze([0.74, 0.88]),
    dnaContentC: 4,
    chromosomesVisible: true,
    nuclearEnvelopeFactor: 0.75,
    summaryEs: 'Las cromatidas llegan a los polos, se forman dos nuevas envolturas nucleares (2C cada una) y la celula se estrecha en el centro.',
  }),
  Object.freeze({
    id: 'citocinesis',
    nameEs: 'Citocinesis',
    range: Object.freeze([0.88, 1.0]),
    dnaContentC: 2,
    chromosomesVisible: false,
    nuclearEnvelopeFactor: 1.0,
    summaryEs: 'El citoplasma se parte por completo y nacen 2 celulas hijas geneticamente identicas, cada una con ADN 2C.',
  }),
]);

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function cleanZero(n) {
  const rounded = Number(n.toFixed(4));
  return rounded === 0 ? 0 : rounded;
}

function findStageForProgress(p) {
  for (let i = 0; i < MITOSIS_STAGES.length; i++) {
    const stage = MITOSIS_STAGES[i];
    const [start, end] = stage.range;
    const isLast = i === MITOSIS_STAGES.length - 1;
    if (p >= start && (isLast ? p <= end : p < end)) {
      return stage;
    }
  }
  return MITOSIS_STAGES[MITOSIS_STAGES.length - 1];
}

/**
 * Computes continuous biophysical and 3D geometric mitosis state for normalized
 * progress in [0, 1] (clamped) and a deterministic number of chromosome pairs.
 *
 * @param {number} [progress=0]
 * @param {number} [basePairsCount=4]
 * @returns {{
 *   progress: number,
 *   stageId: string,
 *   stageNameEs: string,
 *   summaryEs: string,
 *   dnaContentC: number,
 *   cellElongation: number,
 *   cleavagePinch: number,
 *   spindleOpacity: number,
 *   nuclearEnvelopeOpacity: number,
 *   chromatidSeparationUm: number,
 *   daughterCells: number,
 *   chromosomeCoords: Array<{
 *     index: number,
 *     pairId: string,
 *     left: [number, number, number],
 *     right: [number, number, number],
 *     centromere: [number, number, number]
 *   }>
 * }}
 */
export function computeMitosisState(progress = 0, basePairsCount = 4) {
  if (typeof progress !== 'number' || !Number.isFinite(progress)) {
    throw new TypeError(`progress debe ser un numero finito, recibido: ${progress}.`);
  }
  if (!Number.isInteger(basePairsCount) || basePairsCount < 1 || basePairsCount > 64) {
    throw new RangeError(`basePairsCount debe ser un entero entre 1 y 64, recibido: ${basePairsCount}.`);
  }

  const p = clamp01(progress);
  const stage = findStageForProgress(p);

  let dnaContentC = stage.dnaContentC;
  if (p < 0.06) {
    dnaContentC = 2;
  } else if (p < 0.14) {
    dnaContentC = cleanZero(lerp(2, 4, (p - 0.06) / 0.08));
  } else if (p < 0.88) {
    dnaContentC = 4;
  } else {
    dnaContentC = 2;
  }

  let cellElongation = 1.0;
  if (p >= 0.54 && p < 0.74) {
    cellElongation = lerp(1.0, 1.35, (p - 0.54) / 0.2);
  } else if (p >= 0.74 && p < 0.88) {
    cellElongation = lerp(1.35, 1.65, (p - 0.74) / 0.14);
  } else if (p >= 0.88) {
    cellElongation = lerp(1.65, 2.0, (p - 0.88) / 0.12);
  }

  let cleavagePinch = 0.0;
  if (p >= 0.7 && p < 0.88) {
    cleavagePinch = lerp(0.0, 0.55, (p - 0.7) / 0.18);
  } else if (p >= 0.88) {
    cleavagePinch = lerp(0.55, 1.0, (p - 0.88) / 0.12);
  }

  let spindleOpacity = 0.0;
  if (p >= 0.18 && p < 0.36) {
    spindleOpacity = lerp(0.0, 0.85, (p - 0.18) / 0.18);
  } else if (p >= 0.36 && p < 0.54) {
    spindleOpacity = lerp(0.85, 1.0, (p - 0.36) / 0.18);
  } else if (p >= 0.54 && p < 0.74) {
    spindleOpacity = 1.0;
  } else if (p >= 0.74 && p < 0.88) {
    spindleOpacity = lerp(1.0, 0.15, (p - 0.74) / 0.14);
  } else if (p >= 0.88) {
    spindleOpacity = lerp(0.15, 0.0, (p - 0.88) / 0.12);
  }

  let nuclearEnvelopeOpacity = 1.0;
  if (p >= 0.18 && p < 0.36) {
    nuclearEnvelopeOpacity = lerp(1.0, 0.0, (p - 0.18) / 0.18);
  } else if (p >= 0.36 && p < 0.74) {
    nuclearEnvelopeOpacity = 0.0;
  } else if (p >= 0.74 && p < 0.88) {
    nuclearEnvelopeOpacity = lerp(0.0, 0.9, (p - 0.74) / 0.14);
  } else if (p >= 0.88) {
    nuclearEnvelopeOpacity = lerp(0.9, 1.0, (p - 0.88) / 0.12);
  }

  let chromatidSeparationUm = 0.0;
  if (p >= 0.54 && p < 0.74) {
    chromatidSeparationUm = lerp(0.0, 10.0, (p - 0.54) / 0.2);
  } else if (p >= 0.74 && p < 0.88) {
    chromatidSeparationUm = lerp(10.0, 12.0, (p - 0.74) / 0.14);
  } else if (p >= 0.88) {
    chromatidSeparationUm = 12.0;
  }

  const daughterCells = p >= 0.88 ? 2 : 1;

  const chromosomeCoords = [];
  for (let i = 0; i < basePairsCount; i++) {
    const frac = basePairsCount === 1 ? 0 : (i / (basePairsCount - 1)) * 2 - 1;
    const plateY = frac * 0.85;
    const plateZ = basePairsCount === 1 ? 0 : Math.sin((i + 1) * 1.618) * 0.28;

    const scatterX = Math.cos((i + 1) * 2.13) * 0.42;
    const scatterY = Math.sin((i + 1) * 1.73) * 0.55;
    const scatterZ = Math.cos((i + 1) * 2.71) * 0.35;

    let centerX = 0;
    let halfSep = 0;
    let y = plateY;
    let z = plateZ;

    if (p < 0.18) {
      const u = p / 0.18;
      centerX = lerp(scatterX, scatterX * 0.75, u);
      y = lerp(scatterY, plateY * 0.8 + scatterY * 0.2, u);
      z = lerp(scatterZ, plateZ * 0.7 + scatterZ * 0.3, u);
      halfSep = 0;
    } else if (p < 0.36) {
      const u = (p - 0.18) / 0.18;
      centerX = lerp(scatterX * 0.75, 0, u);
      y = lerp(plateY * 0.8 + scatterY * 0.2, plateY, u);
      z = lerp(plateZ * 0.7 + scatterZ * 0.3, plateZ, u);
      halfSep = 0;
    } else if (p < 0.54) {
      centerX = 0;
      halfSep = 0;
    } else if (p < 0.74) {
      const u = (p - 0.54) / 0.2;
      centerX = 0;
      halfSep = lerp(0, 1.35, u);
      y = plateY * lerp(1.0, 0.7, u);
      z = plateZ * lerp(1.0, 0.7, u);
    } else if (p < 0.88) {
      const u = (p - 0.74) / 0.14;
      centerX = 0;
      halfSep = lerp(1.35, 1.65, u);
      y = plateY * lerp(0.7, 0.55, u);
      z = plateZ * lerp(0.7, 0.55, u);
    } else {
      const u = (p - 0.88) / 0.12;
      centerX = 0;
      halfSep = lerp(1.65, 1.75, u);
      y = plateY * lerp(0.55, 0.45, u);
      z = plateZ * lerp(0.55, 0.45, u);
    }

    const leftX = cleanZero(centerX - halfSep);
    const rightX = cleanZero(centerX + halfSep);
    const cleanCenterX = cleanZero(centerX);
    const cleanY = cleanZero(y);
    const cleanZ = cleanZero(z);

    chromosomeCoords.push({
      index: i,
      pairId: `chr-${i + 1}`,
      left: [leftX, cleanY, cleanZ],
      right: [rightX, cleanY, cleanZ],
      centromere: [cleanCenterX, cleanY, cleanZ],
    });
  }

  return {
    progress: cleanZero(p),
    stageId: stage.id,
    stageNameEs: stage.nameEs,
    summaryEs: stage.summaryEs,
    dnaContentC,
    cellElongation: cleanZero(cellElongation),
    cleavagePinch: cleanZero(cleavagePinch),
    spindleOpacity: cleanZero(spindleOpacity),
    nuclearEnvelopeOpacity: cleanZero(nuclearEnvelopeOpacity),
    chromatidSeparationUm: cleanZero(chromatidSeparationUm),
    daughterCells,
    chromosomeCoords,
  };
}

/**
 * Computes the mitotic index (%) and tissue proliferation activity classification.
 *
 * @param {object} params
 * @param {number} params.dividingCells
 * @param {number} params.totalCells
 * @returns {{
 *   dividingCells: number,
 *   totalCells: number,
 *   mitoticIndexPct: number,
 *   tissueActivity: string
 * }}
 */
export function computeMitoticIndex(params) {
  if (params === null || typeof params !== 'object' || Array.isArray(params)) {
    throw new TypeError('Se esperaba un objeto { dividingCells, totalCells }.');
  }

  const { dividingCells, totalCells } = params;

  if (typeof totalCells !== 'number' || !Number.isFinite(totalCells) || totalCells <= 0) {
    throw new RangeError(`totalCells debe ser un numero finito > 0, recibido: ${totalCells}.`);
  }
  if (
    typeof dividingCells !== 'number' ||
    !Number.isFinite(dividingCells) ||
    dividingCells < 0 ||
    dividingCells > totalCells
  ) {
    throw new RangeError(
      `dividingCells debe cumplir 0 <= dividingCells <= totalCells (${totalCells}), recibido: ${dividingCells}.`
    );
  }

  const mitoticIndexPct = (dividingCells / totalCells) * 100;

  let tissueActivity;
  if (mitoticIndexPct === 0) {
    tissueActivity = 'Reposo (sin divisiones activas)';
  } else if (mitoticIndexPct < 5) {
    tissueActivity = 'Baja (tejido maduro estable)';
  } else if (mitoticIndexPct < 15) {
    tissueActivity = 'Moderada (renovacion tisular)';
  } else {
    tissueActivity = 'Alta (tejido meristematico o proliferacion rapida)';
  }

  return {
    dividingCells,
    totalCells,
    mitoticIndexPct,
    tissueActivity,
  };
}
