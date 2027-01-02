/**
 * @fileoverview Constructores 3D de realismo fisico PBR de estudio (MARCO v6.1.0),
 * animadores por frame y mini-graficos 2D para los 3 modulos curriculares de open-science-3d-lab:
 *   1F. Genetica de Mendel, Dominancia Incompleta, Grupos ABO y Herencia Ligada al X
 *   2F. Atomo Cuantico de Bohr, Configuracion Electronica y Prueba a la Llama
 *   3F. Osciladores de Hooke, Pendulo Planetario y Conservacion de Energia Mecanica
 *
 * ES module puro. Dependencias: 'three', './marco_studio.mjs' y los 3 modulos de src/science/.
 */

import * as THREE from 'three';
import {
  makeBorosilicateGlassMat,
  makeLiquidMat,
  makeBrushedMetalMat,
  makeOrganicCellMat,
  makeEmissiveGlowMat,
  getPlanetTexture,
  createBiconcaveRbcGeometry,
  createHelicalSpringGeometry,
  enableGroupShadows,
} from './marco_studio.mjs';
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
        if (obj.isSprite && mat.map && typeof mat.map.dispose === 'function') {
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

  // Media vaina de guisante abierta (cascara botanica concava)
  const podOuterMat = makeOrganicCellMat(0x166534, {
    roughness: 0.36,
    clearcoat: 0.45,
    sheen: 0.8,
    emissive: 0x052e16,
    emissiveIntensity: 0.1,
    side: THREE.DoubleSide,
  });
  const podInnerMat = makeOrganicCellMat(0x4ade80, {
    roughness: 0.42,
    clearcoat: 0.35,
    sheen: 0.7,
    emissive: 0x166534,
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });

  // Casco inferior de la vaina abierta usando media esfera alongada
  const podShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 28, 18, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54),
    podOuterMat,
  );
  podShell.scale.set(1.48, 0.76, 0.92);
  podShell.position.set(0, 0.42, 0);
  podShell.rotation.z = -0.06;
  g.add(podShell);

  // Revestimiento interno claro de la vaina
  const podLiner = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    podInnerMat,
  );
  podLiner.scale.set(1.42, 0.7, 0.86);
  podLiner.position.set(0, 0.43, 0);
  podLiner.rotation.z = -0.06;
  g.add(podLiner);

  // Borde engrosado de la vaina y pedunculo curvo
  const rimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 0.46, 0),
    new THREE.Vector3(-0.42, 0.42, 0.42),
    new THREE.Vector3(0.42, 0.4, 0.42),
    new THREE.Vector3(0.76, 0.44, 0),
    new THREE.Vector3(0.42, 0.4, -0.42),
    new THREE.Vector3(-0.42, 0.42, -0.42),
  ], true);
  const rimMesh = new THREE.Mesh(
    new THREE.TubeGeometry(rimCurve, 44, 0.036, 8, true),
    podOuterMat,
  );
  g.add(rimMesh);

  const peduncleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.76, 0.46, 0),
    new THREE.Vector3(-0.92, 0.52, -0.06),
    new THREE.Vector3(-1.02, 0.62, -0.1),
  ]);
  const peduncle = new THREE.Mesh(
    new THREE.TubeGeometry(peduncleCurve, 12, 0.032, 8, false),
    podOuterMat,
  );
  g.add(peduncle);

  // Semilla organica brillante acunada en el centro de la media vaina
  const seedMat = makeOrganicCellMat(colorHex, {
    roughness: 0.18,
    metalness: 0.03,
    clearcoat: 0.94,
    clearcoatRoughness: 0.12,
    sheen: 0.68,
    emissiveIntensity: 0.14,
  });
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.39, 32, 24), seedMat);
  seed.scale.set(1.06, 0.96, 1.0);
  seed.position.set(0.02, 0.52, 0);
  g.add(seed);

  // Hilo organico (hilum) y funiculo uniendola a la vaina
  const hilum = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.048, 0.13, 6, 10),
    makeOrganicCellMat(0xfef9c3, { roughness: 0.42, clearcoat: 0.3, emissiveIntensity: 0.06 }),
  );
  hilum.rotation.z = Math.PI / 2;
  hilum.position.set(0.02, 0.86, 0.12);
  g.add(hilum);

  // Dos semillas secundarias pequenas insinuadas a los lados en la vaina
  const miniSeedGeo = new THREE.SphereGeometry(0.17, 18, 14);
  const leftMini = new THREE.Mesh(miniSeedGeo, seedMat);
  leftMini.position.set(-0.46, 0.44, 0);
  g.add(leftMini);
  const rightMini = new THREE.Mesh(miniSeedGeo, seedMat);
  rightMini.position.set(0.49, 0.42, 0);
  g.add(rightMini);

  return g;
}

function buildHeartPetalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.18, 0.12, -0.34, 0.34, -0.22, 0.54);
  shape.bezierCurveTo(-0.14, 0.66, -0.02, 0.6, 0, 0.52);
  shape.bezierCurveTo(0.02, 0.6, 0.14, 0.66, 0.22, 0.54);
  shape.bezierCurveTo(0.34, 0.34, 0.18, 0.12, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 16,
  });

  // Curva organicamente el petalo en copa hacia arriba
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const arch = 0.18 * (y * y) - 0.16 * (x * x);
    pos.setZ(i, z + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildFlowerSpecimen(colorHex) {
  const g = new THREE.Group();

  // Tallo verde ligeramente arqueado y receptaculo botanico
  const stemMat = makeOrganicCellMat(0x15803d, {
    roughness: 0.38,
    clearcoat: 0.34,
    sheen: 0.72,
    emissive: 0x052e16,
    emissiveIntensity: 0.08,
  });
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, -0.04),
    new THREE.Vector3(0.02, 0.25, -0.02),
    new THREE.Vector3(0, 0.52, 0),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 14, 0.045, 10, false), stemMat);
  g.add(stem);

  // Receptaculo floral y 6 sepalos verdes
  const receptacle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), stemMat);
  receptacle.scale.set(1.15, 0.72, 1.15);
  receptacle.position.set(0, 0.52, 0);
  g.add(receptacle);

  const sepalGeo = new THREE.ConeGeometry(0.065, 0.24, 8);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const sepal = new THREE.Mesh(sepalGeo, stemMat);
    sepal.position.set(Math.cos(a) * 0.15, 0.5, Math.sin(a) * 0.15);
    sepal.rotation.z = -Math.cos(a) * 1.15;
    sepal.rotation.x = Math.sin(a) * 1.15;
    g.add(sepal);
  }

  // Cabeza floral inclinada suavemente hacia la camara
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0.02);
  head.rotation.x = 0.44;

  // Pistilo central y corona de estambres dorados
  const pistil = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 14),
    makeOrganicCellMat(0x84cc16, { roughness: 0.34, sheen: 0.75, emissiveIntensity: 0.12 }),
  );
  pistil.scale.set(1, 0.8, 1);
  pistil.position.y = 0.06;
  head.add(pistil);

  const filamentMat = makeOrganicCellMat(0xfef08a, { roughness: 0.35, emissiveIntensity: 0.15 });
  const antherMat = makeEmissiveGlowMat(0xfacc15, 1.05);
  const filamentGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.2, 8);
  const antherGeo = new THREE.SphereGeometry(0.036, 10, 8);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const stamen = new THREE.Group();
    stamen.rotation.y = a;
    const fil = new THREE.Mesh(filamentGeo, filamentMat);
    fil.position.set(0, 0.12, 0.11);
    fil.rotation.x = 0.36;
    stamen.add(fil);

    const anther = new THREE.Mesh(antherGeo, antherMat);
    anther.scale.set(1.2, 0.8, 0.9);
    anther.position.set(0, 0.21, 0.15);
    stamen.add(anther);
    head.add(stamen);
  }

  // 6 petalos acorazonados curvados con material aterciopelado
  const petalGeo = buildHeartPetalGeometry();
  const petalMat = makeOrganicCellMat(colorHex, {
    roughness: 0.42,
    metalness: 0.01,
    clearcoat: 0.26,
    clearcoatRoughness: 0.42,
    sheen: 0.96,
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.rotation.x = -Math.PI / 2 + 0.24;
    petal.position.set(0, 0.02 + (i % 2) * 0.018, 0.06);
    pivot.add(petal);
    head.add(pivot);
  }

  g.add(head);
  return g;
}

function buildAboRbcSpecimen(cell) {
  const g = new THREE.Group();

  // Eritrocito biconcavo biofisico real de Evans-Fung (marco_studio.mjs)
  const rbcRadius = 0.62;
  const rbcGeo = createBiconcaveRbcGeometry(rbcRadius, 46);
  const rbcMat = makeOrganicCellMat(0xdc2626, {
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.84,
    clearcoatRoughness: 0.16,
    sheen: 0.86,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.16,
  });
  const rbc = new THREE.Mesh(rbcGeo, rbcMat);
  rbc.position.y = 0.56;
  rbc.rotation.set(0.56, 0.18, -0.14);
  g.add(rbc);

  const hasA = cell.genotype.includes('IA');
  const hasB = cell.genotype.includes('IB');

  const stalkMat = makeBrushedMetalMat(0xe2e8f0, { roughness: 0.24, metalness: 0.78 });
  const antigenAMat = makeEmissiveGlowMat(0x22d3ee, 1.3);
  const antigenBMat = makeEmissiveGlowMat(0xfbbf24, 1.3);

  if (hasA || hasB) {
    const count = hasA && hasB ? 12 : 10;
    const stalkGeo = new THREE.CylinderGeometry(0.014, 0.016, 0.12, 8);
    const sphereGeo = new THREE.SphereGeometry(0.056, 14, 12);
    const coneGeo = new THREE.ConeGeometry(0.054, 0.115, 12);
    const prongGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6);

    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const isA = hasA && hasB ? i % 2 === 0 : hasA;
      const holder = new THREE.Group();
      const rx = Math.cos(a) * (rbcRadius - 0.03);
      const rz = Math.sin(a) * (rbcRadius - 0.03);
      const ry = (i % 2 === 0 ? 1 : -1) * 0.035;
      holder.position.set(rx, ry, rz);

      const radial = new THREE.Vector3(Math.cos(a), 0.14 * (i % 2 === 0 ? 1 : -1), Math.sin(a)).normalize();
      holder.quaternion.setFromUnitVectors(UP_VEC, radial);

      const stalk = new THREE.Mesh(stalkGeo, stalkMat);
      stalk.position.y = 0.06;
      holder.add(stalk);

      if (isA) {
        // Antigeno A: tallo proteico con esfera cian
        const tip = new THREE.Mesh(sphereGeo, antigenAMat);
        tip.position.y = 0.145;
        holder.add(tip);
      } else {
        // Antigeno B: horquilla/cono dorado distintivo
        const leftProng = new THREE.Mesh(prongGeo, antigenBMat);
        leftProng.position.set(-0.026, 0.125, 0);
        leftProng.rotation.z = 0.42;
        holder.add(leftProng);

        const rightProng = new THREE.Mesh(prongGeo, antigenBMat);
        rightProng.position.set(0.026, 0.125, 0);
        rightProng.rotation.z = -0.42;
        holder.add(rightProng);

        const tip = new THREE.Mesh(coneGeo, antigenBMat);
        tip.position.y = 0.175;
        holder.add(tip);
      }

      rbc.add(holder);
    }
  } else {
    // Grupo O (ii): membrana limpia sedosa con halo esmeralda donante universal
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.022, 12, 48),
      makeEmissiveGlowMat(0x10b981, 1.35, { transparent: true, opacity: 0.78 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    g.add(ring);
  }

  return g;
}

function buildSingleChromosome(isY, hasRecessiveMarker, baseColorHex) {
  const chrom = new THREE.Group();
  const armTop = isY ? 0.12 : 0.38;
  const armBot = isY ? -0.3 : -0.48;
  const r = isY ? 0.056 : 0.064;
  const baseCol = new THREE.Color(isY ? 0x38bdf8 : baseColorHex);
  const darkBandCol = baseCol.clone().multiplyScalar(0.45);
  const lightBandCol = baseCol.clone().lerp(new THREE.Color(0xf8fafc), 0.32);

  const chromatidMat = makeOrganicCellMat(baseCol, {
    roughness: 0.28,
    clearcoat: 0.78,
    sheen: 0.75,
    emissiveIntensity: 0.14,
  });
  const darkBandMat = makeOrganicCellMat(darkBandCol, {
    roughness: 0.34,
    clearcoat: 0.65,
    emissiveIntensity: 0.08,
  });
  const lightBandMat = makeOrganicCellMat(lightBandCol, {
    roughness: 0.26,
    clearcoat: 0.75,
    emissiveIntensity: 0.16,
  });

  // Dos cromatidas hermanas curvadas en forma de X (o Y acrocentrico corto)
  for (const side of [-1, 1]) {
    const spreadTop = isY ? 0.045 : 0.095;
    const spreadBot = isY ? 0.085 : 0.12;
    const pts = [
      new THREE.Vector3(side * spreadTop, armTop, side * 0.015),
      new THREE.Vector3(side * 0.032, 0.04, 0),
      new THREE.Vector3(side * spreadBot, armBot, -side * 0.015),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const armGeo = new THREE.TubeGeometry(curve, 24, r, 12, false);
    const armMesh = new THREE.Mesh(armGeo, chromatidMat);
    chrom.add(armMesh);

    // Telomeros redondeados en ambos extremos
    const capGeo = new THREE.SphereGeometry(r, 12, 10);
    const topCap = new THREE.Mesh(capGeo, chromatidMat);
    topCap.position.copy(pts[0]);
    chrom.add(topCap);
    const botCap = new THREE.Mesh(capGeo, chromatidMat);
    botCap.position.copy(pts[2]);
    chrom.add(botCap);

    // Bandas G alternadas (claras/oscuras) a lo largo de la cromatida
    const bandFractions = isY ? [0.68, 0.84] : [0.18, 0.32, 0.62, 0.76, 0.88];
    bandFractions.forEach((u, idx) => {
      const p = curve.getPoint(u);
      const tangent = curve.getTangent(u).normalize();
      const bandMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 1.07, r * 1.07, isY ? 0.045 : 0.052, 14),
        idx % 2 === 0 ? darkBandMat : lightBandMat,
      );
      bandMesh.position.copy(p);
      bandMesh.quaternion.setFromUnitVectors(UP_VEC, tangent);
      chrom.add(bandMesh);
    });
  }

  // Centromero metalico/proteico estrangulado
  const centro = new THREE.Mesh(
    new THREE.SphereGeometry(r * 1.24, 16, 12),
    makeBrushedMetalMat(0xe2e8f0, { roughness: 0.22, metalness: 0.82 }),
  );
  centro.scale.set(1.25, 0.78, 1.0);
  centro.position.y = 0.04;
  chrom.add(centro);

  // Marcador luminoso en el locus Xd (alelo recesivo)
  if (!isY && hasRecessiveMarker) {
    const glowMat = makeEmissiveGlowMat(0xfde047, 1.6);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.024, 12, 32), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.32;
    chrom.add(ring);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), makeEmissiveGlowMat(0xf97316, 1.7));
    orb.position.set(0.165, -0.32, 0.04);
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
  c1.position.set(-0.24, 0.56, 0);
  c1.rotation.y = 0.14;
  g.add(c1);

  const c2 = buildSingleChromosome(isMale, secondIsXd, cell.colorHex);
  c2.position.set(0.24, isMale ? 0.4 : 0.56, 0);
  c2.rotation.y = -0.14;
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
  const boardW = gridSpan + 1.45;
  const boardD = gridSpan + 1.45;

  // Chasis de mesa-vitrina Punnett en metal cepillado de estudio
  const chassisMat = makeBrushedMetalMat(0x1e293b, { roughness: 0.32, metalness: 0.82 });
  const trimMat = makeBrushedMetalMat(0x64748b, { roughness: 0.22, metalness: 0.88 });
  const accentTrimMat = makeBrushedMetalMat(0x38bdf8, { roughness: 0.24, metalness: 0.84 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(boardW, 0.22, boardD), chassisMat);
  deck.position.set(-0.22, -0.14, -0.22);
  board.add(deck);

  // Marco perimetral biselado de acero cepillado
  const outerRim = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.12, 0.07, boardD + 0.12),
    trimMat,
  );
  outerRim.position.set(-0.22, -0.24, -0.22);
  board.add(outerRim);

  const accentLip = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.04, 0.025, boardD + 0.04),
    accentTrimMat,
  );
  accentLip.position.set(-0.22, -0.025, -0.22);
  board.add(accentLip);

  // Divisores metalicos centrales de la cuadricula 2x2
  const dividerX = new THREE.Mesh(new THREE.BoxGeometry(gridSpan + 0.16, 0.08, 0.09), trimMat);
  dividerX.position.set(0, 0.01, 0);
  board.add(dividerX);

  const dividerZ = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, gridSpan + 0.16), trimMat);
  dividerZ.position.set(0, 0.01, 0);
  board.add(dividerZ);

  // Pedestal torneado de laboratorio
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.48, 0.56, 36),
    makeBrushedMetalMat(0x334155, { roughness: 0.34, metalness: 0.84 }),
  );
  pedestal.position.set(-0.22, -0.54, -0.22);
  board.add(pedestal);

  const pedestalCollar = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.045, 12, 40),
    trimMat,
  );
  pedestalCollar.rotation.x = Math.PI / 2;
  pedestalCollar.position.set(-0.22, -0.28, -0.22);
  board.add(pedestalCollar);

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

  // Placas de cabecera metalicas cepilladas para gametos parentales
  const headerPlateGeo = new THREE.BoxGeometry(1.04, 0.11, 0.5);
  const headerStripGeo = new THREE.BoxGeometry(0.92, 0.024, 0.06);
  const headerMetalMat = makeBrushedMetalMat(0x475569, { roughness: 0.24, metalness: 0.88 });
  const colGlowMat = makeEmissiveGlowMat(0x38bdf8, 1.15);
  const rowGlowMat = makeEmissiveGlowMat(0xa855f7, 1.15);

  for (let c = 0; c < 2; c += 1) {
    const cx = (c - 0.5) * step;
    const cz = -step * 0.5 - cellSize * 0.5 - 0.48;
    const plate = new THREE.Mesh(headerPlateGeo, headerMetalMat);
    plate.position.set(cx, 0.03, cz);
    board.add(plate);

    const strip = new THREE.Mesh(headerStripGeo, colGlowMat);
    strip.position.set(cx, 0.09, cz + 0.18);
    board.add(strip);

    const lbl = makeLabelSprite(`P2: ${cross.gametes2[c]}`, {
      fontSize: 24,
      heightWorld: 0.34,
      color: '#bae6fd',
      bg: 'rgba(15, 23, 42, 0.85)',
    });
    if (lbl) {
      lbl.position.set(cx, 0.35, cz);
      board.add(lbl);
    }
  }

  for (let r = 0; r < 2; r += 1) {
    const rx = -step * 0.5 - cellSize * 0.5 - 0.55;
    const rz = (r - 0.5) * step;
    const plate = new THREE.Mesh(headerPlateGeo, headerMetalMat);
    plate.rotation.y = Math.PI / 2;
    plate.position.set(rx, 0.03, rz);
    board.add(plate);

    const strip = new THREE.Mesh(headerStripGeo, rowGlowMat);
    strip.rotation.y = Math.PI / 2;
    strip.position.set(rx + 0.18, 0.09, rz);
    board.add(strip);

    const lbl = makeLabelSprite(`P1: ${cross.gametes1[r]}`, {
      fontSize: 24,
      heightWorld: 0.34,
      color: '#e9d5ff',
      bg: 'rgba(15, 23, 42, 0.85)',
    });
    if (lbl) {
      lbl.position.set(rx, 0.35, rz);
      board.add(lbl);
    }
  }

  // Celdas 2x2: placas de cristal borosilicato biselado iluminadas desde abajo por color fenotipico
  const glassPlateGeo = new THREE.BoxGeometry(cellSize - 0.06, 0.07, cellSize - 0.06);
  const bevelBaseGeo = new THREE.BoxGeometry(cellSize, 0.04, cellSize);
  const underGlowGeo = new THREE.BoxGeometry(cellSize - 0.2, 0.025, cellSize - 0.2);

  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      const cell = cross.grid[r * 2 + c];
      const cx = (c - 0.5) * step;
      const cz = (r - 0.5) * step;

      const cellGroup = new THREE.Group();
      cellGroup.position.set(cx, 0, cz);
      board.add(cellGroup);

      // Marco biselado inferior metalico
      const bevelBase = new THREE.Mesh(bevelBaseGeo, trimMat);
      bevelBase.position.y = -0.01;
      cellGroup.add(bevelBase);

      // Difusor retroiluminado desde abajo con el color fenotipico
      const underGlow = new THREE.Mesh(
        underGlowGeo,
        makeEmissiveGlowMat(cell.colorHex, 0.92, { transparent: true, opacity: 0.82 }),
      );
      underGlow.position.y = 0.012;
      cellGroup.add(underGlow);

      // Placa superior de cristal borosilicato biselado
      const glassPlate = new THREE.Mesh(
        glassPlateGeo,
        makeBorosilicateGlassMat(cell.colorHex, {
          opacity: 0.58,
          transmission: 0.78,
          roughness: 0.06,
          thickness: 0.22,
        }),
      );
      glassPlate.position.y = 0.055;
      cellGroup.add(glassPlate);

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
      specimen.position.y = 0.09;
      cellGroup.add(specimen);

      const cellLabel = makeLabelSprite(`${cell.genotype} · ${cell.phenotypeEs}`, {
        fontSize: 20,
        heightWorld: 0.28,
        color: '#f8fafc',
        bg: 'rgba(15, 23, 42, 0.88)',
        border: cell.colorHex,
      });
      if (cellLabel) {
        cellLabel.position.set(0, 1.24, 0.48);
        cellGroup.add(cellLabel);
      }
    }
  }

  enableGroupShadows(group);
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

  const protonMat = makeOrganicCellMat(0xef4444, {
    roughness: 0.22,
    clearcoat: 0.88,
    sheen: 0.72,
    emissive: 0xdc2626,
    emissiveIntensity: 0.26,
  });
  const neutronMat = makeBrushedMetalMat(0x64748b, {
    roughness: 0.34,
    metalness: 0.78,
  });
  const geo = new THREE.SphereGeometry(nucleonR, 18, 14);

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

  // Halo sutil de fuerza nuclear fuerte
  const coreGlow = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(0.36, packR + nucleonR * 1.25), 24, 18),
    makeBorosilicateGlassMat(0xf87171, {
      opacity: 0.16,
      transmission: 0.72,
      roughness: 0.14,
      depthWrite: false,
    }),
  );
  nucleus.add(coreGlow);

  return nucleus;
}

function buildQuantumProbabilityClouds() {
  const clouds = new THREE.Group();

  // Orbital 1s esferico en el centro
  const cloud1sMat = makeBorosilicateGlassMat(0x38bdf8, {
    opacity: 0.18,
    transmission: 0.78,
    roughness: 0.14,
    thickness: 0.45,
    depthWrite: false,
  });
  const orb1s = new THREE.Mesh(new THREE.SphereGeometry(0.92, 30, 22), cloud1sMat);
  clouds.add(orb1s);

  // Orbitales 2p bilobulados en mancuerna 3D sobre ejes X y Y
  const lobeGeo = new THREE.SphereGeometry(0.46, 22, 16);
  const cloud2pxMat = makeBorosilicateGlassMat(0x818cf8, {
    opacity: 0.18,
    transmission: 0.78,
    roughness: 0.15,
    thickness: 0.4,
    depthWrite: false,
  });
  const cloud2pyMat = makeBorosilicateGlassMat(0x22d3ee, {
    opacity: 0.18,
    transmission: 0.78,
    roughness: 0.15,
    thickness: 0.4,
    depthWrite: false,
  });

  // 2px (+X y -X)
  for (const dir of [-1, 1]) {
    const lobeX = new THREE.Mesh(lobeGeo, cloud2pxMat);
    lobeX.scale.set(1.55, 0.82, 0.82);
    lobeX.position.set(dir * 0.88, 0, 0);
    clouds.add(lobeX);
  }

  // 2py (+Y y -Y)
  for (const dir of [-1, 1]) {
    const lobeY = new THREE.Mesh(lobeGeo, cloud2pyMat);
    lobeY.scale.set(0.82, 1.55, 0.82);
    lobeY.position.set(0, dir * 0.88, 0);
    clouds.add(lobeY);
  }

  return clouds;
}

function buildBunsenBurner(flameColorHex) {
  const burner = new THREE.Group();

  const baseMetalMat = makeBrushedMetalMat(0x334155, { roughness: 0.34, metalness: 0.84 });
  const tubeMetalMat = makeBrushedMetalMat(0x94a3b8, { roughness: 0.2, metalness: 0.9 });
  const brassMat = makeBrushedMetalMat(0xd97706, { roughness: 0.22, metalness: 0.88 });
  const darkCollarMat = makeBrushedMetalMat(0x1e293b, { roughness: 0.38, metalness: 0.8 });

  // Base conica de metal cepillado
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.62, 0.22, 28), baseMetalMat);
  foot.position.y = 0.11;
  burner.add(foot);

  const footRim = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.032, 10, 32), tubeMetalMat);
  footRim.rotation.x = Math.PI / 2;
  footRim.position.y = 0.03;
  burner.add(footRim);

  // Toma lateral de gas con boquilla de laton
  const gasPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.44, 14), brassMat);
  gasPipe.rotation.z = Math.PI / 2;
  gasPipe.position.set(-0.34, 0.26, 0);
  burner.add(gasPipe);

  const gasNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.12, 14), brassMat);
  gasNozzle.rotation.z = Math.PI / 2;
  gasNozzle.position.set(-0.58, 0.26, 0);
  burner.add(gasNozzle);

  // Collarin regulador de aire con ventana oscura
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.24, 20), darkCollarMat);
  collar.position.y = 0.34;
  burner.add(collar);

  const airVent = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.3, 12),
    makeMetalMat(0x020617, 0.7, 0.2),
  );
  airVent.rotation.x = Math.PI / 2;
  airVent.position.y = 0.34;
  burner.add(airVent);

  // Tubo chimenea cromado
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 1.05, 22), tubeMetalMat);
  chimney.position.y = 0.96;
  burner.add(chimney);

  const chimneyRim = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.018, 10, 24), brassMat);
  chimneyRim.rotation.x = Math.PI / 2;
  chimneyRim.position.y = 1.48;
  burner.add(chimneyRim);

  // Asa de platino con soporte lateral y muestra incandescente en la punta
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.036, 0.62, 12),
    makeBrushedMetalMat(0x475569, { roughness: 0.35, metalness: 0.72 }),
  );
  handle.rotation.z = 0.72;
  handle.position.set(0.76, 1.48, 0.08);
  burner.add(handle);

  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.54, 1.66, 0.06),
    new THREE.Vector3(0.26, 1.84, 0.03),
    new THREE.Vector3(0.05, 1.9, 0),
  ]);
  const platinumWire = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 18, 0.012, 8, false),
    makeBrushedMetalMat(0xe2e8f0, { roughness: 0.14, metalness: 0.95 }),
  );
  burner.add(platinumWire);

  const wireLoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.01, 8, 18),
    makeBrushedMetalMat(0xf8fafc, { roughness: 0.12, metalness: 0.95 }),
  );
  wireLoop.position.set(0.02, 1.9, 0);
  wireLoop.rotation.y = Math.PI / 3;
  burner.add(wireLoop);

  const sampleBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 14, 12),
    makeEmissiveGlowMat(flameColorHex, 1.95),
  );
  sampleBead.position.set(0.02, 1.9, 0);
  burner.add(sampleBead);

  // Grupo de llama animable: cono interno azul caliente + penacho exterior en capas
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 1.48, 0);
  burner.add(flameGroup);

  const innerBlueCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.56, 20),
    makeEmissiveGlowMat(0x38bdf8, 1.65, { transparent: true, opacity: 0.85, depthWrite: false }),
  );
  innerBlueCone.position.y = 0.28;
  flameGroup.add(innerBlueCone);

  const midFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 1.05, 24),
    makeEmissiveGlowMat(flameColorHex, 1.55, { transparent: true, opacity: 0.6, depthWrite: false }),
  );
  midFlame.position.y = 0.54;
  flameGroup.add(midFlame);

  const outerPlume = new THREE.Mesh(
    new THREE.ConeGeometry(0.27, 1.45, 24),
    makeEmissiveGlowMat(flameColorHex, 1.25, { transparent: true, opacity: 0.28, depthWrite: false }),
  );
  outerPlume.position.y = 0.72;
  flameGroup.add(outerPlume);

  // Luz puntual del color de la llama iluminando el atomo y el banco
  const flameLight = new THREE.PointLight(new THREE.Color(flameColorHex), 2.4, 9.5, 1.6);
  flameLight.position.set(0, 0.82, 0.15);
  flameGroup.add(flameLight);

  return { burner, flameGroup, flameLight };
}

function buildPhotonWaveBeam(startX, length, colorHex) {
  const beamGroup = new THREE.Group();
  const points = [];
  const samples = 48;
  const cycles = 4.5;
  const amp = 0.24;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const x = startX + t * length;
    const y = Math.sin(t * cycles * Math.PI * 2) * amp * (0.5 + 0.5 * Math.sin(t * Math.PI));
    const z = Math.cos(t * cycles * Math.PI * 2) * amp * 0.22;
    points.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 68, 0.044, 10, false);
  const photonMat = makeEmissiveGlowMat(colorHex, 1.65);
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

  // Nubes de probabilidad cuantica translucidas (1s + 2p) coexistiendo con Bohr
  const quantumClouds = buildQuantumProbabilityClouds();
  group.add(quantumClouds);
  group.userData.quantumClouds = quantumClouds;

  // Anillos orbitales concentricos de Bohr en metal cepillado fino + electrones luminosos
  const baseRadii = [1.5, 2.5, 3.5, 4.5];
  const electronGeo = new THREE.SphereGeometry(0.135, 18, 14);
  const excitedElectronGeo = new THREE.SphereGeometry(0.175, 20, 16);
  const electronMat = makeEmissiveGlowMat(0x38bdf8, 1.48);
  const excitedElectronMat = makeEmissiveGlowMat(atom.flameColorHex ?? 0xfde047, 1.85);
  const bohrRingMat = makeBrushedMetalMat(0x64748b, { roughness: 0.24, metalness: 0.88 });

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
    shellGroup.rotation.x = i === 0 ? 0.12 : (i % 2 === 0 ? 0.2 : -0.2);
    shellGroup.rotation.y = i * 0.12;
    group.add(shellGroup);

    const isOuter = i === lastNonEmptyShell;
    const useExcitedRing = atom.excited && isOuter && atom.flameColorHex;
    const ringMat = useExcitedRing
      ? makeEmissiveGlowMat(atom.flameColorHex, 1.15, { transparent: true, opacity: 0.82 })
      : bohrRingMat;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, useExcitedRing ? 0.026 : 0.018, 12, 92),
      ringMat,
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

  // Prueba a la llama: Mechero Bunsen 3D abajo a la izquierda + foton cuantico a la derecha
  if (atom.excited && atom.flameColorHex) {
    const haloGroup = new THREE.Group();
    const haloSphere = new THREE.Mesh(
      new THREE.SphereGeometry(maxShellRadius * 0.62, 28, 20),
      makeBorosilicateGlassMat(atom.flameColorHex, {
        opacity: 0.16,
        transmission: 0.72,
        depthWrite: false,
      }),
    );
    haloGroup.add(haloSphere);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(maxShellRadius + 0.35, 0.04, 12, 72),
      makeEmissiveGlowMat(atom.flameColorHex, 1.35, {
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
    );
    haloGroup.add(haloRing);
    group.add(haloGroup);
    group.userData.emissionHalo = haloGroup;

    // Mechero Bunsen de laboratorio 3D debajo a la izquierda
    const { burner, flameGroup, flameLight } = buildBunsenBurner(atom.flameColorHex);
    const burnerScale = clamp(0.85 + maxShellRadius * 0.08, 0.9, 1.2);
    burner.scale.setScalar(burnerScale);
    burner.position.set(
      -(maxShellRadius * 0.76 + 0.85),
      -(maxShellRadius * 0.78 + 0.75),
      0.24,
    );
    group.add(burner);
    group.userData.bunsenFlame = flameGroup;
    group.userData.bunsenLight = flameLight;

    // Onda sinusoidal cuantica del foton emitido hacia la derecha
    const photonBeam = buildPhotonWaveBeam(maxShellRadius * 0.65, 2.3, atom.flameColorHex);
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
    bottomLabel.position.set(0, -(maxShellRadius + 0.72), 0);
    group.add(bottomLabel);
  }

  enableGroupShadows(group);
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

  if (group.userData.quantumClouds) {
    group.userData.quantumClouds.rotation.y += step * 0.14;
    group.userData.quantumClouds.rotation.z += step * 0.06;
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
  if (isExcited && group.userData.bunsenFlame) {
    const flickerY = 1 + 0.08 * Math.sin(t * 17.0) + 0.04 * Math.cos(t * 29.0);
    const flickerXZ = 1 + 0.05 * Math.cos(t * 13.0);
    group.userData.bunsenFlame.scale.set(flickerXZ, flickerY, flickerXZ);
    if (group.userData.bunsenLight) {
      group.userData.bunsenLight.intensity = 2.2 + 0.4 * Math.sin(t * 19.0);
    }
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

function buildGussetPlate(sizeX, sizeY, thickness, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(sizeX, 0);
  shape.lineTo(0, sizeY);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return new THREE.Mesh(geo, mat);
}

function buildUnitHelixSpringMesh(turns = 10.5, coilR = 0.22) {
  const geo = createHelicalSpringGeometry({
    startX: 0,
    endX: 1,
    radius: coilR,
    turns,
    wireRadius: 0.032,
    radialSegments: 12,
  });
  const mat = makeBrushedMetalMat(0xcbd5e1, {
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.55,
  });
  return new THREE.Mesh(geo, mat);
}

export function renderOscillatorScene(group, state = {}) {
  clearGroup(group);
  const params = resolveOscillatorParams(state);
  const osc = computeOscillatorState(params);
  group.userData.osc = osc;
  group.userData.params = params;

  const baseY = -1.45;
  const darkSteelMat = makeBrushedMetalMat(0x1e293b, { roughness: 0.34, metalness: 0.84 });
  const steelMat = makeBrushedMetalMat(0x475569, { roughness: 0.26, metalness: 0.88 });
  const chromeMat = makeBrushedMetalMat(0xe2e8f0, { roughness: 0.14, metalness: 0.95, clearcoat: 0.6 });
  const brassMat = makeBrushedMetalMat(0xf59e0b, { roughness: 0.15, metalness: 0.92, clearcoat: 0.5 });

  // Banco mecanico de acero cepillado con bisel perimetral y pernos de anclaje
  const bench = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.2, 2.55), darkSteelMat);
  bench.position.set(0.25, baseY - 0.1, 0);
  group.add(bench);

  const benchTrim = new THREE.Mesh(new THREE.BoxGeometry(8.92, 0.055, 2.66), steelMat);
  benchTrim.position.set(0.25, baseY - 0.21, 0);
  group.add(benchTrim);

  const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6);
  for (const bx of [-3.95, 4.45]) {
    for (const bz of [-1.08, 1.08]) {
      const bolt = new THREE.Mesh(boltGeo, chromeMat);
      bolt.position.set(bx, baseY + 0.02, bz);
      group.add(bolt);
    }
  }

  const rig = {
    system: params.system,
    params,
    wallAnchorX: -3.25,
    eqX: -1.15,
    springVisualScale: 1.5,
    blockHalfW: 0.38,
    hookOffset: 0.1,
    springMesh: null,
    blockMesh: null,
    pendulumPivot: null,
    maxBarH: 2.8,
    bars: {},
  };

  if (params.system === 'spring') {
    const railY = -0.35;
    const springY = railY + 0.38;
    const hasDamper = params.dampingRatio > 0;
    const springZ = hasDamper ? 0.12 : 0;

    // Pared fija izquierda de acero cepillado con cartelas triangulares de ingenieria civil
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.25, 1.48), steelMat);
    wall.position.set(rig.wallAnchorX - 0.15, railY + 0.02, 0);
    group.add(wall);

    // Cartelas triangulares de refuerzo uniendo la pared fija con el banco
    for (const gz of [-0.56, 0.56]) {
      const gusset = buildGussetPlate(0.62, 0.72, 0.06, darkSteelMat);
      gusset.position.set(rig.wallAnchorX, baseY + 0.01, gz);
      group.add(gusset);

      const rearGusset = buildGussetPlate(0.45, 0.65, 0.06, darkSteelMat);
      rearGusset.rotation.y = Math.PI;
      rearGusset.position.set(rig.wallAnchorX - 0.3, baseY + 0.01, gz);
      group.add(rearGusset);
    }

    // Placa y gancho fijo de anclaje en la pared (no se deforma al escalar el resorte)
    const anchorPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 22), brassMat);
    anchorPlate.rotation.z = Math.PI / 2;
    anchorPlate.position.set(rig.wallAnchorX + 0.035, springY, springZ);
    group.add(anchorPlate);

    const wallHook = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 10, 20), chromeMat);
    wallHook.position.set(rig.wallAnchorX + rig.hookOffset, springY, springZ);
    group.add(wallHook);

    // Bancada de riel rectificado cromado con soportes de extremo
    const railBed = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.14, 1.05), darkSteelMat);
    railBed.position.set(-1.05, railY - 0.16, 0);
    group.add(railBed);

    const railSupportL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.96), steelMat);
    railSupportL.position.set(-3.1, (railY - 0.16 + baseY) * 0.5, 0);
    group.add(railSupportL);

    const railSupportR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.96), steelMat);
    railSupportR.position.set(1.12, (railY - 0.16 + baseY) * 0.5, 0);
    group.add(railSupportR);

    // Dos barras guia cromadas rectificadas paralelas
    const rodGeo = new THREE.CylinderGeometry(0.045, 0.045, 4.5, 18);
    for (const rz of [-0.32, 0.32]) {
      const guideRod = new THREE.Mesh(rodGeo, chromeMat);
      guideRod.rotation.z = Math.PI / 2;
      guideRod.position.set(-1.05, railY - 0.02, rz);
      group.add(guideRod);
    }

    // Regla graduada frontal de precision (-A, x = 0, +A)
    const ampVisual = params.amplitudeM * rig.springVisualScale;
    const rulerBar = new THREE.Mesh(
      new THREE.BoxGeometry(4.45, 0.04, 0.16),
      makeBrushedMetalMat(0x334155, { roughness: 0.28, metalness: 0.82 }),
    );
    rulerBar.position.set(-1.05, railY - 0.11, 0.56);
    group.add(rulerBar);

    const tickMat = makeBrushedMetalMat(0xe2e8f0, { roughness: 0.2, metalness: 0.9 });
    for (let i = -8; i <= 8; i += 1) {
      const tx = rig.eqX + (i / 4) * (ampVisual * 0.5);
      if (tx < -3.15 || tx > 1.05) continue;
      const isMajor = i === 0 || Math.abs(i) === 4;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(isMajor ? 0.026 : 0.014, 0.02, isMajor ? 0.14 : 0.08),
        i === 0 ? makeEmissiveGlowMat(0x38bdf8, 1.35) : tickMat,
      );
      tick.position.set(tx, railY - 0.085, 0.56);
      group.add(tick);
    }

    const eqMark = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.16, 0.92),
      makeEmissiveGlowMat(0x38bdf8, 1.3),
    );
    eqMark.position.set(rig.eqX, railY - 0.11, 0);
    group.add(eqMark);

    const rulerMarks = [
      { x: rig.eqX - ampVisual, text: '-A', color: '#fbbf24' },
      { x: rig.eqX, text: 'x = 0', color: '#bae6fd' },
      { x: rig.eqX + ampVisual, text: '+A', color: '#fbbf24' },
    ];
    for (const m of rulerMarks) {
      const lbl = makeLabelSprite(m.text, {
        fontSize: 18,
        heightWorld: 0.25,
        color: m.color,
        bg: 'rgba(15, 23, 42, 0.86)',
      });
      if (lbl) {
        lbl.position.set(m.x, railY - 0.44, 0.62);
        group.add(lbl);
      }
    }

    // Resorte helicoidal metalico brillante de alta resolucion
    const springMesh = buildUnitHelixSpringMesh(10.5, 0.21);
    springMesh.position.set(rig.wallAnchorX + rig.hookOffset, springY, springZ);
    group.add(springMesh);
    rig.springMesh = springMesh;

    // Cilindro amortiguador hidraulico (dashpot) paralelo al resorte cuando oscDamping > 0
    const damperZ = -0.36;
    if (hasDamper) {
      const cylLen = 2.28;
      const cylCenterX = rig.wallAnchorX + 0.05 + cylLen * 0.5;

      // Tubo de vidrio borosilicato del amortiguador
      const damperGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.155, cylLen, 26, 1, true),
        makeBorosilicateGlassMat(0xbae6fd, { opacity: 0.52, transmission: 0.82, roughness: 0.06 }),
      );
      damperGlass.rotation.z = Math.PI / 2;
      damperGlass.position.set(cylCenterX, springY, damperZ);
      group.add(damperGlass);

      // Fluido hidraulico interior
      const damperFluid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.132, 0.132, cylLen - 0.08, 22),
        makeLiquidMat(0x38bdf8, { opacity: 0.58, transmission: 0.65 }),
      );
      damperFluid.rotation.z = Math.PI / 2;
      damperFluid.position.set(cylCenterX, springY, damperZ);
      group.add(damperFluid);

      // Tapas metalicas de ambos extremos del cilindro
      const capGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.09, 24);
      const capL = new THREE.Mesh(capGeo, brassMat);
      capL.rotation.z = Math.PI / 2;
      capL.position.set(rig.wallAnchorX + 0.06, springY, damperZ);
      group.add(capL);

      const capR = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 10, 24), brassMat);
      capR.rotation.y = Math.PI / 2;
      capR.position.set(rig.wallAnchorX + 0.05 + cylLen, springY, damperZ);
      group.add(capR);
    }

    // Carro/bloque maquinado de acero y laton con bujes lineales sobre el riel cromado
    const massScale = clamp(0.68 + 0.24 * Math.cbrt(params.massKg), 0.65, 1.32);
    const blockW = 0.74 * massScale;
    const blockH = 0.68 * massScale;
    const blockD = 0.72 * massScale;
    rig.blockHalfW = blockW * 0.5;

    const blockGroup = new THREE.Group();
    const blockY = railY - 0.02 + blockH * 0.5 + 0.06;

    // Chasis principal de acero cepillado
    const blockCore = new THREE.Mesh(new THREE.BoxGeometry(blockW, blockH, blockD), steelMat);
    blockGroup.add(blockCore);

    // Banda central y placa superior maquinada de laton pulido
    const brassCap = new THREE.Mesh(
      new THREE.BoxGeometry(blockW * 0.88, 0.1, blockD * 0.88),
      brassMat,
    );
    brassCap.position.y = blockH * 0.5 + 0.03;
    blockGroup.add(brassCap);

    const brassBand = new THREE.Mesh(
      new THREE.BoxGeometry(blockW + 0.03, blockH * 0.24, blockD + 0.03),
      brassMat,
    );
    blockGroup.add(brassBand);

    // Bujes lineales cromados abrazando las dos barras guia
    const bushingGeo = new THREE.CylinderGeometry(0.082, 0.082, blockW * 0.92, 16);
    for (const bz of [-0.32, 0.32]) {
      const bushing = new THREE.Mesh(bushingGeo, chromeMat);
      bushing.rotation.z = Math.PI / 2;
      bushing.position.set(0, -(blockY - (railY - 0.02)), bz);
      blockGroup.add(bushing);
    }

    // Gancho fijo en la cara izquierda del carro para recibir el resorte sin deformacion
    const blockHook = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 10, 20), chromeMat);
    blockHook.position.set(-(rig.blockHalfW + rig.hookOffset), springY - blockY, springZ);
    blockGroup.add(blockHook);

    // Embolo hidraulico acoplado al carro cuando oscDamping > 0
    if (hasDamper) {
      const localY = springY - blockY;
      // Mensula lateral desde el carro hasta el eje del amortiguador
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, Math.abs(damperZ) + 0.08), steelMat);
      arm.position.set(0, localY, damperZ * 0.5);
      blockGroup.add(arm);

      // Vastago cromado que penetra en el cilindro de vidrio
      const pistonOffset = 0.88;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, pistonOffset, 12), chromeMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(-pistonOffset * 0.5, localY, damperZ);
      blockGroup.add(rod);

      // Disco embolo de laton dentro del fluido hidraulico
      const pistonHead = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.07, 20), brassMat);
      pistonHead.rotation.z = Math.PI / 2;
      pistonHead.position.set(-pistonOffset, localY, damperZ);
      blockGroup.add(pistonHead);
    }

    blockGroup.position.set(rig.eqX, blockY, 0);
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
    // Portico mecanico de acero cepillado para pendulo planetario
    const centerX = -1.15;
    const pivotY = 2.05;
    const spanHalf = 1.32;

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, pivotY - baseY, 0.22), steelMat);
    postL.position.set(centerX - spanHalf, (pivotY + baseY) * 0.5, 0);
    group.add(postL);

    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.16, pivotY - baseY, 0.22), steelMat);
    postR.position.set(centerX + spanHalf, (pivotY + baseY) * 0.5, 0);
    group.add(postR);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(spanHalf * 2 + 0.36, 0.18, 0.26), steelMat);
    topBeam.position.set(centerX, pivotY + 0.06, 0);
    group.add(topBeam);

    // Cartelas triangulares de ingenieria civil en esquinas superiores y bases
    const topGussetL = buildGussetPlate(0.42, 0.42, 0.08, darkSteelMat);
    topGussetL.rotation.z = -Math.PI / 2;
    topGussetL.position.set(centerX - spanHalf + 0.08, pivotY - 0.03, 0);
    group.add(topGussetL);

    const topGussetR = buildGussetPlate(0.42, 0.42, 0.08, darkSteelMat);
    topGussetR.rotation.z = Math.PI;
    topGussetR.position.set(centerX + spanHalf - 0.08, pivotY - 0.03, 0);
    group.add(topGussetR);

    const botGussetL = buildGussetPlate(0.36, 0.42, 0.08, darkSteelMat);
    botGussetL.position.set(centerX - spanHalf + 0.08, baseY + 0.01, 0);
    group.add(botGussetL);

    const botGussetR = buildGussetPlate(0.36, 0.42, 0.08, darkSteelMat);
    botGussetR.rotation.y = Math.PI;
    botGussetR.position.set(centerX + spanHalf - 0.08, baseY + 0.01, 0);
    group.add(botGussetR);

    // Articulacion superior con rodamiento metalico (pistas + bolas visibles)
    const bearingGroup = new THREE.Group();
    bearingGroup.position.set(centerX, pivotY, 0.06);
    const outerRace = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 12, 28), steelMat);
    bearingGroup.add(outerRace);
    const innerRace = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 12, 24), brassMat);
    bearingGroup.add(innerRace);
    const ballGeo = new THREE.SphereGeometry(0.028, 10, 8);
    for (let b = 0; b < 8; b += 1) {
      const a = (b / 8) * Math.PI * 2;
      const ball = new THREE.Mesh(ballGeo, chromeMat);
      ball.position.set(Math.cos(a) * 0.132, Math.sin(a) * 0.132, 0);
      bearingGroup.add(ball);
    }
    const axlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 18), chromeMat);
    axlePin.rotation.x = Math.PI / 2;
    axlePin.position.z = -0.05;
    bearingGroup.add(axlePin);
    group.add(bearingGroup);

    const visualLen = clamp(1.35 + params.lengthM * 0.52, 1.45, 2.85);
    const bobR = clamp(0.24 + 0.08 * Math.cbrt(params.massKg), 0.24, 0.42);
    const worldHex = WORLD_ACCENT_HEX[params.worldId] ?? '#38bdf8';

    const pivotGroup = new THREE.Group();
    pivotGroup.position.set(centerX, pivotY, 0.06);
    group.add(pivotGroup);

    // Varilla cromada pulida con collarin roscado
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, visualLen, 16), chromeMat);
    rod.position.y = -visualLen * 0.5;
    pivotGroup.add(rod);

    const bobCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.1, 16), steelMat);
    bobCollar.position.y = -visualLen + bobR + 0.02;
    pivotGroup.add(bobCollar);

    // Esfera de laton pulido con aro ecuatorial mecanizado
    const bob = new THREE.Mesh(new THREE.SphereGeometry(bobR, 30, 22), brassMat);
    bob.position.y = -visualLen;
    pivotGroup.add(bob);

    const bobBand = new THREE.Mesh(
      new THREE.TorusGeometry(bobR * 0.995, 0.014, 10, 32),
      chromeMat,
    );
    bobBand.rotation.x = Math.PI / 2;
    bobBand.position.y = -visualLen;
    pivotGroup.add(bobBand);

    rig.pendulumPivot = pivotGroup;

    // Disco de horizonte planetario texturizado en la base con getPlanetTexture(oscWorld)
    const planetTex = getPlanetTexture(params.worldId);
    const horizonMat = new THREE.MeshStandardMaterial({
      map: planetTex,
      color: planetTex ? 0xffffff : new THREE.Color(worldHex),
      roughness: 0.62,
      metalness: 0.12,
    });
    const planetDome = new THREE.Mesh(new THREE.SphereGeometry(1.16, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), horizonMat);
    planetDome.scale.set(1, 0.17, 1);
    planetDome.position.set(centerX, baseY + 0.01, 0);
    group.add(planetDome);

    const horizonBezel = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 12, 52), steelMat);
    horizonBezel.rotation.x = Math.PI / 2;
    horizonBezel.position.set(centerX, baseY + 0.03, 0);
    group.add(horizonBezel);

    const worldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.24, 0.02, 10, 52),
      makeEmissiveGlowMat(worldHex, 1.25, { transparent: true, opacity: 0.78 }),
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
      worldLabel.position.set(centerX, baseY + 0.36, 0.98);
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
      header.position.set(centerX, pivotY + 0.68, 0);
      group.add(header);
    }
  }

  // 3 torres 3D de energia dentro de tubos medidores de cristal borosilicato graduado
  const barSpec = [
    { key: 'ec', label: 'Ec', color: '#38bdf8', x: 2.05 },
    { key: 'ep', label: 'Ep', color: '#f59e0b', x: 2.75 },
    { key: 'etherm', label: 'Eterm', color: '#ef4444', x: 3.45 },
  ];

  // Barra superior de referencia de energia total E0
  const refLine = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.032, 0.04),
    makeEmissiveGlowMat(0x94a3b8, 0.85, { transparent: true, opacity: 0.65 }),
  );
  refLine.position.set(2.75, baseY + 0.08 + rig.maxBarH, -0.32);
  group.add(refLine);

  const energyTitle = makeLabelSprite('Energia (J)', {
    fontSize: 20,
    heightWorld: 0.3,
    color: '#e2e8f0',
    bg: 'rgba(15, 23, 42, 0.85)',
  });
  if (energyTitle) {
    energyTitle.position.set(2.75, baseY + 0.56 + rig.maxBarH, 0);
    group.add(energyTitle);
  }

  const tubeH = rig.maxBarH + 0.14;
  const glassTubeMat = makeBorosilicateGlassMat(0xdbeafe, {
    opacity: 0.38,
    transmission: 0.84,
    roughness: 0.05,
    thickness: 0.2,
  });
  const gradRingGeo = new THREE.TorusGeometry(0.242, 0.008, 8, 28);
  const gradRingMat = makeBrushedMetalMat(0x94a3b8, { roughness: 0.24, metalness: 0.85 });

  for (const spec of barSpec) {
    // Nucleo luminoso cilindrico escalable en Y a 60 fps
    const barGeo = new THREE.CylinderGeometry(0.165, 0.165, 1, 22);
    barGeo.translate(0, 0.5, 0);
    const barMat = makeEmissiveGlowMat(spec.color, 1.38);
    const barMesh = new THREE.Mesh(barGeo, barMat);
    barMesh.position.set(spec.x, baseY + 0.06, 0);
    barMesh.scale.y = 0.02;
    group.add(barMesh);
    rig.bars[spec.key] = barMesh;

    // Tubo medidor de cristal borosilicato graduado envolvente
    const glassTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.235, 0.235, tubeH, 28, 1, true),
      glassTubeMat,
    );
    glassTube.position.set(spec.x, baseY + 0.06 + tubeH * 0.5, 0);
    group.add(glassTube);

    // Anillos de graduacion (25%, 50%, 75%, 100%)
    for (const frac of [0.25, 0.5, 0.75, 1.0]) {
      const gRing = new THREE.Mesh(gradRingGeo, gradRingMat);
      gRing.rotation.x = Math.PI / 2;
      gRing.position.set(spec.x, baseY + 0.06 + rig.maxBarH * frac, 0);
      group.add(gRing);
    }

    // Zocalo y tapa superior de acero cepillado
    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.285, 0.09, 24), steelMat);
    baseCap.position.set(spec.x, baseY + 0.03, 0);
    group.add(baseCap);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.08, 24), steelMat);
    topCap.position.set(spec.x, baseY + 0.06 + tubeH + 0.02, 0);
    group.add(topCap);

    const lbl = makeLabelSprite(spec.label, {
      fontSize: 19,
      heightWorld: 0.28,
      color: spec.color,
      bg: 'rgba(15, 23, 42, 0.85)',
    });
    if (lbl) {
      lbl.position.set(spec.x, baseY - 0.36, 0.38);
      group.add(lbl);
    }
  }

  group.userData.rig = rig;
  updateOscillatorMotion(group, params.timeS, state);
  enableGroupShadows(group);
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
    const hookOffset = rig.hookOffset ?? 0;
    const span = Math.max(0.24, (blockX - rig.blockHalfW - hookOffset) - (rig.wallAnchorX + hookOffset));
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
