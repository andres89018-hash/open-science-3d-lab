import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ELEMENT_SPECS,
  activationBarrierKj,
  getMolecule,
  molarMass,
  reactionEnergyProfile,
  relativeReactionRate,
} from './science/chemistry.mjs';
import {
  BASE_COLORS,
  applyPointMutation,
  buildDnaModel,
  formatAminoAcidChain,
  getGenePreset,
} from './science/genetics.mjs';
import { classifyPhase, conductionMetrics, membranePotentialMv } from './science/neuron.mjs';
import {
  FLUOROPHORE_PRESETS,
  OBJECTIVE_PRESETS,
  computeOptics,
  generateSyntheticSlide,
  segmentBioImage,
} from './science/microscopy.mjs';
import { parseGrayscaleMatrix } from './science/assays.mjs';
import {
  DEFAULT_WAVE_PARAMS,
  interferenceType,
  orbitalMetrics,
  specificMechanicalEnergy,
  stepKeplerOrbit,
  waveHeightAt,
  wavelengthMeters,
} from './science/physics.mjs';
import {
  buildTelemetryFilename,
  downloadTextFile,
  formatExperimentQuery,
  resolveShareableState,
  serializeTelemetryCsv,
  serializeTelemetryJson,
} from './export/telemetry.mjs';

const EXPERIMENTS = {
  bio: [
    { id: 'bio-dna', label: '1A · ADN y ARNm' },
    { id: 'bio-neuron', label: '1B · Neurona y Sinapsis' },
    { id: 'bio-microscopy', label: '1C · Microscopía y Bioimagen' },
  ],
  chem: [
    { id: 'chem-vsepr', label: '2A · VSEPR y Polaridad' },
    { id: 'chem-kinetics', label: '2B · Cinética y Catálisis' },
  ],
  phys: [
    { id: 'phys-waves', label: '3A · Ondas 3D' },
    { id: 'phys-kepler', label: '3B · Órbitas de Kepler' },
  ],
};

const QUIZZES = {
  'bio-dna': {
    q: '¿Qué base reemplaza a la Timina (T) durante la transcripción a ARNm?',
    options: ['Uracilo (U)', 'Citosina (C)', 'Guanina (G)'],
    correct: 0,
    explain: 'Correcto: en el ARNm, la Timina se sustituye por Uracilo (U).',
  },
  'bio-neuron': {
    q: '¿Qué ocurre con la velocidad de conducción al desmielinizar el axón?',
    options: ['Aumenta al doble', 'Cae drásticamente (~95 a ~12 m/s)', 'Se mantiene igual'],
    correct: 1,
    explain: 'Correcto: sin mielina se pierde la conducción saltatoria y cae la velocidad.',
  },
  'bio-microscopy': {
    q: 'Según el límite de difracción de Abbe (d = 0.61·λ / NA), ¿por qué un objetivo 100x de inmersión en aceite (NA = 1.40) resuelve detalles más finos?',
    options: [
      'Porque el aceite reduce la longitud de onda λ a cero',
      'Porque aumenta la apertura numérica NA y disminuye la distancia mínima resoluble d',
      'Porque elimina por completo la difracción de la luz',
    ],
    correct: 1,
    explain: 'Correcto: al aumentar NA hasta 1.40 con aceite (n = 1.515), d = 0.61·λ / NA disminuye a ~0.22 µm.',
  },
  'chem-vsepr': {
    q: '¿Por qué el H₂O tiene un ángulo de 104.5° y no 180° como el CO₂?',
    options: ['Por dos pares solitarios en el oxígeno', 'Porque el hidrógeno es metálico', 'Por tener enlace triple'],
    correct: 0,
    explain: 'Correcto: los 2 pares solitarios en el O repelen los enlaces O-H.',
  },
  'chem-kinetics': {
    q: '¿Cómo acelera una reacción química un catalizador o enzima?',
    options: ['Cambia ΔH final', 'Reduce la energía de activación Ea', 'Aumenta la masa molar'],
    correct: 1,
    explain: 'Correcto: ofrece una ruta alternativa con menor barrera Ea.',
  },
  'phys-waves': {
    q: 'Con dos fuentes coherentes en contrafase (φ = 180°), ¿qué ocurre en el punto medio?',
    options: ['Interferencia constructiva máxima', 'Interferencia destructiva (cancelación)', 'Se duplica la frecuencia'],
    correct: 1,
    explain: 'Correcto: a 180° (π rad) las ondas se cancelan en el eje central.',
  },
  'phys-kepler': {
    q: '¿Qué pasa si la velocidad inicial v₀ supera la velocidad de escape √(2GM/r)?',
    options: ['Órbita circular perfecta', 'El satélite escapa (trayectoria abierta)', 'Cae al cuerpo central'],
    correct: 1,
    explain: 'Correcto: con energía específica ε > 0 la órbita deja de estar ligada.',
  },
};

const canvas = document.getElementById('scene');
const stageWrap = document.getElementById('stage-wrap');
const subTabsEl = document.getElementById('sub-tabs');
const statusLine = document.getElementById('status-line');
const hudTelemetry = document.getElementById('hud-telemetry');
const infoPanel = document.getElementById('info-panel');
const panelTitle = document.getElementById('panel-title');
const panelFormula = document.getElementById('panel-formula');
const m1Label = document.getElementById('m1-label');
const m1Val = document.getElementById('m1-val');
const m2Label = document.getElementById('m2-label');
const m2Val = document.getElementById('m2-val');
const m3Label = document.getElementById('m3-label');
const m3Val = document.getElementById('m3-val');
const panelReadout = document.getElementById('panel-readout');
const panelGuide = document.getElementById('panel-guide');
const quizQ = document.getElementById('quiz-question');
const quizOpts = document.getElementById('quiz-options');
const quizFeedback = document.getElementById('quiz-feedback');
const plotWrap = document.getElementById('plot-wrap');
const plotTitle = document.getElementById('plot-title');
const plotValue = document.getElementById('plot-value');
const plotCanvas = document.getElementById('live-plot');
const plotCtx = plotCanvas.getContext('2d');

const state = {
  disc: 'bio',
  exp: 'bio-dna',
  camTarget: new THREE.Vector3(0, 0.8, 19),
  camLook: new THREE.Vector3(0, 0, 0),
  movingCam: false,
  // 1A DNA
  geneId: 'GFP',
  dnaSeq: getGenePreset('GFP').sequence,
  dnaTranscribing: false,
  dnaProg: 0,
  dnaMutIdx: -1,
  dnaMutCursor: 4,
  // 1B Neuron
  demyelinated: false,
  myelinFactor: 1.0,
  impulseActive: false,
  impulseT: 0,
  synapseProg: 0,
  oscHistory: new Array(110).fill(-70),
  // 1C Microscopy
  microObj: '40x',
  microFluor: 'GFP',
  microFocusUm: 0,
  microSeed: 42,
  microSourceLabel: 'Muestra sintética (#42)',
  microSource: null,
  microOptics: null,
  microSeg: null,
  // 2A VSEPR
  molId: 'H2O',
  chemTempK: 300,
  // 2B Kinetics
  catalyzed: false,
  kinTempK: 320,
  reactedCount: 0,
  // 3A Waves
  waveParams: { ...DEFAULT_WAVE_PARAMS },
  // 3B Kepler
  keplerGm: 36,
  keplerV0: 2.45,
  satPos: { x: 6, y: 0, z: 0 },
  satVel: { x: 0, y: 0, z: 2.45 },
  trailPts: [],
};

// Scene & Renderer
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070a0f, 0.018);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 140);
camera.position.copy(state.camTarget);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 5;
controls.maxDistance = 42;
controls.addEventListener('start', () => { state.movingCam = false; });

// 3-Point Studio Lighting
scene.add(new THREE.HemisphereLight(0xcbe5ff, 0x0b1220, 0.55));
const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
keyLight.position.set(12, 16, 14);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.72);
fillLight.position.set(-14, 4, 8);
scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.95);
rimLight.position.set(-8, -10, -14);
scene.add(rimLight);

function makePhysMat(hex, emissiveIntensity = 0.14) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.25,
    metalness: 0.12,
    clearcoat: 0.78,
    emissive: hex,
    emissiveIntensity,
  });
}

const groups = {
  'bio-dna': new THREE.Group(),
  'bio-neuron': new THREE.Group(),
  'bio-microscopy': new THREE.Group(),
  'chem-vsepr': new THREE.Group(),
  'chem-kinetics': new THREE.Group(),
  'phys-waves': new THREE.Group(),
  'phys-kepler': new THREE.Group(),
};
for (const [k, g] of Object.entries(groups)) {
  g.visible = k === 'bio-dna';
  scene.add(g);
}

// ─── 1A: DNA ──────────────────────────────────────────────────────────────────
const DNA_R = 2.25;
const DNA_STEP = 0.68;
const dnaCapGeo = new THREE.CapsuleGeometry(0.11, DNA_R * 0.7, 8, 12);
dnaCapGeo.rotateZ(Math.PI / 2);
const dnaPhosGeo = new THREE.SphereGeometry(0.19, 14, 14);
const dnaMrnaGeo = new THREE.CapsuleGeometry(0.11, 0.48, 8, 10);
dnaMrnaGeo.rotateZ(Math.PI / 2);
const bbA = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.24, clearcoat: 0.9 });
const bbB = new THREE.MeshPhysicalMaterial({ color: 0x64748b, roughness: 0.24, clearcoat: 0.9 });
let dnaPairs = [];
let dnaTubeL = null;
let dnaTubeR = null;

function updateDnaTubes() {
  if (dnaPairs.length < 2) return;
  if (dnaTubeL) { groups['bio-dna'].remove(dnaTubeL); dnaTubeL.geometry.dispose(); }
  if (dnaTubeR) { groups['bio-dna'].remove(dnaTubeR); dnaTubeR.geometry.dispose(); }
  const pL = dnaPairs.map((n) => new THREE.Vector3(-Math.cos(n.angle) * (DNA_R + n.sep), n.y, Math.sin(n.angle) * (DNA_R + n.sep)));
  const pR = dnaPairs.map((n) => new THREE.Vector3(Math.cos(n.angle) * (DNA_R + n.sep), n.y, -Math.sin(n.angle) * (DNA_R + n.sep)));
  dnaTubeL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pL), dnaPairs.length * 4, 0.1, 10, false), bbA);
  dnaTubeR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pR), dnaPairs.length * 4, 0.1, 10, false), bbB);
  groups['bio-dna'].add(dnaTubeL, dnaTubeR);
}

function rebuildDna() {
  for (const n of dnaPairs) groups['bio-dna'].remove(n.row);
  dnaPairs = [];
  const model = buildDnaModel(state.dnaSeq);
  const halfH = ((model.pairs.length - 1) * DNA_STEP) / 2;
  for (const p of model.pairs) {
    const y = halfH - p.index * DNA_STEP;
    const angle = p.index * 0.54;
    const isMut = p.index === state.dnaMutIdx;
    const row = new THREE.Group();
    row.position.y = y;
    row.rotation.y = angle;
    const left = new THREE.Group();
    const right = new THREE.Group();
    const mrna = new THREE.Group();
    const phL = new THREE.Mesh(dnaPhosGeo, bbA); phL.position.x = -DNA_R; left.add(phL);
    const phR = new THREE.Mesh(dnaPhosGeo, bbB); phR.position.x = DNA_R; right.add(phR);
    const cL = new THREE.Mesh(dnaCapGeo, makePhysMat(isMut ? BASE_COLORS.MUTATION : BASE_COLORS[p.coding], isMut ? 0.85 : 0.15));
    cL.position.x = -DNA_R * 0.54; left.add(cL);
    const cR = new THREE.Mesh(dnaCapGeo, makePhysMat(isMut ? BASE_COLORS.MUTATION : BASE_COLORS[p.template], isMut ? 0.85 : 0.15));
    cR.position.x = DNA_R * 0.54; right.add(cR);
    mrna.add(new THREE.Mesh(dnaMrnaGeo, makePhysMat(p.mrna === 'U' ? BASE_COLORS.U : BASE_COLORS[p.mrna], 0.55)));
    mrna.visible = false;
    row.add(left, right, mrna);
    groups['bio-dna'].add(row);
    dnaPairs.push({ index: p.index, y, angle, row, left, right, mrna, sep: 0 });
  }
  updateDnaTubes();
}

// ─── 1B: NEURON ───────────────────────────────────────────────────────────────
const nGroup = groups['bio-neuron'];
const somaPos = new THREE.Vector3(-7.0, 0, 0);
const somaMesh = new THREE.Mesh(new THREE.SphereGeometry(1.45, 28, 28), makePhysMat(0x38bdf8, 0.2));
somaMesh.position.copy(somaPos);
nGroup.add(somaMesh);
for (const pts of [
  [[-8.1, 0.5, 0.2], [-10.5, 2.3, 1.0]],
  [[-8.0, -0.6, 0.2], [-10.6, -2.2, 0.9]],
  [[-7.9, 0.4, -0.6], [-10.4, 1.9, -2.0]],
  [[-7.9, -0.5, -0.5], [-10.5, -1.9, -1.9]],
]) {
  const c = new THREE.CatmullRomCurve3([somaPos.clone(), ...pts.map((p) => new THREE.Vector3(...p))]);
  nGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 18, 0.13, 10, false), makePhysMat(0x38bdf8, 0.12)));
}
const axonCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-5.6, 0, 0),
  new THREE.Vector3(-2.4, 0.35, 0.2),
  new THREE.Vector3(1.0, -0.3, -0.2),
  new THREE.Vector3(4.2, 0.25, 0.15),
  new THREE.Vector3(6.4, 0, 0),
]);
nGroup.add(new THREE.Mesh(new THREE.TubeGeometry(axonCurve, 64, 0.2, 14, false), makePhysMat(0x0ea5e9, 0.18)));
const myelinMat = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.22, clearcoat: 0.9, transparent: true, opacity: 0.9 });
const myelinSegs = [];
for (const [t0, t1] of [[0.04, 0.16], [0.22, 0.36], [0.42, 0.56], [0.62, 0.76], [0.82, 0.94]]) {
  const pts = Array.from({ length: 9 }, (_, i) => axonCurve.getPoint(t0 + ((t1 - t0) * i) / 8));
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.45, 14, false), myelinMat);
  nGroup.add(m);
  myelinSegs.push(m);
}
const postSpine = new THREE.Mesh(new THREE.SphereGeometry(0.85, 22, 22), makePhysMat(0x34d399, 0.22));
postSpine.position.set(8.3, 0, 0);
nGroup.add(postSpine);
const impulseBall = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 18), makePhysMat(0x38bdf8, 2.0));
impulseBall.visible = false;
nGroup.add(impulseBall);
const vesicles = Array.from({ length: 20 }, () => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), makePhysMat(0x34d399, 0.9));
  m.visible = false;
  nGroup.add(m);
  return { mesh: m, sy: (Math.random() - 0.5) * 1.0, sz: (Math.random() - 0.5) * 1.0, delay: Math.random() * 0.3 };
});

// ─── 1C: OPTICAL MICROSCOPY & BIOIMAGE SEGMENTATION ───────────────────────────
const mGroup = groups['bio-microscopy'];
const microStageGroup = new THREE.Group();
mGroup.add(microStageGroup);

// Mechanical stage base & aperture ring
const stagePlate = new THREE.Mesh(
  new THREE.BoxGeometry(8.2, 0.32, 6.2),
  new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.55 }),
);
stagePlate.position.set(0, -0.35, 0);
microStageGroup.add(stagePlate);

// Glass specimen slide & coverslip
const glassSlideMat = new THREE.MeshPhysicalMaterial({
  color: 0xe2e8f0,
  roughness: 0.08,
  metalness: 0.05,
  transmission: 0.45,
  transparent: true,
  opacity: 0.38,
  clearcoat: 1.0,
});
const glassSlide = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 4.4), glassSlideMat);
glassSlide.position.set(0, -0.08, 0);
microStageGroup.add(glassSlide);

const coverSlip = new THREE.Mesh(
  new THREE.BoxGeometry(3.8, 0.04, 3.8),
  new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.05, transparent: true, opacity: 0.24 }),
);
coverSlip.position.set(0, 0.12, 0);
microStageGroup.add(coverSlip);

// Stage clips
const clipMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 });
for (const side of [-1, 1]) {
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 2.2), clipMat);
  clip.position.set(side * 2.75, 0.03, 0);
  microStageGroup.add(clip);
}

// Segmented 3D cells container on the specimen slide
const microCellsGroup = new THREE.Group();
microStageGroup.add(microCellsGroup);
const microCellGeo = new THREE.SphereGeometry(0.14, 16, 14);
let microCellMeshes = [];

// Objective turret & active barrel above the slide
const microTurretGroup = new THREE.Group();
microTurretGroup.position.set(0, 3.5, 0);
mGroup.add(microTurretGroup);
const turretDisk = new THREE.Mesh(
  new THREE.CylinderGeometry(1.7, 1.55, 0.42, 32),
  new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.72 }),
);
turretDisk.position.y = 0.85;
microTurretGroup.add(turretDisk);

const objBarrelMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.82 });
const objBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.42, 1.65, 28), objBarrelMat);
objBarrel.position.y = -0.1;
microTurretGroup.add(objBarrel);

const objRingMat = makePhysMat(0x22c55e, 0.45);
const objColorRing = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.055, 12, 32), objRingMat);
objColorRing.rotation.x = Math.PI / 2;
objColorRing.position.y = 0.15;
microTurretGroup.add(objColorRing);

const objTip = new THREE.Mesh(
  new THREE.CylinderGeometry(0.38, 0.24, 0.55, 24),
  new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.88 }),
);
objTip.position.y = -1.18;
microTurretGroup.add(objTip);

// Condenser lens & illumination cone below slide
const condenserLens = new THREE.Mesh(
  new THREE.CylinderGeometry(0.75, 0.95, 0.65, 24),
  new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.75 }),
);
condenserLens.position.set(0, -1.75, 0);
mGroup.add(condenserLens);

const microBeamMat = new THREE.MeshBasicMaterial({
  color: 0x22c55e,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const microBeamCone = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.2, 32, 1, true), microBeamMat);
microBeamCone.position.set(0, -0.75, 0);
microBeamCone.rotation.x = Math.PI;
mGroup.add(microBeamCone);

const microUpperBeam = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.0, 32, 1, true), microBeamMat);
microUpperBeam.position.set(0, 1.15, 0);
mGroup.add(microUpperBeam);

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rebuildMicroCells3D() {
  while (microCellsGroup.children.length > 0) {
    const child = microCellsGroup.children[0];
    microCellsGroup.remove(child);
    if (child.material?.dispose) child.material.dispose();
  }
  microCellMeshes = [];
  const seg = state.microSeg;
  if (!seg) return;

  const fluor = FLUOROPHORE_PRESETS[state.microFluor] || FLUOROPHORE_PRESETS.GFP;
  const colorHex = state.microFluor === 'BRIGHTFIELD' ? '#6366f1' : fluor.colorHex;
  const colorInt = parseInt(colorHex.replace('#', ''), 16);
  const beamInt = parseInt(fluor.colorHex.replace('#', ''), 16);
  microBeamMat.color.setHex(beamInt);
  objRingMat.color.setHex(beamInt);
  objRingMat.emissive.setHex(beamInt);

  const slideSpan = 3.35;
  const maxCellsToRender = Math.min(seg.cells.length, 180);
  for (let i = 0; i < maxCellsToRender; i++) {
    const c = seg.cells[i];
    const nx = c.centroidX / Math.max(1, seg.width) - 0.5;
    const nz = c.centroidY / Math.max(1, seg.height) - 0.5;
    const radiusScale = Math.max(0.45, Math.min(2.2, Math.sqrt(c.areaPx / Math.PI) / 4.2));
    const mat = makePhysMat(colorInt, state.microFluor === 'BRIGHTFIELD' ? 0.18 : 0.72);
    mat.transparent = true;
    mat.opacity = 0.92;
    const mesh = new THREE.Mesh(microCellGeo, mat);
    mesh.position.set(nx * slideSpan, 0.05, nz * slideSpan);
    mesh.scale.set(radiusScale, 0.42 * radiusScale, radiusScale);
    microCellsGroup.add(mesh);
    microCellMeshes.push({ mesh, baseScale: radiusScale, phase: i * 0.45 });
  }
}

function drawMicroscopyPlot() {
  const src = state.microSource;
  const seg = state.microSeg;
  const optics = state.microOptics;
  if (!src || !seg || !optics) return;

  const w = plotCanvas.width;
  const h = plotCanvas.height;
  plotCtx.fillStyle = '#04070d';
  plotCtx.fillRect(0, 0, w, h);

  const fluor = FLUOROPHORE_PRESETS[state.microFluor] || FLUOROPHORE_PRESETS.GFP;
  const [fr, fg, fb] = hexToRgb(fluor.colorHex);
  const off = document.createElement('canvas');
  off.width = src.width;
  off.height = src.height;
  const offCtx = off.getContext('2d');
  const imgData = offCtx.createImageData(src.width, src.height);
  const pxCount = src.width * src.height;
  const isBrightfield = state.microFluor === 'BRIGHTFIELD';

  for (let i = 0; i < pxCount; i++) {
    const o = i * 4;
    let gVal;
    if (src.channels === 4) {
      gVal = Math.round(0.2126 * src.data[o] + 0.7152 * src.data[o + 1] + 0.0722 * src.data[o + 2]);
    } else {
      gVal = src.data[i];
    }
    const inMask = seg.mask[i] === 1;
    if (isBrightfield) {
      const inv = 240 - gVal * 0.75;
      imgData.data[o] = inMask ? Math.max(25, inv - 70) : inv;
      imgData.data[o + 1] = inMask ? Math.max(30, inv - 55) : inv;
      imgData.data[o + 2] = inMask ? Math.min(255, inv + 35) : inv;
    } else {
      const norm = gVal / 255;
      imgData.data[o] = Math.min(255, Math.round(fr * norm + (inMask ? 28 : 0)));
      imgData.data[o + 1] = Math.min(255, Math.round(fg * norm + (inMask ? 28 : 0)));
      imgData.data[o + 2] = Math.min(255, Math.round(fb * norm + (inMask ? 28 : 0)));
    }
    imgData.data[o + 3] = 255;
  }
  offCtx.putImageData(imgData, 0, 0);

  const blurPx = Math.abs(state.microFocusUm) * 0.65;
  plotCtx.save();
  if ('filter' in plotCtx) {
    plotCtx.filter = blurPx > 0.05 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
  }
  plotCtx.drawImage(off, 0, 0, w, h);
  plotCtx.restore();

  // Draw detected cell centroid crosshairs
  const sx = w / Math.max(1, src.width);
  const sy = h / Math.max(1, src.height);
  plotCtx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
  plotCtx.lineWidth = 1;
  for (let i = 0; i < Math.min(seg.cells.length, 60); i++) {
    const c = seg.cells[i];
    const cx = c.centroidX * sx;
    const cy = c.centroidY * sy;
    plotCtx.beginPath();
    plotCtx.moveTo(cx - 2.5, cy);
    plotCtx.lineTo(cx + 2.5, cy);
    plotCtx.moveTo(cx, cy - 2.5);
    plotCtx.lineTo(cx, cy + 2.5);
    plotCtx.stroke();
  }

  // Calibrated µm scale bar (prevent right-edge label clipping at high magnification)
  plotCtx.font = '600 10px "JetBrains Mono", monospace';
  const barPx = Math.max(18, Math.min(w - 28, Math.round(optics.scaleBar.widthPx * sx)));
  const labelW = Math.ceil(plotCtx.measureText(optics.scaleBar.label).width);
  const boxW = Math.max(barPx, labelW) + 12;
  const boxX = Math.max(4, w - boxW - 6);
  const by = h - 10;
  const barX = Math.round(boxX + (boxW - barPx) / 2);
  plotCtx.fillStyle = 'rgba(7, 10, 15, 0.82)';
  plotCtx.fillRect(boxX, by - 15, boxW, 20);
  plotCtx.fillStyle = '#f8fafc';
  plotCtx.fillRect(barX, by, barPx, 3);
  plotCtx.textAlign = 'center';
  plotCtx.fillText(optics.scaleBar.label, boxX + boxW / 2, by - 4);
}

function recomputeMicroscopy() {
  if (!state.microSource) {
    loadSyntheticMicroSample(state.microSeed, false);
    return;
  }
  const obj = OBJECTIVE_PRESETS[state.microObj] || OBJECTIVE_PRESETS['40x'];
  const fluor = FLUOROPHORE_PRESETS[state.microFluor] || FLUOROPHORE_PRESETS.GFP;
  const optics = computeOptics({
    magnification: obj.magnification,
    na: obj.na,
    wavelengthNm: fluor.wavelengthNm,
    refractiveIndex: obj.refractiveIndex,
    viewportWidthPx: state.microSource.width,
  });
  const channelMode =
    state.microFluor === 'GFP'
      ? 'green'
      : state.microFluor === 'DAPI'
        ? 'blue'
        : state.microFluor === 'MCHERRY'
          ? 'red'
          : 'luma';
  const seg = segmentBioImage({
    data: state.microSource.data,
    width: state.microSource.width,
    height: state.microSource.height,
    channels: state.microSource.channels,
    channelMode: state.microSource.channels === 4 ? channelMode : 'auto',
    invert: state.microFluor === 'BRIGHTFIELD' && state.microSource.channels === 4,
    umPerPixel: optics.umPerPixel,
  });
  state.microOptics = optics;
  state.microSeg = seg;
  rebuildMicroCells3D();
  if (state.exp === 'bio-microscopy') {
    drawMicroscopyPlot();
    syncPanel();
  }
}

function loadSyntheticMicroSample(seed = state.microSeed, shouldSync = true) {
  state.microSeed = seed;
  const slide = generateSyntheticSlide({
    width: 128,
    height: 128,
    cellCount: 14 + (seed % 9),
    radiusPx: 5,
    seed,
  });
  state.microSource = {
    width: slide.width,
    height: slide.height,
    data: slide.gray,
    channels: 1,
  };
  state.microSourceLabel = `Muestra sintética (#${seed})`;
  recomputeMicroscopy();
  if (shouldSync && state.exp === 'bio-microscopy') {
    syncPanel();
  }
}

async function handleMicroscopyUpload(file) {
  if (!file) return;
  const lower = file.name.toLowerCase();
  try {
    if (lower.endsWith('.pgm') || lower.endsWith('.csv') || lower.endsWith('.txt')) {
      const buf = await file.arrayBuffer();
      const parsed = parseGrayscaleMatrix(new Uint8Array(buf));
      state.microSource = {
        width: parsed.width,
        height: parsed.height,
        data: parsed.gray,
        channels: 1,
      };
      state.microSourceLabel = `${file.name} (${parsed.width}×${parsed.height})`;
      recomputeMicroscopy();
      return;
    }

    let bmp = null;
    if (typeof createImageBitmap === 'function') {
      bmp = await createImageBitmap(file);
    } else {
      bmp = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Formato de imagen no soportado.'));
          img.onload = () => resolve(img);
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
    }
    const maxDim = 256;
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.max(16, Math.round(bmp.width * scale));
    const h = Math.max(16, Math.round(bmp.height * scale));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h);
    if (typeof bmp.close === 'function') bmp.close();
    const imgData = ctx.getImageData(0, 0, w, h);
    state.microSource = {
      width: w,
      height: h,
      data: imgData.data,
      channels: 4,
    };
    state.microSourceLabel = `${file.name} (${w}×${h})`;
    recomputeMicroscopy();
  } catch (err) {
    statusLine.textContent = `Error al analizar bioimagen: ${err.message}`;
  }
}

// ─── 2A: VSEPR ────────────────────────────────────────────────────────────────
let chemAtoms = [];
const bondMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.25, clearcoat: 0.8 });
function buildBond(p1, p2, r = 0.09) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 12), bondMat);
  m.position.copy(p1).add(p2).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
function rebuildVsepr(id) {
  const g = groups['chem-vsepr'];
  while (g.children.length > 0) g.remove(g.children[0]);
  chemAtoms = [];
  const mol = getMolecule(id);
  for (const a of mol.atoms) {
    const s = ELEMENT_SPECS[a.element];
    const m = new THREE.Mesh(new THREE.SphereGeometry(s.radius, 24, 24), makePhysMat(s.color, a.element === 'O' ? 0.2 : 0.1));
    const base = new THREE.Vector3(...a.pos);
    m.position.copy(base);
    g.add(m);
    chemAtoms.push({ mesh: m, base, ph: Math.random() * 6.28 });
  }
  for (const b of mol.bonds) {
    const p1 = new THREE.Vector3(...mol.atoms[b.from].pos);
    const p2 = new THREE.Vector3(...mol.atoms[b.to].pos);
    if (b.order === 2) {
      const off = new THREE.Vector3(0, 0, 0.12);
      g.add(buildBond(p1.clone().add(off), p2.clone().add(off), 0.065));
      g.add(buildBond(p1.clone().sub(off), p2.clone().sub(off), 0.065));
    } else {
      g.add(buildBond(p1, p2, 0.09));
    }
  }
}

// ─── 2B: KINETICS & CATALYSIS ─────────────────────────────────────────────────
const kGroup = groups['chem-kinetics'];
const boxWire = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(8, 6, 6)),
  new THREE.LineBasicMaterial({ color: 0x334155 }),
);
kGroup.add(boxWire);
const catalystRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.1, 14, 48), makePhysMat(0x34d399, 0.7));
catalystRing.visible = false;
kGroup.add(catalystRing);
const kinParticles = [];
function resetKinetics() {
  for (const p of kinParticles) kGroup.remove(p.mesh);
  kinParticles.length = 0;
  state.reactedCount = 0;
  for (let i = 0; i < 32; i++) {
    const mat = makePhysMat(0x38bdf8, 0.35);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), mat);
    mesh.position.set((Math.random() - 0.5) * 6.8, (Math.random() - 0.5) * 4.8, (Math.random() - 0.5) * 4.8);
    kGroup.add(mesh);
    kinParticles.push({
      mesh,
      mat,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3),
      reacted: false,
    });
  }
}

// ─── 3A: WAVES ────────────────────────────────────────────────────────────────
const waveGeo = new THREE.PlaneGeometry(16, 16, 56, 56);
waveGeo.rotateX(-Math.PI / 2);
waveGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(waveGeo.attributes.position.count * 3), 3));
const waveMesh = new THREE.Mesh(waveGeo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.65, side: THREE.DoubleSide }));
groups['phys-waves'].add(waveMesh);
const emL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), makePhysMat(0x38bdf8, 1.3));
const emR = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), makePhysMat(0x38bdf8, 1.3));
groups['phys-waves'].add(emL, emR);

function updateWaves(t) {
  const half = state.waveParams.sourceSeparation / 2;
  emL.position.set(-half, 0.25, 0);
  emR.position.set(half, 0.25, 0);
  const pos = waveGeo.attributes.position;
  const col = waveGeo.attributes.color;
  const c0 = new THREE.Color(0x0f172a);
  const c1 = new THREE.Color(0x0284c7);
  const c2 = new THREE.Color(0x38bdf8);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = waveHeightAt(pos.getX(i), pos.getZ(i), t, state.waveParams);
    pos.setY(i, y);
    const n = Math.max(0, Math.min(1, (y + 1.5) / 3));
    if (n < 0.5) tmp.lerpColors(c0, c1, n * 2);
    else tmp.lerpColors(c1, c2, (n - 0.5) * 2);
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  waveGeo.computeVertexNormals();
}

// ─── 3B: KEPLER ORBITS ────────────────────────────────────────────────────────
const kepGroup = groups['phys-kepler'];
const starMesh = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 28), makePhysMat(0xf59e0b, 1.2));
const satMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), makePhysMat(0x38bdf8, 0.8));
const trailGeo = new THREE.BufferGeometry();
const trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }));
kepGroup.add(starMesh, satMesh, trailLine);

function launchKepler() {
  state.satPos = { x: 6.0, y: 0, z: 0 };
  state.satVel = { x: 0, y: 0, z: state.keplerV0 };
  state.trailPts = [new THREE.Vector3(6.0, 0, 0)];
  satMesh.position.set(6.0, 0, 0);
}

// ─── LIVE 2D PLOTS (1B OSCILLOSCOPE + 2B ACTIVATION ENERGY) ───────────────────
function drawOscilloscope(mv) {
  state.oscHistory.push(mv);
  if (state.oscHistory.length > 110) state.oscHistory.shift();
  const w = plotCanvas.width;
  const h = plotCanvas.height;
  plotCtx.clearRect(0, 0, w, h);
  const toY = (v) => h - ((v + 95) / 150) * h;
  plotCtx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
  plotCtx.setLineDash([4, 4]);
  plotCtx.beginPath(); plotCtx.moveTo(0, toY(-55)); plotCtx.lineTo(w, toY(-55)); plotCtx.stroke();
  plotCtx.setLineDash([]);
  plotCtx.strokeStyle = state.demyelinated ? '#f59e0b' : '#38bdf8';
  plotCtx.lineWidth = 2;
  plotCtx.beginPath();
  state.oscHistory.forEach((v, i) => {
    const x = (i / (state.oscHistory.length - 1)) * w;
    if (i === 0) plotCtx.moveTo(x, toY(v));
    else plotCtx.lineTo(x, toY(v));
  });
  plotCtx.stroke();
}

function drawActivationCurve() {
  const w = plotCanvas.width;
  const h = plotCanvas.height;
  plotCtx.clearRect(0, 0, w, h);
  const toY = (e) => h - ((e + 25) / 140) * h;
  // Uncatalyzed dashed reference
  plotCtx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  plotCtx.setLineDash([4, 3]);
  plotCtx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const x = u * w;
    const y = toY(reactionEnergyProfile(u, false));
    if (i === 0) plotCtx.moveTo(x, y); else plotCtx.lineTo(x, y);
  }
  plotCtx.stroke();
  plotCtx.setLineDash([]);
  // Active curve
  plotCtx.strokeStyle = state.catalyzed ? '#34d399' : '#38bdf8';
  plotCtx.lineWidth = 2;
  plotCtx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const x = u * w;
    const y = toY(reactionEnergyProfile(u, state.catalyzed));
    if (i === 0) plotCtx.moveTo(x, y); else plotCtx.lineTo(x, y);
  }
  plotCtx.stroke();
}

// ─── UI & NAVIGATION ──────────────────────────────────────────────────────────
function renderQuiz(expId) {
  const q = QUIZZES[expId];
  quizQ.textContent = q.q;
  quizFeedback.textContent = '';
  quizOpts.innerHTML = '';
  q.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => {
      quizOpts.querySelectorAll('.quiz-btn').forEach((b) => b.classList.remove('correct', 'wrong'));
      const ok = idx === q.correct;
      btn.classList.add(ok ? 'correct' : 'wrong');
      quizFeedback.textContent = ok ? q.explain : 'Intenta de nuevo observando el modelo 3D.';
    });
    quizOpts.appendChild(btn);
  });
}

function syncPanel() {
  const exp = state.exp;
  const showPlot = exp === 'bio-neuron' || exp === 'chem-kinetics' || exp === 'bio-microscopy';
  plotWrap.classList.toggle('hidden', !showPlot);
  plotWrap.classList.toggle('micro-mode', exp === 'bio-microscopy');
  if (exp === 'bio-microscopy') {
    if (plotCanvas.height !== 148) {
      plotCanvas.width = 236;
      plotCanvas.height = 148;
    }
  } else if (plotCanvas.height !== 82) {
    plotCanvas.width = 236;
    plotCanvas.height = 82;
  }

  if (exp === 'bio-dna') {
    const g = getGenePreset(state.geneId);
    const model = buildDnaModel(state.dnaSeq);
    panelTitle.textContent = `1A · ADN (${g.id})`;
    panelFormula.textContent = 'A=T (2 H) · C≡G (3 H) · ADN → ARNm (T→U)';
    m1Label.textContent = 'Gen'; m1Val.textContent = g.id;
    m2Label.textContent = 'Bases'; m2Val.textContent = `${model.coding.length} nt`;
    m3Label.textContent = 'Estado'; m3Val.textContent = state.dnaMutIdx >= 0 ? `Mut ${state.dnaMutIdx + 1}` : 'Intacto';
    panelReadout.textContent = `Cadena AA: ${formatAminoAcidChain(model.mrna)}`;
    panelGuide.textContent = g.noteEs;
    hudTelemetry.textContent = `${g.id} · ${model.coding.length} nt`;
    statusLine.textContent = `1A Biología: ${g.nameEs}.`;
  } else if (exp === 'bio-neuron') {
    const m = conductionMetrics(state.demyelinated);
    panelTitle.textContent = '1B · Neurona y Sinapsis';
    panelFormula.textContent = 'V_reposo = -70 mV · Umbral = -55 mV · Pico = +40 mV';
    m1Label.textContent = 'Velocidad'; m1Val.textContent = `${m.speedMs} m/s`;
    m2Label.textContent = 'Modo'; m2Val.textContent = state.demyelinated ? 'Lenta' : 'Saltatoria';
    m3Label.textContent = 'Mielina'; m3Val.textContent = state.demyelinated ? 'Dañada' : 'Intacta';
    panelReadout.textContent = m.modeEs;
    panelGuide.textContent = 'La mielina aísla el axón permitiendo saltos rápidos en los Nodos de Ranvier hasta liberar neurotransmisores.';
    plotTitle.textContent = 'Membrana (mV)';
    hudTelemetry.textContent = `Neurona · ${m.speedMs} m/s`;
    statusLine.textContent = '1B Neurofisiología: dispara el impulso o simula desmielinización.';
  } else if (exp === 'bio-microscopy') {
    const obj = OBJECTIVE_PRESETS[state.microObj] || OBJECTIVE_PRESETS['40x'];
    const fluor = FLUOROPHORE_PRESETS[state.microFluor] || FLUOROPHORE_PRESETS.GFP;
    const optics = state.microOptics;
    const seg = state.microSeg;
    panelTitle.textContent = `1C · Microscopía (${obj.id} · ${fluor.id})`;
    panelFormula.textContent = optics
      ? `d = 0.61·λ / NA = ${optics.abbeLateralUm.toFixed(3)} µm · Escala ${optics.umPerPixel.toFixed(3)} µm/px`
      : 'd = 0.61·λ / NA';
    m1Label.textContent = 'Abbe d';
    m1Val.textContent = optics ? `${optics.abbeLateralUm.toFixed(2)} µm` : '--';
    m2Label.textContent = 'Células';
    m2Val.textContent = seg ? String(seg.count) : '0';
    m3Label.textContent = 'Confluencia';
    m3Val.textContent = seg ? `${seg.confluencePct.toFixed(1)}%` : '0%';
    panelReadout.textContent = seg && optics
      ? `${state.microSourceLabel} · Área media ${seg.meanAreaUm2.toFixed(1)} µm² · Ø ${seg.meanDiameterUm.toFixed(1)} µm · Otsu ${seg.threshold} · Nyquist ${optics.nyquistOk ? 'OK' : 'Submuestreo'}`
      : 'Genera una muestra sintética o sube una foto de microscopio.';
    panelGuide.textContent = `${obj.labelEs} (NA ${obj.na.toFixed(2)}, n=${obj.refractiveIndex}). Sube una foto real, archivo PGM o CSV para segmentar células con umbral de Otsu.`;
    plotTitle.textContent = `Bioimagen 2D (${fluor.id})`;
    plotValue.textContent = seg ? `${seg.count} cél.` : '0 cél.';
    drawMicroscopyPlot();
    hudTelemetry.textContent = optics && seg
      ? `${obj.id} · d=${optics.abbeLateralUm.toFixed(2)} µm · ${seg.count} cél.`
      : `${obj.id} · ${fluor.id}`;
    statusLine.textContent = `1C Microscopía: ${state.microSourceLabel} · Z = ${state.microFocusUm.toFixed(1)} µm.`;
  } else if (exp === 'chem-vsepr') {
    const mol = getMolecule(state.molId);
    const mass = molarMass(state.molId);
    panelTitle.textContent = `2A · ${mol.formula} (${mol.nameEs})`;
    panelFormula.textContent = `Hibridación: ${mol.hybridization} · μ = ${mol.dipoleDebye.toFixed(2)} D`;
    m1Label.textContent = 'Ángulo'; m1Val.textContent = `${mol.bondAngleDeg}°`;
    m2Label.textContent = 'Dipolo'; m2Val.textContent = `${mol.dipoleDebye.toFixed(2)} D`;
    m3Label.textContent = 'Masa'; m3Val.textContent = `${mass} g/mol`;
    panelReadout.textContent = mol.summaryEs;
    panelGuide.textContent = `Geometría ${mol.geometryEs}. Sube la temperatura (K) para ver aumentar la energía vibracional.`;
    hudTelemetry.textContent = `${mol.formula} · ${mol.hybridization} · ${state.chemTempK} K`;
    statusLine.textContent = `2A Química VSEPR: ${mol.nameEs} (${mol.bondAngleDeg}°).`;
  } else if (exp === 'chem-kinetics') {
    const ea = activationBarrierKj(state.catalyzed);
    const rate = relativeReactionRate(state.kinTempK, state.catalyzed);
    panelTitle.textContent = '2B · Cinética y Catálisis';
    panelFormula.textContent = 'k = A · exp(-Ea / RT) · R = 8.314 J/(mol·K)';
    m1Label.textContent = 'Ea'; m1Val.textContent = `${ea} kJ/mol`;
    m2Label.textContent = 'Tasa rel.'; m2Val.textContent = `${rate}x`;
    m3Label.textContent = 'Productos'; m3Val.textContent = `${state.reactedCount}/32`;
    panelReadout.textContent = state.catalyzed
      ? 'Catalizador activo: barrera Ea reducida a 42 kJ/mol, acelerando colisiones efectivas.'
      : 'Sin catalizador: barrera Ea alta (85 kJ/mol). Agrega catalizador o sube T.';
    panelGuide.textContent = 'Solo las colisiones con energía cinética >= Ea convierten reactivos (azul) en productos (verde).';
    plotTitle.textContent = 'Energía de Activación';
    plotValue.textContent = `Ea = ${ea} kJ/mol`;
    drawActivationCurve();
    hudTelemetry.textContent = `Ea ${ea} kJ/mol · ${state.kinTempK} K`;
    statusLine.textContent = '2B Cinética: activa el catalizador para bajar la barrera energética.';
  } else if (exp === 'phys-waves') {
    const lam = wavelengthMeters(state.waveParams.waveSpeedMs, state.waveParams.frequency);
    const reg = interferenceType(state.waveParams.phaseOffset);
    const deg = Math.round((state.waveParams.phaseOffset * 180) / Math.PI);
    panelTitle.textContent = '3A · Interferencia de Ondas';
    panelFormula.textContent = `λ = v / f = ${state.waveParams.waveSpeedMs} / ${state.waveParams.frequency.toFixed(1)} = ${lam} m`;
    m1Label.textContent = 'λ'; m1Val.textContent = `${lam} m`;
    m2Label.textContent = 'Fase φ'; m2Val.textContent = `${deg}°`;
    m3Label.textContent = 'Régimen'; m3Val.textContent = reg.id === 'constructive' ? 'Construct.' : reg.id === 'destructive' ? 'Destruct.' : 'Parcial';
    panelReadout.textContent = reg.labelEs;
    panelGuide.textContent = 'Dos fuentes coherentes separadas por d generan crestas y nodos por superposición lineal.';
    hudTelemetry.textContent = `λ=${lam} m · φ=${deg}°`;
    statusLine.textContent = `3A Ondas 3D: ${reg.labelEs}.`;
  } else {
    const om = orbitalMetrics(state.keplerGm, 6.0, state.keplerV0);
    panelTitle.textContent = '3B · Órbitas de Kepler 3D';
    panelFormula.textContent = `v_c = √(GM/r) = ${om.vCircular} · v_esc = √(2GM/r) = ${om.vEscape}`;
    m1Label.textContent = 'v_c'; m1Val.textContent = `${om.vCircular}`;
    m2Label.textContent = 'v_esc'; m2Val.textContent = `${om.vEscape}`;
    m3Label.textContent = 'Energía ε'; m3Val.textContent = `${om.specificEnergy}`;
    panelReadout.textContent = om.labelEs;
    panelGuide.textContent = 'Ajusta GM y v₀ y pulsa "Lanzar Órbita" para pasar de órbita circular a elíptica o velocidad de escape.';
    hudTelemetry.textContent = `${om.regime.toUpperCase()} · v₀=${state.keplerV0}`;
    statusLine.textContent = `3B Gravitación: ${om.labelEs}.`;
  }
  syncShareableUrl();
}

const MAX_TELEMETRY_SAMPLES = 240;
let telemetryLog = [];
let telemetryLastSampleT = -1;

function getShareableParams() {
  if (state.exp === 'bio-dna') return { gene: state.geneId };
  if (state.exp === 'bio-neuron') return state.demyelinated ? { demyelin: '1' } : {};
  if (state.exp === 'bio-microscopy') {
    return {
      obj: state.microObj,
      fluor: state.microFluor,
      focus: state.microFocusUm.toFixed(1),
    };
  }
  if (state.exp === 'chem-vsepr') return { mol: state.molId, temp: state.chemTempK };
  if (state.exp === 'chem-kinetics') {
    return { temp: state.kinTempK, cat: state.catalyzed ? '1' : '0' };
  }
  if (state.exp === 'phys-waves') {
    return {
      freq: state.waveParams.frequency.toFixed(2),
      amp: state.waveParams.amplitude.toFixed(2),
      phase: state.waveParams.phaseOffset.toFixed(2),
      sep: state.waveParams.sourceSeparation.toFixed(2),
    };
  }
  return { gm: state.keplerGm, v0: state.keplerV0.toFixed(2) };
}

function syncShareableUrl() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const query = formatExperimentQuery(state.exp, getShareableParams());
  window.history.replaceState(null, '', `${window.location.pathname}${query}`);
}

function buildTelemetrySample(timestampSec) {
  const ts = Math.round(timestampSec * 1000) / 1000;
  if (state.exp === 'bio-dna') {
    return {
      timestamp_s: ts,
      module: state.exp,
      gene: state.geneId,
      length_nt: state.dnaSeq.length,
      mutated: state.dnaMutIdx >= 0,
    };
  }
  if (state.exp === 'bio-neuron') {
    const phaseT = state.impulseActive ? Math.min(1, state.impulseT) : 0;
    const mv = state.impulseActive ? membranePotentialMv(phaseT, state.demyelinated) : -70;
    return {
      timestamp_s: ts,
      module: state.exp,
      voltage_mV: Math.round(mv * 100) / 100,
      phase: classifyPhase(phaseT).id,
      conduction_m_s: conductionMetrics(state.demyelinated).speedMs,
      demyelinated: state.demyelinated,
    };
  }
  if (state.exp === 'bio-microscopy') {
    const optics = state.microOptics;
    const seg = state.microSeg;
    return {
      timestamp_s: ts,
      module: state.exp,
      objective: state.microObj,
      fluorophore: state.microFluor,
      focus_um: state.microFocusUm,
      abbe_um: optics ? Math.round(optics.abbeLateralUm * 10000) / 10000 : 0,
      um_per_px: optics ? Math.round(optics.umPerPixel * 10000) / 10000 : 0,
      cell_count: seg ? seg.count : 0,
      mean_area_um2: seg ? Math.round(seg.meanAreaUm2 * 100) / 100 : 0,
      confluence_pct: seg ? Math.round(seg.confluencePct * 100) / 100 : 0,
      otsu_threshold: seg ? seg.threshold : 0,
    };
  }
  if (state.exp === 'chem-vsepr') {
    const mol = getMolecule(state.molId);
    return {
      timestamp_s: ts,
      module: state.exp,
      molecule: state.molId,
      angle_deg: mol.bondAngleDeg,
      dipole_D: mol.dipoleDebye,
      molar_mass_g_mol: molarMass(state.molId),
      temperature_K: state.chemTempK,
    };
  }
  if (state.exp === 'chem-kinetics') {
    return {
      timestamp_s: ts,
      module: state.exp,
      temperature_K: state.kinTempK,
      activation_energy_kJ_mol: activationBarrierKj(state.catalyzed),
      relative_rate: relativeReactionRate(state.kinTempK, state.catalyzed),
      catalyzed: state.catalyzed,
      reacted_count: state.reactedCount,
    };
  }
  if (state.exp === 'phys-waves') {
    const lam = wavelengthMeters(DEFAULT_WAVE_PARAMS.waveSpeedMs, state.waveParams.frequency);
    return {
      timestamp_s: ts,
      module: state.exp,
      frequency_Hz: state.waveParams.frequency,
      wavelength_m: lam,
      amplitude: state.waveParams.amplitude,
      phase_rad: Math.round(state.waveParams.phaseOffset * 1000) / 1000,
      separation_m: state.waveParams.sourceSeparation,
    };
  }
  const r = Math.hypot(state.satPos.x, state.satPos.y, state.satPos.z);
  const eps = specificMechanicalEnergy(state.satPos, state.satVel, state.keplerGm);
  const om = orbitalMetrics(state.keplerGm, 6.0, state.keplerV0);
  return {
    timestamp_s: ts,
    module: state.exp,
    gm: state.keplerGm,
    v0: state.keplerV0,
    radius_m: Math.round(r * 1000) / 1000,
    energy_J_kg: Math.round(eps * 1000) / 1000,
    regime: om.regime,
  };
}

function recordTelemetrySample(timestampSec) {
  telemetryLog.push(buildTelemetrySample(timestampSec));
  if (telemetryLog.length > MAX_TELEMETRY_SAMPLES) {
    telemetryLog.shift();
  }
}

function selectExperiment(expId) {
  state.exp = expId;
  telemetryLog = [];
  telemetryLastSampleT = -1;
  for (const [k, g] of Object.entries(groups)) g.visible = k === expId;
  for (const id of Object.keys(groups)) {
    document.getElementById(`ctrl-${id}`).classList.toggle('hidden', id !== expId);
  }
  subTabsEl.querySelectorAll('.sub-btn').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.exp === expId)));

  const cams = {
    'bio-dna': [0, 0.8, 19.5],
    'bio-neuron': [1.2, 3.8, 18.5],
    'bio-microscopy': [6.2, 5.2, 8.8],
    'chem-vsepr': [0, 1.2, 8.2],
    'chem-kinetics': [6.5, 4.5, 11.5],
    'phys-waves': [0, 10.5, 14.5],
    'phys-kepler': [0, 14.5, 16.5],
  };
  state.camTarget.set(...cams[expId]);
  state.camLook.set(0, 0, 0);
  state.movingCam = true;
  renderQuiz(expId);
  syncPanel();
}

function selectDiscipline(disc) {
  state.disc = disc;
  document.querySelectorAll('.tab-btn').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.disc === disc)));
  subTabsEl.innerHTML = '';
  for (const item of EXPERIMENTS[disc]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sub-btn';
    btn.dataset.exp = item.id;
    btn.textContent = item.label;
    btn.addEventListener('click', () => selectExperiment(item.id));
    subTabsEl.appendChild(btn);
  }
  selectExperiment(EXPERIMENTS[disc][0].id);
}

// Wire Events
document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => selectDiscipline(b.dataset.disc)));

document.getElementById('dna-gene').addEventListener('change', (e) => {
  state.geneId = e.target.value;
  state.dnaSeq = getGenePreset(state.geneId).sequence;
  state.dnaMutIdx = -1;
  rebuildDna();
  syncPanel();
});
document.getElementById('dna-transcribe').addEventListener('click', (e) => {
  state.dnaTranscribing = !state.dnaTranscribing;
  state.dnaProg = 0;
  e.currentTarget.dataset.active = String(state.dnaTranscribing);
});
document.getElementById('dna-mutate').addEventListener('click', () => {
  const idx = state.dnaMutCursor % (state.dnaSeq.length - 3);
  state.dnaMutCursor = idx + 3;
  const res = applyPointMutation(state.dnaSeq, idx);
  state.dnaSeq = res.mutatedSequence;
  state.dnaMutIdx = res.index;
  rebuildDna();
  syncPanel();
  panelReadout.textContent = res.explanationEs;
});
document.getElementById('dna-reset').addEventListener('click', () => {
  state.dnaSeq = getGenePreset(state.geneId).sequence;
  state.dnaMutIdx = -1;
  state.dnaTranscribing = false;
  rebuildDna();
  syncPanel();
});

document.getElementById('neuron-fire').addEventListener('click', () => {
  state.impulseActive = true;
  state.impulseT = 0;
  state.synapseProg = 0;
});
document.getElementById('neuron-demyelin').addEventListener('click', (e) => {
  state.demyelinated = !state.demyelinated;
  e.currentTarget.dataset.active = String(state.demyelinated);
  e.currentTarget.textContent = state.demyelinated ? 'Restaurar Mielina' : 'Simular Desmielinización';
  syncPanel();
});

document.getElementById('micro-obj').addEventListener('change', (e) => {
  if (OBJECTIVE_PRESETS[e.target.value]) {
    state.microObj = e.target.value;
    recomputeMicroscopy();
  }
});
document.getElementById('micro-fluor').addEventListener('change', (e) => {
  if (FLUOROPHORE_PRESETS[e.target.value]) {
    state.microFluor = e.target.value;
    recomputeMicroscopy();
  }
});
document.getElementById('micro-focus').addEventListener('input', (e) => {
  state.microFocusUm = Number(e.target.value);
  document.getElementById('micro-focus-val').textContent = `${state.microFocusUm.toFixed(1)} µm`;
  drawMicroscopyPlot();
  syncPanel();
});
document.getElementById('micro-sample').addEventListener('click', () => {
  loadSyntheticMicroSample(state.microSeed + 1, true);
});
document.getElementById('micro-upload').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleMicroscopyUpload(file);
  e.target.value = '';
});

document.querySelectorAll('.mol-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.molId = btn.dataset.mol;
    document.querySelectorAll('.mol-btn').forEach((b) => {
      b.classList.toggle('btn-solid', b === btn);
      b.classList.toggle('btn-quiet', b !== btn);
    });
    rebuildVsepr(state.molId);
    syncPanel();
  });
});
document.getElementById('chem-temp').addEventListener('input', (e) => {
  state.chemTempK = Number(e.target.value);
  document.getElementById('chem-temp-val').textContent = `${state.chemTempK} K`;
  syncPanel();
});

document.getElementById('kin-catalyst').addEventListener('click', (e) => {
  state.catalyzed = !state.catalyzed;
  e.currentTarget.dataset.active = String(state.catalyzed);
  catalystRing.visible = state.catalyzed;
  syncPanel();
});
document.getElementById('kin-temp').addEventListener('input', (e) => {
  state.kinTempK = Number(e.target.value);
  document.getElementById('kin-temp-val').textContent = `${state.kinTempK} K`;
  syncPanel();
});
document.getElementById('kin-reset').addEventListener('click', () => {
  resetKinetics();
  syncPanel();
});

for (const [id, key, fmt] of [
  ['phys-freq', 'frequency', (v) => `${v.toFixed(1)} Hz`],
  ['phys-amp', 'amplitude', (v) => v.toFixed(2)],
  ['phys-phase', 'phaseOffset', (v) => `${Math.round((v * 180) / Math.PI)}°`],
  ['phys-sep', 'sourceSeparation', (v) => `${v.toFixed(1)} m`],
]) {
  document.getElementById(id).addEventListener('input', (e) => {
    const v = Number(e.target.value);
    state.waveParams[key] = v;
    document.getElementById(`${id}-val`).textContent = fmt(v);
    syncPanel();
  });
}

document.getElementById('kep-mass').addEventListener('input', (e) => {
  state.keplerGm = Number(e.target.value);
  document.getElementById('kep-mass-val').textContent = String(state.keplerGm);
  syncPanel();
});
document.getElementById('kep-vel').addEventListener('input', (e) => {
  state.keplerV0 = Number(e.target.value);
  document.getElementById('kep-vel-val').textContent = state.keplerV0.toFixed(2);
  syncPanel();
});
document.getElementById('kep-launch').addEventListener('click', () => {
  launchKepler();
  syncPanel();
});

document.getElementById('btn-export-csv').addEventListener('click', () => {
  const samples = telemetryLog.length > 0 ? telemetryLog : [buildTelemetrySample(clock.getElapsedTime())];
  const csv = serializeTelemetryCsv(samples);
  const filename = buildTelemetryFilename(state.exp, 'csv');
  downloadTextFile(csv, filename, 'text/csv;charset=utf-8');
  statusLine.textContent = `CSV exportado (${samples.length} muestras SI): ${filename}`;
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  const samples = telemetryLog.length > 0 ? telemetryLog : [buildTelemetrySample(clock.getElapsedTime())];
  const json = serializeTelemetryJson({ module: state.exp, parameters: getShareableParams() }, samples);
  const filename = buildTelemetryFilename(state.exp, 'json');
  downloadTextFile(json, filename, 'application/json;charset=utf-8');
  statusLine.textContent = `JSON v2.1.0 exportado (${samples.length} muestras SI): ${filename}`;
});

document.getElementById('btn-share-link').addEventListener('click', async () => {
  const query = formatExperimentQuery(state.exp, getShareableParams());
  const fullUrl = `${window.location.origin}${window.location.pathname}${query}`;
  syncShareableUrl();
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(fullUrl);
      statusLine.textContent = `Enlace reproducible copiado: ${query}`;
      return;
    }
  } catch {
    // Fallback below if clipboard permission is unavailable
  }
  statusLine.textContent = `Enlace actualizado en barra de direcciones: ${query}`;
});

document.getElementById('btn-reel').addEventListener('click', (e) => {
  const active = document.body.classList.toggle('reel-mode');
  e.currentTarget.querySelector('span').textContent = active ? 'Salir 9:16' : 'Reel 9:16';
  setTimeout(resize, 60);
});
document.getElementById('btn-panel').addEventListener('click', () => {
  infoPanel.classList.toggle('collapsed');
  setTimeout(resize, 60);
});
document.getElementById('btn-close-panel').addEventListener('click', () => {
  infoPanel.classList.add('collapsed');
  setTimeout(resize, 60);
});

function resize() {
  const w = stageWrap.clientWidth;
  const h = stageWrap.clientHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize);

// Boot (restore shareable URL state if present)
function applyInitialShareableState() {
  const resolved = resolveShareableState(window.location);
  if (!resolved) {
    rebuildDna();
    loadSyntheticMicroSample(state.microSeed, false);
    rebuildVsepr(state.molId);
    resetKinetics();
    launchKepler();
    selectDiscipline('bio');
    return;
  }

  const { moduleId, discipline, params } = resolved;
  if (params.gene) {
    try {
      const preset = getGenePreset(params.gene);
      state.geneId = preset.id;
      state.dnaSeq = preset.sequence;
      document.getElementById('dna-gene').value = preset.id;
    } catch { /* ignore unknown gene */ }
  }
  if (params.demyelin === '1' || params.demyelin === 'true') {
    state.demyelinated = true;
    const btn = document.getElementById('neuron-demyelin');
    btn.dataset.active = 'true';
    btn.textContent = 'Restaurar Mielina';
  }
  if (params.obj && OBJECTIVE_PRESETS[params.obj]) {
    state.microObj = params.obj;
    document.getElementById('micro-obj').value = params.obj;
  }
  if (params.fluor && FLUOROPHORE_PRESETS[params.fluor]) {
    state.microFluor = params.fluor;
    document.getElementById('micro-fluor').value = params.fluor;
  }
  if (params.focus !== undefined && Number.isFinite(Number(params.focus))) {
    state.microFocusUm = Math.max(-5, Math.min(5, Number(params.focus)));
    document.getElementById('micro-focus').value = String(state.microFocusUm);
    document.getElementById('micro-focus-val').textContent = `${state.microFocusUm.toFixed(1)} µm`;
  }
  if (params.mol) {
    try {
      const mol = getMolecule(params.mol);
      state.molId = mol.id;
      document.querySelectorAll('.mol-btn').forEach((b) => {
        const isTarget = b.dataset.mol === mol.id;
        b.classList.toggle('btn-solid', isTarget);
        b.classList.toggle('btn-quiet', !isTarget);
      });
    } catch { /* ignore unknown molecule */ }
  }
  if (params.temp !== undefined) {
    const temp = Number(params.temp);
    if (Number.isFinite(temp)) {
      if (moduleId === 'chem-kinetics') {
        state.kinTempK = Math.max(250, Math.min(700, temp));
        document.getElementById('kin-temp').value = String(state.kinTempK);
        document.getElementById('kin-temp-val').textContent = `${state.kinTempK} K`;
      } else {
        state.chemTempK = Math.max(100, Math.min(800, temp));
        document.getElementById('chem-temp').value = String(state.chemTempK);
        document.getElementById('chem-temp-val').textContent = `${state.chemTempK} K`;
      }
    }
  }
  if (params.cat === '1' || params.cat === 'true') {
    state.catalyzed = true;
    document.getElementById('kin-catalyst').dataset.active = 'true';
    catalystRing.visible = true;
  }
  if (params.freq !== undefined && Number.isFinite(Number(params.freq))) {
    state.waveParams.frequency = Math.max(0.5, Math.min(3.5, Number(params.freq)));
    document.getElementById('phys-freq').value = String(state.waveParams.frequency);
    document.getElementById('phys-freq-val').textContent = `${state.waveParams.frequency.toFixed(1)} Hz`;
  }
  if (params.amp !== undefined && Number.isFinite(Number(params.amp))) {
    state.waveParams.amplitude = Math.max(0.2, Math.min(1.6, Number(params.amp)));
    document.getElementById('phys-amp').value = String(state.waveParams.amplitude);
    document.getElementById('phys-amp-val').textContent = state.waveParams.amplitude.toFixed(2);
  }
  if (params.phase !== undefined && Number.isFinite(Number(params.phase))) {
    state.waveParams.phaseOffset = Math.max(0, Math.min(Math.PI, Number(params.phase)));
    document.getElementById('phys-phase').value = String(state.waveParams.phaseOffset);
    document.getElementById('phys-phase-val').textContent = `${Math.round((state.waveParams.phaseOffset * 180) / Math.PI)}°`;
  }
  if (params.sep !== undefined && Number.isFinite(Number(params.sep))) {
    state.waveParams.sourceSeparation = Math.max(1.5, Math.min(7.5, Number(params.sep)));
    document.getElementById('phys-sep').value = String(state.waveParams.sourceSeparation);
    document.getElementById('phys-sep-val').textContent = `${state.waveParams.sourceSeparation.toFixed(1)} m`;
  }
  if (params.gm !== undefined && Number.isFinite(Number(params.gm))) {
    state.keplerGm = Math.max(15, Math.min(60, Number(params.gm)));
    document.getElementById('kep-mass').value = String(state.keplerGm);
    document.getElementById('kep-mass-val').textContent = String(state.keplerGm);
  }
  if (params.v0 !== undefined && Number.isFinite(Number(params.v0))) {
    state.keplerV0 = Math.max(1.2, Math.min(4.4, Number(params.v0)));
    document.getElementById('kep-vel').value = String(state.keplerV0);
    document.getElementById('kep-vel-val').textContent = state.keplerV0.toFixed(2);
  }

  rebuildDna();
  loadSyntheticMicroSample(state.microSeed, false);
  rebuildVsepr(state.molId);
  resetKinetics();
  launchKepler();
  selectDiscipline(discipline);
  selectExperiment(moduleId);
}

applyInitialShareableState();
resize();

const clock = new THREE.Clock();
let lastDnaBucket = -1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (state.movingCam) {
    const k = 1 - Math.exp(-dt * 5);
    camera.position.lerp(state.camTarget, k);
    controls.target.lerp(state.camLook, k);
    if (camera.position.distanceTo(state.camTarget) < 0.08) state.movingCam = false;
  }

  if (state.exp === 'bio-dna') {
    groups['bio-dna'].rotation.y += dt * 0.34;
    state.dnaProg = state.dnaTranscribing
      ? Math.min(dnaPairs.length + 2, state.dnaProg + dt * 2.8)
      : Math.max(0, state.dnaProg - dt * 5.5);
    let anySep = false;
    for (const n of dnaPairs) {
      const dist = state.dnaProg - n.index;
      const bubble = state.dnaTranscribing ? Math.max(0, Math.min(1, 1 - Math.abs(dist - 1.2) / 4.2)) : 0;
      n.sep = THREE.MathUtils.lerp(n.sep, bubble * 1.4, 1 - Math.exp(-dt * 7));
      if (n.sep > 0.02) anySep = true;
      n.left.position.x = -n.sep;
      n.right.position.x = n.sep;
      n.mrna.visible = state.dnaTranscribing && dist > 0.2;
      if (n.mrna.visible) {
        const drift = Math.min(2.3, dist * 0.24);
        n.mrna.position.set(drift, Math.sin(t * 2.2 + n.index * 0.5) * 0.07, 0.8 + drift * 0.28);
      }
    }
    const bucket = Math.round(state.dnaProg * 4);
    if (anySep || bucket !== lastDnaBucket) { lastDnaBucket = bucket; updateDnaTubes(); }
  } else if (state.exp === 'bio-neuron') {
    groups['bio-neuron'].rotation.y += dt * 0.12;
    state.myelinFactor = THREE.MathUtils.lerp(state.myelinFactor, state.demyelinated ? 0.25 : 1.0, 1 - Math.exp(-dt * 5));
    myelinMat.opacity = 0.2 + state.myelinFactor * 0.72;
    for (const seg of myelinSegs) seg.scale.set(1, state.myelinFactor, state.myelinFactor);
    let mv = -70;
    if (state.impulseActive) {
      state.impulseT += dt * (state.demyelinated ? 0.25 : 0.72);
      if (state.impulseT <= 1.0) {
        impulseBall.visible = true;
        impulseBall.position.copy(axonCurve.getPoint(state.impulseT));
        mv = membranePotentialMv(state.impulseT, state.demyelinated);
      } else {
        impulseBall.visible = false;
        state.synapseProg += dt * 1.4;
        for (const v of vesicles) {
          const loc = Math.max(0, Math.min(1, (state.synapseProg - v.delay) / 0.65));
          v.mesh.visible = loc > 0 && loc < 1;
          if (v.mesh.visible) {
            v.mesh.position.set(THREE.MathUtils.lerp(6.8, 7.9, loc), v.sy * loc, v.sz * loc);
          }
        }
        if (state.synapseProg >= 1.1) { state.impulseActive = false; vesicles.forEach((v) => { v.mesh.visible = false; }); }
      }
    }
    plotValue.textContent = `${Math.round(mv) > 0 ? '+' : ''}${Math.round(mv)} mV`;
    panelReadout.textContent = classifyPhase(state.impulseActive ? Math.min(1, state.impulseT) : 0).ionEs;
    drawOscilloscope(mv);
  } else if (state.exp === 'bio-microscopy') {
    groups['bio-microscopy'].rotation.y += dt * 0.16;
    microStageGroup.position.y = THREE.MathUtils.lerp(
      microStageGroup.position.y,
      state.microFocusUm * 0.08,
      1 - Math.exp(-dt * 8),
    );
    const defocus = Math.abs(state.microFocusUm);
    const defocusSpread = 1 + defocus * 0.16;
    const defocusOpacity = Math.max(0.35, 0.92 - defocus * 0.1);
    for (const item of microCellMeshes) {
      const pulse = 1 + Math.sin(t * 2.4 + item.phase) * 0.04;
      const s = item.baseScale * defocusSpread * pulse;
      item.mesh.scale.set(s, 0.42 * item.baseScale, s);
      item.mesh.material.opacity = defocusOpacity;
    }
  } else if (state.exp === 'chem-vsepr') {
    groups['chem-vsepr'].rotation.y += dt * 0.3;
    const amp = Math.max(0, (state.chemTempK - 100) / 700) * 0.14;
    for (const a of chemAtoms) {
      a.mesh.position.set(
        a.base.x + Math.sin(t * 20 + a.ph) * amp,
        a.base.y + Math.cos(t * 23 + a.ph) * amp,
        a.base.z + Math.sin(t * 17 - a.ph) * amp,
      );
    }
  } else if (state.exp === 'chem-kinetics') {
    const speedScale = Math.sqrt(state.kinTempK / 300);
    const prob = state.catalyzed ? 0.032 * speedScale : 0.0025 * speedScale;
    catalystRing.rotation.y += dt * 0.7;
    for (const p of kinParticles) {
      p.mesh.position.addScaledVector(p.vel, dt * speedScale);
      if (Math.abs(p.mesh.position.x) > 3.7) p.vel.x *= -1;
      if (Math.abs(p.mesh.position.y) > 2.7) p.vel.y *= -1;
      if (Math.abs(p.mesh.position.z) > 2.7) p.vel.z *= -1;
      if (!p.reacted && Math.random() < prob) {
        p.reacted = true;
        p.mat.color.setHex(0x34d399);
        p.mat.emissive.setHex(0x34d399);
        state.reactedCount++;
        m3Val.textContent = `${state.reactedCount}/32`;
      }
    }
  } else if (state.exp === 'phys-waves') {
    updateWaves(t);
  } else {
    const step = stepKeplerOrbit(state.satPos, state.satVel, state.keplerGm, dt * 1.2);
    state.satPos = step.pos;
    state.satVel = step.vel;
    satMesh.position.set(step.pos.x, step.pos.y, step.pos.z);
    state.trailPts.push(new THREE.Vector3(step.pos.x, step.pos.y, step.pos.z));
    if (state.trailPts.length > 260) state.trailPts.shift();
    trailGeo.setFromPoints(state.trailPts);
    if (Math.hypot(step.pos.x, step.pos.z) > 26) launchKepler();
  }

  if (telemetryLastSampleT < 0 || t - telemetryLastSampleT >= 0.25) {
    telemetryLastSampleT = t;
    recordTelemetrySample(t);
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
