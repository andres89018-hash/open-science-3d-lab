/**
 * @fileoverview Pure deterministic Geometric Optics, Snell's Law Refraction,
 * Fresnel unpolarized reflectance, and Optical Fiber (Total Internal Reflection)
 * models for high-school physics (Fisica de Bachillerato).
 * Zero external dependencies.
 */

/**
 * Speed of light in vacuum in km/s (exact SI definition).
 * @type {number}
 */
export const SPEED_OF_LIGHT_KM_S = 299792.458;

/**
 * Frozen catalog of optical media with standard refractive indices (589 nm D-line)
 * and visual properties for 3D rendering.
 */
export const OPTICAL_MEDIA = Object.freeze({
  AIRE: Object.freeze({
    id: 'AIRE',
    nameEs: 'Aire (n = 1.00)',
    n: 1.0003,
    colorHex: '#0f172a',
    opacity: 0.10,
  }),
  AGUA: Object.freeze({
    id: 'AGUA',
    nameEs: 'Agua (n = 1.33)',
    n: 1.333,
    colorHex: '#0284c7',
    opacity: 0.34,
  }),
  VIDRIO: Object.freeze({
    id: 'VIDRIO',
    nameEs: 'Vidrio Óptico (n = 1.52)',
    n: 1.520,
    colorHex: '#38bdf8',
    opacity: 0.42,
  }),
  DIAMANTE: Object.freeze({
    id: 'DIAMANTE',
    nameEs: 'Diamante (n = 2.42)',
    n: 2.417,
    colorHex: '#a5f3fc',
    opacity: 0.52,
  }),
});

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Approximates an sRGB hex color for a laser wavelength in nanometers.
 * @param {number} [wavelengthNm=532]
 * @returns {string}
 */
export function wavelengthToHex(wavelengthNm = 532) {
  const wl = Number(wavelengthNm);
  if (!Number.isFinite(wl) || wl <= 0) {
    throw new RangeError('laserNm debe ser un numero finito > 0.');
  }

  let r = 0;
  let g = 0;
  let b = 0;

  if (wl >= 380 && wl < 440) {
    r = -(wl - 440) / (440 - 380);
    b = 1;
  } else if (wl >= 440 && wl < 490) {
    g = (wl - 440) / (490 - 440);
    b = 1;
  } else if (wl >= 490 && wl < 510) {
    g = 1;
    b = -(wl - 510) / (510 - 490);
  } else if (wl >= 510 && wl < 580) {
    r = (wl - 510) / (580 - 510);
    g = 1;
  } else if (wl >= 580 && wl < 645) {
    r = 1;
    g = -(wl - 645) / (645 - 580);
  } else if (wl >= 645 && wl <= 780) {
    r = 1;
  } else if (wl < 380) {
    r = 0.45;
    b = 0.95;
  } else {
    r = 0.85;
  }

  let factor = 1;
  if (wl >= 380 && wl < 420) {
    factor = 0.3 + (0.7 * (wl - 380)) / (420 - 380);
  } else if (wl > 700 && wl <= 780) {
    factor = 0.3 + (0.7 * (780 - wl)) / (780 - 700);
  } else if (wl < 380 || wl > 780) {
    factor = 0.55;
  }

  const toByte = (v) => Math.max(0, Math.min(255, Math.round(Math.pow(v * factor, 0.8) * 255)));
  const hex = (n) => n.toString(16).padStart(2, '0');
  return `#${hex(toByte(r))}${hex(toByte(g))}${hex(toByte(b))}`;
}

/**
 * Computes Snell's Law refraction, reflection, critical angle, total internal
 * reflection (TIR), exact unpolarized Fresnel reflectance/transmittance, phase
 * speeds in both media, and unit 2D/3D direction vectors on the XY plane
 * (interface at y = 0, Medium 1 in y > 0, Medium 2 in y < 0).
 *
 * @param {object} [params]
 * @param {number} [params.n1=1.0003] Refractive index of incident medium (> 0)
 * @param {number} [params.n2=1.52] Refractive index of transmission medium (> 0)
 * @param {number} [params.incidentDeg=35] Angle of incidence relative to normal in [0, 89.9]
 * @param {number} [params.laserNm=532] Vacuum laser wavelength in nm (> 0)
 * @returns {{
 *   n1: number,
 *   n2: number,
 *   incidentDeg: number,
 *   laserNm: number,
 *   laserColorHex: string,
 *   reflectionDeg: number,
 *   sinTheta2: number,
 *   criticalAngleDeg: number | null,
 *   totalInternalReflection: boolean,
 *   refractedDeg: number | null,
 *   reflectancePct: number,
 *   transmittancePct: number,
 *   speed1KmS: number,
 *   speed2KmS: number,
 *   wavelength1Nm: number,
 *   wavelength2Nm: number,
 *   rays: {
 *     incidentDir: { x: number, y: number, z: number },
 *     reflectedDir: { x: number, y: number, z: number },
 *     refractedDir: { x: number, y: number, z: number } | null
 *   }
 * }}
 */
export function computeSnellRefraction({
  n1 = 1.0003,
  n2 = 1.52,
  incidentDeg = 35,
  laserNm = 532,
} = {}) {
  if (!Number.isFinite(n1) || n1 <= 0) {
    throw new RangeError('n1 debe ser un numero finito > 0.');
  }
  if (!Number.isFinite(n2) || n2 <= 0) {
    throw new RangeError('n2 debe ser un numero finito > 0.');
  }
  if (!Number.isFinite(incidentDeg) || incidentDeg < 0 || incidentDeg > 89.9) {
    throw new RangeError('incidentDeg debe ser un numero finito en el rango [0, 89.9].');
  }
  if (!Number.isFinite(laserNm) || laserNm <= 0) {
    throw new RangeError('laserNm debe ser un numero finito > 0.');
  }

  const rad = incidentDeg * DEG_TO_RAD;
  const sinTheta1 = Math.sin(rad);
  const cosTheta1 = Math.cos(rad);

  const reflectionDeg = incidentDeg;
  const sinTheta2 = (n1 / n2) * sinTheta1;
  const criticalAngleDeg = n1 > n2 ? Math.asin(n2 / n1) * RAD_TO_DEG : null;
  const totalInternalReflection = sinTheta2 > 1.0;
  const refractedDeg = totalInternalReflection
    ? null
    : Math.asin(Math.min(1, sinTheta2)) * RAD_TO_DEG;

  let reflectancePct;
  let cosTheta2 = 0;

  if (totalInternalReflection) {
    reflectancePct = 100;
  } else if (incidentDeg === 0) {
    const r0 = ((n1 - n2) / (n1 + n2)) ** 2;
    reflectancePct = r0 * 100;
    cosTheta2 = 1;
  } else {
    cosTheta2 = Math.sqrt(Math.max(0, 1 - sinTheta2 * sinTheta2));
    const rs = ((n1 * cosTheta1 - n2 * cosTheta2) / (n1 * cosTheta1 + n2 * cosTheta2)) ** 2;
    const rp = ((n1 * cosTheta2 - n2 * cosTheta1) / (n1 * cosTheta2 + n2 * cosTheta1)) ** 2;
    reflectancePct = 50 * (rs + rp);
  }

  const transmittancePct = 100 - reflectancePct;
  const speed1KmS = SPEED_OF_LIGHT_KM_S / n1;
  const speed2KmS = SPEED_OF_LIGHT_KM_S / n2;

  const incidentDir = { x: sinTheta1, y: -cosTheta1, z: 0 };
  const reflectedDir = { x: sinTheta1, y: cosTheta1, z: 0 };
  const refractedDir = totalInternalReflection
    ? null
    : { x: sinTheta2, y: -cosTheta2, z: 0 };

  return {
    n1,
    n2,
    incidentDeg,
    laserNm,
    laserColorHex: wavelengthToHex(laserNm),
    reflectionDeg,
    sinTheta2,
    criticalAngleDeg,
    totalInternalReflection,
    refractedDeg,
    reflectancePct,
    transmittancePct,
    speed1KmS,
    speed2KmS,
    wavelength1Nm: laserNm / n1,
    wavelength2Nm: laserNm / n2,
    rays: {
      incidentDir,
      reflectedDir,
      refractedDir,
    },
  };
}

/**
 * Computes step-index optical fiber coupling, numerical aperture (NA),
 * acceptance cone, core-cladding TIR condition, and internal bounce count.
 *
 * @param {object} [params]
 * @param {number} [params.nCore=1.52] Core refractive index
 * @param {number} [params.nCladding=1.46] Cladding refractive index (< nCore)
 * @param {number} [params.nExternal=1.0003] External medium refractive index
 * @param {number} [params.launchDeg=12] External launch angle relative to fiber axis in [0, 89.9]
 * @param {number} [params.coreDiameterUm=50] Core diameter in micrometers (> 0)
 * @param {number} [params.lengthMm=20] Fiber segment length in millimeters (> 0)
 * @returns {{
 *   nCore: number,
 *   nCladding: number,
 *   nExternal: number,
 *   launchDeg: number,
 *   numericalAperture: number,
 *   acceptanceAngleDeg: number,
 *   coreCladdingCriticalDeg: number,
 *   coreRefractedDeg: number,
 *   claddingIncidentDeg: number,
 *   guidedByTir: boolean,
 *   bounceCount: number
 * }}
 */
export function computeOpticalFiber({
  nCore = 1.52,
  nCladding = 1.46,
  nExternal = 1.0003,
  launchDeg = 12,
  coreDiameterUm = 50,
  lengthMm = 20,
} = {}) {
  if (!Number.isFinite(nCore) || nCore <= 0) {
    throw new RangeError('nCore debe ser un numero finito > 0.');
  }
  if (!Number.isFinite(nCladding) || nCladding <= 0 || nCladding >= nCore) {
    throw new RangeError('nCladding debe ser finito, > 0 y menor que nCore.');
  }
  if (!Number.isFinite(nExternal) || nExternal <= 0) {
    throw new RangeError('nExternal debe ser un numero finito > 0.');
  }
  if (!Number.isFinite(launchDeg) || launchDeg < 0 || launchDeg > 89.9) {
    throw new RangeError('launchDeg debe estar en el rango [0, 89.9].');
  }
  if (!Number.isFinite(coreDiameterUm) || coreDiameterUm <= 0) {
    throw new RangeError('coreDiameterUm debe ser > 0.');
  }
  if (!Number.isFinite(lengthMm) || lengthMm <= 0) {
    throw new RangeError('lengthMm debe ser > 0.');
  }

  const numericalAperture = Math.sqrt(nCore * nCore - nCladding * nCladding);
  const sinAcceptance = numericalAperture / nExternal;
  const acceptanceAngleDeg = sinAcceptance >= 1
    ? 90
    : Math.asin(sinAcceptance) * RAD_TO_DEG;

  const coreCladdingCriticalDeg = Math.asin(nCladding / nCore) * RAD_TO_DEG;
  const sinCore = Math.min(1, (nExternal / nCore) * Math.sin(launchDeg * DEG_TO_RAD));
  const coreRefractedDeg = Math.asin(sinCore) * RAD_TO_DEG;
  const claddingIncidentDeg = 90 - coreRefractedDeg;
  const guidedByTir = claddingIncidentDeg > coreCladdingCriticalDeg;

  const coreDiameterMm = coreDiameterUm / 1000;
  const tanCore = Math.tan(coreRefractedDeg * DEG_TO_RAD);
  const bounceCount = tanCore > 1e-9
    ? Math.floor(lengthMm / (coreDiameterMm / tanCore))
    : 0;

  return {
    nCore,
    nCladding,
    nExternal,
    launchDeg,
    numericalAperture,
    acceptanceAngleDeg,
    coreCladdingCriticalDeg,
    coreRefractedDeg,
    claddingIncidentDeg,
    guidedByTir,
    bounceCount,
  };
}
