/**
 * Pure acid-base titration stoichiometry, equilibrium pH & indicator color model (25 C).
 * Zero-dependency ES module for Bachillerato chemistry.
 */

const KW = 1e-14;

export const ACID_PRESETS = Object.freeze({
  HCL: Object.freeze({
    id: 'HCL',
    formula: 'HCl',
    nameEs: 'HCl (Ácido fuerte)',
    strong: true,
    pKa: -6.3,
    defaultConcM: 0.10,
  }),
  CH3COOH: Object.freeze({
    id: 'CH3COOH',
    formula: 'CH₃COOH',
    nameEs: 'CH₃COOH (Vinagre, ácido débil)',
    strong: false,
    pKa: 4.76,
    defaultConcM: 0.10,
  }),
});

export const INDICATORS = Object.freeze({
  fenolftaleina: Object.freeze({
    id: 'fenolftaleina',
    nameEs: 'Fenolftaleína',
    transitionPhMin: 8.2,
    transitionPhMax: 10.0,
    acidColorHex: '#e2e8f0',
    baseColorHex: '#ec4899',
  }),
  bromotimol: Object.freeze({
    id: 'bromotimol',
    nameEs: 'Azul de bromotimol',
    transitionPhMin: 6.0,
    transitionPhMax: 7.6,
    acidColorHex: '#facc15',
    neutralColorHex: '#10b981',
    baseColorHex: '#3b82f6',
  }),
  universal: Object.freeze({
    id: 'universal',
    nameEs: 'Indicador universal',
    transitionPhMin: 2.0,
    transitionPhMax: 12.0,
  }),
});

const UNIVERSAL_STOPS = Object.freeze([
  Object.freeze({ ph: 2.0, hex: '#ef4444' }),
  Object.freeze({ ph: 4.0, hex: '#f97316' }),
  Object.freeze({ ph: 6.0, hex: '#facc15' }),
  Object.freeze({ ph: 7.0, hex: '#22c55e' }),
  Object.freeze({ ph: 8.5, hex: '#06b6d4' }),
  Object.freeze({ ph: 10.5, hex: '#3b82f6' }),
  Object.freeze({ ph: 12.0, hex: '#8b5cf6' }),
]);

function hexToRgb(hex) {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const toByte = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function lerpHex(hexA, hexB, t) {
  const u = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * u, g1 + (g2 - g1) * u, b1 + (b2 - b1) * u);
}

/**
 * Returns the #rrggbb color hex of an acid-base indicator at a given pH.
 * @param {number} ph
 * @param {string} [indicatorId='fenolftaleina']
 * @returns {string}
 */
export function indicatorColorHex(ph, indicatorId = 'fenolftaleina') {
  const pH = Number(ph);
  if (!Number.isFinite(pH)) {
    throw new Error('ph debe ser un número finito');
  }
  const key = String(indicatorId ?? 'fenolftaleina').toLowerCase().trim();
  const indicator = INDICATORS[key];
  if (!indicator) {
    throw new Error(`Indicador desconocido: "${indicatorId}"`);
  }

  if (key === 'fenolftaleina') {
    if (pH < 8.2) return '#e2e8f0';
    if (pH >= 10.0) return '#ec4899';
    return lerpHex('#e2e8f0', '#ec4899', (pH - 8.2) / (10.0 - 8.2));
  }

  if (key === 'bromotimol') {
    if (pH < 6.0) return '#facc15';
    if (pH <= 7.6) return '#10b981';
    return '#3b82f6';
  }

  // universal indicator scale
  if (pH <= UNIVERSAL_STOPS[0].ph) return UNIVERSAL_STOPS[0].hex;
  const last = UNIVERSAL_STOPS[UNIVERSAL_STOPS.length - 1];
  if (pH >= last.ph) return last.hex;

  for (let i = 0; i < UNIVERSAL_STOPS.length - 1; i++) {
    const a = UNIVERSAL_STOPS[i];
    const b = UNIVERSAL_STOPS[i + 1];
    if (pH <= b.ph) {
      return lerpHex(a.hex, b.hex, (pH - a.ph) / (b.ph - a.ph));
    }
  }
  return last.hex;
}

/**
 * Solves exact charge balance for a monoprotic weak acid (Ka) titrated with a strong base:
 * [H3O+] + Cb = Kw / [H3O+] + Ca * Ka / ([H3O+] + Ka).
 * Uses cancellation-free form and bisection on pH (monotonically decreasing residual).
 */
function solveWeakAcidPh(ca, cb, ka) {
  const chargeBalance = (pH) => {
    const h = Math.pow(10, -pH);
    return h - KW / h + (cb * h + (cb - ca) * ka) / (h + ka);
  };

  let lo = -2;
  let hi = 16;
  while (chargeBalance(lo) <= 0) lo -= 2;
  while (chargeBalance(hi) >= 0) hi += 2;

  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (chargeBalance(mid) > 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Computes chemical state at a point of a strong-base (NaOH) titration of an acid at 25 C.
 * @param {object} [params]
 * @returns {object}
 */
export function computeTitrationPoint({
  acidId = 'HCL',
  acidVolMl = 25,
  acidConcM = 0.10,
  baseConcM = 0.10,
  baseAddedMl = 0,
  indicatorId = 'fenolftaleina',
} = {}) {
  const acidKey = String(acidId ?? 'HCL').toUpperCase().trim();
  const acid = ACID_PRESETS[acidKey];
  if (!acid) {
    throw new Error(`Ácido desconocido: "${acidId}"`);
  }

  const vAcid = Number(acidVolMl);
  const cAcid = Number(acidConcM);
  const cBase = Number(baseConcM);
  const vBase = Number(baseAddedMl);

  if (!Number.isFinite(vAcid) || vAcid <= 0) throw new Error('acidVolMl debe ser > 0');
  if (!Number.isFinite(cAcid) || cAcid <= 0) throw new Error('acidConcM debe ser > 0');
  if (!Number.isFinite(cBase) || cBase <= 0) throw new Error('baseConcM debe ser > 0');
  if (!Number.isFinite(vBase) || vBase < 0) throw new Error('baseAddedMl debe ser >= 0');

  const totalVolMl = vAcid + vBase;
  const totalVolL = totalVolMl / 1000;
  const molAcidInit = (vAcid / 1000) * cAcid;
  const molBaseAdded = (vBase / 1000) * cBase;
  const equivalenceVolMl = (vAcid * cAcid) / cBase;

  const ca = molAcidInit / totalVolL;
  const cb = molBaseAdded / totalVolL;

  let h3oM;
  let ohM;
  let ph;

  if (acid.strong) {
    const delta = ca - cb;
    if (Math.abs(delta) < 1e-15) {
      h3oM = Math.sqrt(KW);
      ohM = KW / h3oM;
      ph = 7.0;
    } else if (delta > 0) {
      h3oM = 0.5 * (delta + Math.sqrt(delta * delta + 4 * KW));
      ohM = KW / h3oM;
      ph = -Math.log10(h3oM);
    } else {
      const excessOh = -delta;
      ohM = 0.5 * (excessOh + Math.sqrt(excessOh * excessOh + 4 * KW));
      h3oM = KW / ohM;
      ph = -Math.log10(h3oM);
    }
  } else {
    const ka = Math.pow(10, -acid.pKa);
    ph = solveWeakAcidPh(ca, cb, ka);
    h3oM = Math.pow(10, -ph);
    ohM = KW / h3oM;
  }

  let classificationEs = 'Neutro';
  if (ph < 6.95) {
    classificationEs = 'Ácido';
  } else if (ph > 7.05) {
    classificationEs = 'Básico';
  }

  const nearEquivalence = Math.abs(vBase - equivalenceVolMl) <= 0.6;
  const indKey = String(indicatorId ?? 'fenolftaleina').toLowerCase().trim();
  const colorHex = indicatorColorHex(ph, indKey);

  return {
    acidId: acid.id,
    acidNameEs: acid.nameEs,
    indicatorId: INDICATORS[indKey].id,
    indicatorNameEs: INDICATORS[indKey].nameEs,
    acidVolMl: vAcid,
    acidConcM: cAcid,
    baseConcM: cBase,
    baseAddedMl: vBase,
    totalVolMl,
    equivalenceVolMl,
    ph,
    poh: 14 - ph,
    h3oM,
    ohM,
    classificationEs,
    nearEquivalence,
    colorHex,
  };
}

/**
 * Generates { baseAddedMl, ph } points across [0, maxBaseMl] for real-time curve plotting.
 * @param {object} [params]
 * @param {number} [maxBaseMl=50]
 * @param {number} [stepMl=1]
 * @returns {Array<{baseAddedMl: number, ph: number}>}
 */
export function buildTitrationCurve(params = {}, maxBaseMl = 50, stepMl = 1) {
  const maxBase = Number(maxBaseMl);
  const step = Number(stepMl);
  if (!Number.isFinite(maxBase) || maxBase < 0) {
    throw new Error('maxBaseMl debe ser >= 0');
  }
  if (!Number.isFinite(step) || step <= 0) {
    throw new Error('stepMl debe ser > 0');
  }

  const points = [];
  const count = Math.floor(maxBase / step + 1e-9);
  for (let i = 0; i <= count; i++) {
    const vBase = Math.min(maxBase, Number((i * step).toFixed(6)));
    const { ph } = computeTitrationPoint({ ...params, baseAddedMl: vBase });
    points.push({ baseAddedMl: vBase, ph });
  }

  if (points.length === 0 || points[points.length - 1].baseAddedMl < maxBase - 1e-9) {
    const { ph } = computeTitrationPoint({ ...params, baseAddedMl: maxBase });
    points.push({ baseAddedMl: maxBase, ph });
  }

  return points;
}
