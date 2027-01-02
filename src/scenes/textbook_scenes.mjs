/**
 * @fileoverview Constructores 3D (estilo Bartosz Ciechanowski + PhET), animadores por frame
 * y mini-graficos 2D para los 3 modulos de libro de texto de open-science-3d-lab:
 *   1E. Osmosis, tonicidad y membrana plasmatica (eritrocito vs celula vegetal)
 *   2E. Estequiometria, reactivo limitante y conservacion de masa (Lavoisier)
 *   3E. Circuitos electricos DC 3D, Ley de Ohm, serie, paralelo y mixto
 *
 * ES module puro. Dependencias: 'three' y los 3 modulos de src/science/.
 */

import * as THREE from 'three';
import {
  OSMOSIS_CELL_PRESETS,
  SOLUTE_PRESETS,
  buildOsmosisTimeCourse,
  computeOsmosisState,
} from '../science/osmosis.mjs';
import {
  REACTION_PRESETS,
  checkEquationBalance,
  computeLimitingReactant,
} from '../science/stoichiometry.mjs';
import {
  CIRCUIT_TOPOLOGIES,
  REFERENCE_BULB_POWER_W,
  computeCircuitState,
} from '../science/circuits_ohm.mjs';
import {
  makeBorosilicateGlassMat,
  makeLiquidMat,
  makeBrushedMetalMat,
  makeOrganicCellMat,
  makeEmissiveGlowMat,
  createBiconcaveRbcGeometry,
  createLabBeakerGeometry,
  enableGroupShadows,
} from './marco_studio.mjs';

const UP_VEC = new THREE.Vector3(0, 1, 0);
const PLOT_FONT = '600 9px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
const PLOT_FONT_SM = '500 8px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const ATOM_PALETTE = Object.freeze({
  H: { hex: '#f8fafc', r: 0.085 },
  C: { hex: '#475569', r: 0.135 },
  N: { hex: '#3b82f6', r: 0.125 },
  O: { hex: '#ef4444', r: 0.12 },
  Na: { hex: '#a855f7', r: 0.145 },
  Cl: { hex: '#84cc16', r: 0.14 },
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

function makeCylinderBetween(p1, p2, radiusTop, radiusBottom, mat, radialSegments = 10) {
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

// --- 1E. Osmosis, Tonicidad y Membrana Plasmatica ----------------------------

function resolveOsmosisInput(state = {}) {
  const rawCell = String(state.osmCellType ?? state.cellType ?? 'eritrocito').trim().toLowerCase();
  const cellType = OSMOSIS_CELL_PRESETS[rawCell] ? rawCell : 'eritrocito';

  const rawSolute = String(state.osmSoluteId ?? state.soluteId ?? 'NaCl').trim();
  const soluteKey = Object.keys(SOLUTE_PRESETS).find(
    (k) => k.toLowerCase() === rawSolute.toLowerCase(),
  );
  const soluteId = soluteKey ?? 'NaCl';

  const extConcentrationM = clamp(
    numOr(state.osmExtConcM ?? state.osmExtConcentrationM ?? state.extConcentrationM, 0.15),
    0,
    1.5,
  );
  const intOsmolarityMosm = clamp(
    numOr(state.osmIntOsmolarityMosm ?? state.intOsmolarityMosm, 300),
    50,
    900,
  );
  const temperatureK = clamp(numOr(state.osmTemperatureK ?? state.temperatureK, 310.15), 273.15, 350);
  const useIdealVanTHoff = Boolean(state.osmUseIdealVanTHoff ?? state.useIdealVanTHoff ?? false);

  return {
    cellType,
    soluteId,
    extConcentrationM,
    intOsmolarityMosm,
    temperatureK,
    useIdealVanTHoff,
  };
}

function buildErythrocyteMesh(osm) {
  const cellGroup = new THREE.Group();
  const volRatio = clamp(osm.volumeRatio, 0.45, 1.55);
  const linearScale = Math.cbrt(volRatio);
  const isLysis = osm.cellState === 'LISIS_HEMOLISIS';
  const isCrenation = osm.cellState === 'CRENACION';

  let burstParticles = [];

  if (isLysis) {
    // Esferocito hinchado translucido a punto de ruptura osmotica
    const sphereGeo = new THREE.SphereGeometry(1.02, 36, 28);
    const lysisMat = makeOrganicCellMat(0xf87171, {
      sheen: 0.85,
      clearcoat: 0.7,
      roughness: 0.22,
      emissive: 0xdc2626,
      emissiveIntensity: 0.24,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bodyMesh = new THREE.Mesh(sphereGeo, lysisMat);
    bodyMesh.scale.setScalar(linearScale);
    cellGroup.add(bodyMesh);

    // Grieta de membrana desgarrada (anillo irregular + bordes evertidos)
    const tearRimMat = makeOrganicCellMat(0xfca5a5, {
      sheen: 0.85,
      clearcoat: 0.7,
      emissive: 0xef4444,
      emissiveIntensity: 0.62,
      roughness: 0.26,
    });
    const tearArc1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.46 * linearScale, 0.036, 10, 28, Math.PI * 1.45),
      tearRimMat,
    );
    tearArc1.position.set(0.36 * linearScale, 0.34 * linearScale, 0.64 * linearScale);
    tearArc1.rotation.set(0.45, 0.55, 0.25);
    cellGroup.add(tearArc1);

    const tearArc2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.38 * linearScale, 0.024, 8, 22, Math.PI * 1.1),
      makeEmissiveGlowMat(0xfef2f2, 0.9),
    );
    tearArc2.position.set(0.34 * linearScale, 0.31 * linearScale, 0.66 * linearScale);
    tearArc2.rotation.set(0.52, 0.48, -0.75);
    cellGroup.add(tearArc2);

    // Granulos de hemoglobina liberados desde la grieta
    const hbMat = makeOrganicCellMat(0xef4444, {
      sheen: 0.85,
      clearcoat: 0.75,
      emissive: 0xdc2626,
      emissiveIntensity: 0.52,
    });
    const hbGeo = new THREE.SphereGeometry(0.064, 12, 12);
    const rand = seededRandom(901);
    const tearDir = new THREE.Vector3(0.42, 0.38, 0.82).normalize();
    for (let i = 0; i < 20; i++) {
      const jitter = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
      const dir = i < 12 ? tearDir.clone().lerp(jitter, 0.42).normalize() : jitter;
      const dist = lerp(0.92, 1.68, rand());
      const mesh = new THREE.Mesh(hbGeo, hbMat);
      mesh.position.copy(dir).multiplyScalar(dist);
      mesh.scale.setScalar(lerp(0.75, 1.25, rand()));
      cellGroup.add(mesh);
      burstParticles.push({
        mesh,
        dir,
        phase: rand(),
        speed: lerp(0.32, 0.7, rand()),
        minR: 0.86 * linearScale,
        maxR: 1.74,
      });
    }
  } else if (isCrenation) {
    // Equinocito encogido con geometria biofisica base y espiculas organicas redondeadas
    const rbcGeo = createBiconcaveRbcGeometry(0.96, 44);
    const crenationMat = makeOrganicCellMat(0xdc2626, {
      sheen: 0.85,
      clearcoat: 0.7,
      roughness: 0.34,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.14,
    });
    const bodyMesh = new THREE.Mesh(rbcGeo, crenationMat);
    bodyMesh.scale.setScalar(linearScale);
    bodyMesh.rotation.x = 0.42;
    bodyMesh.rotation.z = -0.2;
    cellGroup.add(bodyMesh);

    const blebMat = makeOrganicCellMat(0xb91c1c, {
      sheen: 0.85,
      clearcoat: 0.72,
      roughness: 0.32,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.16,
    });
    const stemGeo = new THREE.CapsuleGeometry(0.068, 0.14, 8, 12);
    const tipGeo = new THREE.SphereGeometry(0.095, 12, 12);
    const spiculeCount = 24;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const spiculeGroup = new THREE.Group();
    spiculeGroup.rotation.copy(bodyMesh.rotation);
    for (let i = 0; i < spiculeCount; i++) {
      const yy = 1 - (i / (spiculeCount - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const ang = goldenAngle * i;
      const dir = new THREE.Vector3(Math.cos(ang) * rad, yy * 0.48, Math.sin(ang) * rad).normalize();
      const baseR = (0.58 + 0.34 * rad) * linearScale;
      const spicule = new THREE.Group();
      const stem = new THREE.Mesh(stemGeo, blebMat);
      stem.position.y = 0.08;
      const bulb = new THREE.Mesh(tipGeo, blebMat);
      bulb.position.y = 0.19;
      spicule.add(stem, bulb);
      spicule.position.copy(dir).multiplyScalar(baseR);
      spicule.quaternion.setFromUnitVectors(UP_VEC, dir);
      spiculeGroup.add(spicule);
    }
    cellGroup.add(spiculeGroup);
  } else {
    // Disco biconcavo biofisico exacto de Evans-Fung (NORMAL / isotonico)
    const rbcGeo = createBiconcaveRbcGeometry(1.08, 48);
    const rbcMat = makeOrganicCellMat(0xdc2626, {
      sheen: 0.85,
      clearcoat: 0.7,
      roughness: 0.26,
      emissive: 0x991b1b,
      emissiveIntensity: 0.14,
    });
    const bodyMesh = new THREE.Mesh(rbcGeo, rbcMat);
    const swellY = lerp(1.0, 1.38, clamp((volRatio - 1.0) / 0.42, 0, 1));
    bodyMesh.scale.set(linearScale, linearScale * swellY, linearScale);
    bodyMesh.rotation.x = 0.44;
    bodyMesh.rotation.z = -0.22;
    cellGroup.add(bodyMesh);
  }

  return {
    cellGroup,
    boundaryRadius: clamp(1.1 * linearScale, 0.8, 1.38),
    burstParticles,
  };
}

function buildPlantOsmosisMesh(osm) {
  const cellGroup = new THREE.Group();
  const isTurgid = osm.cellState === 'TURGENTE';
  const isPlasmolysis = osm.cellState === 'PLASMOLISIS';

  const hw = 1.24;
  const hh = 0.96;
  const hd = 0.84;
  const wallThick = 0.11;

  // Pared rigida de celulosa biselada en corte 3D (frente abierto para ver organelos y vacuola)
  const celluloseMat = makeOrganicCellMat(0x16a34a, {
    roughness: 0.4,
    clearcoat: 0.36,
    sheen: 0.58,
    emissive: 0x14532d,
    emissiveIntensity: isTurgid ? 0.22 : 0.12,
  });
  const bevelTrimMat = makeOrganicCellMat(0x22c55e, {
    roughness: 0.34,
    clearcoat: 0.45,
    sheen: 0.65,
    emissive: 0x15803d,
    emissiveIntensity: 0.18,
  });

  // 5 paneles prismáticos (trasero, superior, inferior, izquierdo, derecho) formando corte 3D
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, hh * 2, wallThick), celluloseMat);
  backWall.position.z = -hd;
  const topWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, wallThick, hd * 2), celluloseMat);
  topWall.position.y = hh;
  const botWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, wallThick, hd * 2), celluloseMat);
  botWall.position.y = -hh;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, hh * 2, hd * 2), celluloseMat);
  leftWall.position.x = -hw;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, hh * 2, hd * 2), celluloseMat);
  rightWall.position.x = hw;
  cellGroup.add(backWall, topWall, botWall, leftWall, rightWall);

  // Biseles cilindricos en las 12 aristas y esquinas redondeadas de la pared celular
  const corners = [
    new THREE.Vector3(-hw, -hh, -hd),
    new THREE.Vector3(hw, -hh, -hd),
    new THREE.Vector3(hw, hh, -hd),
    new THREE.Vector3(-hw, hh, -hd),
    new THREE.Vector3(-hw, -hh, hd),
    new THREE.Vector3(hw, -hh, hd),
    new THREE.Vector3(hw, hh, hd),
    new THREE.Vector3(-hw, hh, hd),
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  for (const [a, b] of edges) {
    const bevel = makeCylinderBetween(corners[a], corners[b], 0.088, 0.088, bevelTrimMat, 12);
    if (bevel) cellGroup.add(bevel);
  }
  const cornerGeo = new THREE.SphereGeometry(0.1, 12, 12);
  for (const c of corners) {
    const joint = new THREE.Mesh(cornerGeo, bevelTrimMat);
    joint.position.copy(c);
    cellGroup.add(joint);
  }

  // Plasmodesmos: canales citoplasmaticos atravesando la pared de celulosa
  const plasmoMat = makeEmissiveGlowMat(0x86efac, 0.72);
  const plasmoGeo = new THREE.CylinderGeometry(0.024, 0.024, wallThick * 1.45, 8);
  for (const side of [-1, 1]) {
    for (const py of [-0.42, 0.0, 0.42]) {
      const pore = new THREE.Mesh(plasmoGeo, plasmoMat);
      pore.rotation.z = Math.PI / 2;
      pore.position.set(side * hw, py, 0.12);
      cellGroup.add(pore);
    }
  }
  for (const px of [-0.55, 0.0, 0.55]) {
    const topPore = new THREE.Mesh(plasmoGeo, plasmoMat);
    topPore.position.set(px, hh, 0.1);
    const botPore = new THREE.Mesh(plasmoGeo, plasmoMat);
    botPore.position.set(px, -hh, 0.1);
    cellGroup.add(topPore, botPore);
  }

  // Protoplasto y membrana plasmatica: pegada en TURGENTE, desprendida en PLASMOLISIS
  const protoScale = isTurgid
    ? 0.93
    : isPlasmolysis
      ? clamp(lerp(0.5, 0.66, (osm.volumeRatio - 0.45) / 0.33), 0.48, 0.68)
      : 0.83;

  const membraneMat = makeOrganicCellMat(0x86efac, {
    sheen: 0.75,
    clearcoat: 0.65,
    emissive: 0x4ade80,
    emissiveIntensity: isTurgid ? 0.2 : 0.14,
    transparent: true,
    opacity: isTurgid ? 0.28 : 0.4,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const protoMesh = isPlasmolysis
    ? new THREE.Mesh(new THREE.SphereGeometry(0.94, 28, 22), membraneMat)
    : new THREE.Mesh(
        new THREE.BoxGeometry(hw * 1.82 * protoScale, hh * 1.8 * protoScale, hd * 1.76 * protoScale),
        membraneMat,
      );
  if (isPlasmolysis) {
    protoMesh.scale.set(1.12 * protoScale, 0.86 * protoScale, 0.8 * protoScale);
  }
  cellGroup.add(protoMesh);

  // Gran vacuola central de agua refractiva (makeLiquidMat)
  const vacScale = isTurgid ? 0.92 : isPlasmolysis ? protoScale * 0.6 : 0.72;
  const vacuole = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 30, 22),
    makeLiquidMat(0x38bdf8, {
      opacity: isTurgid ? 0.88 : 0.74,
      transmission: 0.68,
      thickness: 0.85,
      emissive: 0x0284c7,
      emissiveIntensity: isTurgid ? 0.22 : 0.1,
    }),
  );
  vacuole.scale.set(1.22 * vacScale, 0.84 * vacScale, 0.76 * vacScale);
  cellGroup.add(vacuole);

  // Cloroplastos con pilas internas de tilacoides (grana)
  const chloroShellMat = makeOrganicCellMat(0x15803d, {
    sheen: 0.7,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const thylakoidMat = makeOrganicCellMat(0x4ade80, {
    emissive: 0x22c55e,
    emissiveIntensity: 0.24,
    roughness: 0.28,
  });
  const chloroGeo = new THREE.SphereGeometry(0.15, 16, 12);
  const discGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.018, 10);
  const chloroOffsets = [
    [-0.78, 0.44, 0.3],
    [0.74, -0.4, 0.32],
    [0.68, 0.46, -0.22],
    [-0.72, -0.44, -0.2],
    [0.14, 0.56, 0.34],
  ];
  for (const [cx, cy, cz] of chloroOffsets) {
    const chloro = new THREE.Group();
    const shell = new THREE.Mesh(chloroGeo, chloroShellMat);
    shell.scale.set(1.35, 0.65, 0.85);
    chloro.add(shell);
    for (const gx of [-0.07, 0.0, 0.07]) {
      for (let stack = -1; stack <= 1; stack++) {
        const disc = new THREE.Mesh(discGeo, thylakoidMat);
        disc.position.set(gx, stack * 0.024, 0);
        chloro.add(disc);
      }
    }
    chloro.position.set(cx * protoScale, cy * protoScale, cz * protoScale);
    chloro.rotation.set(0.25, 0.35, Math.PI / 5);
    cellGroup.add(chloro);
  }

  // Nucleo celular con nucleolo interno
  const nucleusGroup = new THREE.Group();
  const nucShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 18, 16),
    makeOrganicCellMat(0x6366f1, {
      sheen: 0.72,
      clearcoat: 0.6,
      emissive: 0x4338ca,
      emissiveIntensity: 0.24,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 12),
    makeOrganicCellMat(0x312e81, { emissive: 0x4f46e5, emissiveIntensity: 0.35 }),
  );
  nucleusGroup.add(nucShell, nucleolus);
  nucleusGroup.position.set(-0.64 * protoScale, 0.14 * protoScale, 0.32 * protoScale);
  cellGroup.add(nucleusGroup);

  // Puentes de Hecht visibles desde las esquinas de la pared hacia el protoplasto retraido en PLASMOLISIS
  if (isPlasmolysis) {
    const hechtMat = makeEmissiveGlowMat(0x4ade80, 0.82, { transparent: true, opacity: 0.78 });
    for (const c of corners) {
      const innerAnchor = c.clone().multiplyScalar(protoScale * 0.48);
      const strand = makeCylinderBetween(innerAnchor, c, 0.014, 0.022, hechtMat, 8);
      if (strand) cellGroup.add(strand);
    }
  }

  // Flechas de presion de turgencia contra la pared rigida en TURGENTE
  if (isTurgid) {
    const turgorMat = makeEmissiveGlowMat(0x38bdf8, 1.15);
    const arrowDirs = [
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, -1, 0),
    ];
    for (const d of arrowDirs) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 12), turgorMat);
      tip.position.set(d.x * (hw - 0.2), d.y * (hh - 0.18), 0.18);
      tip.quaternion.setFromUnitVectors(UP_VEC, d);
      cellGroup.add(tip);
    }
  }

  return {
    cellGroup,
    boundaryRadius: 1.28,
    burstParticles: [],
  };
}

function buildWaterTriadMesh(oxygenGeo, hydrogenGeo, bondGeo, oxygenMat, hydrogenMat, bondMat) {
  const triad = new THREE.Group();
  const halfAngle = (104.5 * Math.PI) / 360;
  const bondLen = 0.084;

  const oxygen = new THREE.Mesh(oxygenGeo, oxygenMat);
  triad.add(oxygen);

  for (const sign of [-1, 1]) {
    const hx = sign * Math.sin(halfAngle) * bondLen;
    const hy = -Math.cos(halfAngle) * bondLen;
    const hMesh = new THREE.Mesh(hydrogenGeo, hydrogenMat);
    hMesh.position.set(hx, hy, 0);
    triad.add(hMesh);

    const bMesh = new THREE.Mesh(bondGeo, bondMat);
    bMesh.position.set(hx * 0.5, hy * 0.5, 0);
    bMesh.rotation.z = sign * (Math.PI - halfAngle);
    triad.add(bMesh);
  }
  return triad;
}

/**
 * Renderiza el modulo 1E de Osmosis: vaso de precipitados de borosilicato torneado real
 * con marcas de graduacion en mL, base metalica cepillada, solucion acuosa refractiva con menisco
 * concavo, eritrocito biconcavo de Evans-Fung o celula vegetal prismatica en corte 3D,
 * y 28 triadas reales H-O-H (104.5 grados) + iones de soluto ambar animables.
 */
export function renderOsmosisScene(group, state = {}) {
  clearGroup(group);
  const params = resolveOsmosisInput(state);
  const osm = computeOsmosisState(params);

  const beakerR = 2.42;
  const beakerH = 4.05;
  const beakerBaseY = -2.02;
  const liquidH = 3.32;
  const liquidTopY = beakerBaseY + liquidH;

  // Base metalica cepillada de laboratorio con aro de acero inoxidable
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(beakerR + 0.34, beakerR + 0.48, 0.24, 48),
    makeBrushedMetalMat(0x334155, { roughness: 0.28, metalness: 0.84 }),
  );
  pedestal.position.y = beakerBaseY - 0.14;
  group.add(pedestal);

  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(beakerR + 0.14, 0.045, 12, 48),
    makeBrushedMetalMat(0xcbd5e1, { roughness: 0.2, metalness: 0.92 }),
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = beakerBaseY - 0.01;
  group.add(collarRing);

  // Vaso de precipitados (Beaker) de borosilicato torneado real
  const beakerMesh = new THREE.Mesh(
    createLabBeakerGeometry(beakerR, beakerH, 52),
    makeBorosilicateGlassMat(0xe0f2fe, { opacity: 0.92, thickness: 0.42 }),
  );
  beakerMesh.position.y = beakerBaseY;
  group.add(beakerMesh);

  // Marcas de graduacion blancas en mL sobre el frente del vaso
  const gradMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const mlValues = [100, 200, 300, 400];
  for (let i = 1; i <= 8; i++) {
    const isMajor = i % 2 === 0;
    const ty = beakerBaseY + 0.4 + i * 0.36;
    const arcLen = isMajor ? 0.34 : 0.18;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(arcLen, isMajor ? 0.022 : 0.014, 0.012), gradMat);
    const angle = -0.44;
    const rx = Math.sin(angle) * (beakerR + 0.012);
    const rz = Math.cos(angle) * (beakerR + 0.012);
    tick.position.set(rx, ty, rz);
    tick.rotation.y = angle;
    group.add(tick);

    if (isMajor) {
      const mlVal = mlValues[i / 2 - 1];
      const mlLbl = makeLabelSprite(`${mlVal} mL`, {
        color: '#f8fafc',
        fontSize: 18,
        padX: 4,
        padY: 2,
        heightWorld: 0.16,
        depthTest: true,
      });
      if (mlLbl) {
        mlLbl.position.set(rx + 0.32, ty, rz + 0.12);
        group.add(mlLbl);
      }
    }
  }

  // Columna de solucion acuosa refractiva con menisco concavo superior (LatheGeometry)
  const concFrac = clamp(params.extConcentrationM / 0.6, 0, 1);
  const solColor = new THREE.Color('#0ea5e9').lerp(new THREE.Color('#f59e0b'), concFrac * 0.58);
  const liqR = beakerR - 0.08;
  const meniscusDepth = 0.095;
  const liqPts = [
    new THREE.Vector2(0, 0.09),
    new THREE.Vector2(liqR, 0.09),
    new THREE.Vector2(liqR, liquidH),
  ];
  const menSteps = 14;
  for (let i = 1; i <= menSteps; i++) {
    const u = i / menSteps;
    const r = liqR * (1 - u);
    const dip = meniscusDepth * (1 - (r / liqR) * (r / liqR));
    liqPts.push(new THREE.Vector2(r, liquidH - dip));
  }
  const liquidGeo = new THREE.LatheGeometry(liqPts, 48);
  liquidGeo.computeVertexNormals();
  const liquidMesh = new THREE.Mesh(
    liquidGeo,
    makeLiquidMat(solColor, {
      opacity: lerp(0.76, 0.86, concFrac),
      transmission: 0.64,
      thickness: 0.9,
      emissive: solColor,
      emissiveIntensity: 0.07,
    }),
  );
  liquidMesh.position.y = beakerBaseY;
  group.add(liquidMesh);

  // Anillo especular del borde del menisco contra el vidrio
  const meniscusRim = new THREE.Mesh(
    new THREE.TorusGeometry(liqR - 0.01, 0.018, 8, 48),
    makeEmissiveGlowMat(solColor, 0.55, { transparent: true, opacity: 0.5 }),
  );
  meniscusRim.rotation.x = Math.PI / 2;
  meniscusRim.position.y = liquidTopY;
  group.add(meniscusRim);

  // Celula central (eritrocito biofisico o celula vegetal prismatica)
  const cellCenterY = beakerBaseY + liquidH * 0.5 + 0.05;
  const builtCell =
    params.cellType === 'vegetal'
      ? buildPlantOsmosisMesh(osm)
      : buildErythrocyteMesh(osm);
  builtCell.cellGroup.position.set(0, cellCenterY, 0);
  group.add(builtCell.cellGroup);

  // Anillo visual de membrana semipermeable con poros selectivos
  const membraneCueR = builtCell.boundaryRadius + 0.24;
  const poreMat = makeEmissiveGlowMat(0x38bdf8, 0.85, { transparent: true, opacity: 0.72 });
  const poreGeo = new THREE.BoxGeometry(0.14, 0.028, 0.028);
  const poreCount = 24;
  for (let i = 0; i < poreCount; i++) {
    const a = (i / poreCount) * Math.PI * 2;
    const dash = new THREE.Mesh(poreGeo, poreMat);
    dash.position.set(
      Math.cos(a) * membraneCueR,
      cellCenterY,
      Math.sin(a) * membraneCueR,
    );
    dash.rotation.y = -a + Math.PI / 2;
    group.add(dash);
  }

  // 28 moleculas de agua reales como triadas H-O-H (104.5 grados) animables
  const rand = seededRandom(313 + Math.round(params.extConcentrationM * 100));
  const oxygenGeo = new THREE.SphereGeometry(0.062, 12, 12);
  const hydrogenGeo = new THREE.SphereGeometry(0.04, 10, 10);
  const hohBondGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.072, 8);
  const oxygenMat = makeOrganicCellMat(0x06b6d4, {
    sheen: 0.65,
    clearcoat: 0.85,
    emissive: 0x0891b2,
    emissiveIntensity: 0.36,
    roughness: 0.16,
  });
  const hydrogenMat = makeOrganicCellMat(0xf8fafc, {
    sheen: 0.4,
    clearcoat: 0.8,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.18,
    roughness: 0.18,
  });
  const hohBondMat = makeBrushedMetalMat(0xcbd5e1, { metalness: 0.3, roughness: 0.25 });

  const waterParticles = [];
  const waterCount = 28;
  const innerR = 0.28;
  const outerR = beakerR - 0.24;

  for (let i = 0; i < waterCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = lerp(-0.55, 0.55, rand());
    const dir = new THREE.Vector3(
      Math.cos(theta) * Math.cos(phi),
      Math.sin(phi),
      Math.sin(theta) * Math.cos(phi),
    ).normalize();
    const radius = lerp(innerR, outerR, rand());
    const triad = buildWaterTriadMesh(
      oxygenGeo,
      hydrogenGeo,
      hohBondGeo,
      oxygenMat,
      hydrogenMat,
      hohBondMat,
    );
    triad.position.set(
      dir.x * radius,
      clamp(cellCenterY + dir.y * radius * 0.85, beakerBaseY + 0.25, liquidTopY - 0.22),
      dir.z * radius,
    );
    triad.rotation.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI);
    group.add(triad);
    waterParticles.push({
      mesh: triad,
      dir,
      radius,
      baseRadius: radius,
      speed: lerp(0.55, 1.05, rand()),
      phase: rand() * Math.PI * 2,
    });
  }

  // Iones de soluto ambar (permanecen en el medio externo sin cruzar la membrana)
  const soluteCount = clamp(Math.round(6 + params.extConcentrationM * 30), 6, 24);
  const soluteGeo = new THREE.SphereGeometry(0.095, 14, 14);
  const soluteMat = makeOrganicCellMat(0xf59e0b, {
    sheen: 0.6,
    clearcoat: 0.82,
    emissive: 0xd97706,
    emissiveIntensity: 0.34,
    roughness: 0.22,
  });
  const soluteParticles = [];
  const soluteMinR = membraneCueR + 0.16;
  const soluteMaxR = beakerR - 0.26;

  for (let i = 0; i < soluteCount; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = lerp(soluteMinR, Math.max(soluteMinR + 0.12, soluteMaxR), rand());
    const y = lerp(beakerBaseY + 0.3, liquidTopY - 0.26, rand());
    const mesh = new THREE.Mesh(soluteGeo, soluteMat);
    mesh.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
    group.add(mesh);
    soluteParticles.push({
      mesh,
      angle,
      rad,
      baseY: y,
      angularSpeed: (rand() > 0.5 ? 1 : -1) * lerp(0.18, 0.45, rand()),
      bobPhase: rand() * Math.PI * 2,
    });
  }

  // Etiqueta superior del estado osmotico
  const badgeColor =
    osm.cellState === 'LISIS_HEMOLISIS'
      ? '#f87171'
      : osm.cellState === 'CRENACION' || osm.cellState === 'PLASMOLISIS'
        ? '#fbbf24'
        : '#34d399';
  const label = makeLabelSprite(`${osm.tonicity} | ${osm.cellState}`, {
    bg: 'rgba(15, 23, 42, 0.84)',
    color: badgeColor,
    heightWorld: 0.34,
  });
  if (label) {
    label.position.set(0, beakerBaseY + beakerH + 0.45, 0);
    group.add(label);
  }

  enableGroupShadows(group);

  group.userData.osmosisSim = {
    osm,
    cellGroup: builtCell.cellGroup,
    cellCenterY,
    beakerBaseY,
    liquidTopY,
    innerR,
    outerR,
    boundaryRadius: builtCell.boundaryRadius,
    waterParticles,
    soluteParticles,
    burstParticles: builtCell.burstParticles,
    elapsed: 0,
  };

  return osm;
}

/**
 * Anima por frame las 28 triadas H-O-H (entrando, saliendo o en equilibrio),
 * los iones de soluto ambar en el exterior y el pulso celular.
 */
export function updateOsmosisParticles(group, dt = 0.016, state = null) {
  const sim = group?.userData?.osmosisSim;
  if (!sim) return;
  const safeDt = clamp(numOr(dt, 0.016), 0, 0.05);
  if (safeDt <= 0) return;

  sim.elapsed += safeDt;
  const osm = state ? computeOsmosisState(resolveOsmosisInput(state)) : sim.osm;
  const dirMode = osm.waterFlowDirection; // 'ENTRANDO' | 'SALIENDO' | 'EQUILIBRIO'
  const fluxMag = clamp(Math.abs(osm.deltaPiAtm) / 5.0, 0.45, 1.85);

  // Actualizar las 28 triadas H-O-H
  for (const p of sim.waterParticles) {
    if (dirMode === 'ENTRANDO') {
      p.radius -= p.speed * fluxMag * safeDt;
      if (p.radius < sim.innerR) {
        p.radius = sim.outerR;
      }
    } else if (dirMode === 'SALIENDO') {
      p.radius += p.speed * fluxMag * safeDt;
      if (p.radius > sim.outerR) {
        p.radius = sim.innerR;
      }
    } else {
      // EQUILIBRIO: oscilacion simetrica alrededor de la membrana sin flujo neto
      p.radius = clamp(
        p.baseRadius + Math.sin(sim.elapsed * 2.2 + p.phase) * 0.24,
        sim.innerR,
        sim.outerR,
      );
    }

    const swirl = sim.elapsed * 0.22 + p.phase;
    const cosS = Math.cos(swirl * 0.08);
    const sinS = Math.sin(swirl * 0.08);
    const rx = p.dir.x * cosS - p.dir.z * sinS;
    const rz = p.dir.x * sinS + p.dir.z * cosS;
    const yPos = clamp(
      sim.cellCenterY + p.dir.y * p.radius * 0.85,
      sim.beakerBaseY + 0.24,
      sim.liquidTopY - 0.2,
    );
    p.mesh.position.set(rx * p.radius, yPos, rz * p.radius);
    p.mesh.rotation.y += safeDt * 0.65;
    p.mesh.rotation.x += safeDt * 0.32;
  }

  // Actualizar iones de soluto ambar (flujo browniano en la solucion externa)
  for (const s of sim.soluteParticles) {
    s.angle += s.angularSpeed * safeDt;
    const yOff = Math.sin(sim.elapsed * 1.4 + s.bobPhase) * 0.12;
    s.mesh.position.set(
      Math.cos(s.angle) * s.rad,
      clamp(s.baseY + yOff, sim.beakerBaseY + 0.24, sim.liquidTopY - 0.22),
      Math.sin(s.angle) * s.rad,
    );
  }

  // Particulas de hemoglobina en hemolisis
  for (const b of sim.burstParticles) {
    b.phase = (b.phase + b.speed * safeDt) % 1;
    const dist = lerp(b.minR, b.maxR, b.phase);
    b.mesh.position.copy(b.dir).multiplyScalar(dist);
  }

  // Respiracion sutil de la celula
  if (sim.cellGroup) {
    const pulse = 1 + Math.sin(sim.elapsed * 2.4) * 0.015;
    sim.cellGroup.scale.setScalar(pulse);
  }
}

/**
 * Mini-grafico 2D de evolucion temporal V / V0 durante 60 s con umbral de lisis (1.45)
 * o plasmolisis (0.78) y marcador de equilibrio.
 */
export function drawOsmosisPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const params = resolveOsmosisInput(state);
  const osm = computeOsmosisState(params);
  const series = buildOsmosisTimeCourse(params, 60, 28);

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 28;
  const padR = 10;
  const padT = 14;
  const padB = 15;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const yMin = 0.4;
  const yMax = 1.65;
  const toX = (t) => padL + clamp(t / 60, 0, 1) * pw;
  const toY = (v) => padT + (1 - clamp((v - yMin) / (yMax - yMin), 0, 1)) * ph;

  // Linea base isotonica V / V0 = 1.0
  plotCtx.setLineDash([3, 3]);
  plotCtx.lineWidth = 1;
  plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  const yOne = toY(1.0);
  plotCtx.beginPath();
  plotCtx.moveTo(padL, yOne);
  plotCtx.lineTo(w - padR, yOne);
  plotCtx.stroke();

  // Linea de umbral: 1.45 lisis (eritrocito) o 0.78 plasmolisis (vegetal)
  const thresholdVal = params.cellType === 'vegetal' ? 0.78 : 1.45;
  const thresholdColor = params.cellType === 'vegetal' ? 'rgba(251, 191, 36, 0.75)' : 'rgba(248, 113, 113, 0.78)';
  const yThresh = toY(thresholdVal);
  plotCtx.strokeStyle = thresholdColor;
  plotCtx.beginPath();
  plotCtx.moveTo(padL, yThresh);
  plotCtx.lineTo(w - padR, yThresh);
  plotCtx.stroke();
  plotCtx.setLineDash([]);

  // Curva V / V0 (t)
  const curveColor =
    osm.cellState === 'LISIS_HEMOLISIS'
      ? '#f87171'
      : osm.cellState === 'CRENACION' || osm.cellState === 'PLASMOLISIS'
        ? '#fbbf24'
        : '#38bdf8';

  plotCtx.strokeStyle = curveColor;
  plotCtx.lineWidth = 2;
  plotCtx.beginPath();
  series.forEach((pt, idx) => {
    const px = toX(pt.t);
    const py = toY(pt.volumeRatio);
    if (idx === 0) plotCtx.moveTo(px, py);
    else plotCtx.lineTo(px, py);
  });
  plotCtx.stroke();

  // Marcador de equilibrio final en t = 60s
  const lastPt = series[series.length - 1];
  const ex = toX(lastPt.t);
  const ey = toY(lastPt.volumeRatio);
  plotCtx.fillStyle = curveColor;
  plotCtx.strokeStyle = '#f8fafc';
  plotCtx.lineWidth = 1.3;
  plotCtx.beginPath();
  plotCtx.arc(ex, ey, 3.2, 0, Math.PI * 2);
  plotCtx.fill();
  plotCtx.stroke();

  // Etiquetas de ejes
  plotCtx.font = PLOT_FONT_SM;
  plotCtx.textAlign = 'right';
  plotCtx.textBaseline = 'middle';
  plotCtx.fillStyle = 'rgba(203, 213, 225, 0.8)';
  plotCtx.fillText('1.45', padL - 4, toY(1.45));
  plotCtx.fillText('1.00', padL - 4, yOne);
  plotCtx.fillText('0.50', padL - 4, toY(0.5));

  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'bottom';
  plotCtx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  plotCtx.fillText('0s', padL, h - 2);
  plotCtx.textAlign = 'right';
  plotCtx.fillText('60s (eq)', w - padR, h - 2);

  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(`V/V0 ${osm.volumeRatio.toFixed(2)} | ${osm.cellState}`, padL + 2, 2);
}

// --- 2E. Estequiometria y Reactivo Limitante (Lavoisier) ---------------------

function resolveStoichInput(state = {}) {
  const rawId = String(state.stoichReactionId ?? state.reactionId ?? 'AMONIACO').trim().toUpperCase();
  const reactionId = REACTION_PRESETS[rawId] ? rawId : 'AMONIACO';
  const reaction = REACTION_PRESETS[reactionId];

  let rawMoles = state.stoichMoles ?? state.reactantMoles;
  if (!Array.isArray(rawMoles)) {
    const mA = state.stoichMolesA ?? state.molesA;
    const mB = state.stoichMolesB ?? state.molesB;
    if (mA !== undefined || mB !== undefined) {
      rawMoles = [numOr(mA, 1.0), numOr(mB, 2.0)];
    } else {
      rawMoles = reaction.reactants.map((sp, idx) => (idx === 0 ? 1.0 : 2.0));
    }
  }

  const reactantMoles = reaction.reactants.map((_, idx) =>
    clamp(numOr(rawMoles[idx], idx === 0 ? 1.0 : 2.0), 0, 12),
  );
  const actualYieldG = state.stoichActualYieldG ?? state.actualYieldG ?? null;
  return { reactionId, reactantMoles, actualYieldG };
}

function buildMoleculeCluster(species) {
  const molGroup = new THREE.Group();
  const atomEntries = [];
  for (const [el, count] of Object.entries(species.atoms)) {
    for (let i = 0; i < count; i++) {
      atomEntries.push(el);
    }
  }

  const maxVisualAtoms = Math.min(atomEntries.length, 10);
  const bondMat = makeBrushedMetalMat(0xe2e8f0, { metalness: 0.42, roughness: 0.24 });

  const makeAtomMat = (hex) =>
    makeOrganicCellMat(hex, {
      sheen: 0.62,
      clearcoat: 0.82,
      roughness: 0.22,
      emissiveIntensity: 0.12,
    });

  if (maxVisualAtoms <= 2) {
    const elA = atomEntries[0] ?? 'H';
    const elB = atomEntries[1] ?? elA;
    const specA = ATOM_PALETTE[elA] ?? { hex: species.colorHex, r: 0.11 };
    const specB = ATOM_PALETTE[elB] ?? { hex: species.colorHex, r: 0.11 };
    const pA = new THREE.Vector3(-0.11, 0, 0);
    const pB = new THREE.Vector3(0.11, 0, 0);
    const mA = new THREE.Mesh(new THREE.SphereGeometry(specA.r, 14, 14), makeAtomMat(specA.hex));
    mA.position.copy(pA);
    const mB = new THREE.Mesh(new THREE.SphereGeometry(specB.r, 14, 14), makeAtomMat(specB.hex));
    mB.position.copy(pB);
    const bond = makeCylinderBetween(pA, pB, 0.032, 0.032, bondMat, 8);
    molGroup.add(mA, mB);
    if (bond) molGroup.add(bond);
    return molGroup;
  }

  // Nucleo central + satelites en geometria 3D con enlaces covalentes reales
  const centerEl = atomEntries[0];
  const centerSpec = ATOM_PALETTE[centerEl] ?? { hex: species.colorHex, r: 0.13 };
  const centerPos = new THREE.Vector3(0, 0, 0);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(centerSpec.r * 1.05, 14, 14),
    makeAtomMat(atomEntries.length > 6 ? species.colorHex : centerSpec.hex),
  );
  molGroup.add(core);

  const satCount = maxVisualAtoms - 1;
  for (let i = 0; i < satCount; i++) {
    const el = atomEntries[i + 1];
    const spec = ATOM_PALETTE[el] ?? { hex: species.colorHex, r: 0.09 };
    let satPos;
    if (satCount === 2) {
      // Geometria angular (ej. H2O a 104.5 grados) o lineal
      const halfA = (104.5 * Math.PI) / 360;
      const sign = i === 0 ? -1 : 1;
      satPos = new THREE.Vector3(sign * Math.sin(halfA) * 0.17, -Math.cos(halfA) * 0.17, 0);
    } else if (satCount === 3) {
      // Piramidal trigonal (ej. NH3)
      const a = (i / 3) * Math.PI * 2;
      satPos = new THREE.Vector3(Math.cos(a) * 0.16, -0.075, Math.sin(a) * 0.16);
    } else if (satCount === 4) {
      // Tetraedrica (ej. CH4)
      const dirs = [
        [1, 1, 1],
        [-1, -1, 1],
        [-1, 1, -1],
        [1, -1, -1],
      ];
      satPos = new THREE.Vector3(...dirs[i]).normalize().multiplyScalar(0.18);
    } else {
      const a = (i / satCount) * Math.PI * 2;
      const elev = (i % 2 === 0 ? 1 : -1) * 0.07;
      satPos = new THREE.Vector3(Math.cos(a) * 0.18, elev, Math.sin(a) * 0.18);
    }

    const sat = new THREE.Mesh(
      new THREE.SphereGeometry(spec.r * 0.88, 12, 12),
      makeAtomMat(spec.hex),
    );
    sat.position.copy(satPos);
    const bond = makeCylinderBetween(centerPos, satPos, 0.025, 0.025, bondMat, 8);
    molGroup.add(sat);
    if (bond) molGroup.add(bond);
  }
  return molGroup;
}

function populatePedestalMolecules(parent, species, moles, centerX, baseY, centerZ, seedOffset) {
  const visualCount = moles <= 1e-4 ? 0 : clamp(Math.round(moles * 2), 1, 10);
  const scaleFactor = moles > 0 && moles < 0.5 ? lerp(0.68, 1.0, moles / 0.5) : 1.0;
  const rand = seededRandom(503 + seedOffset * 41);

  for (let i = 0; i < visualCount; i++) {
    const mol = buildMoleculeCluster(species);
    const layer = Math.floor(i / 4);
    const idxInLayer = i % 4;
    const ringR = visualCount === 1 ? 0 : layer === 0 ? 0.31 : 0.22;
    const angle = (idxInLayer / 4) * Math.PI * 2 + layer * 0.65;
    mol.position.set(
      centerX + Math.cos(angle) * ringR,
      baseY + 0.26 + layer * 0.34,
      centerZ + Math.sin(angle) * ringR,
    );
    mol.rotation.set(rand() * 0.8, rand() * Math.PI, rand() * 0.5);
    mol.scale.setScalar(scaleFactor);
    parent.add(mol);
  }
}

/**
 * Renderiza la Balanza Analitica Dual de Precision de Lavoisier (2E):
 * chasis y vigas en acero cepillado, platillos de cristal borosilicato para Reactivos vs Productos + Exceso,
 * puente central luminoso de conservacion de masa, moleculas CPK con enlaces covalentes reales,
 * anillo holografico biselado esmeralda/cian sobre el reactivo limitante y capsulas de vidrio para productos y exceso.
 */
export function renderStoichiometryScene(group, state = {}) {
  clearGroup(group);
  const params = resolveStoichInput(state);
  const reaction = REACTION_PRESETS[params.reactionId];
  const result = computeLimitingReactant(params);
  const balanceInfo = checkEquationBalance(
    reaction.id,
    reaction.reactants.map((r) => r.trueCoeff),
    reaction.products.map((p) => p.trueCoeff),
  );

  const benchY = -1.58;
  const steelDarkMat = makeBrushedMetalMat(0x1e293b, { roughness: 0.28, metalness: 0.84 });
  const steelChromeMat = makeBrushedMetalMat(0xcbd5e1, { roughness: 0.18, metalness: 0.92 });
  const steelMidMat = makeBrushedMetalMat(0x475569, { roughness: 0.26, metalness: 0.86 });
  const glassPanMat = makeBorosilicateGlassMat(0xdbeafe, { opacity: 0.9, thickness: 0.28 });

  // Base analitica de acero cepillado con patas niveladoras
  const bench = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.22, 3.7), steelDarkMat);
  bench.position.set(0, benchY, 0);
  group.add(bench);

  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(7.84, 0.05, 0.06), steelChromeMat);
  trimFront.position.set(0, benchY + 0.1, 1.85);
  const trimBack = new THREE.Mesh(new THREE.BoxGeometry(7.84, 0.05, 0.06), steelChromeMat);
  trimBack.position.set(0, benchY + 0.1, -1.85);
  group.add(trimFront, trimBack);

  for (const fx of [-3.55, 3.55]) {
    for (const fz of [-1.55, 1.55]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 16), steelMidMat);
      foot.position.set(fx, benchY - 0.15, fz);
      group.add(foot);
    }
  }

  // Columna central del fulcro y viga horizontal equilibrada de la balanza analitica
  const fulcrumBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.24, 28), steelMidMat);
  fulcrumBase.position.set(0, benchY + 0.22, 0);
  const fulcrumPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.72, 24), steelChromeMat);
  fulcrumPillar.position.set(0, benchY + 0.52, 0);
  const balanceBeam = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.09, 0.24), steelChromeMat);
  balanceBeam.position.set(0, benchY + 0.28, 0);
  group.add(fulcrumBase, fulcrumPillar, balanceBeam);

  // Barra frontal luminosa de conservacion de masa (Lavoisier)
  const lavBar = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.055, 0.07),
    makeEmissiveGlowMat(result.massConserved ? 0x10b981 : 0xf59e0b, 1.35),
  );
  lavBar.position.set(0, benchY + 0.01, 1.86);
  group.add(lavBar);

  // Platillos duales de cristal borosilicato sobre soportes de acero (Reactivos vs Productos + Exceso)
  const panY = benchY + 0.34;
  for (const px of [-2.15, 2.15]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 20), steelChromeMat);
    stem.position.set(px, benchY + 0.22, 0);
    const panRim = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.06, 3.14), steelMidMat);
    panRim.position.set(px, panY - 0.04, 0);
    const glassPan = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.09, 3.04), glassPanMat);
    glassPan.position.set(px, panY + 0.01, 0);
    group.add(stem, panRim, glassPan);
  }

  // Puente central luminoso de conservacion de masa (totalMassBeforeG = totalMassAfterG)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, panY + 0.72, 0);
  const bridgeGlowMat = makeEmissiveGlowMat(0x22d3ee, 1.45);
  const bridgeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.18, 18), bridgeGlowMat);
  bridgeCore.rotation.z = -Math.PI / 2;
  bridgeCore.position.x = -0.1;
  const bridgeHead = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 18), bridgeGlowMat);
  bridgeHead.rotation.z = -Math.PI / 2;
  bridgeHead.position.x = 0.56;
  bridgeGroup.add(bridgeCore, bridgeHead);

  // Envoltura de vidrio del puente + anillos de flujo de conservacion de masa
  const bridgeTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.0, 20, 1, true),
    makeBorosilicateGlassMat(0xe0f2fe, { opacity: 0.85, thickness: 0.2 }),
  );
  bridgeTube.rotation.z = Math.PI / 2;
  bridgeTube.position.x = -0.06;
  bridgeGroup.add(bridgeTube);

  for (const rx of [-0.42, -0.06, 0.26]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.02, 10, 28),
      makeEmissiveGlowMat(result.massConserved ? 0x10b981 : 0xf59e0b, 1.3),
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.x = rx;
    bridgeGroup.add(ring);
  }
  group.add(bridgeGroup);

  const pedTopY = panY + 0.08;

  // Pedestales de reactivos (platillo izquierdo)
  reaction.reactants.forEach((sp, idx) => {
    const zPos = reaction.reactants.length === 1 ? 0 : idx === 0 ? -0.78 : 0.78;
    const isLimiting = result.limitingFormulas.includes(sp.formula);
    const moles = params.reactantMoles[idx];

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.7, 0.12, 32),
      makeBrushedMetalMat(isLimiting ? 0x065f46 : 0x334155, { roughness: 0.24, metalness: 0.84 }),
    );
    ped.position.set(-2.15, pedTopY, zPos);
    group.add(ped);

    if (isLimiting) {
      // Anillo holografico biselado esmeralda/cian coronando al reactivo limitante
      const baseHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.044, 12, 40),
        makeEmissiveGlowMat(0x10b981, 1.55),
      );
      baseHalo.rotation.x = Math.PI / 2;
      baseHalo.position.set(-2.15, pedTopY + 0.06, zPos);
      group.add(baseHalo);

      const crownRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.026, 8, 8),
        makeEmissiveGlowMat(0x22d3ee, 1.4),
      );
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.set(-2.15, pedTopY + 1.18, zPos);
      group.add(crownRing);

      const holoVeil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.72, 1.12, 24, 1, true),
        makeEmissiveGlowMat(0x10b981, 0.5, { transparent: true, opacity: 0.12, side: THREE.DoubleSide }),
      );
      holoVeil.position.set(-2.15, pedTopY + 0.62, zPos);
      group.add(holoVeil);
    }

    populatePedestalMolecules(group, sp, moles, -2.15, pedTopY + 0.08, zPos, idx + 1);

    const lbl = makeLabelSprite(
      `${sp.formula}: ${moles.toFixed(1)} mol${isLimiting ? ' (LIM)' : ''}`,
      {
        bg: isLimiting ? 'rgba(6, 78, 59, 0.88)' : 'rgba(15, 23, 42, 0.82)',
        color: isLimiting ? '#6ee7b7' : '#e2e8f0',
        heightWorld: 0.28,
      },
    );
    if (lbl) {
      lbl.position.set(-2.15, pedTopY + 1.52, zPos);
      group.add(lbl);
    }
  });

  // Pedestales de productos formados en vasos/capsulas de vidrio de laboratorio (platillo derecho)
  const hasExcess = result.excessReactants.length > 0;
  const prodCapsuleMat = makeBorosilicateGlassMat(0xdbeafe, { opacity: 0.88, thickness: 0.26 });

  reaction.products.forEach((sp, idx) => {
    const prodInfo = result.productsFormed[idx];
    const xPos = reaction.products.length > 1 ? (idx === 0 ? 1.55 : 2.75) : 2.15;
    const zPos = hasExcess ? -0.68 : 0;

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.64, 0.12, 32),
      makeBrushedMetalMat(0x0f3d4c, { roughness: 0.24, metalness: 0.84 }),
    );
    ped.position.set(xPos, pedTopY, zPos);
    group.add(ped);

    const prodRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.028, 10, 36),
      makeEmissiveGlowMat(0x38bdf8, 1.15),
    );
    prodRing.rotation.x = Math.PI / 2;
    prodRing.position.set(xPos, pedTopY + 0.06, zPos);
    group.add(prodRing);

    // Vaso de vidrio de laboratorio encerrando los productos formados
    const prodBeaker = new THREE.Mesh(
      createLabBeakerGeometry(0.56, 1.24, 36),
      prodCapsuleMat,
    );
    prodBeaker.position.set(xPos, pedTopY + 0.05, zPos);
    group.add(prodBeaker);

    populatePedestalMolecules(
      group,
      sp,
      prodInfo.molesFormed,
      xPos,
      pedTopY + 0.1,
      zPos,
      20 + idx,
    );

    const lbl = makeLabelSprite(`${sp.formula}: ${prodInfo.molesFormed.toFixed(2)} mol`, {
      bg: 'rgba(15, 23, 42, 0.84)',
      color: '#7dd3fc',
      heightWorld: 0.27,
    });
    if (lbl) {
      lbl.position.set(xPos, pedTopY + 1.54, zPos);
      group.add(lbl);
    }
  });

  // Pedestal ambar con capsula/vaso de vidrio para el reactivo en exceso sobrante
  if (hasExcess) {
    const excess = result.excessReactants[0];
    const excessSpecies = reaction.reactants.find((r) => r.formula === excess.formula) ?? reaction.reactants[0];
    const exX = 2.15;
    const exZ = 0.84;

    const exPed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.68, 0.12, 32),
      makeBrushedMetalMat(0x78350f, { roughness: 0.26, metalness: 0.82 }),
    );
    exPed.position.set(exX, pedTopY, exZ);
    group.add(exPed);

    const amberHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.042, 10, 36),
      makeEmissiveGlowMat(0xf59e0b, 1.4),
    );
    amberHalo.rotation.x = Math.PI / 2;
    amberHalo.position.set(exX, pedTopY + 0.06, exZ);
    group.add(amberHalo);

    const exBeaker = new THREE.Mesh(
      createLabBeakerGeometry(0.58, 1.18, 36),
      makeBorosilicateGlassMat(0xfef3c7, { opacity: 0.88, thickness: 0.26 }),
    );
    exBeaker.position.set(exX, pedTopY + 0.05, exZ);
    group.add(exBeaker);

    populatePedestalMolecules(
      group,
      excessSpecies,
      excess.leftoverMoles,
      exX,
      pedTopY + 0.1,
      exZ,
      50,
    );

    const exLbl = makeLabelSprite(`Exceso ${excess.formula}: ${excess.leftoverMoles.toFixed(2)} mol`, {
      bg: 'rgba(120, 53, 15, 0.88)',
      color: '#fde68a',
      heightWorld: 0.27,
    });
    if (exLbl) {
      exLbl.position.set(exX, pedTopY + 1.48, exZ);
      group.add(exLbl);
    }
  } else {
    const stoichLbl = makeLabelSprite('Mezcla estequiometrica (0 exceso)', {
      bg: 'rgba(6, 78, 59, 0.86)',
      color: '#6ee7b7',
      heightWorld: 0.26,
    });
    if (stoichLbl) {
      stoichLbl.position.set(2.15, pedTopY + 0.55, 1.05);
      group.add(stoichLbl);
    }
  }

  // Encabezado con la ecuacion balanceada y conservacion de Lavoisier
  const eqLbl = makeLabelSprite(
    `${balanceInfo.equationText} | ${result.totalMassBeforeG.toFixed(1)} g = ${result.totalMassAfterG.toFixed(1)} g`,
    {
      bg: 'rgba(15, 23, 42, 0.86)',
      color: '#e2e8f0',
      heightWorld: 0.3,
    },
  );
  if (eqLbl) {
    eqLbl.position.set(0, 1.72, 0);
    group.add(eqLbl);
  }

  enableGroupShadows(group);

  group.userData.stoichiometryResult = result;
  return result;
}

/**
 * Mini-grafico 2D de barras horizontales comparando moles iniciales, moles consumidos,
 * exceso sobrante y moles de producto formados.
 */
export function drawStoichiometryPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const params = resolveStoichInput(state);
  const res = computeLimitingReactant(params);

  const initialTotal = params.reactantMoles.reduce((acc, m) => acc + m, 0);
  const leftoverTotal = res.excessReactants.reduce((acc, ex) => acc + ex.leftoverMoles, 0);
  const consumedTotal = Math.max(0, initialTotal - leftoverTotal);
  const productsTotal = res.productsFormed.reduce((acc, p) => acc + p.molesFormed, 0);

  const rows = [
    { label: 'Inicial', val: initialTotal, color: '#38bdf8' },
    { label: 'Consum.', val: consumedTotal, color: '#2dd4bf' },
    { label: 'Exceso', val: leftoverTotal, color: '#f59e0b' },
    { label: 'Producto', val: productsTotal, color: '#22c55e' },
  ];

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 50;
  const padR = 36;
  const padT = 15;
  const padB = 6;
  const maxBarW = Math.max(20, w - padL - padR);
  const maxVal = Math.max(0.5, ...rows.map((r) => r.val));
  const rowH = (h - padT - padB) / rows.length;

  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  plotCtx.fillStyle = '#e2e8f0';
  plotCtx.fillText(
    `Lim: ${res.limitingFormula} | ${res.totalMassAfterG.toFixed(1)} g`,
    8,
    2,
  );

  rows.forEach((row, idx) => {
    const cy = padT + idx * rowH + rowH * 0.5;
    const barH = Math.max(6, rowH - 5);
    const barW = clamp((row.val / maxVal) * maxBarW, 0, maxBarW);

    plotCtx.font = PLOT_FONT_SM;
    plotCtx.textAlign = 'right';
    plotCtx.textBaseline = 'middle';
    plotCtx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    plotCtx.fillText(row.label, padL - 5, cy);

    // Pista de fondo
    plotCtx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    drawRoundedRect(plotCtx, padL, cy - barH * 0.5, maxBarW, barH, 3);
    plotCtx.fill();

    // Barra activa
    if (barW > 0.5) {
      plotCtx.fillStyle = row.color;
      drawRoundedRect(plotCtx, padL, cy - barH * 0.5, barW, barH, 3);
      plotCtx.fill();
    }

    // Valor numerico
    plotCtx.textAlign = 'left';
    plotCtx.fillStyle = row.color;
    plotCtx.fillText(`${row.val.toFixed(2)}m`, padL + maxBarW + 4, cy);
  });
}

// --- 3E. Circuitos Electricos DC 3D y Ley de Ohm -----------------------------

function resolveCircuitInput(state = {}) {
  const rawTopo = String(state.circuitTopology ?? state.topology ?? 'paralelo').trim().toLowerCase();
  const validIds = CIRCUIT_TOPOLOGIES.map((t) => t.id);
  const topology = validIds.includes(rawTopo) ? rawTopo : 'paralelo';

  const voltageV = clamp(numOr(state.circuitVoltageV ?? state.voltageV, 12), 0, 48);

  let rawR = state.circuitResistances ?? state.resistancesOhm;
  if (!Array.isArray(rawR) || rawR.length < 2) {
    const r1 = state.circuitR1 ?? state.r1;
    const r2 = state.circuitR2 ?? state.r2;
    const r3 = state.circuitR3 ?? state.r3;
    if (r1 !== undefined || r2 !== undefined || r3 !== undefined) {
      rawR = [numOr(r1, 6), numOr(r2, 12), numOr(r3, 12)];
    } else {
      rawR = [6, 12, 12];
    }
  }
  const resistancesOhm = rawR.slice(0, 3).map((v) => clamp(numOr(v, 10), 0.5, 200));

  const fuseLimitA = clamp(numOr(state.circuitFuseA ?? state.circuitFuseLimitA ?? state.fuseLimitA, 8.0), 0.5, 40);
  const switchClosed =
    state.circuitSwitchClosed !== undefined
      ? Boolean(state.circuitSwitchClosed)
      : state.switchClosed !== undefined
        ? Boolean(state.switchClosed)
        : true;

  return { topology, voltageV, resistancesOhm, fuseLimitA, switchClosed };
}

const RESISTOR_BAND_COLORS = Object.freeze([
  0x111827, // 0 negro
  0x78350f, // 1 marron
  0xdc2626, // 2 rojo
  0xf97316, // 3 naranja
  0xeab308, // 4 amarillo
  0x16a34a, // 5 verde
  0x2563eb, // 6 azul
  0x9333ea, // 7 violeta
  0x64748b, // 8 gris
  0xf8fafc, // 9 blanco
]);

function getResistorBandColors(ohm) {
  const val = clamp(Math.round(ohm * 10) / 10, 1, 990);
  if (val < 10) {
    const d1 = clamp(Math.floor(val), 0, 9);
    const d2 = clamp(Math.round((val - d1) * 10) % 10, 0, 9);
    return [RESISTOR_BAND_COLORS[d1], RESISTOR_BAND_COLORS[d2], 0xd97706, 0xeab308];
  }
  let mantissa = val;
  let exp = 0;
  while (mantissa >= 100 && exp < 4) {
    mantissa /= 10;
    exp += 1;
  }
  const rounded = Math.round(mantissa);
  const d1 = clamp(Math.floor(rounded / 10), 0, 9);
  const d2 = clamp(rounded % 10, 0, 9);
  return [
    RESISTOR_BAND_COLORS[d1],
    RESISTOR_BAND_COLORS[d2],
    RESISTOR_BAND_COLORS[clamp(exp, 0, 9)],
    0xeab308, // tolerancia oro +-5%
  ];
}

function buildAxialResistor3D(resistanceOhm, x, y, z, rotateY = 0) {
  const resGroup = new THREE.Group();
  resGroup.position.set(x, y, z);
  resGroup.rotation.y = rotateY;

  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6c7a9,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.42,
    clearcoatRoughness: 0.25,
  });
  const leadMat = makeBrushedMetalMat(0xcbd5e1, { roughness: 0.2, metalness: 0.92 });

  // Cuerpo ceramico axial (cilindro central + hombros redondeados)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.42, 18), ceramicMat);
  core.rotation.z = Math.PI / 2;
  resGroup.add(core);
  for (const sx of [-0.18, 0.18]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), ceramicMat);
    cap.position.x = sx;
    cap.scale.set(0.85, 1, 1);
    resGroup.add(cap);
  }

  // Terminales axiales de cobre estanado
  const leads = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 10), leadMat);
  leads.rotation.z = Math.PI / 2;
  resGroup.add(leads);

  // 4 bandas de colores reales EIA segun resistanceOhm
  const bands = getResistorBandColors(resistanceOhm);
  const bandXs = [-0.12, -0.04, 0.04, 0.13];
  bands.forEach((hex, idx) => {
    const bandMat = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: idx === 3 ? 0.25 : 0.4,
      metalness: idx === 3 ? 0.85 : 0.1,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.036, 18), bandMat);
    band.rotation.z = Math.PI / 2;
    band.position.x = bandXs[idx];
    resGroup.add(band);
  });

  return resGroup;
}

function createEdisonBulbGeometry() {
  const pts = [
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(0.18, 0.45),
    new THREE.Vector2(0.27, 0.58),
    new THREE.Vector2(0.35, 0.74),
    new THREE.Vector2(0.34, 0.9),
    new THREE.Vector2(0.25, 1.04),
    new THREE.Vector2(0.12, 1.12),
    new THREE.Vector2(0.0, 1.14),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

function createTungstenFilamentGeometry() {
  const pts = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const archAngle = Math.PI * (0.12 + 0.76 * u);
    const baseX = -Math.cos(archAngle) * 0.13;
    const baseY = 0.58 + Math.sin(archAngle) * 0.24;
    const coilPhase = u * 11 * Math.PI * 2;
    const coilR = 0.018 * Math.sin(u * Math.PI);
    pts.push(
      new THREE.Vector3(
        baseX + Math.cos(coilPhase) * coilR * 0.6,
        baseY + Math.sin(coilPhase) * coilR,
        Math.cos(coilPhase) * coilR,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 72, 0.011, 8, false);
}

function buildLightBulb3D(element, x, y, z, { addWarmLight = false, resistorOffset = null, resistorRotY = 0 } = {}) {
  const bulbGroup = new THREE.Group();
  bulbGroup.position.set(x, y, z);

  const br = clamp(element.brightnessRatio, 0, 1);
  const glowColor = new THREE.Color(0xf59e0b).lerp(new THREE.Color(0xfef08a), br);

  // Base de porcelana negra y casquillo roscado de laton E27
  const ceramic = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.14, 24),
    makeBrushedMetalMat(0x1e293b, { roughness: 0.38, metalness: 0.35 }),
  );
  ceramic.position.y = 0.07;
  bulbGroup.add(ceramic);

  const brassE27Mat = makeBrushedMetalMat(0xd97706, { roughness: 0.2, metalness: 0.9 });
  const socketCore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.24, 24), brassE27Mat);
  socketCore.position.y = 0.25;
  bulbGroup.add(socketCore);

  // Roscas helicoidales visuales del casquillo E27
  for (let t = 0; t < 4; t++) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 8, 24), brassE27Mat);
    thread.rotation.x = Math.PI / 2;
    thread.position.y = 0.17 + t * 0.052;
    bulbGroup.add(thread);
  }

  // Soportes internos de vidrio y alambres conductores de tungsteno
  const glassStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.068, 0.22, 12),
    makeBorosilicateGlassMat(0xe2e8f0, { opacity: 0.85, thickness: 0.12 }),
  );
  glassStem.position.y = 0.45;
  bulbGroup.add(glassStem);

  const postMat = makeBrushedMetalMat(0xcbd5e1, { roughness: 0.22, metalness: 0.9 });
  for (const sx of [-0.11, 0.11]) {
    const post = makeCylinderBetween(
      new THREE.Vector3(sx * 0.45, 0.38, 0),
      new THREE.Vector3(sx, 0.65, 0),
      0.011,
      0.011,
      postMat,
      8,
    );
    if (post) bulbGroup.add(post);
  }

  // Filamento helicoidal de tungsteno con brillo proporcional a brightnessRatio
  const filamentIntensity = br > 0.005 ? 0.45 + br * 2.6 : 0.04;
  const filamentMat = makeEmissiveGlowMat(0xfef08a, filamentIntensity);
  if (br <= 0.005) {
    filamentMat.color.setHex(0x64748b);
    filamentMat.emissive.setHex(0x1e293b);
  }
  const filament = new THREE.Mesh(createTungstenFilamentGeometry(), filamentMat);
  bulbGroup.add(filament);

  // Bulbo Edison de vidrio soplado borosilicato
  const glassBulb = new THREE.Mesh(
    createEdisonBulbGeometry(),
    makeBorosilicateGlassMat(0xf8fafc, {
      opacity: 0.88,
      thickness: 0.22,
      roughness: 0.05,
    }),
  );
  bulbGroup.add(glassBulb);

  // Halo calido suave alrededor del filamento cuando esta encendido
  if (br > 0.02) {
    const haloMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: br * 0.26,
      depthWrite: false,
    });
    const outerGlow = new THREE.Mesh(new THREE.SphereGeometry(0.46 + br * 0.2, 18, 16), haloMat);
    outerGlow.position.y = 0.78;
    bulbGroup.add(outerGlow);
  }

  // Pequena PointLight calida en el bombillo central encendido para iluminar cobre y tablero
  if (addWarmLight && br > 0.04) {
    const warmLight = new THREE.PointLight(0xffd27d, 0.8 + br * 2.4, 6.5, 1.8);
    warmLight.position.set(0, 0.82, 0);
    bulbGroup.add(warmLight);
  }

  // Resistor axial ceramico con bandas de colores reales montado en serie junto al bombillo
  if (resistorOffset) {
    const res = buildAxialResistor3D(
      element.resistanceOhm,
      resistorOffset[0],
      resistorOffset[1],
      resistorOffset[2],
      resistorRotY,
    );
    bulbGroup.add(res);
  }

  // Etiqueta R1 / R2 / R3
  const lbl = makeLabelSprite(`${element.label} (${element.resistanceOhm} ohm)`, {
    bg: 'rgba(15, 23, 42, 0.84)',
    color: br > 0.2 ? '#fde047' : '#cbd5e1',
    heightWorld: 0.25,
  });
  if (lbl) {
    lbl.position.set(0, 1.46, 0);
    bulbGroup.add(lbl);
  }

  return bulbGroup;
}

function buildWirePolyline(group, points, copperMat) {
  const jointGeo = new THREE.SphereGeometry(0.054, 10, 10);
  for (let i = 0; i < points.length - 1; i++) {
    const seg = makeCylinderBetween(points[i], points[i + 1], 0.044, 0.044, copperMat, 12);
    if (seg) group.add(seg);
  }
  for (const pt of points) {
    const j = new THREE.Mesh(jointGeo, copperMat);
    j.position.copy(pt);
    group.add(j);
  }
}

function buildPolylineTracker(points) {
  const segLengths = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = points[i].distanceTo(points[i + 1]);
    segLengths.push(len);
    totalLen += len;
  }
  return { points, segLengths, totalLen: Math.max(1e-5, totalLen) };
}

function samplePolyline(tracker, tNorm, outVec) {
  const target = clamp(tNorm, 0, 1) * tracker.totalLen;
  let accum = 0;
  for (let i = 0; i < tracker.segLengths.length; i++) {
    const segLen = tracker.segLengths[i];
    if (accum + segLen >= target || i === tracker.segLengths.length - 1) {
      const localT = segLen > 1e-5 ? (target - accum) / segLen : 0;
      outVec.lerpVectors(tracker.points[i], tracker.points[i + 1], clamp(localT, 0, 1));
      return outVec;
    }
    accum += segLen;
  }
  return outVec.copy(tracker.points[0]);
}

/**
 * Renderiza el laboratorio de circuitos DC 3D (3E): tablero de madera oscura/obsidiana con marco
 * de aluminio cepillado y bornes de laton dorado, fuente DC de banco con LED piloto,
 * interruptor de cuchilla de cobre articulado, portafusibles de vidrio borosilicato,
 * resistores axiales ceramicos con bandas de colores reales + bombillos Edison con filamento
 * helicoidal de tungsteno y 24 electrones cian en group.userData.electrons.
 */
export function renderCircuitsScene(group, state = {}) {
  clearGroup(group);
  const params = resolveCircuitInput(state);
  const circuit = computeCircuitState(params);

  const boardY = -1.25;
  const wireY = boardY + 0.23;

  const aluminumMat = makeBrushedMetalMat(0x94a3b8, { roughness: 0.24, metalness: 0.88 });
  const brassMat = makeBrushedMetalMat(0xeab308, { roughness: 0.18, metalness: 0.92 });
  const copperMat = makeBrushedMetalMat(0xd97706, { roughness: 0.2, metalness: 0.9 });

  // Tablero de laboratorio electrico: chasis de madera oscura/obsidiana + marco de aluminio cepillado
  const darkWoodMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b1512,
    roughness: 0.38,
    metalness: 0.06,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.24, 4.8), darkWoodMat);
  board.position.set(0, boardY, 0);
  group.add(board);

  // Marco perimetral de aluminio cepillado
  const frameFront = new THREE.Mesh(new THREE.BoxGeometry(8.04, 0.28, 0.12), aluminumMat);
  frameFront.position.set(0, boardY + 0.01, 2.42);
  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(8.04, 0.28, 0.12), aluminumMat);
  frameBack.position.set(0, boardY + 0.01, -2.42);
  const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 4.96), aluminumMat);
  frameLeft.position.set(-3.96, boardY + 0.01, 0);
  const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 4.96), aluminumMat);
  frameRight.position.set(3.96, boardY + 0.01, 0);
  group.add(frameFront, frameBack, frameLeft, frameRight);

  // Bornes de laton dorado en las 4 esquinas de anclaje del tablero
  const postGeo = new THREE.CylinderGeometry(0.08, 0.095, 0.18, 16);
  for (const [bx, bz] of [[-3.55, 2.05], [3.55, 2.05], [-3.55, -2.05], [3.55, -2.05]]) {
    const terminal = new THREE.Mesh(postGeo, brassMat);
    terminal.position.set(bx, boardY + 0.18, bz);
    group.add(terminal);
  }

  // Rieles visuales + (rojo) y - (azul) empotrados
  const posRail = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.018, 0.06),
    makeEmissiveGlowMat(0xef4444, 0.45),
  );
  posRail.position.set(0, boardY + 0.13, 2.15);
  const negRail = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.018, 0.06),
    makeEmissiveGlowMat(0x3b82f6, 0.45),
  );
  negRail.position.set(0, boardY + 0.13, -2.15);
  group.add(negRail, posRail);

  // Fuente DC de banco / Bateria industrial 3D (lado izquierdo)
  const batX = -3.05;
  const batGroup = new THREE.Group();
  batGroup.position.set(batX, boardY + 0.12, 0);

  const batBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 1.24, 1.58),
    makeBrushedMetalMat(0x1e293b, { roughness: 0.3, metalness: 0.82 }),
  );
  batBody.position.y = 0.62;
  batGroup.add(batBody);

  // Placa frontal metalica cepillada
  const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.08, 1.42), aluminumMat);
  facePlate.position.set(0.49, 0.62, 0);
  batGroup.add(facePlate);

  // Indicador de voltaje proporcional y LED piloto
  const voltFrac = clamp(params.voltageV / 24, 0.08, 1);
  const batMeter = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.16 + voltFrac * 0.56, 0.38),
    makeEmissiveGlowMat(0xf59e0b, params.voltageV > 0 ? 1.15 : 0.1),
  );
  batMeter.position.set(0.51, 0.34 + voltFrac * 0.28, -0.22);
  batGroup.add(batMeter);

  const ledOn = params.voltageV > 0 && !circuit.fuseBlown;
  const pilotLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    makeEmissiveGlowMat(circuit.fuseBlown ? 0xef4444 : ledOn ? 0x22c55e : 0x475569, ledOn || circuit.fuseBlown ? 1.65 : 0.08),
  );
  pilotLed.position.set(0.52, 0.96, 0.36);
  batGroup.add(pilotLed);

  // Bornes rojo (+) y azul/negro (-) con nucleo de laton
  const posCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.135, 0.2, 16),
    makeOrganicCellMat(0xef4444, { clearcoat: 0.7, roughness: 0.26 }),
  );
  posCollar.position.set(0, 1.32, 0.48);
  const posPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12), brassMat);
  posPin.position.set(0, 1.46, 0.48);

  const negCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.135, 0.2, 16),
    makeOrganicCellMat(0x1d4ed8, { clearcoat: 0.7, roughness: 0.26 }),
  );
  negCollar.position.set(0, 1.32, -0.48);
  const negPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12), brassMat);
  negPin.position.set(0, 1.46, -0.48);
  batGroup.add(posCollar, posPin, negCollar, negPin);

  const batLbl = makeLabelSprite(`${params.voltageV.toFixed(0)} V DC`, {
    bg: 'rgba(15, 23, 42, 0.86)',
    color: '#fbbf24',
    heightWorld: 0.27,
  });
  if (batLbl) {
    batLbl.position.set(0, 1.9, 0);
    batGroup.add(batLbl);
  }
  group.add(batGroup);

  // Interruptor de cuchilla de cobre articulado con mango aislante y contactos de laton
  const swX = -1.78;
  const swZ = 1.65;
  const swBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.14, 0.5),
    makeBrushedMetalMat(0x1e293b, { roughness: 0.4, metalness: 0.45 }),
  );
  swBase.position.set(swX, boardY + 0.18, swZ);
  group.add(swBase);

  for (const dx of [-0.36, 0.36]) {
    const contactPost = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.24, 14), brassMat);
    contactPost.position.set(swX + dx, boardY + 0.32, swZ);
    const clipJaw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.14), brassMat);
    clipJaw.position.set(swX + dx, boardY + 0.42, swZ);
    group.add(contactPost, clipJaw);
  }

  const leverPivot = new THREE.Group();
  leverPivot.position.set(swX - 0.36, boardY + 0.4, swZ);
  leverPivot.rotation.z = params.switchClosed ? 0 : 0.72;
  const copperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.045, 0.075), copperMat);
  copperBlade.position.x = 0.37;
  const handleGrip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.16, 8, 12),
    makeOrganicCellMat(params.switchClosed ? 0x16a34a : 0xdc2626, {
      clearcoat: 0.75,
      roughness: 0.24,
      emissiveIntensity: 0.35,
    }),
  );
  handleGrip.rotation.z = Math.PI / 2;
  handleGrip.position.x = 0.84;
  leverPivot.add(copperBlade, handleGrip);
  group.add(leverPivot);

  // Portafusibles cilindrico de vidrio borosilicato (filamento intacto vs fundido con chispazo oscuro)
  const fuseX = -0.35;
  const fuseZ = 1.65;
  const fuseHolderBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.12, 0.42),
    makeBrushedMetalMat(0x1e293b, { roughness: 0.4, metalness: 0.45 }),
  );
  fuseHolderBase.position.set(fuseX, boardY + 0.17, fuseZ);
  group.add(fuseHolderBase);

  const fuseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.78, 24),
    makeBorosilicateGlassMat(0xe2e8f0, { opacity: 0.92, thickness: 0.24 }),
  );
  fuseGlass.rotation.z = Math.PI / 2;
  fuseGlass.position.set(fuseX, wireY + 0.1, fuseZ);
  group.add(fuseGlass);

  for (const dx of [-0.42, 0.42]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.15, 20), aluminumMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(fuseX + dx, wireY + 0.1, fuseZ);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.32), brassMat);
    clip.position.set(fuseX + dx, wireY + 0.02, fuseZ);
    group.add(cap, clip);
  }

  if (!circuit.fuseBlown) {
    const intactWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.74, 12),
      makeEmissiveGlowMat(0x10b981, 1.25),
    );
    intactWire.rotation.z = Math.PI / 2;
    intactWire.position.set(fuseX, wireY + 0.1, fuseZ);
    group.add(intactWire);
  } else {
    // Filamento fundido + nube de hollín oscuro + arco chispazo rojo-naranja
    const blownMat = makeEmissiveGlowMat(0xef4444, 1.85);
    for (const side of [-1, 1]) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.23, 10), blownMat);
      stub.rotation.z = Math.PI / 2;
      stub.position.set(fuseX + side * 0.24, wireY + 0.1, fuseZ);
      group.add(stub);
    }
    const charCloud = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0x09090b,
        roughness: 0.9,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    charCloud.scale.set(1.25, 0.9, 0.9);
    charCloud.position.set(fuseX, wireY + 0.1, fuseZ);
    group.add(charCloud);

    const spark = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 20), blownMat);
    spark.position.set(fuseX, wireY + 0.1, fuseZ);
    group.add(spark);
  }

  // Cableado de cobre, resistores axiales ceramicos en serie y bombillos Edison segun topologia
  const v = (x, z) => new THREE.Vector3(x, wireY, z);
  const electronTracks = [];
  const isActive = circuit.switchClosed && !circuit.fuseBlown && circuit.totalCurrentA > 1e-6;

  if (params.topology === 'serie') {
    const bulbSpecs = [
      { pos: [1.15, 1.65], resOffset: [-0.62, 0.12, 0], resRotY: 0 },
      { pos: [2.85, 0.0], resOffset: [0, 0.12, 0.68], resRotY: Math.PI / 2 },
      { pos: [1.15, -1.65], resOffset: [0.62, 0.12, 0], resRotY: 0 },
    ];
    circuit.elements.forEach((el, i) => {
      const spec = bulbSpecs[i] ?? bulbSpecs[0];
      group.add(
        buildLightBulb3D(el, spec.pos[0], boardY + 0.12, spec.pos[1], {
          addWarmLight: isActive && i === 1,
          resistorOffset: spec.resOffset,
          resistorRotY: spec.resRotY,
        }),
      );
    });

    const loopPts = [
      v(batX, 0.55),
      v(batX, 1.65),
      v(2.85, 1.65),
      v(2.85, -1.65),
      v(batX, -1.65),
      v(batX, -0.55),
    ];
    buildWirePolyline(group, loopPts, copperMat);
    electronTracks.push({
      tracker: buildPolylineTracker(loopPts),
      branchIndex: -1,
      weight: 1,
    });
  } else if (params.topology === 'paralelo') {
    const branchXs = [0.75, 1.95, 3.15];
    circuit.elements.forEach((el, i) => {
      const bx = branchXs[i] ?? 1.95;
      group.add(
        buildLightBulb3D(el, bx, boardY + 0.12, -0.18, {
          addWarmLight: isActive && i === 1,
          resistorOffset: [0, 0.12, 0.92],
          resistorRotY: Math.PI / 2,
        }),
      );
      const branchPts = [v(bx, 1.65), v(bx, -1.65)];
      buildWirePolyline(group, branchPts, copperMat);
      electronTracks.push({
        tracker: buildPolylineTracker(branchPts),
        branchIndex: i,
        weight: 0.2,
      });
    });

    const topBus = [v(batX, 0.55), v(batX, 1.65), v(3.15, 1.65)];
    const botBus = [v(3.15, -1.65), v(batX, -1.65), v(batX, -0.55)];
    buildWirePolyline(group, topBus, copperMat);
    buildWirePolyline(group, botBus, copperMat);
    electronTracks.push({ tracker: buildPolylineTracker(topBus), branchIndex: -1, weight: 0.2 });
    electronTracks.push({ tracker: buildPolylineTracker(botBus), branchIndex: -1, weight: 0.2 });
  } else {
    // mixto: R1 en serie con (R2 || R3)
    const bulbSpecs = [
      { pos: [0.82, 1.65], resOffset: [-0.58, 0.12, 0], resRotY: 0 },
      { pos: [1.85, -0.18], resOffset: [0, 0.12, 0.92], resRotY: Math.PI / 2 },
      { pos: [3.15, -0.18], resOffset: [0, 0.12, 0.92], resRotY: Math.PI / 2 },
    ];
    circuit.elements.forEach((el, i) => {
      const spec = bulbSpecs[i] ?? bulbSpecs[1];
      group.add(
        buildLightBulb3D(el, spec.pos[0], boardY + 0.12, spec.pos[1], {
          addWarmLight: isActive && i === 1,
          resistorOffset: spec.resOffset,
          resistorRotY: spec.resRotY,
        }),
      );
    });

    const mainTop = [v(batX, 0.55), v(batX, 1.65), v(3.15, 1.65)];
    const branch2 = [v(1.85, 1.65), v(1.85, -1.65)];
    const branch3 = [v(3.15, 1.65), v(3.15, -1.65)];
    const mainBot = [v(3.15, -1.65), v(batX, -1.65), v(batX, -0.55)];

    buildWirePolyline(group, mainTop, copperMat);
    buildWirePolyline(group, branch2, copperMat);
    buildWirePolyline(group, branch3, copperMat);
    buildWirePolyline(group, mainBot, copperMat);

    electronTracks.push({ tracker: buildPolylineTracker(mainTop), branchIndex: 0, weight: 0.28 });
    electronTracks.push({ tracker: buildPolylineTracker(branch2), branchIndex: 1, weight: 0.22 });
    electronTracks.push({ tracker: buildPolylineTracker(branch3), branchIndex: 2, weight: 0.22 });
    electronTracks.push({ tracker: buildPolylineTracker(mainBot), branchIndex: -1, weight: 0.28 });
  }

  // 24 esferas de electrones cian (group.userData.electrons)
  const electronCount = 24;
  const electronGeo = new THREE.SphereGeometry(0.078, 12, 12);
  const electronMat = makeEmissiveGlowMat(0x22d3ee, isActive ? 1.45 : 0.16);

  const electrons = [];
  const totalWeight = electronTracks.reduce((acc, tr) => acc + tr.weight, 0);
  let assigned = 0;

  electronTracks.forEach((tr, trackIdx) => {
    const isLast = trackIdx === electronTracks.length - 1;
    const countForTrack = isLast
      ? electronCount - assigned
      : Math.max(1, Math.round((tr.weight / totalWeight) * electronCount));
    const safeCount = Math.max(0, Math.min(countForTrack, electronCount - assigned));

    for (let k = 0; k < safeCount; k++) {
      const t = (k + 0.5) / Math.max(1, safeCount);
      const mesh = new THREE.Mesh(electronGeo, electronMat);
      samplePolyline(tr.tracker, t, mesh.position);
      group.add(mesh);
      electrons.push({
        mesh,
        tracker: tr.tracker,
        branchIndex: tr.branchIndex,
        t,
      });
      assigned += 1;
    }
  });

  // Etiqueta superior del estado del circuito
  const statusText = circuit.fuseBlown
    ? `FUSIBLE QUEMADO (>${params.fuseLimitA.toFixed(1)} A)`
    : !circuit.switchClosed
      ? 'CIRCUITO ABIERTO (0.00 A)'
      : `${params.topology.toUpperCase()} | I=${circuit.totalCurrentA.toFixed(2)} A | P=${circuit.totalPowerW.toFixed(1)} W`;
  const statusLbl = makeLabelSprite(statusText, {
    bg: circuit.fuseBlown ? 'rgba(127, 29, 29, 0.9)' : 'rgba(15, 23, 42, 0.86)',
    color: circuit.fuseBlown ? '#fca5a5' : !circuit.switchClosed ? '#94a3b8' : '#38bdf8',
    heightWorld: 0.3,
  });
  if (statusLbl) {
    statusLbl.position.set(0, 1.4, -1.9);
    group.add(statusLbl);
  }

  enableGroupShadows(group);

  group.userData.electrons = electrons;
  group.userData.circuitSim = {
    circuit,
    electronMat,
    tmpVec: new THREE.Vector3(),
  };

  return circuit;
}

/**
 * Avanza las 24 esferas de electrones cian a lo largo de sus segmentos de cable activos
 * a velocidad proporcional a la corriente de su rama (detenidos si switch abierto o fusible quemado).
 */
export function updateCircuitElectrons(group, dt = 0.016, state = null) {
  const electrons = group?.userData?.electrons;
  const sim = group?.userData?.circuitSim;
  if (!Array.isArray(electrons) || !sim) return;

  const safeDt = clamp(numOr(dt, 0.016), 0, 0.05);
  if (safeDt <= 0) return;

  const circuit = state ? computeCircuitState(resolveCircuitInput(state)) : sim.circuit;
  const active = circuit.switchClosed && !circuit.fuseBlown && circuit.totalCurrentA > 1e-6;

  if (sim.electronMat) {
    sim.electronMat.emissiveIntensity = active ? 0.92 : 0.14;
  }
  if (!active) return;

  for (const e of electrons) {
    const branchCurrent =
      e.branchIndex >= 0 && circuit.elements[e.branchIndex]
        ? circuit.elements[e.branchIndex].currentA
        : circuit.totalCurrentA;
    // Velocidad visual monotona y proporcional a la corriente de rama
    const speedWorld = clamp(branchCurrent * 0.65, 0.08, 4.8);
    const deltaT = (speedWorld * safeDt) / e.tracker.totalLen;
    e.t = (e.t + deltaT) % 1;
    samplePolyline(e.tracker, e.t, sim.tmpVec);
    e.mesh.position.copy(sim.tmpVec);
  }
}

/**
 * Mini-grafico 2D de barras agrupadas de Potencia (W) y Corriente (A) en R1, R2 y R3.
 */
export function drawCircuitPlot(plotCtx, w = 236, h = 82, state = {}) {
  if (!plotCtx) return;
  const params = resolveCircuitInput(state);
  const circuit = computeCircuitState(params);

  drawPlotBackdrop(plotCtx, w, h);
  const padL = 12;
  const padR = 10;
  const padT = 16;
  const padB = 15;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const elements = circuit.elements;
  const maxPower = Math.max(REFERENCE_BULB_POWER_W * 0.5, ...elements.map((el) => el.powerW));
  const maxCurr = Math.max(2.0, ...elements.map((el) => el.currentA));

  // Encabezado con resumen electrico
  plotCtx.font = PLOT_FONT;
  plotCtx.textAlign = 'left';
  plotCtx.textBaseline = 'top';
  if (circuit.fuseBlown) {
    plotCtx.fillStyle = '#f87171';
    plotCtx.fillText(`FUSIBLE QUEMADO | Req ${circuit.equivalentResistanceOhm.toFixed(1)} ohm`, 8, 2);
  } else if (!circuit.switchClosed) {
    plotCtx.fillStyle = '#94a3b8';
    plotCtx.fillText(`ABIERTO | Req ${circuit.equivalentResistanceOhm.toFixed(1)} ohm`, 8, 2);
  } else {
    plotCtx.fillStyle = '#e2e8f0';
    plotCtx.fillText(
      `P(W) ambar | I(A) cian | Tot ${circuit.totalPowerW.toFixed(1)}W`,
      8,
      2,
    );
  }

  // Linea base
  plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  plotCtx.lineWidth = 1;
  plotCtx.beginPath();
  plotCtx.moveTo(padL, padT + ph);
  plotCtx.lineTo(w - padR, padT + ph);
  plotCtx.stroke();

  const slotW = pw / Math.max(1, elements.length);
  const barW = Math.min(20, slotW * 0.28);

  elements.forEach((el, idx) => {
    const cx = padL + slotW * (idx + 0.5);
    const pH = clamp((el.powerW / maxPower) * (ph - 10), 0, ph - 10);
    const iH = clamp((el.currentA / maxCurr) * (ph - 10), 0, ph - 10);

    // Barra Potencia (W) en ambar
    const px = cx - barW - 2;
    plotCtx.fillStyle = '#f59e0b';
    if (pH > 0.5) {
      drawRoundedRect(plotCtx, px, padT + ph - pH, barW, pH, 2);
      plotCtx.fill();
    }

    // Barra Corriente (A) en cian
    const ix = cx + 2;
    plotCtx.fillStyle = '#38bdf8';
    if (iH > 0.5) {
      drawRoundedRect(plotCtx, ix, padT + ph - iH, barW, iH, 2);
      plotCtx.fill();
    }

    // Etiquetas numericas sobre cada barra
    plotCtx.font = PLOT_FONT_SM;
    plotCtx.textAlign = 'center';
    plotCtx.textBaseline = 'bottom';
    plotCtx.fillStyle = '#fde68a';
    plotCtx.fillText(`${el.powerW.toFixed(1)}W`, px + barW * 0.5, padT + ph - pH - 1);
    plotCtx.fillStyle = '#7dd3fc';
    plotCtx.fillText(`${el.currentA.toFixed(1)}A`, ix + barW * 0.5, padT + ph - iH - 1);

    // Etiqueta del elemento en el eje X
    plotCtx.textBaseline = 'bottom';
    plotCtx.fillStyle = 'rgba(203, 213, 225, 0.86)';
    plotCtx.fillText(el.label, cx, h - 2);
  });
}
