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

  // Factor de inflado: 0 = disco biconcavo normal, 1 = esfera hinchada a punto de lisis
  const swellFactor = clamp((volRatio - 0.95) / 0.5, 0, 1);

  const profile = [];
  const samples = 24;
  const maxR = 1.05;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples; // 0 (polo inferior) -> 1 (polo superior)
    const theta = (t - 0.5) * Math.PI;
    const rNorm = Math.cos(theta);
    const r = Math.max(0.008, rNorm * maxR);

    // Perfil biconcavo clasico de eritrocito que se hincha hacia una esfera
    const biconcaveY = Math.sin(theta) * (0.24 + 0.46 * rNorm * rNorm);
    const sphereY = Math.sin(theta) * 0.96;
    const y = lerp(biconcaveY, sphereY, swellFactor);
    profile.push(new THREE.Vector2(r, y));
  }

  const rbcGeo = new THREE.LatheGeometry(profile, 36);
  const rbcColor = isCrenation ? 0xdc2626 : isLysis ? 0xf87171 : 0xef4444;
  const rbcMat = makeGlossMat(rbcColor, {
    emissive: isLysis ? 0xef4444 : 0x991b1b,
    emissiveIntensity: isLysis ? 0.34 : 0.22,
    roughness: isCrenation ? 0.36 : 0.22,
    clearcoat: 0.85,
    transparent: isLysis,
    opacity: isLysis ? 0.72 : 1.0,
  });

  const bodyMesh = new THREE.Mesh(rbcGeo, rbcMat);
  bodyMesh.scale.setScalar(linearScale);
  bodyMesh.rotation.x = 0.32;
  bodyMesh.rotation.z = -0.18;
  cellGroup.add(bodyMesh);

  let burstParticles = [];

  if (isCrenation) {
    // Protuberancias espinosas (crenacion) en celula encogida
    const spikeMat = makeGlossMat(0xef4444, {
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.28,
      roughness: 0.34,
    });
    const spikeGeo = new THREE.ConeGeometry(0.11, 0.32, 8);
    const spikeCount = 20;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < spikeCount; i++) {
      const yy = 1 - (i / (spikeCount - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const ang = goldenAngle * i;
      const dir = new THREE.Vector3(Math.cos(ang) * rad, yy * 0.55, Math.sin(ang) * rad).normalize();
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.position.copy(dir).multiplyScalar(0.84 * linearScale);
      spike.quaternion.setFromUnitVectors(UP_VEC, dir);
      cellGroup.add(spike);
    }
  }

  if (isLysis) {
    // Grieta de ruptura y particulas de hemoglobina liberadas
    const ruptureRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55 * linearScale, 0.036, 8, 28, Math.PI * 1.45),
      makeGlossMat(0xfca5a5, { emissive: 0xef4444, emissiveIntensity: 0.9 }),
    );
    ruptureRing.position.set(0.38, 0.35, 0.58);
    ruptureRing.rotation.set(0.4, 0.5, 0.2);
    cellGroup.add(ruptureRing);

    const burstMat = makeGlossMat(0xf87171, {
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    const burstGeo = new THREE.SphereGeometry(0.068, 10, 10);
    const rand = seededRandom(901);
    for (let i = 0; i < 16; i++) {
      const dir = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
      const dist = lerp(0.95, 1.65, rand());
      const mesh = new THREE.Mesh(burstGeo, burstMat);
      mesh.position.copy(dir).multiplyScalar(dist);
      cellGroup.add(mesh);
      burstParticles.push({
        mesh,
        dir,
        phase: rand(),
        speed: lerp(0.35, 0.72, rand()),
        minR: 0.85 * linearScale,
        maxR: 1.72,
      });
    }
  }

  return {
    cellGroup,
    boundaryRadius: clamp(1.08 * linearScale, 0.78, 1.38),
    burstParticles,
  };
}

function buildPlantOsmosisMesh(osm) {
  const cellGroup = new THREE.Group();
  const isTurgid = osm.cellState === 'TURGENTE';
  const isPlasmolysis = osm.cellState === 'PLASMOLISIS';

  const hw = 1.24;
  const hh = 0.96;
  const hd = 0.86;
  const barR = 0.085;

  // Pared celular rectangular rigida (0x22c55e) formada por marco 3D + paneles translucidos
  const wallFrameMat = makeGlossMat(0x22c55e, {
    emissive: 0x15803d,
    emissiveIntensity: isTurgid ? 0.34 : 0.2,
    roughness: 0.32,
  });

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
    const beam = makeCylinderBetween(corners[a], corners[b], barR, barR, wallFrameMat, 10);
    if (beam) cellGroup.add(beam);
  }
  const jointGeo = new THREE.SphereGeometry(barR * 1.15, 10, 10);
  for (const c of corners) {
    const joint = new THREE.Mesh(jointGeo, wallFrameMat);
    joint.position.copy(c);
    cellGroup.add(joint);
  }

  // Caras translucidas de la pared rigida
  const wallShell = new THREE.Mesh(
    new THREE.BoxGeometry(hw * 2, hh * 2, hd * 2),
    makeGlassMat(0x22c55e, 0.14, { emissive: 0x166534, emissiveIntensity: 0.12 }),
  );
  cellGroup.add(wallShell);

  // Escala del protoplasto interno: firme contra la pared en TURGENTE, desprendido en PLASMOLISIS
  const protoScale = isTurgid
    ? 0.94
    : isPlasmolysis
      ? clamp(lerp(0.52, 0.68, (osm.volumeRatio - 0.45) / 0.33), 0.5, 0.7)
      : 0.84;

  const membraneMat = makeGlassMat(0x86efac, isTurgid ? 0.32 : 0.42, {
    emissive: 0x4ade80,
    emissiveIntensity: isTurgid ? 0.28 : 0.18,
  });

  const protoMesh = isPlasmolysis
    ? new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), membraneMat)
    : new THREE.Mesh(
        new THREE.BoxGeometry(hw * 1.88 * protoScale, hh * 1.86 * protoScale, hd * 1.84 * protoScale),
        membraneMat,
      );
  if (isPlasmolysis) {
    protoMesh.scale.set(1.12 * protoScale, 0.86 * protoScale, 0.82 * protoScale);
  }
  cellGroup.add(protoMesh);

  // Vacuola central azul (presiona contra la membrana en TURGENTE, se contrae en PLASMOLISIS)
  const vacScale = isTurgid ? 0.92 : isPlasmolysis ? protoScale * 0.62 : 0.72;
  const vacuole = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 24, 18),
    makeGlossMat(0x0ea5e9, {
      emissive: 0x0284c7,
      emissiveIntensity: isTurgid ? 0.42 : 0.22,
      transparent: true,
      opacity: isTurgid ? 0.76 : 0.64,
      roughness: 0.16,
    }),
  );
  vacuole.scale.set(1.22 * vacScale, 0.86 * vacScale, 0.78 * vacScale);
  cellGroup.add(vacuole);

  // Cloroplastos perifericos y nucleo dentro del protoplasto
  const chloroMat = makeGlossMat(0x16a34a, { emissive: 0x22c55e, emissiveIntensity: 0.3 });
  const chloroGeo = new THREE.CapsuleGeometry(0.08, 0.14, 6, 8);
  const chloroOffsets = [
    [-0.78, 0.42, 0.32],
    [0.74, -0.38, 0.34],
    [0.68, 0.44, -0.28],
    [-0.72, -0.42, -0.26],
  ];
  for (const [cx, cy, cz] of chloroOffsets) {
    const ch = new THREE.Mesh(chloroGeo, chloroMat);
    ch.position.set(cx * protoScale, cy * protoScale, cz * protoScale);
    ch.rotation.z = Math.PI / 3;
    cellGroup.add(ch);
  }

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 14),
    makeGlossMat(0x6366f1, { emissive: 0x4f46e5, emissiveIntensity: 0.35 }),
  );
  nucleus.position.set(-0.66 * protoScale, 0.18 * protoScale, 0.32 * protoScale);
  cellGroup.add(nucleus);

  // En plasmolisis, mostrar hebras de Hecht desde el protoplasto retraido hacia la pared rigida
  if (isPlasmolysis) {
    const strandMat = makeGlossMat(0x4ade80, {
      emissive: 0x22c55e,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.65,
    });
    for (const c of corners) {
      const innerAnchor = c.clone().multiplyScalar(protoScale * 0.52);
      const strand = makeCylinderBetween(innerAnchor, c, 0.016, 0.012, strandMat, 6);
      if (strand) cellGroup.add(strand);
    }
  }

  // En turgencia, flechas cortas de presion de turgencia contra la pared
  if (isTurgid) {
    const turgorMat = makeGlossMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.65 });
    const arrowDirs = [
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, -1, 0),
    ];
    for (const d of arrowDirs) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 10), turgorMat);
      tip.position.set(d.x * (hw - 0.18), d.y * (hh - 0.16), 0);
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

/**
 * Renderiza el modulo 1E de Osmosis: vaso de vidrio translucido con solucion tenida
 * segun concentracion de soluto, membrana semipermeable, eritrocito o celula vegetal
 * y 28 esferas de agua cian + iones de soluto ambar animables.
 */
export function renderOsmosisScene(group, state = {}) {
  clearGroup(group);
  const params = resolveOsmosisInput(state);
  const osm = computeOsmosisState(params);

  const beakerR = 2.42;
  const beakerH = 4.05;
  const beakerBaseY = -2.02;
  const liquidH = 3.35;
  const liquidTopY = beakerBaseY + liquidH;

  // Base de laboratorio
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(beakerR + 0.35, beakerR + 0.48, 0.28, 40),
    makeMetalMat('#1e293b', 0.4, 0.65),
  );
  pedestal.position.y = beakerBaseY - 0.16;
  group.add(pedestal);

  // Vaso de precipitados translucido
  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(beakerR, beakerR, beakerH, 40, 1, true),
    makeGlassMat('#cbd5e1', 0.16),
  );
  glassWall.position.y = beakerBaseY + beakerH * 0.5;
  group.add(glassWall);

  const glassBottom = new THREE.Mesh(
    new THREE.CylinderGeometry(beakerR, beakerR, 0.08, 40),
    makeGlassMat('#cbd5e1', 0.22),
  );
  glassBottom.position.y = beakerBaseY + 0.02;
  group.add(glassBottom);

  const beakerRim = new THREE.Mesh(
    new THREE.TorusGeometry(beakerR, 0.055, 10, 44),
    makeGlassMat('#e2e8f0', 0.45),
  );
  beakerRim.rotation.x = Math.PI / 2;
  beakerRim.position.y = beakerBaseY + beakerH;
  group.add(beakerRim);

  // Marcas de volumen en el frente del vaso
  const tickMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.42 });
  for (let i = 1; i <= 4; i++) {
    const ty = beakerBaseY + i * 0.72;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.01), tickMat);
    tick.position.set(-beakerR * 0.45, ty, beakerR * 0.9);
    group.add(tick);
  }

  // Solucion acuosa tenida segun concentracion de soluto
  const concFrac = clamp(params.extConcentrationM / 0.6, 0, 1);
  const solColor = new THREE.Color('#0ea5e9').lerp(new THREE.Color('#f59e0b'), concFrac * 0.62);
  const liquidMat = makeGlassMat(solColor, lerp(0.14, 0.26, concFrac), {
    emissive: solColor,
    emissiveIntensity: 0.12,
  });
  const liquidCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(beakerR - 0.07, beakerR - 0.07, liquidH, 36, 1, false),
    liquidMat,
  );
  liquidCyl.position.y = beakerBaseY + liquidH * 0.5 + 0.04;
  group.add(liquidCyl);

  const meniscus = new THREE.Mesh(
    new THREE.CircleGeometry(beakerR - 0.08, 36),
    makeGlossMat(solColor, {
      emissive: solColor,
      emissiveIntensity: 0.24,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  meniscus.rotation.x = -Math.PI / 2;
  meniscus.position.y = liquidTopY + 0.04;
  group.add(meniscus);

  // Celula central (eritrocito o vegetal)
  const cellCenterY = beakerBaseY + liquidH * 0.5 + 0.05;
  const builtCell =
    params.cellType === 'vegetal'
      ? buildPlantOsmosisMesh(osm)
      : buildErythrocyteMesh(osm);
  builtCell.cellGroup.position.set(0, cellCenterY, 0);
  group.add(builtCell.cellGroup);

  // Anillo visual de membrana semipermeable con poros selectivos
  const membraneCueR = builtCell.boundaryRadius + 0.22;
  const poreMat = makeGlossMat('#38bdf8', {
    emissive: '#0ea5e9',
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.72,
  });
  const poreGeo = new THREE.BoxGeometry(0.14, 0.032, 0.032);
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

  // 28 esferas de agua cian animables
  const rand = seededRandom(313 + Math.round(params.extConcentrationM * 100));
  const waterGeo = new THREE.SphereGeometry(0.072, 10, 10);
  const waterMat = makeGlossMat('#22d3ee', {
    emissive: '#06b6d4',
    emissiveIntensity: 0.55,
    roughness: 0.14,
  });
  const waterParticles = [];
  const waterCount = 28;
  const innerR = 0.28;
  const outerR = beakerR - 0.22;

  for (let i = 0; i < waterCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = lerp(-0.55, 0.55, rand());
    const dir = new THREE.Vector3(
      Math.cos(theta) * Math.cos(phi),
      Math.sin(phi),
      Math.sin(theta) * Math.cos(phi),
    ).normalize();
    const radius = lerp(innerR, outerR, rand());
    const mesh = new THREE.Mesh(waterGeo, waterMat);
    mesh.position.set(
      dir.x * radius,
      clamp(cellCenterY + dir.y * radius * 0.85, beakerBaseY + 0.25, liquidTopY - 0.18),
      dir.z * radius,
    );
    group.add(mesh);
    waterParticles.push({
      mesh,
      dir,
      radius,
      baseRadius: radius,
      speed: lerp(0.55, 1.05, rand()),
      phase: rand() * Math.PI * 2,
    });
  }

  // Iones de soluto ambar (permanecen en el medio externo sin cruzar la membrana)
  const soluteCount = clamp(Math.round(6 + params.extConcentrationM * 30), 6, 24);
  const soluteGeo = new THREE.SphereGeometry(0.095, 12, 12);
  const soluteMat = makeGlossMat('#f59e0b', {
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    roughness: 0.24,
  });
  const soluteParticles = [];
  const soluteMinR = membraneCueR + 0.16;
  const soluteMaxR = beakerR - 0.24;

  for (let i = 0; i < soluteCount; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = lerp(soluteMinR, Math.max(soluteMinR + 0.12, soluteMaxR), rand());
    const y = lerp(beakerBaseY + 0.3, liquidTopY - 0.25, rand());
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
 * Anima por frame las 28 moleculas de agua cian (entrando, saliendo o en equilibrio),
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

  // Actualizar las 28 esferas de agua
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
      sim.beakerBaseY + 0.22,
      sim.liquidTopY - 0.16,
    );
    p.mesh.position.set(rx * p.radius, yPos, rz * p.radius);
  }

  // Actualizar iones de soluto ambar (flujo browniano en la solucion externa)
  for (const s of sim.soluteParticles) {
    s.angle += s.angularSpeed * safeDt;
    const yOff = Math.sin(sim.elapsed * 1.4 + s.bobPhase) * 0.12;
    s.mesh.position.set(
      Math.cos(s.angle) * s.rad,
      clamp(s.baseY + yOff, sim.beakerBaseY + 0.24, sim.liquidTopY - 0.2),
      Math.sin(s.angle) * s.rad,
    );
  }

  // Particulas de ruptura en hemolisis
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

  // Limitar geometria visual en moleculas grandes (como C6H12O6) manteniendo silueta rica
  const maxVisualAtoms = Math.min(atomEntries.length, 10);
  const primaryMat = makeGlossMat(species.colorHex, {
    emissive: species.colorHex,
    emissiveIntensity: 0.24,
    roughness: 0.22,
  });

  if (maxVisualAtoms <= 2) {
    const elA = atomEntries[0] ?? 'H';
    const elB = atomEntries[1] ?? elA;
    const specA = ATOM_PALETTE[elA] ?? { hex: species.colorHex, r: 0.11 };
    const specB = ATOM_PALETTE[elB] ?? { hex: species.colorHex, r: 0.11 };
    const mA = new THREE.Mesh(
      new THREE.SphereGeometry(specA.r, 12, 12),
      makeGlossMat(specA.hex, { emissiveIntensity: 0.18 }),
    );
    mA.position.x = -0.09;
    const mB = new THREE.Mesh(
      new THREE.SphereGeometry(specB.r, 12, 12),
      makeGlossMat(specB.hex, { emissiveIntensity: 0.18 }),
    );
    mB.position.x = 0.09;
    molGroup.add(mA, mB);
    return molGroup;
  }

  // Nucleo central + satelites en anillo 3D
  const centerEl = atomEntries[0];
  const centerSpec = ATOM_PALETTE[centerEl] ?? { hex: species.colorHex, r: 0.13 };
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(centerSpec.r * 1.05, 12, 12),
    atomEntries.length > 6 ? primaryMat : makeGlossMat(centerSpec.hex, { emissiveIntensity: 0.2 }),
  );
  molGroup.add(core);

  const satCount = maxVisualAtoms - 1;
  for (let i = 0; i < satCount; i++) {
    const el = atomEntries[i + 1];
    const spec = ATOM_PALETTE[el] ?? { hex: species.colorHex, r: 0.09 };
    const a = (i / satCount) * Math.PI * 2;
    const elev = (i % 2 === 0 ? 1 : -1) * 0.055;
    const sat = new THREE.Mesh(
      new THREE.SphereGeometry(spec.r * 0.86, 10, 10),
      makeGlossMat(spec.hex, { emissiveIntensity: 0.16 }),
    );
    sat.position.set(Math.cos(a) * 0.15, elev, Math.sin(a) * 0.15);
    molGroup.add(sat);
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
    const ringR = visualCount === 1 ? 0 : layer === 0 ? 0.34 : 0.24;
    const angle = (idxInLayer / 4) * Math.PI * 2 + layer * 0.65;
    mol.position.set(
      centerX + Math.cos(angle) * ringR,
      baseY + 0.28 + layer * 0.36,
      centerZ + Math.sin(angle) * ringR,
    );
    mol.rotation.set(rand() * 0.8, rand() * Math.PI, rand() * 0.5);
    mol.scale.setScalar(scaleFactor);
    parent.add(mol);
  }
}

/**
 * Renderiza el banco de reaccion de Lavoisier (2E): zona izquierda de reactivos
 * con halo esmeralda/cian sobre el reactivo limitante, flecha central iluminada,
 * y zona derecha con productos formados + pedestal ambar para el reactivo en exceso.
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

  const benchY = -1.55;

  // Banco principal de Lavoisier
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.24, 3.6),
    makeMetalMat('#1e293b', 0.36, 0.68),
  );
  bench.position.set(0, benchY, 0);
  group.add(bench);

  // Barra inferior de conservacion de masa (Lavoisier)
  const lavBar = new THREE.Mesh(
    new THREE.BoxGeometry(7.1, 0.06, 0.08),
    makeGlossMat(result.massConserved ? '#10b981' : '#f59e0b', {
      emissive: result.massConserved ? '#10b981' : '#f59e0b',
      emissiveIntensity: 0.72,
    }),
  );
  lavBar.position.set(0, benchY + 0.02, 1.82);
  group.add(lavBar);

  // Plataforma izquierda (Reactivos) y plataforma derecha (Despues de la reaccion)
  const leftZone = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.14, 3.05),
    makeMetalMat('#0f172a', 0.32, 0.6),
  );
  leftZone.position.set(-2.15, benchY + 0.19, 0);
  group.add(leftZone);

  const rightZone = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.14, 3.05),
    makeMetalMat('#0f172a', 0.32, 0.6),
  );
  rightZone.position.set(2.15, benchY + 0.19, 0);
  group.add(rightZone);

  // Flecha central luminosa de reaccion
  const arrowGroup = new THREE.Group();
  arrowGroup.position.set(0, benchY + 0.85, 0);
  const arrowMat = makeGlossMat('#38bdf8', {
    emissive: '#06b6d4',
    emissiveIntensity: 0.75,
    roughness: 0.18,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.05, 16), arrowMat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = -0.15;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 16), arrowMat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = 0.56;
  arrowGroup.add(shaft, head);

  for (const rx of [-0.35, 0.05]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.022, 8, 24),
      makeGlossMat('#22d3ee', { emissive: '#06b6d4', emissiveIntensity: 0.85 }),
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.x = rx;
    arrowGroup.add(ring);
  }
  group.add(arrowGroup);

  const pedTopY = benchY + 0.32;

  // Pedestales de reactivos (plataforma izquierda)
  reaction.reactants.forEach((sp, idx) => {
    const zPos = reaction.reactants.length === 1 ? 0 : idx === 0 ? -0.78 : 0.78;
    const isLimiting = result.limitingFormulas.includes(sp.formula);
    const moles = params.reactantMoles[idx];

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.72, 0.14, 28),
      makeMetalMat(isLimiting ? '#064e3b' : '#334155', 0.3, 0.72),
    );
    ped.position.set(-2.15, pedTopY, zPos);
    group.add(ped);

    if (isLimiting) {
      // Halo esmeralda/cian destacando al reactivo limitante
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.048, 10, 36),
        makeGlossMat('#10b981', { emissive: '#06b6d4', emissiveIntensity: 0.92 }),
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(-2.15, pedTopY + 0.06, zPos);
      group.add(halo);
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
      lbl.position.set(-2.15, pedTopY + 1.48, zPos);
      group.add(lbl);
    }
  });

  // Pedestales de productos formados (plataforma derecha, mitad trasera/central)
  const hasExcess = result.excessReactants.length > 0;
  reaction.products.forEach((sp, idx) => {
    const prodInfo = result.productsFormed[idx];
    const xPos = reaction.products.length > 1 ? (idx === 0 ? 1.55 : 2.75) : 2.15;
    const zPos = hasExcess ? -0.68 : 0;

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.64, 0.14, 28),
      makeMetalMat('#0f3d4c', 0.28, 0.72),
    );
    ped.position.set(xPos, pedTopY, zPos);
    group.add(ped);

    const prodRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.032, 8, 32),
      makeGlossMat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.65 }),
    );
    prodRing.rotation.x = Math.PI / 2;
    prodRing.position.set(xPos, pedTopY + 0.07, zPos);
    group.add(prodRing);

    populatePedestalMolecules(
      group,
      sp,
      prodInfo.molesFormed,
      xPos,
      pedTopY + 0.08,
      zPos,
      20 + idx,
    );

    const lbl = makeLabelSprite(`${sp.formula}: ${prodInfo.molesFormed.toFixed(2)} mol`, {
      bg: 'rgba(15, 23, 42, 0.84)',
      color: '#7dd3fc',
      heightWorld: 0.27,
    });
    if (lbl) {
      lbl.position.set(xPos, pedTopY + 1.48, zPos);
      group.add(lbl);
    }
  });

  // Pedestal ambar para el reactivo en exceso sobrante (plataforma derecha, frente)
  if (hasExcess) {
    const excess = result.excessReactants[0];
    const excessSpecies = reaction.reactants.find((r) => r.formula === excess.formula) ?? reaction.reactants[0];
    const exX = 2.15;
    const exZ = 0.84;

    const exPed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.7, 0.14, 28),
      makeMetalMat('#78350f', 0.3, 0.74),
    );
    exPed.position.set(exX, pedTopY, exZ);
    group.add(exPed);

    const amberHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.73, 0.048, 10, 36),
      makeGlossMat('#f59e0b', { emissive: '#d97706', emissiveIntensity: 0.9 }),
    );
    amberHalo.rotation.x = Math.PI / 2;
    amberHalo.position.set(exX, pedTopY + 0.07, exZ);
    group.add(amberHalo);

    populatePedestalMolecules(
      group,
      excessSpecies,
      excess.leftoverMoles,
      exX,
      pedTopY + 0.08,
      exZ,
      50,
    );

    const exLbl = makeLabelSprite(`Exceso ${excess.formula}: ${excess.leftoverMoles.toFixed(2)} mol`, {
      bg: 'rgba(120, 53, 15, 0.88)',
      color: '#fde68a',
      heightWorld: 0.27,
    });
    if (exLbl) {
      exLbl.position.set(exX, pedTopY + 1.42, exZ);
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
    eqLbl.position.set(0, 1.65, 0);
    group.add(eqLbl);
  }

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

function buildLightBulb3D(element, x, y, z) {
  const bulbGroup = new THREE.Group();
  bulbGroup.position.set(x, y, z);

  const br = clamp(element.brightnessRatio, 0, 1);
  const glowColor = new THREE.Color('#f59e0b').lerp(new THREE.Color('#fef08a'), br);

  // Base ceramica y casquillo de laton
  const ceramic = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.16, 20),
    makeMetalMat('#334155', 0.45, 0.45),
  );
  ceramic.position.y = 0.08;
  bulbGroup.add(ceramic);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.22, 20),
    makeMetalMat('#d97706', 0.28, 0.85),
  );
  socket.position.y = 0.27;
  bulbGroup.add(socket);

  // Filamento interior brillante escalado con brightnessRatio
  const filamentMat = makeGlossMat(glowColor, {
    emissive: glowColor,
    emissiveIntensity: br > 0.005 ? 0.35 + br * 2.4 : 0.04,
    roughness: 0.2,
  });
  const filament = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.024, 8, 20),
    filamentMat,
  );
  filament.position.y = 0.66;
  bulbGroup.add(filament);

  // Postes conductores internos
  const postMat = makeMetalMat('#94a3b8', 0.25, 0.85);
  for (const sx of [-0.07, 0.07]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), postMat);
    post.position.set(sx, 0.5, 0);
    bulbGroup.add(post);
  }

  // Bulbo de vidrio
  const glassBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 24, 20),
    makeGlassMat('#e2e8f0', 0.26, {
      emissive: glowColor,
      emissiveIntensity: br * 0.65,
    }),
  );
  glassBulb.position.y = 0.72;
  bulbGroup.add(glassBulb);

  // Halo exterior de brillo proporcional a brightnessRatio
  const haloMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: br * 0.36,
    depthWrite: false,
  });
  const outerGlow = new THREE.Mesh(new THREE.SphereGeometry(0.46 + br * 0.24, 18, 16), haloMat);
  outerGlow.position.y = 0.72;
  bulbGroup.add(outerGlow);

  // Etiqueta R1 / R2 / R3
  const lbl = makeLabelSprite(`${element.label} (${element.resistanceOhm} ohm)`, {
    bg: 'rgba(15, 23, 42, 0.84)',
    color: br > 0.2 ? '#fde047' : '#cbd5e1',
    heightWorld: 0.25,
  });
  if (lbl) {
    lbl.position.set(0, 1.38, 0);
    bulbGroup.add(lbl);
  }

  return bulbGroup;
}

function buildWirePolyline(group, points, copperMat) {
  const jointGeo = new THREE.SphereGeometry(0.052, 8, 8);
  for (let i = 0; i < points.length - 1; i++) {
    const seg = makeCylinderBetween(points[i], points[i + 1], 0.044, 0.044, copperMat, 10);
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
 * Renderiza el laboratorio de circuitos DC 3D (3E): protoboard con bateria DC,
 * interruptor movil, fusible de vidrio (intacto vs quemado), cableado dinamico de cobre
 * (serie, paralelo o mixto), 3 bombillos con brillo proporcional a brightnessRatio
 * y 24 electrones cian en group.userData.electrons.
 */
export function renderCircuitsScene(group, state = {}) {
  clearGroup(group);
  const params = resolveCircuitInput(state);
  const circuit = computeCircuitState(params);

  const boardY = -1.25;
  const wireY = boardY + 0.22;

  // Protoboard 3D
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.26, 4.8),
    makeMetalMat('#0f172a', 0.44, 0.42),
  );
  board.position.set(0, boardY, 0);
  group.add(board);

  // Rieles visuales + (rojo) y - (azul)
  const posRail = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.02, 0.07),
    new THREE.MeshBasicMaterial({ color: '#ef4444' }),
  );
  posRail.position.set(0, boardY + 0.14, 2.15);
  const negRail = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.02, 0.07),
    new THREE.MeshBasicMaterial({ color: '#3b82f6' }),
  );
  negRail.position.set(0, boardY + 0.14, -2.15);
  group.add(posRail, negRail);

  // Bateria DC 3D (lado izquierdo)
  const batX = -3.05;
  const batGroup = new THREE.Group();
  batGroup.position.set(batX, boardY + 0.13, 0);
  const batBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.25, 1.55),
    makeMetalMat('#1e293b', 0.34, 0.65),
  );
  batBody.position.y = 0.62;
  batGroup.add(batBody);

  const voltFrac = clamp(params.voltageV / 24, 0.08, 1);
  const batAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.18 + voltFrac * 0.55, 0.45),
    makeGlossMat('#f59e0b', { emissive: '#d97706', emissiveIntensity: 0.45 }),
  );
  batAccent.position.set(0, 0.35 + voltFrac * 0.28, 0);
  batGroup.add(batAccent);

  const posTerm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14),
    makeMetalMat('#ef4444', 0.25, 0.78),
  );
  posTerm.position.set(0, 1.35, 0.48);
  const negTerm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14),
    makeMetalMat('#3b82f6', 0.25, 0.78),
  );
  negTerm.position.set(0, 1.35, -0.48);
  batGroup.add(posTerm, negTerm);

  const batLbl = makeLabelSprite(`${params.voltageV.toFixed(0)} V DC`, {
    bg: 'rgba(15, 23, 42, 0.86)',
    color: '#fbbf24',
    heightWorld: 0.27,
  });
  if (batLbl) {
    batLbl.position.set(0, 1.85, 0);
    batGroup.add(batLbl);
  }
  group.add(batGroup);

  // Interruptor de cuchilla 3D (frente izquierda)
  const swX = -1.75;
  const swZ = 1.65;
  const swBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.14, 0.46),
    makeMetalMat('#334155', 0.4, 0.5),
  );
  swBase.position.set(swX, boardY + 0.18, swZ);
  group.add(swBase);

  const brassMat = makeMetalMat('#eab308', 0.22, 0.88);
  for (const dx of [-0.34, 0.34]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), brassMat);
    post.position.set(swX + dx, boardY + 0.32, swZ);
    group.add(post);
  }
  const leverPivot = new THREE.Group();
  leverPivot.position.set(swX - 0.34, boardY + 0.38, swZ);
  leverPivot.rotation.z = params.switchClosed ? 0 : 0.72;
  const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.07), brassMat);
  leverArm.position.x = 0.36;
  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 12),
    makeGlossMat(params.switchClosed ? '#22c55e' : '#ef4444', { emissiveIntensity: 0.55 }),
  );
  leverKnob.position.x = 0.76;
  leverPivot.add(leverArm, leverKnob);
  group.add(leverPivot);

  // Fusible de tubo de vidrio 3D (frente centro-izquierda)
  const fuseX = -0.35;
  const fuseZ = 1.65;
  const fuseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.78, 18),
    makeGlassMat('#cbd5e1', 0.3),
  );
  fuseGlass.rotation.z = Math.PI / 2;
  fuseGlass.position.set(fuseX, wireY + 0.08, fuseZ);
  group.add(fuseGlass);

  for (const dx of [-0.42, 0.42]) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.14, 18),
      makeMetalMat('#94a3b8', 0.22, 0.88),
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(fuseX + dx, wireY + 0.08, fuseZ);
    group.add(cap);
  }

  if (!circuit.fuseBlown) {
    const intactWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.74, 10),
      makeGlossMat('#10b981', { emissive: '#10b981', emissiveIntensity: 0.85 }),
    );
    intactWire.rotation.z = Math.PI / 2;
    intactWire.position.set(fuseX, wireY + 0.08, fuseZ);
    group.add(intactWire);
  } else {
    // Fusible quemado: dos cabos rojos separados con brecha central brillante
    const blownMat = makeGlossMat('#ef4444', { emissive: '#dc2626', emissiveIntensity: 0.95 });
    for (const side of [-1, 1]) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.24, 8), blownMat);
      stub.rotation.z = Math.PI / 2;
      stub.position.set(fuseX + side * 0.24, wireY + 0.08, fuseZ);
      group.add(stub);
    }
    const spark = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.024, 8, 20),
      blownMat,
    );
    spark.position.set(fuseX, wireY + 0.08, fuseZ);
    group.add(spark);
  }

  // Cableado de cobre y posicion de bombillos segun topologia
  const copperMat = makeMetalMat('#d97706', 0.24, 0.86);
  const v = (x, z) => new THREE.Vector3(x, wireY, z);
  const electronTracks = [];

  if (params.topology === 'serie') {
    const bulbPositions = [
      [1.05, 1.65],
      [2.85, 0.0],
      [1.05, -1.65],
    ];
    circuit.elements.forEach((el, i) => {
      const [bx, bz] = bulbPositions[i] ?? [1.05, 0];
      group.add(buildLightBulb3D(el, bx, boardY + 0.13, bz));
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
      branchIndex: -1, // corriente total
      weight: 1,
    });
  } else if (params.topology === 'paralelo') {
    const branchXs = [0.75, 1.95, 3.15];
    circuit.elements.forEach((el, i) => {
      const bx = branchXs[i] ?? 1.95;
      group.add(buildLightBulb3D(el, bx, boardY + 0.13, 0));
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
    const r1Pos = [0.75, 1.65];
    const r2Pos = [1.85, 0.0];
    const r3Pos = [3.15, 0.0];
    const positions = [r1Pos, r2Pos, r3Pos];
    circuit.elements.forEach((el, i) => {
      const [bx, bz] = positions[i] ?? r2Pos;
      group.add(buildLightBulb3D(el, bx, boardY + 0.13, bz));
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
  const isActive = circuit.switchClosed && !circuit.fuseBlown && circuit.totalCurrentA > 1e-6;
  const electronGeo = new THREE.SphereGeometry(0.082, 10, 10);
  const electronMat = makeGlossMat('#22d3ee', {
    emissive: '#06b6d4',
    emissiveIntensity: isActive ? 0.92 : 0.15,
    roughness: 0.12,
  });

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
    statusLbl.position.set(0, 1.35, -1.9);
    group.add(statusLbl);
  }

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
