/**
 * @fileoverview Pure deterministic microscopy optics, bioimage segmentation,
 * colocalization, hemocytometer, and synthetic slide generation utilities.
 * Zero external dependencies.
 */

/**
 * Frozen preset map of microscope objectives.
 * @type {Readonly<Record<string, {
 *   id: string,
 *   labelEs: string,
 *   magnification: number,
 *   na: number,
 *   immersionMedium: string,
 *   refractiveIndex: number,
 *   workingDistanceMm: number
 * }>>}
 */
export const OBJECTIVE_PRESETS = Object.freeze({
  '4x': Object.freeze({
    id: '4x',
    labelEs: '4x Plan Acromático (Aire)',
    magnification: 4,
    na: 0.1,
    immersionMedium: 'air',
    refractiveIndex: 1.0,
    workingDistanceMm: 18.5,
  }),
  '10x': Object.freeze({
    id: '10x',
    labelEs: '10x Plan Fluor (Aire)',
    magnification: 10,
    na: 0.3,
    immersionMedium: 'air',
    refractiveIndex: 1.0,
    workingDistanceMm: 10.0,
  }),
  '40x': Object.freeze({
    id: '40x',
    labelEs: '40x Plan Fluor (Aire)',
    magnification: 40,
    na: 0.65,
    immersionMedium: 'air',
    refractiveIndex: 1.0,
    workingDistanceMm: 0.65,
  }),
  '60x-water': Object.freeze({
    id: '60x-water',
    labelEs: '60x Plan Apo (Agua)',
    magnification: 60,
    na: 1.2,
    immersionMedium: 'water',
    refractiveIndex: 1.333,
    workingDistanceMm: 0.28,
  }),
  '100x-oil': Object.freeze({
    id: '100x-oil',
    labelEs: '100x Plan Apo (Aceite)',
    magnification: 100,
    na: 1.4,
    immersionMedium: 'oil',
    refractiveIndex: 1.515,
    workingDistanceMm: 0.13,
  }),
});

/**
 * Frozen preset map of fluorophores and brightfield illumination.
 * @type {Readonly<Record<string, {
 *   id: string,
 *   labelEs: string,
 *   excitationNm: number | null,
 *   emissionNm: number,
 *   wavelengthNm: number,
 *   colorHex: string
 * }>>}
 */
export const FLUOROPHORE_PRESETS = Object.freeze({
  BRIGHTFIELD: Object.freeze({
    id: 'BRIGHTFIELD',
    labelEs: 'Campo Claro (550 nm)',
    excitationNm: null,
    emissionNm: 550,
    wavelengthNm: 550,
    colorHex: '#f8fafc',
  }),
  DAPI: Object.freeze({
    id: 'DAPI',
    labelEs: 'DAPI (Núcleos)',
    excitationNm: 358,
    emissionNm: 461,
    wavelengthNm: 461,
    colorHex: '#3b82f6',
  }),
  GFP: Object.freeze({
    id: 'GFP',
    labelEs: 'GFP (Verde)',
    excitationNm: 488,
    emissionNm: 509,
    wavelengthNm: 509,
    colorHex: '#22c55e',
  }),
  MCHERRY: Object.freeze({
    id: 'MCHERRY',
    labelEs: 'mCherry (Rojo)',
    excitationNm: 587,
    emissionNm: 610,
    wavelengthNm: 610,
    colorHex: '#ef4444',
  }),
});

const SCALE_BAR_CANDIDATES_UM = [1, 2, 5, 10, 20, 50, 100, 200, 500];

/**
 * Computes optical resolution limits, depth of field, Nyquist sampling,
 * field of view, and an optimal scale bar.
 *
 * @param {object} [params]
 * @param {number} [params.magnification=40]
 * @param {number} [params.na=0.65]
 * @param {number} [params.wavelengthNm=509]
 * @param {number} [params.refractiveIndex=1.0]
 * @param {number} [params.sensorPixelUm=6.5]
 * @param {number} [params.relayMag=1.0]
 * @param {number} [params.viewportWidthPx=512]
 * @returns {{
 *   abbeLateralUm: number,
 *   rayleighLateralUm: number,
 *   axialDepthUm: number,
 *   umPerPixel: number,
 *   nyquistMaxUmPerPixel: number,
 *   nyquistOk: boolean,
 *   fieldOfViewUm: number,
 *   maxUsefulMag: number,
 *   scaleBar: { lengthUm: number, widthPx: number, label: string }
 * }}
 */
export function computeOptics({
  magnification = 40,
  na = 0.65,
  wavelengthNm = 509,
  refractiveIndex = 1.0,
  sensorPixelUm = 6.5,
  relayMag = 1.0,
  viewportWidthPx = 512,
} = {}) {
  if (!Number.isFinite(magnification) || magnification <= 0) {
    throw new RangeError('magnification must be a finite number > 0');
  }
  if (!Number.isFinite(na) || na <= 0) {
    throw new RangeError('na must be a finite number > 0');
  }
  if (!Number.isFinite(wavelengthNm) || wavelengthNm <= 0) {
    throw new RangeError('wavelengthNm must be a finite number > 0');
  }
  if (!Number.isFinite(refractiveIndex) || refractiveIndex <= 0) {
    throw new RangeError('refractiveIndex must be a finite number > 0');
  }
  if (na > refractiveIndex * 1.02) {
    throw new RangeError(`na (${na}) cannot exceed refractiveIndex * 1.02 (${refractiveIndex * 1.02})`);
  }
  if (!Number.isFinite(sensorPixelUm) || sensorPixelUm <= 0) {
    throw new RangeError('sensorPixelUm must be a finite number > 0');
  }
  if (!Number.isFinite(relayMag) || relayMag <= 0) {
    throw new RangeError('relayMag must be a finite number > 0');
  }
  if (!Number.isFinite(viewportWidthPx) || viewportWidthPx <= 0) {
    throw new RangeError('viewportWidthPx must be a finite number > 0');
  }

  const effectiveNa = Math.min(na, refractiveIndex * 0.9999);
  const wavelengthUm = wavelengthNm / 1000;
  const abbeLateralUm = (0.61 * wavelengthUm) / effectiveNa;
  const rayleighLateralUm = (0.61 * wavelengthUm) / effectiveNa;
  const axialDepthUm = (2 * refractiveIndex * wavelengthUm) / (effectiveNa * effectiveNa);
  const umPerPixel = sensorPixelUm / (magnification * relayMag);
  const nyquistMaxUmPerPixel = abbeLateralUm / 2.3;
  const nyquistOk = umPerPixel <= nyquistMaxUmPerPixel;
  const fieldOfViewUm = viewportWidthPx * umPerPixel;
  const maxUsefulMag = Math.round(1000 * effectiveNa);

  const targetBarUm = fieldOfViewUm * 0.21;
  let bestLengthUm = SCALE_BAR_CANDIDATES_UM[0];
  let bestScore = Infinity;
  for (const candidate of SCALE_BAR_CANDIDATES_UM) {
    const ratio = candidate / fieldOfViewUm;
    const inRangePenalty = ratio >= 0.15 && ratio <= 0.28 ? 0 : 1;
    const score = inRangePenalty + Math.abs(candidate - targetBarUm) / Math.max(fieldOfViewUm, 1e-9);
    if (score < bestScore) {
      bestScore = score;
      bestLengthUm = candidate;
    }
  }

  const widthPx = Math.max(1, Math.round(bestLengthUm / umPerPixel));

  return {
    abbeLateralUm,
    rayleighLateralUm,
    axialDepthUm,
    umPerPixel,
    nyquistMaxUmPerPixel,
    nyquistOk,
    fieldOfViewUm,
    maxUsefulMag,
    scaleBar: {
      lengthUm: bestLengthUm,
      widthPx,
      label: `${bestLengthUm} µm`,
    },
  };
}

/**
 * Computes the exact Otsu threshold (0..255) maximizing between-class variance.
 *
 * @param {Uint8Array | Uint8ClampedArray | number[]} grayValues
 * @returns {number}
 */
export function computeOtsuThreshold(grayValues) {
  if (!grayValues || typeof grayValues.length !== 'number') {
    throw new TypeError('grayValues must be an array or typed array');
  }
  const total = grayValues.length;
  if (total === 0) {
    return 0;
  }

  const hist = new Uint32Array(256);
  let sumAll = 0;
  for (let i = 0; i < total; i++) {
    const v = Math.max(0, Math.min(255, grayValues[i] | 0));
    hist[v]++;
    sumAll += v;
  }

  let sumBg = 0;
  let weightBg = 0;
  let maxVariance = -1;
  let bestThreshold = 0;

  for (let t = 0; t < 256; t++) {
    weightBg += hist[t];
    if (weightBg === 0) continue;

    const weightFg = total - weightBg;
    if (weightFg === 0) break;

    sumBg += t * hist[t];
    const meanBg = sumBg / weightBg;
    const meanFg = (sumAll - sumBg) / weightFg;
    const diff = meanBg - meanFg;
    const betweenVar = weightBg * weightFg * diff * diff;

    if (betweenVar > maxVariance) {
      maxVariance = betweenVar;
      bestThreshold = t;
    }
  }

  return bestThreshold;
}

/**
 * Segments a 1-channel grayscale or 4-channel RGBA bioimage using iterative
 * 8-connected-component labeling and computes morphometric statistics.
 *
 * @param {object} params
 * @param {Uint8Array | Uint8ClampedArray | number[]} params.data
 * @param {number} params.width
 * @param {number} params.height
 * @param {number} [params.channels=1]
 * @param {'auto'|'luma'|'red'|'green'|'blue'} [params.channelMode='auto']
 * @param {boolean} [params.invert=false]
 * @param {number | null} [params.threshold=null]
 * @param {number} [params.umPerPixel=0.325]
 * @param {number} [params.minAreaPx=6]
 * @param {number} [params.maxAreaPx=50000]
 * @returns {{
 *   width: number,
 *   height: number,
 *   threshold: number,
 *   umPerPixel: number,
 *   count: number,
 *   totalAreaUm2: number,
 *   confluencePct: number,
 *   meanAreaUm2: number,
 *   meanDiameterUm: number,
 *   meanCircularity: number,
 *   cells: Array<{
 *     id: number,
 *     areaPx: number,
 *     areaUm2: number,
 *     perimeterPx: number,
 *     perimeterUm: number,
 *     circularity: number,
 *     eqDiameterUm: number,
 *     centroidX: number,
 *     centroidY: number,
 *     meanIntensity: number,
 *     integratedDensity: number
 *   }>,
 *   mask: Uint8Array
 * }}
 */
export function segmentBioImage({
  data,
  width,
  height,
  channels = 1,
  channelMode = 'auto',
  invert = false,
  threshold = null,
  umPerPixel = 0.325,
  minAreaPx = 6,
  maxAreaPx = 50000,
}) {
  if (!data || typeof data.length !== 'number') {
    throw new TypeError('data must be an array or typed array');
  }
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new RangeError('width and height must be positive integers');
  }
  if (channels !== 1 && channels !== 4) {
    throw new RangeError('channels must be 1 or 4');
  }
  const pixelCount = width * height;
  if (data.length < pixelCount * channels) {
    throw new RangeError('data length is smaller than width * height * channels');
  }
  if (!Number.isFinite(umPerPixel) || umPerPixel <= 0) {
    throw new RangeError('umPerPixel must be a finite number > 0');
  }

  const gray = new Uint8Array(pixelCount);
  if (channels === 1) {
    for (let i = 0; i < pixelCount; i++) {
      const v = Math.max(0, Math.min(255, data[i] | 0));
      gray[i] = invert ? 255 - v : v;
    }
  } else {
    for (let i = 0; i < pixelCount; i++) {
      const base = i * 4;
      const r = data[base];
      const g = data[base + 1];
      const b = data[base + 2];
      let v;
      if (channelMode === 'red') {
        v = r;
      } else if (channelMode === 'green') {
        v = g;
      } else if (channelMode === 'blue') {
        v = b;
      } else {
        v = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      }
      v = Math.max(0, Math.min(255, v | 0));
      gray[i] = invert ? 255 - v : v;
    }
  }

  const usedThreshold = threshold ?? computeOtsuThreshold(gray);
  const mask = new Uint8Array(pixelCount);
  const cutoff = usedThreshold > 0 ? Math.max(1, usedThreshold) : 0;

  for (let i = 0; i < pixelCount; i++) {
    const isFg = usedThreshold > 0 ? gray[i] >= cutoff : gray[i] > usedThreshold;
    mask[i] = isFg ? 1 : 0;
  }

  const visited = new Uint8Array(pixelCount);
  const stack = [];
  const cells = [];
  const dx = [-1, 0, 1, -1, 1, -1, 0, 1];
  const dy = [-1, -1, -1, 0, 0, 1, 1, 1];
  const areaScale = umPerPixel * umPerPixel;

  for (let idx = 0; idx < pixelCount; idx++) {
    if (mask[idx] === 0 || visited[idx] === 1) continue;

    visited[idx] = 1;
    stack.push(idx);

    let areaPx = 0;
    let boundaryPx = 0;
    let sumX = 0;
    let sumY = 0;
    let integratedDensity = 0;

    while (stack.length > 0) {
      const curr = stack.pop();
      const cx = curr % width;
      const cy = (curr - cx) / width;

      areaPx++;
      sumX += cx;
      sumY += cy;
      integratedDensity += gray[curr];

      const upBg = cy === 0 || mask[curr - width] === 0;
      const downBg = cy === height - 1 || mask[curr + width] === 0;
      const leftBg = cx === 0 || mask[curr - 1] === 0;
      const rightBg = cx === width - 1 || mask[curr + 1] === 0;
      if (upBg || downBg || leftBg || rightBg) {
        boundaryPx++;
      }

      for (let k = 0; k < 8; k++) {
        const nx = cx + dx[k];
        const ny = cy + dy[k];
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const nIdx = ny * width + nx;
        if (mask[nIdx] === 1 && visited[nIdx] === 0) {
          visited[nIdx] = 1;
          stack.push(nIdx);
        }
      }
    }

    if (areaPx < minAreaPx || areaPx > maxAreaPx) continue;

    const minCirclePerim = 2 * Math.sqrt(Math.PI * areaPx);
    const perimeterPx = Math.max(boundaryPx * 1.12, minCirclePerim);
    const areaUm2 = areaPx * areaScale;
    const perimeterUm = perimeterPx * umPerPixel;
    const circularity = Math.min(1, (4 * Math.PI * areaPx) / (perimeterPx * perimeterPx));
    const eqDiameterUm = 2 * Math.sqrt(areaUm2 / Math.PI);

    cells.push({
      id: cells.length + 1,
      areaPx,
      areaUm2,
      perimeterPx,
      perimeterUm,
      circularity,
      eqDiameterUm,
      centroidX: sumX / areaPx,
      centroidY: sumY / areaPx,
      meanIntensity: integratedDensity / areaPx,
      integratedDensity,
    });
  }

  let totalAreaUm2 = 0;
  let totalAreaPx = 0;
  let sumDiameterUm = 0;
  let sumCircularity = 0;
  for (const c of cells) {
    totalAreaUm2 += c.areaUm2;
    totalAreaPx += c.areaPx;
    sumDiameterUm += c.eqDiameterUm;
    sumCircularity += c.circularity;
  }

  const count = cells.length;
  return {
    width,
    height,
    threshold: usedThreshold,
    umPerPixel,
    count,
    totalAreaUm2,
    confluencePct: (totalAreaPx / pixelCount) * 100,
    meanAreaUm2: count > 0 ? totalAreaUm2 / count : 0,
    meanDiameterUm: count > 0 ? sumDiameterUm / count : 0,
    meanCircularity: count > 0 ? sumCircularity / count : 0,
    cells,
    mask,
  };
}

/**
 * Computes Pearson correlation, Manders M1/M2, and overlap coefficient
 * between two fluorescence channels.
 *
 * @param {Uint8Array | Uint8ClampedArray | number[]} channelA
 * @param {Uint8Array | Uint8ClampedArray | number[]} channelB
 * @param {number} [thresholdA=20]
 * @param {number} [thresholdB=20]
 * @returns {{
 *   pearsonR: number,
 *   mandersM1: number,
 *   mandersM2: number,
 *   overlapCoeff: number
 * }}
 */
export function computeColocalization(channelA, channelB, thresholdA = 20, thresholdB = 20) {
  if (!channelA || !channelB || channelA.length !== channelB.length) {
    throw new RangeError('channelA and channelB must be arrays of equal length');
  }
  const n = channelA.length;
  if (n === 0) {
    return { pearsonR: 0, mandersM1: 0, mandersM2: 0, overlapCoeff: 0 };
  }

  let sumA = 0;
  let sumB = 0;
  let activeCount = 0;

  let totalA = 0;
  let totalB = 0;
  let colocA = 0;
  let colocB = 0;
  let sumAB = 0;
  let sumA2 = 0;
  let sumB2 = 0;

  for (let i = 0; i < n; i++) {
    const a = channelA[i];
    const b = channelB[i];
    totalA += a;
    totalB += b;
    if (b > thresholdB) colocA += a;
    if (a > thresholdA) colocB += b;
    sumAB += a * b;
    sumA2 += a * a;
    sumB2 += b * b;
    if (a > 0 || b > 0) {
      sumA += a;
      sumB += b;
      activeCount++;
    }
  }

  let pearsonR = 0;
  if (activeCount > 1) {
    const meanA = sumA / activeCount;
    const meanB = sumB / activeCount;
    let num = 0;
    let denA = 0;
    let denB = 0;
    for (let i = 0; i < n; i++) {
      const a = channelA[i];
      const b = channelB[i];
      if (a > 0 || b > 0) {
        const da = a - meanA;
        const db = b - meanB;
        num += da * db;
        denA += da * da;
        denB += db * db;
      }
    }
    const den = Math.sqrt(denA * denB);
    pearsonR = den > 0 ? num / den : 0;
  }

  const mandersM1 = totalA > 0 ? colocA / totalA : 0;
  const mandersM2 = totalB > 0 ? colocB / totalB : 0;
  const overlapDen = Math.sqrt(sumA2 * sumB2);
  const overlapCoeff = overlapDen > 0 ? sumAB / overlapDen : 0;

  return { pearsonR, mandersM1, mandersM2, overlapCoeff };
}

/**
 * Computes Neubauer hemocytometer cell concentration and viability.
 *
 * @param {object} params
 * @param {number} params.liveCount
 * @param {number} [params.deadCount=0]
 * @param {number} [params.squaresCounted=4]
 * @param {number} [params.dilutionFactor=1]
 * @param {number} [params.squareVolumeMl=1e-4]
 * @returns {{
 *   liveCount: number,
 *   deadCount: number,
 *   totalCount: number,
 *   viabilityPct: number,
 *   liveCellsPerMl: number,
 *   totalCellsPerMl: number
 * }}
 */
export function computeHemocytometer({
  liveCount,
  deadCount = 0,
  squaresCounted = 4,
  dilutionFactor = 1,
  squareVolumeMl = 1e-4,
}) {
  if (!Number.isFinite(liveCount) || liveCount < 0) {
    throw new RangeError('liveCount must be a finite number >= 0');
  }
  if (!Number.isFinite(deadCount) || deadCount < 0) {
    throw new RangeError('deadCount must be a finite number >= 0');
  }
  if (!Number.isFinite(squaresCounted) || squaresCounted <= 0) {
    throw new RangeError('squaresCounted must be a finite number > 0');
  }
  if (!Number.isFinite(dilutionFactor) || dilutionFactor <= 0) {
    throw new RangeError('dilutionFactor must be a finite number > 0');
  }
  if (!Number.isFinite(squareVolumeMl) || squareVolumeMl <= 0) {
    throw new RangeError('squareVolumeMl must be a finite number > 0');
  }

  const totalCount = liveCount + deadCount;
  const viabilityPct = totalCount > 0 ? (liveCount / totalCount) * 100 : 0;
  const factor = dilutionFactor / (squaresCounted * squareVolumeMl);
  const liveCellsPerMl = liveCount * factor;
  const totalCellsPerMl = totalCount * factor;

  return {
    liveCount,
    deadCount,
    totalCount,
    viabilityPct,
    liveCellsPerMl,
    totalCellsPerMl,
  };
}

/**
 * Deterministic mulberry32 PRNG.
 * @param {number} seed
 * @returns {() => number}
 */
function createMulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic synthetic grayscale microscopy slide with
 * non-overlapping Gaussian/disk cells.
 *
 * @param {object} [params]
 * @param {number} [params.width=128]
 * @param {number} [params.height=128]
 * @param {number} [params.cellCount=16]
 * @param {number} [params.radiusPx=5]
 * @param {number} [params.seed=42]
 * @param {number} [params.background=18]
 * @param {number} [params.peakIntensity=230]
 * @returns {{
 *   width: number,
 *   height: number,
 *   gray: Uint8Array,
 *   placedCells: Array<{ x: number, y: number, radiusPx: number }>,
 *   expectedCount: number
 * }}
 */
export function generateSyntheticSlide({
  width = 128,
  height = 128,
  cellCount = 16,
  radiusPx = 5,
  seed = 42,
  background = 18,
  peakIntensity = 230,
} = {}) {
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new RangeError('width and height must be positive integers');
  }
  if (!Number.isInteger(cellCount) || cellCount < 0) {
    throw new RangeError('cellCount must be an integer >= 0');
  }
  if (!Number.isFinite(radiusPx) || radiusPx <= 0) {
    throw new RangeError('radiusPx must be a finite number > 0');
  }

  const rng = createMulberry32(seed);
  const gray = new Uint8Array(width * height);
  gray.fill(Math.max(0, Math.min(255, Math.round(background))));

  const placedCells = [];
  const margin = Math.ceil(radiusPx) + 2;
  const minDistSq = (radiusPx * 2.4) ** 2;
  const maxAttempts = cellCount * 40;

  for (let attempt = 0; attempt < maxAttempts && placedCells.length < cellCount; attempt++) {
    if (width <= margin * 2 || height <= margin * 2) break;
    const cx = margin + rng() * (width - 2 * margin);
    const cy = margin + rng() * (height - 2 * margin);

    let overlaps = false;
    for (const c of placedCells) {
      const dx = cx - c.x;
      const dy = cy - c.y;
      if (dx * dx + dy * dy < minDistSq) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    placedCells.push({ x: cx, y: cy, radiusPx });

    const rCeil = Math.ceil(radiusPx * 1.6);
    const x0 = Math.max(0, Math.floor(cx - rCeil));
    const x1 = Math.min(width - 1, Math.ceil(cx + rCeil));
    const y0 = Math.max(0, Math.floor(cy - rCeil));
    const y1 = Math.min(height - 1, Math.ceil(cy + rCeil));
    const sigmaSq = (radiusPx * 0.65) ** 2;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const distSq = (x - cx) ** 2 + (y - cy) ** 2;
        if (distSq <= (radiusPx * 1.4) ** 2) {
          const val = background + (peakIntensity - background) * Math.exp(-distSq / (2 * sigmaSq));
          const idx = y * width + x;
          gray[idx] = Math.max(gray[idx], Math.min(255, Math.round(val)));
        }
      }
    }
  }

  return {
    width,
    height,
    gray,
    placedCells,
    expectedCount: placedCells.length,
  };
}
