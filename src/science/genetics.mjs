/** Pure DNA base-pairing, real gene presets, mRNA transcription, translation & point-mutation logic. */

export const GENE_PRESETS = Object.freeze({
  GFP: {
    id: 'GFP',
    nameEs: 'GFP (Proteína Verde Fluorescente)',
    sequence: 'ATGAGCAAAGGAGAAGAACTTTTC',
    noteEs: 'Fragmento inicial del gen GFP (Aequorea victoria) usado como marcador fluorescente en biología celular.',
  },
  INSULINA: {
    id: 'INSULINA',
    nameEs: 'Insulina Humana (INS)',
    sequence: 'ATGGCCCTGTGGATGCGCCTCCTG',
    noteEs: 'Inicio del péptido señal de la preproinsulina humana, clave en la regulación de glucosa.',
  },
  HEMOGLOBINA: {
    id: 'HEMOGLOBINA',
    nameEs: 'Hemoglobina Beta (HBB)',
    sequence: 'ATGGTGCACCTGACTCCTGAGGAG',
    noteEs: 'Inicio de la cadena beta-globina; el codón 6 (GAG→GUG) es el sitio clásico de la anemia falciforme.',
  },
});

export const DEFAULT_CODING_SEQUENCE = GENE_PRESETS.GFP.sequence;

export const DNA_COMPLEMENT = Object.freeze({ A: 'T', T: 'A', C: 'G', G: 'C' });
export const TEMPLATE_TO_MRNA = Object.freeze({ A: 'U', T: 'A', C: 'G', G: 'C' });

export const BASE_COLORS = Object.freeze({
  A: 0x22d3ee,
  T: 0xf59e0b,
  C: 0x818cf8,
  G: 0x34d399,
  U: 0xf43f5e,
  MUTATION: 0xef4444,
});

const CODON_TABLE = Object.freeze({
  UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
  CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
  AUU: 'Ile', AUC: 'Ile', AUA: 'Ile', AUG: 'Met',
  GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
  UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser',
  CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
  ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
  UAU: 'Tyr', UAC: 'Tyr', UAA: 'STOP', UAG: 'STOP',
  CAU: 'His', CAC: 'His', CAA: 'Gln', CAG: 'Gln',
  AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys',
  GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu',
  UGU: 'Cys', UGC: 'Cys', UGA: 'STOP', UGG: 'Trp',
  CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
  AGU: 'Ser', AGC: 'Ser', AGA: 'Arg', AGG: 'Arg',
  GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly',
});

export function getGenePreset(id) {
  const g = GENE_PRESETS[String(id ?? '').toUpperCase()];
  if (!g) throw new Error(`Gen desconocido: "${id}"`);
  return g;
}

export function normalizeDnaSequence(seq) {
  const clean = String(seq ?? '').toUpperCase().replace(/\s+/g, '');
  if (!clean || /[^ATCG]/.test(clean)) {
    throw new Error(`Secuencia de ADN inválida: "${seq}".`);
  }
  return clean;
}

export function complementBase(base) {
  const comp = DNA_COMPLEMENT[String(base ?? '').toUpperCase()];
  if (!comp) throw new Error(`Base de ADN inválida: "${base}"`);
  return comp;
}

export function transcribeTemplateBase(templateBase) {
  const rna = TEMPLATE_TO_MRNA[String(templateBase ?? '').toUpperCase()];
  if (!rna) throw new Error(`Base molde inválida: "${templateBase}"`);
  return rna;
}

export function hydrogenBondCount(base) {
  const b = String(base ?? '').toUpperCase();
  if (b === 'A' || b === 'T') return 2;
  if (b === 'C' || b === 'G') return 3;
  throw new Error(`Base inválida: "${base}"`);
}

export function buildDnaModel(codingSeq = DEFAULT_CODING_SEQUENCE) {
  const coding = normalizeDnaSequence(codingSeq);
  const pairs = [];
  let template = '';
  let mrna = '';
  for (let i = 0; i < coding.length; i++) {
    const c = coding[i];
    const t = complementBase(c);
    const r = transcribeTemplateBase(t);
    template += t;
    mrna += r;
    pairs.push({ index: i, coding: c, template: t, mrna: r, hydrogenBonds: hydrogenBondCount(c) });
  }
  return { coding, template, mrna, pairs };
}

export function translateCodon(codon) {
  return CODON_TABLE[String(codon ?? '').toUpperCase()] ?? '???';
}

export function translateMrna(mrnaSeq) {
  const clean = String(mrnaSeq ?? '').toUpperCase().replace(/\s+/g, '');
  const chain = [];
  for (let i = 0; i + 3 <= clean.length; i += 3) {
    const codon = clean.slice(i, i + 3);
    chain.push({ codon, aa: translateCodon(codon) });
  }
  return chain;
}

export function formatAminoAcidChain(mrnaSeq) {
  return translateMrna(mrnaSeq).map((c) => c.aa).join('-');
}

export function applyPointMutation(codingSeq, index, forcedBase) {
  const clean = normalizeDnaSequence(codingSeq);
  if (!Number.isInteger(index) || index < 0 || index >= clean.length) {
    throw new RangeError(`Índice fuera de rango: ${index}`);
  }
  const originalBase = clean[index];
  const alternatives = ['A', 'T', 'C', 'G'].filter((b) => b !== originalBase);
  const newBase = forcedBase ? normalizeDnaSequence(forcedBase)[0] : alternatives[index % alternatives.length];
  if (newBase === originalBase) throw new Error('La nueva base debe diferir de la original.');

  const mutatedSequence = clean.slice(0, index) + newBase + clean.slice(index + 1);
  const before = buildDnaModel(clean);
  const after = buildDnaModel(mutatedSequence);

  const codonStart = Math.floor(index / 3) * 3;
  const originalCodon = before.mrna.slice(codonStart, codonStart + 3);
  const mutatedCodon = after.mrna.slice(codonStart, codonStart + 3);
  const originalAa = originalCodon.length === 3 ? translateCodon(originalCodon) : 'N/A';
  const mutatedAa = mutatedCodon.length === 3 ? translateCodon(mutatedCodon) : 'N/A';

  let impactType = 'missense';
  let explanationEs = '';
  if (originalAa === mutatedAa) {
    impactType = 'silent';
    explanationEs = `Mutación silenciosa (pos ${index + 1}, ${originalBase}→${newBase}): ${originalCodon}→${mutatedCodon} mantiene ${mutatedAa}.`;
  } else if (mutatedAa === 'STOP') {
    impactType = 'nonsense';
    explanationEs = `Mutación sin sentido (pos ${index + 1}, ${originalBase}→${newBase}): ${originalCodon} (${originalAa}) pasa a ${mutatedCodon} (STOP prematuro).`;
  } else {
    impactType = 'missense';
    explanationEs = `Cambio de sentido (pos ${index + 1}, ${originalBase}→${newBase}): ${originalCodon} (${originalAa}) → ${mutatedCodon} (${mutatedAa}).`;
  }

  return {
    index,
    originalBase,
    newBase,
    mutatedSequence,
    originalCodon,
    mutatedCodon,
    originalAa,
    mutatedAa,
    impactType,
    explanationEs,
  };
}

// ─── Quantitative Genetics: Hardy-Weinberg Equilibrium & CRISPR Guide Metrics ──

/**
 * Computes deterministic Hardy-Weinberg population genotype frequencies and expected counts:
 * p + q = 1, p^2 (AA) + 2pq (Aa) + q^2 (aa) = 1.
 */
export function hardyWeinbergEquilibrium(alleleFreqP, populationSize = 1000) {
  const p = Number(alleleFreqP);
  const n = Number(populationSize);
  if (!Number.isFinite(p) || p < 0 || p > 1) {
    throw new RangeError('La frecuencia alelica p debe estar en [0, 1].');
  }
  if (!Number.isFinite(n) || n <= 0) {
    throw new RangeError('El tamano poblacional populationSize debe ser > 0.');
  }

  const q = 1 - p;
  const freqAA = p * p;
  const freqAa = 2 * p * q;
  const freqaa = q * q;
  const sumFreq = freqAA + freqAa + freqaa;

  return {
    p,
    q,
    freqAA,
    freqAa,
    freqaa,
    sumFreq,
    heterozygosity: freqAa,
    populationSize: n,
    expectedCounts: {
      AA: freqAA * n,
      Aa: freqAa * n,
      aa: freqaa * n,
    },
  };
}

/**
 * Analyzes a DNA guide/target sequence for CRISPR-Cas9 (SpCas9) quantitative metrics:
 * - GC% content (optimal sgRNA window 40% - 60%)
 * - Melting temperature Tm via Wallace rule: 2(A+T) + 4(G+C) degC
 * - Basic salt-adjusted Tm (Marmur-Doty, L >= 14 nt): 64.9 + 41*(G+C - 16.4)/L degC
 * - SpCas9 5'-NGG-3' PAM site detection (and preceding 20-nt protospacer when present)
 */
export function analyzeCrisprGuide(dnaSequence) {
  const sequence = normalizeDnaSequence(dnaSequence);
  const length = sequence.length;
  const counts = { A: 0, T: 0, C: 0, G: 0 };
  for (let i = 0; i < length; i++) {
    counts[sequence[i]] += 1;
  }

  const gcCount = counts.G + counts.C;
  const atCount = counts.A + counts.T;
  const gcFraction = gcCount / length;
  const gcPercent = gcFraction * 100;
  const tmWallaceC = 2 * atCount + 4 * gcCount;
  const tmSaltAdjustedC = length >= 14 ? 64.9 + (41 * (gcCount - 16.4)) / length : tmWallaceC;

  const pamSites = [];
  for (let i = 0; i <= length - 3; i++) {
    if (sequence[i + 1] === 'G' && sequence[i + 2] === 'G') {
      pamSites.push({
        index: i,
        pam: sequence.slice(i, i + 3),
        protospacer20: i >= 20 ? sequence.slice(i - 20, i) : null,
      });
    }
  }

  const hasPam = pamSites.length > 0;
  const endsWithPam = length >= 3 && sequence[length - 2] === 'G' && sequence[length - 1] === 'G';
  const optimalGc = gcPercent >= 40 && gcPercent <= 60;
  const summaryEs = `GC ${gcPercent.toFixed(1)}% · Tm ${tmWallaceC.toFixed(1)} °C · PAM NGG: ${pamSites.length}`;

  return {
    sequence,
    length,
    counts,
    gcCount,
    gcFraction,
    gcPercent,
    tmWallaceC,
    tmSaltAdjustedC,
    pamSites,
    hasPam,
    endsWithPam,
    optimalGc,
    summaryEs,
  };
}
