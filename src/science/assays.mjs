/**
 * Deterministic wet-lab & bio-analytical assay functions.
 * Zero-dependency ES module.
 */

/**
 * Compute arithmetic mean of a non-empty numeric array.
 * @param {number[]} values
 * @returns {number}
 */
function mean(values) {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  return sum / values.length;
}

/**
 * Compute sample standard deviation (n - 1).
 * @param {number[]} values
 * @returns {number}
 */
function sampleSd(values) {
  if (values.length < 2) return 0;
  const m = mean(values);
  let ss = 0;
  for (let i = 0; i < values.length; i++) {
    const d = values[i] - m;
    ss += d * d;
  }
  return Math.sqrt(ss / (values.length - 1));
}

/**
 * Normalize a single value or array of numbers into a finite number array.
 * @param {number|number[]} input
 * @param {string} label
 * @returns {number[]}
 */
function toReplicates(input, label) {
  const arr = Array.isArray(input) ? input : [input];
  if (arr.length === 0) {
    throw new Error(`${label} must contain at least one numeric value`);
  }
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const v = Number(arr[i]);
    if (!Number.isFinite(v)) {
      throw new Error(`${label} contains non-finite value at index ${i}`);
    }
    out.push(v);
  }
  return out;
}

/**
 * Fit an ordinary least-squares linear standard curve: abs = slope * conc + intercept.
 * Computes R^2, residual SD, LOD, LOQ, and interpolates unknown samples.
 * @param {Array<{conc: number, abs: number}>} standards
 * @param {Array<number|{id?: string, abs: number, dilution?: number}>} [unknowns=[]]
 */
export function fitStandardCurve(standards, unknowns = []) {
  if (!Array.isArray(standards) || standards.length < 3) {
    throw new Error('fitStandardCurve requires at least 3 standard points');
  }

  const pts = standards.map((pt, idx) => {
    const conc = Number(pt?.conc);
    const abs = Number(pt?.abs);
    if (!Number.isFinite(conc) || !Number.isFinite(abs)) {
      throw new Error(`Invalid standard point at index ${idx}`);
    }
    return { conc, abs };
  });

  const n = pts.length;
  const meanX = mean(pts.map((p) => p.conc));
  const meanY = mean(pts.map((p) => p.abs));

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = pts[i].conc - meanX;
    const dy = pts[i].abs - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx === 0) {
    throw new Error('Standard concentrations must have non-zero variance');
  }

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = slope * pts[i].conc + intercept;
    const res = pts[i].abs - pred;
    ssRes += res * res;
  }

  const rSquared = syy === 0 ? 1 : Math.max(0, 1 - ssRes / syy);
  const residualSd = Math.sqrt(ssRes / Math.max(1, n - 2));
  const absSlope = Math.abs(slope);
  const lod = absSlope === 0 ? Infinity : (3.3 * residualSd) / absSlope;
  const loq = absSlope === 0 ? Infinity : (10 * residualSd) / absSlope;

  let minAbs = Infinity;
  let maxAbs = -Infinity;
  for (let i = 0; i < n; i++) {
    if (pts[i].abs < minAbs) minAbs = pts[i].abs;
    if (pts[i].abs > maxAbs) maxAbs = pts[i].abs;
  }

  const mappedUnknowns = (unknowns || []).map((u, idx) => {
    const isObj = u !== null && typeof u === 'object';
    const id = isObj && u.id !== undefined ? String(u.id) : `unknown-${idx + 1}`;
    const abs = Number(isObj ? u.abs : u);
    const dilution = isObj && u.dilution !== undefined ? Number(u.dilution) : 1;

    if (!Number.isFinite(abs) || !Number.isFinite(dilution) || dilution <= 0) {
      throw new Error(`Invalid unknown sample at index ${idx}`);
    }

    const estimatedConc = slope === 0 ? NaN : (abs - intercept) / slope;
    const correctedConc = estimatedConc * dilution;
    const withinRange = abs >= minAbs && abs <= maxAbs;

    return { id, abs, estimatedConc, correctedConc, withinRange };
  });

  return {
    slope,
    intercept,
    rSquared,
    residualSd,
    lod,
    loq,
    unknowns: mappedUnknowns,
  };
}

/**
 * Assess nucleic acid concentration (Beer-Lambert) and UV absorbance purity ratios.
 * @param {object} params
 * @param {number} params.a260
 * @param {number} params.a280
 * @param {number} params.a230
 * @param {number} [params.factorUgMl=50]
 * @param {number} [params.dilution=1]
 * @param {number} [params.pathLengthCm=1]
 */
export function assessNucleicAcidPurity({
  a260,
  a280,
  a230,
  factorUgMl = 50,
  dilution = 1,
  pathLengthCm = 1,
}) {
  const v260 = Number(a260);
  const v280 = Number(a280);
  const v230 = Number(a230);
  const factor = Number(factorUgMl);
  const dil = Number(dilution);
  const path = Number(pathLengthCm);

  if (![v260, v280, v230, factor, dil, path].every(Number.isFinite) || path <= 0 || dil <= 0) {
    throw new Error('Invalid absorbance or optical parameters');
  }

  const concUgMl = (v260 / path) * factor * dil;
  const ratio260_280 = v280 === 0 ? 0 : v260 / v280;
  const ratio260_230 = v230 === 0 ? 0 : v260 / v230;
  const warnings = [];

  let moleculeGuess = 'dsDNA';
  let purityStatus = 'OPTIMAL';

  if (v260 < 0.05) {
    moleculeGuess = 'low-signal';
    purityStatus = 'LOW_CONCENTRATION';
    warnings.push('A260 < 0.05: signal too low for reliable ratio assessment');
  } else {
    if (ratio260_280 < 1.6) {
      moleculeGuess = 'protein-contaminated';
      purityStatus = 'CONTAMINATED';
      warnings.push('A260/A280 < 1.60: possible protein or phenol contamination');
    } else if (ratio260_280 >= 1.95) {
      moleculeGuess = 'RNA';
    } else {
      moleculeGuess = 'dsDNA';
    }

    if (ratio260_230 < 1.8) {
      purityStatus = 'CONTAMINATED';
      warnings.push('A260/A230 < 1.80: possible guanidine, EDTA, or carbohydrate carryover');
    }
  }

  return {
    concUgMl,
    ratio260_280,
    ratio260_230,
    moleculeGuess,
    purityStatus,
    warnings,
  };
}

/**
 * Compute relative gene expression using the Livak (2^-ddCt) method.
 * @param {object} params
 * @param {number|number[]} params.targetCtrl
 * @param {number|number[]} params.refCtrl
 * @param {number|number[]} params.targetTreat
 * @param {number|number[]} params.refTreat
 * @param {number} [params.efficiency=2.0]
 */
export function computeQpcrLivak({
  targetCtrl,
  refCtrl,
  targetTreat,
  refTreat,
  efficiency = 2.0,
}) {
  const eff = Number(efficiency);
  if (!Number.isFinite(eff) || eff <= 1) {
    throw new Error('efficiency must be a finite number > 1');
  }

  const tc = toReplicates(targetCtrl, 'targetCtrl');
  const rc = toReplicates(refCtrl, 'refCtrl');
  const tt = toReplicates(targetTreat, 'targetTreat');
  const rt = toReplicates(refTreat, 'refTreat');

  const meanTargetCtrl = mean(tc);
  const meanRefCtrl = mean(rc);
  const meanTargetTreat = mean(tt);
  const meanRefTreat = mean(rt);

  const deltaCtCtrl = meanTargetCtrl - meanRefCtrl;
  const deltaCtTreat = meanTargetTreat - meanRefTreat;
  const deltaDeltaCt = deltaCtTreat - deltaCtCtrl;

  const foldChange = Math.pow(eff, -deltaDeltaCt);
  const log2FoldChange = Math.log2(foldChange);

  const sdTc = sampleSd(tc);
  const sdRc = sampleSd(rc);
  const sdTt = sampleSd(tt);
  const sdRt = sampleSd(rt);

  const sdDeltaCtCtrl = Math.hypot(sdTc, sdRc);
  const sdDeltaCtTreat = Math.hypot(sdTt, sdRt);
  const sdDeltaCt = Math.hypot(sdDeltaCtCtrl, sdDeltaCtTreat);

  let regulation = 'UNCHANGED';
  if (foldChange >= 1.5) regulation = 'UPREGULATED';
  else if (foldChange <= 1 / 1.5) regulation = 'DOWNREGULATED';

  return {
    meanTargetCtrl,
    meanRefCtrl,
    meanTargetTreat,
    meanRefTreat,
    deltaCtCtrl,
    deltaCtTreat,
    deltaDeltaCt,
    foldChange,
    log2FoldChange,
    sdDeltaCt,
    regulation,
  };
}

/**
 * Analyze a DNA primer sequence for length, GC%, Tm (Wallace & salt-adjusted),
 * 3' GC clamp, and homopolymer runs.
 * @param {string} seq
 * @param {object} [options]
 * @param {number} [options.primerConcNm=250]
 * @param {number} [options.naMm=50]
 */
export function analyzePrimer(seq, { primerConcNm = 250, naMm = 50 } = {}) {
  const cleaned = String(seq || '')
    .toUpperCase()
    .replace(/[^ATCG]/g, '');

  if (cleaned.length === 0) {
    throw new Error('Primer sequence must contain at least one valid ATCG base');
  }

  const naM = Number(naMm) / 1000;
  if (!Number.isFinite(naM) || naM <= 0 || !Number.isFinite(Number(primerConcNm))) {
    throw new Error('Invalid salt or primer concentration');
  }

  let a = 0;
  let t = 0;
  let g = 0;
  let c = 0;
  let maxHomopolymer = 1;
  let currentRun = 1;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === 'A') a++;
    else if (ch === 'T') t++;
    else if (ch === 'G') g++;
    else if (ch === 'C') c++;

    if (i > 0) {
      if (cleaned[i] === cleaned[i - 1]) {
        currentRun++;
        if (currentRun > maxHomopolymer) maxHomopolymer = currentRun;
      } else {
        currentRun = 1;
      }
    }
  }

  const length = cleaned.length;
  const gcPct = ((g + c) / length) * 100;
  const tmWallaceC = 2 * (a + t) + 4 * (g + c);
  const tmSaltAdjustedC =
    length < 50
      ? 100.5 + 16.6 * Math.log10(naM) + 0.41 * gcPct - 820 / length
      : 81.5 + 16.6 * Math.log10(naM) + 0.41 * gcPct - 675 / length;

  const lastBase = cleaned[length - 1];
  const hasGcClamp = lastBase === 'G' || lastBase === 'C';

  const warnings = [];
  if (length < 18 || length > 30) {
    warnings.push(`Primer length ${length} nt is outside recommended 18-30 nt range`);
  }
  if (gcPct < 40 || gcPct > 60) {
    warnings.push(`GC content ${gcPct.toFixed(1)}% is outside recommended 40-60% range`);
  }
  if (!hasGcClamp) {
    warnings.push("Missing 3' G/C clamp");
  }
  if (maxHomopolymer >= 4) {
    warnings.push(`Homopolymer run of ${maxHomopolymer} bases detected`);
  }

  return {
    sequence: cleaned,
    length,
    gcPct,
    tmWallaceC,
    tmSaltAdjustedC,
    hasGcClamp,
    maxHomopolymer,
    warnings,
  };
}

/**
 * Fit exponential microbial growth rate (mu) and doubling time from OD600 time-series.
 * @param {Array<{timeH: number, od600: number}>|{timeHours: number[], od600: number[]}} samples
 */
export function fitMicrobialGrowth(samples) {
  let points = [];
  if (Array.isArray(samples)) {
    points = samples.map((s) => ({
      timeH: Number(s?.timeH),
      od600: Number(s?.od600),
    }));
  } else if (samples && Array.isArray(samples.timeHours) && Array.isArray(samples.od600)) {
    const len = Math.min(samples.timeHours.length, samples.od600.length);
    for (let i = 0; i < len; i++) {
      points.push({
        timeH: Number(samples.timeHours[i]),
        od600: Number(samples.od600[i]),
      });
    }
  } else {
    throw new Error('fitMicrobialGrowth requires an array of {timeH, od600} or {timeHours, od600}');
  }

  points = points.filter((p) => Number.isFinite(p.timeH) && Number.isFinite(p.od600));
  if (points.length < 2) {
    throw new Error('At least 2 valid growth samples are required');
  }

  let maxOd600 = -Infinity;
  for (let i = 0; i < points.length; i++) {
    if (points[i].od600 > maxOd600) maxOd600 = points[i].od600;
  }

  const ceiling = 0.8 * maxOd600;
  let expPts = points.filter((p) => p.od600 > 0.02 && p.od600 <= ceiling);
  if (expPts.length < 2) {
    expPts = points.filter((p) => p.od600 > 0);
  }
  if (expPts.length < 2) {
    throw new Error('Insufficient positive OD600 points for exponential fit');
  }

  const xs = expPts.map((p) => p.timeH);
  const ys = expPts.map((p) => Math.log(p.od600));
  const meanX = mean(xs);
  const meanY = mean(ys);

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx === 0) {
    throw new Error('Time points must have non-zero variance');
  }

  const muPerHour = sxy / sxx;
  const intercept = meanY - muPerHour * meanX;
  let ssRes = 0;
  for (let i = 0; i < xs.length; i++) {
    const res = ys[i] - (muPerHour * xs[i] + intercept);
    ssRes += res * res;
  }

  const rSquared = syy === 0 ? 1 : Math.max(0, 1 - ssRes / syy);
  const doublingTimeHours = muPerHour > 0 ? Math.LN2 / muPerHour : Infinity;
  const doublingTimeMin = doublingTimeHours * 60;

  return {
    muPerHour,
    doublingTimeHours,
    doublingTimeMin,
    rSquared,
    maxOd600,
  };
}

/**
 * Parse ASCII PGM (P2), binary PGM (P5 Buffer/Uint8Array), or CSV/whitespace
 * numeric text matrix into { width, height, maxVal, gray: Uint8Array } normalized to 0..255.
 * @param {string|Uint8Array|Buffer} input
 */
export function parseGrayscaleMatrix(input) {
  if (input instanceof Uint8Array) {
    const headerSlice = new TextDecoder('ascii').decode(
      input.subarray(0, Math.min(input.length, 256))
    );
    if (headerSlice.startsWith('P5')) {
      return parseP5(input);
    }
    if (headerSlice.startsWith('P2')) {
      return parseP2(new TextDecoder('ascii').decode(input));
    }
    return parseNumericText(new TextDecoder('utf8').decode(input));
  }

  if (typeof input === 'string') {
    const trimmed = input.trimStart();
    if (trimmed.startsWith('P2')) {
      return parseP2(trimmed);
    }
    return parseNumericText(trimmed);
  }

  throw new Error('Unsupported input type for parseGrayscaleMatrix');
}

function parseP2(text) {
  const tokens = text
    .replace(/#[^\r\n]*/g, ' ')
    .trim()
    .split(/\s+/);

  if (tokens[0] !== 'P2' || tokens.length < 4) {
    throw new Error('Invalid P2 PGM header');
  }

  const width = Number(tokens[1]);
  const height = Number(tokens[2]);
  const maxVal = Number(tokens[3]);
  const expected = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || maxVal <= 0) {
    throw new Error('Invalid P2 PGM dimensions or maxVal');
  }
  if (tokens.length - 4 < expected) {
    throw new Error('Truncated P2 PGM pixel data');
  }

  const gray = new Uint8Array(expected);
  const scale = 255 / maxVal;
  for (let i = 0; i < expected; i++) {
    const v = Number(tokens[4 + i]);
    gray[i] = Math.max(0, Math.min(255, Math.round(v * scale)));
  }
  return { width, height, maxVal, gray };
}

function parseP5(bytes) {
  let idx = 0;
  const tokens = [];
  const n = bytes.length;

  const isWs = (b) => b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d;

  while (tokens.length < 4 && idx < n) {
    while (idx < n && isWs(bytes[idx])) idx++;
    if (idx < n && bytes[idx] === 0x23) {
      while (idx < n && bytes[idx] !== 0x0a && bytes[idx] !== 0x0d) idx++;
      continue;
    }
    const start = idx;
    while (idx < n && !isWs(bytes[idx]) && bytes[idx] !== 0x23) idx++;
    if (idx > start) {
      tokens.push(new TextDecoder('ascii').decode(bytes.subarray(start, idx)));
    }
  }

  if (tokens[0] !== 'P5' || tokens.length < 4) {
    throw new Error('Invalid P5 PGM header');
  }

  if (idx < n && isWs(bytes[idx])) idx++;

  const width = Number(tokens[1]);
  const height = Number(tokens[2]);
  const maxVal = Number(tokens[3]);
  const expected = width * height;

  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || maxVal <= 0) {
    throw new Error('Invalid P5 PGM dimensions or maxVal');
  }

  const gray = new Uint8Array(expected);
  const scale = 255 / maxVal;
  const avail = Math.min(expected, n - idx);
  for (let i = 0; i < avail; i++) {
    gray[i] = Math.max(0, Math.min(255, Math.round(bytes[idx + i] * scale)));
  }
  return { width, height, maxVal, gray };
}

function parseNumericText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length === 0) {
    throw new Error('Empty numeric matrix');
  }

  const rows = lines.map((line) =>
    line
      .split(/[\s,;]+/)
      .filter((t) => t.length > 0)
      .map(Number)
  );

  const height = rows.length;
  const width = rows[0].length;
  if (width === 0) {
    throw new Error('Empty row in numeric matrix');
  }

  let maxVal = 0;
  for (let r = 0; r < height; r++) {
    if (rows[r].length !== width) {
      throw new Error(`Inconsistent row width at row ${r}`);
    }
    for (let c = 0; c < width; c++) {
      const v = rows[r][c];
      if (!Number.isFinite(v)) {
        throw new Error(`Non-numeric value at row ${r}, col ${c}`);
      }
      if (v > maxVal) maxVal = v;
    }
  }

  const effectiveMax = maxVal > 0 ? maxVal : 1;
  const scale = maxVal > 255 || maxVal <= 1 ? 255 / effectiveMax : 1;
  const gray = new Uint8Array(width * height);
  let k = 0;
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      gray[k++] = Math.max(0, Math.min(255, Math.round(rows[r][c] * scale)));
    }
  }

  return { width, height, maxVal: maxVal || 255, gray };
}
