import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ELEMENT_SPECS, getMolecule, molarMass } from './science/chemistry.mjs';
import {
  BASE_COLORS,
  DEFAULT_CODING_SEQUENCE,
  applyPointMutation,
  buildDnaModel,
  translateMrna,
} from './science/genetics.mjs';
import { DEFAULT_WAVE_PARAMS, interferenceType, waveHeightAt } from './science/physics.mjs';

const canvas = document.getElementById('scene');
const stageWrap = document.getElementById('stage-wrap');
const statusLine = document.getElementById('status-line');
const hudTelemetry = document.getElementById('hud-telemetry');
const infoPanel = document.getElementById('info-panel');
const panelTitle = document.getElementById('panel-title');
const m1Label = document.getElementById('m1-label');
const m1Val = document.getElementById('m1-val');
const m2Label = document.getElementById('m2-label');
const m2Val = document.getElementById('m2-val');
const m3Label = document.getElementById('m3-label');
const m3Val = document.getElementById('m3-val');
const panelReadout = document.getElementById('panel-readout');
const panelGuide1 = document.getElementById('panel-guide-1');
const panelGuide2 = document.getElementById('panel-guide-2');

const tabButtons = document.querySelectorAll('.tab-btn');
const ctrlGroups = {
  bio: document.getElementById('ctrl-bio'),
  chem: document.getElementById('ctrl-chem'),
  phys: document.getElementById('ctrl-phys'),
};

const state = {
  activeLab: 'bio',
  cameraTargetPos: new THREE.Vector3(0, 0.8, 19),
  cameraLookAt: new THREE.Vector3(0, 0, 0),
  transitioningCam: false,
  // Bio
  bioSeq: DEFAULT_CODING_SEQUENCE,
  bioPlaying: true,
  bioTranscribing: false,
  bioProgress: 0,
  bioMutIdx: -1,
  bioMutCursor: 4,
  // Chem
  chemMolId: 'H2O',
  chemVibrate: false,
  // Phys
  physParams: { ...DEFAULT_WAVE_PARAMS },
};

// Scene & Camera
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070a0f, 0.02);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
camera.position.copy(state.cameraTargetPos);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 6;
controls.maxDistance = 36;
controls.addEventListener('start', () => {
  state.transitioningCam = false;
});

// 3-Point Studio Lighting
scene.add(new THREE.HemisphereLight(0xcbe5ff, 0x0b1220, 0.55));
const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
keyLight.position.set(11, 16, 14);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.72);
fillLight.position.set(-13, 4, 8);
scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.95);
rimLight.position.set(-8, -10, -14);
scene.add(rimLight);

// Lab Groups
const bioGroup = new THREE.Group();
const chemGroup = new THREE.Group();
const physGroup = new THREE.Group();
chemGroup.visible = false;
physGroup.visible = false;
scene.add(bioGroup, chemGroup, physGroup);

// ─── LAB 1: BIOLOGY (DNA -> mRNA) ─────────────────────────────────────────────
const RADIUS = 2.25;
const STEP_Y = 0.72;
const TWIST = 0.56;
const baseCapGeo = new THREE.CapsuleGeometry(0.11, RADIUS * 0.7, 8, 14);
baseCapGeo.rotateZ(Math.PI / 2);
const phosGeo = new THREE.SphereGeometry(0.2, 16, 16);
const mrnaGeo = new THREE.CapsuleGeometry(0.11, 0.5, 8, 12);
mrnaGeo.rotateZ(Math.PI / 2);

const bbMatA = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.24, clearcoat: 0.9 });
const bbMatB = new THREE.MeshPhysicalMaterial({ color: 0x64748b, roughness: 0.24, clearcoat: 0.9 });

let bioPairs = [];
let bioTubeL = null;
let bioTubeR = null;

function makePhysMat(hex, emissiveIntensity = 0.14) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.26,
    metalness: 0.12,
    clearcoat: 0.75,
    emissive: hex,
    emissiveIntensity,
  });
}

function updateBioTubes() {
  if (bioPairs.length < 2) return;
  if (bioTubeL) { bioGroup.remove(bioTubeL); bioTubeL.geometry.dispose(); }
  if (bioTubeR) { bioGroup.remove(bioTubeR); bioTubeR.geometry.dispose(); }
  const ptsL = bioPairs.map((n) => new THREE.Vector3(-Math.cos(n.angle) * (RADIUS + n.sep), n.y, Math.sin(n.angle) * (RADIUS + n.sep)));
  const ptsR = bioPairs.map((n) => new THREE.Vector3(Math.cos(n.angle) * (RADIUS + n.sep), n.y, -Math.sin(n.angle) * (RADIUS + n.sep)));
  bioTubeL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsL), bioPairs.length * 4, 0.11, 10, false), bbMatA);
  bioTubeR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsR), bioPairs.length * 4, 0.11, 10, false), bbMatB);
  bioGroup.add(bioTubeL, bioTubeR);
}

function rebuildBio() {
  for (const n of bioPairs) bioGroup.remove(n.row);
  bioPairs = [];
  const model = buildDnaModel(state.bioSeq);
  const halfH = ((model.pairs.length - 1) * STEP_Y) / 2;

  for (const p of model.pairs) {
    const y = halfH - p.index * STEP_Y;
    const angle = p.index * TWIST;
    const isMut = p.index === state.bioMutIdx;
    const row = new THREE.Group();
    row.position.y = y;
    row.rotation.y = angle;

    const left = new THREE.Group();
    const right = new THREE.Group();
    const mrna = new THREE.Group();

    const pL = new THREE.Mesh(phosGeo, bbMatA);
    pL.position.x = -RADIUS;
    left.add(pL);
    const pR = new THREE.Mesh(phosGeo, bbMatB);
    pR.position.x = RADIUS;
    right.add(pR);

    const cL = new THREE.Mesh(baseCapGeo, makePhysMat(isMut ? BASE_COLORS.MUTATION : BASE_COLORS[p.coding], isMut ? 0.85 : 0.15));
    cL.position.x = -RADIUS * 0.54;
    left.add(cL);
    const cR = new THREE.Mesh(baseCapGeo, makePhysMat(isMut ? BASE_COLORS.MUTATION : BASE_COLORS[p.template], isMut ? 0.85 : 0.15));
    cR.position.x = RADIUS * 0.54;
    right.add(cR);

    const mMesh = new THREE.Mesh(mrnaGeo, makePhysMat(p.mrna === 'U' ? BASE_COLORS.U : BASE_COLORS[p.mrna], 0.55));
    mrna.add(mMesh);
    mrna.visible = false;

    row.add(left, right, mrna);
    bioGroup.add(row);
    bioPairs.push({ index: p.index, y, angle, row, left, right, mrna, isMut, sep: 0 });
  }
  updateBioTubes();
}

// ─── LAB 2: CHEMISTRY (VSEPR 3D) ──────────────────────────────────────────────
let chemAtomMeshes = [];
const bondMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.2, clearcoat: 0.8 });

function buildCylinderBetween(p1, p2, radius = 0.095) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 12);
  const mesh = new THREE.Mesh(geo, bondMat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function rebuildChem(molId) {
  while (chemGroup.children.length > 0) chemGroup.remove(chemGroup.children[0]);
  chemAtomMeshes = [];
  const mol = getMolecule(molId);

  for (const a of mol.atoms) {
    const spec = ELEMENT_SPECS[a.element];
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius, 28, 28),
      makePhysMat(spec.color, a.element === 'O' ? 0.2 : 0.08),
    );
    const basePos = new THREE.Vector3(...a.pos);
    mesh.position.copy(basePos);
    chemGroup.add(mesh);
    chemAtomMeshes.push({ mesh, basePos, phase: Math.random() * Math.PI * 2 });
  }

  for (const b of mol.bonds) {
    const p1 = new THREE.Vector3(...mol.atoms[b.from].pos);
    const p2 = new THREE.Vector3(...mol.atoms[b.to].pos);
    if (b.order === 2) {
      const offset = new THREE.Vector3(0, 0, 0.13);
      chemGroup.add(buildCylinderBetween(p1.clone().add(offset), p2.clone().add(offset), 0.07));
      chemGroup.add(buildCylinderBetween(p1.clone().sub(offset), p2.clone().sub(offset), 0.07));
    } else {
      chemGroup.add(buildCylinderBetween(p1, p2, 0.095));
    }
  }
}

// ─── LAB 3: PHYSICS (3D WAVE INTERFERENCE) ────────────────────────────────────
const WAVE_SEGMENTS = 64;
const waveGeo = new THREE.PlaneGeometry(16, 16, WAVE_SEGMENTS, WAVE_SEGMENTS);
waveGeo.rotateX(-Math.PI / 2);
const waveColors = new Float32Array(waveGeo.attributes.position.count * 3);
waveGeo.setAttribute('color', new THREE.BufferAttribute(waveColors, 3));

const waveMat = new THREE.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.28,
  metalness: 0.15,
  clearcoat: 0.65,
  side: THREE.DoubleSide,
  wireframe: false,
});
const waveMesh = new THREE.Mesh(waveGeo, waveMat);
physGroup.add(waveMesh);

const emitterGeo = new THREE.SphereGeometry(0.24, 18, 18);
const emitterMat = makePhysMat(0x38bdf8, 1.4);
const emitterL = new THREE.Mesh(emitterGeo, emitterMat);
const emitterR = new THREE.Mesh(emitterGeo, emitterMat);
emitterL.position.set(-DEFAULT_WAVE_PARAMS.sourceSeparation / 2, 0.2, 0);
emitterR.position.set(DEFAULT_WAVE_PARAMS.sourceSeparation / 2, 0.2, 0);
physGroup.add(emitterL, emitterR);

function updateWaveMesh(t) {
  const pos = waveGeo.attributes.position;
  const col = waveGeo.attributes.color;
  const cLow = new THREE.Color(0x0f172a);
  const cMid = new THREE.Color(0x0284c7);
  const cHigh = new THREE.Color(0x38bdf8);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = waveHeightAt(x, z, t, state.physParams);
    pos.setY(i, y);

    const norm = Math.max(0, Math.min(1, (y + 1.5) / 3.0));
    if (norm < 0.5) tmp.lerpColors(cLow, cMid, norm * 2);
    else tmp.lerpColors(cMid, cHigh, (norm - 0.5) * 2);
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  waveGeo.computeVertexNormals();
}

// ─── PANEL & TAB SWITCHING ────────────────────────────────────────────────────
function syncPanelForLab() {
  if (state.activeLab === 'bio') {
    const chain = translateMrna(buildDnaModel(state.bioSeq).mrna);
    panelTitle.textContent = 'Biología · ADN → ARNm';
    m1Label.textContent = 'Codón';
    m1Val.textContent = chain[0]?.codon ?? 'AUG';
    m2Label.textContent = 'Aminoácido';
    m2Val.textContent = chain[0]?.aa ?? 'Met (Inicio)';
    m3Label.textContent = 'Estado';
    m3Val.textContent = state.bioMutIdx >= 0 ? `Mut pos ${state.bioMutIdx + 1}` : 'Intacto';
    panelGuide1.textContent = 'La doble hélice empareja A-T (2 enlaces H) y C-G (3 enlaces H) dentro de dos columnas de azúcar-fosfato.';
    panelGuide2.textContent = 'Durante la transcripción, la hélice se abre y sintetiza ARNm reemplazando Timina (T) por Uracilo (U).';
    hudTelemetry.textContent = `ADN · 21 nt · ${state.bioMutIdx >= 0 ? `Mut ${state.bioMutIdx + 1}` : 'Intacto'}`;
    statusLine.textContent = 'Biología Molecular: doble hélice de ADN. Usa Transcribir o Mutación Puntual.';
  } else if (state.activeLab === 'chem') {
    const mol = getMolecule(state.chemMolId);
    const mass = molarMass(state.chemMolId);
    panelTitle.textContent = `Química · ${mol.formula} (${mol.nameEs})`;
    m1Label.textContent = 'Ángulo';
    m1Val.textContent = `${mol.bondAngleDeg}°`;
    m2Label.textContent = 'Polaridad';
    m2Val.textContent = mol.polar ? 'Polar' : 'Apolar';
    m3Label.textContent = 'Masa';
    m3Val.textContent = `${mass} g/mol`;
    panelReadout.textContent = mol.summaryEs;
    panelGuide1.textContent = `Geometría: ${mol.geometryEs}. La repulsión entre pares de electrones define los ángulos 3D exactos.`;
    panelGuide2.textContent = 'Activa "Vibración Térmica" para visualizar cómo los enlaces oscilan alrededor de su longitud de equilibrio.';
    hudTelemetry.textContent = `${mol.formula} · ${mol.bondAngleDeg}° · ${mol.polar ? 'Polar' : 'Apolar'}`;
    statusLine.textContent = `Química Molecular: ${mol.nameEs} (${mol.geometryEs}).`;
  } else {
    const reg = interferenceType(state.physParams.phaseOffset);
    const deg = Math.round((state.physParams.phaseOffset * 180) / Math.PI);
    panelTitle.textContent = 'Física · Interferencia 3D';
    m1Label.textContent = 'Frecuencia';
    m1Val.textContent = `${state.physParams.frequency.toFixed(1)} Hz`;
    m2Label.textContent = 'Fase';
    m2Val.textContent = `${deg}°`;
    m3Label.textContent = 'Régimen';
    m3Val.textContent = reg.id === 'constructive' ? 'Constructiva' : reg.id === 'destructive' ? 'Destructiva' : 'Parcial';
    panelReadout.textContent = `Superposición de dos fuentes coherentes: ${reg.labelEs}.`;
    panelGuide1.textContent = 'Principio de superposición: en cada punto (x, z), la altura total es la suma de ambas ondas circulares.';
    panelGuide2.textContent = 'A 0° las crestas se suman (interferencia constructiva); a 180° (π rad) se cancelan en el eje central.';
    hudTelemetry.textContent = `Ondas · ${state.physParams.frequency.toFixed(1)} Hz · ${deg}°`;
    statusLine.textContent = `Física de Ondas: ${reg.labelEs}. Ajusta frecuencia, amplitud o fase.`;
  }
}

function switchLab(lab) {
  state.activeLab = lab;
  bioGroup.visible = lab === 'bio';
  chemGroup.visible = lab === 'chem';
  physGroup.visible = lab === 'phys';

  for (const btn of tabButtons) {
    btn.setAttribute('aria-selected', String(btn.dataset.lab === lab));
  }
  for (const [k, el] of Object.entries(ctrlGroups)) {
    el.classList.toggle('hidden', k !== lab);
  }

  if (lab === 'bio') {
    state.cameraTargetPos.set(0, 0.8, 19);
    state.cameraLookAt.set(0, 0, 0);
  } else if (lab === 'chem') {
    state.cameraTargetPos.set(0, 1.2, 8.2);
    state.cameraLookAt.set(0, 0, 0);
  } else {
    state.cameraTargetPos.set(0, 10.5, 14.5);
    state.cameraLookAt.set(0, 0, 0);
  }
  state.transitioningCam = true;
  syncPanelForLab();
}

for (const btn of tabButtons) {
  btn.addEventListener('click', () => switchLab(btn.dataset.lab));
}

// Biology Events
document.getElementById('bio-play').addEventListener('click', (e) => {
  state.bioPlaying = !state.bioPlaying;
  e.currentTarget.textContent = state.bioPlaying ? 'Pausar' : 'Reanudar';
});

document.getElementById('bio-transcribe').addEventListener('click', (e) => {
  state.bioTranscribing = !state.bioTranscribing;
  state.bioProgress = 0;
  e.currentTarget.dataset.active = String(state.bioTranscribing);
  e.currentTarget.textContent = state.bioTranscribing ? 'Detener Transcripción' : 'Transcribir a ARNm';
});

document.getElementById('bio-mutate').addEventListener('click', () => {
  const idx = state.bioMutCursor % (state.bioSeq.length - 3);
  state.bioMutCursor = idx + 3;
  const res = applyPointMutation(state.bioSeq, idx);
  state.bioSeq = res.mutatedSequence;
  state.bioMutIdx = res.index;
  rebuildBio();
  m1Val.textContent = `${res.originalCodon}→${res.mutatedCodon}`;
  m2Val.textContent = `${res.originalAa}→${res.mutatedAa}`;
  m3Val.textContent = res.impactType;
  panelReadout.textContent = res.explanationEs;
  hudTelemetry.textContent = `Pos ${res.index + 1} · ${res.originalCodon}→${res.mutatedCodon}`;
  const node = bioPairs[res.index];
  if (node) {
    state.cameraLookAt.set(0, node.y, 0);
    state.cameraTargetPos.set(0, node.y + 0.5, 13.5);
    state.transitioningCam = true;
  }
});

document.getElementById('bio-reset').addEventListener('click', () => {
  state.bioSeq = DEFAULT_CODING_SEQUENCE;
  state.bioMutIdx = -1;
  state.bioTranscribing = false;
  rebuildBio();
  syncPanelForLab();
});

// Chemistry Events
const molButtons = document.querySelectorAll('.mol-btn');
for (const btn of molButtons) {
  btn.addEventListener('click', () => {
    state.chemMolId = btn.dataset.mol;
    for (const b of molButtons) {
      b.classList.toggle('btn-solid', b === btn);
      b.classList.toggle('btn-quiet', b !== btn);
    }
    rebuildChem(state.chemMolId);
    syncPanelForLab();
  });
}

document.getElementById('chem-vibrate').addEventListener('click', (e) => {
  state.chemVibrate = !state.chemVibrate;
  e.currentTarget.dataset.active = String(state.chemVibrate);
});

// Physics Events
const physFreq = document.getElementById('phys-freq');
const physAmp = document.getElementById('phys-amp');
const physPhase = document.getElementById('phys-phase');
physFreq.addEventListener('input', () => {
  state.physParams.frequency = Number(physFreq.value);
  document.getElementById('phys-freq-val').textContent = state.physParams.frequency.toFixed(1);
  syncPanelForLab();
});
physAmp.addEventListener('input', () => {
  state.physParams.amplitude = Number(physAmp.value);
  document.getElementById('phys-amp-val').textContent = state.physParams.amplitude.toFixed(2);
});
physPhase.addEventListener('input', () => {
  state.physParams.phaseOffset = Number(physPhase.value);
  const deg = Math.round((state.physParams.phaseOffset * 180) / Math.PI);
  document.getElementById('phys-phase-val').textContent = `${deg}°`;
  syncPanelForLab();
});

// Reel & Panel Events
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

// Init
rebuildBio();
rebuildChem(state.chemMolId);
syncPanelForLab();
resize();

const clock = new THREE.Clock();
let lastBioBucket = -1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (state.transitioningCam) {
    const k = 1 - Math.exp(-dt * 5);
    camera.position.lerp(state.cameraTargetPos, k);
    controls.target.lerp(state.cameraLookAt, k);
    if (camera.position.distanceTo(state.cameraTargetPos) < 0.08) {
      state.transitioningCam = false;
    }
  }

  if (state.activeLab === 'bio') {
    if (state.bioPlaying) bioGroup.rotation.y += dt * 0.36;
    if (state.bioTranscribing) {
      state.bioProgress = Math.min(bioPairs.length + 2, state.bioProgress + dt * 2.8);
    } else {
      state.bioProgress = Math.max(0, state.bioProgress - dt * 5.5);
    }
    let anySep = false;
    for (const n of bioPairs) {
      const dist = state.bioProgress - n.index;
      const bubble = state.bioTranscribing ? Math.max(0, Math.min(1, 1 - Math.abs(dist - 1.2) / 4.2)) : 0;
      n.sep = THREE.MathUtils.lerp(n.sep, bubble * 1.4, 1 - Math.exp(-dt * 7));
      if (n.sep > 0.02) anySep = true;
      n.left.position.x = -n.sep;
      n.right.position.x = n.sep;
      n.mrna.visible = state.bioTranscribing && dist > 0.2;
      if (n.mrna.visible) {
        const drift = Math.min(2.4, dist * 0.26);
        n.mrna.position.set(drift, Math.sin(t * 2.2 + n.index * 0.5) * 0.07, 0.8 + drift * 0.3);
      }
    }
    const bucket = Math.round(state.bioProgress * 4);
    if (anySep || bucket !== lastBioBucket) {
      lastBioBucket = bucket;
      updateBioTubes();
    }
  } else if (state.activeLab === 'chem') {
    chemGroup.rotation.y += dt * 0.32;
    for (const a of chemAtomMeshes) {
      if (state.chemVibrate) {
        const j = 0.085;
        a.mesh.position.set(
          a.basePos.x + Math.sin(t * 18 + a.phase) * j,
          a.basePos.y + Math.cos(t * 21 + a.phase) * j,
          a.basePos.z + Math.sin(t * 16 - a.phase) * j,
        );
      } else {
        a.mesh.position.lerp(a.basePos, 1 - Math.exp(-dt * 8));
      }
    }
  } else {
    updateWaveMesh(t);
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
