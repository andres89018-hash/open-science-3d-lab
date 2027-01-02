/**
 * Modulo 1F: Genetica Mendeliana, Extensiones No Mendelianas y Chi-cuadrado
 * open-science-3d-lab v6.0.0 (Bachillerato, 13-18 anos)
 * ES Module puro, 0 dependencias externas.
 */

export const TRAIT_PRESETS = Object.freeze({
  GUISANTE_COLOR: Object.freeze({
    id: 'GUISANTE_COLOR',
    mode: 'mendelian',
    nameEs: 'Color de semilla (Mendel)',
    dominantAllele: 'A',
    recessiveAllele: 'a',
    dominantPhenotypeEs: 'Amarillo',
    recessivePhenotypeEs: 'Verde',
    dominantColorHex: '#facc15',
    recessiveColorHex: '#22c55e',
    parentOptions: Object.freeze(['AA', 'Aa', 'aa']),
  }),
  FLOR_INCOMPLETA: Object.freeze({
    id: 'FLOR_INCOMPLETA',
    mode: 'incomplete',
    nameEs: 'Flor Dondiego (Dominancia incompleta)',
    dominantAllele: 'R',
    recessiveAllele: 'r',
    dominantPhenotypeEs: 'Roja',
    heteroPhenotypeEs: 'Rosada',
    recessivePhenotypeEs: 'Blanca',
    dominantColorHex: '#ef4444',
    heteroColorHex: '#f472b6',
    recessiveColorHex: '#f8fafc',
    parentOptions: Object.freeze(['RR', 'Rr', 'rr']),
  }),
  SANGRE_ABO: Object.freeze({
    id: 'SANGRE_ABO',
    mode: 'abo',
    nameEs: 'Grupo Sanguineo Humano ABO',
    alleles: Object.freeze(['IA', 'IB', 'i']),
    parentOptions: Object.freeze(['IAIA', 'IAi', 'IBIB', 'IBi', 'IAIB', 'ii']),
  }),
  DALTONISMO_X: Object.freeze({
    id: 'DALTONISMO_X',
    mode: 'x_linked',
    nameEs: 'Vision cromatica ligada al X',
    alleles: Object.freeze(['XD', 'Xd', 'Y']),
    motherOptions: Object.freeze(['XDXD', 'XDXd', 'XdXd']),
    fatherOptions: Object.freeze(['XDY', 'XdY']),
  }),
});

const ABO_ALIASES = Object.freeze({
  AA: 'IAIA',
  AO: 'IAi',
  OA: 'IAi',
  BB: 'IBIB',
  BO: 'IBi',
  OB: 'IBi',
  AB: 'IAIB',
  BA: 'IAIB',
  OO: 'ii',
  IAIA: 'IAIA',
  IAi: 'IAi',
  iIA: 'IAi',
  IBIB: 'IBIB',
  IBi: 'IBi',
  iIB: 'IBi',
  IAIB: 'IAIB',
  IBIA: 'IAIB',
  ii: 'ii',
});

const ABO_ALLELE_RANK = Object.freeze({ IA: 0, IB: 1, i: 2 });

const ABO_PHENOTYPE_META = Object.freeze({
  IAIA: { phenotypeEs: 'Grupo A', colorHex: '#ef4444', isCarrier: false, isAffected: false },
  IAi: { phenotypeEs: 'Grupo A', colorHex: '#ef4444', isCarrier: true, isAffected: false },
  IBIB: { phenotypeEs: 'Grupo B', colorHex: '#3b82f6', isCarrier: false, isAffected: false },
  IBi: { phenotypeEs: 'Grupo B', colorHex: '#3b82f6', isCarrier: true, isAffected: false },
  IAIB: { phenotypeEs: 'Grupo AB', colorHex: '#a855f7', isCarrier: false, isAffected: false },
  ii: { phenotypeEs: 'Grupo O', colorHex: '#22c55e', isCarrier: false, isAffected: false },
});

const X_LINKED_META = Object.freeze({
  XDXD: { phenotypeEs: 'Mujer sana', colorHex: '#22c55e', isCarrier: false, isAffected: false },
  XDXd: { phenotypeEs: 'Mujer portadora', colorHex: '#facc15', isCarrier: true, isAffected: false },
  XdXd: { phenotypeEs: 'Mujer daltonica', colorHex: '#ef4444', isCarrier: false, isAffected: true },
  XDY: { phenotypeEs: 'Hombre sano', colorHex: '#38bdf8', isCarrier: false, isAffected: false },
  XdY: { phenotypeEs: 'Hombre daltonico', colorHex: '#f97316', isCarrier: false, isAffected: true },
});

// Valores criticos de Chi-cuadrado para alfa = 0.05 (gl = 1..30)
const CHI_SQ_CRITICAL_05 = Object.freeze([
  0,
  3.841, 5.991, 7.815, 9.488, 11.070,
  12.592, 14.067, 15.507, 16.919, 18.307,
  19.675, 21.026, 22.362, 23.685, 24.996,
  26.296, 27.587, 28.869, 30.144, 31.410,
  32.671, 33.924, 35.172, 36.415, 37.652,
  38.885, 40.113, 41.337, 42.557, 43.773,
]);

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatRatioLabel(countsObj) {
  const values = Object.values(countsObj).filter((v) => v > 0);
  if (values.length === 0) return '0';
  const divisor = values.reduce((acc, v) => gcd(acc, v), values[0]);
  return values.map((v) => v / divisor).join(':');
}

function countsToFrequencies(countsObj, total) {
  const freq = {};
  for (const [key, val] of Object.entries(countsObj)) {
    freq[key] = Number((val / total).toFixed(4));
  }
  return freq;
}

function parseSingleGeneGenotype(raw, dom, rec, label) {
  if (typeof raw !== 'string') {
    throw new RangeError(`Genotipo invalido para ${label}: se esperaba string.`);
  }
  const trimmed = raw.trim();
  if (trimmed.length !== 2) {
    throw new RangeError(`Genotipo invalido "${raw}" para ${label}: debe tener exactamente 2 alelos (${dom}/${rec}).`);
  }
  const a1 = trimmed[0];
  const a2 = trimmed[1];
  const valid = new Set([dom, rec]);
  if (!valid.has(a1) || !valid.has(a2)) {
    throw new RangeError(`Alelos invalidos en "${raw}" para ${label}. Permitidos: ${dom}, ${rec}.`);
  }
  const ordered = a1 === a2 ? [a1, a2] : [dom, rec];
  return { genotype: ordered.join(''), gametes: ordered };
}

function parseABOGenotype(raw, label) {
  if (typeof raw !== 'string') {
    throw new RangeError(`Genotipo ABO invalido para ${label}: se esperaba string.`);
  }
  const key = raw.trim();
  const normalized = ABO_ALIASES[key] ?? ABO_ALIASES[key.toUpperCase()];
  if (!normalized) {
    throw new RangeError(
      `Genotipo ABO invalido "${raw}" para ${label}. Validos: IAIA, IAi, IBIB, IBi, IAIB, ii (o alias AA, AO, BB, BO, AB, OO).`,
    );
  }
  const gametes = normalized === 'ii'
    ? ['i', 'i']
    : normalized === 'IAIB'
      ? ['IA', 'IB']
      : normalized === 'IAIA'
        ? ['IA', 'IA']
        : normalized === 'IBIB'
          ? ['IB', 'IB']
          : normalized === 'IAi'
            ? ['IA', 'i']
            : ['IB', 'i'];
  return { genotype: normalized, gametes };
}

function parseXLinkedGenotype(raw, role, label) {
  if (typeof raw !== 'string') {
    throw new RangeError(`Genotipo ligado al X invalido para ${label}: se esperaba string.`);
  }
  const trimmed = raw.trim();
  if (role === 'mother') {
    const map = {
      XDXD: { genotype: 'XDXD', gametes: ['XD', 'XD'] },
      XDXd: { genotype: 'XDXd', gametes: ['XD', 'Xd'] },
      XdXD: { genotype: 'XDXd', gametes: ['XD', 'Xd'] },
      XdXd: { genotype: 'XdXd', gametes: ['Xd', 'Xd'] },
    };
    if (!map[trimmed]) {
      throw new RangeError(`Genotipo materno invalido "${raw}" para ${label}. Validos: XDXD, XDXd, XdXd.`);
    }
    return map[trimmed];
  }
  const map = {
    XDY: { genotype: 'XDY', gametes: ['XD', 'Y'] },
    YXD: { genotype: 'XDY', gametes: ['XD', 'Y'] },
    XdY: { genotype: 'XdY', gametes: ['Xd', 'Y'] },
    YXd: { genotype: 'XdY', gametes: ['Xd', 'Y'] },
  };
  if (!map[trimmed]) {
    throw new RangeError(`Genotipo paterno invalido "${raw}" para ${label}. Validos: XDY, XdY.`);
  }
  return map[trimmed];
}

function combineABO(g1, g2) {
  const ordered = [g1, g2].sort((a, b) => ABO_ALLELE_RANK[a] - ABO_ALLELE_RANK[b]);
  return ordered.join('');
}

function combineXLinked(gm, gf) {
  if (gf === 'Y') {
    return `${gm}Y`;
  }
  if (gm === 'Xd' && gf === 'XD') {
    return 'XDXd';
  }
  return `${gm}${gf}`;
}

export function computeMendelCross({ traitId = 'GUISANTE_COLOR', parent1 = 'Aa', parent2 = 'Aa' } = {}) {
  const preset = TRAIT_PRESETS[traitId];
  if (!preset) {
    throw new RangeError(`traitId desconocido: "${traitId}". Opciones: ${Object.keys(TRAIT_PRESETS).join(', ')}.`);
  }

  let p1;
  let p2;
  let buildCell;

  if (preset.mode === 'mendelian' || preset.mode === 'incomplete') {
    const dom = preset.dominantAllele;
    const rec = preset.recessiveAllele;
    p1 = parseSingleGeneGenotype(parent1, dom, rec, 'parent1');
    p2 = parseSingleGeneGenotype(parent2, dom, rec, 'parent2');

    buildCell = (index, rowGamete, colGamete) => {
      const genotype = rowGamete === colGamete ? `${rowGamete}${colGamete}` : `${dom}${rec}`;
      const isHomDom = genotype === `${dom}${dom}`;
      const isHet = genotype === `${dom}${rec}`;
      const isHomRec = genotype === `${rec}${rec}`;

      let phenotypeEs;
      let colorHex;
      if (preset.mode === 'mendelian') {
        phenotypeEs = isHomRec ? preset.recessivePhenotypeEs : preset.dominantPhenotypeEs;
        colorHex = isHomRec ? preset.recessiveColorHex : preset.dominantColorHex;
      } else {
        phenotypeEs = isHomDom
          ? preset.dominantPhenotypeEs
          : isHet
            ? preset.heteroPhenotypeEs
            : preset.recessivePhenotypeEs;
        colorHex = isHomDom
          ? preset.dominantColorHex
          : isHet
            ? preset.heteroColorHex
            : preset.recessiveColorHex;
      }

      return {
        index,
        rowGamete,
        colGamete,
        genotype,
        phenotypeEs,
        colorHex,
        isCarrier: isHet,
        isAffected: isHomRec,
      };
    };
  } else if (preset.mode === 'abo') {
    p1 = parseABOGenotype(parent1, 'parent1');
    p2 = parseABOGenotype(parent2, 'parent2');

    buildCell = (index, rowGamete, colGamete) => {
      const genotype = combineABO(rowGamete, colGamete);
      const meta = ABO_PHENOTYPE_META[genotype];
      return {
        index,
        rowGamete,
        colGamete,
        genotype,
        phenotypeEs: meta.phenotypeEs,
        colorHex: meta.colorHex,
        isCarrier: meta.isCarrier,
        isAffected: meta.isAffected,
      };
    };
  } else if (preset.mode === 'x_linked') {
    p1 = parseXLinkedGenotype(parent1, 'mother', 'parent1');
    p2 = parseXLinkedGenotype(parent2, 'father', 'parent2');

    buildCell = (index, rowGamete, colGamete) => {
      const genotype = combineXLinked(rowGamete, colGamete);
      const meta = X_LINKED_META[genotype];
      return {
        index,
        rowGamete,
        colGamete,
        genotype,
        phenotypeEs: meta.phenotypeEs,
        colorHex: meta.colorHex,
        isCarrier: meta.isCarrier,
        isAffected: meta.isAffected,
      };
    };
  }

  const grid = [];
  const genotypeCounts = {};
  const phenotypeCounts = {};
  let affectedCount = 0;
  let carrierCount = 0;

  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      const cell = buildCell(r * 2 + c, p1.gametes[r], p2.gametes[c]);
      grid.push(cell);
      genotypeCounts[cell.genotype] = (genotypeCounts[cell.genotype] ?? 0) + 1;
      phenotypeCounts[cell.phenotypeEs] = (phenotypeCounts[cell.phenotypeEs] ?? 0) + 1;
      if (cell.isAffected) affectedCount += 1;
      if (cell.isCarrier) carrierCount += 1;
    }
  }

  const total = grid.length;
  const genotypeFrequencies = countsToFrequencies(genotypeCounts, total);
  const phenotypeFrequencies = countsToFrequencies(phenotypeCounts, total);
  const ratioLabelEs = formatRatioLabel(phenotypeCounts);
  const affectedPct = Number(((affectedCount / total) * 100).toFixed(1));
  const carrierPct = Number(((carrierCount / total) * 100).toFixed(1));

  const phenoSummary = Object.entries(phenotypeCounts)
    .map(([name, count]) => `${(count / total) * 100}% ${name}`)
    .join(', ');
  const summaryEs = `Cruce ${p1.genotype} x ${p2.genotype} (${preset.nameEs}): ${phenoSummary}. Proporcion ${ratioLabelEs}.`;

  return {
    traitId: preset.id,
    mode: preset.mode,
    parent1: p1.genotype,
    parent2: p2.genotype,
    gametes1: [...p1.gametes],
    gametes2: [...p2.gametes],
    grid,
    genotypeCounts,
    genotypeFrequencies,
    phenotypeCounts,
    phenotypeFrequencies,
    ratioLabelEs,
    affectedPct,
    carrierPct,
    summaryEs,
  };
}

function parseDihybridParent(raw, label) {
  if (typeof raw !== 'string') {
    throw new RangeError(`Genotipo dihibrido invalido para ${label}: se esperaba string.`);
  }
  const s = raw.trim();
  if (s.length !== 4) {
    throw new RangeError(`Genotipo dihibrido invalido "${raw}" para ${label}: se esperan 4 caracteres (ej. AaBb).`);
  }
  const gA = parseSingleGeneGenotype(s.slice(0, 2), 'A', 'a', `${label} (locus A)`);
  const gB = parseSingleGeneGenotype(s.slice(2, 4), 'B', 'b', `${label} (locus B)`);
  const gametes = [
    `${gA.gametes[0]}${gB.gametes[0]}`,
    `${gA.gametes[0]}${gB.gametes[1]}`,
    `${gA.gametes[1]}${gB.gametes[0]}`,
    `${gA.gametes[1]}${gB.gametes[1]}`,
  ];
  return { genotype: `${gA.genotype}${gB.genotype}`, gametes };
}

export function computeDihybridCross({ parent1 = 'AaBb', parent2 = 'AaBb' } = {}) {
  const p1 = parseDihybridParent(parent1, 'parent1');
  const p2 = parseDihybridParent(parent2, 'parent2');

  const cells = [];
  const phenotypeCounts = {};

  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const rowGamete = p1.gametes[r];
      const colGamete = p2.gametes[c];
      const locusA = rowGamete[0] === colGamete[0] ? `${rowGamete[0]}${colGamete[0]}` : 'Aa';
      const locusB = rowGamete[1] === colGamete[1] ? `${rowGamete[1]}${colGamete[1]}` : 'Bb';
      const genotype = `${locusA}${locusB}`;
      const isYellow = locusA.includes('A');
      const isSmooth = locusB.includes('B');
      const phenotypeEs = `${isYellow ? 'Amarilla' : 'Verde'} y ${isSmooth ? 'lisa' : 'rugosa'}`;

      cells.push({
        index: r * 4 + c,
        row: r,
        col: c,
        rowGamete,
        colGamete,
        genotype,
        phenotypeEs,
      });
      phenotypeCounts[phenotypeEs] = (phenotypeCounts[phenotypeEs] ?? 0) + 1;
    }
  }

  return {
    gridSize: 16,
    gametes1: [...p1.gametes],
    gametes2: [...p2.gametes],
    cells,
    phenotypeCounts,
    ratioLabelEs: formatRatioLabel(phenotypeCounts),
  };
}

function approximateCritical05(df) {
  if (df <= 30) {
    return CHI_SQ_CRITICAL_05[df];
  }
  // Aproximacion de Wilson-Hilferty para z_0.95 = 1.6448536
  const z = 1.6448536;
  const term = 1 - 2 / (9 * df) + z * Math.sqrt(2 / (9 * df));
  return Number((df * (term ** 3)).toFixed(3));
}

export function computeChiSquareGenetics(observedCounts = [], expectedCounts = []) {
  if (!Array.isArray(observedCounts) || !Array.isArray(expectedCounts)) {
    throw new RangeError('observedCounts y expectedCounts deben ser arreglos.');
  }
  if (observedCounts.length !== expectedCounts.length) {
    throw new RangeError('observedCounts y expectedCounts deben tener la misma longitud.');
  }
  if (observedCounts.length < 2) {
    throw new RangeError('Se requieren al menos 2 categorias para calcular Chi-cuadrado.');
  }

  let chiSquare = 0;
  for (let i = 0; i < observedCounts.length; i += 1) {
    const o = Number(observedCounts[i]);
    const e = Number(expectedCounts[i]);
    if (!Number.isFinite(o) || o < 0) {
      throw new RangeError(`Valor observado invalido en indice ${i}: ${observedCounts[i]}.`);
    }
    if (!Number.isFinite(e) || e <= 0) {
      throw new RangeError(`Valor esperado invalido en indice ${i}: ${expectedCounts[i]} (debe ser > 0).`);
    }
    chiSquare += ((o - e) ** 2) / e;
  }

  const degreesOfFreedom = observedCounts.length - 1;
  const critical05 = approximateCritical05(degreesOfFreedom);
  const roundedChi = Number(chiSquare.toFixed(4));

  return {
    chiSquare: roundedChi,
    degreesOfFreedom,
    critical05,
    pApproxRejectedAt05: roundedChi >= critical05,
  };
}
