/**
 * @fileoverview Constructores 3D (estilo Bartosz Ciechanowski + PhET) y mini-graficos 2D
 * para los 5 modulos de Bachillerato de open-science-3d-lab:
 *   1. Biologia celular y mitosis (animal vs vegetal)
 *   2. Quimica acido-base y titulacion con bureta
 *   3. Ley de los gases ideales y teoria cinetica molecular
 *   4. Movimiento parabolico y conservacion de energia mecanica
 *   5. Optica geometrica, Ley de Snell y Reflexion Interna Total (fibra optica)
 *
 * ES module puro. Dependencias: 'three' y los 5 modulos de src/science/.
 */

import * as THREE from 'three';
import {
  createErlenmeyerGeometry,
  enableGroupShadows,
  getPlanetTexture,
  makeBorosilicateGlassMat,
  makeBrushedMetalMat,
  makeEmissiveGlowMat,
  makeLiquidMat,
  makeOrganicCellMat,
} from './marco_studio.mjs';
import {
  CELL_TYPES,
  MITOSIS_STAGES,
  computeMitosisState,
  getOrganellesForCell,
} from '../science/cell_mitosis.mjs';
import {
  ACID_PRESETS,
  INDICATORS,
  buildTitrationCurve,
  computeTitrationPoint,
  indicatorColorHex,
} from '../science/acid_base.mjs';
import {
  GAS_SPECIES,
  buildIsothermCurve,
  computeIdealGasState,
} from '../science/ideal_gas.mjs';
import {
  GRAVITY_WORLDS,
  buildProjectileTrajectory,
  computeProjectileMetrics,
  sampleProjectileAt,
} from '../science/projectiles.mjs';
import {
  OPTICAL_MEDIA,
  computeOpticalFiber,
  computeSnellRefraction,
  wavelengthToHex,
} from '../science/optics_snell.mjs';

const UP_VEC = new THREE.Vector3(0, 1, 0);
const PLOT_FONT = '600 9px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
const PLOT_FONT_SM = '500 8px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

// ─── Utilidades compartidas ──────────────────────────────────────────────────

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

function numOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function seededRandom(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clearGroup(group) {
  if (!group) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  group.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      geometries.add(obj.geometry);
    }
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of list) {
        if (!mat) continue;
        materials.add(mat);
        if (mat.map && mat.map.userData?.disposable && typeof mat.map.dispose === 'function') {
          textures.add(mat.map);
        }
      }
    }
  });

  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
  group.userData = {};
}

function makeGlossMat(hex, opts = {}) {
  const color = new THREE.Color(hex);
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.24,
    metalness: opts.metalness ?? 0.08,
    clearcoat: opts.clearcoat ?? 0.8,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.16,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : color,
    emissiveIntensity: opts.emissiveIntensity ?? 0.12,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? !(opts.transparent ?? false),
    side: opts.side ?? THREE.FrontSide,
  });
}

function makeGlassMat(hex, opacity = 0.22, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness: opts.roughness ?? 0.08,
    metalness: opts.metalness ?? 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.9,
    transparent: true,
    opacity,
    depthWrite: opts.depthWrite ?? false,
    side: opts.side ?? THREE.DoubleSide,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function makeMetalMat(hex, roughness = 0.3, metalness = 0.78) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness,
  });
}

function makeCylinderBetween(p1, p2, radiusTop, radiusBottom, mat, radialSegments = 12) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  if (len < 1e-5) return null;
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, len, radialSegments);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP_VEC, dir.normalize());
  return mesh;
}

function makeLabelSprite(text, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const fontSize = opts.fontSize ?? 28;
  const padX = opts.padX ?? 14;
  const padY = opts.padY ?? 8;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const font = `${opts.weight ?? 600} ${fontSize}px "JetBrains Mono", "Space Grotesk", monospace`;
  ctx.font = font;
  const metrics = ctx.measureText(text);
  canvas.width = Math.max(32, Math.ceil(metrics.width + padX * 2));
  canvas.height = Math.max(24, Math.ceil(fontSize + padY * 2));

  if (opts.bg) {
    ctx.fillStyle = opts.bg;
    drawRoundedRect(ctx, 0, 0, canvas.width, canvas.height, Math.min(10, canvas.height * 0.35));
    ctx.fill();
  }
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.color ?? '#e2e8f0';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { disposable: true };
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: opts.depthTest ?? false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  const hWorld = opts.heightWorld ?? 0.38;
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(hWorld * aspect, hWorld, 1);
  return sprite;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawPlotBackdrop(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(8, 13, 24, 0.94)');
  grad.addColorStop(1, 'rgba(5, 9, 17, 0.96)');
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, 0, 0, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function tempToColorHex(tempK) {
  const t = clamp((tempK - 120) / 680, 0, 1);
  const cold = new THREE.Color('#38bdf8');
  const mid = new THREE.Color('#64748b');
  const warm = new THREE.Color('#f59e0b');
  const hot = new THREE.Color('#ef4444');
  const out = new THREE.Color();
  if (t < 0.35) {
    out.lerpColors(cold, mid, t / 0.35);
  } else if (t < 0.68) {
    out.lerpColors(mid, warm, (t - 0.35) / 0.33);
  } else {
    out.lerpColors(warm, hot, (t - 0.68) / 0.32);
  }
  return `#${out.getHexString()}`;
}

function hexToRgba(hex, alpha) {
  const c = new THREE.Color(hex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ─── 1. Celula y Mitosis (Animal vs Vegetal) ─────────────────────────────────

function resolveMitosisInput(state = {}) {
  const rawType = String(state.cellType ?? CELL_TYPES.ANIMAL).trim().toLowerCase();
  const cellType = rawType === CELL_TYPES.VEGETAL ? CELL_TYPES.VEGETAL : CELL_TYPES.ANIMAL;
  const progress = clamp(numOr(state.progress ?? state.mitosisProgress, 0), 0, 1);
  const rawPairs = Math.round(numOr(state.basePairsCount ?? state.chromosomePairs, 4));
  const basePairsCount = clamp(rawPairs, 1, 64);
  return { cellType, progress, basePairsCount };
}

function buildMitoticChromosomePair(index, halfSep, leftVec, rightVec, centroVec, stageId) {
  const palette = ['#fb7185', '#38bdf8', '#facc15', '#34d399', '#c084fc', '#fb923c'];
  const col = palette[index % palette.length];
  const group = new THREE.Group();

  const armMat = makeOrganicCellMat(col, {
    emissiveIntensity: 0.24,
    roughness: 0.24,
    clearcoat: 0.72,
    sheen: 0.85,
  });
  const centMetalMat = makeBrushedMetalMat('#fbbf24', { roughness: 0.18, metalness: 0.88 });
  const kinetoGlowMat = makeEmissiveGlowMat('#fde047', 1.25);

  if (stageId === 'interfase') {
    const curvePts = [];
    const rand = seededRandom(101 + index * 37);
    for (let k = 0; k < 5; k++) {
      curvePts.push(
        new THREE.Vector3(
          centroVec.x + (rand() - 0.5) * 0.58,
          centroVec.y + (rand() - 0.5) * 0.44,
          centroVec.z + (rand() - 0.5) * 0.42,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 22, 0.034, 8, false),
      makeOrganicCellMat(col, { emissiveIntensity: 0.3, transparent: true, opacity: 0.78 }),
    );
    group.add(tube);
    return group;
  }

  const buildKinetochore = (scale = 1.0) => {
    const kg = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.072 * scale, 14, 14), centMetalMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.086 * scale, 0.02 * scale, 8, 20), kinetoGlowMat);
    ring.rotation.y = Math.PI / 2;
    kg.add(core, ring);
    return kg;
  };

  if (halfSep < 0.08) {
    // Cromosoma metafasico / profasico con 2 cromatidas hermanas esculpidas y cinetocoro luminoso
    const chr = new THREE.Group();
    chr.position.copy(centroVec);
    chr.rotation.z = Math.sin((index + 1) * 1.4) * (stageId === 'metafase' ? 0.12 : 0.65);
    chr.rotation.y = Math.cos((index + 1) * 1.1) * (stageId === 'metafase' ? 0.18 : 0.55);

    const buildSculptedChromatid = (side) => {
      const cg = new THREE.Group();
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.21, 8, 12), armMat);
      upperArm.position.set(side * 0.095, 0.155, 0);
      upperArm.rotation.z = -side * 0.34;
      const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 8, 12), armMat);
      lowerArm.position.set(side * 0.105, -0.175, 0);
      lowerArm.rotation.z = side * 0.32;
      cg.add(upperArm, lowerArm);
      return cg;
    };

    chr.add(buildSculptedChromatid(-1), buildSculptedChromatid(1), buildKinetochore(1.05));
    group.add(chr);
    return group;
  }

  // Anafase / Telofase / Citocinesis: cromatidas hermanas en V arrastradas desde el cinetocoro
  const buildSingleChromatid = (pos, pullDirX) => {
    const c = new THREE.Group();
    c.position.copy(pos);
    c.add(buildKinetochore(0.88));

    const trailX = -pullDirX * 0.26;
    const upperCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(trailX * 0.48, 0.13, 0.02),
      new THREE.Vector3(trailX, 0.19, 0.02),
    );
    const lowerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, -0.02, 0),
      new THREE.Vector3(trailX * 0.48, -0.13, -0.02),
      new THREE.Vector3(trailX, -0.19, -0.02),
    );
    c.add(
      new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 12, 0.056, 10, false), armMat),
      new THREE.Mesh(new THREE.TubeGeometry(lowerCurve, 12, 0.056, 10, false), armMat),
    );

    const tip1 = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), armMat);
    tip1.position.set(trailX, 0.19, 0.02);
    const tip2 = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), armMat);
    tip2.position.set(trailX, -0.19, -0.02);
    c.add(tip1, tip2);
    return c;
  };

  group.add(buildSingleChromatid(leftVec, -1));
  group.add(buildSingleChromatid(rightVec, 1));
  return group;
}

function buildOrganelleMesh(org) {
  const g = new THREE.Group();
  const baseMat = makeOrganicCellMat(org.colorHex, { emissiveIntensity: 0.16, roughness: 0.28, sheen: 0.78 });

  if (org.id === 'mitocondria') {
    const outer = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.19, 0.36, 10, 16),
      makeBorosilicateGlassMat(org.colorHex, {
        ior: 1.38,
        transmission: 0.56,
        opacity: 0.74,
        roughness: 0.14,
      }),
    );
    outer.rotation.z = Math.PI / 2;
    g.add(outer);

    const innerMatrix = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 0.28, 8, 12),
      makeOrganicCellMat('#dc2626', { transparent: true, opacity: 0.32, emissiveIntensity: 0.18 }),
    );
    innerMatrix.rotation.z = Math.PI / 2;
    g.add(innerMatrix);

    // Crestas mitocondriales internas esculpidas en zigzag
    const cristaePts = [
      new THREE.Vector3(-0.23, 0.03, 0.02),
      new THREE.Vector3(-0.15, -0.10, 0.04),
      new THREE.Vector3(-0.07, 0.10, 0.04),
      new THREE.Vector3(0.01, -0.10, 0.04),
      new THREE.Vector3(0.09, 0.10, 0.04),
      new THREE.Vector3(0.17, -0.09, 0.03),
      new THREE.Vector3(0.23, 0.03, 0.02),
    ];
    const cristae = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cristaePts), 28, 0.028, 8, false),
      makeOrganicCellMat('#fda4af', { emissive: '#fb7185', emissiveIntensity: 0.36, sheen: 0.9 }),
    );
    g.add(cristae);
    return g;
  }

  if (org.id === 'golgi') {
    const golgiMat = makeOrganicCellMat('#f59e0b', { emissive: '#d97706', emissiveIntensity: 0.2, sheen: 0.82 });
    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.22 + i * 0.055, 0.036, 10, 22, Math.PI * 0.95),
        golgiMat,
      );
      arc.position.set(0, -0.14 + i * 0.09, 0);
      arc.rotation.x = 0.25;
      arc.rotation.z = Math.PI * 0.08;
      arc.scale.set(1, 0.65, 1);
      g.add(arc);
    }
    const vOffsets = [
      [0.34, 0.14, 0.08],
      [-0.3, -0.05, 0.12],
      [0.24, -0.18, -0.06],
    ];
    for (const [vx, vy, vz] of vOffsets) {
      const ves = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), golgiMat);
      ves.position.set(vx, vy, vz);
      g.add(ves);
    }
    return g;
  }

  if (org.id === 'reticulo') {
    const erMat = makeOrganicCellMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.18, roughness: 0.28 });
    const ribMat = makeOrganicCellMat('#a855f7', { emissiveIntensity: 0.32 });
    for (let i = 0; i < 3; i++) {
      const pts = [];
      const r = 0.28 + i * 0.11;
      for (let s = 0; s <= 6; s++) {
        const a = -0.9 + (s / 6) * 1.8;
        pts.push(new THREE.Vector3(Math.cos(a) * r - 0.1, Math.sin(a) * r * 0.85, (i - 1) * 0.1));
      }
      const ribbon = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.038, 8, false),
        erMat,
      );
      g.add(ribbon);
      for (let b = 1; b < 6; b += 2) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), ribMat);
        dot.position.copy(pts[b]).add(new THREE.Vector3(0.03, 0, 0.04));
        g.add(dot);
      }
    }
    return g;
  }

  if (org.id === 'cloroplasto') {
    const shell = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.34, 10, 16),
      makeBorosilicateGlassMat('#22c55e', {
        ior: 1.37,
        transmission: 0.62,
        opacity: 0.68,
        roughness: 0.12,
      }),
    );
    shell.rotation.z = Math.PI / 2;
    g.add(shell);

    const granumMat = makeOrganicCellMat('#4ade80', {
      emissive: '#16a34a',
      emissiveIntensity: 0.34,
      sheen: 0.88,
    });
    const lamellaMat = makeOrganicCellMat('#86efac', { emissiveIntensity: 0.22 });
    // Pilas de tilacoides (grana) conectadas por lamelas del estroma
    for (let s = -1; s <= 1; s++) {
      for (let d = -2; d <= 2; d++) {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.024, 14), granumMat);
        coin.position.set(s * 0.155, d * 0.034, 0);
        g.add(coin);
      }
    }
    for (const ly of [-0.034, 0.034]) {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.042), lamellaMat);
      bridge.position.set(0, ly, 0);
      g.add(bridge);
    }
    return g;
  }

  if (org.id === 'vacuola') {
    const vac = new THREE.Mesh(
      new THREE.SphereGeometry(org.radius > 0.8 ? 0.78 : 0.28, 22, 18),
      makeLiquidMat('#06b6d4', {
        transmission: 0.72,
        opacity: org.radius > 0.8 ? 0.56 : 0.68,
        emissive: '#0891b2',
        emissiveIntensity: 0.12,
      }),
    );
    if (org.radius > 0.8) vac.scale.set(1.22, 0.88, 0.65);
    g.add(vac);
    return g;
  }

  if (org.id === 'lisosoma') {
    const lys = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), baseMat);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 12, 12),
      makeOrganicCellMat('#fbcfe8', { emissive: '#ec4899', emissiveIntensity: 0.42 }),
    );
    g.add(lys, core);
    return g;
  }

  if (org.id === 'ribosomas') {
    const ribMat = makeOrganicCellMat('#a855f7', { emissiveIntensity: 0.32 });
    const offsets = [
      [-0.14, 0.08, 0.06],
      [0.08, 0.14, -0.05],
      [0.16, -0.06, 0.08],
      [-0.06, -0.14, -0.04],
    ];
    for (const [rx, ry, rz] of offsets) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), ribMat);
      m.position.set(rx, ry, rz);
      g.add(m);
    }
    return g;
  }

  return g;
}

function buildCutawayAnimalShell(elongation, cleavagePinch) {
  const g = new THREE.Group();
  // Membrana plasmatica bicapa con corte ecuatorial de vidrio organico
  const outerMat = makeBorosilicateGlassMat('#38bdf8', {
    ior: 1.38,
    transmission: 0.72,
    opacity: 0.52,
    roughness: 0.1,
    thickness: 0.32,
  });
  const innerMat = makeOrganicCellMat('#0c4a6e', {
    emissive: '#0284c7',
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: 0.28,
    side: THREE.BackSide,
  });
  const rimOuterMat = makeOrganicCellMat('#7dd3fc', {
    emissive: '#38bdf8',
    emissiveIntensity: 0.34,
    clearcoat: 0.9,
    sheen: 0.85,
  });
  const rimInnerMat = makeOrganicCellMat('#0ea5e9', {
    emissive: '#0284c7',
    emissiveIntensity: 0.24,
  });

  if (cleavagePinch >= 0.92) {
    const lobeX = 1.72;
    const lobeR = 1.56;
    for (const side of [-1, 1]) {
      const halfBack = new THREE.Mesh(
        new THREE.SphereGeometry(lobeR, 32, 24, Math.PI, Math.PI),
        outerMat,
      );
      halfBack.position.x = side * lobeX;
      g.add(halfBack);

      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(lobeR * 0.93, 26, 20, Math.PI, Math.PI),
        innerMat,
      );
      inner.position.x = side * lobeX;
      g.add(inner);

      const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(lobeR, 0.048, 12, 44), rimOuterMat);
      rimOuter.position.x = side * lobeX;
      const rimInner = new THREE.Mesh(new THREE.TorusGeometry(lobeR * 0.93, 0.026, 10, 44), rimInnerMat);
      rimInner.position.x = side * lobeX;
      g.add(rimOuter, rimInner);
    }
    return g;
  }

  const halfLen = lerp(2.35, 3.28, clamp((elongation - 1) / 1.0, 0, 1));
  const lobeR = lerp(2.35, 1.58, cleavagePinch);
  const lobeOffset = lerp(0, 1.62, cleavagePinch);
  const samples = 38;
  const profile = [];
  const innerProfile = [];

  for (let i = 0; i <= samples; i++) {
    const u = (i / samples) * 2 - 1;
    const x = u * halfLen;
    let r = 0;
    if (lobeOffset < 0.05) {
      const normX = clamp(x / halfLen, -1, 1);
      r = Math.sqrt(Math.max(0, 1 - normX * normX)) * lerp(2.35, 2.05, clamp((elongation - 1) * 0.4, 0, 1));
    } else {
      const dL = Math.abs(x + lobeOffset);
      const dR = Math.abs(x - lobeOffset);
      const rL = dL < lobeR ? Math.sqrt(Math.max(0, lobeR * lobeR - dL * dL)) : 0;
      const rR = dR < lobeR ? Math.sqrt(Math.max(0, lobeR * lobeR - dR * dR)) : 0;
      const smoothBridge = Math.max(0, 1 - Math.abs(x) / Math.max(0.45, lobeOffset)) * lobeR * (1 - cleavagePinch * 0.85);
      r = Math.max(rL, rR, smoothBridge);
      const pinchDip = Math.exp(-((x / 0.62) ** 2)) * cleavagePinch * 0.88;
      r *= 1 - pinchDip * 0.92;
    }
    profile.push(new THREE.Vector2(Math.max(0.02, r), x));
    innerProfile.push(new THREE.Vector2(Math.max(0.015, r * 0.935), x * 0.97));
  }

  const lathe = new THREE.LatheGeometry(profile, 32, Math.PI * 0.5, Math.PI);
  lathe.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(lathe, outerMat));

  const innerLathe = new THREE.LatheGeometry(innerProfile, 28, Math.PI * 0.5, Math.PI);
  innerLathe.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(innerLathe, innerMat));

  // Borde ecuatorial bicapa fosfolipidica (capa externa + capa interna)
  const rimPtsTop = profile.map((v) => new THREE.Vector3(v.y, v.x, 0));
  const rimPtsBot = profile.map((v) => new THREE.Vector3(v.y, -v.x, 0));
  const inPtsTop = innerProfile.map((v) => new THREE.Vector3(v.y, v.x, 0));
  const inPtsBot = innerProfile.map((v) => new THREE.Vector3(v.y, -v.x, 0));
  g.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPtsTop), 38, 0.044, 8, false), rimOuterMat),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPtsBot), 38, 0.044, 8, false), rimOuterMat),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inPtsTop), 38, 0.024, 6, false), rimInnerMat),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inPtsBot), 38, 0.024, 6, false), rimInnerMat),
  );

  if (cleavagePinch > 0.04) {
    const midSample = profile[Math.floor(profile.length / 2)];
    const ringR = Math.max(0.28, midSample.x);
    const furrowRing = new THREE.Mesh(
      new THREE.TorusGeometry(ringR, 0.052, 12, 36),
      makeEmissiveGlowMat('#f43f5e', 0.9 + cleavagePinch * 0.45),
    );
    furrowRing.rotation.y = Math.PI / 2;
    g.add(furrowRing);
  }
  return g;
}

function buildCutawayVegetalShell(elongation, cleavagePinch) {
  const g = new THREE.Group();
  const halfW = lerp(2.55, 3.62, clamp((elongation - 1) / 1.0, 0, 1));
  const halfH = 2.15;
  const depth = 2.05;
  const wallThick = 0.26;
  const chamf = 0.46;

  const makeOctShape = (hw, hh, c) => {
    const s = new THREE.Shape();
    s.moveTo(-hw + c, -hh);
    s.lineTo(hw - c, -hh);
    s.lineTo(hw, -hh + c);
    s.lineTo(hw, hh - c);
    s.lineTo(hw - c, hh);
    s.lineTo(-hw + c, hh);
    s.lineTo(-hw, hh - c);
    s.lineTo(-hw, -hh + c);
    s.closePath();
    return s;
  };

  const outerShape = makeOctShape(halfW, halfH, chamf);
  const innerHole = makeOctShape(halfW - wallThick, halfH - wallThick, chamf * 0.72);
  outerShape.holes.push(innerHole);

  const wallGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 3,
  });
  wallGeo.translate(0, 0, -depth * 0.72);
  const wallMat = makeOrganicCellMat('#15803d', {
    emissive: '#14532d',
    emissiveIntensity: 0.18,
    roughness: 0.34,
    sheen: 0.78,
    clearcoat: 0.62,
  });
  g.add(new THREE.Mesh(wallGeo, wallMat));

  // Pared trasera organica translucida para lectura en corte
  const backGeo = new THREE.ShapeGeometry(makeOctShape(halfW - wallThick * 0.6, halfH - wallThick * 0.6, chamf * 0.78));
  const backMesh = new THREE.Mesh(
    backGeo,
    makeBorosilicateGlassMat('#22c55e', { ior: 1.38, transmission: 0.64, opacity: 0.42 }),
  );
  backMesh.position.z = -depth * 0.72;
  g.add(backMesh);

  // Membrana plasmatica interna verde luminoso
  const membShape = makeOctShape(halfW - wallThick - 0.03, halfH - wallThick - 0.03, chamf * 0.7);
  const membEdges = new THREE.EdgesGeometry(new THREE.ShapeGeometry(membShape));
  const membLine = new THREE.LineSegments(
    membEdges,
    new THREE.LineBasicMaterial({ color: '#86efac', transparent: true, opacity: 0.9 }),
  );
  membLine.position.z = depth * 0.29;
  g.add(membLine);

  // Placa celular / fragmoplasto en telofase y citocinesis
  if (cleavagePinch > 0.02) {
    const plateH = (halfH - wallThick - 0.06) * 2 * clamp(cleavagePinch, 0.08, 1);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, plateH, depth * 0.92),
      makeOrganicCellMat('#4ade80', {
        emissive: '#22c55e',
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.42 + cleavagePinch * 0.5,
      }),
    );
    plate.position.z = -depth * 0.22;
    g.add(plate);
  }
  return g;
}

/**
 * Renderiza una celula eucariota 3D en corte (animal redondeada o vegetal prismatica)
 * junto con organelos coloreados, huso mitotico, cromosomas/cromatidas y citocinesis.
 */
export function renderCellMitosisScene(group, state = {}) {
  clearGroup(group);
  const { cellType, progress, basePairsCount } = resolveMitosisInput(state);
  const mitosis = computeMitosisState(progress, basePairsCount);
  const organelles = getOrganellesForCell(cellType);

  const shell =
    cellType === CELL_TYPES.VEGETAL
      ? buildCutawayVegetalShell(mitosis.cellElongation, mitosis.cleavagePinch)
      : buildCutawayAnimalShell(mitosis.cellElongation, mitosis.cleavagePinch);
  group.add(shell);

  // Envolturas nucleares (una antes de anafase, dos al reformarse en telofase/citocinesis)
  const nucOpacity = mitosis.nuclearEnvelopeOpacity;
  if (nucOpacity > 0.04) {
    const makeNucleusShell = (xPos, radius) => {
      const ng = new THREE.Group();
      ng.position.x = xPos;
      const shellN = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 28, 20, Math.PI, Math.PI),
        makeBorosilicateGlassMat('#6366f1', {
          ior: 1.38,
          transmission: 0.58,
          opacity: 0.34 * nucOpacity,
          roughness: 0.14,
        }),
      );
      const nucRim = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.028, 10, 36),
        makeOrganicCellMat('#818cf8', {
          emissive: '#4f46e5',
          emissiveIntensity: 0.38 * nucOpacity,
          transparent: true,
          opacity: 0.78 * nucOpacity,
        }),
      );
      const wireN = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(radius * 1.01, 1)),
        new THREE.LineBasicMaterial({ color: '#a5b4fc', transparent: true, opacity: 0.32 * nucOpacity }),
      );
      ng.add(shellN, nucRim, wireN);
      return ng;
    };
    if (progress < 0.62) {
      group.add(makeNucleusShell(0, 1.05));
    } else {
      const poleCenter = lerp(1.35, 1.72, clamp((progress - 0.62) / 0.38, 0, 1));
      group.add(makeNucleusShell(-poleCenter, 0.84));
      group.add(makeNucleusShell(poleCenter, 0.84));
    }
  }

  // Organelos distribuidos en corte (se desplazan suavemente hacia ambos polos al elongarse)
  const spreadFactor = lerp(1.0, 1.52, clamp((mitosis.cellElongation - 1.0) / 1.0, 0, 1));
  const orgScale = cellType === CELL_TYPES.VEGETAL ? 0.9 : 0.88;
  for (const org of organelles) {
    if (org.id === 'nucleo' || org.id === 'pared_celular') continue;
    const copies = org.id === 'vacuola' && cellType === CELL_TYPES.VEGETAL
      ? [[0.0, 0.05, -0.92]]
      : mitosis.daughterCells === 2 || mitosis.cleavagePinch > 0.35
        ? [
            [org.pos[0] * 0.55 - 1.45, org.pos[1] * 0.85, Math.min(-0.18, org.pos[2] * 0.45 - 0.35)],
            [-org.pos[0] * 0.55 + 1.45, -org.pos[1] * 0.65, Math.min(-0.18, org.pos[2] * 0.45 - 0.35)],
          ]
        : [[org.pos[0] * spreadFactor * 0.96, org.pos[1] * 1.15, Math.min(-0.12, org.pos[2] * 0.55 - 0.45)]];

    for (const [ox, oy, oz] of copies) {
      const m = buildOrganelleMesh(org);
      m.position.set(ox, oy, oz);
      const s = org.id === 'vacuola' && cellType === CELL_TYPES.VEGETAL ? 0.85 : orgScale * (mitosis.daughterCells === 2 ? 0.78 : 1);
      m.scale.setScalar(s);
      group.add(m);
    }
  }

  // Centrosomas con centriolos en L y fibras curvas del huso acromatico
  const poleX = lerp(1.65, 2.38, clamp((mitosis.cellElongation - 1.0) / 1.0, 0, 1));
  if (mitosis.spindleOpacity > 0.04) {
    const centBarrelMat = makeBrushedMetalMat('#fbbf24', { roughness: 0.22, metalness: 0.8 });
    const centHaloMat = makeEmissiveGlowMat('#fde047', 1.15, {
      transparent: true,
      opacity: 0.45 * mitosis.spindleOpacity,
    });
    for (const side of [-1, 1]) {
      const cGroup = new THREE.Group();
      cGroup.position.set(side * poleX, 0, 0.12);
      // Par de centriolos ortogonales en L
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.24, 12), centBarrelMat);
      b1.position.set(0, 0.08, 0);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.24, 12), centBarrelMat);
      b2.rotation.z = Math.PI / 2;
      b2.position.set(-side * 0.11, -0.05, 0.03);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), centHaloMat);
      halo.userData.noShadow = true;
      cGroup.add(b1, b2, halo);
      group.add(cGroup);
    }

    const fiberMat = makeEmissiveGlowMat('#fde68a', 0.95, {
      transparent: true,
      opacity: 0.56 * mitosis.spindleOpacity,
    });
    const polarFiberMat = makeEmissiveGlowMat('#7dd3fc', 0.75, {
      transparent: true,
      opacity: 0.34 * mitosis.spindleOpacity,
    });

    for (const arcY of [-1.05, -0.55, 0.55, 1.05]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-poleX, 0, 0.06),
        new THREE.Vector3(0, arcY, -0.14),
        new THREE.Vector3(poleX, 0, 0.06),
      );
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 6, false), polarFiberMat);
      tube.userData.noShadow = true;
      group.add(tube);
    }

    for (const ch of mitosis.chromosomeCoords) {
      const leftTarget = new THREE.Vector3(ch.left[0], ch.left[1], ch.left[2] + 0.12);
      const rightTarget = new THREE.Vector3(ch.right[0], ch.right[1], ch.right[2] + 0.12);
      const lCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-poleX, 0, 0.12),
        new THREE.Vector3((-poleX + leftTarget.x) * 0.5, leftTarget.y * 0.72, leftTarget.z),
        leftTarget,
      );
      const rCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(poleX, 0, 0.12),
        new THREE.Vector3((poleX + rightTarget.x) * 0.5, rightTarget.y * 0.72, rightTarget.z),
        rightTarget,
      );
      const lTube = new THREE.Mesh(new THREE.TubeGeometry(lCurve, 18, 0.014, 6, false), fiberMat);
      const rTube = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 18, 0.014, 6, false), fiberMat);
      lTube.userData.noShadow = true;
      rTube.userData.noShadow = true;
      group.add(lTube, rTube);
    }
  }

  // Cromosomas / cromatidas 3D
  for (const ch of mitosis.chromosomeCoords) {
    const leftV = new THREE.Vector3(ch.left[0], ch.left[1], ch.left[2] + 0.12);
    const rightV = new THREE.Vector3(ch.right[0], ch.right[1], ch.right[2] + 0.12);
    const centV = new THREE.Vector3(ch.centromere[0], ch.centromere[1], ch.centromere[2] + 0.12);
    const halfSep = Math.abs(ch.right[0] - ch.left[0]) * 0.5;
    group.add(buildMitoticChromosomePair(ch.index, halfSep, leftV, rightV, centV, mitosis.stageId));
  }

  enableGroupShadows(group);
  group.userData.mitosisState = mitosis;
  return { cellType, mitosis, organelles };
}

/**
 * Mini-grafico 2D de contenido de ADN (2C -> 4C -> 2C) con marcador en la fase actual.
 */
export function drawCellMitosisPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const { progress, basePairsCount } = resolveMitosisInput(state);
  const current = computeMitosisState(progress, basePairsCount);

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 26;
  const padR = 10;
  const padT = 14;
  const padB = 16;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const toX = (p) => padL + clamp(p, 0, 1) * pw;
  const toY = (cVal) => padT + (1 - (cVal - 1.4) / 3.2) * ph;

  // Resaltado de fase activa
  const activeStage = MITOSIS_STAGES.find((s) => s.id === current.stageId);
  if (activeStage) {
    const x0 = toX(activeStage.range[0]);
    const x1 = toX(activeStage.range[1]);
    plotCtx.fillStyle = 'rgba(99, 102, 241, 0.20)';
    plotCtx.fillRect(x0, padT, Math.max(2, x1 - x0), ph);
  }

  // Guias horizontales 2C y 4C
  plotCtx.setLineDash([3, 3]);
  plotCtx.lineWidth = 1;
  plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
  for (const level of [2, 4]) {
    const ly = toY(level);
    plotCtx.beginPath();
    plotCtx.moveTo(padL, ly);
    plotCtx.lineTo(w - padR, ly);
    plotCtx.stroke();
  }
  plotCtx.setLineDash([]);

  // Divisores verticales de fases y etiquetas cortas
  plotCtx.font = PLOT_FONT_SM;
  plotCtx.textAlign = 'center';
  plotCtx.textBaseline = 'bottom';
  for (const st of MITOSIS_STAGES) {
    const sx = toX(st.range[0]);
    plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    plotCtx.beginPath();
    plotCtx.moveTo(sx, padT);
    plotCtx.lineTo(sx, padT + ph);
    plotCtx.stroke();
    plotCtx.fillStyle = st.id === current.stageId ? '#c7d2fe' : 'rgba(148, 163, 184, 0.65)';
    plotCtx.fillText(st.nameEs[0], toX((st.range[0] + st.range[1]) * 0.5), h - 3);
  }

  // Etiquetas eje Y
  plotCtx.font = PLOT_FONT_SM;
  plotCtx.textAlign = 'right';
  plotCtx.textBaseline = 'middle';
  plotCtx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  plotCtx.fillText('4C', padL - 4, toY(4));
  plotCtx.fillText('2C', padL - 4, toY(2));

  // Curva ADN 2C -> 4C -> 2C
  const pts = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    const ms = computeMitosisState(p, basePairsCount);
    pts.push([toX(p), toY(ms.dnaContentC)]);
  }

  const fillGrad = plotCtx.createLinearGradient(0, padT, 0, padT + ph);
  fillGrad.addColorStop(0, 'rgba(129, 140, 248, 0.34)');
  fillGrad.addColorStop(1, 'rgba(129, 140, 248, 0.02)');
  plotCtx.beginPath();
  plotCtx.moveTo(pts[0][0], padT + ph);
  for (const [x, y] of pts) plotCtx.lineTo(x, y);
  plotCtx.lineTo(pts[pts.length - 1][0], padT + ph);
  plotCtx.closePath();
  plotCtx.fillStyle = fillGrad;
  plotCtx.fill();

  plotCtx.strokeStyle = '#818cf8';
  plotCtx.lineWidth = 2;
  plotCtx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) plotCtx.moveTo(x, y);
    else plotCtx.lineTo(x, y);
  });
  plotCtx.stroke();

  // Marcador vivo
  const mx = toX(current.progress);
  const my = toY(current.dnaContentC);
  plotCtx.fillStyle = 'rgba(250, 204, 21, 0.28)';
  plotCtx.beginPath();
  plotCtx.arc(mx, my, 7, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.fillStyle = '#facc15';
  plotCtx.beginPath();
  plotCtx.arc(mx, my, 3.2, 0, Math.PI * 2);
  plotCtx.fill();

  // Lectura superior
  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(`ADN ${current.dnaContentC.toFixed(1)}C · ${current.stageNameEs}`, padL, 3);
}

// ─── 2. Acido-Base y Titulacion con Bureta ───────────────────────────────────

function resolveTitrationInput(state = {}) {
  const acidId = ACID_PRESETS[String(state.acidId ?? 'HCL').toUpperCase()] ? String(state.acidId).toUpperCase() : 'HCL';
  const indicatorId = INDICATORS[String(state.indicatorId ?? 'fenolftaleina').toLowerCase()]
    ? String(state.indicatorId).toLowerCase()
    : 'fenolftaleina';
  const acidVolMl = Math.max(1, numOr(state.acidVolMl, 25));
  const acidConcM = Math.max(0.001, numOr(state.acidConcM, 0.10));
  const baseConcM = Math.max(0.001, numOr(state.baseConcM, 0.10));
  const baseAddedMl = Math.max(0, numOr(state.baseAddedMl, 0));
  const maxBaseMl = Math.max(baseAddedMl + 5, numOr(state.maxBaseMl, 50));
  return { acidId, indicatorId, acidVolMl, acidConcM, baseConcM, baseAddedMl, maxBaseMl };
}

/**
 * Renderiza soporte universal con pinza doble, bureta graduada con llave y gota,
 * matraz Erlenmeyer torneado con liquido refractivo y menisco concavo,
 * agitador magnetico con perilla/LED, electrodo sensor de pH e iones H3O+ / OH-.
 */
export function renderAcidBaseScene(group, state = {}) {
  clearGroup(group);
  const params = resolveTitrationInput(state);
  const pt = computeTitrationPoint(params);
  const liquidColor = typeof state.colorHex === 'string' && state.colorHex.startsWith('#')
    ? state.colorHex
    : pt.colorHex;

  const steelMat = makeBrushedMetalMat('#94a3b8', { roughness: 0.2, metalness: 0.9 });
  const darkMetalMat = makeBrushedMetalMat('#334155', { roughness: 0.34, metalness: 0.78 });
  const chassisMat = makeBrushedMetalMat('#1e293b', { roughness: 0.36, metalness: 0.68 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.78, metalness: 0.06 });

  // Agitador magnetico de laboratorio con plato ceramico blanco, perilla frontal y LED
  const stirrerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.98, 2.12, 0.44, 44),
    chassisMat,
  );
  stirrerBody.position.y = -2.29;
  group.add(stirrerBody);

  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const plateTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.56, 0.08, 40),
    ceramicMat,
  );
  plateTop.position.y = -2.05;
  group.add(plateTop);

  const ringColor = pt.ph < 6.8 ? '#ef4444' : pt.ph > 7.2 ? '#3b82f6' : '#10b981';
  const ledRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.92, 0.032, 10, 52),
    makeEmissiveGlowMat(ringColor, 1.25),
  );
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = -2.12;
  group.add(ledRing);

  // Panel frontal del agitador: perilla rotatoria y LED de encendido
  const knobGroup = new THREE.Group();
  knobGroup.position.set(0.86, -2.29, 1.88);
  knobGroup.rotation.y = 0.42;
  const knobCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 20), steelMat);
  knobCyl.rotation.x = Math.PI / 2;
  const knobPointer = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.03), makeEmissiveGlowMat('#38bdf8', 1.1));
  knobPointer.position.set(0, 0.05, 0.085);
  knobGroup.add(knobCyl, knobPointer);
  group.add(knobGroup);

  const powerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 12, 12),
    makeEmissiveGlowMat('#10b981', 1.65),
  );
  powerLed.position.set(-0.78, -2.28, 1.9);
  group.add(powerLed);

  // Soporte universal de acero cepillado y pinza doble para bureta
  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.45), darkMetalMat);
  standFoot.position.set(-1.76, -2.45, -0.32);
  group.add(standFoot);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 7.85, 20), steelMat);
  rod.position.set(-1.76, 1.5, -0.32);
  group.add(rod);

  // Nuez doble + brazo + pinza doble de acero cepillado con mordazas de goma
  const bossHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.34), darkMetalMat);
  bossHead.position.set(-1.76, 3.65, -0.32);
  group.add(bossHead);

  const clampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.78, 14), steelMat);
  clampArm.rotation.z = Math.PI / 2;
  clampArm.position.set(-0.88, 3.65, -0.16);
  group.add(clampArm);

  for (const side of [-1, 1]) {
    const jaw = new THREE.Mesh(
      new THREE.TorusGeometry(0.30, 0.042, 10, 20, Math.PI * 0.72),
      steelMat,
    );
    jaw.rotation.x = Math.PI / 2;
    jaw.rotation.z = side === 1 ? -0.35 : Math.PI - 0.35;
    jaw.position.set(0, 3.65, 0);
    group.add(jaw);

    const pad = new THREE.Mesh(
      new THREE.TorusGeometry(0.275, 0.028, 8, 14, Math.PI * 0.42),
      rubberMat,
    );
    pad.rotation.x = Math.PI / 2;
    pad.rotation.z = side === 1 ? -0.12 : Math.PI - 0.12;
    pad.position.set(0, 3.65, 0);
    group.add(pad);
  }

  // Bureta graduada de vidrio borosilicato con llave de teflon/vidrio
  const buretteGroup = new THREE.Group();
  const buretteGlassMat = makeBorosilicateGlassMat('#e0f2fe', {
    ior: 1.52,
    transmission: 0.86,
    opacity: 0.92,
    thickness: 0.26,
  });

  const buretteBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.235, 3.45, 28, 1, true),
    buretteGlassMat,
  );
  buretteBody.position.y = 3.72;
  buretteGroup.add(buretteBody);

  const buretteTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.052, 0.78, 24, 1, true),
    buretteGlassMat,
  );
  buretteTip.position.y = 1.60;
  buretteGroup.add(buretteTip);

  const buretteLip = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.026, 10, 28), buretteGlassMat);
  buretteLip.rotation.x = Math.PI / 2;
  buretteLip.position.y = 5.45;
  buretteGroup.add(buretteLip);

  // Nivel de titulante (NaOH) refractivo dentro de la bureta + menisco concavo
  const remFrac = clamp(1 - params.baseAddedMl / params.maxBaseMl, 0.06, 1);
  const titrantH = 3.1 * remFrac;
  const titrantMat = makeLiquidMat('#60a5fa', {
    transmission: 0.72,
    opacity: 0.82,
    emissive: '#2563eb',
    emissiveIntensity: 0.1,
  });
  const titrant = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, titrantH, 24), titrantMat);
  titrant.position.y = 2.02 + titrantH * 0.5;
  buretteGroup.add(titrant);

  // Marcas de graduacion blancas de bureta
  const tickMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.72 });
  for (let i = 0; i <= 10; i++) {
    const ty = 2.15 + (i / 10) * 3.0;
    const wTick = i % 5 === 0 ? 0.20 : 0.11;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(wTick, 0.018, 0.01), tickMat);
    tick.position.set(0, ty, 0.245);
    buretteGroup.add(tick);
  }

  // Llave de teflon/vidrio (stopcock)
  const valveBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.36, 18),
    makeBorosilicateGlassMat('#f1f5f9', { opacity: 0.9, thickness: 0.2 }),
  );
  valveBody.rotation.z = Math.PI / 2;
  valveBody.position.y = 1.76;
  buretteGroup.add(valveBody);

  const ptfeMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.05, clearcoat: 0.5 });
  const valvePlug = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.44, 16), ptfeMat);
  valvePlug.rotation.z = Math.PI / 2;
  valvePlug.position.y = 1.76;
  buretteGroup.add(valvePlug);

  const valveHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.088, 0.088),
    makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.22 }),
  );
  valveHandle.position.set(0.24, 1.76, 0.04);
  valveHandle.rotation.x = params.baseAddedMl > 0 && params.baseAddedMl < params.maxBaseMl ? 0.55 : 0;
  buretteGroup.add(valveHandle);
  group.add(buretteGroup);

  // Matraz Erlenmeyer torneado con vidrio borosilicato real y marcas volumetricas blancas
  const flaskBaseY = -2.01;
  const flaskH = 2.35;
  const flaskGlass = new THREE.Mesh(
    createErlenmeyerGeometry(1.18, 0.36, flaskH, 48),
    makeBorosilicateGlassMat('#e0f2fe', {
      ior: 1.52,
      transmission: 0.88,
      opacity: 0.94,
      thickness: 0.34,
    }),
  );
  flaskGlass.position.y = flaskBaseY;
  group.add(flaskGlass);

  // Marcas volumetricas blancas sobre la pared conica frontal del matraz
  for (let m = 1; m <= 4; m++) {
    const frac = m / 5;
    const my = flaskBaseY + lerp(0.38, flaskH * 0.62, frac);
    const mr = lerp(1.12, 0.44, frac) + 0.012;
    const markW = m % 2 === 0 ? 0.28 : 0.16;
    const mark = new THREE.Mesh(new THREE.BoxGeometry(markW, 0.018, 0.01), tickMat);
    mark.position.set(-0.22, my, Math.sqrt(Math.max(0.05, mr * mr - 0.048)));
    group.add(mark);
  }

  // Volumen interno del liquido refractivo segun totalVolMl + menisco concavo superior
  const volFrac = clamp(params.acidVolMl + params.baseAddedMl, 15, 90) / 90;
  const liqTopY = lerp(-1.34, -0.64, volFrac);
  const coneT = clamp((liqTopY - (flaskBaseY + 0.24)) / ((flaskBaseY + flaskH * 0.73) - (flaskBaseY + 0.24)), 0, 1);
  const liqTopR = Math.max(0.24, lerp(1.10, 0.32, coneT) - 0.04);

  const liqPts = [
    new THREE.Vector2(0.005, flaskBaseY + 0.09),
    new THREE.Vector2(1.04, flaskBaseY + 0.09),
    new THREE.Vector2(1.10, flaskBaseY + 0.24),
    new THREE.Vector2(liqTopR, liqTopY),
  ];
  const liquidMat = makeLiquidMat(liquidColor, {
    transmission: 0.66,
    opacity: 0.86,
    ior: 1.333,
    thickness: 0.85,
    emissive: liquidColor,
    emissiveIntensity: 0.14,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(new THREE.LatheGeometry(liqPts, 40), liquidMat));

  // Menisco concavo realista (curvado hacia arriba al tocar la pared del vidrio)
  const menPts = [];
  const menSegs = 12;
  for (let i = 0; i <= menSegs; i++) {
    const u = i / menSegs;
    const r = u * liqTopR;
    const dy = -0.028 + 0.068 * Math.pow(u, 3.2);
    menPts.push(new THREE.Vector2(Math.max(0.004, r), liqTopY + dy));
  }
  const meniscus = new THREE.Mesh(
    new THREE.LatheGeometry(menPts, 40),
    makeLiquidMat(liquidColor, {
      transmission: 0.56,
      opacity: 0.9,
      emissive: liquidColor,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    }),
  );
  group.add(meniscus);

  // Electrodo sensor digital de pH sumergido lateralmente dentro del matraz
  const probeGroup = new THREE.Group();
  const probeTop = new THREE.Vector3(0.24, 1.05, 0.02);
  const probeTip = new THREE.Vector3(0.42, -1.56, 0.02);
  const probeShaft = makeCylinderBetween(probeTop, probeTip, 0.044, 0.04, steelMat, 14);
  if (probeShaft) probeGroup.add(probeShaft);

  const probeBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 14, 14),
    makeBorosilicateGlassMat('#38bdf8', { ior: 1.52, transmission: 0.8, opacity: 0.92 }),
  );
  probeBulb.position.copy(probeTip);
  probeGroup.add(probeBulb);

  const probeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.26, 16), darkMetalMat);
  probeCap.position.copy(probeTop).add(new THREE.Vector3(-0.01, 0.12, 0));
  probeGroup.add(probeCap);

  const probeLed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.071, 0.071, 0.04, 16),
    makeEmissiveGlowMat(ringColor, 1.35),
  );
  probeLed.position.copy(probeTop).add(new THREE.Vector3(-0.01, 0.18, 0));
  probeGroup.add(probeLed);

  // Cable flexible desde el electrodo hacia atras
  const cableCurve = new THREE.CatmullRomCurve3([
    probeTop.clone().add(new THREE.Vector3(-0.02, 0.24, 0)),
    new THREE.Vector3(0.75, 1.62, -0.18),
    new THREE.Vector3(1.55, 0.85, -0.65),
    new THREE.Vector3(1.85, -1.65, -0.85),
  ]);
  probeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 24, 0.02, 8, false), rubberMat));
  group.add(probeGroup);

  // Gota de NaOH cayendo desde la bureta + onda superficial
  const dropPhase = numOr(state.dropPhase, (params.baseAddedMl * 0.45) % 1);
  const dropY = lerp(1.14, liqTopY + 0.08, dropPhase);
  const droplet = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 14),
    makeLiquidMat('#60a5fa', {
      transmission: 0.72,
      opacity: 0.92,
      emissive: '#38bdf8',
      emissiveIntensity: 0.42,
    }),
  );
  droplet.scale.set(0.84, 1.34, 0.84);
  droplet.position.set(0, dropY, 0);
  group.add(droplet);

  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.17 + dropPhase * 0.24, 28),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: (1 - dropPhase) * 0.55,
      side: THREE.DoubleSide,
    }),
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = liqTopY + 0.015;
  group.add(ripple);

  // Barra agitadora magnetica PTFE girando
  const stirAngle = numOr(state.stirAngle, params.baseAddedMl * 1.45);
  const stirBar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.058, 0.44, 8, 12),
    ptfeMat,
  );
  stirBar.rotation.z = Math.PI / 2;
  stirBar.rotation.y = stirAngle;
  stirBar.position.y = flaskBaseY + 0.145;
  group.add(stirBar);

  // Iones H3O+ (rojos) y OH- (azules) en proporcion al pH
  const totalIons = 22;
  const acidRatio = 1 / (1 + Math.pow(10, 0.36 * (pt.ph - 7.0)));
  const h3oCount = clamp(Math.round(acidRatio * totalIons), 1, totalIons - 1);
  const rand = seededRandom(773 + Math.round(pt.ph * 10));
  const ionsGroup = new THREE.Group();

  const h3oMat = makeGlossMat('#ef4444', { emissive: '#dc2626', emissiveIntensity: 0.45 });
  const ohMat = makeGlossMat('#3b82f6', { emissive: '#2563eb', emissiveIntensity: 0.45 });
  const hSatMat = makeGlossMat('#f8fafc', { emissiveIntensity: 0.15 });

  for (let i = 0; i < totalIons; i++) {
    const isH3O = i < h3oCount;
    const uY = rand() * 0.82 + 0.08;
    const iy = lerp(flaskBaseY + 0.20, liqTopY - 0.10, uY);
    const localConeT = clamp((iy - (flaskBaseY + 0.24)) / ((flaskBaseY + flaskH * 0.73) - (flaskBaseY + 0.24)), 0, 1);
    const maxR = Math.max(0.18, lerp(0.98, 0.28, localConeT) - 0.12);
    const r = Math.sqrt(rand()) * maxR;
    const theta = rand() * Math.PI * 2;

    const ion = new THREE.Group();
    ion.position.set(Math.cos(theta) * r, iy, Math.sin(theta) * r);
    ion.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), isH3O ? h3oMat : ohMat));
    const satCount = isH3O ? 3 : 1;
    for (let s = 0; s < satCount; s++) {
      const a = (s / satCount) * Math.PI * 2;
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.030, 6, 6), hSatMat);
      sat.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.045, Math.sin(a) * 0.055);
      ion.add(sat);
    }
    ionsGroup.add(ion);
  }
  group.add(ionsGroup);

  // Halo luminoso de punto de equivalencia
  if (pt.nearEquivalence) {
    const eqHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.032, 10, 32),
      makeEmissiveGlowMat('#34d399', 1.45),
    );
    eqHalo.rotation.x = Math.PI / 2;
    eqHalo.position.y = flaskBaseY + flaskH - 0.08;
    group.add(eqHalo);
  }

  enableGroupShadows(group);
  group.userData.titrationPoint = pt;
  group.userData.stirBar = stirBar;
  group.userData.droplet = droplet;
  group.userData.ions = ionsGroup;
  return pt;
}

/**
 * Mini-grafico 2D con la curva sigmoidea de titulacion pH (0..14) vs mL de base agregados.
 */
export function drawTitrationPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const params = resolveTitrationInput(state);
  const pt = computeTitrationPoint(params);
  const stepMl = Math.max(0.4, params.maxBaseMl / 80);
  const curve = buildTitrationCurve(params, params.maxBaseMl, stepMl);

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 26;
  const padR = 10;
  const padT = 12;
  const padB = 15;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const toX = (ml) => padL + clamp(ml / params.maxBaseMl, 0, 1) * pw;
  const toY = (pH) => padT + (1 - clamp(pH, 0, 14) / 14) * ph;

  // Franja vertical lateral con color del indicador para cada pH
  for (let py = 0; py < ph; py += 2) {
    const pVal = 14 * (1 - py / ph);
    plotCtx.fillStyle = indicatorColorHex(pVal, params.indicatorId);
    plotCtx.fillRect(padL - 5, padT + py, 3, 2);
  }

  // Guias pH 7 y volumen de equivalencia
  plotCtx.setLineDash([3, 3]);
  plotCtx.lineWidth = 1;
  plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  const y7 = toY(7);
  plotCtx.beginPath();
  plotCtx.moveTo(padL, y7);
  plotCtx.lineTo(w - padR, y7);
  plotCtx.stroke();

  if (pt.equivalenceVolMl <= params.maxBaseMl) {
    const xEq = toX(pt.equivalenceVolMl);
    plotCtx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
    plotCtx.beginPath();
    plotCtx.moveTo(xEq, padT);
    plotCtx.lineTo(xEq, padT + ph);
    plotCtx.stroke();
  }
  plotCtx.setLineDash([]);

  // Curva sigmoidea coloreada localmente segun el indicador
  plotCtx.lineWidth = 2;
  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i];
    const b = curve[i + 1];
    plotCtx.strokeStyle = indicatorColorHex(0.5 * (a.ph + b.ph), params.indicatorId);
    plotCtx.beginPath();
    plotCtx.moveTo(toX(a.baseAddedMl), toY(a.ph));
    plotCtx.lineTo(toX(b.baseAddedMl), toY(b.ph));
    plotCtx.stroke();
  }

  // Punto vivo
  const px = toX(params.baseAddedMl);
  const py = toY(pt.ph);
  plotCtx.fillStyle = hexToRgba(pt.colorHex, 0.35);
  plotCtx.beginPath();
  plotCtx.arc(px, py, 7, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.fillStyle = pt.colorHex;
  plotCtx.strokeStyle = '#f8fafc';
  plotCtx.lineWidth = 1.4;
  plotCtx.beginPath();
  plotCtx.arc(px, py, 3.2, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.stroke();

  // Etiquetas
  plotCtx.font = PLOT_FONT_SM;
  plotCtx.textAlign = 'right';
  plotCtx.textBaseline = 'middle';
  plotCtx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  plotCtx.fillText('14', padL - 7, toY(14) + 2);
  plotCtx.fillText('7', padL - 7, y7);
  plotCtx.fillText('0', padL - 7, toY(0) - 2);

  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'bottom';
  plotCtx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  plotCtx.fillText('0 mL', padL, h - 2);
  plotCtx.textAlign = 'right';
  plotCtx.fillText(`${params.maxBaseMl.toFixed(0)} mL`, w - padR, h - 2);

  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(`pH ${pt.ph.toFixed(2)} · ${pt.classificationEs}`, padL + 4, 2);
}

// ─── 3. Ley de los Gases Ideales y Teoria Cinetica ───────────────────────────

function resolveGasInput(state = {}) {
  const rawGas = String(state.gasId ?? 'N2').trim().toUpperCase();
  const gasId = GAS_SPECIES[rawGas] ? rawGas : 'N2';
  const moles = Math.max(0.1, numOr(state.moles, 1.0));
  const temperatureK = clamp(numOr(state.temperatureK, 300), 80, 1200);
  const volumeL = clamp(numOr(state.volumeL, 24.6), 5, 50);
  const count = clamp(Math.round(numOr(state.particleCount, moles * 28)), 14, 72);
  return { gasId, moles, temperatureK, volumeL, count };
}

function gasSpeedVisual(vRmsMs) {
  return clamp(vRmsMs / 245, 0.45, 8.2);
}

function volumeToChamberHeight(volumeL) {
  return lerp(1.05, 4.55, clamp((volumeL - 5) / 45, 0, 1));
}

function createBourdonDialTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = 128;
  const cy = 128;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  const innerGrad = ctx.createRadialGradient(cx, cy - 16, 12, cx, cy, 118);
  innerGrad.addColorStop(0, '#f8fafc');
  innerGrad.addColorStop(0.84, '#e2e8f0');
  innerGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.fill();

  // Arco rojo de alerta de sobrepresion (> 4.5 atm)
  const startAng = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  const dangerStart = startAng + (4.5 / 8) * sweep;
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, dangerStart, startAng + sweep);
  ctx.stroke();

  // Marcas radiales 0..8 atm
  for (let i = 0; i <= 16; i++) {
    const frac = i / 16;
    const a = startAng + frac * sweep;
    const isMajor = i % 2 === 0;
    const r0 = isMajor ? 74 : 84;
    const r1 = 100;
    ctx.strokeStyle = frac > 4.5 / 8 ? '#dc2626' : '#0f172a';
    ctx.lineWidth = isMajor ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();

    if (isMajor) {
      const atmVal = i / 2;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillStyle = atmVal >= 5 ? '#b91c1c' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(atmVal), cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    }
  }

  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ATM', cx, cy + 48);
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText('BOURDON', cx, cy + 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { disposable: true };
  tex.needsUpdate = true;
  return tex;
}

function createHelicalThermalCoilGeometry(maxR = 1.38, turns = 4.2, tubeR = 0.042) {
  const pts = [];
  const steps = 110;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const r = lerp(0.22, maxR, u);
    const theta = u * turns * Math.PI * 2;
    const y = Math.sin(u * Math.PI) * 0.035;
    pts.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, tubeR, 10, false);
}

function buildGasMoleculeMesh(gasId, particleRadius, shared) {
  if (gasId === 'N2') {
    const g = new THREE.Group();
    const d = particleRadius * 0.72;
    const a1 = new THREE.Mesh(shared.atomGeo, shared.nMat);
    a1.position.x = -d;
    const a2 = new THREE.Mesh(shared.atomGeo, shared.nMat);
    a2.position.x = d;
    const bond = new THREE.Mesh(shared.bondGeo, shared.bondMat);
    bond.rotation.z = Math.PI / 2;
    g.add(a1, a2, bond);
    return g;
  }

  if (gasId === 'CO2') {
    const g = new THREE.Group();
    const d = particleRadius * 1.18;
    const cAtom = new THREE.Mesh(shared.cGeo, shared.cMat);
    const o1 = new THREE.Mesh(shared.oGeo, shared.oMat);
    o1.position.x = -d;
    const o2 = new THREE.Mesh(shared.oGeo, shared.oMat);
    o2.position.x = d;
    const b1 = new THREE.Mesh(shared.co2BondGeo, shared.bondMat);
    b1.rotation.z = Math.PI / 2;
    b1.position.x = -d * 0.5;
    const b2 = new THREE.Mesh(shared.co2BondGeo, shared.bondMat);
    b2.rotation.z = Math.PI / 2;
    b2.position.x = d * 0.5;
    g.add(cAtom, o1, o2, b1, b2);
    return g;
  }

  // He (gas noble monoatomico) o especie por defecto
  return new THREE.Mesh(shared.heGeo, shared.heMat);
}

function resolveThermalVisual(tempK) {
  if (tempK < 260) {
    const coldT = clamp((260 - tempK) / 160, 0, 1);
    return { hex: '#38bdf8', intensity: lerp(0.55, 1.55, coldT) };
  }
  if (tempK > 420) {
    const hotT = clamp((tempK - 420) / 380, 0, 1);
    return { hex: '#ef4444', intensity: lerp(0.95, 2.0, hotT) };
  }
  return { hex: tempToColorHex(tempK), intensity: 0.24 };
}

/**
 * Renderiza un cilindro termodinamico de acero cepillado con camisa de vidrio borosilicato,
 * embolo maquinado con sellos O-ring y pesas apiladas, manometro Bourdon graduado,
 * base termica con serpentin helicoidal y moleculas (He, N2, CO2).
 */
export function renderIdealGasScene(group, state = {}) {
  const params = resolveGasInput(state);
  const gas = computeIdealGasState(params);
  const chamberR = 1.62;
  const maxCylH = 4.9;
  const baseTopY = -2.05;
  const chamberH = volumeToChamberHeight(params.volumeL);
  const maxY = baseTopY + chamberH;
  const thermVis = resolveThermalVisual(params.temperatureK);
  const safetyHex = gas.safetyWarning ? '#ef4444' : gas.pressureAtm > 3.2 ? '#f59e0b' : '#10b981';
  const visibleWeights = clamp(Math.round(gas.pressureAtm * 0.9), 1, 5);

  // Si ya existe una simulacion compatible en group, actualizamos sin teletransportar particulas
  const existing = group.userData?.gasSim;
  if (existing && existing.gasId === params.gasId && existing.count === params.count && existing.pistonGroup) {
    existing.maxY = maxY;
    existing.vRmsMs = gas.vRmsMs;
    existing.pistonGroup.position.y = maxY;
    existing.thermalCoreMat.color.set(thermVis.hex);
    existing.thermalCoreMat.emissive.set(thermVis.hex);
    existing.thermalCoreMat.emissiveIntensity = thermVis.intensity;
    existing.safetyRingMat.color.set(safetyHex);
    existing.safetyRingMat.emissive.set(safetyHex);
    if (existing.gaugeNeedle) {
      const frac = clamp(gas.pressureAtm / 8.0, 0, 1);
      existing.gaugeNeedle.rotation.z = lerp(Math.PI * 0.72, -Math.PI * 0.72, frac);
    }
    if (Array.isArray(existing.weightMeshes)) {
      existing.weightMeshes.forEach((wm, idx) => {
        wm.visible = idx < visibleWeights;
      });
    }
    const targetSpeed = gasSpeedVisual(gas.vRmsMs);
    const pr = existing.particleRadius;
    for (const p of existing.particles) {
      p.y = clamp(p.y, existing.minY + pr, maxY - pr);
      const curSp = Math.hypot(p.vx, p.vy, p.vz) || 1;
      const scale = targetSpeed / curSp;
      p.vx *= scale;
      p.vy *= scale;
      p.vz *= scale;
      p.mesh.position.set(p.x, p.y, p.z);
    }
    return gas;
  }

  clearGroup(group);

  const steelMat = makeBrushedMetalMat('#94a3b8', { roughness: 0.22, metalness: 0.88 });
  const darkSteelMat = makeBrushedMetalMat('#334155', { roughness: 0.34, metalness: 0.78 });
  const chromeMat = makeBrushedMetalMat('#e2e8f0', { roughness: 0.1, metalness: 0.96, clearcoat: 0.8 });
  const brassMat = makeBrushedMetalMat('#d97706', { roughness: 0.24, metalness: 0.86 });
  const oRingMat = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.72, metalness: 0.08 });

  // Base termica inferior con serpentin helicoidal incandescente / escarcha
  const baseSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR + 0.36, chamberR + 0.46, 0.58, 44),
    darkSteelMat,
  );
  baseSkirt.position.y = baseTopY - 0.29;
  group.add(baseSkirt);

  const thermalCoreMat = makeEmissiveGlowMat(thermVis.hex, thermVis.intensity);
  const thermalPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR - 0.04, chamberR - 0.04, 0.07, 40),
    makeBrushedMetalMat('#1e293b', { roughness: 0.4, metalness: 0.7 }),
  );
  thermalPlate.position.y = baseTopY - 0.03;
  group.add(thermalPlate);

  const helicalCoil = new THREE.Mesh(createHelicalThermalCoilGeometry(chamberR - 0.2, 4.4, 0.044), thermalCoreMat);
  helicalCoil.position.y = baseTopY + 0.025;
  group.add(helicalCoil);

  // Camisa de vidrio borosilicato grueso + bridas de acero cepillado + tirantes
  const glassCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR, chamberR, maxCylH, 44, 1, true),
    makeBorosilicateGlassMat('#dbeafe', {
      ior: 1.52,
      transmission: 0.86,
      opacity: 0.9,
      thickness: 0.45,
      roughness: 0.06,
    }),
  );
  glassCyl.position.y = baseTopY + maxCylH * 0.5;
  group.add(glassCyl);

  const topCollar = new THREE.Mesh(new THREE.TorusGeometry(chamberR + 0.06, 0.09, 12, 48), darkSteelMat);
  topCollar.rotation.x = Math.PI / 2;
  topCollar.position.y = baseTopY + maxCylH;
  group.add(topCollar);

  const botCollar = new THREE.Mesh(new THREE.TorusGeometry(chamberR + 0.06, 0.09, 12, 48), darkSteelMat);
  botCollar.rotation.x = Math.PI / 2;
  botCollar.position.y = baseTopY;
  group.add(botCollar);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rx = Math.cos(a) * (chamberR + 0.14);
    const rz = Math.sin(a) * (chamberR + 0.14);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, maxCylH + 0.22, 12), steelMat);
    rod.position.set(rx, baseTopY + maxCylH * 0.5, rz);
    group.add(rod);

    const nutTop = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.08, 6), brassMat);
    nutTop.position.set(rx, baseTopY + maxCylH + 0.09, rz);
    group.add(nutTop);
  }

  // Marcas de volumen en el vidrio
  const tickMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.65 });
  for (const vl of [10, 20, 30, 40, 50]) {
    const ty = baseTopY + volumeToChamberHeight(vl);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.01), tickMat);
    tick.position.set(-chamberR * 0.42, ty, chamberR * 0.91);
    group.add(tick);
  }

  // Embolo metalico maquinado con doble anillo O-ring negro, vastago cromado y pesas apiladas
  const pistonGroup = new THREE.Group();
  pistonGroup.position.y = maxY;
  const pistonDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR - 0.04, chamberR - 0.04, 0.36, 44),
    steelMat,
  );
  pistonDisc.position.y = 0.18;
  pistonGroup.add(pistonDisc);

  for (const gy of [0.09, 0.27]) {
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(chamberR - 0.04, 0.038, 10, 44), oRingMat);
    gasket.rotation.x = Math.PI / 2;
    gasket.position.y = gy;
    pistonGroup.add(gasket);
  }

  const safetyRingMat = makeEmissiveGlowMat(safetyHex, 1.15);
  const safetyRing = new THREE.Mesh(new THREE.TorusGeometry(chamberR - 0.02, 0.026, 10, 44), safetyRingMat);
  safetyRing.rotation.x = Math.PI / 2;
  safetyRing.position.y = 0.36;
  pistonGroup.add(safetyRing);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.75, 20), chromeMat);
  shaft.position.y = 1.72;
  pistonGroup.add(shaft);

  const weightPlatform = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.14, 32), darkSteelMat);
  weightPlatform.position.y = 3.12;
  pistonGroup.add(weightPlatform);

  // Pesas metalicas apiladas arriba segun presion
  const weightMeshes = [];
  for (let w = 0; w < 5; w++) {
    const wDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58 - w * 0.03, 0.60 - w * 0.03, 0.16, 28),
      w % 2 === 0 ? brassMat : steelMat,
    );
    wDisc.position.y = 3.27 + w * 0.17;
    wDisc.visible = w < visibleWeights;
    pistonGroup.add(wDisc);
    weightMeshes.push(wDisc);
  }
  group.add(pistonGroup);

  // Manometro analogico tipo Bourdon con caratula circular graduada y aguja roja
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(chamberR + 0.92, baseTopY + 1.05, 0.2);

  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.92, 14), brassMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(-0.46, 0, 0);
  gaugeGroup.add(pipe);

  const fitting = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 6), brassMat);
  fitting.rotation.z = Math.PI / 2;
  fitting.position.set(-0.82, 0, 0);
  gaugeGroup.add(fitting);

  const dialCase = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.18, 36), steelMat);
  dialCase.rotation.x = Math.PI / 2;
  gaugeGroup.add(dialCase);

  const dialTex = createBourdonDialTexture();
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 36),
    new THREE.MeshBasicMaterial({ map: dialTex, color: dialTex ? '#ffffff' : '#0f172a' }),
  );
  dialFace.position.z = 0.092;
  gaugeGroup.add(dialFace);

  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.036, 12, 36), brassMat);
  dialRim.position.z = 0.092;
  gaugeGroup.add(dialRim);

  const gaugeNeedle = new THREE.Group();
  gaugeNeedle.position.z = 0.104;
  const nBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.34, 0.014),
    makeEmissiveGlowMat('#ef4444', 0.95),
  );
  nBlade.position.y = 0.13;
  const nHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.024, 14), darkSteelMat);
  nHub.rotation.x = Math.PI / 2;
  gaugeNeedle.add(nBlade, nHub);
  const pFrac = clamp(gas.pressureAtm / 8.0, 0, 1);
  gaugeNeedle.rotation.z = lerp(Math.PI * 0.72, -Math.PI * 0.72, pFrac);
  gaugeGroup.add(gaugeNeedle);

  const dialGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 32),
    makeBorosilicateGlassMat('#ffffff', { transmission: 0.92, opacity: 0.4, roughness: 0.04 }),
  );
  dialGlass.position.z = 0.118;
  gaugeGroup.add(dialGlass);
  group.add(gaugeGroup);

  // Moleculas de gas animables (He esfera noble, N2 diatomica azul, CO2 triatomica lineal O=C=O)
  const particleRadius = 0.095 * gas.gas.radiusScale;
  const sharedMol = {
    heGeo: new THREE.SphereGeometry(particleRadius, 14, 14),
    heMat: makeGlossMat(gas.gas.colorHex, { emissive: gas.gas.colorHex, emissiveIntensity: 0.36, roughness: 0.14 }),
    atomGeo: new THREE.SphereGeometry(particleRadius * 0.76, 12, 12),
    nMat: makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.34, roughness: 0.16 }),
    cGeo: new THREE.SphereGeometry(particleRadius * 0.74, 12, 12),
    cMat: makeGlossMat('#334155', { emissive: '#1e293b', emissiveIntensity: 0.2, roughness: 0.24 }),
    oGeo: new THREE.SphereGeometry(particleRadius * 0.68, 12, 12),
    oMat: makeGlossMat('#ef4444', { emissive: '#b91c1c', emissiveIntensity: 0.32, roughness: 0.16 }),
    bondGeo: new THREE.CylinderGeometry(particleRadius * 0.28, particleRadius * 0.28, particleRadius * 1.15, 8),
    co2BondGeo: new THREE.CylinderGeometry(particleRadius * 0.24, particleRadius * 0.24, particleRadius * 1.0, 8),
    bondMat: steelMat,
  };

  const rand = seededRandom(409 + params.gasId.charCodeAt(0) * 13);
  const targetSpeed = gasSpeedVisual(gas.vRmsMs);
  const particles = [];
  const innerWallR = chamberR - particleRadius * 1.65 - 0.06;

  for (let i = 0; i < params.count; i++) {
    const rad = Math.sqrt(rand()) * innerWallR;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = lerp(baseTopY + particleRadius + 0.12, maxY - particleRadius - 0.10, rand());

    const dir = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
    if (dir.lengthSq() < 1e-4) dir.set(1, 0.3, -0.5);
    dir.normalize().multiplyScalar(targetSpeed * lerp(0.76, 1.24, rand()));

    const mesh = buildGasMoleculeMesh(params.gasId, particleRadius, sharedMol);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    group.add(mesh);
    particles.push({
      mesh,
      x,
      y,
      z,
      vx: dir.x,
      vy: dir.y,
      vz: dir.z,
      rx: (rand() - 0.5) * 3.2,
      ry: (rand() - 0.5) * 3.2,
      rz: (rand() - 0.5) * 3.2,
    });
  }

  enableGroupShadows(group);
  group.userData.gasSim = {
    particles,
    radius: chamberR - 0.08,
    particleRadius: particleRadius * (params.gasId === 'CO2' ? 1.55 : params.gasId === 'N2' ? 1.25 : 1.0),
    minY: baseTopY + 0.08,
    maxY,
    baseTopY,
    pistonGroup,
    weightMeshes,
    gaugeNeedle,
    thermalCoreMat,
    safetyRingMat,
    gasId: params.gasId,
    count: params.count,
    vRmsMs: gas.vRmsMs,
  };
  return gas;
}

/**
 * Avanza elasticamente las particulas del gas ideal dentro del cilindro en cada frame.
 */
export function updateGasParticles(group, dt = 0.016, state = null) {
  const sim = group?.userData?.gasSim;
  if (!sim || !Array.isArray(sim.particles)) return;
  const safeDt = clamp(numOr(dt, 0.016), 0, 0.05);
  if (safeDt <= 0) return;

  if (state && typeof state === 'object') {
    const params = resolveGasInput({
      gasId: state.gasId ?? sim.gasId,
      moles: state.moles ?? 1.0,
      temperatureK: state.temperatureK ?? 300,
      volumeL: state.volumeL ?? 24.6,
      particleCount: sim.count,
    });
    const gas = computeIdealGasState(params);
    const nextMaxY = sim.baseTopY + volumeToChamberHeight(params.volumeL);
    sim.maxY = nextMaxY;
    if (sim.pistonGroup) {
      sim.pistonGroup.position.y = nextMaxY;
    }
    if (sim.gaugeNeedle) {
      const frac = clamp(gas.pressureAtm / 8.0, 0, 1);
      sim.gaugeNeedle.rotation.z = lerp(Math.PI * 0.72, -Math.PI * 0.72, frac);
    }
    if (Array.isArray(sim.weightMeshes)) {
      const visibleWeights = clamp(Math.round(gas.pressureAtm * 0.9), 1, 5);
      sim.weightMeshes.forEach((wm, idx) => {
        wm.visible = idx < visibleWeights;
      });
    }
    const targetSpeed = gasSpeedVisual(gas.vRmsMs);
    if (Math.abs(gas.vRmsMs - sim.vRmsMs) > 0.5) {
      const ratio = targetSpeed / Math.max(0.1, gasSpeedVisual(sim.vRmsMs));
      for (const p of sim.particles) {
        p.vx *= ratio;
        p.vy *= ratio;
        p.vz *= ratio;
      }
      sim.vRmsMs = gas.vRmsMs;
    }
  }

  const pr = sim.particleRadius;
  const maxR = Math.max(0.12, sim.radius - pr);
  const floorY = sim.minY + pr;
  const ceilY = Math.max(floorY + 0.08, sim.maxY - pr);

  for (const p of sim.particles) {
    p.x += p.vx * safeDt;
    p.y += p.vy * safeDt;
    p.z += p.vz * safeDt;

    if (p.y < floorY) {
      p.y = floorY;
      p.vy = Math.abs(p.vy);
    } else if (p.y > ceilY) {
      p.y = ceilY;
      p.vy = -Math.abs(p.vy);
    }

    const rXZ = Math.hypot(p.x, p.z);
    if (rXZ > maxR && rXZ > 1e-6) {
      const nx = p.x / rXZ;
      const nz = p.z / rXZ;
      p.x = nx * maxR;
      p.z = nz * maxR;
      const dot = p.vx * nx + p.vz * nz;
      if (dot > 0) {
        p.vx -= 2 * dot * nx;
        p.vz -= 2 * dot * nz;
      }
    }

    p.mesh.position.set(p.x, p.y, p.z);
    if (p.rx !== undefined) {
      p.mesh.rotation.x += p.rx * safeDt;
      p.mesh.rotation.y += p.ry * safeDt;
      p.mesh.rotation.z += p.rz * safeDt;
    }
  }
}

/**
 * Mini-grafico 2D de la isoterma de Boyle P (atm) vs V (L) con punto activo.
 */
export function drawGasIsothermPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const params = resolveGasInput(state);
  const gas = computeIdealGasState(params);
  const curve = buildIsothermCurve({
    moles: params.moles,
    temperatureK: params.temperatureK,
    minVolL: 5,
    maxVolL: 50,
    steps: 44,
  });

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 28;
  const padR = 10;
  const padT = 13;
  const padB = 15;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const pMax = Math.max(6, Math.min(18, Math.ceil(Math.max(gas.pressureAtm * 1.28, 6))));

  const toX = (v) => padL + clamp((v - 5) / 45, 0, 1) * pw;
  const toY = (p) => padT + (1 - clamp(p / pMax, 0, 1)) * ph;

  // Linea de alerta de sobrepresion (4.5 atm)
  if (4.5 <= pMax) {
    const wy = toY(4.5);
    plotCtx.setLineDash([3, 3]);
    plotCtx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    plotCtx.lineWidth = 1;
    plotCtx.beginPath();
    plotCtx.moveTo(padL, wy);
    plotCtx.lineTo(w - padR, wy);
    plotCtx.stroke();
    plotCtx.setLineDash([]);
  }

  // Isoterma de referencia 300 K
  if (Math.abs(params.temperatureK - 300) > 25) {
    const refCurve = buildIsothermCurve({ moles: params.moles, temperatureK: 300, minVolL: 5, maxVolL: 50, steps: 36 });
    plotCtx.setLineDash([3, 3]);
    plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    plotCtx.lineWidth = 1;
    plotCtx.beginPath();
    refCurve.forEach((pt, i) => {
      const x = toX(pt.volumeL);
      const y = toY(pt.pressureAtm);
      if (i === 0) plotCtx.moveTo(x, y);
      else plotCtx.lineTo(x, y);
    });
    plotCtx.stroke();
    plotCtx.setLineDash([]);
  }

  // Curva isoterma activa
  const curveColor = tempToColorHex(params.temperatureK);
  plotCtx.strokeStyle = curveColor;
  plotCtx.lineWidth = 2;
  plotCtx.beginPath();
  curve.forEach((pt, i) => {
    const x = toX(pt.volumeL);
    const y = toY(pt.pressureAtm);
    if (i === 0) plotCtx.moveTo(x, y);
    else plotCtx.lineTo(x, y);
  });
  plotCtx.stroke();

  // Punto vivo + lineas guia
  const px = toX(gas.volumeL);
  const py = toY(gas.pressureAtm);
  plotCtx.setLineDash([2, 2]);
  plotCtx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  plotCtx.lineWidth = 1;
  plotCtx.beginPath();
  plotCtx.moveTo(px, padT + ph);
  plotCtx.lineTo(px, py);
  plotCtx.lineTo(padL, py);
  plotCtx.stroke();
  plotCtx.setLineDash([]);

  plotCtx.fillStyle = hexToRgba(curveColor, 0.34);
  plotCtx.beginPath();
  plotCtx.arc(px, py, 7, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.fillStyle = '#f8fafc';
  plotCtx.strokeStyle = curveColor;
  plotCtx.lineWidth = 1.6;
  plotCtx.beginPath();
  plotCtx.arc(px, py, 3.2, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.stroke();

  plotCtx.font = PLOT_FONT_SM;
  plotCtx.textAlign = 'right';
  plotCtx.textBaseline = 'middle';
  plotCtx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  plotCtx.fillText(`${pMax}`, padL - 4, padT + 3);
  plotCtx.fillText('0', padL - 4, padT + ph - 2);

  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'bottom';
  plotCtx.fillStyle = 'rgba(148, 163, 184, 0.75)';
  plotCtx.fillText('5 L', padL, h - 2);
  plotCtx.textAlign = 'right';
  plotCtx.fillText('50 L', w - padR, h - 2);

  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(`P=${gas.pressureAtm.toFixed(2)} atm · T=${params.temperatureK.toFixed(0)}K`, padL, 2);
}

// ─── 4. Movimiento Parabolico y Vectores 3D ──────────────────────────────────

function resolveProjectileInput(state = {}) {
  const rawWorld = String(state.projWorld ?? state.worldId ?? '').trim().toUpperCase();
  const worldGravity = GRAVITY_WORLDS[rawWorld]?.g;
  const gravity = Math.max(0.1, numOr(state.gravity, worldGravity ?? 9.81));
  const worldKey = GRAVITY_WORLDS[rawWorld]
    ? rawWorld
    : gravity < 2.2
      ? 'LUNA'
      : gravity < 5.0
        ? 'MARTE'
        : 'TIERRA';
  const v0 = Math.max(0, numOr(state.v0, 18));
  const angleDeg = clamp(numOr(state.angleDeg, 45), 0, 90);
  const y0 = Math.max(0, numOr(state.y0, 0));
  const massKg = Math.max(0.05, numOr(state.massKg, 1.0));
  const targetDistanceM = Math.max(1, numOr(state.targetDistanceM, 28));
  const targetToleranceM = Math.max(0.2, numOr(state.targetToleranceM, 1.8));
  const params = { v0, angleDeg, gravity, y0, massKg, targetDistanceM, targetToleranceM };
  const metrics = computeProjectileMetrics(params);

  let t;
  if (state.t !== undefined || state.timeS !== undefined) {
    t = clamp(numOr(state.t ?? state.timeS, 0), 0, metrics.flightTimeS);
  } else if (state.progress !== undefined) {
    t = clamp(numOr(state.progress, 0), 0, 1) * metrics.flightTimeS;
  } else {
    t = metrics.flightTimeS * 0.36;
  }
  return { worldKey, params, metrics, t };
}

function buildCleanVectorArrow3D(origin, dir, length, hex) {
  const ag = new THREE.Group();
  ag.position.copy(origin);
  if (length <= 0.06) {
    ag.visible = false;
    return ag;
  }
  const normDir = dir.clone().normalize();
  const headLen = clamp(length * 0.28, 0.14, 0.34);
  const shaftLen = Math.max(0.02, length - headLen);
  const mat = makeEmissiveGlowMat(hex, 1.18);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, shaftLen, 12), mat);
  shaft.position.y = shaftLen * 0.5;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.088, headLen, 14), mat);
  head.position.y = shaftLen + headLen * 0.5;
  shaft.userData.noShadow = true;
  head.userData.noShadow = true;
  ag.add(shaft, head);
  ag.quaternion.setFromUnitVectors(UP_VEC, normDir);
  return ag;
}

/**
 * Renderiza suelo planetario texturizado (Tierra, Luna con crateres 3D, Marte),
 * canon mecanico sobre curena de acero cepillado con transportador de laton,
 * arco parabolico, diana concentrica con halo esmeralda y 2 vectores 3D (vx, vy).
 */
export function renderProjectileScene(group, state = {}) {
  clearGroup(group);
  const { worldKey, params, metrics, t } = resolveProjectileInput(state);
  const sample = sampleProjectileAt(t, params);
  const trajectory = buildProjectileTrajectory(params, 56);

  const spanM = Math.max(36, params.targetDistanceM + 6, Math.min(metrics.rangeM + 5, 95));
  const scale = spanM <= 48 ? 0.25 : 12.0 / spanM;
  const xOrigin = -5.6;
  const yGround = -1.65;
  const toWorld = (xm, ym, z = 0) => new THREE.Vector3(xOrigin + xm * scale, yGround + ym * scale, z);

  const steelMat = makeBrushedMetalMat('#94a3b8', { roughness: 0.24, metalness: 0.88 });
  const darkSteelMat = makeBrushedMetalMat('#334155', { roughness: 0.34, metalness: 0.78 });
  const brassMat = makeBrushedMetalMat('#d97706', { roughness: 0.24, metalness: 0.86 });

  // Suelo planetario texturizado con getPlanetTexture(worldKey)
  const planetTex = getPlanetTexture(worldKey);
  const floorLen = (spanM + 8) * scale;
  const groundTint = worldKey === 'LUNA' ? '#cbd5e1' : worldKey === 'MARTE' ? '#f59e0b' : '#93c5fd';
  const groundMat = new THREE.MeshStandardMaterial({
    map: planetTex || null,
    color: planetTex ? '#ffffff' : groundTint,
    roughness: worldKey === 'LUNA' ? 0.92 : worldKey === 'MARTE' ? 0.86 : 0.76,
    metalness: 0.06,
  });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(floorLen, 0.28, 4.2), groundMat);
  ground.position.set(xOrigin + (spanM * 0.5) * scale, yGround - 0.14, 0);
  group.add(ground);

  // Relieves planetarios caracteristicos (crateres 3D en Luna, rocas oxidadas en Marte)
  const terrainRand = seededRandom(worldKey.charCodeAt(0) * 89 + 17);
  if (worldKey === 'LUNA') {
    const craterRimMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.94, metalness: 0.04 });
    const craterPitMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.96, metalness: 0.02 });
    for (let c = 0; c < 11; c++) {
      const cx = xOrigin + lerp(1.6, spanM - 1.5, terrainRand()) * scale;
      const cz = (terrainRand() > 0.5 ? 1 : -1) * lerp(0.75, 1.65, terrainRand());
      const cr = lerp(0.16, 0.42, terrainRand());
      const rim = new THREE.Mesh(new THREE.TorusGeometry(cr, cr * 0.18, 10, 24), craterRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1, 1, 0.42);
      rim.position.set(cx, yGround + cr * 0.04, cz);
      const pit = new THREE.Mesh(new THREE.CircleGeometry(cr * 0.86, 20), craterPitMat);
      pit.rotation.x = -Math.PI / 2;
      pit.position.set(cx, yGround + 0.006, cz);
      group.add(rim, pit);
    }
  } else if (worldKey === 'MARTE') {
    const rockMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.9, metalness: 0.06 });
    for (let r = 0; r < 10; r++) {
      const rx = xOrigin + lerp(1.8, spanM - 1.5, terrainRand()) * scale;
      const rz = (terrainRand() > 0.5 ? 1 : -1) * lerp(0.8, 1.72, terrainRand());
      const rs = lerp(0.1, 0.24, terrainRand());
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
      rock.scale.set(1.3, 0.55, 1.0);
      rock.position.set(rx, yGround + rs * 0.22, rz);
      rock.rotation.y = terrainRand() * Math.PI;
      group.add(rock);
    }
  }

  // Marcas de distancia cada 5 m
  const tickStep = 5;
  const tickMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.72 });
  for (let m = 0; m <= spanM; m += tickStep) {
    const isMajor = m % 10 === 0;
    const tx = xOrigin + m * scale;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.055 : 0.032, 0.015, isMajor ? 2.8 : 1.5),
      tickMat,
    );
    tick.position.set(tx, yGround + 0.009, 0);
    group.add(tick);
    if (isMajor && m <= 80) {
      const lbl = makeLabelSprite(`${m}m`, { color: '#e2e8f0', fontSize: 22, heightWorld: 0.26 });
      if (lbl) {
        lbl.position.set(tx, yGround - 0.38, 1.55);
        group.add(lbl);
      }
    }
  }

  // Torre opcional si y0 > 0
  if (params.y0 > 0.05) {
    const towerH = params.y0 * scale;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.68, towerH, 0.9), darkSteelMat);
    tower.position.set(xOrigin, yGround + towerH * 0.5, 0);
    group.add(tower);
  }

  // Canon / Lanzador mecanico de laboratorio sobre curena de acero cepillado con transportador en laton
  const launchPos = toWorld(0, params.y0, 0);
  const carriageGroup = new THREE.Group();
  carriageGroup.position.set(launchPos.x, launchPos.y, 0);

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.10, 0.62), darkSteelMat);
  basePlate.position.y = 0.05;
  carriageGroup.add(basePlate);

  // Mejillas laterales de la curena de acero cepillado
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.065), steelMat);
    cheek.position.set(-0.04, 0.24, side * 0.22);
    carriageGroup.add(cheek);
  }

  // Eje de munon + transportador angular graduado en laton (0..90 grados)
  const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 16), brassMat);
  trunnion.rotation.x = Math.PI / 2;
  trunnion.position.set(0, 0.34, 0);
  carriageGroup.add(trunnion);

  const protractorArc = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.52, 28, 1, 0, Math.PI * 0.5),
    brassMat,
  );
  protractorArc.material.side = THREE.DoubleSide;
  protractorArc.position.set(0, 0.34, 0.265);
  carriageGroup.add(protractorArc);

  for (let deg = 0; deg <= 90; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 45 === 0;
    const mark = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.11 : 0.06, 0.018, 0.014),
      new THREE.MeshBasicMaterial({ color: '#0f172a' }),
    );
    mark.position.set(Math.cos(rad) * 0.45, 0.34 + Math.sin(rad) * 0.45, 0.275);
    mark.rotation.z = rad;
    carriageGroup.add(mark);
  }
  group.add(carriageGroup);

  const cannonPivot = new THREE.Group();
  cannonPivot.position.set(launchPos.x, launchPos.y + 0.34, 0);
  cannonPivot.rotation.z = (params.angleDeg * Math.PI) / 180;

  const breech = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16), darkSteelMat);
  breech.position.x = -0.14;
  cannonPivot.add(breech);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.16, 1.24, 22), steelMat);
  barrel.rotation.z = -Math.PI / 2;
  barrel.position.x = 0.48;
  cannonPivot.add(barrel);

  const barrelBand = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 10, 22), brassMat);
  barrelBand.rotation.y = Math.PI / 2;
  barrelBand.position.x = 0.45;
  cannonPivot.add(barrelBand);

  const muzzle = new THREE.Mesh(
    new THREE.TorusGeometry(0.112, 0.024, 10, 22),
    makeEmissiveGlowMat('#38bdf8', 1.25),
  );
  muzzle.rotation.y = Math.PI / 2;
  muzzle.position.x = 1.1;
  cannonPivot.add(muzzle);
  group.add(cannonPivot);

  // Arco punteado de la trayectoria completa
  const arcPoints = trajectory.map((pt) => toWorld(pt.x, pt.y, 0));
  const arcLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(arcPoints),
    new THREE.LineDashedMaterial({
      color: metrics.hitsTarget ? '#34d399' : '#7dd3fc',
      dashSize: 0.22,
      gapSize: 0.14,
      transparent: true,
      opacity: 0.88,
    }),
  );
  arcLine.computeLineDistances();
  group.add(arcLine);

  // Plataforma diana concentrica con halo esmeralda si hitsTarget
  const targetHex = metrics.hitsTarget ? '#10b981' : '#f59e0b';
  const targetR = Math.max(0.36, params.targetToleranceM * scale);
  const targetPos = toWorld(params.targetDistanceM, 0, 0);

  const targetPad = new THREE.Mesh(
    new THREE.CylinderGeometry(targetR * 1.06, targetR * 1.14, 0.06, 36),
    darkSteelMat,
  );
  targetPad.position.set(targetPos.x, yGround + 0.03, 0);
  group.add(targetPad);

  const targetOuter = new THREE.Mesh(
    new THREE.RingGeometry(targetR * 0.66, targetR, 36),
    makeEmissiveGlowMat(targetHex, metrics.hitsTarget ? 1.25 : 0.75, { side: THREE.DoubleSide }),
  );
  targetOuter.rotation.x = -Math.PI / 2;
  targetOuter.position.set(targetPos.x, yGround + 0.064, 0);
  group.add(targetOuter);

  const targetMid = new THREE.Mesh(
    new THREE.RingGeometry(targetR * 0.36, targetR * 0.66, 36),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, side: THREE.DoubleSide }),
  );
  targetMid.rotation.x = -Math.PI / 2;
  targetMid.position.set(targetPos.x, yGround + 0.066, 0);
  group.add(targetMid);

  const targetCore = new THREE.Mesh(
    new THREE.CircleGeometry(targetR * 0.36, 32),
    makeEmissiveGlowMat(targetHex, metrics.hitsTarget ? 1.55 : 0.95, { side: THREE.DoubleSide }),
  );
  targetCore.rotation.x = -Math.PI / 2;
  targetCore.position.set(targetPos.x, yGround + 0.068, 0);
  group.add(targetCore);

  if (metrics.hitsTarget) {
    const emeraldHalo = new THREE.Mesh(
      new THREE.TorusGeometry(targetR * 1.18, 0.042, 12, 44),
      makeEmissiveGlowMat('#10b981', 1.65),
    );
    emeraldHalo.rotation.x = Math.PI / 2;
    emeraldHalo.position.set(targetPos.x, yGround + 0.14, 0);
    group.add(emeraldHalo);
  }

  // Marca de impacto estimado
  const landPos = toWorld(metrics.rangeM, 0, 0);
  const impactDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16),
    makeEmissiveGlowMat(metrics.hitsTarget ? '#34d399' : '#fb7185', 1.15),
  );
  impactDot.position.set(landPos.x, yGround + 0.04, 0);
  group.add(impactDot);

  // Esfera proyectil en vuelo y linea de proyeccion vertical
  const ballPos = toWorld(sample.x, sample.y, 0);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 24),
    makeBrushedMetalMat('#f8fafc', { roughness: 0.14, metalness: 0.82, clearcoat: 0.9 }),
  );
  ball.position.copy(ballPos);
  group.add(ball);

  if (sample.y > 0.1) {
    const dropPts = [ballPos, new THREE.Vector3(ballPos.x, yGround + 0.02, 0)];
    const dropLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(dropPts),
      new THREE.LineDashedMaterial({ color: '#94a3b8', dashSize: 0.12, gapSize: 0.12, transparent: true, opacity: 0.45 }),
    );
    dropLine.computeLineDistances();
    group.add(dropLine);
  }

  // 2 flechas vectoriales 3D limpias sobre el proyectil: vx (cian constante) y vy (ambar vertical)
  const vScale = 0.088;
  const vxLen = Math.abs(sample.vx) * vScale;
  const vxArrow = buildCleanVectorArrow3D(
    ballPos,
    new THREE.Vector3(sample.vx >= 0 ? 1 : -1, 0, 0),
    vxLen,
    '#22d3ee',
  );
  group.add(vxArrow);

  const vyLen = Math.abs(sample.vy) * vScale;
  const vyArrow = buildCleanVectorArrow3D(
    ballPos,
    new THREE.Vector3(0, sample.vy >= 0 ? 1 : -1, 0),
    vyLen,
    '#f59e0b',
  );
  group.add(vyArrow);

  if (vxArrow.visible) {
    const lblVx = makeLabelSprite('vx', { color: '#22d3ee', fontSize: 24, heightWorld: 0.28 });
    if (lblVx) {
      lblVx.position.set(ballPos.x + (sample.vx >= 0 ? 1 : -1) * (vxLen + 0.28), ballPos.y + 0.06, 0.18);
      group.add(lblVx);
    }
  }
  if (vyArrow.visible) {
    const lblVy = makeLabelSprite('vy', { color: '#f59e0b', fontSize: 24, heightWorld: 0.28 });
    if (lblVy) {
      lblVy.position.set(ballPos.x + 0.30, ballPos.y + (sample.vy >= 0 ? 1 : -1) * (vyLen + 0.20), 0.18);
      group.add(lblVy);
    }
  }

  enableGroupShadows(group);
  group.userData.projectile = { params, metrics, sample, trajectory, ball, vxArrow, vyArrow };
  return { metrics, sample, trajectory };
}

/**
 * Mini-grafico 2D estilo PhET con barras horizontales vivas de Ec, Ep y Em constante.
 */
export function drawProjectileEnergyPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const { params, metrics, t } = resolveProjectileInput(state);
  const sample = sampleProjectileAt(t, params);
  const maxE = Math.max(1e-3, metrics.totalEnergyJ);

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 28;
  const padR = 44;
  const barWMax = w - padL - padR;
  const rows = [
    { label: 'Ec', val: sample.kineticEnergyJ, color: '#22d3ee', y: 18 },
    { label: 'Ep', val: sample.potentialEnergyJ, color: '#f59e0b', y: 38 },
    { label: 'Em', val: sample.totalEnergyJ, color: '#34d399', y: 58 },
  ];

  // Encabezado compacto
  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(`Energía · t=${sample.t.toFixed(2)}s`, 8, 3);
  plotCtx.textAlign = 'right';
  plotCtx.fillStyle = metrics.hitsTarget ? '#4ade80' : '#f59e0b';
  plotCtx.fillText(metrics.hitsTarget ? 'IMPACTO' : `R=${metrics.rangeM.toFixed(1)}m`, w - 8, 3);

  // Marca vertical de Em constante
  const maxX = padL + barWMax;
  plotCtx.setLineDash([2, 2]);
  plotCtx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  plotCtx.lineWidth = 1;
  plotCtx.beginPath();
  plotCtx.moveTo(maxX, 16);
  plotCtx.lineTo(maxX, 74);
  plotCtx.stroke();
  plotCtx.setLineDash([]);

  for (const row of rows) {
    const bw = clamp(row.val / maxE, 0, 1) * barWMax;
    plotCtx.font = PLOT_FONT;
    plotCtx.textAlign = 'left';
    plotCtx.textBaseline = 'middle';
    plotCtx.fillStyle = row.color;
    plotCtx.fillText(row.label, 8, row.y + 6);

    plotCtx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    drawRoundedRect(plotCtx, padL, row.y, barWMax, 12, 4);
    plotCtx.fill();

    if (bw > 1) {
      plotCtx.fillStyle = row.color;
      drawRoundedRect(plotCtx, padL, row.y, Math.max(4, bw), 12, 4);
      plotCtx.fill();
    }

    plotCtx.font = PLOT_FONT_SM;
    plotCtx.textAlign = 'right';
    plotCtx.fillStyle = '#e2e8f0';
    plotCtx.fillText(`${row.val.toFixed(1)}J`, w - 7, row.y + 6);
  }
}

// ─── 5. Optica Geometrica, Ley de Snell y Fibra Optica ───────────────────────

function resolveSnellInput(state = {}) {
  const n1 = Math.max(1.0, numOr(state.n1, OPTICAL_MEDIA.AIRE.n));
  const n2 = Math.max(1.0, numOr(state.n2, OPTICAL_MEDIA.VIDRIO.n));
  const incidentDeg = clamp(numOr(state.incidentDeg, 35), 0, 89.9);
  const laserNm = clamp(numOr(state.laserNm, 532), 380, 780);
  const pulsePhase = ((numOr(state.pulsePhase, 0.42) % 1) + 1) % 1;
  return { n1, n2, incidentDeg, laserNm, pulsePhase };
}

function findMediaStyle(n) {
  let best = OPTICAL_MEDIA.VIDRIO;
  let bestDist = Infinity;
  for (const m of Object.values(OPTICAL_MEDIA)) {
    const d = Math.abs(m.n - n);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  return best;
}

function buildLaserBeam(origin, end, radius, hex, opacity) {
  const bg = new THREE.Group();
  // Nucleo blanco-caliente con alta emision para activar UnrealBloomPass
  const coreCol = new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.58);
  const coreMat = makeEmissiveGlowMat(coreCol, 1.95 * clamp(opacity, 0.25, 1.0), {
    transparent: opacity < 0.99,
    opacity: clamp(opacity * 1.05, 0.12, 1.0),
    depthWrite: false,
  });
  const core = makeCylinderBetween(origin, end, radius * 0.68, radius * 0.68, coreMat, 14);
  if (core) {
    core.userData.noShadow = true;
    bg.add(core);
  }

  // Vaina exterior suave aditiva
  const sheathMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex),
    transparent: true,
    opacity: opacity * 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sheath = makeCylinderBetween(origin, end, radius * 2.4, radius * 2.4, sheathMat, 14);
  if (sheath) {
    sheath.userData.noShadow = true;
    bg.add(sheath);
  }
  return bg;
}

function buildOpticalFiberCutaway({ length = 3.6, coreR = 0.22, cladR = 0.38, nCore = 1.52, nClad = 1.333 }) {
  const fg = new THREE.Group();
  const collarMat = makeBrushedMetalMat('#334155', { roughness: 0.3, metalness: 0.85 });

  // Corte longitudinal del revestimiento (cladding)
  const cladGeo = new THREE.CylinderGeometry(cladR, cladR, length, 28, 1, true, Math.PI, Math.PI);
  cladGeo.rotateZ(-Math.PI / 2);
  const cladMesh = new THREE.Mesh(
    cladGeo,
    makeBorosilicateGlassMat('#38bdf8', {
      ior: clamp(nClad, 1.0, 2.417),
      transmission: 0.78,
      opacity: 0.56,
      thickness: 0.24,
    }),
  );
  fg.add(cladMesh);

  // Corte longitudinal del nucleo optico (core)
  const coreGeo = new THREE.CylinderGeometry(coreR, coreR, length * 1.01, 24, 1, false, Math.PI, Math.PI);
  coreGeo.rotateZ(-Math.PI / 2);
  const coreMesh = new THREE.Mesh(
    coreGeo,
    makeBorosilicateGlassMat('#f0f9ff', {
      ior: clamp(nCore, 1.0, 2.417),
      transmission: 0.86,
      opacity: 0.74,
      thickness: 0.35,
    }),
  );
  fg.add(coreMesh);

  // Collares de cubierta protectora en los extremos
  for (const sx of [-length * 0.48, length * 0.48]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(cladR + 0.025, 0.04, 10, 28, Math.PI), collarMat);
    collar.rotation.y = Math.PI / 2;
    collar.position.x = sx;
    fg.add(collar);
  }
  return fg;
}

function buildAngleArc(radius, startRad, endRad, hex, opacity = 0.65) {
  const pts = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const a = lerp(startRad, endRad, i / segs);
    pts.push(new THREE.Vector3(Math.sin(a) * radius, Math.cos(a) * radius, 0.04));
  }
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity }),
  );
}

/**
 * Renderiza banco optico con anillo transportador graduado 360 grados,
 * bloque dielectrico refractivo con IOR fisico real (snell.n2), modulo diodo laser anodizado
 * con aletas disipadoras, haces doble capa y corte longitudinal de fibra optica.
 */
export function renderSnellOpticsScene(group, state = {}) {
  clearGroup(group);
  const params = resolveSnellInput(state);
  const snell = computeSnellRefraction(params);
  const media1 = findMediaStyle(params.n1);
  const media2 = findMediaStyle(params.n2);
  const beamHex = snell.laserColorHex || wavelengthToHex(params.laserNm);

  const blockW = 8.4;
  const blockH = 3.1;
  const blockD = 2.6;

  const steelMat = makeBrushedMetalMat('#94a3b8', { roughness: 0.24, metalness: 0.88 });
  const anodizedMat = makeBrushedMetalMat('#1e293b', { roughness: 0.34, metalness: 0.82 });
  const aluFinMat = makeBrushedMetalMat('#cbd5e1', { roughness: 0.2, metalness: 0.92 });
  const brassMat = makeBrushedMetalMat('#d97706', { roughness: 0.24, metalness: 0.88 });

  // Banco optico: riel base inferior y anillo transportador graduado de 360 grados
  const benchRail = new THREE.Mesh(new THREE.BoxGeometry(blockW + 1.2, 0.24, blockD + 0.7), anodizedMat);
  benchRail.position.y = -blockH - 0.14;
  group.add(benchRail);

  const ringR = 2.86;
  const protractorRing = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.055, 12, 72), steelMat);
  protractorRing.position.z = -0.24;
  group.add(protractorRing);

  const tickMajorMat = makeBrushedMetalMat('#e2e8f0', { roughness: 0.2, metalness: 0.85 });
  const tickMinorMat = makeBrushedMetalMat('#64748b', { roughness: 0.3, metalness: 0.78 });
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 45 === 0;
    const tLen = isMajor ? 0.26 : 0.14;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.036 : 0.02, tLen, 0.035),
      isMajor ? tickMajorMat : tickMinorMat,
    );
    const rPos = ringR - tLen * 0.5 - 0.04;
    tick.position.set(Math.sin(rad) * rPos, Math.cos(rad) * rPos, -0.22);
    tick.rotation.z = -rad;
    group.add(tick);
  }

  // Medio 1 superior con refraccion fisica real si no es aire
  if (params.n1 > 1.05) {
    const topBlock = new THREE.Mesh(
      new THREE.BoxGeometry(blockW, blockH, blockD),
      makeBorosilicateGlassMat(media1.colorHex, {
        ior: snell.n1,
        transmission: 0.82,
        opacity: clamp(media1.opacity + 0.42, 0.55, 0.88),
        thickness: 0.65,
        roughness: 0.05,
      }),
    );
    topBlock.position.y = blockH * 0.5;
    group.add(topBlock);

    const topEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(blockW, blockH, blockD)),
      new THREE.LineBasicMaterial({ color: media1.colorHex, transparent: true, opacity: 0.42 }),
    );
    topEdges.position.y = blockH * 0.5;
    group.add(topEdges);
  }

  // Bloque dielectrico inferior Medio 2 con refraccion fisica real (ior: snell.n2)
  const lowerMat = makeBorosilicateGlassMat(media2.colorHex, {
    ior: snell.n2,
    transmission: snell.n2 > 1.05 ? 0.84 : 0.92,
    opacity: snell.n2 > 1.05 ? clamp(media2.opacity + 0.48, 0.68, 0.94) : 0.28,
    thickness: snell.n2 > 1.8 ? 0.95 : 0.65,
    roughness: snell.n2 > 1.8 ? 0.02 : 0.05,
    envMapIntensity: snell.n2 > 1.8 ? 2.1 : 1.5,
  });
  const lowerBlock = new THREE.Mesh(new THREE.BoxGeometry(blockW, blockH, blockD), lowerMat);
  lowerBlock.position.y = -blockH * 0.5;
  group.add(lowerBlock);

  const lowerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(blockW, blockH, blockD)),
    new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.48 }),
  );
  lowerEdges.position.y = -blockH * 0.5;
  group.add(lowerEdges);

  // Interfaz luminosa y = 0
  const iface = new THREE.Mesh(
    new THREE.BoxGeometry(blockW, 0.032, blockD),
    makeEmissiveGlowMat(snell.totalInternalReflection ? '#f59e0b' : '#38bdf8', 0.9, {
      transparent: true,
      opacity: 0.58,
    }),
  );
  group.add(iface);

  // Linea normal punteada
  const normalLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -2.95, 0.02),
      new THREE.Vector3(0, 2.95, 0.02),
    ]),
    new THREE.LineDashedMaterial({ color: '#e2e8f0', dashSize: 0.16, gapSize: 0.12, transparent: true, opacity: 0.65 }),
  );
  normalLine.computeLineDistances();
  group.add(normalLine);

  // Arcos de angulo de incidencia, reflexion y refraccion/critico
  const incRad = (params.incidentDeg * Math.PI) / 180;
  group.add(buildAngleArc(0.85, -incRad, 0, beamHex, 0.78));
  group.add(buildAngleArc(0.85, 0, incRad, '#f8fafc', 0.46));
  if (snell.criticalAngleDeg !== null) {
    const critRad = (snell.criticalAngleDeg * Math.PI) / 180;
    const critLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0.03),
        new THREE.Vector3(-Math.sin(critRad) * 2.1, Math.cos(critRad) * 2.1, 0.03),
      ]),
      new THREE.LineDashedMaterial({ color: '#fb7185', dashSize: 0.1, gapSize: 0.1, transparent: true, opacity: 0.68 }),
    );
    critLine.computeLineDistances();
    group.add(critLine);
  }

  // Punto de incidencia y vectores de haces
  const hit = new THREE.Vector3(0, 0, 0);
  const incDir = new THREE.Vector3(snell.rays.incidentDir.x, snell.rays.incidentDir.y, 0).normalize();
  const refDir = new THREE.Vector3(snell.rays.reflectedDir.x, snell.rays.reflectedDir.y, 0).normalize();
  const rayLen = 2.95;
  const emitterPos = hit.clone().addScaledVector(incDir, -rayLen);

  // Modulo diodo laser anodizado con aletas disipadoras de aluminio e inclinacion exacta incidentDeg
  const laserBody = new THREE.Group();
  laserBody.position.copy(emitterPos);
  laserBody.quaternion.setFromUnitVectors(UP_VEC, incDir);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.84, 24), anodizedMat);
  housing.position.y = -0.42;
  laserBody.add(housing);

  for (let f = 0; f < 5; f++) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.038, 24), aluFinMat);
    fin.position.y = -0.22 - f * 0.115;
    laserBody.add(fin);
  }

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.14, 20), brassMat);
  nozzle.position.y = 0.04;
  laserBody.add(nozzle);

  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.06, 18),
    makeEmissiveGlowMat(beamHex, 2.0),
  );
  lens.position.y = 0.09;
  laserBody.add(lens);
  group.add(laserBody);

  // Haz 1: incidente doble capa
  group.add(buildLaserBeam(emitterPos, hit, 0.044, beamHex, 0.98));

  // Haz 2: reflejado doble capa (opacidad proporcional a reflectancePct hasta 100% en TIR)
  const refOpacity = clamp(snell.reflectancePct / 100, 0.10, 1.0);
  const refEnd = hit.clone().addScaledVector(refDir, rayLen);
  group.add(buildLaserBeam(hit, refEnd, 0.042, beamHex, refOpacity));

  // Haz 3: refractado o guia de onda de fibra optica en corte longitudinal
  if (!snell.totalInternalReflection && snell.rays.refractedDir) {
    const trDir = new THREE.Vector3(snell.rays.refractedDir.x, snell.rays.refractedDir.y, 0).normalize();
    const trEnd = hit.clone().addScaledVector(trDir, rayLen);
    const trOpacity = clamp(snell.transmittancePct / 100, 0.16, 1.0);
    group.add(buildLaserBeam(hit, trEnd, 0.042, beamHex, trOpacity));
    const refrRad = (snell.refractedDeg * Math.PI) / 180;
    group.add(buildAngleArc(0.85, Math.PI, Math.PI - refrRad, '#38bdf8', 0.68));

    // Muestra de fibra optica en corte longitudinal sobre el extremo derecho del banco optico
    const fiberSpecimen = buildOpticalFiberCutaway({
      length: 2.35,
      coreR: 0.16,
      cladR: 0.28,
      nCore: Math.max(params.n1, params.n2, 1.48),
      nClad: Math.min(params.n1, params.n2, 1.38),
    });
    fiberSpecimen.position.set(2.85, 2.25, -0.55);
    group.add(fiberSpecimen);
  } else if (snell.totalInternalReflection) {
    const fiberInfo = computeOpticalFiber({
      nCore: Math.max(params.n1, params.n2 + 0.04),
      nCladding: params.n2,
      launchDeg: clamp(90 - params.incidentDeg, 2, 60),
    });
    const bouncePts = [hit.clone()];
    const ceilingY = Math.min(1.65, Math.max(0.85, refEnd.y * 0.72));
    const segDx = Math.max(0.95, Math.tan(incRad) * ceilingY);
    let bx = 0;
    let goingUp = true;
    for (let b = 0; b < 3 && bx < blockW * 0.48; b++) {
      bx += segDx;
      const by = goingUp ? ceilingY : 0;
      bouncePts.push(new THREE.Vector3(Math.min(blockW * 0.49, bx), by, 0));
      goingUp = !goingUp;
    }

    // Corte longitudinal de fibra optica cilindrica envolviendo el corredor TIR (nucleo + revestimiento)
    const fiberCutaway = buildOpticalFiberCutaway({
      length: blockW * 0.5,
      coreR: ceilingY * 0.52,
      cladR: ceilingY * 0.72,
      nCore: Math.max(params.n1, params.n2 + 0.04),
      nClad: params.n2,
    });
    fiberCutaway.position.set(blockW * 0.25, ceilingY * 0.5, 0);
    group.add(fiberCutaway);

    // Haces laser de rebotes internos sucesivos dentro del nucleo
    for (let s = 0; s < bouncePts.length - 1; s++) {
      group.add(buildLaserBeam(bouncePts[s], bouncePts[s + 1], 0.032, beamHex, 0.82));
    }

    // Pulso luminoso viajando a lo largo del zigzag de fibra optica
    const totalSegs = Math.max(1, bouncePts.length - 1);
    const scaled = params.pulsePhase * totalSegs;
    const idx = Math.min(totalSegs - 1, Math.floor(scaled));
    const localU = scaled - idx;
    const pulsePos = new THREE.Vector3().lerpVectors(bouncePts[idx], bouncePts[idx + 1], localU);
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      makeEmissiveGlowMat('#ffffff', 2.2),
    );
    pulse.position.copy(pulsePos);
    group.add(pulse);

    const pulseHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 14),
      new THREE.MeshBasicMaterial({
        color: beamHex,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pulseHalo.position.copy(pulsePos);
    group.add(pulseHalo);
    group.userData.opticalFiber = fiberInfo;
  }

  // Chispa incandescente en punto de incidencia
  const hotspot = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 16),
    makeEmissiveGlowMat('#ffffff', 2.1),
  );
  group.add(hotspot);

  // Etiquetas de medio n1 / n2
  const lblN1 = makeLabelSprite(`n1 = ${params.n1.toFixed(2)}`, { color: '#cbd5e1', fontSize: 24, heightWorld: 0.30 });
  if (lblN1) {
    lblN1.position.set(-blockW * 0.38, 1.35, blockD * 0.52);
    group.add(lblN1);
  }
  const lblN2 = makeLabelSprite(`n2 = ${params.n2.toFixed(2)}`, { color: '#7dd3fc', fontSize: 24, heightWorld: 0.30 });
  if (lblN2) {
    lblN2.position.set(-blockW * 0.38, -1.35, blockD * 0.52);
    group.add(lblN2);
  }

  enableGroupShadows(group);
  group.userData.snell = snell;
  return snell;
}

/**
 * Mini-grafico 2D de % Reflejado vs % Refractado y marcador de angulo critico.
 */
export function drawSnellAnglesPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const params = resolveSnellInput(state);
  const snell = computeSnellRefraction(params);
  const beamHex = snell.laserColorHex || wavelengthToHex(params.laserNm);

  drawPlotBackdrop(plotCtx, w, h);

  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(`Snell · θ1=${params.incidentDeg.toFixed(1)}°`, 8, 3);
  plotCtx.textAlign = 'right';
  plotCtx.fillStyle = snell.totalInternalReflection ? '#fb7185' : '#38bdf8';
  plotCtx.fillText(
    snell.totalInternalReflection ? 'RIT 100%' : `θ2=${snell.refractedDeg.toFixed(1)}°`,
    w - 8,
    3,
  );

  // Barras % Reflejado vs % Refractado
  const padL = 56;
  const padR = 38;
  const barW = w - padL - padR;
  const bars = [
    { label: 'Reflejado', pct: snell.reflectancePct, color: snell.totalInternalReflection ? '#f59e0b' : beamHex, y: 20 },
    { label: 'Refract.', pct: snell.transmittancePct, color: '#38bdf8', y: 37 },
  ];

  for (const b of bars) {
    plotCtx.font = PLOT_FONT_SM;
    plotCtx.textAlign = 'left';
    plotCtx.textBaseline = 'middle';
    plotCtx.fillStyle = '#cbd5e1';
    plotCtx.fillText(b.label, 8, b.y + 5.5);

    plotCtx.fillStyle = 'rgba(148, 163, 184, 0.15)';
    drawRoundedRect(plotCtx, padL, b.y, barW, 11, 3);
    plotCtx.fill();

    const fillW = clamp(b.pct / 100, 0, 1) * barW;
    if (fillW > 1) {
      plotCtx.fillStyle = b.color;
      drawRoundedRect(plotCtx, padL, b.y, Math.max(3, fillW), 11, 3);
      plotCtx.fill();
    }

    plotCtx.textAlign = 'right';
    plotCtx.fillStyle = '#e2e8f0';
    plotCtx.fillText(`${b.pct.toFixed(0)}%`, w - 8, b.y + 5.5);
  }

  // Escala inferior de angulos 0..90 con marcador de angulo critico θc
  const sx0 = 14;
  const sx1 = w - 14;
  const sw = sx1 - sx0;
  const trackY = 62;
  const toAngleX = (deg) => sx0 + clamp(deg / 90, 0, 1) * sw;

  plotCtx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  drawRoundedRect(plotCtx, sx0, trackY, sw, 5, 2.5);
  plotCtx.fill();

  if (snell.criticalAngleDeg !== null) {
    const cx = toAngleX(snell.criticalAngleDeg);
    plotCtx.fillStyle = 'rgba(251, 113, 133, 0.34)';
    plotCtx.fillRect(cx, trackY, sx1 - cx, 5);

    plotCtx.strokeStyle = '#fb7185';
    plotCtx.lineWidth = 1.6;
    plotCtx.beginPath();
    plotCtx.moveTo(cx, trackY - 5);
    plotCtx.lineTo(cx, trackY + 10);
    plotCtx.stroke();

    plotCtx.font = PLOT_FONT_SM;
    plotCtx.textAlign = 'center';
    plotCtx.textBaseline = 'top';
    plotCtx.fillStyle = '#fb7185';
    plotCtx.fillText(`θc ${snell.criticalAngleDeg.toFixed(1)}°`, clamp(cx, 32, w - 32), trackY + 9);
  }

  // Marcador θ1
  const ix = toAngleX(params.incidentDeg);
  plotCtx.fillStyle = beamHex;
  plotCtx.strokeStyle = '#ffffff';
  plotCtx.lineWidth = 1.2;
  plotCtx.beginPath();
  plotCtx.arc(ix, trackY + 2.5, 4, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.stroke();

  plotCtx.font = PLOT_FONT_SM;
  plotCtx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  plotCtx.textBaseline = 'top';
  plotCtx.textAlign = 'left';
  plotCtx.fillText('0°', sx0, trackY + 9);
  plotCtx.textAlign = 'right';
  plotCtx.fillText('90°', sx1, trackY + 9);
}
