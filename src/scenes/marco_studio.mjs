/**
 * @fileoverview Motor de Direccion de Arte 3D y Realismo PBR de MARCO
 * para open-science-3d-lab v6.1.0.
 *
 * Implementa:
 *  - Iluminacion basada en imagen (RoomEnvironment + PMREMGenerator) para reflejos reales en vidrio y metal
 *  - Sombras suaves PCFSoftShadowMap (2048x2048) + pedestal de laboratorio con receptor radial sin bordes duros
 *  - Post-procesado selectivo UnrealBloomPass sobre fondo obsidiana radial (solo haces laser, filamentos, llamas y fluorescencia)
 *  - Materiales PBR fisicos (vidrio borosilicato IOR 1.52, liquidos IOR 1.333, metal cepillado con micro-relieve, tejido biologico con sheen)
 *  - Geometrias cientificas torneadas (eritrocito biconcavo biofisico de Evans-Fung, vaso de precipitados, matraz Erlenmeyer, resorte helicoidal)
 *
 * ES Module puro, 0 dependencias externas fuera de 'three' y 'three/addons/'.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const textureCache = new Map();

function hasDomCanvas() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

function seededRand(seed) {
  let a = (seed >>> 0) || 1337;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fondo radial estudio obsidiana (necesario para refraccion real de MeshPhysicalMaterial.transmission
 * y exportacion limpia de PNG/WebM).
 */
export function getStudioBackdropTexture() {
  if (textureCache.has('backdrop')) return textureCache.get('backdrop');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(246, 215, 24, 256, 256, 360);
  grad.addColorStop(0, '#111c30');
  grad.addColorStop(0.46, '#090e18');
  grad.addColorStop(0.82, '#05080e');
  grad.addColorStop(1, '#030509');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set('backdrop', tex);
  return tex;
}

/**
 * Micro-textura procedural de metal cepillado para bumpMap / roughnessMap.
 */
export function getBrushedMetalTexture() {
  if (textureCache.has('brushed')) return textureCache.get('brushed');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = seededRand(901);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 1) {
    const shade = Math.round(110 + rng() * 38);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 240; i += 1) {
    const y = Math.floor(rng() * 256);
    const x = Math.floor(rng() * 200);
    const w = Math.floor(20 + rng() * 56);
    const v = Math.round(92 + rng() * 72);
    ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.fillRect(x, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  textureCache.set('brushed', tex);
  return tex;
}

/**
 * Micro-textura celular organica suave para membranas, soma neuronal, semillas y petalos.
 */
export function getOrganicMicroTexture() {
  if (textureCache.has('organic')) return textureCache.get('organic');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = seededRand(404);

  ctx.fillStyle = '#848484';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 190; i += 1) {
    const cx = rng() * 256;
    const cy = rng() * 256;
    const r = 6 + rng() * 18;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    const peak = rng() > 0.5 ? 156 : 104;
    g.addColorStop(0, `rgba(${peak},${peak},${peak},0.28)`);
    g.addColorStop(1, 'rgba(132,132,132,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  textureCache.set('organic', tex);
  return tex;
}

/**
 * Textura procedural planetaria o estelar ('TIERRA', 'LUNA', 'MARTE', 'JUPITER', 'SOL').
 */
export function getPlanetTexture(worldId = 'TIERRA') {
  const key = `planet_${String(worldId).toUpperCase()}`;
  if (textureCache.has(key)) return textureCache.get(key);
  if (!hasDomCanvas()) return null;

  const id = String(worldId).toUpperCase();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = seededRand(id.charCodeAt(0) * 131 + id.length * 17);

  if (id === 'LUNA') {
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 120; i += 1) {
      const x = rng() * 512;
      const y = rng() * 256;
      const r = 3 + rng() * 20;
      ctx.fillStyle = `rgba(55,62,74,${(0.22 + rng() * 0.35).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(156,163,175,0.32)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  } else if (id === 'MARTE') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#7c2d12');
    g.addColorStop(0.5, '#b45309');
    g.addColorStop(1, '#6c2410');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 95; i += 1) {
      const x = rng() * 512;
      const y = rng() * 256;
      const r = 6 + rng() * 28;
      ctx.fillStyle = rng() > 0.4 ? 'rgba(120,40,15,0.26)' : 'rgba(217,119,6,0.2)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.4, r * 0.7, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'JUPITER') {
    const bands = ['#78350f', '#d97706', '#f59e0b', '#92400e', '#fde68a', '#b45309', '#78350f'];
    const bh = 256 / bands.length;
    bands.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, idx * bh, 512, bh + 2);
    });
    ctx.fillStyle = 'rgba(185, 28, 28, 0.72)';
    ctx.beginPath();
    ctx.ellipse(310, 148, 34, 18, 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'SOL') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(0.5, '#fbbf24');
    g.addColorStop(1, '#ea580c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 220; i += 1) {
      const x = rng() * 512;
      const y = rng() * 256;
      const r = 3 + rng() * 14;
      ctx.fillStyle = rng() > 0.35 ? 'rgba(254,240,138,0.34)' : 'rgba(194,65,12,0.32)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // TIERRA
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0f2942');
    g.addColorStop(0.5, '#0c4a6e');
    g.addColorStop(1, '#082f49');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 45; i += 1) {
      const x = rng() * 512;
      const y = 30 + rng() * 196;
      const r = 12 + rng() * 34;
      ctx.fillStyle = 'rgba(22, 101, 52, 0.58)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.3, r * 0.75, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Textura radial para disco de piso de laboratorio con retícula métrica sutil y borde difuminado a alfa 0.
 */
export function getStudioPedestalTexture() {
  if (textureCache.has('pedestal')) return textureCache.get('pedestal');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const cx = 256;
  const cy = 256;
  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 252);
  bg.addColorStop(0, 'rgba(15, 23, 42, 0.66)');
  bg.addColorStop(0.55, 'rgba(10, 16, 28, 0.42)');
  bg.addColorStop(0.84, 'rgba(7, 11, 19, 0.14)');
  bg.addColorStop(1, 'rgba(7, 10, 15, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Anillos de calibracion milimetrica sutiles estilo Marco
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
  ctx.lineWidth = 1;
  for (const r of [56, 112, 168, 220]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.beginPath();
  ctx.moveTo(36, cy);
  ctx.lineTo(476, cy);
  ctx.moveTo(cx, 36);
  ctx.lineTo(cx, 476);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set('pedestal', tex);
  return tex;
}

// --- Factorias de Materiales PBR de Estudio ----------------------------------

export function makeBorosilicateGlassMat(hex = 0xdbeafe, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness: opts.roughness ?? 0.06,
    metalness: opts.metalness ?? 0.02,
    transmission: opts.transmission ?? 0.86,
    ior: opts.ior ?? 1.52,
    thickness: opts.thickness ?? 0.35,
    reflectivity: 0.92,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: opts.envMapIntensity ?? 1.45,
    transparent: true,
    opacity: opts.opacity ?? 0.94,
    depthWrite: opts.depthWrite ?? false,
    side: opts.side ?? THREE.DoubleSide,
  });
}

export function makeLiquidMat(hex = 0x38bdf8, opts = {}) {
  const col = new THREE.Color(hex);
  return new THREE.MeshPhysicalMaterial({
    color: col,
    roughness: opts.roughness ?? 0.08,
    metalness: 0.0,
    transmission: opts.transmission ?? 0.64,
    ior: opts.ior ?? 1.333,
    thickness: opts.thickness ?? 0.75,
    attenuationColor: col,
    attenuationDistance: opts.attenuationDistance ?? 1.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: opts.opacity ?? 0.88,
    depthWrite: opts.depthWrite ?? false,
    side: opts.side ?? THREE.FrontSide,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : col,
    emissiveIntensity: opts.emissiveIntensity ?? 0.08,
  });
}

export function makeBrushedMetalMat(hex = 0x94a3b8, opts = {}) {
  const brushed = getBrushedMetalTexture();
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    metalness: opts.metalness ?? 0.86,
    roughness: opts.roughness ?? 0.24,
    clearcoat: opts.clearcoat ?? 0.32,
    clearcoatRoughness: 0.2,
    bumpMap: brushed,
    bumpScale: opts.bumpScale ?? 0.008,
    envMapIntensity: opts.envMapIntensity ?? 1.3,
    side: opts.side ?? THREE.FrontSide,
  });
}

export function makeOrganicCellMat(hex = 0xef4444, opts = {}) {
  const col = new THREE.Color(hex);
  const micro = getOrganicMicroTexture();
  return new THREE.MeshPhysicalMaterial({
    color: col,
    roughness: opts.roughness ?? 0.32,
    metalness: opts.metalness ?? 0.04,
    clearcoat: opts.clearcoat ?? 0.58,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.24,
    sheen: opts.sheen ?? 0.72,
    sheenRoughness: 0.38,
    sheenColor: col.clone().lerp(new THREE.Color(0xffffff), 0.38),
    bumpMap: micro,
    bumpScale: opts.bumpScale ?? 0.014,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : col,
    emissiveIntensity: opts.emissiveIntensity ?? 0.1,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    depthWrite: opts.depthWrite ?? !(opts.transparent ?? false),
    side: opts.side ?? THREE.FrontSide,
  });
}

export function makeEmissiveGlowMat(hex = 0x38bdf8, intensity = 1.45, opts = {}) {
  const col = new THREE.Color(hex);
  return new THREE.MeshPhysicalMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: intensity,
    roughness: 0.18,
    metalness: 0.05,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    depthWrite: opts.depthWrite ?? !(opts.transparent ?? false),
    side: opts.side ?? THREE.FrontSide,
  });
}

// --- Geometrias Cientificas Esculpidas ---------------------------------------

/**
 * Perfil biofisico exacto de Evans-Fung para un eritrocito humano biconcavo.
 */
export function createBiconcaveRbcGeometry(radius = 1.0, radialSegs = 42) {
  const c0 = 0.207;
  const c2 = 2.003;
  const c4 = -1.123;
  const samples = 26;
  const pts = [];

  // Perfil superior desde eje central (r=0) hasta borde ecuatorial (r=1)
  for (let i = 0; i <= samples; i += 1) {
    const u = i / samples;
    const rNorm = Math.sin((u * Math.PI) / 2);
    const r2 = rNorm * rNorm;
    const halfThick = 0.5 * Math.sqrt(Math.max(0, 1 - r2)) * (c0 + c2 * r2 + c4 * r2 * r2);
    pts.push(new THREE.Vector2(rNorm * radius, halfThick * radius));
  }
  // Perfil inferior de regreso al eje central (r=0)
  for (let i = samples - 1; i >= 0; i -= 1) {
    const u = i / samples;
    const rNorm = Math.sin((u * Math.PI) / 2);
    const r2 = rNorm * rNorm;
    const halfThick = 0.5 * Math.sqrt(Math.max(0, 1 - r2)) * (c0 + c2 * r2 + c4 * r2 * r2);
    pts.push(new THREE.Vector2(rNorm * radius, -halfThick * radius));
  }

  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vaso de precipitados (Beaker) de vidrio torneado con labio superior redondeado.
 */
export function createLabBeakerGeometry(radius = 1.85, height = 3.2, radialSegs = 48) {
  const wall = 0.055;
  const lip = 0.085;
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius, height - lip),
    new THREE.Vector2(radius + lip, height - lip * 0.35),
    new THREE.Vector2(radius + lip * 0.7, height),
    new THREE.Vector2(radius - wall, height - lip * 0.4),
    new THREE.Vector2(radius - wall, wall * 1.4),
    new THREE.Vector2(0, wall * 1.4),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Matraz conico Erlenmeyer de vidrio torneado con cuello estrecho y collar redondeado.
 */
export function createErlenmeyerGeometry(baseR = 1.18, neckR = 0.36, height = 2.35, radialSegs = 48) {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(baseR * 0.92, 0),
    new THREE.Vector2(baseR, 0.14),
    new THREE.Vector2(baseR * 0.96, 0.34),
    new THREE.Vector2(neckR * 1.08, height * 0.66),
    new THREE.Vector2(neckR, height * 0.74),
    new THREE.Vector2(neckR, height * 0.95),
    new THREE.Vector2(neckR + 0.075, height * 0.985),
    new THREE.Vector2(neckR + 0.04, height),
    new THREE.Vector2(neckR - 0.04, height * 0.96),
    new THREE.Vector2(neckR - 0.04, height * 0.73),
    new THREE.Vector2(baseR - 0.07, 0.24),
    new THREE.Vector2(0, 0.08),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Resorte helicoidal suave 3D con ganchos de anclaje en los extremos.
 */
export function createHelicalSpringGeometry({
  startX = -2.8,
  endX = 0,
  radius = 0.34,
  turns = 9.5,
  wireRadius = 0.052,
  radialSegments = 10,
} = {}) {
  const span = endX - startX;
  const lead = 0.18;
  const coilStart = startX + lead;
  const coilEnd = endX - lead;
  const coilSpan = coilEnd - coilStart;
  const steps = Math.max(80, Math.round(turns * 18));

  const pts = [
    new THREE.Vector3(startX, 0, 0),
    new THREE.Vector3(startX + lead * 0.6, 0, 0),
  ];
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const taper = Math.sin(Math.min(1, u * 12) * (Math.PI / 2)) * Math.sin(Math.min(1, (1 - u) * 12) * (Math.PI / 2));
    const r = radius * (0.25 + 0.75 * taper);
    const theta = u * turns * Math.PI * 2;
    const x = coilStart + coilSpan * u;
    pts.push(new THREE.Vector3(x, Math.cos(theta) * r, Math.sin(theta) * r));
  }
  pts.push(
    new THREE.Vector3(endX - lead * 0.5, 0, 0),
    new THREE.Vector3(startX + span, 0, 0),
  );

  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, steps + 12, wireRadius, radialSegments, false);
}

// --- Activacion Automatica de Sombras Limpias --------------------------------

/**
 * Activa castShadow y receiveShadow en mallas opacas de un grupo,
 * excluyendo sprites, lineas, haces luminosos y cristales translucidos para evitar sombras negras irreales.
 */
export function enableGroupShadows(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((obj) => {
    if (!obj.isMesh || obj.isSprite) return;
    if (obj.userData?.noShadow) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const isTranslucentOrUnlit = mats.some(
      (m) =>
        !m ||
        m.isMeshBasicMaterial ||
        (m.transparent && (m.opacity ?? 1) < 0.72) ||
        (m.transmission ?? 0) > 0.25 ||
        m.depthWrite === false,
    );
    if (isTranslucentOrUnlit) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    } else {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

// --- Inicializador Principal del Estudio 3D de Marco -------------------------

const PEDESTAL_CONFIG_BY_MODULE = Object.freeze({
  'bio-dna': { visible: true, y: -6.2, scale: 1.05 },
  'bio-neuron': { visible: true, y: -3.2, scale: 1.45 },
  'bio-microscopy': { visible: true, y: -2.35, scale: 1.0 },
  'bio-cell': { visible: true, y: -2.75, scale: 0.95 },
  'bio-osmosis': { visible: true, y: -2.55, scale: 0.95 },
  'bio-mendel': { visible: true, y: -1.15, scale: 1.05 },
  'chem-vsepr': { visible: true, y: -2.65, scale: 0.85 },
  'chem-kinetics': { visible: true, y: -3.45, scale: 1.15 },
  'chem-ph': { visible: true, y: -1.65, scale: 1.0 },
  'chem-gas': { visible: true, y: -1.85, scale: 1.05 },
  'chem-stoich': { visible: true, y: -1.35, scale: 1.1 },
  'chem-atomic': { visible: true, y: -5.1, scale: 1.2 },
  'phys-waves': { visible: false, y: -2.4, scale: 1.3 },
  'phys-kepler': { visible: false, y: -3.0, scale: 1.4 },
  'phys-projectile': { visible: false, y: -1.6, scale: 1.3 },
  'phys-optics': { visible: true, y: -2.45, scale: 1.1 },
  'phys-circuits': { visible: true, y: -1.1, scale: 1.1 },
  'phys-energy': { visible: true, y: -2.15, scale: 1.1 },
});

export function setupMarcoStudio(renderer, scene, camera, { reducedMotion = false } = {}) {
  // 1. Fondo radial estudio obsidiana + niebla suave
  const backdrop = getStudioBackdropTexture();
  if (backdrop) {
    scene.background = backdrop;
  }

  // 2. Environment Map PBR real (RoomEnvironment) para reflejos de vidrio y metal
  let envRT = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.78;
    }
    roomEnv.dispose?.();
    pmrem.dispose();
  } catch {
    // Fallback silencioso si el contexto WebGL no soporta PMREM
  }

  // 3. Sombras suaves PCFSoftShadowMap
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  // 4. Pedestal de calibracion y receptor de sombras suaves (sin bordes cuadrados)
  const pedestalGroup = new THREE.Group();
  pedestalGroup.name = 'marco-studio-pedestal';

  const pedTex = getStudioPedestalTexture();
  const baseDisc = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 64),
    new THREE.MeshStandardMaterial({
      map: pedTex,
      transparent: true,
      roughness: 0.72,
      metalness: 0.22,
      depthWrite: false,
    }),
  );
  baseDisc.rotation.x = -Math.PI / 2;
  baseDisc.receiveShadow = true;
  pedestalGroup.add(baseDisc);

  const shadowCatcher = new THREE.Mesh(
    new THREE.CircleGeometry(8.5, 48),
    new THREE.ShadowMaterial({ opacity: 0.36 }),
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = 0.004;
  shadowCatcher.receiveShadow = true;
  pedestalGroup.add(shadowCatcher);

  pedestalGroup.position.y = -3.0;
  scene.add(pedestalGroup);

  // 5. Post-procesado selectivo UnrealBloom (solo emisiones > 0.84 brillan)
  let composer = null;
  let bloomPass = null;
  if (!reducedMotion) {
    try {
      const size = renderer.getSize(new THREE.Vector2());
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, size.x), Math.max(1, size.y)),
        0.26, // strength sutil editorial (sin quemar etiquetas)
        0.42, // radius suave
        0.84, // threshold alto: solo laser, llama, filamentos, GFP y chispas
      );
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    } catch {
      composer = null;
    }
  }

  function syncPedestalForModule(moduleId) {
    const cfg = PEDESTAL_CONFIG_BY_MODULE[moduleId] || { visible: true, y: -2.6, scale: 1.0 };
    pedestalGroup.visible = cfg.visible;
    pedestalGroup.position.y = cfg.y;
    pedestalGroup.scale.setScalar(cfg.scale);
  }

  function resize(width, height) {
    if (composer) {
      composer.setSize(Math.max(1, width), Math.max(1, height));
    }
    if (bloomPass) {
      bloomPass.resolution.set(Math.max(1, width), Math.max(1, height));
    }
  }

  function renderFrame() {
    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  return {
    composer,
    pedestalGroup,
    syncPedestalForModule,
    resize,
    renderFrame,
  };
}
