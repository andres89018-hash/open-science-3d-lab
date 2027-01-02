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
        if (mat.map && typeof mat.map.dispose === 'function') textures.add(mat.map);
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

  const armMat = makeGlossMat(col, { emissiveIntensity: 0.28, roughness: 0.22, clearcoat: 0.85 });
  const centMat = makeGlossMat('#fde047', { emissive: '#f59e0b', emissiveIntensity: 0.55, roughness: 0.18 });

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
      new THREE.TubeGeometry(curve, 18, 0.032, 6, false),
      makeGlossMat(col, { emissiveIntensity: 0.35, transparent: true, opacity: 0.72 }),
    );
    group.add(tube);
    return group;
  }

  if (halfSep < 0.08) {
    const chr = new THREE.Group();
    chr.position.copy(centroVec);
    chr.rotation.z = Math.sin((index + 1) * 1.4) * (stageId === 'metafase' ? 0.12 : 0.65);
    chr.rotation.y = Math.cos((index + 1) * 1.1) * (stageId === 'metafase' ? 0.18 : 0.55);

    const armGeo = new THREE.CapsuleGeometry(0.068, 0.46, 6, 10);
    const a1 = new THREE.Mesh(armGeo, armMat);
    a1.rotation.z = 0.38;
    const a2 = new THREE.Mesh(armGeo, armMat);
    a2.rotation.z = -0.38;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), centMat);
    chr.add(a1, a2, bead);
    group.add(chr);
    return group;
  }

  // Anafase / Telofase / Citocinesis: dos cromatidas hermanas en V tiradas por el centromero
  const buildSingleChromatid = (pos, pullDirX) => {
    const c = new THREE.Group();
    c.position.copy(pos);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), centMat);
    c.add(bead);

    const trailX = -pullDirX * 0.24;
    const upperEnd = new THREE.Vector3(trailX, 0.16, 0.02);
    const lowerEnd = new THREE.Vector3(trailX, -0.16, -0.02);
    const origin = new THREE.Vector3(0, 0, 0);

    const armUp = makeCylinderBetween(origin, upperEnd, 0.052, 0.06, armMat, 8);
    const armDn = makeCylinderBetween(origin, lowerEnd, 0.052, 0.06, armMat, 8);
    if (armUp) c.add(armUp);
    if (armDn) c.add(armDn);

    const tip1 = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), armMat);
    tip1.position.copy(upperEnd);
    const tip2 = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), armMat);
    tip2.position.copy(lowerEnd);
    c.add(tip1, tip2);
    return c;
  };

  group.add(buildSingleChromatid(leftVec, -1));
  group.add(buildSingleChromatid(rightVec, 1));
  return group;
}

function buildOrganelleMesh(org) {
  const g = new THREE.Group();
  const baseMat = makeGlossMat(org.colorHex, { emissiveIntensity: 0.18, roughness: 0.28 });

  if (org.id === 'mitocondria') {
    const outer = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.34, 8, 12),
      makeGlassMat(org.colorHex, 0.56, { emissive: org.colorHex, emissiveIntensity: 0.22 }),
    );
    outer.rotation.z = Math.PI / 2;
    g.add(outer);

    const cristaePts = [
      new THREE.Vector3(-0.22, 0.02, 0.03),
      new THREE.Vector3(-0.12, -0.08, 0.04),
      new THREE.Vector3(-0.02, 0.08, 0.04),
      new THREE.Vector3(0.09, -0.08, 0.04),
      new THREE.Vector3(0.20, 0.04, 0.03),
    ];
    const cristae = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cristaePts), 18, 0.028, 6, false),
      makeGlossMat('#fca5a5', { emissive: '#fb7185', emissiveIntensity: 0.32 }),
    );
    g.add(cristae);
    return g;
  }

  if (org.id === 'golgi') {
    const golgiMat = makeGlossMat('#f59e0b', { emissive: '#d97706', emissiveIntensity: 0.2 });
    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.22 + i * 0.055, 0.034, 8, 18, Math.PI * 0.95),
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
      const ves = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), golgiMat);
      ves.position.set(vx, vy, vz);
      g.add(ves);
    }
    return g;
  }

  if (org.id === 'reticulo') {
    const erMat = makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.18, roughness: 0.3 });
    const ribMat = makeGlossMat('#a855f7', { emissiveIntensity: 0.3 });
    for (let i = 0; i < 3; i++) {
      const pts = [];
      const r = 0.28 + i * 0.11;
      for (let s = 0; s <= 6; s++) {
        const a = -0.9 + (s / 6) * 1.8;
        pts.push(new THREE.Vector3(Math.cos(a) * r - 0.1, Math.sin(a) * r * 0.85, (i - 1) * 0.1));
      }
      const ribbon = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.036, 6, false),
        erMat,
      );
      g.add(ribbon);
      for (let b = 1; b < 6; b += 2) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), ribMat);
        dot.position.copy(pts[b]).add(new THREE.Vector3(0.03, 0, 0.04));
        g.add(dot);
      }
    }
    return g;
  }

  if (org.id === 'cloroplasto') {
    const shell = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.21, 0.32, 8, 12),
      makeGlassMat('#22c55e', 0.45, { emissive: '#16a34a', emissiveIntensity: 0.22 }),
    );
    shell.rotation.z = Math.PI / 2;
    g.add(shell);
    const granumMat = makeGlossMat('#4ade80', { emissive: '#22c55e', emissiveIntensity: 0.38 });
    for (let s = -1; s <= 1; s++) {
      for (let d = -1; d <= 1; d++) {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.028, 10), granumMat);
        coin.position.set(s * 0.16, d * 0.042, 0);
        g.add(coin);
      }
    }
    return g;
  }

  if (org.id === 'vacuola') {
    const vac = new THREE.Mesh(
      new THREE.SphereGeometry(org.radius > 0.8 ? 0.78 : 0.28, 18, 16),
      makeGlassMat('#06b6d4', org.radius > 0.8 ? 0.28 : 0.42, { emissive: '#0891b2', emissiveIntensity: 0.18 }),
    );
    if (org.radius > 0.8) vac.scale.set(1.22, 0.88, 0.65);
    g.add(vac);
    return g;
  }

  if (org.id === 'lisosoma') {
    const lys = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), baseMat);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 10),
      makeGlossMat('#fbcfe8', { emissive: '#ec4899', emissiveIntensity: 0.4 }),
    );
    g.add(lys, core);
    return g;
  }

  if (org.id === 'ribosomas') {
    const ribMat = makeGlossMat('#a855f7', { emissiveIntensity: 0.3 });
    const offsets = [
      [-0.14, 0.08, 0.06],
      [0.08, 0.14, -0.05],
      [0.16, -0.06, 0.08],
      [-0.06, -0.14, -0.04],
    ];
    for (const [rx, ry, rz] of offsets) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), ribMat);
      m.position.set(rx, ry, rz);
      g.add(m);
    }
    return g;
  }

  return g;
}

function buildCutawayAnimalShell(elongation, cleavagePinch) {
  const g = new THREE.Group();
  const outerMat = makeGlassMat('#38bdf8', 0.22, { emissive: '#0284c7', emissiveIntensity: 0.12 });
  const innerMat = makeGlassMat('#0c4a6e', 0.14, { emissive: '#0ea5e9', emissiveIntensity: 0.08 });
  const rimMat = makeGlossMat('#7dd3fc', { emissive: '#38bdf8', emissiveIntensity: 0.38 });

  if (cleavagePinch >= 0.92) {
    const lobeX = 1.72;
    const lobeR = 1.56;
    for (const side of [-1, 1]) {
      const halfBack = new THREE.Mesh(
        new THREE.SphereGeometry(lobeR, 28, 22, Math.PI, Math.PI),
        outerMat,
      );
      halfBack.position.x = side * lobeX;
      g.add(halfBack);

      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(lobeR * 0.94, 22, 18, Math.PI, Math.PI),
        innerMat,
      );
      inner.position.x = side * lobeX;
      g.add(inner);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(lobeR, 0.045, 10, 40), rimMat);
      rim.position.x = side * lobeX;
      g.add(rim);
    }
    return g;
  }

  const halfLen = lerp(2.35, 3.28, clamp((elongation - 1) / 1.0, 0, 1));
  const lobeR = lerp(2.35, 1.58, cleavagePinch);
  const lobeOffset = lerp(0, 1.62, cleavagePinch);
  const samples = 36;
  const profile = [];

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
  }

  const lathe = new THREE.LatheGeometry(profile, 28, Math.PI * 0.5, Math.PI);
  lathe.rotateZ(-Math.PI / 2);
  const shell = new THREE.Mesh(lathe, outerMat);
  g.add(shell);

  const rimPtsTop = profile.map((v) => new THREE.Vector3(v.y, v.x, 0));
  const rimPtsBot = profile.map((v) => new THREE.Vector3(v.y, -v.x, 0));
  const topEdge = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPtsTop), 36, 0.042, 6, false),
    rimMat,
  );
  const botEdge = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPtsBot), 36, 0.042, 6, false),
    rimMat,
  );
  g.add(topEdge, botEdge);

  if (cleavagePinch > 0.04) {
    const midSample = profile[Math.floor(profile.length / 2)];
    const ringR = Math.max(0.28, midSample.x);
    const furrowRing = new THREE.Mesh(
      new THREE.TorusGeometry(ringR, 0.048, 10, 32),
      makeGlossMat('#f43f5e', { emissive: '#e11d48', emissiveIntensity: 0.45 + cleavagePinch * 0.35 }),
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
  const wallThick = 0.24;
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
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  wallGeo.translate(0, 0, -depth * 0.72);
  const wallMat = makeGlossMat('#15803d', {
    emissive: '#14532d',
    emissiveIntensity: 0.22,
    roughness: 0.38,
    transparent: true,
    opacity: 0.88,
  });
  g.add(new THREE.Mesh(wallGeo, wallMat));

  // Pared trasera semitransparente para lectura en corte
  const backGeo = new THREE.ShapeGeometry(makeOctShape(halfW - wallThick * 0.6, halfH - wallThick * 0.6, chamf * 0.78));
  const backMesh = new THREE.Mesh(
    backGeo,
    makeGlassMat('#22c55e', 0.20, { emissive: '#166534', emissiveIntensity: 0.14 }),
  );
  backMesh.position.z = -depth * 0.72;
  g.add(backMesh);

  // Membrana plasmatica interna verde claro
  const membShape = makeOctShape(halfW - wallThick - 0.03, halfH - wallThick - 0.03, chamf * 0.7);
  const membEdges = new THREE.EdgesGeometry(new THREE.ShapeGeometry(membShape));
  const membLine = new THREE.LineSegments(
    membEdges,
    new THREE.LineBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.85 }),
  );
  membLine.position.z = depth * 0.28;
  g.add(membLine);

  // Placa celular / fragmoplasto en telofase y citocinesis
  if (cleavagePinch > 0.02) {
    const plateH = (halfH - wallThick - 0.06) * 2 * clamp(cleavagePinch, 0.08, 1);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, plateH, depth * 0.92),
      makeGlossMat('#4ade80', {
        emissive: '#22c55e',
        emissiveIntensity: 0.42,
        transparent: true,
        opacity: 0.35 + cleavagePinch * 0.55,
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
        new THREE.SphereGeometry(radius, 22, 16, Math.PI, Math.PI),
        makeGlassMat('#6366f1', 0.22 * nucOpacity, { emissive: '#4f46e5', emissiveIntensity: 0.28 * nucOpacity }),
      );
      const wireN = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(radius * 1.01, 1)),
        new THREE.LineBasicMaterial({ color: '#818cf8', transparent: true, opacity: 0.38 * nucOpacity }),
      );
      ng.add(shellN, wireN);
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

  // Centrosomas y fibras del huso mitotico
  const poleX = lerp(1.65, 2.38, clamp((mitosis.cellElongation - 1.0) / 1.0, 0, 1));
  if (mitosis.spindleOpacity > 0.04) {
    const centMat = makeGlossMat('#facc15', { emissive: '#eab308', emissiveIntensity: 0.5 });
    for (const side of [-1, 1]) {
      const cGroup = new THREE.Group();
      cGroup.position.set(side * poleX, 0, 0.12);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 8), centMat);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 8), centMat);
      b2.rotation.z = Math.PI / 2;
      cGroup.add(b1, b2);
      group.add(cGroup);
    }

    const fiberMat = new THREE.LineBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.62 * mitosis.spindleOpacity,
    });
    const polarFiberMat = new THREE.LineBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.30 * mitosis.spindleOpacity,
    });

    for (const arcY of [-0.95, 0.95]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-poleX, 0, 0.05),
        new THREE.Vector3(0, arcY, -0.15),
        new THREE.Vector3(poleX, 0, 0.05),
      );
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)), polarFiberMat));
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
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lCurve.getPoints(14)), fiberMat));
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rCurve.getPoints(14)), fiberMat));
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
 * Renderiza soporte de titulacion, bureta vertical con llave y gota,
 * matraz Erlenmeyer con liquido coloreado por el indicador, barra agitadora e iones H3O+ / OH-.
 */
export function renderAcidBaseScene(group, state = {}) {
  clearGroup(group);
  const params = resolveTitrationInput(state);
  const pt = computeTitrationPoint(params);
  const liquidColor = typeof state.colorHex === 'string' && state.colorHex.startsWith('#')
    ? state.colorHex
    : pt.colorHex;

  // Base de agitador magnetico y soporte metalico
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.95, 2.08, 0.34, 36),
    makeMetalMat('#1e293b', 0.36, 0.65),
  );
  deck.position.y = -2.25;
  group.add(deck);

  const plateTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.52, 0.08, 32),
    makeMetalMat('#e2e8f0', 0.25, 0.22),
  );
  plateTop.position.y = -2.06;
  group.add(plateTop);

  const ringColor = pt.ph < 6.8 ? '#ef4444' : pt.ph > 7.2 ? '#3b82f6' : '#10b981';
  const ledRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.88, 0.032, 8, 48),
    makeGlossMat(ringColor, { emissiveIntensity: 0.72 }),
  );
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = -2.14;
  group.add(ledRing);

  // Mastil y abrazadera de bureta
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 7.6, 16),
    makeMetalMat('#94a3b8', 0.22, 0.88),
  );
  rod.position.set(-1.72, 1.65, -0.3);
  group.add(rod);

  const clampArm = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.14, 0.16),
    makeMetalMat('#475569', 0.35, 0.72),
  );
  clampArm.position.set(-0.88, 3.65, -0.15);
  group.add(clampArm);

  const clampCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.055, 8, 24),
    makeMetalMat('#334155', 0.32, 0.78),
  );
  clampCollar.rotation.x = Math.PI / 2;
  clampCollar.position.set(0, 3.65, 0);
  group.add(clampCollar);

  // Bureta vertical de vidrio
  const buretteGroup = new THREE.Group();
  const buretteBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 3.45, 24, 1, true),
    makeGlassMat('#e2e8f0', 0.24),
  );
  buretteBody.position.y = 3.72;
  buretteGroup.add(buretteBody);

  const buretteTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.055, 0.78, 20, 1, true),
    makeGlassMat('#e2e8f0', 0.28),
  );
  buretteTip.position.y = 1.60;
  buretteGroup.add(buretteTip);

  const buretteLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.255, 0.025, 8, 24),
    makeGlassMat('#f8fafc', 0.55),
  );
  buretteLip.rotation.x = Math.PI / 2;
  buretteLip.position.y = 5.45;
  buretteGroup.add(buretteLip);

  // Nivel de titulante (base) dentro de la bureta
  const remFrac = clamp(1 - params.baseAddedMl / params.maxBaseMl, 0.06, 1);
  const titrantH = 3.1 * remFrac;
  const titrant = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.20, titrantH, 20),
    makeGlassMat('#60a5fa', 0.42, { emissive: '#2563eb', emissiveIntensity: 0.14 }),
  );
  titrant.position.y = 2.02 + titrantH * 0.5;
  buretteGroup.add(titrant);

  // Marcas de graduacion de bureta
  const tickMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.6 });
  for (let i = 0; i <= 10; i++) {
    const ty = 2.15 + (i / 10) * 3.0;
    const wTick = i % 5 === 0 ? 0.20 : 0.11;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(wTick, 0.018, 0.01), tickMat);
    tick.position.set(0, ty, 0.245);
    buretteGroup.add(tick);
  }

  // Llave (stopcock) con manivela PTFE
  const valveHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.34, 14),
    makeGlossMat('#0f172a', { emissiveIntensity: 0, roughness: 0.45 }),
  );
  valveHub.rotation.z = Math.PI / 2;
  valveHub.position.y = 1.76;
  buretteGroup.add(valveHub);

  const valveHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.09, 0.09),
    makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.2 }),
  );
  valveHandle.position.set(0.22, 1.76, 0.04);
  valveHandle.rotation.x = params.baseAddedMl > 0 && params.baseAddedMl < params.maxBaseMl ? 0.55 : 0;
  buretteGroup.add(valveHandle);
  group.add(buretteGroup);

  // Matraz Erlenmeyer (LatheGeometry)
  const flaskPts = [
    new THREE.Vector2(0.02, -2.01),
    new THREE.Vector2(1.18, -2.01),
    new THREE.Vector2(1.32, -1.86),
    new THREE.Vector2(1.22, -1.55),
    new THREE.Vector2(0.52, -0.15),
    new THREE.Vector2(0.46, 0.42),
    new THREE.Vector2(0.52, 0.48),
  ];
  const flaskGlass = new THREE.Mesh(
    new THREE.LatheGeometry(flaskPts, 36),
    makeGlassMat('#f1f5f9', 0.20),
  );
  group.add(flaskGlass);

  // Volumen interno del liquido segun totalVolMl
  const volFrac = clamp(params.acidVolMl + params.baseAddedMl, 15, 90) / 90;
  const liqTopY = lerp(-1.28, -0.58, volFrac);
  const coneT = clamp((liqTopY - -1.86) / (-0.15 - -1.86), 0, 1);
  const liqTopR = lerp(1.23, 0.49, coneT) - 0.06;

  const liqPts = [
    new THREE.Vector2(0.02, -1.97),
    new THREE.Vector2(1.12, -1.97),
    new THREE.Vector2(1.23, -1.83),
    new THREE.Vector2(1.16, -1.55),
    new THREE.Vector2(Math.max(0.2, liqTopR), liqTopY),
  ];
  const liquidMat = makeGlossMat(liquidColor, {
    emissive: liquidColor,
    emissiveIntensity: 0.24,
    roughness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(new THREE.LatheGeometry(liqPts, 32), liquidMat));

  // Menisco brillante del liquido
  const meniscus = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(0.2, liqTopR), 32),
    makeGlossMat(liquidColor, {
      emissive: liquidColor,
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  meniscus.rotation.x = -Math.PI / 2;
  meniscus.position.y = liqTopY;
  group.add(meniscus);

  // Gota cayendo desde la bureta
  const dropPhase = numOr(state.dropPhase, (params.baseAddedMl * 0.45) % 1);
  const dropY = lerp(1.14, liqTopY + 0.08, dropPhase);
  const droplet = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 12, 12),
    makeGlossMat('#60a5fa', { emissive: '#38bdf8', emissiveIntensity: 0.55, roughness: 0.08 }),
  );
  droplet.scale.set(0.86, 1.32, 0.86);
  droplet.position.set(0, dropY, 0);
  group.add(droplet);

  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.17 + dropPhase * 0.24, 24),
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

  // Barra agitadora magnetica girando
  const stirAngle = numOr(state.stirAngle, params.baseAddedMl * 1.45);
  const stirBar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.058, 0.44, 6, 10),
    makeGlossMat('#f8fafc', { emissive: '#cbd5e1', emissiveIntensity: 0.15, roughness: 0.18 }),
  );
  stirBar.rotation.z = Math.PI / 2;
  stirBar.rotation.y = stirAngle;
  stirBar.position.y = -1.90;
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
    const iy = lerp(-1.82, liqTopY - 0.10, uY);
    const localConeT = clamp((iy - -1.86) / (-0.15 - -1.86), 0, 1);
    const maxR = Math.max(0.18, lerp(1.06, 0.38, localConeT) - 0.12);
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

  // Halo sutil de equivalencia
  if (pt.nearEquivalence) {
    const eqHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.032, 8, 28),
      makeGlossMat('#34d399', { emissive: '#10b981', emissiveIntensity: 0.85 }),
    );
    eqHalo.rotation.x = Math.PI / 2;
    eqHalo.position.y = 0.25;
    group.add(eqHalo);
  }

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

/**
 * Renderiza un cilindro de vidrio transparente con piston movil, base termica
 * (azul frio a rojo/naranja incandescente), manometro lateral y N esferas de gas.
 */
export function renderIdealGasScene(group, state = {}) {
  const params = resolveGasInput(state);
  const gas = computeIdealGasState(params);
  const chamberR = 1.62;
  const maxCylH = 4.9;
  const baseTopY = -2.05;
  const chamberH = volumeToChamberHeight(params.volumeL);
  const maxY = baseTopY + chamberH;
  const thermHex = tempToColorHex(params.temperatureK);
  const thermGlow = params.temperatureK < 220
    ? lerp(0.75, 0.25, (params.temperatureK - 80) / 140)
    : params.temperatureK > 340
      ? clamp((params.temperatureK - 340) / 420, 0.2, 1.0)
      : 0.14;
  const safetyHex = gas.safetyWarning ? '#ef4444' : gas.pressureAtm > 3.2 ? '#f59e0b' : '#10b981';

  // Si ya existe una simulacion compatible en group, actualizamos sin teletransportar particulas
  const existing = group.userData?.gasSim;
  if (existing && existing.gasId === params.gasId && existing.count === params.count && existing.pistonGroup) {
    existing.maxY = maxY;
    existing.vRmsMs = gas.vRmsMs;
    existing.pistonGroup.position.y = maxY;
    existing.thermalCoreMat.color.set(thermHex);
    existing.thermalCoreMat.emissive.set(thermHex);
    existing.thermalCoreMat.emissiveIntensity = thermGlow;
    existing.safetyRingMat.color.set(safetyHex);
    existing.safetyRingMat.emissive.set(safetyHex);
    if (existing.gaugeNeedle) {
      const frac = clamp(gas.pressureAtm / 8.0, 0, 1);
      existing.gaugeNeedle.rotation.z = lerp(Math.PI * 0.72, -Math.PI * 0.72, frac);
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

  // Base termica inferior
  const baseSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR + 0.34, chamberR + 0.44, 0.56, 36),
    makeMetalMat('#1e293b', 0.38, 0.7),
  );
  baseSkirt.position.y = baseTopY - 0.28;
  group.add(baseSkirt);

  const thermalCoreMat = makeGlossMat(thermHex, {
    emissive: thermHex,
    emissiveIntensity: thermGlow,
    roughness: 0.22,
  });
  const thermalPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR - 0.04, chamberR - 0.04, 0.08, 36),
    thermalCoreMat,
  );
  thermalPlate.position.y = baseTopY - 0.02;
  group.add(thermalPlate);

  for (const rCoil of [0.55, 1.05, 1.42]) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(rCoil, 0.032, 8, 36),
      thermalCoreMat,
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.y = baseTopY + 0.015;
    group.add(coil);
  }

  // Cilindro transparente + varillas de refuerzo + collar superior
  const glassCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR, chamberR, maxCylH, 36, 1, true),
    makeGlassMat('#cbd5e1', 0.16),
  );
  glassCyl.position.y = baseTopY + maxCylH * 0.5;
  group.add(glassCyl);

  const topCollar = new THREE.Mesh(
    new THREE.TorusGeometry(chamberR + 0.05, 0.08, 10, 40),
    makeMetalMat('#475569', 0.28, 0.85),
  );
  topCollar.rotation.x = Math.PI / 2;
  topCollar.position.y = baseTopY + maxCylH;
  group.add(topCollar);

  const botCollar = new THREE.Mesh(
    new THREE.TorusGeometry(chamberR + 0.05, 0.08, 10, 40),
    makeMetalMat('#475569', 0.28, 0.85),
  );
  botCollar.rotation.x = Math.PI / 2;
  botCollar.position.y = baseTopY;
  group.add(botCollar);

  const rodMat = makeMetalMat('#94a3b8', 0.24, 0.86);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, maxCylH + 0.14, 10), rodMat);
    rod.position.set(Math.cos(a) * (chamberR + 0.13), baseTopY + maxCylH * 0.5, Math.sin(a) * (chamberR + 0.13));
    group.add(rod);
  }

  // Marcas de volumen en el vidrio
  const tickMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.58 });
  for (const vl of [10, 20, 30, 40, 50]) {
    const ty = baseTopY + volumeToChamberHeight(vl);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.01), tickMat);
    tick.position.set(-chamberR * 0.42, ty, chamberR * 0.91);
    group.add(tick);
  }

  // Embolo / piston movil
  const pistonGroup = new THREE.Group();
  pistonGroup.position.y = maxY;
  const pistonDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(chamberR - 0.04, chamberR - 0.04, 0.34, 36),
    makeMetalMat('#94a3b8', 0.24, 0.82),
  );
  pistonDisc.position.y = 0.17;
  pistonGroup.add(pistonDisc);

  const gasketMat = makeMetalMat('#0f172a', 0.65, 0.12);
  for (const gy of [0.09, 0.26]) {
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(chamberR - 0.045, 0.036, 8, 36), gasketMat);
    gasket.rotation.x = Math.PI / 2;
    gasket.position.y = gy;
    pistonGroup.add(gasket);
  }

  const safetyRingMat = makeGlossMat(safetyHex, { emissive: safetyHex, emissiveIntensity: 0.72 });
  const safetyRing = new THREE.Mesh(new THREE.TorusGeometry(chamberR - 0.02, 0.028, 8, 36), safetyRingMat);
  safetyRing.rotation.x = Math.PI / 2;
  safetyRing.position.y = 0.34;
  pistonGroup.add(safetyRing);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 3.2, 16),
    makeMetalMat('#cbd5e1', 0.18, 0.9),
  );
  shaft.position.y = 1.9;
  pistonGroup.add(shaft);

  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.18, 24),
    makeMetalMat('#334155', 0.32, 0.72),
  );
  knob.position.y = 3.5;
  pistonGroup.add(knob);
  group.add(pistonGroup);

  // Manometro analogico lateral
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(chamberR + 0.82, baseTopY + 1.0, 0.2);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.82, 10), rodMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(-0.42, 0, 0);
  gaugeGroup.add(pipe);

  const dialCase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.16, 28),
    makeMetalMat('#1e293b', 0.3, 0.78),
  );
  dialCase.rotation.x = Math.PI / 2;
  gaugeGroup.add(dialCase);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.40, 28),
    new THREE.MeshBasicMaterial({ color: '#0f172a' }),
  );
  dialFace.position.z = 0.088;
  gaugeGroup.add(dialFace);

  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 28), safetyRingMat);
  dialRim.position.z = 0.085;
  gaugeGroup.add(dialRim);

  const gaugeNeedle = new THREE.Group();
  gaugeNeedle.position.z = 0.098;
  const nBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.30, 0.02),
    makeGlossMat('#f43f5e', { emissiveIntensity: 0.55 }),
  );
  nBlade.position.y = 0.11;
  gaugeNeedle.add(nBlade);
  const pFrac = clamp(gas.pressureAtm / 8.0, 0, 1);
  gaugeNeedle.rotation.z = lerp(Math.PI * 0.72, -Math.PI * 0.72, pFrac);
  gaugeGroup.add(gaugeNeedle);
  group.add(gaugeGroup);

  // Particulas de gas animables
  const particleRadius = 0.095 * gas.gas.radiusScale;
  const pGeo = new THREE.SphereGeometry(particleRadius, 12, 12);
  const pMat = makeGlossMat(gas.gas.colorHex, {
    emissive: gas.gas.colorHex,
    emissiveIntensity: 0.34,
    roughness: 0.18,
  });
  const rand = seededRandom(409 + params.gasId.charCodeAt(0) * 13);
  const targetSpeed = gasSpeedVisual(gas.vRmsMs);
  const particles = [];
  const innerWallR = chamberR - particleRadius - 0.06;

  for (let i = 0; i < params.count; i++) {
    const rad = Math.sqrt(rand()) * innerWallR;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = lerp(baseTopY + particleRadius + 0.08, maxY - particleRadius - 0.08, rand());

    const dir = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
    if (dir.lengthSq() < 1e-4) dir.set(1, 0.3, -0.5);
    dir.normalize().multiplyScalar(targetSpeed * lerp(0.76, 1.24, rand()));

    const mesh = new THREE.Mesh(pGeo, pMat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    particles.push({ mesh, x, y, z, vx: dir.x, vy: dir.y, vz: dir.z });
  }

  group.userData.gasSim = {
    particles,
    radius: chamberR - 0.06,
    particleRadius,
    minY: baseTopY + 0.06,
    maxY,
    baseTopY,
    pistonGroup,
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
  const worldKey = String(state.worldId ?? '').toUpperCase();
  const worldGravity = GRAVITY_WORLDS[worldKey]?.g;
  const gravity = Math.max(0.1, numOr(state.gravity, worldGravity ?? 9.81));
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
  return { params, metrics, t };
}

/**
 * Renderiza suelo con marcas cada 5 m, lanzador a angleDeg, arco parabolico punteado,
 * diana en targetDistanceM, esfera del proyectil y 3 THREE.ArrowHelper (vx, vy, g).
 */
export function renderProjectileScene(group, state = {}) {
  clearGroup(group);
  const { params, metrics, t } = resolveProjectileInput(state);
  const sample = sampleProjectileAt(t, params);
  const trajectory = buildProjectileTrajectory(params, 56);

  const spanM = Math.max(36, params.targetDistanceM + 6, Math.min(metrics.rangeM + 5, 95));
  const scale = spanM <= 48 ? 0.25 : 12.0 / spanM;
  const xOrigin = -5.6;
  const yGround = -1.65;
  const toWorld = (xm, ym, z = 0) => new THREE.Vector3(xOrigin + xm * scale, yGround + ym * scale, z);

  // Suelo segun planeta (Tierra, Luna, Marte)
  const groundColor = params.gravity < 2.2 ? '#1e293b' : params.gravity < 5.0 ? '#451a14' : '#0f172a';
  const floorLen = (spanM + 8) * scale;
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(floorLen, 0.22, 3.8),
    makeMetalMat(groundColor, 0.78, 0.14),
  );
  ground.position.set(xOrigin + (spanM * 0.5) * scale, yGround - 0.11, 0);
  group.add(ground);

  // Marcas de distancia cada 5 m
  const tickStep = 5;
  const tickMat = new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.7 });
  for (let m = 0; m <= spanM; m += tickStep) {
    const isMajor = m % 10 === 0;
    const tx = xOrigin + m * scale;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.055 : 0.032, 0.015, isMajor ? 2.8 : 1.6),
      tickMat,
    );
    tick.position.set(tx, yGround + 0.008, 0);
    group.add(tick);
    if (isMajor && m <= 80) {
      const lbl = makeLabelSprite(`${m}m`, { color: '#cbd5e1', fontSize: 22, heightWorld: 0.26 });
      if (lbl) {
        lbl.position.set(tx, yGround - 0.36, 1.45);
        group.add(lbl);
      }
    }
  }

  // Plataforma y lanzador inclinado a angleDeg
  if (params.y0 > 0.05) {
    const towerH = params.y0 * scale;
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, towerH, 0.9),
      makeMetalMat('#334155', 0.42, 0.68),
    );
    tower.position.set(xOrigin, yGround + towerH * 0.5, 0);
    group.add(tower);
  }

  const launchPos = toWorld(0, params.y0, 0);
  const basePed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 0.28, 18),
    makeMetalMat('#334155', 0.35, 0.78),
  );
  basePed.position.set(launchPos.x, launchPos.y - 0.04, 0);
  group.add(basePed);

  const cannonPivot = new THREE.Group();
  cannonPivot.position.copy(launchPos);
  cannonPivot.rotation.z = (params.angleDeg * Math.PI) / 180;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 1.15, 16),
    makeMetalMat('#64748b', 0.24, 0.88),
  );
  barrel.rotation.z = -Math.PI / 2;
  barrel.position.x = 0.48;
  cannonPivot.add(barrel);

  const muzzle = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.022, 8, 18),
    makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.75 }),
  );
  muzzle.rotation.y = Math.PI / 2;
  muzzle.position.x = 1.05;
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
      opacity: 0.85,
    }),
  );
  arcLine.computeLineDistances();
  group.add(arcLine);

  // Diana circular brillante en targetDistanceM
  const targetHex = metrics.hitsTarget ? '#22c55e' : '#f59e0b';
  const targetR = Math.max(0.32, params.targetToleranceM * scale);
  const targetPos = toWorld(params.targetDistanceM, 0, 0);
  const targetOuter = new THREE.Mesh(
    new THREE.RingGeometry(targetR * 0.62, targetR, 32),
    makeGlossMat(targetHex, { emissive: targetHex, emissiveIntensity: 0.68, side: THREE.DoubleSide }),
  );
  targetOuter.rotation.x = -Math.PI / 2;
  targetOuter.position.set(targetPos.x, yGround + 0.02, 0);
  group.add(targetOuter);

  const targetCore = new THREE.Mesh(
    new THREE.CircleGeometry(targetR * 0.38, 28),
    makeGlossMat(targetHex, { emissive: targetHex, emissiveIntensity: 0.92, side: THREE.DoubleSide }),
  );
  targetCore.rotation.x = -Math.PI / 2;
  targetCore.position.set(targetPos.x, yGround + 0.026, 0);
  group.add(targetCore);

  // Marca de impacto estimado
  const landPos = toWorld(metrics.rangeM, 0, 0);
  const impactDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.05, 14),
    makeGlossMat(metrics.hitsTarget ? '#4ade80' : '#fb7185', { emissiveIntensity: 0.8 }),
  );
  impactDot.position.set(landPos.x, yGround + 0.03, 0);
  group.add(impactDot);

  // Esfera del proyectil y sombra vertical
  const ballPos = toWorld(sample.x, sample.y, 0);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 20),
    makeGlossMat('#f8fafc', { emissive: '#38bdf8', emissiveIntensity: 0.24, roughness: 0.14 }),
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

  // 3 flechas vectoriales THREE.ArrowHelper sobre la esfera (vx cian, vy ambar, g coral)
  const vScale = 0.082;
  const vxLen = Math.abs(sample.vx) * vScale;
  const vxArrow = new THREE.ArrowHelper(
    new THREE.Vector3(sample.vx >= 0 ? 1 : -1, 0, 0),
    ballPos,
    Math.max(0.01, vxLen),
    0x22d3ee,
    Math.min(0.32, Math.max(0.12, vxLen * 0.26)),
    0.16,
  );
  vxArrow.visible = vxLen > 0.08;
  group.add(vxArrow);

  const vyLen = Math.abs(sample.vy) * vScale;
  const vyArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, sample.vy >= 0 ? 1 : -1, 0),
    ballPos,
    Math.max(0.01, vyLen),
    0xf59e0b,
    Math.min(0.32, Math.max(0.12, vyLen * 0.26)),
    0.16,
  );
  vyArrow.visible = vyLen > 0.08;
  group.add(vyArrow);

  const gLen = clamp(0.58 + params.gravity * 0.12, 0.72, 2.0);
  const gArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    ballPos,
    gLen,
    0xfb7185,
    0.26,
    0.15,
  );
  group.add(gArrow);

  // Etiquetas compactas junto a las flechas
  if (vxArrow.visible) {
    const lblVx = makeLabelSprite('vx', { color: '#22d3ee', fontSize: 24, heightWorld: 0.26 });
    if (lblVx) {
      lblVx.position.set(ballPos.x + (sample.vx >= 0 ? 1 : -1) * (vxLen + 0.26), ballPos.y + 0.06, 0.15);
      group.add(lblVx);
    }
  }
  if (vyArrow.visible) {
    const lblVy = makeLabelSprite('vy', { color: '#f59e0b', fontSize: 24, heightWorld: 0.26 });
    if (lblVy) {
      lblVy.position.set(ballPos.x + 0.28, ballPos.y + (sample.vy >= 0 ? 1 : -1) * (vyLen + 0.18), 0.15);
      group.add(lblVy);
    }
  }
  const lblG = makeLabelSprite('g', { color: '#fb7185', fontSize: 24, heightWorld: 0.25 });
  if (lblG) {
    lblG.position.set(ballPos.x - 0.26, ballPos.y - gLen * 0.85, 0.15);
    group.add(lblG);
  }

  group.userData.projectile = { params, metrics, sample, trajectory, ball, vxArrow, vyArrow, gArrow };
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
  const coreMat = makeGlossMat(hex, {
    emissive: hex,
    emissiveIntensity: 1.15,
    roughness: 0.1,
    transparent: opacity < 0.99,
    opacity,
    depthWrite: opacity > 0.85,
  });
  const core = makeCylinderBetween(origin, end, radius, radius, coreMat, 14);
  if (core) bg.add(core);

  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex),
    transparent: true,
    opacity: opacity * 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = makeCylinderBetween(origin, end, radius * 2.5, radius * 2.5, haloMat, 14);
  if (halo) bg.add(halo);
  return bg;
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
 * Renderiza interfaz horizontal y=0 entre Medio 1 (n1) y bloque 3D translucido Medio 2 (n2),
 * normal punteada, emisor laser y 3 haces luminosos (incidente, reflejado y refractado/TIR).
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

  // Medio 1 superior (sutil si es aire, mas visible si es vidrio/agua/diamante)
  if (params.n1 > 1.05) {
    const topBlock = new THREE.Mesh(
      new THREE.BoxGeometry(blockW, blockH, blockD),
      makeGlassMat(media1.colorHex, clamp(media1.opacity * 0.65, 0.14, 0.36)),
    );
    topBlock.position.y = blockH * 0.5;
    group.add(topBlock);

    const topEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(blockW, blockH, blockD)),
      new THREE.LineBasicMaterial({ color: media1.colorHex, transparent: true, opacity: 0.38 }),
    );
    topEdges.position.y = blockH * 0.5;
    group.add(topEdges);
  }

  // Bloque 3D translucido Medio 2 inferior (y < 0)
  const lowerMat = makeGlassMat(media2.colorHex, clamp(media2.opacity, 0.22, 0.56), {
    emissive: media2.colorHex,
    emissiveIntensity: 0.08,
  });
  const lowerBlock = new THREE.Mesh(new THREE.BoxGeometry(blockW, blockH, blockD), lowerMat);
  lowerBlock.position.y = -blockH * 0.5;
  group.add(lowerBlock);

  const lowerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(blockW, blockH, blockD)),
    new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.45 }),
  );
  lowerEdges.position.y = -blockH * 0.5;
  group.add(lowerEdges);

  // Interfaz luminosa y = 0
  const iface = new THREE.Mesh(
    new THREE.BoxGeometry(blockW, 0.032, blockD),
    makeGlossMat(snell.totalInternalReflection ? '#f59e0b' : '#7dd3fc', {
      emissive: snell.totalInternalReflection ? '#f59e0b' : '#38bdf8',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.55,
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
  group.add(buildAngleArc(0.85, -incRad, 0, beamHex, 0.75));
  group.add(buildAngleArc(0.85, 0, incRad, '#f8fafc', 0.42));
  if (snell.criticalAngleDeg !== null) {
    const critRad = (snell.criticalAngleDeg * Math.PI) / 180;
    const critLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0.03),
        new THREE.Vector3(-Math.sin(critRad) * 2.1, Math.cos(critRad) * 2.1, 0.03),
      ]),
      new THREE.LineDashedMaterial({ color: '#fb7185', dashSize: 0.1, gapSize: 0.1, transparent: true, opacity: 0.65 }),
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

  // Cuerpo del emisor laser 3D
  const laserBody = new THREE.Group();
  laserBody.position.copy(emitterPos);
  laserBody.quaternion.setFromUnitVectors(UP_VEC, incDir);
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.72, 20),
    makeMetalMat('#1e293b', 0.3, 0.85),
  );
  housing.position.y = -0.36;
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16),
    makeGlossMat(beamHex, { emissive: beamHex, emissiveIntensity: 1.2 }),
  );
  laserBody.add(housing, lens);
  group.add(laserBody);

  // Haz 1: incidente
  group.add(buildLaserBeam(emitterPos, hit, 0.044, beamHex, 0.96));

  // Haz 2: reflejado (opacidad proporcional a reflectancePct hasta 100% en TIR)
  const refOpacity = clamp(snell.reflectancePct / 100, 0.09, 1.0);
  const refEnd = hit.clone().addScaledVector(refDir, rayLen);
  group.add(buildLaserBeam(hit, refEnd, 0.042, beamHex, refOpacity));

  // Haz 3: refractado (oculto si hay TIR, reemplazado por pulso guia de fibra optica)
  if (!snell.totalInternalReflection && snell.rays.refractedDir) {
    const trDir = new THREE.Vector3(snell.rays.refractedDir.x, snell.rays.refractedDir.y, 0).normalize();
    const trEnd = hit.clone().addScaledVector(trDir, rayLen);
    const trOpacity = clamp(snell.transmittancePct / 100, 0.14, 1.0);
    group.add(buildLaserBeam(hit, trEnd, 0.042, beamHex, trOpacity));
    const refrRad = (snell.refractedDeg * Math.PI) / 180;
    group.add(buildAngleArc(0.85, Math.PI, Math.PI - refrRad, '#38bdf8', 0.65));
  } else if (snell.totalInternalReflection) {
    // Guia de onda / fibra optica por rebotes internos sucesivos
    const fiberInfo = computeOpticalFiber({
      nCore: Math.max(params.n1, params.n2 + 0.04),
      nCladding: params.n2,
      launchDeg: clamp(90 - params.incidentDeg, 2, 60),
    });
    const bouncePts = [hit.clone()];
    const ceilingY = Math.min(2.2, Math.max(1.0, refEnd.y));
    const segDx = Math.max(0.95, Math.tan(incRad) * ceilingY);
    let bx = 0;
    let goingUp = true;
    for (let b = 0; b < 3 && bx < blockW * 0.48; b++) {
      bx += segDx;
      const by = goingUp ? ceilingY : 0;
      bouncePts.push(new THREE.Vector3(Math.min(blockW * 0.49, bx), by, 0));
      goingUp = !goingUp;
    }
    const bounceLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(bouncePts),
      new THREE.LineBasicMaterial({ color: beamHex, transparent: true, opacity: 0.72 }),
    );
    group.add(bounceLine);

    // Pulso luminoso viajando a lo largo del zigzag de fibra optica
    const totalSegs = Math.max(1, bouncePts.length - 1);
    const scaled = params.pulsePhase * totalSegs;
    const idx = Math.min(totalSegs - 1, Math.floor(scaled));
    const localU = scaled - idx;
    const pulsePos = new THREE.Vector3().lerpVectors(bouncePts[idx], bouncePts[idx + 1], localU);
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      makeGlossMat('#f8fafc', { emissive: beamHex, emissiveIntensity: 1.5 }),
    );
    pulse.position.copy(pulsePos);
    group.add(pulse);

    const pulseHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 14),
      new THREE.MeshBasicMaterial({
        color: beamHex,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pulseHalo.position.copy(pulsePos);
    group.add(pulseHalo);
    group.userData.opticalFiber = fiberInfo;
  }

  // Chispa en punto de incidencia
  const hotspot = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 14, 14),
    makeGlossMat('#ffffff', { emissive: beamHex, emissiveIntensity: 1.4 }),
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
