/**
 * @fileoverview Constructores 3D (estilo Bartosz Ciechanowski + PhET), animadores por frame
 * y mini-graficos 2D para los 3 modulos curriculares v6.0.0 de open-science-3d-lab:
 *   1F. Genetica de Mendel, Dominancia Incompleta, Grupos ABO y Herencia Ligada al X
 *   2F. Atomo Cuantico de Bohr, Configuracion Electronica y Prueba a la Llama
 *   3F. Osciladores de Hooke, Pendulo Planetario y Conservacion de Energia Mecanica
 *
 * ES module puro. Dependencias: 'three' y los 3 modulos de src/science/.
 */

import * as THREE from 'three';
import {
  TRAIT_PRESETS,
  computeMendelCross,
} from '../science/mendel_genetics.mjs';
import {
  ELEMENT_CATALOG,
  computeAtomState,
  computeBohrTransition,
} from '../science/atomic_orbitals.mjs';
import {
  OSCILLATOR_WORLDS,
  computeOscillatorState,
  sampleOscillatorTrajectory,
} from '../science/harmonic_energy.mjs';

const UP_VEC = new THREE.Vector3(0, 1, 0);
const PLOT_FONT = '600 9px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
const PLOT_FONT_SM = '500 8px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const MENDEL_DEFAULTS = Object.freeze({
  mendelian: Object.freeze(['Aa', 'Aa']),
  incomplete: Object.freeze(['Rr', 'Rr']),
  abo: Object.freeze(['IAi', 'IBi']),
  x_linked: Object.freeze(['XDXd', 'XDY']),
});

const WORLD_ACCENT_HEX = Object.freeze({
  TIERRA: '#38bdf8',
  LUNA: '#cbd5e1',
  MARTE: '#f97316',
  JUPITER: '#f59e0b',
});

// --- Utilidades compartidas --------------------------------------------------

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
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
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

function makeLabelSprite(text, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const fontSize = opts.fontSize ?? 26;
  const padX = opts.padX ?? 12;
  const padY = opts.padY ?? 7;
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
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 1, 1, canvas.width - 2, canvas.height - 2, Math.min(10, canvas.height * 0.35));
    ctx.stroke();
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
  const hWorld = opts.heightWorld ?? 0.34;
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(hWorld * aspect, hWorld, 1);
  return sprite;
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

// --- 1F. Genetica de Mendel y Grupos ABO -------------------------------------

function resolveSafeMendelCross(state = {}) {
  const rawTrait = String(state.mendelTraitId ?? state.traitId ?? 'GUISANTE_COLOR').trim();
  const traitId = TRAIT_PRESETS[rawTrait] ? rawTrait : 'GUISANTE_COLOR';
  const preset = TRAIT_PRESETS[traitId];
  const [defaultP1, defaultP2] = MENDEL_DEFAULTS[preset.mode] ?? ['Aa', 'Aa'];

  const rawP1 = state.mendelP1 ?? state.parent1 ?? defaultP1;
  const rawP2 = state.mendelP2 ?? state.parent2 ?? defaultP2;

  try {
    return computeMendelCross({ traitId, parent1: rawP1, parent2: rawP2 });
  } catch {
    // Revalida cada progenitor por separado con fallback al heterocigoto del modo actual
    let safeP1 = defaultP1;
    let safeP2 = defaultP2;
    try {
      computeMendelCross({ traitId, parent1: rawP1, parent2: defaultP2 });
      safeP1 = rawP1;
    } catch {
      safeP1 = defaultP1;
    }
    try {
      computeMendelCross({ traitId, parent1: defaultP1, parent2: rawP2 });
      safeP2 = rawP2;
    } catch {
      safeP2 = defaultP2;
    }
    return computeMendelCross({ traitId, parent1: safeP1, parent2: safeP2 });
  }
}

function buildPeaSpecimen(colorHex) {
  const g = new THREE.Group();
  const seedMat = makeGlossMat(colorHex, {
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
    emissiveIntensity: 0.14,
  });
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), seedMat);
  seed.scale.set(1.06, 0.94, 1.0);
  seed.position.y = 0.45;
  g.add(seed);

  // Hilo organico sutil en la parte superior
  const hilum = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.14, 6, 10),
    makeGlossMat('#fef9c3', { roughness: 0.42, clearcoat: 0.3, emissiveIntensity: 0.06 }),
  );
  hilum.rotation.z = Math.PI / 2;
  hilum.position.set(0, 0.81, 0.12);
  g.add(hilum);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.02, 8, 32),
    makeGlossMat(colorHex, { emissiveIntensity: 0.4, transparent: true, opacity: 0.55 }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.05;
  g.add(halo);
  return g;
}

function buildFlowerSpecimen(colorHex) {
  const g = new THREE.Group();

  // Tallo verde y caliz
  const stemMat = makeGlossMat('#15803d', { roughness: 0.35, clearcoat: 0.35, emissiveIntensity: 0.08 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.48, 12), stemMat);
  stem.position.y = 0.24;
  g.add(stem);

  const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 12), stemMat);
  calyx.rotation.x = Math.PI;
  calyx.position.y = 0.48;
  g.add(calyx);

  // Cabeza floral ligeramente inclinada hacia el observador
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  head.rotation.x = 0.38;

  // Centro dorado
  const centerMat = makeGlossMat('#facc15', {
    roughness: 0.26,
    clearcoat: 0.65,
    emissive: '#f59e0b',
    emissiveIntensity: 0.25,
  });
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), centerMat);
  center.scale.set(1, 0.65, 1);
  head.add(center);

  // 5 petalos radiales
  const petalMat = makeGlossMat(colorHex, {
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.72,
    emissiveIntensity: 0.15,
    side: THREE.DoubleSide,
  });
  const petalGeo = new THREE.SphereGeometry(0.24, 18, 14);
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.rotation.y = angle;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.scale.set(0.85, 0.24, 1.35);
    petal.position.set(0, 0.04, 0.34);
    petal.rotation.x = -0.18;
    petalPivot.add(petal);
    head.add(petalPivot);
  }

  g.add(head);
  return g;
}

function buildAboRbcSpecimen(cell) {
  const g = new THREE.Group();

  // Globulo rojo biconcavo mediante perfil Lathe
  const pts = [];
  const segs = 24;
  const maxR = 0.46;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const theta = -Math.PI / 2 + t * Math.PI;
    const r = Math.max(0.001, Math.cos(theta) * maxR);
    const rn = r / maxR;
    // Perfil biconcavo clasico (Evans-Fung simplificado)
    const halfThick = 0.095 + 0.135 * (rn ** 2) - 0.12 * (rn ** 4);
    const y = Math.sin(theta) >= 0 ? halfThick * Math.sin(theta) : halfThick * Math.sin(theta);
    pts.push(new THREE.Vector2(r, y));
  }
  const rbcGeo = new THREE.LatheGeometry(pts, 36);
  const rbcMat = makeGlossMat(cell.colorHex, {
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.9,
    emissiveIntensity: 0.18,
  });
  const rbc = new THREE.Mesh(rbcGeo, rbcMat);
  rbc.position.y = 0.46;
  rbc.rotation.x = 0.42;
  g.add(rbc);

  const hasA = cell.genotype.includes('IA');
  const hasB = cell.genotype.includes('IB');

  const stalkMat = makeMetalMat('#e2e8f0', 0.35, 0.5);
  const antigenAMat = makeGlossMat('#facc15', { emissive: '#f59e0b', emissiveIntensity: 0.45 });
  const antigenBMat = makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.45 });

  if (hasA || hasB) {
    const count = hasA && hasB ? 10 : 8;
    const stalkGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.11, 8);
    const sphereGeo = new THREE.SphereGeometry(0.055, 12, 10);
    const coneGeo = new THREE.ConeGeometry(0.055, 0.11, 12);

    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const isA = hasA && hasB ? i % 2 === 0 : hasA;
      const holder = new THREE.Group();
      const rx = Math.cos(a) * (maxR - 0.02);
      const rz = Math.sin(a) * (maxR - 0.02);
      holder.position.set(rx, 0.03 * (i % 2 === 0 ? 1 : -1), rz);

      const radial = new THREE.Vector3(Math.cos(a), 0.18, Math.sin(a)).normalize();
      holder.quaternion.setFromUnitVectors(UP_VEC, radial);

      const stalk = new THREE.Mesh(stalkGeo, stalkMat);
      stalk.position.y = 0.055;
      holder.add(stalk);

      const tip = new THREE.Mesh(isA ? sphereGeo : coneGeo, isA ? antigenAMat : antigenBMat);
      tip.position.y = 0.13;
      holder.add(tip);

      rbc.add(holder);
    }
  } else {
    // Grupo O: superficie limpia (donante universal) con aro esmeralda sutil
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.018, 8, 36),
      makeGlossMat('#22c55e', { emissive: '#22c55e', emissiveIntensity: 0.55, transparent: true, opacity: 0.65 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);
  }

  return g;
}

function buildSingleChromosome(isY, hasRecessiveMarker, baseColorHex) {
  const chrom = new THREE.Group();
  const h = isY ? 0.42 : 0.76;
  const r = isY ? 0.058 : 0.064;
  const armMat = makeGlossMat(isY ? '#38bdf8' : baseColorHex, {
    roughness: 0.24,
    clearcoat: 0.85,
    emissiveIntensity: 0.18,
  });

  // Dos cromatidas ligeramente cruzadas en el centromero
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 8, 14), armMat);
  leftArm.rotation.z = isY ? 0.14 : 0.16;
  leftArm.position.x = -0.02;
  chrom.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(r, isY ? h * 0.75 : h, 8, 14), armMat);
  rightArm.rotation.z = isY ? -0.14 : -0.16;
  rightArm.position.x = 0.02;
  if (isY) rightArm.position.y = -0.04;
  chrom.add(rightArm);

  // Centromero metalico
  const centro = new THREE.Mesh(
    new THREE.SphereGeometry(r * 1.28, 14, 12),
    makeMetalMat('#e2e8f0', 0.25, 0.75),
  );
  centro.position.y = isY ? 0.05 : 0.04;
  chrom.add(centro);

  // Marcador luminoso cuando porta el alelo recesivo Xd
  if (!isY && hasRecessiveMarker) {
    const glowMat = makeGlossMat('#fde047', {
      emissive: '#f97316',
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.48, 0.028, 10, 24), glowMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = -h * 0.34;
    chrom.add(band);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), glowMat);
    orb.position.set(0.11, -h * 0.34, 0.08);
    chrom.add(orb);
  }

  return chrom;
}

function buildXLinkedSpecimen(cell) {
  const g = new THREE.Group();
  const isMale = cell.genotype.includes('Y');
  const firstIsXd = cell.genotype.startsWith('Xd');
  const secondIsXd = !isMale && cell.genotype.endsWith('Xd');

  const c1 = buildSingleChromosome(false, firstIsXd, cell.colorHex);
  c1.position.set(-0.22, 0.52, 0);
  g.add(c1);

  const c2 = buildSingleChromosome(isMale, secondIsXd, cell.colorHex);
  c2.position.set(0.22, isMale ? 0.38 : 0.52, 0);
  g.add(c2);

  return g;
}

export function renderMendelScene(group, state = {}) {
  clearGroup(group);
  const cross = resolveSafeMendelCross(state);
  group.userData.cross = cross;

  const board = new THREE.Group();
  board.position.set(0, -0.25, 0);
  board.rotation.x = 0.16;
  group.add(board);

  const cellSize = 1.95;
  const gap = 0.22;
  const step = cellSize + gap;
  const gridSpan = cellSize * 2 + gap;
  const boardW = gridSpan + 1.35;
  const boardD = gridSpan + 1.35;

  // Base elevada de laboratorio con marco metalico
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(boardW, 0.22, boardD),
    makeGlossMat('#0f172a', { roughness: 0.38, metalness: 0.35, clearcoat: 0.45, emissiveIntensity: 0.05 }),
  );
  deck.position.set(-0.22, -0.14, -0.22);
  board.add(deck);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.08, 0.06, boardD + 0.08),
    makeMetalMat('#38bdf8', 0.28, 0.72),
  );
  trim.position.set(-0.22, -0.25, -0.22);
  board.add(trim);

  // Pedestal central
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.45, 0.55, 28),
    makeMetalMat('#1e293b', 0.42, 0.68),
  );
  pedestal.position.set(-0.22, -0.54, -0.22);
  board.add(pedestal);

  // Rotulo superior claro: traitId | ratioLabelEs
  const headerSprite = makeLabelSprite(`${cross.traitId} | ${cross.ratioLabelEs}`, {
    fontSize: 28,
    heightWorld: 0.46,
    color: '#f8fafc',
    bg: 'rgba(15, 23, 42, 0.9)',
    border: 'rgba(56, 189, 248, 0.55)',
  });
  if (headerSprite) {
    headerSprite.position.set(0, 2.38, -2.15);
    board.add(headerSprite);
  }

  const subSprite = makeLabelSprite(`P1 ${cross.parent1} x P2 ${cross.parent2}`, {
    fontSize: 20,
    heightWorld: 0.3,
    color: '#94a3b8',
    bg: 'rgba(15, 23, 42, 0.76)',
  });
  if (subSprite) {
    subSprite.position.set(0, 1.9, -2.15);
    board.add(subSprite);
  }

  // Cabeceras de gametos (columnas: gametes2, filas: gametes1)
  const pillGeo = new THREE.BoxGeometry(0.92, 0.12, 0.48);
  const colPillMat = makeGlossMat('#1e3a8a', { emissive: '#38bdf8', emissiveIntensity: 0.25 });
  const rowPillMat = makeGlossMat('#312e81', { emissive: '#a855f7', emissiveIntensity: 0.25 });

  for (let c = 0; c < 2; c += 1) {
    const cx = (c - 0.5) * step;
    const cz = -step * 0.5 - cellSize * 0.5 - 0.48;
    const pill = new THREE.Mesh(pillGeo, colPillMat);
    pill.position.set(cx, 0.04, cz);
    board.add(pill);

    const lbl = makeLabelSprite(`P2: ${cross.gametes2[c]}`, {
      fontSize: 24,
      heightWorld: 0.34,
      color: '#bae6fd',
      bg: 'rgba(15, 23, 42, 0.85)',
    });
    if (lbl) {
      lbl.position.set(cx, 0.34, cz);
      board.add(lbl);
    }
  }

  for (let r = 0; r < 2; r += 1) {
    const rx = -step * 0.5 - cellSize * 0.5 - 0.55;
    const rz = (r - 0.5) * step;
    const pill = new THREE.Mesh(pillGeo, rowPillMat);
    pill.rotation.y = Math.PI / 2;
    pill.position.set(rx, 0.04, rz);
    board.add(pill);

    const lbl = makeLabelSprite(`P1: ${cross.gametes1[r]}`, {
      fontSize: 24,
      heightWorld: 0.34,
      color: '#e9d5ff',
      bg: 'rgba(15, 23, 42, 0.85)',
    });
    if (lbl) {
      lbl.position.set(rx, 0.34, rz);
      board.add(lbl);
    }
  }

  // Celdas 2x2 con especimenes 3D
  const tileGeo = new THREE.BoxGeometry(cellSize, 0.1, cellSize);
  const frameGeo = new THREE.BoxGeometry(cellSize + 0.06, 0.05, cellSize + 0.06);

  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      const cell = cross.grid[r * 2 + c];
      const cx = (c - 0.5) * step;
      const cz = (r - 0.5) * step;

      const cellGroup = new THREE.Group();
      cellGroup.position.set(cx, 0, cz);
      board.add(cellGroup);

      const tile = new THREE.Mesh(
        tileGeo,
        makeGlossMat('#1e293b', {
          roughness: 0.3,
          metalness: 0.25,
          emissive: cell.colorHex,
          emissiveIntensity: 0.16,
        }),
      );
      tile.position.y = 0.02;
      cellGroup.add(tile);

      const frame = new THREE.Mesh(
        frameGeo,
        makeGlossMat(cell.colorHex, {
          roughness: 0.22,
          emissive: cell.colorHex,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.82,
        }),
      );
      frame.position.y = -0.01;
      cellGroup.add(frame);

      let specimen;
      if (cross.mode === 'mendelian') {
        specimen = buildPeaSpecimen(cell.colorHex);
      } else if (cross.mode === 'incomplete') {
        specimen = buildFlowerSpecimen(cell.colorHex);
      } else if (cross.mode === 'abo') {
        specimen = buildAboRbcSpecimen(cell);
      } else {
        specimen = buildXLinkedSpecimen(cell);
      }
      specimen.position.y = 0.08;
      cellGroup.add(specimen);

      const cellLabel = makeLabelSprite(`${cell.genotype} · ${cell.phenotypeEs}`, {
        fontSize: 20,
        heightWorld: 0.28,
        color: '#f8fafc',
        bg: 'rgba(15, 23, 42, 0.88)',
        border: cell.colorHex,
      });
      if (cellLabel) {
        cellLabel.position.set(0, 1.18, 0.45);
        cellGroup.add(cellLabel);
      }
    }
  }
}

export function drawMendelPlot(ctx, width, height, state = {}) {
  if (!ctx) return;
  drawPlotBackdrop(ctx, width, height);

  const cross = resolveSafeMendelCross(state);
  const entries = Object.entries(cross.phenotypeFrequencies);
  const padX = 8;
  const headerY = 13;

  ctx.font = PLOT_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`Fenotipos (${cross.ratioLabelEs})`, padX, headerY);

  ctx.font = PLOT_FONT_SM;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`${cross.parent1} x ${cross.parent2}`, width - padX, headerY);

  const startY = 24;
  const availH = Math.max(20, height - startY - 6);
  const rowCount = Math.max(1, entries.length);
  const rowStep = availH / rowCount;
  const barH = clamp(rowStep - 4, 6, 12);
  const labelW = Math.min(82, width * 0.36);
  const pctW = 30;
  const barX = padX + labelW + 4;
  const barMaxW = Math.max(24, width - barX - pctW - padX);

  entries.forEach(([phenoName, freq], idx) => {
    const cy = startY + idx * rowStep + rowStep * 0.5;
    const match = cross.grid.find((c) => c.phenotypeEs === phenoName);
    const barColor = match?.colorHex ?? '#38bdf8';
    const pct = Math.round(freq * 100);

    // Nombre fenotipico truncado si excede el ancho
    ctx.font = PLOT_FONT_SM;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#cbd5e1';
    const shortName = phenoName.length > 13 ? `${phenoName.slice(0, 12)}.` : phenoName;
    ctx.fillText(shortName, padX, cy);

    // Pista de fondo
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    drawRoundedRect(ctx, barX, cy - barH / 2, barMaxW, barH, 3);
    ctx.fill();

    // Barra de porcentaje
    const fillW = Math.max(3, barMaxW * clamp(freq, 0, 1));
    ctx.fillStyle = barColor;
    drawRoundedRect(ctx, barX, cy - barH / 2, fillW, barH, 3);
    ctx.fill();

    // Valor numerico
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`${pct}%`, width - padX, cy);
  });
}

// --- 2F. Atomo Cuantico de Bohr y Prueba a la Llama --------------------------

function resolveAtomState(state = {}) {
  const rawSym = String(state.atomSymbol ?? state.symbol ?? 'Na').trim();
  const matchedKey = Object.keys(ELEMENT_CATALOG).find(
    (k) => k.toLowerCase() === rawSym.toLowerCase(),
  );
  const symbol = matchedKey ?? 'Na';
  const el = ELEMENT_CATALOG[symbol];

  const rawCharge = Math.round(numOr(state.atomCharge ?? state.charge, 0));
  const charge = clamp(rawCharge, -4, el.atomicNumber);
  const excited = Boolean(state.atomExcited ?? state.excited ?? false);

  return computeAtomState({ symbol, charge, excited });
}

function buildFibonacciNucleus(protons, neutrons) {
  const nucleus = new THREE.Group();
  const total = Math.max(1, protons + neutrons);
  const nucleonR = clamp(0.32 / Math.cbrt(total), 0.11, 0.24);
  const packR = total === 1 ? 0 : nucleonR * Math.cbrt(total) * 0.92;

  const protonMat = makeGlossMat('#ef4444', {
    roughness: 0.2,
    clearcoat: 0.92,
    emissive: '#dc2626',
    emissiveIntensity: 0.28,
  });
  const neutronMat = makeGlossMat('#64748b', {
    roughness: 0.28,
    clearcoat: 0.72,
    emissive: '#334155',
    emissiveIntensity: 0.14,
  });
  const geo = new THREE.SphereGeometry(nucleonR, 16, 12);

  // Intercala protones y neutrones de forma uniforme
  const types = [];
  let pLeft = protons;
  let nLeft = neutrons;
  for (let i = 0; i < total; i += 1) {
    const pickProton = pLeft > 0 && (nLeft === 0 || (i % 2 === 0 ? pLeft >= nLeft : pLeft > nLeft));
    if (pickProton) {
      types.push('p');
      pLeft -= 1;
    } else if (nLeft > 0) {
      types.push('n');
      nLeft -= 1;
    } else {
      types.push('p');
      pLeft -= 1;
    }
  }

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < total; i += 1) {
    const mesh = new THREE.Mesh(geo, types[i] === 'p' ? protonMat : neutronMat);
    if (total > 1) {
      const y = 1 - (i / (total - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      // Distribuye volumen en esfera Fibonacci compacta
      const radialScale = Math.cbrt((i + 0.5) / total);
      const r = packR * (0.35 + 0.65 * radialScale);
      mesh.position.set(
        Math.cos(theta) * radiusAtY * r,
        y * r,
        Math.sin(theta) * radiusAtY * r,
      );
    }
    nucleus.add(mesh);
  }

  // Halo nuclear sutil
  const coreGlow = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(0.32, packR + nucleonR * 1.15), 24, 18),
    makeGlassMat('#f87171', 0.14, { emissive: '#ef4444', emissiveIntensity: 0.35 }),
  );
  nucleus.add(coreGlow);

  return nucleus;
}

function buildPhotonWaveBeam(startX, length, colorHex) {
  const beamGroup = new THREE.Group();
  const points = [];
  const samples = 44;
  const cycles = 4.5;
  const amp = 0.22;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const x = startX + t * length;
    const y = Math.sin(t * cycles * Math.PI * 2) * amp * (0.5 + 0.5 * Math.sin(t * Math.PI));
    const z = Math.cos(t * cycles * Math.PI * 2) * amp * 0.22;
    points.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.042, 10, false);
  const photonMat = makeGlossMat(colorHex, {
    roughness: 0.12,
    clearcoat: 1.0,
    emissive: colorHex,
    emissiveIntensity: 0.95,
  });
  const waveMesh = new THREE.Mesh(tubeGeo, photonMat);
  beamGroup.add(waveMesh);

  // Punta direccional del foton saliente
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 14), photonMat);
  arrow.rotation.z = -Math.PI / 2;
  arrow.position.set(startX + length + 0.1, 0, 0);
  beamGroup.add(arrow);

  return beamGroup;
}

export function renderAtomScene(group, state = {}) {
  clearGroup(group);
  const atom = resolveAtomState(state);
  group.userData.atom = atom;
  group.userData.animTime = 0;
  group.userData.electrons = [];

  // Nucleo compacto Fibonacci en el origen
  const nucleusGroup = buildFibonacciNucleus(atom.protons, atom.neutrons);
  group.add(nucleusGroup);
  group.userData.nucleusGroup = nucleusGroup;

  // Anillos orbitales concentricos (radios 1.5, 2.5, 3.5, 4.5)
  const baseRadii = [1.5, 2.5, 3.5, 4.5];
  const electronGeo = new THREE.SphereGeometry(0.135, 18, 14);
  const excitedElectronGeo = new THREE.SphereGeometry(0.175, 20, 16);
  const electronMat = makeGlossMat('#38bdf8', {
    roughness: 0.15,
    clearcoat: 0.95,
    emissive: '#0ea5e9',
    emissiveIntensity: 0.78,
  });
  const excitedElectronMat = makeGlossMat('#fde047', {
    roughness: 0.12,
    clearcoat: 1.0,
    emissive: '#facc15',
    emissiveIntensity: 1.1,
  });

  // Encuentra la ultima capa con electrones para resaltar el electron excitado exterior
  let lastNonEmptyShell = -1;
  for (let i = 0; i < atom.shells.length; i += 1) {
    if (atom.shells[i] > 0) lastNonEmptyShell = i;
  }

  let maxShellRadius = 1.5;

  for (let i = 0; i < atom.shells.length; i += 1) {
    const count = atom.shells[i];
    const radius = baseRadii[i] ?? (1.5 + i * 1.0);
    maxShellRadius = Math.max(maxShellRadius, radius);

    const shellGroup = new THREE.Group();
    // Inclinacion sutil alternada para dar lectura 3D limpia estilo libro de texto
    shellGroup.rotation.x = i === 0 ? 0.12 : (i % 2 === 0 ? 0.2 : -0.2);
    shellGroup.rotation.y = i * 0.12;
    group.add(shellGroup);

    const isOuter = i === lastNonEmptyShell;
    const ringColor = atom.excited && isOuter && atom.flameColorHex ? atom.flameColorHex : '#38bdf8';
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.022, 12, 84),
      makeGlossMat(ringColor, {
        roughness: 0.22,
        emissive: ringColor,
        emissiveIntensity: atom.excited && isOuter ? 0.65 : 0.25,
        transparent: true,
        opacity: atom.excited && isOuter ? 0.75 : 0.42,
      }),
    );
    shellGroup.add(ring);

    const angularSpeed = (1.35 / (1 + i * 0.55)) * (i % 2 === 0 ? 1 : -1);
    for (let j = 0; j < count; j += 1) {
      const isExcitedOuter = atom.excited && isOuter && j === count - 1;
      const angle = (j / Math.max(1, count)) * Math.PI * 2 + i * 0.5;
      const eRadius = isExcitedOuter ? radius + 0.22 : radius;

      const mesh = new THREE.Mesh(
        isExcitedOuter ? excitedElectronGeo : electronGeo,
        isExcitedOuter ? excitedElectronMat : electronMat,
      );
      mesh.position.set(Math.cos(angle) * eRadius, Math.sin(angle) * eRadius, 0);
      shellGroup.add(mesh);

      group.userData.electrons.push({
        mesh,
        shellRadius: eRadius,
        angle,
        angularSpeed,
        shellIndex: i,
        isExcitedOuter,
      });
    }
  }

  // Halo cuantico pulsante + haz ondulado de foton saliente cuando esta excitado
  if (atom.excited && atom.flameColorHex) {
    const haloGroup = new THREE.Group();
    const haloSphere = new THREE.Mesh(
      new THREE.SphereGeometry(maxShellRadius * 0.62, 28, 20),
      makeGlassMat(atom.flameColorHex, 0.16, {
        emissive: atom.flameColorHex,
        emissiveIntensity: 0.65,
      }),
    );
    haloGroup.add(haloSphere);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(maxShellRadius + 0.35, 0.045, 12, 72),
      makeGlossMat(atom.flameColorHex, {
        emissive: atom.flameColorHex,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.55,
      }),
    );
    haloGroup.add(haloRing);
    group.add(haloGroup);
    group.userData.emissionHalo = haloGroup;

    const photonBeam = buildPhotonWaveBeam(maxShellRadius * 0.65, 2.25, atom.flameColorHex);
    photonBeam.position.set(0, 0.25, 0.1);
    group.add(photonBeam);
    group.userData.photonBeam = photonBeam;
  }

  // Rotulo superior con longitud de onda y energia o configuracion electronica
  const titleText = atom.excited && atom.flameColorHex
    ? `${atom.symbol} | ${atom.photonWavelengthNm} nm (${atom.photonEnergyEv} eV)`
    : `${atom.symbol} (Z=${atom.protons}) | ${atom.electronConfig}`;

  const topLabel = makeLabelSprite(titleText, {
    fontSize: 24,
    heightWorld: 0.42,
    color: '#f8fafc',
    bg: 'rgba(15, 23, 42, 0.9)',
    border: atom.excited && atom.flameColorHex ? atom.flameColorHex : 'rgba(56, 189, 248, 0.55)',
  });
  if (topLabel) {
    topLabel.position.set(0, maxShellRadius + 0.85, 0);
    group.add(topLabel);
  }

  const chargeTag = atom.charge === 0
    ? atom.ionTypeEs
    : `${atom.ionTypeEs} (${atom.charge > 0 ? '+' : ''}${atom.charge})`;
  const bottomLabel = makeLabelSprite(`${atom.nameEs} | ${chargeTag}`, {
    fontSize: 19,
    heightWorld: 0.28,
    color: '#cbd5e1',
    bg: 'rgba(15, 23, 42, 0.76)',
  });
  if (bottomLabel) {
    bottomLabel.position.set(0, -(maxShellRadius + 0.7), 0);
    group.add(bottomLabel);
  }
}

export function updateAtomElectrons(group, dt = 0.016, state = {}) {
  if (!group || !group.userData) return;
  const step = clamp(numOr(dt, 0.016), 0, 0.1);
  group.userData.animTime = (group.userData.animTime ?? 0) + step;
  const t = group.userData.animTime;

  const electrons = group.userData.electrons ?? [];
  for (let i = 0; i < electrons.length; i += 1) {
    const e = electrons[i];
    e.angle += e.angularSpeed * step;
    e.mesh.position.set(
      Math.cos(e.angle) * e.shellRadius,
      Math.sin(e.angle) * e.shellRadius,
      0,
    );
    if (e.isExcitedOuter) {
      const pulse = 1 + 0.18 * Math.sin(t * 7.5);
      e.mesh.scale.setScalar(pulse);
    }
  }

  if (group.userData.nucleusGroup) {
    group.userData.nucleusGroup.rotation.y += step * 0.35;
    group.userData.nucleusGroup.rotation.x += step * 0.18;
  }

  const isExcited = Boolean(group.userData.atom?.excited ?? state.atomExcited);
  if (isExcited && group.userData.emissionHalo) {
    const haloScale = 1 + 0.07 * Math.sin(t * 5.2);
    group.userData.emissionHalo.scale.setScalar(haloScale);
    group.userData.emissionHalo.rotation.z = t * 0.45;
  }
  if (isExcited && group.userData.photonBeam) {
    group.userData.photonBeam.position.x = 0.12 * Math.sin(t * 8.0);
  }
}

export function drawAtomSpectrumPlot(ctx, width, height, state = {}) {
  if (!ctx) return;
  drawPlotBackdrop(ctx, width, height);

  const atom = resolveAtomState(state);
  const el = ELEMENT_CATALOG[atom.symbol];
  const minNm = 380;
  const maxNm = 750;
  const padX = 10;
  const barX = padX;
  const barW = Math.max(40, width - padX * 2);
  const barY = 22;
  const barH = Math.max(20, height - 42);

  // Encabezado del espectro
  ctx.font = PLOT_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`Espectro ${atom.symbol}`, padX, 12);

  const activeWl = atom.photonWavelengthNm ?? el?.flameTest?.wavelengthNm ?? null;
  const activeHex = atom.flameColorHex ?? el?.flameTest?.colorHex ?? '#facc15';
  ctx.font = PLOT_FONT_SM;
  ctx.textAlign = 'right';
  ctx.fillStyle = atom.excited ? activeHex : '#94a3b8';
  ctx.fillText(
    activeWl ? `${activeWl.toFixed(1)} nm` : 'Fundamental',
    width - padX,
    12,
  );

  // Barra oscura del espectro visible (380 a 750 nm)
  ctx.fillStyle = '#020617';
  drawRoundedRect(ctx, barX, barY, barW, barH, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Banda de referencia visible tenue en el borde inferior
  const specGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  specGrad.addColorStop(0.0, 'rgba(124, 58, 237, 0.45)');
  specGrad.addColorStop(0.22, 'rgba(37, 99, 235, 0.45)');
  specGrad.addColorStop(0.38, 'rgba(6, 182, 212, 0.45)');
  specGrad.addColorStop(0.52, 'rgba(34, 197, 94, 0.45)');
  specGrad.addColorStop(0.68, 'rgba(250, 204, 21, 0.45)');
  specGrad.addColorStop(0.84, 'rgba(249, 115, 22, 0.45)');
  specGrad.addColorStop(1.0, 'rgba(220, 38, 38, 0.45)');
  ctx.fillStyle = specGrad;
  ctx.fillRect(barX + 1, barY + barH - 5, barW - 2, 4);

  const nmToX = (nm) => barX + clamp((nm - minNm) / (maxNm - minNm), 0, 1) * barW;

  // Lineas Balmer de referencia del Hidrogeno (tenues)
  for (let nInit = 3; nInit <= 6; nInit += 1) {
    const tr = computeBohrTransition({ nInitial: nInit, nFinal: 2, atomicNumber: 1 });
    if (tr.wavelengthNm >= minNm && tr.wavelengthNm <= maxNm) {
      const lx = nmToX(tr.wavelengthNm);
      ctx.strokeStyle = tr.visibleColorHex ?? '#94a3b8';
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, barY + 2);
      ctx.lineTo(lx, barY + barH - 5);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Linea espectral activa del elemento
  if (Number.isFinite(activeWl)) {
    const inVisible = activeWl >= minNm && activeWl <= maxNm;
    const lx = nmToX(activeWl);
    const glowAlpha = atom.excited ? 0.55 : 0.25;

    ctx.fillStyle = activeHex;
    ctx.globalAlpha = glowAlpha;
    ctx.fillRect(lx - 4, barY + 1, 8, barH - 2);

    ctx.globalAlpha = atom.excited ? 1.0 : 0.72;
    ctx.fillRect(lx - 1.2, barY + 1, 2.4, barH - 2);
    ctx.globalAlpha = 1;

    if (!inVisible) {
      ctx.font = PLOT_FONT_SM;
      ctx.textAlign = activeWl < minNm ? 'left' : 'right';
      ctx.fillStyle = activeHex;
      ctx.fillText(
        activeWl < minNm ? 'UV <380' : 'IR >750',
        activeWl < minNm ? barX + 4 : barX + barW - 4,
        barY + barH * 0.45,
      );
    }
  }

  // Marcas de escala (400, 500, 600, 700 nm)
  ctx.font = PLOT_FONT_SM;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#94a3b8';
  for (const tick of [400, 500, 600, 700]) {
    const tx = nmToX(tick);
    ctx.fillRect(tx - 0.5, barY + barH, 1, 3);
    ctx.fillText(`${tick}`, tx, barY + barH + 4);
  }
}

// --- 3F. Osciladores de Hooke, Pendulo Planetario y Energia Mecanica ---------

function resolveOscillatorParams(state = {}, overrideTimeS = null) {
  const system = state.oscSystem === 'pendulum' || state.system === 'pendulum'
    ? 'pendulum'
    : 'spring';
  const massKg = clamp(numOr(state.oscMassKg ?? state.massKg, 1.0), 0.1, 20.0);
  const springKNm = clamp(numOr(state.oscSpringK ?? state.springKNm, 25.0), 1.0, 200.0);
  const lengthM = clamp(numOr(state.oscLengthM ?? state.lengthM, 1.5), 0.3, 5.0);
  const dampingRatio = clamp(numOr(state.oscDamping ?? state.dampingRatio, 0.0), 0.0, 0.95);
  const rawWorld = String(state.oscWorld ?? state.worldId ?? 'TIERRA').trim().toUpperCase();
  const worldId = OSCILLATOR_WORLDS[rawWorld] ? rawWorld : 'TIERRA';
  const timeS = Math.max(
    0,
    numOr(overrideTimeS !== null ? overrideTimeS : (state.oscTimeS ?? state.timeS), 0.0),
  );

  return {
    system,
    massKg,
    springKNm,
    lengthM,
    amplitudeM: 0.65,
    dampingRatio,
    worldId,
    timeS,
  };
}

function buildUnitHelixSpringMesh(turns = 10, coilR = 0.24) {
  const pts = [];
  const totalPts = 140;
  for (let i = 0; i <= totalPts; i += 1) {
    const t = i / totalPts;
    const x = t;
    // Extremos rectos cortos para anclaje limpio en pared y bloque
    const env = t < 0.06 ? t / 0.06 : t > 0.94 ? (1 - t) / 0.06 : 1;
    const theta = t * turns * Math.PI * 2;
    const y = Math.cos(theta) * coilR * env;
    const z = Math.sin(theta) * coilR * env;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 160, 0.036, 10, false);
  const mat = makeMetalMat('#94a3b8', 0.22, 0.85);
  return new THREE.Mesh(geo, mat);
}

export function renderOscillatorScene(group, state = {}) {
  clearGroup(group);
  const params = resolveOscillatorParams(state);
  const osc = computeOscillatorState(params);
  group.userData.osc = osc;
  group.userData.params = params;

  const baseY = -1.45;

  // Base de banco de laboratorio que aloja el portico y las columnas de energia
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.18, 2.4),
    makeGlossMat('#0f172a', { roughness: 0.42, metalness: 0.3, clearcoat: 0.35, emissiveIntensity: 0.04 }),
  );
  bench.position.set(0.25, baseY - 0.09, 0);
  group.add(bench);

  const rig = {
    system: params.system,
    params,
    wallAnchorX: -3.25,
    eqX: -1.15,
    springVisualScale: 1.5,
    blockHalfW: 0.38,
    springMesh: null,
    blockMesh: null,
    pendulumPivot: null,
    maxBarH: 2.8,
    bars: {},
  };

  if (params.system === 'spring') {
    const railY = -0.35;

    // Pared fija izquierda con placa metalica
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 2.2, 1.35),
      makeMetalMat('#334155', 0.38, 0.72),
    );
    wall.position.set(rig.wallAnchorX - 0.14, railY + 0.2, 0);
    group.add(wall);

    const anchorPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.08, 18),
      makeMetalMat('#38bdf8', 0.25, 0.75),
    );
    anchorPlate.rotation.z = Math.PI / 2;
    anchorPlate.position.set(rig.wallAnchorX + 0.02, railY + 0.35, 0);
    group.add(anchorPlate);

    // Riel horizontal pulido
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.12, 0.9),
      makeMetalMat('#1e293b', 0.3, 0.75),
    );
    rail.position.set(-1.1, railY - 0.12, 0);
    group.add(rail);

    // Marca de equilibrio x = 0
    const eqMark = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.16, 0.96),
      makeGlossMat('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 0.85 }),
    );
    eqMark.position.set(rig.eqX, railY - 0.11, 0);
    group.add(eqMark);

    const eqLabel = makeLabelSprite('x = 0', {
      fontSize: 18,
      heightWorld: 0.26,
      color: '#bae6fd',
      bg: 'rgba(15, 23, 42, 0.82)',
    });
    if (eqLabel) {
      eqLabel.position.set(rig.eqX, railY - 0.45, 0.48);
      group.add(eqLabel);
    }

    // Resorte helicoidal 3D unitario (se estira/comprime via scale.x)
    const springMesh = buildUnitHelixSpringMesh(10, 0.22);
    springMesh.position.set(rig.wallAnchorX, railY + 0.35, 0);
    group.add(springMesh);
    rig.springMesh = springMesh;

    // Bloque metalico escalado segun oscMassKg
    const massScale = clamp(0.68 + 0.24 * Math.cbrt(params.massKg), 0.65, 1.32);
    const blockW = 0.72 * massScale;
    const blockH = 0.68 * massScale;
    const blockD = 0.68 * massScale;
    rig.blockHalfW = blockW * 0.5;

    const blockGroup = new THREE.Group();
    const blockCore = new THREE.Mesh(
      new THREE.BoxGeometry(blockW, blockH, blockD),
      makeGlossMat('#38bdf8', {
        roughness: 0.22,
        metalness: 0.55,
        clearcoat: 0.85,
        emissive: '#0284c7',
        emissiveIntensity: 0.18,
      }),
    );
    blockGroup.add(blockCore);

    const blockTrim = new THREE.Mesh(
      new THREE.BoxGeometry(blockW + 0.04, 0.08, blockD + 0.04),
      makeMetalMat('#e2e8f0', 0.25, 0.82),
    );
    blockTrim.position.y = blockH * 0.42;
    blockGroup.add(blockTrim);

    blockGroup.position.set(rig.eqX, railY - 0.06 + blockH * 0.5, 0);
    group.add(blockGroup);
    rig.blockMesh = blockGroup;

    const header = makeLabelSprite(
      `Hooke | k=${params.springKNm.toFixed(1)} N/m | m=${params.massKg.toFixed(1)} kg | T=${osc.periodS.toFixed(2)} s`,
      {
        fontSize: 22,
        heightWorld: 0.38,
        color: '#f8fafc',
        bg: 'rgba(15, 23, 42, 0.9)',
        border: 'rgba(56, 189, 248, 0.5)',
      },
    );
    if (header) {
      header.position.set(-1.1, 2.35, 0);
      group.add(header);
    }
  } else {
    // Portico de pendulo planetario
    const centerX = -1.15;
    const pivotY = 2.05;
    const gantryMat = makeMetalMat('#334155', 0.34, 0.78);

    const postL = makeCylinderBetween(
      new THREE.Vector3(centerX - 1.45, baseY, -0.35),
      new THREE.Vector3(centerX - 1.15, pivotY, 0),
      0.07,
      0.09,
      gantryMat,
    );
    const postR = makeCylinderBetween(
      new THREE.Vector3(centerX + 1.45, baseY, -0.35),
      new THREE.Vector3(centerX + 1.15, pivotY, 0),
      0.07,
      0.09,
      gantryMat,
    );
    const beam = makeCylinderBetween(
      new THREE.Vector3(centerX - 1.25, pivotY, 0),
      new THREE.Vector3(centerX + 1.25, pivotY, 0),
      0.075,
      0.075,
      gantryMat,
    );
    if (postL) group.add(postL);
    if (postR) group.add(postR);
    if (beam) group.add(beam);

    const pivotHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.22, 20),
      makeMetalMat('#e2e8f0', 0.22, 0.85),
    );
    pivotHub.rotation.x = Math.PI / 2;
    pivotHub.position.set(centerX, pivotY, 0);
    group.add(pivotHub);

    const visualLen = clamp(1.35 + params.lengthM * 0.52, 1.45, 2.85);
    const bobR = clamp(0.24 + 0.08 * Math.cbrt(params.massKg), 0.24, 0.42);
    const worldHex = WORLD_ACCENT_HEX[params.worldId] ?? '#38bdf8';

    const pivotGroup = new THREE.Group();
    pivotGroup.position.set(centerX, pivotY, 0);
    group.add(pivotGroup);

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, visualLen, 12),
      makeMetalMat('#cbd5e1', 0.24, 0.85),
    );
    rod.position.y = -visualLen * 0.5;
    pivotGroup.add(rod);

    const bob = new THREE.Mesh(
      new THREE.SphereGeometry(bobR, 24, 18),
      makeGlossMat(worldHex, {
        roughness: 0.18,
        metalness: 0.45,
        clearcoat: 0.92,
        emissive: worldHex,
        emissiveIntensity: 0.22,
      }),
    );
    bob.position.y = -visualLen;
    pivotGroup.add(bob);
    rig.pendulumPivot = pivotGroup;

    // Anillo base de gravedad planetaria
    const worldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.04, 10, 48),
      makeGlossMat(worldHex, {
        emissive: worldHex,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.78,
      }),
    );
    worldRing.rotation.x = Math.PI / 2;
    worldRing.position.set(centerX, baseY + 0.04, 0);
    group.add(worldRing);

    const worldInfo = OSCILLATOR_WORLDS[params.worldId] ?? OSCILLATOR_WORLDS.TIERRA;
    const worldLabel = makeLabelSprite(
      `${worldInfo.id} ${worldInfo.gMs2.toFixed(2)} m/s²`,
      {
        fontSize: 20,
        heightWorld: 0.3,
        color: '#f8fafc',
        bg: 'rgba(15, 23, 42, 0.88)',
        border: worldHex,
      },
    );
    if (worldLabel) {
      worldLabel.position.set(centerX, baseY + 0.34, 0.95);
      group.add(worldLabel);
    }

    const header = makeLabelSprite(
      `Pendulo | L=${params.lengthM.toFixed(2)} m | T=${osc.periodS.toFixed(2)} s`,
      {
        fontSize: 22,
        heightWorld: 0.38,
        color: '#f8fafc',
        bg: 'rgba(15, 23, 42, 0.9)',
        border: worldHex,
      },
    );
    if (header) {
      header.position.set(centerX, pivotY + 0.65, 0);
      group.add(header);
    }
  }

  // 3 columnas 3D verticales dinamicas de energia a la derecha del portico
  const barSpec = [
    { key: 'ec', label: 'Ec', color: '#38bdf8', x: 2.05 },
    { key: 'ep', label: 'Ep', color: '#f59e0b', x: 2.75 },
    { key: 'etherm', label: 'Eterm', color: '#ef4444', x: 3.45 },
  ];

  // Marco de referencia de energia total
  const refLine = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.03, 0.04),
    makeGlossMat('#94a3b8', { emissive: '#cbd5e1', emissiveIntensity: 0.35, transparent: true, opacity: 0.6 }),
  );
  refLine.position.set(2.75, baseY + 0.08 + rig.maxBarH, -0.22);
  group.add(refLine);

  const energyTitle = makeLabelSprite('Energia (J)', {
    fontSize: 20,
    heightWorld: 0.3,
    color: '#e2e8f0',
    bg: 'rgba(15, 23, 42, 0.85)',
  });
  if (energyTitle) {
    energyTitle.position.set(2.75, baseY + 0.45 + rig.maxBarH, 0);
    group.add(energyTitle);
  }

  for (const spec of barSpec) {
    // Geometria unitaria anclada en y = 0 para escalar verticalmente a 60 fps
    const barGeo = new THREE.BoxGeometry(0.44, 1, 0.44);
    barGeo.translate(0, 0.5, 0);
    const barMat = makeGlossMat(spec.color, {
      roughness: 0.2,
      clearcoat: 0.88,
      emissive: spec.color,
      emissiveIntensity: 0.36,
    });
    const barMesh = new THREE.Mesh(barGeo, barMat);
    barMesh.position.set(spec.x, baseY + 0.04, 0);
    barMesh.scale.y = 0.02;
    group.add(barMesh);
    rig.bars[spec.key] = barMesh;

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.06, 0.52),
      makeMetalMat('#1e293b', 0.32, 0.72),
    );
    pad.position.set(spec.x, baseY + 0.01, 0);
    group.add(pad);

    const lbl = makeLabelSprite(spec.label, {
      fontSize: 19,
      heightWorld: 0.28,
      color: spec.color,
      bg: 'rgba(15, 23, 42, 0.85)',
    });
    if (lbl) {
      lbl.position.set(spec.x, baseY - 0.36, 0.36);
      group.add(lbl);
    }
  }

  group.userData.rig = rig;
  updateOscillatorMotion(group, params.timeS, state);
}

export function updateOscillatorMotion(group, timeS, state = {}) {
  const rig = group?.userData?.rig;
  if (!rig) return;

  const mergedState = {
    oscSystem: rig.system,
    oscMassKg: state.oscMassKg ?? rig.params.massKg,
    oscSpringK: state.oscSpringK ?? rig.params.springKNm,
    oscLengthM: state.oscLengthM ?? rig.params.lengthM,
    oscDamping: state.oscDamping ?? rig.params.dampingRatio,
    oscWorld: state.oscWorld ?? rig.params.worldId,
  };
  const params = resolveOscillatorParams(mergedState, timeS);
  const osc = computeOscillatorState(params);
  group.userData.osc = osc;

  if (rig.system === 'spring' && rig.blockMesh && rig.springMesh) {
    const blockX = rig.eqX + osc.displacementM * rig.springVisualScale;
    rig.blockMesh.position.x = blockX;
    const span = Math.max(0.24, (blockX - rig.blockHalfW) - rig.wallAnchorX);
    rig.springMesh.scale.x = span;
  } else if (rig.system === 'pendulum' && rig.pendulumPivot) {
    rig.pendulumPivot.rotation.z = osc.angleRad;
  }

  const eTotal = Math.max(1e-6, osc.totalInitialEnergyJ);
  if (rig.bars.ec) {
    rig.bars.ec.scale.y = Math.max(0.02, clamp(osc.kineticEnergyJ / eTotal, 0, 1) * rig.maxBarH);
  }
  if (rig.bars.ep) {
    rig.bars.ep.scale.y = Math.max(0.02, clamp(osc.potentialEnergyJ / eTotal, 0, 1) * rig.maxBarH);
  }
  if (rig.bars.etherm) {
    rig.bars.etherm.scale.y = Math.max(
      0.02,
      clamp(osc.thermalDissipatedJ / eTotal, 0, 1) * rig.maxBarH,
    );
  }
}

export function drawOscillatorEnergyPlot(ctx, width, height, state = {}, timeS = 0) {
  if (!ctx) return;
  drawPlotBackdrop(ctx, width, height);

  const params = resolveOscillatorParams(state, timeS);
  const durationS = 6.0;
  const samples = sampleOscillatorTrajectory(params, durationS, 72);
  const eMax = Math.max(1e-6, samples[0]?.totalInitialEnergyJ ?? 1);

  const padL = 10;
  const padR = 10;
  const plotX = padL;
  const plotY = 20;
  const plotW = Math.max(40, width - padL - padR);
  const plotH = Math.max(24, height - plotY - 12);

  // Encabezado y leyenda compacta
  ctx.font = PLOT_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('Ec', padL, 11);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('Ep', padL + 22, 11);

  const safeT = Math.max(0, numOr(timeS, 0));
  ctx.font = PLOT_FONT_SM;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`t=${safeT.toFixed(2)}s | E0=${eMax.toFixed(2)}J`, width - padR, 11);

  // Fondo de ejes y linea base
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plotX, plotY + plotH);
  ctx.lineTo(plotX + plotW, plotY + plotH);
  ctx.stroke();

  // Linea punteada de E_total
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.beginPath();
  ctx.moveTo(plotX, plotY + 2);
  ctx.lineTo(plotX + plotW, plotY + 2);
  ctx.stroke();
  ctx.restore();

  const toX = (t) => plotX + clamp(t / durationS, 0, 1) * plotW;
  const toY = (e) => plotY + plotH - clamp(e / eMax, 0, 1) * (plotH - 3);

  // Curva Ec(t) en cian
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < samples.length; i += 1) {
    const sx = toX(samples[i].timeS);
    const sy = toY(samples[i].kineticEnergyJ);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Curva Ep(t) en ambar
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < samples.length; i += 1) {
    const sx = toX(samples[i].timeS);
    const sy = toY(samples[i].potentialEnergyJ);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Marcador vertical en timeS (ciclico sobre la ventana de 6s)
  const displayT = safeT <= durationS ? safeT : (safeT % durationS);
  const mx = toX(displayT);
  const curOsc = computeOscillatorState({ ...params, timeS: displayT });

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mx, plotY);
  ctx.lineTo(mx, plotY + plotH);
  ctx.stroke();

  // Puntos instantaneos en Ec y Ep
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(mx, toY(curOsc.kineticEnergyJ), 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(mx, toY(curOsc.potentialEnergyJ), 2.6, 0, Math.PI * 2);
  ctx.fill();
}
