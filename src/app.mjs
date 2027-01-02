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
  orbitalElements3D,
  orbitalMetrics,
  specificMechanicalEnergy,
  stepKeplerOrbit,
  waveHeightAt,
  wavelengthMeters,
} from './science/physics.mjs';
import { CELL_TYPES, computeMitosisState } from './science/cell_mitosis.mjs';
import { ACID_PRESETS, INDICATORS, computeTitrationPoint } from './science/acid_base.mjs';
import { GAS_SPECIES, computeIdealGasState } from './science/ideal_gas.mjs';
import {
  GRAVITY_WORLDS,
  computeProjectileMetrics,
  sampleProjectileAt,
} from './science/projectiles.mjs';
import { OPTICAL_MEDIA, computeSnellRefraction } from './science/optics_snell.mjs';
import {
  OSMOSIS_CELL_PRESETS,
  SOLUTE_PRESETS,
  computeOsmosisState,
} from './science/osmosis.mjs';
import {
  REACTION_PRESETS,
  checkEquationBalance,
  computeLimitingReactant,
} from './science/stoichiometry.mjs';
import { CIRCUIT_TOPOLOGIES, computeCircuitState } from './science/circuits_ohm.mjs';
import { TRAIT_PRESETS, computeMendelCross } from './science/mendel_genetics.mjs';
import {
  ELEMENT_CATALOG,
  computeAtomState,
  computeBohrTransition,
} from './science/atomic_orbitals.mjs';
import { OSCILLATOR_WORLDS, computeOscillatorState } from './science/harmonic_energy.mjs';
import {
  BACHILLERATO_GUIDES,
  evaluateMission,
  generateStudentLabReportMarkdown,
} from './pedagogy/bachillerato.mjs';
import { getTextbookTutorInsight } from './pedagogy/textbook_tutor.mjs';
import { getBookCasesForModule } from './pedagogy/book_cases.mjs';
import { getHomeLabExperiment } from './pedagogy/home_labs.mjs';
import { getConceptBridge, getGlossaryForModule } from './pedagogy/concept_bridges.mjs';
import {
  TOTAL_EXAM_QUESTIONS,
  getExamQuestionsForModule,
  gradeExamAttempt,
} from './pedagogy/exam_trainer.mjs';
import {
  drawCellMitosisPlot,
  drawGasIsothermPlot,
  drawProjectileEnergyPlot,
  drawSnellAnglesPlot,
  drawTitrationPlot,
  renderAcidBaseScene,
  renderCellMitosisScene,
  renderIdealGasScene,
  renderProjectileScene,
  renderSnellOpticsScene,
  updateGasParticles,
} from './scenes/highschool_scenes.mjs';
import {
  drawCircuitPlot,
  drawOsmosisPlot,
  drawStoichiometryPlot,
  renderCircuitsScene,
  renderOsmosisScene,
  renderStoichiometryScene,
  updateCircuitElectrons,
  updateOsmosisParticles,
} from './scenes/textbook_scenes.mjs';
import {
  drawAtomSpectrumPlot,
  drawMendelPlot,
  drawOscillatorEnergyPlot,
  renderAtomScene,
  renderMendelScene,
  renderOscillatorScene,
  updateAtomElectrons,
  updateOscillatorMotion,
} from './scenes/curriculum_v6_scenes.mjs';
import {
  MODULE_DISCIPLINE_MAP,
  buildTelemetryFilename,
  downloadTextFile,
  formatExperimentQuery,
  resolveShareableState,
  serializeTelemetryCsv,
  serializeTelemetryJson,
} from './export/telemetry.mjs';

const EXPERIMENTS = {
  bio: [
    { id: 'bio-dna', label: '1A ADN' },
    { id: 'bio-neuron', label: '1B Neurona' },
    { id: 'bio-microscopy', label: '1C Microscopio' },
    { id: 'bio-cell', label: '1D Mitosis' },
    { id: 'bio-osmosis', label: '1E Ósmosis' },
    { id: 'bio-mendel', label: '1F Mendel' },
  ],
  chem: [
    { id: 'chem-vsepr', label: '2A VSEPR' },
    { id: 'chem-kinetics', label: '2B Cinética' },
    { id: 'chem-ph', label: '2C pH' },
    { id: 'chem-gas', label: '2D PV=nRT' },
    { id: 'chem-stoich', label: '2E Estequiometría' },
    { id: 'chem-atomic', label: '2F Átomo' },
  ],
  phys: [
    { id: 'phys-waves', label: '3A Ondas' },
    { id: 'phys-kepler', label: '3B Kepler' },
    { id: 'phys-projectile', label: '3C Proyectiles' },
    { id: 'phys-optics', label: '3D Snell' },
    { id: 'phys-circuits', label: '3E Circuitos' },
    { id: 'phys-energy', label: '3F Energía' },
  ],
};

// Synchronize quiz definitions directly from BACHILLERATO_GUIDES (single source of truth)
const QUIZZES = Object.fromEntries(
  Object.entries(BACHILLERATO_GUIDES).map(([id, guide]) => [id, guide.quiz]),
);

const TOTAL_MODULES = Object.keys(MODULE_DISCIPLINE_MAP).length;
const MISSIONS_STORAGE_KEY = 'scilab_missions_v4';
const EXAM_MASTERY_STORAGE_KEY = 'scilab_exam_mastery_v6';
const STUDENT_NAME_STORAGE_KEY = 'scilab_student_name';

const reducedMotion =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function loadCompletedMissions() {
  const valid = new Set();
  try {
    const raw = window.localStorage.getItem(MISSIONS_STORAGE_KEY);
    if (!raw) return valid;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) {
      for (const id of arr) {
        if (typeof id === 'string' && MODULE_DISCIPLINE_MAP[id]) {
          valid.add(id);
        }
      }
    }
  } catch {
    // Ignore storage access errors in private mode or sandboxed iframes
  }
  return valid;
}

function saveCompletedMissions(missionSet) {
  try {
    window.localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify([...missionSet]));
  } catch {
    // Ignore storage write errors
  }
}

function loadStudentName() {
  try {
    return window.localStorage.getItem(STUDENT_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function saveStudentName(name) {
  try {
    window.localStorage.setItem(STUDENT_NAME_STORAGE_KEY, name);
  } catch {
    // Ignore storage write errors
  }
}

function loadExamMastery() {
  const valid = new Set();
  try {
    const raw = window.localStorage.getItem(EXAM_MASTERY_STORAGE_KEY);
    if (!raw) return valid;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) {
      for (const id of arr) {
        if (typeof id === 'string' && id.startsWith('exam-')) {
          valid.add(id);
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return valid;
}

function saveExamMastery(masterySet) {
  try {
    window.localStorage.setItem(EXAM_MASTERY_STORAGE_KEY, JSON.stringify([...masterySet]));
  } catch {
    // Ignore storage write errors
  }
}

const completedMissions = loadCompletedMissions();
const passedExamQuestions = loadExamMastery();

const canvas = document.getElementById('scene');
const stageWrap = document.getElementById('stage-wrap');
const subTabsEl = document.getElementById('sub-tabs');
const statusLine = document.getElementById('status-line');
const hudTelemetry = document.getElementById('hud-telemetry');
const missionProgressPill = document.getElementById('mission-progress-pill');
const btnModeHs = document.getElementById('btn-mode-hs');
const btnLabSheet = document.getElementById('btn-lab-sheet');
const btnPanel = document.getElementById('btn-panel');
const missionCta = document.getElementById('mission-cta');
const missionCtaText = document.getElementById('mission-cta-text');
const infoPanel = document.getElementById('info-panel');
const panelTitle = document.getElementById('panel-title');
const missionCard = document.getElementById('mission-card');
const everydayBox = document.getElementById('everyday-box');
const missionTitleEl = document.getElementById('mission-title');
const missionGoalEl = document.getElementById('mission-goal');
const missionHintEl = document.getElementById('mission-hint');
const missionStatusBadge = document.getElementById('mission-status-badge');
const missionStreakEl = document.getElementById('mission-streak');
const studentNameInput = document.getElementById('student-name');
const everydayAnalogyEl = document.getElementById('everyday-analogy');
const plainFormulaEl = document.getElementById('plain-formula');
const textbookTrapSection = document.getElementById('textbook-trap-section');
const trapMythEl = document.getElementById('trap-myth');
const trapTruthEl = document.getElementById('trap-truth');
const trapSourceEl = document.getElementById('trap-source');
const workedProblemSection = document.getElementById('worked-problem-section');
const workedTitleEl = document.getElementById('worked-title');
const workedStatementEl = document.getElementById('worked-statement');
const workedStepsEl = document.getElementById('worked-steps');
const workedAnswerEl = document.getElementById('worked-answer');
const examTrainerSection = document.getElementById('exam-trainer-section');
const examMasteryBadge = document.getElementById('exam-mastery-badge');
const examLevelTabsEl = document.getElementById('exam-level-tabs');
const examPromptEl = document.getElementById('exam-prompt');
const examOptionsEl = document.getElementById('exam-options');
const examFeedbackEl = document.getElementById('exam-feedback');
const examDemo3dBtn = document.getElementById('exam-demo-3d');
const bookCasesSection = document.getElementById('book-cases-section');
const bookCasesButtonsEl = document.getElementById('book-cases-buttons');
const bookCaseNarrativeEl = document.getElementById('book-case-narrative');
const conceptBridgeSection = document.getElementById('concept-bridge-section');
const bridgeTitleEl = document.getElementById('bridge-title');
const bridgeInsightEl = document.getElementById('bridge-insight');
const bridgeJumpBtn = document.getElementById('bridge-jump-btn');
const moduleGlossaryEl = document.getElementById('module-glossary');
const homeLabSection = document.getElementById('home-lab-section');
const homeLabDetailsEl = document.getElementById('home-lab-details');
const homeLabTitleEl = document.getElementById('homelab-title');
const homeLabMaterialsEl = document.getElementById('homelab-materials');
const homeLabStepsEl = document.getElementById('homelab-steps');
const homeLabObsEl = document.getElementById('homelab-obs');
const homeLabSafetyEl = document.getElementById('homelab-safety');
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
const controlsDock = document.querySelector('.controls-dock');

const state = {
  hsMode: true,
  disc: 'bio',
  exp: 'bio-dna',
  activeCaseId: null,
  examLevel: 1,
  camTarget: new THREE.Vector3(0, 0.8, 19.5),
  camLook: new THREE.Vector3(0, 0, 0),
  movingCam: false,
  studentName: loadStudentName(),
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
  // 1D Cell & Mitosis
  cellType: CELL_TYPES.ANIMAL,
  mitosisProg: 0,
  mitosisPlaying: false,
  // 1E Osmosis
  osmCellType: 'eritrocito',
  osmSoluteId: 'NaCl',
  osmExtConcM: 0.15,
  osmInteracted: false,
  // 1F Mendel
  mendelTrait: 'GUISANTE_COLOR',
  mendelP1: 'Aa',
  mendelP2: 'Aa',
  mendelInteracted: false,
  // 2A VSEPR
  molId: 'H2O',
  chemTempK: 300,
  // 2B Kinetics
  catalyzed: false,
  kinTempK: 320,
  reactedCount: 0,
  // 2C Acid-Base pH
  phAcid: 'HCL',
  phIndicator: 'fenolftaleina',
  phBaseMl: 0,
  // 2D Ideal Gas
  gasSpecies: 'N2',
  gasVolL: 24.5,
  gasTempK: 300,
  gasMoles: 1.0,
  // 2E Stoichiometry
  stoichRxn: 'AGUA',
  stoichM1: 1.5,
  stoichM2: 3.0,
  // 2F Atomic Orbitals & Bohr
  atomSymbol: 'Na',
  atomCharge: 0,
  atomExcited: false,
  // 3A Waves
  waveParams: { ...DEFAULT_WAVE_PARAMS },
  // 3B Kepler (default v0=2.05 starts visibly elliptical so mission stays pending on load)
  keplerGm: 36,
  keplerV0: 2.05,
  satPos: { x: 6, y: 0, z: 0 },
  satVel: { x: 0, y: 0, z: 2.05 },
  trailPts: [],
  // 3C Projectiles
  projWorld: 'TIERRA',
  projAngleDeg: 30,
  projV0: 18,
  projTargetM: 32,
  projT: 0.65,
  projPlaying: false,
  // 3D Snell Optics (default Glass -> Air at 30 deg lets students discover TIR past ~41.2 deg)
  optM1: 'VIDRIO',
  optM2: 'AIRE',
  optAngleDeg: 30,
  optPulsePhase: 0.25,
  // 3E DC Circuits
  circTopo: 'paralelo',
  circVolt: 12,
  circR1: 6,
  circR2: 12,
  circR3: 12,
  circSwitch: true,
  // 3F Harmonic Energy & Pendulum
  oscSystem: 'spring',
  oscWorld: 'TIERRA',
  oscMassKg: 1.0,
  oscSpringK: 25,
  oscLengthM: 1.5,
  oscDamping: 0.0,
  oscTimeS: 0.0,
  oscInteracted: false,
};

if (studentNameInput) {
  studentNameInput.value = state.studentName;
}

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
controls.enableDamping = !reducedMotion;
controls.dampingFactor = 0.055;
controls.minDistance = 4.5;
controls.maxDistance = 44;
controls.addEventListener('start', () => { state.movingCam = false; });

// 3-Point Studio Lighting
scene.add(new THREE.HemisphereLight(0xcbe5ff, 0x0b1220, 0.58));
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
  'bio-cell': new THREE.Group(),
  'bio-osmosis': new THREE.Group(),
  'bio-mendel': new THREE.Group(),
  'chem-vsepr': new THREE.Group(),
  'chem-kinetics': new THREE.Group(),
  'chem-ph': new THREE.Group(),
  'chem-gas': new THREE.Group(),
  'chem-stoich': new THREE.Group(),
  'chem-atomic': new THREE.Group(),
  'phys-waves': new THREE.Group(),
  'phys-kepler': new THREE.Group(),
  'phys-projectile': new THREE.Group(),
  'phys-optics': new THREE.Group(),
  'phys-circuits': new THREE.Group(),
  'phys-energy': new THREE.Group(),
};
for (const [k, g] of Object.entries(groups)) {
  g.visible = k === 'bio-dna';
  scene.add(g);
}

// --- 1A: DNA -----------------------------------------------------------------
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

// --- 1B: NEURON --------------------------------------------------------------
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

// --- 1C: OPTICAL MICROSCOPY & BIOIMAGE SEGMENTATION --------------------------
const mGroup = groups['bio-microscopy'];
const microStageGroup = new THREE.Group();
mGroup.add(microStageGroup);

const stagePlate = new THREE.Mesh(
  new THREE.BoxGeometry(8.2, 0.32, 6.2),
  new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.55 }),
);
stagePlate.position.set(0, -0.35, 0);
microStageGroup.add(stagePlate);

const glassSlide = new THREE.Mesh(
  new THREE.BoxGeometry(6.6, 0.14, 4.4),
  new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.45,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1.0,
  }),
);
glassSlide.position.set(0, -0.08, 0);
microStageGroup.add(glassSlide);

const coverSlip = new THREE.Mesh(
  new THREE.BoxGeometry(3.8, 0.04, 3.8),
  new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.05, transparent: true, opacity: 0.24 }),
);
coverSlip.position.set(0, 0.12, 0);
microStageGroup.add(coverSlip);

const clipMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 });
for (const side of [-1, 1]) {
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 2.2), clipMat);
  clip.position.set(side * 2.75, 0.03, 0);
  microStageGroup.add(clip);
}

const microCellsGroup = new THREE.Group();
microStageGroup.add(microCellsGroup);
const microCellGeo = new THREE.SphereGeometry(0.14, 16, 14);
let microCellMeshes = [];

const microTurretGroup = new THREE.Group();
microTurretGroup.position.set(0, 3.5, 0);
mGroup.add(microTurretGroup);
const turretDisk = new THREE.Mesh(
  new THREE.CylinderGeometry(1.7, 1.55, 0.42, 32),
  new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.72 }),
);
turretDisk.position.y = 0.85;
microTurretGroup.add(turretDisk);

const objBarrel = new THREE.Mesh(
  new THREE.CylinderGeometry(0.54, 0.42, 1.65, 28),
  new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.82 }),
);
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

// --- 1D, 2C, 2D, 3C, 3D: HIGH SCHOOL SCENES HELPERS --------------------------
let lastMitosisRenderProg = -1;
let lastProjRenderT = -1;
let lastOpticsPulseT = -1;

function getCellState() {
  return { cellType: state.cellType, progress: state.mitosisProg, basePairsCount: 4 };
}

function getPhState() {
  return {
    acidId: state.phAcid,
    indicatorId: state.phIndicator,
    acidVolMl: 25,
    acidConcM: 0.1,
    baseConcM: 0.1,
    baseAddedMl: state.phBaseMl,
    maxBaseMl: 50,
  };
}

function getGasState() {
  return {
    gasId: state.gasSpecies,
    volumeL: state.gasVolL,
    temperatureK: state.gasTempK,
    moles: state.gasMoles,
  };
}

function getProjectileState() {
  const world = GRAVITY_WORLDS[state.projWorld] || GRAVITY_WORLDS.TIERRA;
  return {
    worldId: world.id,
    gravity: world.g,
    v0: state.projV0,
    angleDeg: state.projAngleDeg,
    y0: 0,
    massKg: 1.0,
    targetDistanceM: state.projTargetM,
    targetToleranceM: 1.8,
    t: state.projT,
  };
}

function getOpticsState() {
  const m1 = OPTICAL_MEDIA[state.optM1] || OPTICAL_MEDIA.VIDRIO;
  const m2 = OPTICAL_MEDIA[state.optM2] || OPTICAL_MEDIA.AIRE;
  return {
    n1: m1.n,
    n2: m2.n,
    incidentDeg: state.optAngleDeg,
    laserNm: 532,
    pulsePhase: state.optPulsePhase,
  };
}

function rebuildCellScene() {
  lastMitosisRenderProg = state.mitosisProg;
  renderCellMitosisScene(groups['bio-cell'], getCellState());
}

function rebuildPhScene() {
  renderAcidBaseScene(groups['chem-ph'], getPhState());
}

function rebuildGasScene() {
  renderIdealGasScene(groups['chem-gas'], getGasState());
}

function rebuildProjectileScene() {
  lastProjRenderT = state.projT;
  renderProjectileScene(groups['phys-projectile'], getProjectileState());
}

function rebuildOpticsScene() {
  renderSnellOpticsScene(groups['phys-optics'], getOpticsState());
}

// --- 1E, 2E, 3E: TEXTBOOK SCENES HELPERS -------------------------------------
function getOsmosisState() {
  return {
    osmCellType: state.osmCellType,
    osmSoluteId: state.osmSoluteId,
    osmExtConcM: state.osmExtConcM,
    osmIntOsmolarityMosm: 300,
    osmTemperatureK: 310.15,
  };
}

function getStoichState() {
  return {
    stoichReactionId: state.stoichRxn,
    stoichMoles: [state.stoichM1, state.stoichM2],
  };
}

function getCircuitState() {
  return {
    circuitTopology: state.circTopo,
    circuitVoltageV: state.circVolt,
    circuitResistances: [state.circR1, state.circR2, state.circR3],
    circuitFuseA: 8.0,
    circuitSwitchClosed: state.circSwitch,
  };
}

function syncStoichSliderLabels() {
  const rxn = REACTION_PRESETS[state.stoichRxn] || REACTION_PRESETS.AGUA;
  const lblA = document.getElementById('stoich-m1-label');
  const lblB = document.getElementById('stoich-m2-label');
  if (lblA && rxn.reactants[0]) lblA.textContent = rxn.reactants[0].formula;
  if (lblB && rxn.reactants[1]) lblB.textContent = rxn.reactants[1].formula;
}

function rebuildOsmosisScene() {
  renderOsmosisScene(groups['bio-osmosis'], getOsmosisState());
}

function rebuildStoichScene() {
  syncStoichSliderLabels();
  renderStoichiometryScene(groups['chem-stoich'], getStoichState());
}

function rebuildCircuitScene() {
  renderCircuitsScene(groups['phys-circuits'], getCircuitState());
}

// --- 1F, 2F, 3F: CURRICULUM V6 SCENES HELPERS --------------------------------
function normalizeMendelGenotype(traitId, raw, role = 'p1') {
  const preset = TRAIT_PRESETS[traitId] || TRAIT_PRESETS.GUISANTE_COLOR;
  const opts =
    preset.mode === 'x_linked'
      ? role === 'p2'
        ? preset.fatherOptions
        : preset.motherOptions
      : preset.parentOptions;
  let val = String(raw || '').trim();
  if (preset.mode === 'incomplete') {
    if (val === 'BB') val = 'rr';
    else if (val === 'RB' || val === 'BR') val = 'Rr';
  }
  if (opts.includes(val)) return val;
  if (preset.mode === 'mendelian') return 'Aa';
  if (preset.mode === 'incomplete') return 'Rr';
  if (preset.mode === 'abo') return role === 'p2' ? 'IBi' : 'IAi';
  return role === 'p2' ? 'XDY' : 'XDXd';
}

function syncMendelParentSelects() {
  const preset = TRAIT_PRESETS[state.mendelTrait] || TRAIT_PRESETS.GUISANTE_COLOR;
  const p1Opts = preset.mode === 'x_linked' ? preset.motherOptions : preset.parentOptions;
  const p2Opts = preset.mode === 'x_linked' ? preset.fatherOptions : preset.parentOptions;
  state.mendelP1 = normalizeMendelGenotype(preset.id, state.mendelP1, 'p1');
  state.mendelP2 = normalizeMendelGenotype(preset.id, state.mendelP2, 'p2');

  const selP1 = document.getElementById('mendel-p1');
  const selP2 = document.getElementById('mendel-p2');
  const p1Prefix = preset.mode === 'x_linked' ? 'Madre' : 'P1';
  const p2Prefix = preset.mode === 'x_linked' ? 'Padre' : 'P2';
  if (selP1) {
    selP1.innerHTML = '';
    for (const optVal of p1Opts) {
      const opt = document.createElement('option');
      opt.value = optVal;
      opt.textContent = `${p1Prefix}: ${optVal}`;
      selP1.appendChild(opt);
    }
    selP1.value = state.mendelP1;
  }
  if (selP2) {
    selP2.innerHTML = '';
    for (const optVal of p2Opts) {
      const opt = document.createElement('option');
      opt.value = optVal;
      opt.textContent = `${p2Prefix}: ${optVal}`;
      selP2.appendChild(opt);
    }
    selP2.value = state.mendelP2;
  }
}

function getMendelState() {
  return {
    mendelTraitId: state.mendelTrait,
    mendelP1: state.mendelP1,
    mendelP2: state.mendelP2,
  };
}

function rebuildMendelScene() {
  renderMendelScene(groups['bio-mendel'], getMendelState());
}

function clampAtomCharge(symbol, rawCharge) {
  const el = ELEMENT_CATALOG[symbol] || ELEMENT_CATALOG.Na;
  const c = Math.trunc(Number(rawCharge));
  if (!Number.isFinite(c) || el.atomicNumber - c < 0) return 0;
  return Math.max(-1, Math.min(2, c));
}

function getAtomStateParams() {
  return {
    atomSymbol: state.atomSymbol,
    atomCharge: state.atomCharge,
    atomExcited: state.atomExcited,
  };
}

function rebuildAtomScene() {
  renderAtomScene(groups['chem-atomic'], getAtomStateParams());
}

function syncOscSystemControls() {
  const isSpring = state.oscSystem === 'spring';
  const kWrap = document.getElementById('osc-k-wrap');
  const lenWrap = document.getElementById('osc-len-wrap');
  if (kWrap) kWrap.classList.toggle('hidden', !isSpring);
  if (lenWrap) lenWrap.classList.toggle('hidden', isSpring);
}

function getOscStateParams() {
  return {
    oscSystem: state.oscSystem,
    oscWorld: state.oscWorld,
    oscMassKg: state.oscMassKg,
    oscSpringK: state.oscSpringK,
    oscLengthM: state.oscLengthM,
    oscDamping: state.oscDamping,
    oscTimeS: state.oscTimeS,
  };
}

function rebuildOscScene() {
  syncOscSystemControls();
  renderOscillatorScene(groups['phys-energy'], getOscStateParams());
}

// --- 2A: VSEPR ---------------------------------------------------------------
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

// --- 2B: KINETICS & CATALYSIS ------------------------------------------------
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

// --- 3A: WAVES ---------------------------------------------------------------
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

// --- 3B: KEPLER ORBITS -------------------------------------------------------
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

// --- LIVE 2D PLOTS (1B OSCILLOSCOPE + 2B ACTIVATION ENERGY) ------------------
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

// --- MISSIONS & PEDAGOGY -----------------------------------------------------
function buildMissionSnapshot(expId) {
  if (expId === 'bio-dna') {
    const normProg = dnaPairs.length > 0 ? Math.min(1, state.dnaProg / dnaPairs.length) : 0;
    return { dnaMutIdx: state.dnaMutIdx, dnaProg: normProg };
  }
  if (expId === 'bio-neuron') {
    return { impulseActive: state.impulseActive, demyelinated: state.demyelinated };
  }
  if (expId === 'bio-microscopy') {
    return { microObj: state.microObj, cellCount: state.microSeg ? state.microSeg.count : 0 };
  }
  if (expId === 'bio-cell') {
    const ms = computeMitosisState(state.mitosisProg, 4);
    return { mitosisStageId: ms.stageId, cellType: state.cellType, mitosisProgress: state.mitosisProg };
  }
  if (expId === 'chem-vsepr') {
    return { molId: state.molId, chemTempK: state.chemTempK };
  }
  if (expId === 'chem-kinetics') {
    return { catalyzed: state.catalyzed, kinTempK: state.kinTempK };
  }
  if (expId === 'chem-ph') {
    const pt = computeTitrationPoint(getPhState());
    return { ph: pt.ph, baseAddedMl: state.phBaseMl };
  }
  if (expId === 'chem-gas') {
    const gas = computeIdealGasState(getGasState());
    return { pressureAtm: gas.pressureAtm };
  }
  if (expId === 'phys-waves') {
    return { phaseRad: state.waveParams.phaseOffset };
  }
  if (expId === 'phys-kepler') {
    const om = orbitalMetrics(state.keplerGm, 6.0, state.keplerV0);
    const el = orbitalElements3D({ x: 6.0, y: 0, z: 0 }, { x: 0, y: 0, z: state.keplerV0 }, state.keplerGm);
    return { regime: om.regime, eccentricity: el.eccentricity };
  }
  if (expId === 'phys-projectile') {
    const pm = computeProjectileMetrics(getProjectileState());
    return { hitsTarget: pm.hitsTarget };
  }
  if (expId === 'phys-optics') {
    const snell = computeSnellRefraction(getOpticsState());
    return { totalInternalReflection: snell.totalInternalReflection };
  }
  if (expId === 'bio-osmosis') {
    const osm = computeOsmosisState({
      cellType: state.osmCellType,
      soluteId: state.osmSoluteId,
      extConcentrationM: state.osmExtConcM,
    });
    return {
      cellType: osm.cellType,
      cellularState: osm.cellState,
      tonicity: osm.tonicity,
      interacted: state.osmInteracted,
    };
  }
  if (expId === 'chem-stoich') {
    const res = computeLimitingReactant({
      reactionId: state.stoichRxn,
      reactantMoles: [state.stoichM1, state.stoichM2],
    });
    const productMolesFormed = res.productsFormed.reduce((acc, p) => acc + p.molesFormed, 0);
    return { isBalanced: true, productMolesFormed };
  }
  if (expId === 'phys-circuits') {
    const circ = computeCircuitState({
      topology: state.circTopo,
      voltageV: state.circVolt,
      resistancesOhm: [state.circR1, state.circR2, state.circR3],
      fuseLimitA: 8.0,
      switchClosed: state.circSwitch,
    });
    return {
      topology: circ.topology,
      switchClosed: circ.switchClosed,
      fuseBlown: circ.fuseBlown,
      totalPowerW: circ.totalPowerW,
    };
  }
  if (expId === 'bio-mendel') {
    const cross = computeMendelCross({
      traitId: state.mendelTrait,
      parent1: state.mendelP1,
      parent2: state.mendelP2,
    });
    return {
      interacted: state.mendelInteracted,
      traitId: cross.traitId,
      hasRecessiveOffspring: cross.affectedPct > 0,
    };
  }
  if (expId === 'chem-atomic') {
    const atom = computeAtomState({
      symbol: state.atomSymbol,
      charge: state.atomCharge,
      excited: state.atomExcited,
    });
    return {
      excited: atom.excited,
      photonWavelengthNm: atom.photonWavelengthNm,
    };
  }
  if (expId === 'phys-energy') {
    const osc = computeOscillatorState({
      system: state.oscSystem,
      massKg: state.oscMassKg,
      springKNm: state.oscSpringK,
      lengthM: state.oscLengthM,
      amplitudeM: 0.65,
      dampingRatio: state.oscDamping,
      worldId: state.oscWorld,
      timeS: state.oscTimeS,
    });
    return {
      interacted: state.oscInteracted,
      system: osc.system,
      worldId: osc.worldId,
      totalInitialEnergyJ: osc.totalInitialEnergyJ,
    };
  }
  return {};
}

function buildTutorSnapshot(expId) {
  if (expId === 'bio-dna') {
    const seq = state.dnaSeq || '';
    const gcCount = (seq.match(/[GC]/gi) || []).length;
    const gcContentPct = seq.length > 0 ? (gcCount / seq.length) * 100 : 50;
    const normProg = dnaPairs.length > 0 ? Math.min(1, state.dnaProg / dnaPairs.length) : 0;
    return {
      dnaLengthBp: seq.length,
      gcContentPct,
      showRna: state.dnaTranscribing,
      transcriptionProgress: normProg,
      mutationType: state.dnaMutIdx >= 0 ? 'silent' : null,
    };
  }
  if (expId === 'bio-neuron') {
    const m = conductionMetrics(state.demyelinated);
    return {
      demyelinated: state.demyelinated,
      myelinated: !state.demyelinated,
      conductionSpeedMs: m.speedMs,
      velocityMs: m.speedMs,
      fired: state.impulseActive,
      voltageMv: state.impulseActive ? 40 : -70,
    };
  }
  if (expId === 'bio-microscopy') {
    const obj = OBJECTIVE_PRESETS[state.microObj] || OBJECTIVE_PRESETS['40x'];
    const fluor = FLUOROPHORE_PRESETS[state.microFluor] || FLUOROPHORE_PRESETS.GFP;
    return {
      microObj: state.microObj,
      objective: state.microObj,
      magnification: obj.magnification,
      na: obj.na,
      wavelengthNm: fluor.wavelengthNm,
      focusZ: state.microFocusUm,
      oilImmersion: state.microObj === '100x-oil',
    };
  }
  if (expId === 'bio-cell') {
    const ms = computeMitosisState(state.mitosisProg, 4);
    return {
      cellType: state.cellType,
      mitosisStageId: ms.stageId,
      phase: ms.stageId,
      mitosisProgress: state.mitosisProg,
    };
  }
  if (expId === 'bio-osmosis') {
    const osm = computeOsmosisState({
      cellType: state.osmCellType,
      soluteId: state.osmSoluteId,
      extConcentrationM: state.osmExtConcM,
    });
    return {
      cellType: osm.cellType,
      tonicity: osm.tonicity,
      externalOsmolarity: osm.extOsmolarityMosm,
      internalOsmolarity: osm.intOsmolarityMosm,
      rbcLysis: osm.cellState === 'LISIS_HEMOLISIS',
      cInM: osm.intOsmolarityMosm / 1000,
      cOutM: osm.extOsmolarityMosm / 1000,
      tempK: osm.temperatureK,
    };
  }
  if (expId === 'chem-vsepr') {
    return { molId: state.molId, temperatureK: state.chemTempK, tempK: state.chemTempK };
  }
  if (expId === 'chem-kinetics') {
    return {
      catalyst: state.catalyzed,
      temperatureK: state.kinTempK,
      tempK: state.kinTempK,
      ea: activationBarrierKj(state.catalyzed),
    };
  }
  if (expId === 'chem-ph') {
    const pt = computeTitrationPoint(getPhState());
    return {
      acidId: pt.acidId,
      ph: pt.ph,
      nearEquivalence: pt.nearEquivalence,
      addedMl: pt.baseAddedMl,
      equivalenceMl: pt.equivalenceVolMl,
      concentrationM: 0.1,
    };
  }
  if (expId === 'chem-gas') {
    const gas = computeIdealGasState(getGasState());
    return {
      gasId: gas.gasId,
      pressureAtm: gas.pressureAtm,
      volumeL: gas.volumeL,
      tempK: gas.temperatureK,
      temperatureK: gas.temperatureK,
      temperatureC: gas.temperatureC,
      moles: gas.moles,
    };
  }
  if (expId === 'chem-stoich') {
    return {
      reactionId: state.stoichRxn,
      molesH2: state.stoichM1,
      molesO2: state.stoichM2,
      reactantA: state.stoichM1,
      reactantB: state.stoichM2,
    };
  }
  if (expId === 'phys-waves') {
    return {
      speedMs: state.waveParams.waveSpeedMs,
      freqHz: state.waveParams.frequency,
      phaseRad: state.waveParams.phaseOffset,
    };
  }
  if (expId === 'phys-kepler') {
    const om = orbitalMetrics(state.keplerGm, 6.0, state.keplerV0);
    const el = orbitalElements3D({ x: 6.0, y: 0, z: 0 }, { x: 0, y: 0, z: state.keplerV0 }, state.keplerGm);
    return {
      regime: om.regime,
      eccentricity: el.eccentricity,
      velocityMs: state.keplerV0 * 3000,
    };
  }
  if (expId === 'phys-projectile') {
    return {
      v0Ms: state.projV0,
      angleDeg: state.projAngleDeg,
      massKg: 1.0,
    };
  }
  if (expId === 'phys-optics') {
    const os = getOpticsState();
    return {
      n1: os.n1,
      n2: os.n2,
      theta1Deg: os.incidentDeg,
    };
  }
  if (expId === 'phys-circuits') {
    const circ = computeCircuitState({
      topology: state.circTopo,
      voltageV: state.circVolt,
      resistancesOhm: [state.circR1, state.circR2, state.circR3],
      fuseLimitA: 8.0,
      switchClosed: state.circSwitch,
    });
    return {
      topology: state.circTopo,
      voltageV: state.circVolt,
      r1Ohm: state.circR1,
      r2Ohm: state.circR2,
      r3Ohm: state.circR3,
      resistancesOhm: [state.circR1, state.circR2, state.circR3],
      switchClosed: circ.switchClosed,
      fuseBlown: circ.fuseBlown,
      totalCurrentA: circ.totalCurrentA,
    };
  }
  if (expId === 'bio-mendel') {
    return {
      traitId: state.mendelTrait,
      parent1: state.mendelP1,
      parent2: state.mendelP2,
    };
  }
  if (expId === 'chem-atomic') {
    const atom = computeAtomState({
      symbol: state.atomSymbol,
      charge: state.atomCharge,
      excited: state.atomExcited,
    });
    const el = ELEMENT_CATALOG[atom.symbol];
    return {
      symbol: atom.symbol,
      protons: atom.protons,
      neutrons: atom.neutrons,
      electrons: atom.electrons,
      charge: atom.charge,
      excited: atom.excited,
      wavelengthNm: atom.photonWavelengthNm ?? el?.flameTest?.wavelengthNm ?? 589,
    };
  }
  if (expId === 'phys-energy') {
    const world = OSCILLATOR_WORLDS[state.oscWorld] || OSCILLATOR_WORLDS.TIERRA;
    return {
      system: state.oscSystem,
      massKg: state.oscMassKg,
      springK: state.oscSpringK,
      lengthM: state.oscLengthM,
      amplitudeM: 0.65,
      dampingRatio: state.oscDamping,
      worldId: world.id,
      gravityMs2: world.gMs2,
    };
  }
  return {};
}

function renderTextbookTutor(expId) {
  const insight = getTextbookTutorInsight(expId, buildTutorSnapshot(expId));
  if (insight.trap && trapMythEl && trapTruthEl && trapSourceEl) {
    trapMythEl.textContent = insight.trap.mythEs;
    trapTruthEl.textContent = insight.trap.truthEs;
    trapSourceEl.textContent = `Fuente: ${insight.trap.bookSourceEs}`;
  }
  if (insight.workedProblem && workedTitleEl && workedStatementEl && workedStepsEl && workedAnswerEl) {
    workedTitleEl.textContent = insight.workedProblem.titleEs;
    workedStatementEl.textContent = insight.workedProblem.problemStatementEs;
    workedStepsEl.innerHTML = '';
    for (const stepText of insight.workedProblem.stepsEs) {
      const li = document.createElement('li');
      li.textContent = stepText;
      workedStepsEl.appendChild(li);
    }
    workedAnswerEl.textContent = `Respuesta: ${insight.workedProblem.finalAnswerEs}`;
  }
}

function renderBookCases(expId) {
  if (!bookCasesButtonsEl || !bookCaseNarrativeEl) return;
  const cases = getBookCasesForModule(expId);
  bookCasesButtonsEl.innerHTML = '';
  let activeCase = null;

  for (const item of cases) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-accent case-btn';
    btn.textContent = item.shortLabelEs;
    const isActive = state.activeCaseId === item.id;
    btn.dataset.caseId = item.id;
    btn.dataset.active = String(isActive);
    if (isActive) activeCase = item;
    btn.addEventListener('click', () => applyBookCase(item));
    bookCasesButtonsEl.appendChild(btn);
  }

  if (activeCase) {
    bookCaseNarrativeEl.innerHTML = '';
    const titleEl = document.createElement('strong');
    titleEl.className = 'case-narrative-title';
    titleEl.textContent = activeCase.titleEs;
    const bodyText = document.createTextNode(activeCase.narrativeEs);
    const sourceEl = document.createElement('span');
    sourceEl.className = 'case-narrative-source';
    sourceEl.textContent = `Fuente: ${activeCase.bookSourceEs}`;
    bookCaseNarrativeEl.append(titleEl, bodyText, sourceEl);
    bookCaseNarrativeEl.classList.remove('hidden');
  } else {
    bookCaseNarrativeEl.textContent = '';
    bookCaseNarrativeEl.classList.add('hidden');
  }
}

function renderConceptBridge(expId) {
  const bridge = getConceptBridge(expId);
  if (bridge && bridgeTitleEl && bridgeInsightEl && bridgeJumpBtn) {
    bridgeTitleEl.textContent = bridge.bridgeTitleEs;
    bridgeInsightEl.textContent = bridge.bridgeInsightEs;
    bridgeJumpBtn.textContent = `Saltar a ${bridge.connectedLabelEs} ->`;
    bridgeJumpBtn.dataset.targetModule = bridge.connectedModuleId;
    bridgeJumpBtn.classList.remove('hidden');
  } else if (bridgeJumpBtn) {
    bridgeJumpBtn.classList.add('hidden');
  }

  if (!moduleGlossaryEl) return;
  const terms = getGlossaryForModule(expId);
  moduleGlossaryEl.innerHTML = '';
  for (const entry of terms) {
    const chip = document.createElement('div');
    chip.className = 'glossary-chip';
    const head = document.createElement('div');
    head.className = 'glossary-chip-head';
    const termSpan = document.createElement('span');
    termSpan.className = 'glossary-term';
    termSpan.textContent = entry.termEs;
    const unitSpan = document.createElement('span');
    unitSpan.className = 'glossary-unit';
    unitSpan.textContent = entry.siUnitOrSymbol;
    head.append(termSpan, unitSpan);
    const defP = document.createElement('p');
    defP.className = 'glossary-def';
    defP.textContent = entry.plainDefinitionEs;
    chip.append(head, defP);
    moduleGlossaryEl.appendChild(chip);
  }
}

function renderHomeLab(expId) {
  const lab = getHomeLabExperiment(expId);
  if (!lab || !homeLabTitleEl || !homeLabMaterialsEl || !homeLabStepsEl || !homeLabObsEl || !homeLabSafetyEl) {
    return;
  }
  if (homeLabDetailsEl) {
    homeLabDetailsEl.open = false;
  }
  homeLabTitleEl.textContent = `${lab.titleEs} (~${lab.durationMin} min)`;
  homeLabMaterialsEl.innerHTML = '';
  for (const mat of lab.materialsEs) {
    const li = document.createElement('li');
    li.textContent = mat;
    homeLabMaterialsEl.appendChild(li);
  }
  homeLabStepsEl.innerHTML = '';
  for (const step of lab.stepsEs) {
    const li = document.createElement('li');
    li.textContent = step;
    homeLabStepsEl.appendChild(li);
  }
  homeLabObsEl.textContent = lab.observationEs;
  homeLabSafetyEl.textContent = `Seguridad: ${lab.safetyEs}`;
}

function renderExamTrainer(expId = state.exp) {
  if (!examMasteryBadge || !examLevelTabsEl || !examPromptEl || !examOptionsEl || !examFeedbackEl) {
    return;
  }
  const questions = getExamQuestionsForModule(expId);
  const masteredCount = passedExamQuestions.size;
  examMasteryBadge.textContent = `Dominio ${masteredCount}/${TOTAL_EXAM_QUESTIONS}`;
  examMasteryBadge.dataset.done = String(masteredCount >= TOTAL_EXAM_QUESTIONS);

  if (questions.length === 0) {
    examLevelTabsEl.innerHTML = '';
    examPromptEl.textContent = '';
    examOptionsEl.innerHTML = '';
    examFeedbackEl.textContent = '';
    if (examDemo3dBtn) examDemo3dBtn.classList.add('hidden');
    return;
  }

  const levelIdx = Math.max(0, Math.min(questions.length - 1, (state.examLevel || 1) - 1));
  const activeQ = questions[levelIdx];
  const shortLabels = ['N1 Visual', 'N2 Cálculo', 'N3 Olimpiada'];

  examLevelTabsEl.innerHTML = '';
  questions.forEach((q, idx) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.role = 'tab';
    tab.className = 'exam-lvl-btn';
    const passed = passedExamQuestions.has(q.id);
    tab.dataset.passed = String(passed);
    tab.setAttribute('aria-selected', String(idx === levelIdx));
    tab.textContent = `${shortLabels[idx] || `N${q.level}`}${passed ? ' ✓' : ''}`;
    tab.addEventListener('click', () => {
      state.examLevel = q.level;
      renderExamTrainer(expId);
    });
    examLevelTabsEl.appendChild(tab);
  });

  examPromptEl.textContent = activeQ.promptEs;
  examFeedbackEl.textContent = passedExamQuestions.has(activeQ.id)
    ? `Superado ✓ · Fuente: ${activeQ.bookSourceEs}`
    : '';
  examOptionsEl.innerHTML = '';

  activeQ.optionsEs.forEach((optText, optIdx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-btn';
    btn.textContent = optText;
    btn.addEventListener('click', () => {
      examOptionsEl.querySelectorAll('.quiz-btn').forEach((b) => b.classList.remove('correct', 'wrong'));
      const res = gradeExamAttempt(activeQ.id, optIdx);
      btn.classList.add(res.correct ? 'correct' : 'wrong');
      examFeedbackEl.textContent = `${res.feedbackEs} (${activeQ.bookSourceEs})`;
      if (res.correct && !passedExamQuestions.has(activeQ.id)) {
        passedExamQuestions.add(activeQ.id);
        saveExamMastery(passedExamQuestions);
        examMasteryBadge.textContent = `Dominio ${passedExamQuestions.size}/${TOTAL_EXAM_QUESTIONS}`;
        examMasteryBadge.dataset.done = String(passedExamQuestions.size >= TOTAL_EXAM_QUESTIONS);
        const tabs = examLevelTabsEl.querySelectorAll('.exam-lvl-btn');
        if (tabs[levelIdx]) {
          tabs[levelIdx].dataset.passed = 'true';
          tabs[levelIdx].textContent = `${shortLabels[levelIdx] || `N${activeQ.level}`} ✓`;
        }
      }
    });
    examOptionsEl.appendChild(btn);
  });

  if (examDemo3dBtn) {
    examDemo3dBtn.classList.remove('hidden');
    examDemo3dBtn.dataset.questionId = activeQ.id;
  }
}

function applyModuleParams(expId, p) {
  if (!expId || !p || typeof p !== 'object') return;

  if (state.exp !== expId && MODULE_DISCIPLINE_MAP[expId]) {
    selectDiscipline(MODULE_DISCIPLINE_MAP[expId], expId);
  }

  if (expId === 'bio-dna') {
    const preset = getGenePreset(p.gene || state.geneId);
    state.geneId = preset.id;
    state.dnaSeq = preset.sequence;
    document.getElementById('dna-gene').value = preset.id;
    if (p.mutate) {
      const res = applyPointMutation(state.dnaSeq, 4);
      state.dnaSeq = res.mutatedSequence;
      state.dnaMutIdx = res.index;
    } else {
      state.dnaMutIdx = -1;
    }
    state.dnaTranscribing = Boolean(p.transcribe);
    state.dnaProg = 0;
    document.getElementById('dna-transcribe').dataset.active = String(state.dnaTranscribing);
    rebuildDna();
  } else if (expId === 'bio-neuron') {
    state.demyelinated = Boolean(p.demyelin);
    const btn = document.getElementById('neuron-demyelin');
    btn.dataset.active = String(state.demyelinated);
    btn.textContent = state.demyelinated ? 'Restaurar Mielina' : 'Simular Desmielinización';
    if (p.fire) {
      state.impulseActive = true;
      state.impulseT = 0;
      state.synapseProg = 0;
    }
  } else if (expId === 'bio-microscopy') {
    if (p.obj && OBJECTIVE_PRESETS[p.obj]) {
      state.microObj = p.obj;
      document.getElementById('micro-obj').value = p.obj;
    }
    if (p.fluor && FLUOROPHORE_PRESETS[p.fluor]) {
      state.microFluor = p.fluor;
      document.getElementById('micro-fluor').value = p.fluor;
    }
    if (p.focus !== undefined && Number.isFinite(Number(p.focus))) {
      state.microFocusUm = Math.max(-5, Math.min(5, Number(p.focus)));
      document.getElementById('micro-focus').value = String(state.microFocusUm);
      document.getElementById('micro-focus-val').textContent = `${state.microFocusUm.toFixed(1)} µm`;
    }
    recomputeMicroscopy();
  } else if (expId === 'bio-cell') {
    state.cellType = p.cell === CELL_TYPES.VEGETAL ? CELL_TYPES.VEGETAL : CELL_TYPES.ANIMAL;
    document.getElementById('cell-type').value = state.cellType;
    if (p.prog !== undefined && Number.isFinite(Number(p.prog))) {
      state.mitosisProg = Math.max(0, Math.min(1, Number(p.prog)));
    }
    state.mitosisPlaying = false;
    const playBtn = document.getElementById('mitosis-play');
    playBtn.dataset.active = 'false';
    playBtn.textContent = 'Animar Mitosis';
    document.getElementById('mitosis-prog').value = String(state.mitosisProg);
    document.getElementById('mitosis-prog-val').textContent = `${Math.round(state.mitosisProg * 100)}%`;
    rebuildCellScene();
  } else if (expId === 'bio-osmosis') {
    if (p.cell && OSMOSIS_CELL_PRESETS[p.cell]) {
      state.osmCellType = p.cell;
      document.getElementById('osm-cell').value = p.cell;
    }
    if (p.sol && SOLUTE_PRESETS[p.sol]) {
      state.osmSoluteId = p.sol;
      document.getElementById('osm-solute').value = p.sol;
    }
    if (p.conc !== undefined && Number.isFinite(Number(p.conc))) {
      state.osmExtConcM = Math.max(0.02, Math.min(0.45, Number(p.conc)));
      document.getElementById('osm-conc').value = String(state.osmExtConcM);
      document.getElementById('osm-conc-val').textContent = `${state.osmExtConcM.toFixed(2)} M`;
    }
    state.osmInteracted = true;
    rebuildOsmosisScene();
  } else if (expId === 'chem-vsepr') {
    if (p.mol) {
      const mol = getMolecule(p.mol);
      state.molId = mol.id;
      document.querySelectorAll('.mol-btn').forEach((b) => {
        const isTarget = b.dataset.mol === mol.id;
        b.classList.toggle('btn-solid', isTarget);
        b.classList.toggle('btn-quiet', !isTarget);
      });
    }
    if (p.temp !== undefined && Number.isFinite(Number(p.temp))) {
      state.chemTempK = Math.max(100, Math.min(800, Number(p.temp)));
      document.getElementById('chem-temp').value = String(state.chemTempK);
      document.getElementById('chem-temp-val').textContent = `${state.chemTempK} K`;
    }
    rebuildVsepr(state.molId);
  } else if (expId === 'chem-kinetics') {
    if (p.temp !== undefined && Number.isFinite(Number(p.temp))) {
      state.kinTempK = Math.max(250, Math.min(600, Number(p.temp)));
      document.getElementById('kin-temp').value = String(state.kinTempK);
      document.getElementById('kin-temp-val').textContent = `${state.kinTempK} K`;
    }
    state.catalyzed = Boolean(p.cat);
    document.getElementById('kin-catalyst').dataset.active = String(state.catalyzed);
    catalystRing.visible = state.catalyzed;
    resetKinetics();
  } else if (expId === 'chem-ph') {
    if (p.acid && ACID_PRESETS[p.acid]) {
      state.phAcid = p.acid;
      document.getElementById('ph-acid').value = p.acid;
    }
    if (p.ind && INDICATORS[p.ind]) {
      state.phIndicator = p.ind;
      document.getElementById('ph-indicator').value = p.ind;
    }
    if (p.ml !== undefined && Number.isFinite(Number(p.ml))) {
      state.phBaseMl = Math.max(0, Math.min(50, Number(p.ml)));
      document.getElementById('ph-base-ml').value = String(state.phBaseMl);
      document.getElementById('ph-base-ml-val').textContent = `${state.phBaseMl.toFixed(1)} mL`;
    }
    rebuildPhScene();
  } else if (expId === 'chem-gas') {
    if (p.gas && GAS_SPECIES[p.gas]) {
      state.gasSpecies = p.gas;
      document.getElementById('gas-species').value = p.gas;
    }
    if (p.vol !== undefined && Number.isFinite(Number(p.vol))) {
      state.gasVolL = Math.max(6, Math.min(45, Number(p.vol)));
      document.getElementById('gas-vol').value = String(state.gasVolL);
      document.getElementById('gas-vol-val').textContent = `${state.gasVolL.toFixed(1)} L`;
    }
    if (p.temp !== undefined && Number.isFinite(Number(p.temp))) {
      state.gasTempK = Math.max(180, Math.min(650, Number(p.temp)));
      document.getElementById('gas-temp').value = String(state.gasTempK);
      document.getElementById('gas-temp-val').textContent = `${state.gasTempK} K`;
    }
    if (p.moles !== undefined && Number.isFinite(Number(p.moles))) {
      state.gasMoles = Math.max(0.4, Math.min(2.5, Number(p.moles)));
      document.getElementById('gas-moles').value = String(state.gasMoles);
      document.getElementById('gas-moles-val').textContent = `${state.gasMoles.toFixed(1)} mol`;
    }
    rebuildGasScene();
  } else if (expId === 'chem-stoich') {
    if (p.rxn && REACTION_PRESETS[p.rxn]) {
      state.stoichRxn = p.rxn;
      document.getElementById('stoich-rxn').value = p.rxn;
    }
    if (p.m1 !== undefined && Number.isFinite(Number(p.m1))) {
      state.stoichM1 = Math.max(0.5, Math.min(6.0, Number(p.m1)));
      document.getElementById('stoich-m1').value = String(state.stoichM1);
      document.getElementById('stoich-m1-val').textContent = `${state.stoichM1.toFixed(2)} mol`;
    }
    if (p.m2 !== undefined && Number.isFinite(Number(p.m2))) {
      state.stoichM2 = Math.max(0.5, Math.min(6.0, Number(p.m2)));
      document.getElementById('stoich-m2').value = String(state.stoichM2);
      document.getElementById('stoich-m2-val').textContent = `${state.stoichM2.toFixed(2)} mol`;
    }
    rebuildStoichScene();
  } else if (expId === 'phys-waves') {
    if (p.freq !== undefined && Number.isFinite(Number(p.freq))) {
      state.waveParams.frequency = Math.max(0.8, Math.min(2.8, Number(p.freq)));
      document.getElementById('phys-freq').value = String(state.waveParams.frequency);
      document.getElementById('phys-freq-val').textContent = `${state.waveParams.frequency.toFixed(1)} Hz`;
    }
    if (p.amp !== undefined && Number.isFinite(Number(p.amp))) {
      state.waveParams.amplitude = Math.max(0.3, Math.min(1.5, Number(p.amp)));
      document.getElementById('phys-amp').value = String(state.waveParams.amplitude);
      document.getElementById('phys-amp-val').textContent = state.waveParams.amplitude.toFixed(2);
    }
    if (p.phase !== undefined && Number.isFinite(Number(p.phase))) {
      state.waveParams.phaseOffset = Math.max(0, Math.min(Math.PI, Number(p.phase)));
      document.getElementById('phys-phase').value = String(state.waveParams.phaseOffset);
      document.getElementById('phys-phase-val').textContent = `${Math.round((state.waveParams.phaseOffset * 180) / Math.PI)}°`;
    }
    if (p.sep !== undefined && Number.isFinite(Number(p.sep))) {
      state.waveParams.sourceSeparation = Math.max(1.5, Math.min(7.0, Number(p.sep)));
      document.getElementById('phys-sep').value = String(state.waveParams.sourceSeparation);
      document.getElementById('phys-sep-val').textContent = `${state.waveParams.sourceSeparation.toFixed(1)} m`;
    }
  } else if (expId === 'phys-kepler') {
    if (p.gm !== undefined && Number.isFinite(Number(p.gm))) {
      state.keplerGm = Math.max(15, Math.min(60, Number(p.gm)));
      document.getElementById('kep-mass').value = String(state.keplerGm);
      document.getElementById('kep-mass-val').textContent = String(state.keplerGm);
    }
    if (p.v0 !== undefined && Number.isFinite(Number(p.v0))) {
      state.keplerV0 = Math.max(1.2, Math.min(4.4, Number(p.v0)));
      document.getElementById('kep-vel').value = String(state.keplerV0);
      document.getElementById('kep-vel-val').textContent = state.keplerV0.toFixed(2);
    }
    launchKepler();
  } else if (expId === 'phys-projectile') {
    if (p.world && GRAVITY_WORLDS[p.world]) {
      state.projWorld = p.world;
      document.getElementById('proj-world').value = p.world;
    }
    if (p.v0 !== undefined && Number.isFinite(Number(p.v0))) {
      state.projV0 = Math.max(8, Math.min(30, Number(p.v0)));
      document.getElementById('proj-v0').value = String(state.projV0);
      document.getElementById('proj-v0-val').textContent = `${state.projV0.toFixed(1)} m/s`;
    }
    if (p.ang !== undefined && Number.isFinite(Number(p.ang))) {
      state.projAngleDeg = Math.max(15, Math.min(80, Number(p.ang)));
      document.getElementById('proj-angle').value = String(state.projAngleDeg);
      document.getElementById('proj-angle-val').textContent = `${state.projAngleDeg}°`;
    }
    if (p.target !== undefined && Number.isFinite(Number(p.target))) {
      state.projTargetM = Math.max(12, Math.min(45, Number(p.target)));
      document.getElementById('proj-target').value = String(state.projTargetM);
      document.getElementById('proj-target-val').textContent = `${state.projTargetM} m`;
    }
    state.projT = 0;
    state.projPlaying = true;
    lastProjRenderT = -1;
    rebuildProjectileScene();
  } else if (expId === 'phys-optics') {
    if (p.m1 && OPTICAL_MEDIA[p.m1]) {
      state.optM1 = p.m1;
      document.getElementById('opt-m1').value = p.m1;
    }
    if (p.m2 && OPTICAL_MEDIA[p.m2]) {
      state.optM2 = p.m2;
      document.getElementById('opt-m2').value = p.m2;
    }
    if (p.ang !== undefined && Number.isFinite(Number(p.ang))) {
      state.optAngleDeg = Math.max(0, Math.min(80, Number(p.ang)));
      document.getElementById('opt-angle').value = String(state.optAngleDeg);
      document.getElementById('opt-angle-val').textContent = `${state.optAngleDeg}°`;
    }
    rebuildOpticsScene();
  } else if (expId === 'phys-circuits') {
    if (p.topo && validCircTopos.has(p.topo)) {
      state.circTopo = p.topo;
      document.getElementById('circ-topo').value = p.topo;
    }
    if (p.v !== undefined && Number.isFinite(Number(p.v))) {
      state.circVolt = Math.max(3, Math.min(24, Number(p.v)));
      document.getElementById('circ-volt').value = String(state.circVolt);
      document.getElementById('circ-volt-val').textContent = `${state.circVolt} V`;
    }
    if (p.r1 !== undefined && Number.isFinite(Number(p.r1))) {
      state.circR1 = Math.max(2, Math.min(24, Number(p.r1)));
      document.getElementById('circ-r1').value = String(state.circR1);
      document.getElementById('circ-r1-val').textContent = `${state.circR1} Ω`;
    }
    if (p.r2 !== undefined && Number.isFinite(Number(p.r2))) {
      state.circR2 = Math.max(2, Math.min(24, Number(p.r2)));
      document.getElementById('circ-r2').value = String(state.circR2);
      document.getElementById('circ-r2-val').textContent = `${state.circR2} Ω`;
    }
    state.circSwitch = Boolean(p.sw);
    const swBtn = document.getElementById('circ-switch');
    swBtn.dataset.active = String(state.circSwitch);
    swBtn.textContent = state.circSwitch ? 'Interruptor: ON' : 'Interruptor: OFF';
    rebuildCircuitScene();
  } else if (expId === 'bio-mendel') {
    if (p.trait && TRAIT_PRESETS[p.trait]) {
      state.mendelTrait = p.trait;
      document.getElementById('mendel-trait').value = p.trait;
    }
    if (p.p1 !== undefined) state.mendelP1 = String(p.p1);
    if (p.p2 !== undefined) state.mendelP2 = String(p.p2);
    syncMendelParentSelects();
    state.mendelInteracted = true;
    rebuildMendelScene();
  } else if (expId === 'chem-atomic') {
    const rawElem = p.elem ?? p.symbol;
    if (rawElem && ELEMENT_CATALOG[rawElem]) {
      state.atomSymbol = rawElem;
      document.getElementById('atom-elem').value = rawElem;
    }
    if (p.charge !== undefined) {
      state.atomCharge = clampAtomCharge(state.atomSymbol, p.charge);
    } else {
      state.atomCharge = clampAtomCharge(state.atomSymbol, state.atomCharge);
    }
    document.getElementById('atom-charge').value = String(state.atomCharge);
    if (p.excited !== undefined) {
      state.atomExcited = Boolean(p.excited);
    }
    const exBtn = document.getElementById('atom-excite');
    exBtn.dataset.active = String(state.atomExcited);
    exBtn.textContent = state.atomExcited ? 'Llama / Excitación: ON' : 'Llama / Excitación: OFF';
    rebuildAtomScene();
  } else if (expId === 'phys-energy') {
    const rawSys = p.sys ?? p.system;
    if (rawSys === 'spring' || rawSys === 'pendulum') {
      state.oscSystem = rawSys;
      document.getElementById('osc-system').value = rawSys;
    }
    if (p.world && OSCILLATOR_WORLDS[p.world]) {
      state.oscWorld = p.world;
      document.getElementById('osc-world').value = p.world;
    }
    if (p.mass !== undefined && Number.isFinite(Number(p.mass))) {
      state.oscMassKg = Math.max(0.5, Math.min(4.0, Number(p.mass)));
      document.getElementById('osc-mass').value = String(state.oscMassKg);
      document.getElementById('osc-mass-val').textContent = `${state.oscMassKg.toFixed(1)} kg`;
    }
    if (p.k !== undefined && Number.isFinite(Number(p.k))) {
      state.oscSpringK = Math.max(10, Math.min(50, Number(p.k)));
      document.getElementById('osc-k').value = String(state.oscSpringK);
      document.getElementById('osc-k-val').textContent = `${Math.round(state.oscSpringK)} N/m`;
    }
    if (p.len !== undefined && Number.isFinite(Number(p.len))) {
      state.oscLengthM = Math.max(0.6, Math.min(2.6, Number(p.len)));
      document.getElementById('osc-len').value = String(state.oscLengthM);
      document.getElementById('osc-len-val').textContent = `${state.oscLengthM.toFixed(1)} m`;
    }
    if (p.damp !== undefined && Number.isFinite(Number(p.damp))) {
      state.oscDamping = Math.max(0, Math.min(0.2, Number(p.damp)));
      document.getElementById('osc-damp').value = String(state.oscDamping);
      document.getElementById('osc-damp-val').textContent = state.oscDamping.toFixed(2);
    }
    state.oscTimeS = 0;
    state.oscInteracted = true;
    rebuildOscScene();
  }
}

function applyBookCase(caseItem) {
  if (!caseItem || !caseItem.params) return;
  applyModuleParams(caseItem.moduleId, caseItem.params);
  state.activeCaseId = caseItem.id;
  renderBookCases(caseItem.moduleId);
  syncPanel(true);
}

function updateMissionUi(expId = state.exp, justUnlocked = false) {
  const guide = BACHILLERATO_GUIDES[expId];
  const done = completedMissions.has(expId);
  const count = completedMissions.size;

  missionProgressPill.textContent = `Misiones ${count}/${TOTAL_MODULES}`;
  missionProgressPill.dataset.complete = String(count >= TOTAL_MODULES);
  if (justUnlocked) {
    missionProgressPill.classList.add('just-unlocked');
    setTimeout(() => missionProgressPill.classList.remove('just-unlocked'), 1100);
  }

  if (guide) {
    missionTitleEl.textContent = guide.mission.titleEs;
    missionGoalEl.textContent = guide.mission.goalEs;
    missionHintEl.textContent = done
      ? `Insignia desbloqueada: ${guide.mission.badgeEs}.`
      : `Pista: ${guide.mission.hintEs}`;
    everydayAnalogyEl.textContent = guide.everydayAnalogyEs;
    plainFormulaEl.textContent = guide.plainFormulaEs;
    missionCtaText.textContent = done
      ? `✓ ${guide.mission.id}: ${guide.mission.badgeEs}`
      : `Reto ${guide.mission.id}: ${guide.mission.titleEs}`;
  }
  missionStatusBadge.dataset.done = String(done);
  missionStatusBadge.textContent = done ? '¡Misión lograda! ✓' : 'Pendiente';
  missionStreakEl.textContent = `Racha: ${count}/${TOTAL_MODULES}`;
  missionCta.dataset.done = String(done);
}

function evaluateCurrentMission(shouldAnnounce = true) {
  const expId = state.exp;
  const achieved = evaluateMission(expId, buildMissionSnapshot(expId));
  let justUnlocked = false;
  if (achieved && !completedMissions.has(expId)) {
    completedMissions.add(expId);
    saveCompletedMissions(completedMissions);
    justUnlocked = true;
    const guide = BACHILLERATO_GUIDES[expId];
    if (shouldAnnounce && guide) {
      statusLine.textContent = `¡Misión ${guide.mission.id} lograda! ${guide.mission.badgeEs} (${completedMissions.size}/${TOTAL_MODULES}).`;
    }
  }
  updateMissionUi(expId, justUnlocked);
  return justUnlocked;
}

function setHsMode(enabled, syncUrl = true) {
  state.hsMode = Boolean(enabled);
  document.body.classList.toggle('mode-hs', state.hsMode);
  document.body.classList.toggle('mode-adv', !state.hsMode);
  btnModeHs.dataset.active = String(state.hsMode);
  btnModeHs.setAttribute('aria-pressed', String(state.hsMode));
  btnModeHs.textContent = state.hsMode ? 'Modo Bachillerato' : 'Modo Avanzado';
  missionCard.classList.toggle('is-hidden', !state.hsMode);
  everydayBox.classList.toggle('is-hidden', !state.hsMode);
  if (bookCasesSection) bookCasesSection.classList.toggle('is-hidden', !state.hsMode);
  if (textbookTrapSection) textbookTrapSection.classList.toggle('is-hidden', !state.hsMode);
  if (workedProblemSection) workedProblemSection.classList.toggle('is-hidden', !state.hsMode);
  if (examTrainerSection) examTrainerSection.classList.toggle('is-hidden', !state.hsMode);
  if (conceptBridgeSection) conceptBridgeSection.classList.toggle('is-hidden', !state.hsMode);
  if (homeLabSection) homeLabSection.classList.toggle('is-hidden', !state.hsMode);
  if (syncUrl) syncShareableUrl();
  updatePlotDockClearance();
  setTimeout(resize, 60);
}

function updatePlotDockClearance() {
  if (!plotWrap || !controlsDock) return;
  const dockH = controlsDock.offsetHeight || 52;
  plotWrap.classList.toggle('tall-dock', state.exp !== 'bio-microscopy' && dockH > 62);
}

// --- UI & NAVIGATION ---------------------------------------------------------
function renderQuiz(expId) {
  const q = QUIZZES[expId];
  if (!q) return;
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

function syncPanel(shouldEvaluateMission = true) {
  const exp = state.exp;
  const showPlot =
    exp === 'bio-neuron' ||
    exp === 'bio-microscopy' ||
    exp === 'bio-cell' ||
    exp === 'bio-osmosis' ||
    exp === 'bio-mendel' ||
    exp === 'chem-kinetics' ||
    exp === 'chem-ph' ||
    exp === 'chem-gas' ||
    exp === 'chem-stoich' ||
    exp === 'chem-atomic' ||
    exp === 'phys-projectile' ||
    exp === 'phys-optics' ||
    exp === 'phys-circuits' ||
    exp === 'phys-energy';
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

  let unlockedMsg = false;

  if (exp === 'bio-dna') {
    const g = getGenePreset(state.geneId);
    const model = buildDnaModel(state.dnaSeq);
    panelTitle.textContent = `1A · ADN (${g.id})`;
    panelFormula.textContent = 'A=T (2 H) · C≡G (3 H) · ADN -> ARNm (T->U)';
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
  } else if (exp === 'bio-cell') {
    const cs = getCellState();
    const ms = computeMitosisState(state.mitosisProg, 4);
    const labelType = state.cellType === CELL_TYPES.VEGETAL ? 'Vegetal' : 'Animal';
    panelTitle.textContent = `1D · Mitosis (${labelType})`;
    panelFormula.textContent = `ADN = ${ms.dnaContentC.toFixed(1)}C · Células hijas = ${ms.daughterCells} · Sep = ${ms.chromatidSeparationUm.toFixed(1)} µm`;
    m1Label.textContent = 'Fase'; m1Val.textContent = ms.stageNameEs;
    m2Label.textContent = 'ADN'; m2Val.textContent = `${ms.dnaContentC.toFixed(1)}C`;
    m3Label.textContent = 'Hijas'; m3Val.textContent = String(ms.daughterCells);
    panelReadout.textContent = ms.summaryEs;
    panelGuide.textContent = state.cellType === CELL_TYPES.VEGETAL
      ? 'La célula vegetal forma una placa celular rígida entre paredes de celulosa y contiene cloroplastos y gran vacuola central.'
      : 'La célula animal forma un anillo contráctil que estrangula el citoplasma durante la citocinesis.';
    plotTitle.textContent = 'Ciclo ADN (2C a 4C)';
    plotValue.textContent = `${ms.stageNameEs}`;
    drawCellMitosisPlot(plotCtx, plotCanvas.width, plotCanvas.height, cs);
    hudTelemetry.textContent = `${labelType} · ${ms.stageNameEs} · ${ms.dnaContentC.toFixed(1)}C`;
    statusLine.textContent = `1D Mitosis (${labelType}): ${ms.stageNameEs} (${Math.round(state.mitosisProg * 100)}%).`;
  } else if (exp === 'bio-osmosis') {
    const os = getOsmosisState();
    const osm = computeOsmosisState({
      cellType: state.osmCellType,
      soluteId: state.osmSoluteId,
      extConcentrationM: state.osmExtConcM,
    });
    const cellLabel = state.osmCellType === 'vegetal' ? 'Vegetal' : 'Eritrocito';
    panelTitle.textContent = `1E · Ósmosis (${cellLabel})`;
    panelFormula.textContent = `Π = i·M·R·T · Ext ${osm.extOsmolarityMosm.toFixed(0)} vs Int ${osm.intOsmolarityMosm.toFixed(0)} mOsm/L`;
    m1Label.textContent = 'Tonicidad'; m1Val.textContent = osm.tonicity;
    m2Label.textContent = 'Volumen'; m2Val.textContent = `${osm.volumeRatio.toFixed(2)} V₀`;
    m3Label.textContent = 'Estado'; m3Val.textContent = osm.cellState;
    panelReadout.textContent = `Flujo neto de agua: ${osm.waterFlowDirection} · ΔΠ = ${osm.deltaPiAtm.toFixed(2)} atm · Turgencia = ${osm.turgorPressureMpa.toFixed(2)} MPa.`;
    panelGuide.textContent = `Soluto ${state.osmSoluteId} (i=${osm.iFactor.toFixed(2)}) a ${state.osmExtConcM.toFixed(2)} M. Compara cómo la pared celular vegetal soporta medios hipotónicos sin estallar.`;
    plotTitle.textContent = 'Volumen Celular (V/V₀)';
    plotValue.textContent = `${osm.volumeRatio.toFixed(2)}x`;
    drawOsmosisPlot(plotCtx, plotCanvas.width, plotCanvas.height, os);
    hudTelemetry.textContent = `${cellLabel} · ${osm.tonicity} · ${osm.extOsmolarityMosm.toFixed(0)} mOsm/L`;
    statusLine.textContent = `1E Ósmosis (${cellLabel}): ${osm.tonicity}, agua ${osm.waterFlowDirection.toLowerCase()} (${osm.cellState}).`;
  } else if (exp === 'bio-mendel') {
    const ms = getMendelState();
    const preset = TRAIT_PRESETS[state.mendelTrait] || TRAIT_PRESETS.GUISANTE_COLOR;
    const cross = computeMendelCross({
      traitId: state.mendelTrait,
      parent1: state.mendelP1,
      parent2: state.mendelP2,
    });
    panelTitle.textContent = `1F · Mendel (${preset.id})`;
    panelFormula.textContent = `P1 ${cross.parent1} x P2 ${cross.parent2} · Proporción ${cross.ratioLabelEs}`;
    m1Label.textContent = 'Proporción'; m1Val.textContent = cross.ratioLabelEs;
    m2Label.textContent = 'Portadores'; m2Val.textContent = `${cross.carrierPct.toFixed(0)}%`;
    m3Label.textContent = 'Recesivo'; m3Val.textContent = `${cross.affectedPct.toFixed(0)}%`;
    panelReadout.textContent = cross.summaryEs;
    panelGuide.textContent = `${preset.nameEs}: cada casilla del cuadro de Punnett 2x2 representa 25% de probabilidad independiente por nacimiento o semilla.`;
    plotTitle.textContent = 'Fenotipos (Punnett)';
    plotValue.textContent = cross.ratioLabelEs;
    drawMendelPlot(plotCtx, plotCanvas.width, plotCanvas.height, ms);
    hudTelemetry.textContent = `${cross.parent1} x ${cross.parent2} · ${cross.ratioLabelEs}`;
    statusLine.textContent = `1F Genética (${preset.nameEs}): ${cross.parent1} x ${cross.parent2}, proporción ${cross.ratioLabelEs}.`;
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
  } else if (exp === 'chem-ph') {
    const ps = getPhState();
    const pt = computeTitrationPoint(ps);
    panelTitle.textContent = `2C · Titulación (${pt.acidId === 'HCL' ? 'HCl' : 'CH₃COOH'})`;
    panelFormula.textContent = `pH = -log[H₃O⁺] = ${pt.ph.toFixed(2)} · V_eq = ${pt.equivalenceVolMl.toFixed(1)} mL`;
    m1Label.textContent = 'pH'; m1Val.textContent = pt.ph.toFixed(2);
    m2Label.textContent = 'NaOH'; m2Val.textContent = `${pt.baseAddedMl.toFixed(1)} mL`;
    m3Label.textContent = 'Carácter'; m3Val.textContent = pt.classificationEs;
    panelReadout.textContent = `${pt.indicatorNameEs}: ${pt.nearEquivalence ? 'Cerca del punto de equivalencia.' : `V total ${pt.totalVolMl.toFixed(1)} mL · [H₃O⁺] = ${pt.h3oM.toExponential(2)} M.`}`;
    panelGuide.textContent = `${pt.acidNameEs} titulado con NaOH 0.10 M. Observa la diferencia de curva sigmoidea y punto de equivalencia entre ácido fuerte y débil.`;
    plotTitle.textContent = 'Curva de Titulación';
    plotValue.textContent = `pH ${pt.ph.toFixed(2)}`;
    drawTitrationPlot(plotCtx, plotCanvas.width, plotCanvas.height, ps);
    hudTelemetry.textContent = `pH ${pt.ph.toFixed(2)} · NaOH ${pt.baseAddedMl.toFixed(1)} mL`;
    statusLine.textContent = `2C pH: ${pt.acidId} + ${pt.baseAddedMl.toFixed(1)} mL NaOH -> pH ${pt.ph.toFixed(2)} (${pt.classificationEs}).`;
  } else if (exp === 'chem-gas') {
    const gs = getGasState();
    const gas = computeIdealGasState(gs);
    panelTitle.textContent = `2D · Gas Ideal (${gas.gasId})`;
    panelFormula.textContent = `P·V = n·R·T · P = ${gas.pressureAtm.toFixed(2)} atm (${gas.pressureKpa.toFixed(0)} kPa)`;
    m1Label.textContent = 'Presión'; m1Val.textContent = `${gas.pressureAtm.toFixed(2)} atm`;
    m2Label.textContent = 'v_rms'; m2Val.textContent = `${Math.round(gas.vRmsMs)} m/s`;
    m3Label.textContent = 'Densidad'; m3Val.textContent = `${gas.densityGL.toFixed(2)} g/L`;
    panelReadout.textContent = gas.safetyWarning
      ? gas.safetyWarning
      : `${gas.gas.nameEs} a ${gas.temperatureC.toFixed(0)} °C · Energía cinética media ${gas.avgKineticKjMol.toFixed(2)} kJ/mol.`;
    panelGuide.textContent = 'Comprime el pistón (Ley de Boyle) o eleva T (Gay-Lussac) y compara la rapidez v_rms del Helio liviano frente al CO₂.';
    plotTitle.textContent = 'Isoterma de Boyle';
    plotValue.textContent = `${gas.pressureAtm.toFixed(2)} atm`;
    drawGasIsothermPlot(plotCtx, plotCanvas.width, plotCanvas.height, gs);
    hudTelemetry.textContent = `${gas.gasId} · ${gas.pressureAtm.toFixed(2)} atm · ${gas.temperatureK} K`;
    statusLine.textContent = `2D Gas Ideal (${gas.gasId}): P = ${gas.pressureAtm.toFixed(2)} atm, V = ${gas.volumeL.toFixed(1)} L, T = ${gas.temperatureK} K.`;
  } else if (exp === 'chem-stoich') {
    const ss = getStoichState();
    const rxn = REACTION_PRESETS[state.stoichRxn] || REACTION_PRESETS.AGUA;
    const res = computeLimitingReactant({
      reactionId: rxn.id,
      reactantMoles: [state.stoichM1, state.stoichM2],
    });
    const bal = checkEquationBalance(
      rxn.id,
      rxn.reactants.map((r) => r.trueCoeff),
      rxn.products.map((p) => p.trueCoeff),
    );
    const totalProdMol = res.productsFormed.reduce((acc, p) => acc + p.molesFormed, 0);
    const excessTxt = res.excessReactants.length > 0
      ? res.excessReactants.map((ex) => `${ex.formula}: ${ex.leftoverMoles.toFixed(2)} mol`).join(', ')
      : '0 mol (mezcla exacta)';
    panelTitle.textContent = `2E · Estequiometría (${rxn.id})`;
    panelFormula.textContent = `${bal.equationText} · Lavoisier: ${res.totalMassBeforeG.toFixed(1)} g = ${res.totalMassAfterG.toFixed(1)} g`;
    m1Label.textContent = 'Limitante'; m1Val.textContent = res.limitingFormula;
    m2Label.textContent = 'Productos'; m2Val.textContent = `${totalProdMol.toFixed(2)} mol`;
    m3Label.textContent = 'Masa'; m3Val.textContent = `${res.totalMassAfterG.toFixed(1)} g`;
    panelReadout.textContent = `Exceso sobrante: ${excessTxt} · ${res.productsFormed.map((p) => `${p.formula} ${p.molesFormed.toFixed(2)} mol (${p.theoreticalMassG.toFixed(1)} g)`).join(', ')}.`;
    panelGuide.textContent = `${rxn.nameEs}: ${rxn.everydayContextEs}`;
    plotTitle.textContent = 'Balance Molar (mol)';
    plotValue.textContent = `Lim: ${res.limitingFormula}`;
    drawStoichiometryPlot(plotCtx, plotCanvas.width, plotCanvas.height, ss);
    hudTelemetry.textContent = `${rxn.id} · Lim ${res.limitingFormula} · ${totalProdMol.toFixed(2)} mol`;
    statusLine.textContent = `2E Estequiometría (${rxn.id}): reactivo limitante ${res.limitingFormula}, ${totalProdMol.toFixed(2)} mol de producto.`;
  } else if (exp === 'chem-atomic') {
    const as = getAtomStateParams();
    const atom = computeAtomState({
      symbol: state.atomSymbol,
      charge: state.atomCharge,
      excited: state.atomExcited,
    });
    const chargeStr = atom.charge === 0 ? '0' : atom.charge > 0 ? `+${atom.charge}` : String(atom.charge);
    const bohr = computeBohrTransition({ nInitial: 3, nFinal: 2, atomicNumber: 1 });
    panelTitle.textContent = `2F · Átomo (${atom.symbol} · Z=${atom.protons})`;
    panelFormula.textContent = `${atom.electronConfig} · Capas [${atom.shells.join(', ')}] · E = h·c/λ`;
    m1Label.textContent = 'p⁺ / n⁰ / e⁻'; m1Val.textContent = `${atom.protons}/${atom.neutrons}/${atom.electrons}`;
    m2Label.textContent = 'Carga'; m2Val.textContent = chargeStr;
    m3Label.textContent = 'Emisión'; m3Val.textContent = atom.photonWavelengthNm ? `${atom.photonWavelengthNm} nm` : 'Base';
    panelReadout.textContent = atom.excited && atom.photonWavelengthNm
      ? `Fotón emitido: ${atom.photonWavelengthNm} nm (${atom.photonEnergyEv} eV) · ${atom.flameLabelEs}.`
      : `${atom.nameEs} (${atom.ionTypeEs}, valencia ${atom.valenceElectrons} e⁻) · Ref. H-alfa ${bohr.wavelengthNm} nm.`;
    panelGuide.textContent = 'Cambia el elemento, forma cationes/aniones o activa la excitación a la llama para observar el espectro discreto de Bohr.';
    plotTitle.textContent = 'Espectro de Emisión';
    plotValue.textContent = atom.photonWavelengthNm ? `${atom.photonWavelengthNm} nm` : 'Fundamental';
    drawAtomSpectrumPlot(plotCtx, plotCanvas.width, plotCanvas.height, as);
    hudTelemetry.textContent = `${atom.symbol} (${chargeStr}) · ${atom.electrons} e⁻${atom.excited ? ' · Llama ON' : ''}`;
    statusLine.textContent = atom.excited
      ? `2F Átomo (${atom.nameEs}): emisión excitada a ${atom.photonWavelengthNm} nm (${atom.flameLabelEs}).`
      : `2F Átomo (${atom.nameEs}, Z=${atom.protons}): ${atom.electronConfig} (${atom.ionTypeEs}).`;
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
  } else if (exp === 'phys-kepler') {
    const om = orbitalMetrics(state.keplerGm, 6.0, state.keplerV0);
    const el = orbitalElements3D({ x: 6.0, y: 0, z: 0 }, { x: 0, y: 0, z: state.keplerV0 }, state.keplerGm);
    panelTitle.textContent = '3B · Órbitas de Kepler 3D';
    panelFormula.textContent = `v_c = ${om.vCircular} · v_esc = ${om.vEscape} · e = ${el.eccentricity.toFixed(2)}`;
    m1Label.textContent = 'v_c'; m1Val.textContent = `${om.vCircular}`;
    m2Label.textContent = 'v_esc'; m2Val.textContent = `${om.vEscape}`;
    m3Label.textContent = 'Excentr. e'; m3Val.textContent = el.eccentricity.toFixed(2);
    panelReadout.textContent = `${om.labelEs} · Energía ε = ${om.specificEnergy}.`;
    panelGuide.textContent = 'Ajusta GM y v₀ y pulsa "Lanzar Órbita" para alternar entre órbita circular, elíptica o velocidad de escape.';
    hudTelemetry.textContent = `${om.regime.toUpperCase()} · e=${el.eccentricity.toFixed(2)}`;
    statusLine.textContent = `3B Gravitación: ${om.labelEs} (e = ${el.eccentricity.toFixed(2)}).`;
  } else if (exp === 'phys-projectile') {
    const ps = getProjectileState();
    const world = GRAVITY_WORLDS[state.projWorld] || GRAVITY_WORLDS.TIERRA;
    const pm = computeProjectileMetrics(ps);
    const sample = sampleProjectileAt(state.projT, ps);
    panelTitle.textContent = `3C · Proyectiles (${world.id})`;
    panelFormula.textContent = `R = ${pm.rangeM.toFixed(1)} m · h_max = ${pm.maxHeightM.toFixed(1)} m · T_v = ${pm.flightTimeS.toFixed(2)} s`;
    m1Label.textContent = 'Alcance'; m1Val.textContent = `${pm.rangeM.toFixed(1)} m`;
    m2Label.textContent = 'h_max'; m2Val.textContent = `${pm.maxHeightM.toFixed(1)} m`;
    m3Label.textContent = 'Diana'; m3Val.textContent = pm.hitsTarget ? '¡Impacto!' : `${state.projTargetM} m`;
    panelReadout.textContent = `Ec = ${sample.kineticEnergyJ.toFixed(1)} J · Ep = ${sample.potentialEnergyJ.toFixed(1)} J · Em = ${sample.totalEnergyJ.toFixed(1)} J.`;
    panelGuide.textContent = `${world.nameEs}: sin fricción del aire, el movimiento horizontal es constante y el vertical cae acelerado por g.`;
    plotTitle.textContent = 'Energía Mecánica';
    plotValue.textContent = pm.hitsTarget ? 'IMPACTO' : `${pm.rangeM.toFixed(1)} m`;
    drawProjectileEnergyPlot(plotCtx, plotCanvas.width, plotCanvas.height, ps);
    hudTelemetry.textContent = `${world.id} · R=${pm.rangeM.toFixed(1)} m · ${state.projAngleDeg}°`;
    statusLine.textContent = `3C Proyectiles (${world.id}): alcance ${pm.rangeM.toFixed(1)} m vs diana ${state.projTargetM} m.`;
  } else if (exp === 'phys-optics') {
    const os = getOpticsState();
    const snell = computeSnellRefraction(os);
    const critTxt = snell.criticalAngleDeg !== null ? `${snell.criticalAngleDeg.toFixed(1)}°` : 'N/A';
    panelTitle.textContent = `3D · Snell (${state.optM1} -> ${state.optM2})`;
    panelFormula.textContent = `n₁·sin(θ₁) = n₂·sin(θ₂) · θc = ${critTxt}`;
    m1Label.textContent = 'θ₂'; m1Val.textContent = snell.totalInternalReflection ? 'RIT' : `${snell.refractedDeg.toFixed(1)}°`;
    m2Label.textContent = 'Reflejado'; m2Val.textContent = `${snell.reflectancePct.toFixed(0)}%`;
    m3Label.textContent = 'θ crítica'; m3Val.textContent = critTxt;
    panelReadout.textContent = snell.totalInternalReflection
      ? 'Reflexión Interna Total activa: 100% de la luz queda guiada como en una fibra óptica.'
      : `Transmitido: ${snell.transmittancePct.toFixed(0)}% · v₁=${Math.round(snell.speed1KmS / 1000)}k km/s, v₂=${Math.round(snell.speed2KmS / 1000)}k km/s.`;
    panelGuide.textContent = 'Cuando la luz pasa de un medio más denso (n₁) a uno menos denso (n₂) y supera θc, rebota al 100% dentro del núcleo.';
    plotTitle.textContent = 'Fresnel y θ crítica';
    plotValue.textContent = snell.totalInternalReflection ? 'RIT 100%' : `θ₂=${snell.refractedDeg.toFixed(1)}°`;
    drawSnellAnglesPlot(plotCtx, plotCanvas.width, plotCanvas.height, os);
    hudTelemetry.textContent = snell.totalInternalReflection
      ? `RIT 100% · θ₁=${state.optAngleDeg}°`
      : `θ₁=${state.optAngleDeg}° -> θ₂=${snell.refractedDeg.toFixed(1)}°`;
    statusLine.textContent = snell.totalInternalReflection
      ? `3D Snell: Reflexión Interna Total activa (${state.optM1} -> ${state.optM2}, θ₁=${state.optAngleDeg}°).`
      : `3D Snell: ${state.optM1} -> ${state.optM2}, θ₁=${state.optAngleDeg}°, θ₂=${snell.refractedDeg.toFixed(1)}°.`;
  } else if (exp === 'phys-circuits') {
    const cs = getCircuitState();
    const circ = computeCircuitState({
      topology: state.circTopo,
      voltageV: state.circVolt,
      resistancesOhm: [state.circR1, state.circR2, state.circR3],
      fuseLimitA: 8.0,
      switchClosed: state.circSwitch,
    });
    const topoName = state.circTopo.charAt(0).toUpperCase() + state.circTopo.slice(1);
    panelTitle.textContent = `3E · Circuitos DC (${topoName})`;
    panelFormula.textContent = `I = V / Req = ${circ.voltageV} / ${circ.equivalentResistanceOhm.toFixed(2)} = ${circ.totalCurrentA.toFixed(2)} A · P = ${circ.totalPowerW.toFixed(1)} W`;
    m1Label.textContent = 'Req'; m1Val.textContent = `${circ.equivalentResistanceOhm.toFixed(2)} Ω`;
    m2Label.textContent = 'Corriente'; m2Val.textContent = `${circ.totalCurrentA.toFixed(2)} A`;
    m3Label.textContent = 'Potencia'; m3Val.textContent = circ.fuseBlown ? 'FUSIBLE' : `${circ.totalPowerW.toFixed(1)} W`;
    panelReadout.textContent = circ.fuseBlown
      ? `Sobrecarga: corriente ${circ.rawCurrentA.toFixed(2)} A superó el fusible de ${circ.fuseLimitA.toFixed(1)} A. Baja V o sube R.`
      : !circ.switchClosed
        ? 'Interruptor abierto: sin flujo de electrones (I = 0.00 A, P = 0.0 W).'
        : `R₁=${state.circR1} Ω, R₂=${state.circR2} Ω, R₃=${state.circR3} Ω · KVL y KCL verificadas en vivo.`;
    panelGuide.textContent = 'Compara cómo en paralelo cada rama recibe el voltaje completo V y baja Req, mientras en serie la misma corriente cruza las 3 bombillas.';
    plotTitle.textContent = 'Potencia (W) y Corriente (A)';
    plotValue.textContent = circ.fuseBlown ? 'FUSIBLE' : `${circ.totalPowerW.toFixed(1)} W`;
    drawCircuitPlot(plotCtx, plotCanvas.width, plotCanvas.height, cs);
    hudTelemetry.textContent = `${topoName} · Req=${circ.equivalentResistanceOhm.toFixed(1)} Ω · ${circ.totalPowerW.toFixed(1)} W`;
    statusLine.textContent = circ.fuseBlown
      ? `3E Circuitos: fusible quemado (${circ.rawCurrentA.toFixed(2)} A > 8.0 A).`
      : `3E Circuitos (${topoName}): V=${state.circVolt} V, I=${circ.totalCurrentA.toFixed(2)} A, P=${circ.totalPowerW.toFixed(1)} W.`;
  } else if (exp === 'phys-energy') {
    const os = getOscStateParams();
    const osc = computeOscillatorState({
      system: state.oscSystem,
      massKg: state.oscMassKg,
      springKNm: state.oscSpringK,
      lengthM: state.oscLengthM,
      amplitudeM: 0.65,
      dampingRatio: state.oscDamping,
      worldId: state.oscWorld,
      timeS: state.oscTimeS,
    });
    const sysName = state.oscSystem === 'pendulum' ? 'Péndulo' : 'Resorte Hooke';
    panelTitle.textContent = `3F · Energía (${sysName})`;
    panelFormula.textContent = state.oscSystem === 'pendulum'
      ? `T = 2π√(L/g) = ${osc.periodS.toFixed(2)} s · g = ${osc.gravityMs2.toFixed(2)} m/s²`
      : `T = 2π√(m/k) = ${osc.periodS.toFixed(2)} s · E₀ = ½kA² = ${osc.totalInitialEnergyJ.toFixed(2)} J`;
    m1Label.textContent = 'Periodo T'; m1Val.textContent = `${osc.periodS.toFixed(2)} s`;
    m2Label.textContent = 'Energía E₀'; m2Val.textContent = `${osc.totalInitialEnergyJ.toFixed(2)} J`;
    m3Label.textContent = 'Frec. f'; m3Val.textContent = `${osc.frequencyHz.toFixed(2)} Hz`;
    panelReadout.textContent = `Ec = ${osc.kineticEnergyJ.toFixed(2)} J · Ep = ${osc.potentialEnergyJ.toFixed(2)} J · Eterm = ${osc.thermalDissipatedJ.toFixed(2)} J (${osc.worldId}).`;
    panelGuide.textContent = state.oscSystem === 'pendulum'
      ? 'El periodo del péndulo simple depende de L y la gravedad g del planeta, no de la masa del péndulo.'
      : 'En el oscilador masa-resorte, Ec y Ep se intercambian en contrafase mientras E_total se conserva sin rozamiento.';
    plotTitle.textContent = 'Energía Ec / Ep (J)';
    plotValue.textContent = `T = ${osc.periodS.toFixed(2)} s`;
    drawOscillatorEnergyPlot(plotCtx, plotCanvas.width, plotCanvas.height, os, state.oscTimeS);
    hudTelemetry.textContent = `${sysName} · T=${osc.periodS.toFixed(2)} s · E₀=${osc.totalInitialEnergyJ.toFixed(2)} J`;
    statusLine.textContent = `3F Energía (${sysName}, ${osc.worldId}): T = ${osc.periodS.toFixed(2)} s, E₀ = ${osc.totalInitialEnergyJ.toFixed(2)} J.`;
  }

  renderTextbookTutor(exp);

  if (shouldEvaluateMission) {
    unlockedMsg = evaluateCurrentMission(true);
  } else {
    updateMissionUi(exp, false);
  }
  updatePlotDockClearance();
  syncShareableUrl();
  return unlockedMsg;
}

const MAX_TELEMETRY_SAMPLES = 240;
let telemetryLog = [];
let telemetryLastSampleT = -1;

function getShareableParams() {
  const modeExtra = state.hsMode ? {} : { mode: 'adv' };
  if (state.exp === 'bio-dna') return { gene: state.geneId, ...modeExtra };
  if (state.exp === 'bio-neuron') return { ...(state.demyelinated ? { demyelin: '1' } : {}), ...modeExtra };
  if (state.exp === 'bio-microscopy') {
    return {
      obj: state.microObj,
      fluor: state.microFluor,
      focus: state.microFocusUm.toFixed(1),
      ...modeExtra,
    };
  }
  if (state.exp === 'bio-cell') {
    return { cell: state.cellType, prog: state.mitosisProg.toFixed(2), ...modeExtra };
  }
  if (state.exp === 'bio-osmosis') {
    return {
      cell: state.osmCellType,
      sol: state.osmSoluteId,
      conc: state.osmExtConcM.toFixed(2),
      ...modeExtra,
    };
  }
  if (state.exp === 'bio-mendel') {
    return {
      trait: state.mendelTrait,
      p1: state.mendelP1,
      p2: state.mendelP2,
      ...modeExtra,
    };
  }
  if (state.exp === 'chem-vsepr') return { mol: state.molId, temp: state.chemTempK, ...modeExtra };
  if (state.exp === 'chem-kinetics') {
    return { temp: state.kinTempK, cat: state.catalyzed ? '1' : '0', ...modeExtra };
  }
  if (state.exp === 'chem-ph') {
    return { acid: state.phAcid, ind: state.phIndicator, ml: state.phBaseMl.toFixed(1), ...modeExtra };
  }
  if (state.exp === 'chem-gas') {
    return {
      gas: state.gasSpecies,
      vol: state.gasVolL.toFixed(1),
      temp: state.gasTempK,
      mol: state.gasMoles.toFixed(1),
      ...modeExtra,
    };
  }
  if (state.exp === 'chem-stoich') {
    return {
      rxn: state.stoichRxn,
      m1: state.stoichM1.toFixed(2),
      m2: state.stoichM2.toFixed(2),
      ...modeExtra,
    };
  }
  if (state.exp === 'chem-atomic') {
    return {
      elem: state.atomSymbol,
      charge: state.atomCharge,
      excited: state.atomExcited ? '1' : '0',
      ...modeExtra,
    };
  }
  if (state.exp === 'phys-waves') {
    return {
      freq: state.waveParams.frequency.toFixed(2),
      amp: state.waveParams.amplitude.toFixed(2),
      phase: state.waveParams.phaseOffset.toFixed(2),
      sep: state.waveParams.sourceSeparation.toFixed(2),
      ...modeExtra,
    };
  }
  if (state.exp === 'phys-kepler') {
    return { gm: state.keplerGm, v0: state.keplerV0.toFixed(2), ...modeExtra };
  }
  if (state.exp === 'phys-projectile') {
    return {
      world: state.projWorld,
      ang: state.projAngleDeg,
      v0: state.projV0.toFixed(1),
      target: state.projTargetM,
      ...modeExtra,
    };
  }
  if (state.exp === 'phys-circuits') {
    return {
      topo: state.circTopo,
      v: state.circVolt,
      r1: state.circR1,
      r2: state.circR2,
      sw: state.circSwitch ? '1' : '0',
      ...modeExtra,
    };
  }
  if (state.exp === 'phys-energy') {
    return {
      sys: state.oscSystem,
      world: state.oscWorld,
      mass: state.oscMassKg.toFixed(1),
      k: Math.round(state.oscSpringK),
      len: state.oscLengthM.toFixed(1),
      damp: state.oscDamping.toFixed(2),
      ...modeExtra,
    };
  }
  return { m1: state.optM1, m2: state.optM2, ang: state.optAngleDeg, ...modeExtra };
}

function getCurrentMetricsList() {
  return [
    { label: m1Label.textContent, value: m1Val.textContent },
    { label: m2Label.textContent, value: m2Val.textContent },
    { label: m3Label.textContent, value: m3Val.textContent },
  ];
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
  if (state.exp === 'bio-cell') {
    const ms = computeMitosisState(state.mitosisProg, 4);
    return {
      timestamp_s: ts,
      module: state.exp,
      cell_type: state.cellType,
      progress: Math.round(state.mitosisProg * 1000) / 1000,
      stage: ms.stageId,
      dna_content_C: ms.dnaContentC,
      chromatid_separation_um: ms.chromatidSeparationUm,
      daughter_cells: ms.daughterCells,
    };
  }
  if (state.exp === 'bio-osmosis') {
    const osm = computeOsmosisState({
      cellType: state.osmCellType,
      soluteId: state.osmSoluteId,
      extConcentrationM: state.osmExtConcM,
    });
    return {
      timestamp_s: ts,
      module: state.exp,
      cell_type: osm.cellType,
      solute: osm.soluteId,
      ext_conc_M: osm.extConcentrationM,
      ext_osm_mOsm_L: osm.extOsmolarityMosm,
      int_osm_mOsm_L: osm.intOsmolarityMosm,
      delta_pi_atm: osm.deltaPiAtm,
      turgor_MPa: osm.turgorPressureMpa,
      volume_ratio: osm.volumeRatio,
      tonicity: osm.tonicity,
      cell_state: osm.cellState,
    };
  }
  if (state.exp === 'bio-mendel') {
    const cross = computeMendelCross({
      traitId: state.mendelTrait,
      parent1: state.mendelP1,
      parent2: state.mendelP2,
    });
    return {
      timestamp_s: ts,
      module: state.exp,
      trait: cross.traitId,
      parent1: cross.parent1,
      parent2: cross.parent2,
      ratio: cross.ratioLabelEs,
      carrier_pct: cross.carrierPct,
      affected_pct: cross.affectedPct,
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
  if (state.exp === 'chem-ph') {
    const pt = computeTitrationPoint(getPhState());
    return {
      timestamp_s: ts,
      module: state.exp,
      acid: pt.acidId,
      indicator: pt.indicatorId,
      base_added_mL: pt.baseAddedMl,
      total_vol_mL: pt.totalVolMl,
      pH: Math.round(pt.ph * 1000) / 1000,
      pOH: Math.round(pt.poh * 1000) / 1000,
      H3O_M: Number(pt.h3oM.toExponential(4)),
    };
  }
  if (state.exp === 'chem-gas') {
    const gas = computeIdealGasState(getGasState());
    return {
      timestamp_s: ts,
      module: state.exp,
      species: gas.gasId,
      pressure_atm: Math.round(gas.pressureAtm * 10000) / 10000,
      pressure_kPa: Math.round(gas.pressureKpa * 100) / 100,
      volume_L: gas.volumeL,
      temperature_K: gas.temperatureK,
      moles_mol: gas.moles,
      v_rms_m_s: Math.round(gas.vRmsMs * 100) / 100,
      density_g_L: Math.round(gas.densityGL * 1000) / 1000,
    };
  }
  if (state.exp === 'chem-stoich') {
    const res = computeLimitingReactant({
      reactionId: state.stoichRxn,
      reactantMoles: [state.stoichM1, state.stoichM2],
    });
    const totalProdMol = res.productsFormed.reduce((acc, p) => acc + p.molesFormed, 0);
    return {
      timestamp_s: ts,
      module: state.exp,
      reaction: state.stoichRxn,
      moles_A: state.stoichM1,
      moles_B: state.stoichM2,
      limiting_reactant: res.limitingFormula,
      product_moles: Math.round(totalProdMol * 1000) / 1000,
      mass_before_g: Math.round(res.totalMassBeforeG * 100) / 100,
      mass_after_g: Math.round(res.totalMassAfterG * 100) / 100,
    };
  }
  if (state.exp === 'chem-atomic') {
    const atom = computeAtomState({
      symbol: state.atomSymbol,
      charge: state.atomCharge,
      excited: state.atomExcited,
    });
    return {
      timestamp_s: ts,
      module: state.exp,
      symbol: atom.symbol,
      protons: atom.protons,
      neutrons: atom.neutrons,
      electrons: atom.electrons,
      charge: atom.charge,
      excited: atom.excited,
      wavelength_nm: atom.photonWavelengthNm ?? '',
      photon_eV: atom.photonEnergyEv ?? '',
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
  if (state.exp === 'phys-kepler') {
    const r = Math.hypot(state.satPos.x, state.satPos.y, state.satPos.z);
    const eps = specificMechanicalEnergy(state.satPos, state.satVel, state.keplerGm);
    const om = orbitalMetrics(state.keplerGm, 6.0, state.keplerV0);
    const el = orbitalElements3D(state.satPos, state.satVel, state.keplerGm);
    return {
      timestamp_s: ts,
      module: state.exp,
      gm: state.keplerGm,
      v0: state.keplerV0,
      radius_m: Math.round(r * 1000) / 1000,
      energy_J_kg: Math.round(eps * 1000) / 1000,
      eccentricity: Math.round(el.eccentricity * 10000) / 10000,
      regime: om.regime,
    };
  }
  if (state.exp === 'phys-projectile') {
    const ps = getProjectileState();
    const pm = computeProjectileMetrics(ps);
    const sample = sampleProjectileAt(state.projT, ps);
    return {
      timestamp_s: ts,
      module: state.exp,
      world: ps.worldId,
      gravity_m_s2: ps.gravity,
      angle_deg: ps.angleDeg,
      v0_m_s: ps.v0,
      t_flight_s: Math.round(sample.t * 1000) / 1000,
      x_m: Math.round(sample.x * 1000) / 1000,
      y_m: Math.round(sample.y * 1000) / 1000,
      range_m: Math.round(pm.rangeM * 1000) / 1000,
      hits_target: pm.hitsTarget,
      total_energy_J: sample.totalEnergyJ,
    };
  }
  if (state.exp === 'phys-circuits') {
    const circ = computeCircuitState({
      topology: state.circTopo,
      voltageV: state.circVolt,
      resistancesOhm: [state.circR1, state.circR2, state.circR3],
      fuseLimitA: 8.0,
      switchClosed: state.circSwitch,
    });
    return {
      timestamp_s: ts,
      module: state.exp,
      topology: circ.topology,
      voltage_V: circ.voltageV,
      r1_ohm: state.circR1,
      r2_ohm: state.circR2,
      r3_ohm: state.circR3,
      req_ohm: Math.round(circ.equivalentResistanceOhm * 1000) / 1000,
      current_A: Math.round(circ.totalCurrentA * 1000) / 1000,
      power_W: Math.round(circ.totalPowerW * 100) / 100,
      switch_closed: circ.switchClosed,
      fuse_blown: circ.fuseBlown,
    };
  }
  if (state.exp === 'phys-energy') {
    const osc = computeOscillatorState({
      system: state.oscSystem,
      massKg: state.oscMassKg,
      springKNm: state.oscSpringK,
      lengthM: state.oscLengthM,
      amplitudeM: 0.65,
      dampingRatio: state.oscDamping,
      worldId: state.oscWorld,
      timeS: state.oscTimeS,
    });
    return {
      timestamp_s: ts,
      module: state.exp,
      system: osc.system,
      world: osc.worldId,
      gravity_m_s2: osc.gravityMs2,
      period_s: Math.round(osc.periodS * 1000) / 1000,
      frequency_Hz: Math.round(osc.frequencyHz * 1000) / 1000,
      displacement_m: Math.round(osc.displacementM * 1000) / 1000,
      kinetic_J: Math.round(osc.kineticEnergyJ * 1000) / 1000,
      potential_J: Math.round(osc.potentialEnergyJ * 1000) / 1000,
      thermal_J: Math.round(osc.thermalDissipatedJ * 1000) / 1000,
      total_initial_J: Math.round(osc.totalInitialEnergyJ * 1000) / 1000,
    };
  }
  const os = getOpticsState();
  const snell = computeSnellRefraction(os);
  return {
    timestamp_s: ts,
    module: state.exp,
    medium_1: state.optM1,
    medium_2: state.optM2,
    n1: snell.n1,
    n2: snell.n2,
    incident_deg: snell.incidentDeg,
    refracted_deg: snell.refractedDeg === null ? '' : Math.round(snell.refractedDeg * 100) / 100,
    critical_deg: snell.criticalAngleDeg === null ? '' : Math.round(snell.criticalAngleDeg * 100) / 100,
    tir: snell.totalInternalReflection,
    reflectance_pct: Math.round(snell.reflectancePct * 100) / 100,
  };
}

function recordTelemetrySample(timestampSec) {
  telemetryLog.push(buildTelemetrySample(timestampSec));
  if (telemetryLog.length > MAX_TELEMETRY_SAMPLES) {
    telemetryLog.shift();
  }
}

function selectExperiment(expId, evaluateOnSelect = false) {
  if (!groups[expId]) return;
  state.exp = expId;
  state.activeCaseId = null;
  telemetryLog = [];
  telemetryLastSampleT = -1;
  state.mitosisPlaying = false;
  state.projPlaying = false;
  const playBtn = document.getElementById('mitosis-play');
  if (playBtn) {
    playBtn.dataset.active = 'false';
    playBtn.textContent = 'Animar Mitosis';
  }

  for (const [k, g] of Object.entries(groups)) g.visible = k === expId;
  for (const id of Object.keys(groups)) {
    const ctrl = document.getElementById(`ctrl-${id}`);
    if (ctrl) ctrl.classList.toggle('hidden', id !== expId);
  }
  subTabsEl.querySelectorAll('.sub-btn').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.exp === expId));
  });

  if (expId === 'bio-cell') rebuildCellScene();
  else if (expId === 'bio-osmosis') rebuildOsmosisScene();
  else if (expId === 'bio-mendel') {
    syncMendelParentSelects();
    rebuildMendelScene();
  } else if (expId === 'chem-ph') rebuildPhScene();
  else if (expId === 'chem-gas') rebuildGasScene();
  else if (expId === 'chem-stoich') rebuildStoichScene();
  else if (expId === 'chem-atomic') rebuildAtomScene();
  else if (expId === 'phys-projectile') rebuildProjectileScene();
  else if (expId === 'phys-optics') rebuildOpticsScene();
  else if (expId === 'phys-circuits') rebuildCircuitScene();
  else if (expId === 'phys-energy') rebuildOscScene();

  const cams = {
    'bio-dna': { pos: [0, 0.8, 19.5], look: [0, 0, 0] },
    'bio-neuron': { pos: [1.2, 3.8, 18.5], look: [0, 0, 0] },
    'bio-microscopy': { pos: [6.2, 5.2, 8.8], look: [0, 0, 0] },
    'bio-cell': { pos: [0, 0.7, 9.8], look: [0, 0, 0] },
    'bio-osmosis': { pos: [0, 1.8, 10.5], look: [0, 0, 0] },
    'bio-mendel': { pos: [0, 5.2, 8.8], look: [0, 0.2, 0] },
    'chem-vsepr': { pos: [0, 1.2, 8.2], look: [0, 0, 0] },
    'chem-kinetics': { pos: [6.5, 4.5, 11.5], look: [0, 0, 0] },
    'chem-ph': { pos: [2.2, 2.1, 12.2], look: [0, 1.45, 0] },
    'chem-gas': { pos: [2.6, 2.0, 12.0], look: [0.35, 1.1, 0] },
    'chem-stoich': { pos: [0, 2.2, 10.8], look: [0, 0, 0] },
    'chem-atomic': { pos: [0.6, 2.2, 15.6], look: [0.4, 0.2, 0] },
    'phys-waves': { pos: [0, 10.5, 14.5], look: [0, 0, 0] },
    'phys-kepler': { pos: [0, 14.5, 16.5], look: [0, 0, 0] },
    'phys-projectile': { pos: [0.2, 2.0, 14.5], look: [0, 0.6, 0] },
    'phys-optics': { pos: [0.6, 0.4, 11.4], look: [0, 0, 0] },
    'phys-circuits': { pos: [0, 4.8, 9.6], look: [0, 0, 0] },
    'phys-energy': { pos: [0.3, 1.6, 11.4], look: [0.2, 0.2, 0] },
  };
  const camCfg = cams[expId];
  state.camTarget.set(...camCfg.pos);
  state.camLook.set(...camCfg.look);
  state.movingCam = !reducedMotion;
  if (reducedMotion) {
    camera.position.copy(state.camTarget);
    controls.target.copy(state.camLook);
  }
  renderQuiz(expId);
  renderBookCases(expId);
  renderExamTrainer(expId);
  renderConceptBridge(expId);
  renderHomeLab(expId);
  syncPanel(evaluateOnSelect);
}

function selectDiscipline(disc, targetExpId = null) {
  state.disc = EXPERIMENTS[disc] ? disc : 'bio';
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.disc === state.disc));
  });
  subTabsEl.innerHTML = '';
  for (const item of EXPERIMENTS[state.disc]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sub-btn';
    btn.role = 'tab';
    btn.dataset.exp = item.id;
    btn.textContent = item.label;
    btn.addEventListener('click', () => selectExperiment(item.id, false));
    subTabsEl.appendChild(btn);
  }
  const initialExp =
    targetExpId && EXPERIMENTS[state.disc].some((i) => i.id === targetExpId)
      ? targetExpId
      : EXPERIMENTS[state.disc][0].id;
  selectExperiment(initialExp, false);
}

function setPanelOpen(isOpen) {
  infoPanel.classList.toggle('collapsed', !isOpen);
  btnPanel.setAttribute('aria-expanded', String(isOpen));
  setTimeout(resize, 60);
}

// --- WIRE EVENTS -------------------------------------------------------------
document.querySelectorAll('.tab-btn').forEach((b) => {
  b.addEventListener('click', () => selectDiscipline(b.dataset.disc));
});

btnModeHs.addEventListener('click', () => setHsMode(!state.hsMode, true));

missionCta.addEventListener('click', () => {
  if (infoPanel.classList.contains('collapsed')) {
    setPanelOpen(true);
  }
  missionCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
});

studentNameInput.addEventListener('input', (e) => {
  state.studentName = e.target.value;
  saveStudentName(state.studentName);
});

btnLabSheet.addEventListener('click', () => {
  const query = formatExperimentQuery(state.exp, getShareableParams());
  const shareUrl = `${window.location.origin}${window.location.pathname}${query}`;
  const metrics = getCurrentMetricsList();
  if (state.exp === 'bio-microscopy' && state.microSeg) {
    metrics.push({ label: 'Umbral Otsu', value: String(state.microSeg.threshold) });
    metrics.push({ label: 'Área media', value: `${state.microSeg.meanAreaUm2.toFixed(1)} µm²` });
  }
  const md = generateStudentLabReportMarkdown({
    studentName: state.studentName.trim() || 'Estudiante',
    moduleId: state.exp,
    metrics,
    readout: panelReadout.textContent,
    missionCompleted: completedMissions.has(state.exp),
    completedCount: completedMissions.size,
    shareUrl,
    exportedAt: new Date().toISOString().slice(0, 10),
  });
  const filename = `Ficha-Lab-${state.exp}.md`;
  downloadTextFile(md, filename, 'text/markdown;charset=utf-8');
  statusLine.textContent = `Ficha Lab descargada (${completedMissions.size}/${TOTAL_MODULES} misiones): ${filename}`;
});

// 1A DNA
document.getElementById('dna-gene').addEventListener('change', (e) => {
  state.geneId = e.target.value;
  state.dnaSeq = getGenePreset(state.geneId).sequence;
  state.dnaMutIdx = -1;
  rebuildDna();
  syncPanel(true);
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
  const unlocked = syncPanel(true);
  panelReadout.textContent = res.explanationEs;
  if (!unlocked) {
    statusLine.textContent = `1A Mutación puntual aplicada en base ${res.index + 1}.`;
  }
});
document.getElementById('dna-reset').addEventListener('click', () => {
  state.dnaSeq = getGenePreset(state.geneId).sequence;
  state.dnaMutIdx = -1;
  state.dnaTranscribing = false;
  state.dnaProg = 0;
  document.getElementById('dna-transcribe').dataset.active = 'false';
  rebuildDna();
  syncPanel(false);
});

// 1B Neuron
document.getElementById('neuron-fire').addEventListener('click', () => {
  state.impulseActive = true;
  state.impulseT = 0;
  state.synapseProg = 0;
  evaluateCurrentMission(true);
});
document.getElementById('neuron-demyelin').addEventListener('click', (e) => {
  state.demyelinated = !state.demyelinated;
  e.currentTarget.dataset.active = String(state.demyelinated);
  e.currentTarget.textContent = state.demyelinated ? 'Restaurar Mielina' : 'Simular Desmielinización';
  syncPanel(true);
});

// 1C Microscopy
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
  syncPanel(true);
});
document.getElementById('micro-sample').addEventListener('click', () => {
  loadSyntheticMicroSample(state.microSeed + 1, true);
});
document.getElementById('micro-upload').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleMicroscopyUpload(file);
  e.target.value = '';
});

// 1D Cell & Mitosis
document.getElementById('cell-type').addEventListener('change', (e) => {
  state.cellType = e.target.value === CELL_TYPES.VEGETAL ? CELL_TYPES.VEGETAL : CELL_TYPES.ANIMAL;
  rebuildCellScene();
  syncPanel(true);
});
document.getElementById('mitosis-prog').addEventListener('input', (e) => {
  state.mitosisProg = Number(e.target.value);
  state.mitosisPlaying = false;
  const playBtn = document.getElementById('mitosis-play');
  playBtn.dataset.active = 'false';
  playBtn.textContent = 'Animar Mitosis';
  document.getElementById('mitosis-prog-val').textContent = `${Math.round(state.mitosisProg * 100)}%`;
  rebuildCellScene();
  syncPanel(true);
});
document.getElementById('mitosis-play').addEventListener('click', (e) => {
  if (!state.mitosisPlaying && state.mitosisProg >= 0.99) {
    state.mitosisProg = 0;
    document.getElementById('mitosis-prog').value = '0';
    document.getElementById('mitosis-prog-val').textContent = '0%';
    rebuildCellScene();
  }
  state.mitosisPlaying = !state.mitosisPlaying;
  e.currentTarget.dataset.active = String(state.mitosisPlaying);
  e.currentTarget.textContent = state.mitosisPlaying ? 'Pausar Mitosis' : 'Animar Mitosis';
});

// 2A VSEPR
document.querySelectorAll('.mol-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.molId = btn.dataset.mol;
    document.querySelectorAll('.mol-btn').forEach((b) => {
      b.classList.toggle('btn-solid', b === btn);
      b.classList.toggle('btn-quiet', b !== btn);
    });
    rebuildVsepr(state.molId);
    syncPanel(true);
  });
});
document.getElementById('chem-temp').addEventListener('input', (e) => {
  state.chemTempK = Number(e.target.value);
  document.getElementById('chem-temp-val').textContent = `${state.chemTempK} K`;
  syncPanel(true);
});

// 2B Kinetics
document.getElementById('kin-catalyst').addEventListener('click', (e) => {
  state.catalyzed = !state.catalyzed;
  e.currentTarget.dataset.active = String(state.catalyzed);
  catalystRing.visible = state.catalyzed;
  syncPanel(true);
});
document.getElementById('kin-temp').addEventListener('input', (e) => {
  state.kinTempK = Number(e.target.value);
  document.getElementById('kin-temp-val').textContent = `${state.kinTempK} K`;
  syncPanel(true);
});
document.getElementById('kin-reset').addEventListener('click', () => {
  resetKinetics();
  syncPanel(false);
});

// 2C Acid-Base pH
document.getElementById('ph-acid').addEventListener('change', (e) => {
  if (ACID_PRESETS[e.target.value]) {
    state.phAcid = e.target.value;
    rebuildPhScene();
    syncPanel(true);
  }
});
document.getElementById('ph-indicator').addEventListener('change', (e) => {
  if (INDICATORS[e.target.value]) {
    state.phIndicator = e.target.value;
    rebuildPhScene();
    syncPanel(true);
  }
});
document.getElementById('ph-base-ml').addEventListener('input', (e) => {
  state.phBaseMl = Number(e.target.value);
  document.getElementById('ph-base-ml-val').textContent = `${state.phBaseMl.toFixed(1)} mL`;
  rebuildPhScene();
  syncPanel(true);
});
document.getElementById('ph-neutralize').addEventListener('click', () => {
  state.phBaseMl = 0;
  document.getElementById('ph-base-ml').value = '0';
  document.getElementById('ph-base-ml-val').textContent = '0.0 mL';
  rebuildPhScene();
  syncPanel(false);
});

// 2D Ideal Gas
document.getElementById('gas-species').addEventListener('change', (e) => {
  if (GAS_SPECIES[e.target.value]) {
    state.gasSpecies = e.target.value;
    rebuildGasScene();
    syncPanel(true);
  }
});
document.getElementById('gas-vol').addEventListener('input', (e) => {
  state.gasVolL = Number(e.target.value);
  document.getElementById('gas-vol-val').textContent = `${state.gasVolL.toFixed(1)} L`;
  rebuildGasScene();
  syncPanel(true);
});
document.getElementById('gas-temp').addEventListener('input', (e) => {
  state.gasTempK = Number(e.target.value);
  document.getElementById('gas-temp-val').textContent = `${state.gasTempK} K`;
  rebuildGasScene();
  syncPanel(true);
});
document.getElementById('gas-moles').addEventListener('input', (e) => {
  state.gasMoles = Number(e.target.value);
  document.getElementById('gas-moles-val').textContent = `${state.gasMoles.toFixed(1)} mol`;
  rebuildGasScene();
  syncPanel(true);
});

// 3A Waves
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
    syncPanel(true);
  });
}

// 3B Kepler
document.getElementById('kep-mass').addEventListener('input', (e) => {
  state.keplerGm = Number(e.target.value);
  document.getElementById('kep-mass-val').textContent = String(state.keplerGm);
  syncPanel(true);
});
document.getElementById('kep-vel').addEventListener('input', (e) => {
  state.keplerV0 = Number(e.target.value);
  document.getElementById('kep-vel-val').textContent = state.keplerV0.toFixed(2);
  syncPanel(true);
});
document.getElementById('kep-launch').addEventListener('click', () => {
  launchKepler();
  syncPanel(true);
});

// 3C Projectiles
function resetProjPreview() {
  const pm = computeProjectileMetrics(getProjectileState());
  state.projPlaying = false;
  state.projT = pm.flightTimeS * 0.36;
  rebuildProjectileScene();
  syncPanel(true);
}
document.getElementById('proj-world').addEventListener('change', (e) => {
  if (GRAVITY_WORLDS[e.target.value]) {
    state.projWorld = e.target.value;
    resetProjPreview();
  }
});
document.getElementById('proj-angle').addEventListener('input', (e) => {
  state.projAngleDeg = Number(e.target.value);
  document.getElementById('proj-angle-val').textContent = `${state.projAngleDeg}°`;
  resetProjPreview();
});
document.getElementById('proj-v0').addEventListener('input', (e) => {
  state.projV0 = Number(e.target.value);
  document.getElementById('proj-v0-val').textContent = `${state.projV0.toFixed(1)} m/s`;
  resetProjPreview();
});
document.getElementById('proj-target').addEventListener('input', (e) => {
  state.projTargetM = Number(e.target.value);
  document.getElementById('proj-target-val').textContent = `${state.projTargetM} m`;
  resetProjPreview();
});
document.getElementById('proj-fire').addEventListener('click', () => {
  state.projT = 0;
  state.projPlaying = true;
  lastProjRenderT = -1;
  rebuildProjectileScene();
  syncPanel(true);
});

// 3D Snell Optics
document.getElementById('opt-m1').addEventListener('change', (e) => {
  if (OPTICAL_MEDIA[e.target.value]) {
    state.optM1 = e.target.value;
    rebuildOpticsScene();
    syncPanel(true);
  }
});
document.getElementById('opt-m2').addEventListener('change', (e) => {
  if (OPTICAL_MEDIA[e.target.value]) {
    state.optM2 = e.target.value;
    rebuildOpticsScene();
    syncPanel(true);
  }
});
document.getElementById('opt-angle').addEventListener('input', (e) => {
  state.optAngleDeg = Number(e.target.value);
  document.getElementById('opt-angle-val').textContent = `${state.optAngleDeg}°`;
  rebuildOpticsScene();
  syncPanel(true);
});

// 1E Osmosis
document.getElementById('osm-cell').addEventListener('change', (e) => {
  if (OSMOSIS_CELL_PRESETS[e.target.value]) {
    state.osmCellType = e.target.value;
    state.osmInteracted = true;
    rebuildOsmosisScene();
    syncPanel(true);
  }
});
document.getElementById('osm-solute').addEventListener('change', (e) => {
  if (SOLUTE_PRESETS[e.target.value]) {
    state.osmSoluteId = e.target.value;
    state.osmInteracted = true;
    rebuildOsmosisScene();
    syncPanel(true);
  }
});
document.getElementById('osm-conc').addEventListener('input', (e) => {
  state.osmExtConcM = Number(e.target.value);
  state.osmInteracted = true;
  document.getElementById('osm-conc-val').textContent = `${state.osmExtConcM.toFixed(2)} M`;
  rebuildOsmosisScene();
  syncPanel(true);
});

// 2E Stoichiometry
document.getElementById('stoich-rxn').addEventListener('change', (e) => {
  if (REACTION_PRESETS[e.target.value]) {
    state.stoichRxn = e.target.value;
    rebuildStoichScene();
    syncPanel(true);
  }
});
document.getElementById('stoich-m1').addEventListener('input', (e) => {
  state.stoichM1 = Number(e.target.value);
  document.getElementById('stoich-m1-val').textContent = `${state.stoichM1.toFixed(2)} mol`;
  rebuildStoichScene();
  syncPanel(true);
});
document.getElementById('stoich-m2').addEventListener('input', (e) => {
  state.stoichM2 = Number(e.target.value);
  document.getElementById('stoich-m2-val').textContent = `${state.stoichM2.toFixed(2)} mol`;
  rebuildStoichScene();
  syncPanel(true);
});

// 3E DC Circuits
const validCircTopos = new Set(CIRCUIT_TOPOLOGIES.map((t) => t.id));
document.getElementById('circ-topo').addEventListener('change', (e) => {
  if (validCircTopos.has(e.target.value)) {
    state.circTopo = e.target.value;
    rebuildCircuitScene();
    syncPanel(true);
  }
});
document.getElementById('circ-volt').addEventListener('input', (e) => {
  state.circVolt = Number(e.target.value);
  document.getElementById('circ-volt-val').textContent = `${state.circVolt} V`;
  rebuildCircuitScene();
  syncPanel(true);
});
document.getElementById('circ-r1').addEventListener('input', (e) => {
  state.circR1 = Number(e.target.value);
  document.getElementById('circ-r1-val').textContent = `${state.circR1} Ω`;
  rebuildCircuitScene();
  syncPanel(true);
});
document.getElementById('circ-r2').addEventListener('input', (e) => {
  state.circR2 = Number(e.target.value);
  document.getElementById('circ-r2-val').textContent = `${state.circR2} Ω`;
  rebuildCircuitScene();
  syncPanel(true);
});
document.getElementById('circ-switch').addEventListener('click', (e) => {
  state.circSwitch = !state.circSwitch;
  e.currentTarget.dataset.active = String(state.circSwitch);
  e.currentTarget.textContent = state.circSwitch ? 'Interruptor: ON' : 'Interruptor: OFF';
  rebuildCircuitScene();
  syncPanel(true);
});

// 1F Mendel Genetics
document.getElementById('mendel-trait').addEventListener('change', (e) => {
  if (TRAIT_PRESETS[e.target.value]) {
    state.mendelTrait = e.target.value;
    state.mendelInteracted = true;
    syncMendelParentSelects();
    rebuildMendelScene();
    syncPanel(true);
  }
});
document.getElementById('mendel-p1').addEventListener('change', (e) => {
  state.mendelP1 = normalizeMendelGenotype(state.mendelTrait, e.target.value, 'p1');
  state.mendelInteracted = true;
  rebuildMendelScene();
  syncPanel(true);
});
document.getElementById('mendel-p2').addEventListener('change', (e) => {
  state.mendelP2 = normalizeMendelGenotype(state.mendelTrait, e.target.value, 'p2');
  state.mendelInteracted = true;
  rebuildMendelScene();
  syncPanel(true);
});

// 2F Atomic Orbitals & Bohr Flame Test
document.getElementById('atom-elem').addEventListener('change', (e) => {
  if (ELEMENT_CATALOG[e.target.value]) {
    state.atomSymbol = e.target.value;
    state.atomCharge = clampAtomCharge(state.atomSymbol, state.atomCharge);
    document.getElementById('atom-charge').value = String(state.atomCharge);
    rebuildAtomScene();
    syncPanel(true);
  }
});
document.getElementById('atom-charge').addEventListener('change', (e) => {
  state.atomCharge = clampAtomCharge(state.atomSymbol, e.target.value);
  document.getElementById('atom-charge').value = String(state.atomCharge);
  rebuildAtomScene();
  syncPanel(true);
});
document.getElementById('atom-excite').addEventListener('click', (e) => {
  state.atomExcited = !state.atomExcited;
  e.currentTarget.dataset.active = String(state.atomExcited);
  e.currentTarget.textContent = state.atomExcited ? 'Llama / Excitación: ON' : 'Llama / Excitación: OFF';
  rebuildAtomScene();
  syncPanel(true);
});

// 3F Harmonic Energy & Pendulum
document.getElementById('osc-system').addEventListener('change', (e) => {
  if (e.target.value === 'spring' || e.target.value === 'pendulum') {
    state.oscSystem = e.target.value;
    state.oscTimeS = 0;
    state.oscInteracted = true;
    rebuildOscScene();
    syncPanel(true);
  }
});
document.getElementById('osc-world').addEventListener('change', (e) => {
  if (OSCILLATOR_WORLDS[e.target.value]) {
    state.oscWorld = e.target.value;
    state.oscTimeS = 0;
    state.oscInteracted = true;
    rebuildOscScene();
    syncPanel(true);
  }
});
document.getElementById('osc-mass').addEventListener('input', (e) => {
  state.oscMassKg = Number(e.target.value);
  state.oscInteracted = true;
  document.getElementById('osc-mass-val').textContent = `${state.oscMassKg.toFixed(1)} kg`;
  rebuildOscScene();
  syncPanel(true);
});
document.getElementById('osc-k').addEventListener('input', (e) => {
  state.oscSpringK = Number(e.target.value);
  state.oscInteracted = true;
  document.getElementById('osc-k-val').textContent = `${Math.round(state.oscSpringK)} N/m`;
  rebuildOscScene();
  syncPanel(true);
});
document.getElementById('osc-len').addEventListener('input', (e) => {
  state.oscLengthM = Number(e.target.value);
  state.oscInteracted = true;
  document.getElementById('osc-len-val').textContent = `${state.oscLengthM.toFixed(1)} m`;
  rebuildOscScene();
  syncPanel(true);
});
document.getElementById('osc-damp').addEventListener('input', (e) => {
  state.oscDamping = Number(e.target.value);
  state.oscInteracted = true;
  document.getElementById('osc-damp-val').textContent = state.oscDamping.toFixed(2);
  rebuildOscScene();
  syncPanel(true);
});
document.getElementById('osc-release').addEventListener('click', () => {
  state.oscTimeS = 0;
  state.oscInteracted = true;
  rebuildOscScene();
  syncPanel(true);
});

// Exam Trainer: 1-click 3D verification
if (examDemo3dBtn) {
  examDemo3dBtn.addEventListener('click', () => {
    const questions = getExamQuestionsForModule(state.exp);
    const levelIdx = Math.max(0, Math.min(questions.length - 1, (state.examLevel || 1) - 1));
    const q = questions[levelIdx];
    if (q && q.demoParams) {
      applyModuleParams(q.moduleId, q.demoParams);
      syncPanel(true);
      statusLine.textContent = `Comprobación 3D aplicada (${q.levelLabelEs}): observa los valores en la escena.`;
    }
  });
}

// Export & Shell actions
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
  statusLine.textContent = `JSON exportado (${samples.length} muestras SI): ${filename}`;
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
btnPanel.addEventListener('click', () => {
  setPanelOpen(infoPanel.classList.contains('collapsed'));
});
document.getElementById('btn-close-panel').addEventListener('click', () => {
  setPanelOpen(false);
});
if (bridgeJumpBtn) {
  bridgeJumpBtn.addEventListener('click', () => {
    const targetId = bridgeJumpBtn.dataset.targetModule;
    const targetDisc = MODULE_DISCIPLINE_MAP[targetId];
    if (targetId && targetDisc) {
      selectDiscipline(targetDisc, targetId);
    }
  });
}

function resize() {
  const w = stageWrap.clientWidth;
  const h = stageWrap.clientHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  updatePlotDockClearance();
}
window.addEventListener('resize', resize);

// --- BOOT (RESTORE SHAREABLE URL STATE IF PRESENT) ---------------------------
function applyInitialShareableState() {
  const resolved = resolveShareableState(window.location);

  if (resolved) {
    const { moduleId, discipline, params } = resolved;
    if (params.mode === 'adv' || params.mode === 'advanced') {
      state.hsMode = false;
    }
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
    if (params.cell === CELL_TYPES.ANIMAL || params.cell === CELL_TYPES.VEGETAL) {
      if (moduleId === 'bio-osmosis' && params.cell === 'vegetal') {
        state.osmCellType = 'vegetal';
        document.getElementById('osm-cell').value = 'vegetal';
      } else {
        state.cellType = params.cell;
        document.getElementById('cell-type').value = params.cell;
      }
    }
    if (moduleId === 'bio-osmosis') {
      if (params.cell && OSMOSIS_CELL_PRESETS[params.cell.toLowerCase()]) {
        state.osmCellType = params.cell.toLowerCase();
        document.getElementById('osm-cell').value = state.osmCellType;
      }
      if (params.sol) {
        const solKey = Object.keys(SOLUTE_PRESETS).find((k) => k.toLowerCase() === params.sol.toLowerCase());
        if (solKey) {
          state.osmSoluteId = solKey;
          document.getElementById('osm-solute').value = solKey;
        }
      }
      if (params.conc !== undefined && Number.isFinite(Number(params.conc))) {
        state.osmExtConcM = Math.max(0.02, Math.min(0.45, Number(params.conc)));
        document.getElementById('osm-conc').value = String(state.osmExtConcM);
        document.getElementById('osm-conc-val').textContent = `${state.osmExtConcM.toFixed(2)} M`;
      }
    }
    if (moduleId === 'chem-stoich') {
      if (params.rxn && REACTION_PRESETS[params.rxn.toUpperCase()]) {
        state.stoichRxn = params.rxn.toUpperCase();
        document.getElementById('stoich-rxn').value = state.stoichRxn;
      }
      if (params.m1 !== undefined && Number.isFinite(Number(params.m1))) {
        state.stoichM1 = Math.max(0.5, Math.min(6.0, Number(params.m1)));
        document.getElementById('stoich-m1').value = String(state.stoichM1);
        document.getElementById('stoich-m1-val').textContent = `${state.stoichM1.toFixed(2)} mol`;
      }
      if (params.m2 !== undefined && Number.isFinite(Number(params.m2))) {
        state.stoichM2 = Math.max(0.5, Math.min(6.0, Number(params.m2)));
        document.getElementById('stoich-m2').value = String(state.stoichM2);
        document.getElementById('stoich-m2-val').textContent = `${state.stoichM2.toFixed(2)} mol`;
      }
    }
    if (moduleId === 'phys-circuits') {
      if (params.topo && validCircTopos.has(params.topo.toLowerCase())) {
        state.circTopo = params.topo.toLowerCase();
        document.getElementById('circ-topo').value = state.circTopo;
      }
      if (params.v !== undefined && Number.isFinite(Number(params.v))) {
        state.circVolt = Math.max(3, Math.min(24, Number(params.v)));
        document.getElementById('circ-volt').value = String(state.circVolt);
        document.getElementById('circ-volt-val').textContent = `${state.circVolt} V`;
      }
      if (params.r1 !== undefined && Number.isFinite(Number(params.r1))) {
        state.circR1 = Math.max(2, Math.min(24, Number(params.r1)));
        document.getElementById('circ-r1').value = String(state.circR1);
        document.getElementById('circ-r1-val').textContent = `${state.circR1} Ω`;
      }
      if (params.r2 !== undefined && Number.isFinite(Number(params.r2))) {
        state.circR2 = Math.max(2, Math.min(24, Number(params.r2)));
        document.getElementById('circ-r2').value = String(state.circR2);
        document.getElementById('circ-r2-val').textContent = `${state.circR2} Ω`;
      }
      if (params.sw === '0' || params.sw === 'false') {
        state.circSwitch = false;
        const swBtn = document.getElementById('circ-switch');
        swBtn.dataset.active = 'false';
        swBtn.textContent = 'Interruptor: OFF';
      }
    }
    if (moduleId === 'bio-mendel') {
      if (params.trait && TRAIT_PRESETS[params.trait.toUpperCase()]) {
        state.mendelTrait = params.trait.toUpperCase();
        document.getElementById('mendel-trait').value = state.mendelTrait;
      }
      if (params.p1) state.mendelP1 = String(params.p1);
      if (params.p2) state.mendelP2 = String(params.p2);
    }
    if (moduleId === 'chem-atomic') {
      if (params.elem) {
        const key = Object.keys(ELEMENT_CATALOG).find(
          (k) => k.toLowerCase() === String(params.elem).toLowerCase(),
        );
        if (key) {
          state.atomSymbol = key;
          document.getElementById('atom-elem').value = key;
        }
      }
      if (params.charge !== undefined && Number.isFinite(Number(params.charge))) {
        state.atomCharge = clampAtomCharge(state.atomSymbol, Number(params.charge));
        document.getElementById('atom-charge').value = String(state.atomCharge);
      }
      if (params.excited === '1' || params.excited === 'true') {
        state.atomExcited = true;
        const exBtn = document.getElementById('atom-excite');
        exBtn.dataset.active = 'true';
        exBtn.textContent = 'Llama / Excitación: ON';
      }
    }
    if (moduleId === 'phys-energy') {
      if (params.sys === 'spring' || params.sys === 'pendulum') {
        state.oscSystem = params.sys;
        document.getElementById('osc-system').value = params.sys;
      }
      if (params.world && OSCILLATOR_WORLDS[params.world.toUpperCase()]) {
        state.oscWorld = params.world.toUpperCase();
        document.getElementById('osc-world').value = state.oscWorld;
      }
      if (params.mass !== undefined && Number.isFinite(Number(params.mass))) {
        state.oscMassKg = Math.max(0.5, Math.min(4.0, Number(params.mass)));
        document.getElementById('osc-mass').value = String(state.oscMassKg);
        document.getElementById('osc-mass-val').textContent = `${state.oscMassKg.toFixed(1)} kg`;
      }
      if (params.k !== undefined && Number.isFinite(Number(params.k))) {
        state.oscSpringK = Math.max(10, Math.min(50, Number(params.k)));
        document.getElementById('osc-k').value = String(state.oscSpringK);
        document.getElementById('osc-k-val').textContent = `${Math.round(state.oscSpringK)} N/m`;
      }
      if (params.len !== undefined && Number.isFinite(Number(params.len))) {
        state.oscLengthM = Math.max(0.6, Math.min(2.6, Number(params.len)));
        document.getElementById('osc-len').value = String(state.oscLengthM);
        document.getElementById('osc-len-val').textContent = `${state.oscLengthM.toFixed(1)} m`;
      }
      if (params.damp !== undefined && Number.isFinite(Number(params.damp))) {
        state.oscDamping = Math.max(0, Math.min(0.2, Number(params.damp)));
        document.getElementById('osc-damp').value = String(state.oscDamping);
        document.getElementById('osc-damp-val').textContent = state.oscDamping.toFixed(2);
      }
    }
    if (params.prog !== undefined && Number.isFinite(Number(params.prog))) {
      state.mitosisProg = Math.max(0, Math.min(1, Number(params.prog)));
      document.getElementById('mitosis-prog').value = String(state.mitosisProg);
      document.getElementById('mitosis-prog-val').textContent = `${Math.round(state.mitosisProg * 100)}%`;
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
          state.kinTempK = Math.max(250, Math.min(600, temp));
          document.getElementById('kin-temp').value = String(state.kinTempK);
          document.getElementById('kin-temp-val').textContent = `${state.kinTempK} K`;
        } else if (moduleId === 'chem-gas') {
          state.gasTempK = Math.max(180, Math.min(650, temp));
          document.getElementById('gas-temp').value = String(state.gasTempK);
          document.getElementById('gas-temp-val').textContent = `${state.gasTempK} K`;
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
    if (params.acid && ACID_PRESETS[params.acid.toUpperCase()]) {
      state.phAcid = params.acid.toUpperCase();
      document.getElementById('ph-acid').value = state.phAcid;
    }
    if (params.ind && INDICATORS[params.ind.toLowerCase()]) {
      state.phIndicator = params.ind.toLowerCase();
      document.getElementById('ph-indicator').value = state.phIndicator;
    }
    if (params.ml !== undefined && Number.isFinite(Number(params.ml))) {
      state.phBaseMl = Math.max(0, Math.min(50, Number(params.ml)));
      document.getElementById('ph-base-ml').value = String(state.phBaseMl);
      document.getElementById('ph-base-ml-val').textContent = `${state.phBaseMl.toFixed(1)} mL`;
    }
    if (params.gas && GAS_SPECIES[params.gas.toUpperCase()]) {
      state.gasSpecies = params.gas.toUpperCase();
      document.getElementById('gas-species').value = state.gasSpecies;
    }
    if (params.vol !== undefined && Number.isFinite(Number(params.vol))) {
      state.gasVolL = Math.max(6, Math.min(45, Number(params.vol)));
      document.getElementById('gas-vol').value = String(state.gasVolL);
      document.getElementById('gas-vol-val').textContent = `${state.gasVolL.toFixed(1)} L`;
    }
    if (params.mol !== undefined && moduleId === 'chem-gas' && Number.isFinite(Number(params.mol))) {
      state.gasMoles = Math.max(0.4, Math.min(2.5, Number(params.mol)));
      document.getElementById('gas-moles').value = String(state.gasMoles);
      document.getElementById('gas-moles-val').textContent = `${state.gasMoles.toFixed(1)} mol`;
    }
    if (params.freq !== undefined && Number.isFinite(Number(params.freq))) {
      state.waveParams.frequency = Math.max(0.8, Math.min(2.8, Number(params.freq)));
      document.getElementById('phys-freq').value = String(state.waveParams.frequency);
      document.getElementById('phys-freq-val').textContent = `${state.waveParams.frequency.toFixed(1)} Hz`;
    }
    if (params.amp !== undefined && Number.isFinite(Number(params.amp))) {
      state.waveParams.amplitude = Math.max(0.3, Math.min(1.5, Number(params.amp)));
      document.getElementById('phys-amp').value = String(state.waveParams.amplitude);
      document.getElementById('phys-amp-val').textContent = state.waveParams.amplitude.toFixed(2);
    }
    if (params.phase !== undefined && Number.isFinite(Number(params.phase))) {
      state.waveParams.phaseOffset = Math.max(0, Math.min(Math.PI, Number(params.phase)));
      document.getElementById('phys-phase').value = String(state.waveParams.phaseOffset);
      document.getElementById('phys-phase-val').textContent = `${Math.round((state.waveParams.phaseOffset * 180) / Math.PI)}°`;
    }
    if (params.sep !== undefined && Number.isFinite(Number(params.sep))) {
      state.waveParams.sourceSeparation = Math.max(1.5, Math.min(7.0, Number(params.sep)));
      document.getElementById('phys-sep').value = String(state.waveParams.sourceSeparation);
      document.getElementById('phys-sep-val').textContent = `${state.waveParams.sourceSeparation.toFixed(1)} m`;
    }
    if (params.gm !== undefined && Number.isFinite(Number(params.gm))) {
      state.keplerGm = Math.max(15, Math.min(60, Number(params.gm)));
      document.getElementById('kep-mass').value = String(state.keplerGm);
      document.getElementById('kep-mass-val').textContent = String(state.keplerGm);
    }
    if (params.v0 !== undefined && Number.isFinite(Number(params.v0))) {
      if (moduleId === 'phys-projectile') {
        state.projV0 = Math.max(8, Math.min(30, Number(params.v0)));
        document.getElementById('proj-v0').value = String(state.projV0);
        document.getElementById('proj-v0-val').textContent = `${state.projV0.toFixed(1)} m/s`;
      } else {
        state.keplerV0 = Math.max(1.2, Math.min(4.4, Number(params.v0)));
        document.getElementById('kep-vel').value = String(state.keplerV0);
        document.getElementById('kep-vel-val').textContent = state.keplerV0.toFixed(2);
      }
    }
    if (params.world && GRAVITY_WORLDS[params.world.toUpperCase()]) {
      state.projWorld = params.world.toUpperCase();
      document.getElementById('proj-world').value = state.projWorld;
    }
    if (params.target !== undefined && Number.isFinite(Number(params.target))) {
      state.projTargetM = Math.max(12, Math.min(45, Number(params.target)));
      document.getElementById('proj-target').value = String(state.projTargetM);
      document.getElementById('proj-target-val').textContent = `${state.projTargetM} m`;
    }
    if (params.m1 && OPTICAL_MEDIA[params.m1.toUpperCase()]) {
      state.optM1 = params.m1.toUpperCase();
      document.getElementById('opt-m1').value = state.optM1;
    }
    if (params.m2 && OPTICAL_MEDIA[params.m2.toUpperCase()]) {
      state.optM2 = params.m2.toUpperCase();
      document.getElementById('opt-m2').value = state.optM2;
    }
    if (params.ang !== undefined && Number.isFinite(Number(params.ang))) {
      if (moduleId === 'phys-optics') {
        state.optAngleDeg = Math.max(0, Math.min(80, Number(params.ang)));
        document.getElementById('opt-angle').value = String(state.optAngleDeg);
        document.getElementById('opt-angle-val').textContent = `${state.optAngleDeg}°`;
      } else if (moduleId === 'phys-projectile') {
        state.projAngleDeg = Math.max(15, Math.min(80, Number(params.ang)));
        document.getElementById('proj-angle').value = String(state.projAngleDeg);
        document.getElementById('proj-angle-val').textContent = `${state.projAngleDeg}°`;
      }
    }

    rebuildDna();
    loadSyntheticMicroSample(state.microSeed, false);
    rebuildCellScene();
    rebuildOsmosisScene();
    syncMendelParentSelects();
    rebuildMendelScene();
    rebuildVsepr(state.molId);
    resetKinetics();
    rebuildPhScene();
    rebuildGasScene();
    rebuildStoichScene();
    rebuildAtomScene();
    launchKepler();
    state.projT = computeProjectileMetrics(getProjectileState()).flightTimeS * 0.36;
    rebuildProjectileScene();
    rebuildOpticsScene();
    rebuildCircuitScene();
    rebuildOscScene();
    setHsMode(state.hsMode, false);
    selectDiscipline(discipline, moduleId);
    if (!document.body.classList.contains('reel-mode')) {
      setPanelOpen(window.innerWidth > 860);
    }
    return;
  }

  rebuildDna();
  loadSyntheticMicroSample(state.microSeed, false);
  rebuildCellScene();
  rebuildOsmosisScene();
  syncMendelParentSelects();
  rebuildMendelScene();
  rebuildVsepr(state.molId);
  resetKinetics();
  rebuildPhScene();
  rebuildGasScene();
  rebuildStoichScene();
  rebuildAtomScene();
  launchKepler();
  state.projT = computeProjectileMetrics(getProjectileState()).flightTimeS * 0.36;
  rebuildProjectileScene();
  rebuildOpticsScene();
  rebuildCircuitScene();
  rebuildOscScene();
  setHsMode(true, false);
  selectDiscipline('bio');
  if (!document.body.classList.contains('reel-mode')) {
    setPanelOpen(window.innerWidth > 860);
  }
}

applyInitialShareableState();
resize();

const clock = new THREE.Clock();
let lastDnaBucket = -1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const spinScale = reducedMotion ? 0.15 : 1.0;

  if (state.movingCam) {
    const k = 1 - Math.exp(-dt * 5);
    camera.position.lerp(state.camTarget, k);
    controls.target.lerp(state.camLook, k);
    if (camera.position.distanceTo(state.camTarget) < 0.08) state.movingCam = false;
  }

  if (state.exp === 'bio-dna') {
    groups['bio-dna'].rotation.y += dt * 0.34 * spinScale;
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
    if (anySep || bucket !== lastDnaBucket) {
      lastDnaBucket = bucket;
      updateDnaTubes();
    }
    if (state.dnaTranscribing && !completedMissions.has('bio-dna')) {
      if (dnaPairs.length > 0 && state.dnaProg / dnaPairs.length >= 0.95) {
        evaluateCurrentMission(true);
      }
    }
  } else if (state.exp === 'bio-neuron') {
    groups['bio-neuron'].rotation.y += dt * 0.12 * spinScale;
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
        if (state.synapseProg >= 1.1) {
          state.impulseActive = false;
          vesicles.forEach((v) => { v.mesh.visible = false; });
        }
      }
    }
    plotValue.textContent = `${Math.round(mv) > 0 ? '+' : ''}${Math.round(mv)} mV`;
    panelReadout.textContent = classifyPhase(state.impulseActive ? Math.min(1, state.impulseT) : 0).ionEs;
    drawOscilloscope(mv);
  } else if (state.exp === 'bio-microscopy') {
    groups['bio-microscopy'].rotation.y += dt * 0.16 * spinScale;
    microStageGroup.position.y = THREE.MathUtils.lerp(
      microStageGroup.position.y,
      state.microFocusUm * 0.08,
      1 - Math.exp(-dt * 8),
    );
    const defocus = Math.abs(state.microFocusUm);
    const defocusSpread = 1 + defocus * 0.16;
    const defocusOpacity = Math.max(0.35, 0.92 - defocus * 0.1);
    for (const item of microCellMeshes) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 2.4 + item.phase) * 0.04;
      const s = item.baseScale * defocusSpread * pulse;
      item.mesh.scale.set(s, 0.42 * item.baseScale, s);
      item.mesh.material.opacity = defocusOpacity;
    }
  } else if (state.exp === 'bio-cell') {
    groups['bio-cell'].rotation.y += dt * 0.1 * spinScale;
    if (state.mitosisPlaying) {
      state.mitosisProg = Math.min(1, state.mitosisProg + dt * 0.14);
      document.getElementById('mitosis-prog').value = state.mitosisProg.toFixed(2);
      document.getElementById('mitosis-prog-val').textContent = `${Math.round(state.mitosisProg * 100)}%`;
      if (Math.abs(state.mitosisProg - lastMitosisRenderProg) >= 0.015 || state.mitosisProg >= 1) {
        rebuildCellScene();
        syncPanel(true);
      }
      if (state.mitosisProg >= 1) {
        state.mitosisPlaying = false;
        const playBtn = document.getElementById('mitosis-play');
        playBtn.dataset.active = 'false';
        playBtn.textContent = 'Animar Mitosis';
      }
    }
  } else if (state.exp === 'chem-vsepr') {
    groups['chem-vsepr'].rotation.y += dt * 0.3 * spinScale;
    const amp = reducedMotion ? 0 : Math.max(0, (state.chemTempK - 100) / 700) * 0.14;
    for (const a of chemAtoms) {
      a.mesh.position.set(
        a.base.x + Math.sin(t * 20 + a.ph) * amp,
        a.base.y + Math.cos(t * 23 + a.ph) * amp,
        a.base.z + Math.sin(t * 17 - a.ph) * amp,
      );
    }
  } else if (state.exp === 'chem-kinetics') {
    const speedScale = Math.sqrt(state.kinTempK / 300) * (reducedMotion ? 0.35 : 1);
    const prob = state.catalyzed ? 0.032 * speedScale : 0.0025 * speedScale;
    catalystRing.rotation.y += dt * 0.7 * spinScale;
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
  } else if (state.exp === 'chem-ph') {
    const stirBar = groups['chem-ph'].userData?.stirBar;
    const ions = groups['chem-ph'].userData?.ions;
    if (stirBar && !reducedMotion) stirBar.rotation.y += dt * 6.5;
    if (ions && !reducedMotion) ions.rotation.y += dt * 0.25;
  } else if (state.exp === 'chem-gas') {
    updateGasParticles(groups['chem-gas'], dt * (reducedMotion ? 0.35 : 1), null);
  } else if (state.exp === 'phys-waves') {
    updateWaves(t * (reducedMotion ? 0.25 : 1));
  } else if (state.exp === 'phys-kepler') {
    const step = stepKeplerOrbit(state.satPos, state.satVel, state.keplerGm, dt * 1.2 * (reducedMotion ? 0.4 : 1));
    state.satPos = step.pos;
    state.satVel = step.vel;
    satMesh.position.set(step.pos.x, step.pos.y, step.pos.z);
    state.trailPts.push(new THREE.Vector3(step.pos.x, step.pos.y, step.pos.z));
    if (state.trailPts.length > 260) state.trailPts.shift();
    trailGeo.setFromPoints(state.trailPts);
    if (Math.hypot(step.pos.x, step.pos.z) > 26) launchKepler();
  } else if (state.exp === 'phys-projectile') {
    if (state.projPlaying) {
      const ps = getProjectileState();
      const pm = computeProjectileMetrics(ps);
      state.projT = Math.min(pm.flightTimeS, state.projT + dt);
      if (state.projT - lastProjRenderT >= 0.045 || state.projT >= pm.flightTimeS) {
        rebuildProjectileScene();
        drawProjectileEnergyPlot(plotCtx, plotCanvas.width, plotCanvas.height, getProjectileState());
      }
      if (state.projT >= pm.flightTimeS) {
        state.projPlaying = false;
        syncPanel(true);
      }
    }
  } else if (state.exp === 'phys-optics') {
    const snell = groups['phys-optics'].userData?.snell;
    if (snell?.totalInternalReflection && !reducedMotion && t - lastOpticsPulseT >= 0.08) {
      lastOpticsPulseT = t;
      state.optPulsePhase = (state.optPulsePhase + 0.05) % 1;
      rebuildOpticsScene();
    }
  } else if (state.exp === 'bio-osmosis') {
    updateOsmosisParticles(groups['bio-osmosis'], dt * (reducedMotion ? 0.3 : 1), getOsmosisState());
  } else if (state.exp === 'chem-stoich') {
    groups['chem-stoich'].rotation.y += dt * 0.08 * spinScale;
  } else if (state.exp === 'phys-circuits') {
    updateCircuitElectrons(groups['phys-circuits'], dt * (reducedMotion ? 0.3 : 1), getCircuitState());
  } else if (state.exp === 'chem-atomic') {
    updateAtomElectrons(groups['chem-atomic'], dt * (reducedMotion ? 0.3 : 1), getAtomStateParams());
  } else if (state.exp === 'phys-energy') {
    state.oscTimeS += dt * (reducedMotion ? 0.35 : 1);
    const os = getOscStateParams();
    updateOscillatorMotion(groups['phys-energy'], state.oscTimeS, os);
    drawOscillatorEnergyPlot(plotCtx, plotCanvas.width, plotCanvas.height, os, state.oscTimeS);
  }

  if (telemetryLastSampleT < 0 || t - telemetryLastSampleT >= 0.25) {
    telemetryLastSampleT = t;
    recordTelemetrySample(t);
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
