/**
 * @fileoverview Escenas Fundacionales Esculpidas PBR (1A, 1B, 1C, 2A, 2B, 3A, 3B)
 * para open-science-3d-lab v6.1.0 - Direccion de Arte 3D de MARCO.
 *
 * Modulo ES puro, cero dependencias fuera de 'three', './marco_studio.mjs' y '../science/*.mjs'.
 */

import * as THREE from 'three';
import {
  makeBorosilicateGlassMat,
  makeLiquidMat,
  makeBrushedMetalMat,
  makeOrganicCellMat,
  makeEmissiveGlowMat,
  getPlanetTexture,
  enableGroupShadows,
} from './marco_studio.mjs';
import { BASE_COLORS, buildDnaModel } from '../science/genetics.mjs';
import { ELEMENT_SPECS, getMolecule } from '../science/chemistry.mjs';
import { FLUOROPHORE_PRESETS, OBJECTIVE_PRESETS } from '../science/microscopy.mjs';
import { waveHeightAt } from '../science/physics.mjs';

// -----------------------------------------------------------------------------
// Utilidades Compartidas de Geometria, Texturas y Limpieza
// -----------------------------------------------------------------------------

const localTexCache = new Map();

function hasDomCanvas() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

function clearGroup(group) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse?.((obj) => {
      if (obj.geometry && !obj.userData?.sharedGeometry) {
        obj.geometry.dispose?.();
      }
      if (obj.material && !obj.userData?.sharedMaterial) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.dispose?.();
        }
      }
    });
  }
}

/**
 * Construye una geometria tubular suavemente ahusada a lo largo de una curva 3D.
 * Ideal para dendritas biologicas, vainas de mielina y ramas organicas.
 */
function createTaperedTubeGeometry(curve, tubularSegments = 24, radiusStart = 0.2, radiusEnd = 0.04, radialSegments = 10, profileFn = null) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    const radius = profileFn
      ? profileFn(u, radiusStart, radiusEnd)
      : THREE.MathUtils.lerp(radiusStart, radiusEnd, u);

    const normal = frames.normals[i];
    const binormal = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      N.x = cos * normal.x + sin * binormal.x;
      N.y = cos * normal.y + sin * binormal.y;
      N.z = cos * normal.z + sin * binormal.z;
      N.normalize();

      v.x = P.x + radius * N.x;
      v.y = P.y + radius * N.y;
      v.z = P.z + radius * N.z;

      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(u, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Textura procedural de panel solar fotovoltaico azul con cuadricula plateada.
 */
function getSolarPanelTexture() {
  if (localTexCache.has('solar')) return localTexCache.get('solar');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 256, 128);
  bg.addColorStop(0, '#0f2862');
  bg.addColorStop(0.5, '#1d4ed8');
  bg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  // Cuadricula de celdas fotovoltaicas
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Micro-lineas colectoras finas
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.lineWidth = 1;
  for (let y = 8; y < 128; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  localTexCache.set('solar', tex);
  return tex;
}

/**
 * Textura de fondo optico con cuadricula de calibracion para la cuba de ondas.
 */
function getWaveTankFloorTexture() {
  if (localTexCache.has('waveFloor')) return localTexCache.get('waveFloor');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 320);
  grad.addColorStop(0, '#0f2238');
  grad.addColorStop(0.65, '#081322');
  grad.addColorStop(1, '#040912');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 32; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  localTexCache.set('waveFloor', tex);
  return tex;
}

/**
 * Textura de caratula para el manometro superior del reactor de cinetica.
 */
function getManometerDialTexture() {
  if (localTexCache.has('manometer')) return localTexCache.get('manometer');
  if (!hasDomCanvas()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Arco verde -> ambar -> rojo
  const arcs = [
    { start: 0.75 * Math.PI, end: 1.45 * Math.PI, color: '#10b981' },
    { start: 1.45 * Math.PI, end: 1.9 * Math.PI, color: '#f59e0b' },
    { start: 1.9 * Math.PI, end: 2.25 * Math.PI, color: '#ef4444' },
  ];
  for (const a of arcs) {
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 96, a.start, a.end);
    ctx.stroke();
  }

  // Marcas radiales
  ctx.strokeStyle = '#0f172a';
  for (let i = 0; i <= 12; i += 1) {
    const ang = 0.75 * Math.PI + (i / 12) * 1.5 * Math.PI;
    const r0 = i % 3 === 0 ? 74 : 84;
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(ang) * r0, 128 + Math.sin(ang) * r0);
    ctx.lineTo(128 + Math.cos(ang) * 106, 128 + Math.sin(ang) * 106);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('kPa', 128, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  localTexCache.set('manometer', tex);
  return tex;
}

// =============================================================================
// 1A: ADN B-DNA REALISTA CON SURCOS MAYOR/MENOR Y ARN POLIMERASA
// =============================================================================

const DNA_R = 2.25;
const DNA_STEP = 0.68;
const DNA_TWIST = 0.56;
const DNA_GROOVE_OFFSET = 2.35; // Desfase angular real (~135 deg) -> surco menor y mayor
const DNA_HALF_GROOVE = DNA_GROOVE_OFFSET * 0.5;
const DNA_CHORD_X = Math.cos(DNA_HALF_GROOVE) * DNA_R; // Desplazamiento asimetrico del puente
const DNA_CHORD_HALF_Z = Math.sin(DNA_HALF_GROOVE) * DNA_R;

function isPurine(base) {
  return base === 'A' || base === 'G';
}

/**
 * Construye una base nitrogenada esculpida:
 *  - Purina (A, G): doble anillo fusionado (hexagono + pentagono) mas largo
 *  - Pirimidina (T, C, U): anillo hexagonal compacto
 */
function buildNitrogenousBaseMesh(base, mat, dirSign) {
  const holder = new THREE.Group();
  const purine = isPurine(base);

  // Enlace glucosidico corto desde la pentosa
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 10), mat);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = dirSign * 0.18;
  holder.add(stem);

  if (purine) {
    // Anillo imidazol (pentagono) mas cercano al azucar
    const pent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 5), mat);
    pent.position.z = dirSign * 0.56;
    holder.add(pent);

    // Anillo pirimidina (hexagono) fusionado hacia el centro
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 6), mat);
    hex.position.z = dirSign * 1.02;
    holder.add(hex);

    // Borde de contacto hacia los puentes de hidrogeno
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.34), mat);
    tip.position.z = dirSign * 1.24;
    holder.add(tip);
  } else {
    // Anillo pirimidina unico compacto
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 6), mat);
    hex.position.z = dirSign * 0.64;
    holder.add(hex);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.28), mat);
    tip.position.z = dirSign * 0.9;
    holder.add(tip);
  }

  return holder;
}

/**
 * Construye el complejo enzimatico 3D ARN Polimerasa (capsula bilobulada organica translucida).
 */
function buildRnaPolymeraseComplex() {
  const poly = new THREE.Group();
  poly.name = 'rna-polymerase-complex';

  const shellMat = makeBorosilicateGlassMat(0x38bdf8, {
    transmission: 0.65,
    opacity: 0.55,
    roughness: 0.14,
    thickness: 0.8,
  });
  const lobeAccentMat = makeOrganicCellMat(0x0ea5e9, {
    transparent: true,
    opacity: 0.38,
    clearcoat: 0.85,
  });
  const activeSiteMat = makeEmissiveGlowMat(0x38bdf8, 1.35, {
    transparent: true,
    opacity: 0.82,
  });

  // Lobulo superior (subunidad beta)
  const upperLobe = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 1.45, 12, 24), shellMat);
  upperLobe.rotation.z = Math.PI / 2;
  upperLobe.position.set(0.55, 0.62, 0.35);
  upperLobe.scale.set(1.1, 0.85, 0.95);
  poly.add(upperLobe);

  // Lobulo inferior (subunidad beta-prima) formando la pinza catalitica
  const lowerLobe = new THREE.Mesh(new THREE.CapsuleGeometry(1.08, 1.35, 12, 24), shellMat);
  lowerLobe.rotation.z = Math.PI / 2;
  lowerLobe.position.set(0.45, -0.58, -0.25);
  lowerLobe.scale.set(1.05, 0.82, 0.92);
  poly.add(lowerLobe);

  // Puente dorsal enzimatico
  const bridge = new THREE.Mesh(new THREE.SphereGeometry(1.18, 22, 20), lobeAccentMat);
  bridge.position.set(-0.55, 0.0, 0.05);
  bridge.scale.set(0.85, 1.25, 1.15);
  poly.add(bridge);

  // Sitio catalitico Mg2+ luminoso en el centro de la hendidura
  const activeCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), activeSiteMat);
  activeCore.position.set(0.95, 0.0, 0.25);
  poly.add(activeCore);

  poly.visible = false;
  return poly;
}

function updateDnaBackboneTubes(group, dnaState) {
  const { pairs, strandMatA, strandMatB } = dnaState;
  if (!pairs || pairs.length < 2) return;

  if (dnaState.tubeA) {
    group.remove(dnaState.tubeA);
    dnaState.tubeA.geometry.dispose();
  }
  if (dnaState.tubeB) {
    group.remove(dnaState.tubeB);
    dnaState.tubeB.geometry.dispose();
  }

  const ptsA = [];
  const ptsB = [];
  for (const n of pairs) {
    const rotY = n.midAngle;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);

    const lxA = DNA_CHORD_X;
    const lzA = -(DNA_CHORD_HALF_Z + n.sep);
    ptsA.push(new THREE.Vector3(lxA * cosY + lzA * sinY, n.y, -lxA * sinY + lzA * cosY));

    const lxB = DNA_CHORD_X;
    const lzB = DNA_CHORD_HALF_Z + n.sep;
    ptsB.push(new THREE.Vector3(lxB * cosY + lzB * sinY, n.y, -lxB * sinY + lzB * cosY));
  }

  const curveA = new THREE.CatmullRomCurve3(ptsA);
  const curveB = new THREE.CatmullRomCurve3(ptsB);
  dnaState.tubeA = new THREE.Mesh(new THREE.TubeGeometry(curveA, pairs.length * 5, 0.115, 12, false), strandMatA);
  dnaState.tubeB = new THREE.Mesh(new THREE.TubeGeometry(curveB, pairs.length * 5, 0.115, 12, false), strandMatB);
  dnaState.tubeA.castShadow = true;
  dnaState.tubeA.receiveShadow = true;
  dnaState.tubeB.castShadow = true;
  dnaState.tubeB.receiveShadow = true;
  group.add(dnaState.tubeA, dnaState.tubeB);
}

function updateMrnaRibbon(group, dnaState) {
  const { pairs, mrnaRibbonMat } = dnaState;
  if (dnaState.mrnaTube) {
    group.remove(dnaState.mrnaTube);
    dnaState.mrnaTube.geometry.dispose();
    dnaState.mrnaTube = null;
  }

  const pts = [];
  for (const n of pairs) {
    if (!n.mrna.visible) continue;
    const rotY = n.midAngle;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const lx = n.mrna.position.x;
    const ly = n.y + n.mrna.position.y;
    const lz = n.mrna.position.z;
    pts.push(new THREE.Vector3(lx * cosY + lz * sinY, ly, -lx * sinY + lz * cosY));
  }

  if (pts.length >= 2) {
    const curve = new THREE.CatmullRomCurve3(pts);
    dnaState.mrnaTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.max(12, pts.length * 4), 0.085, 10, false),
      mrnaRibbonMat,
    );
    group.add(dnaState.mrnaTube);
  }
}

export function rebuildRealisticDna(group, { dnaSeq, dnaMutIdx = -1 } = {}) {
  clearGroup(group);

  const model = buildDnaModel(dnaSeq);
  const halfH = ((model.pairs.length - 1) * DNA_STEP) / 2;

  const strandMatA = makeBrushedMetalMat(0xcbd5e1, { metalness: 0.78, roughness: 0.22 });
  const strandMatB = makeBrushedMetalMat(0x94a3b8, { metalness: 0.78, roughness: 0.26 });
  const sugarMatA = makeBrushedMetalMat(0xe2e8f0, { metalness: 0.55, roughness: 0.28 });
  const sugarMatB = makeBrushedMetalMat(0x94a3b8, { metalness: 0.55, roughness: 0.32 });
  const hBondMat = makeEmissiveGlowMat(0xe0f2fe, 1.35);
  const mrnaRibbonMat = makeEmissiveGlowMat(0xf43f5e, 0.95);
  const mutRingMat = makeEmissiveGlowMat(BASE_COLORS.MUTATION, 1.6, { transparent: true, opacity: 0.85 });

  const phosGeo = new THREE.SphereGeometry(0.185, 16, 16);
  const pentoseGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.08, 5);
  const hDotGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const hBarGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.42, 8);
  hBarGeo.rotateX(Math.PI / 2);

  const pairs = [];

  for (const p of model.pairs) {
    const y = halfH - p.index * DNA_STEP;
    const angleA = p.index * DNA_TWIST;
    const midAngle = angleA + DNA_HALF_GROOVE;
    const isMut = p.index === dnaMutIdx;

    const row = new THREE.Group();
    row.position.y = y;
    row.rotation.y = midAngle;

    const left = new THREE.Group();
    const right = new THREE.Group();
    const hBondsGroup = new THREE.Group();
    const mrna = new THREE.Group();

    // Fosfato + anillo pentosa desoxirribosa en hebra codificante (left: z = -DNA_CHORD_HALF_Z)
    const phL = new THREE.Mesh(phosGeo, strandMatA);
    phL.position.set(DNA_CHORD_X, 0, -DNA_CHORD_HALF_Z);
    phL.userData.sharedGeometry = true;
    phL.userData.sharedMaterial = true;
    left.add(phL);

    const sugarL = new THREE.Mesh(pentoseGeo, sugarMatA);
    sugarL.position.set(DNA_CHORD_X, 0.04, -DNA_CHORD_HALF_Z + 0.26);
    sugarL.rotation.z = 0.25;
    sugarL.userData.sharedGeometry = true;
    sugarL.userData.sharedMaterial = true;
    left.add(sugarL);

    // Fosfato + anillo pentosa desoxirribosa en hebra molde (right: z = +DNA_CHORD_HALF_Z)
    const phR = new THREE.Mesh(phosGeo, strandMatB);
    phR.position.set(DNA_CHORD_X, 0, DNA_CHORD_HALF_Z);
    phR.userData.sharedGeometry = true;
    phR.userData.sharedMaterial = true;
    right.add(phR);

    const sugarR = new THREE.Mesh(pentoseGeo, sugarMatB);
    sugarR.position.set(DNA_CHORD_X, -0.04, DNA_CHORD_HALF_Z - 0.26);
    sugarR.rotation.z = -0.25;
    sugarR.userData.sharedGeometry = true;
    sugarR.userData.sharedMaterial = true;
    right.add(sugarR);

    // Bases nitrogenadas diferenciadas (Purina doble anillo vs Pirimidina anillo simple)
    const matL = isMut
      ? makeEmissiveGlowMat(BASE_COLORS.MUTATION, 1.5)
      : makeOrganicCellMat(BASE_COLORS[p.coding], { clearcoat: 0.72, emissiveIntensity: 0.14 });
    const matR = isMut
      ? makeEmissiveGlowMat(BASE_COLORS.MUTATION, 1.5)
      : makeOrganicCellMat(BASE_COLORS[p.template], { clearcoat: 0.72, emissiveIntensity: 0.14 });

    const baseL = buildNitrogenousBaseMesh(p.coding, matL, +1);
    baseL.position.set(DNA_CHORD_X, 0, -DNA_CHORD_HALF_Z + 0.34);
    left.add(baseL);

    const baseR = buildNitrogenousBaseMesh(p.template, matR, -1);
    baseR.position.set(DNA_CHORD_X, 0, DNA_CHORD_HALF_Z - 0.34);
    right.add(baseR);

    // Puentes de hidrogeno explicitos (2 para A=T, 3 para C=G)
    const bondCount = p.hydrogenBonds || (p.coding === 'C' || p.coding === 'G' ? 3 : 2);
    const centerShiftZ = isPurine(p.coding) ? 0.16 : -0.16;
    const xOffsets = bondCount === 3 ? [-0.14, 0, 0.14] : [-0.09, 0.09];
    for (const dx of xOffsets) {
      const bar = new THREE.Mesh(hBarGeo, hBondMat);
      bar.position.set(DNA_CHORD_X + dx, 0, centerShiftZ);
      bar.userData.sharedGeometry = true;
      bar.userData.sharedMaterial = true;
      hBondsGroup.add(bar);

      for (const dz of [-0.12, 0.12]) {
        const dot = new THREE.Mesh(hDotGeo, hBondMat);
        dot.position.set(DNA_CHORD_X + dx, 0, centerShiftZ + dz);
        dot.userData.sharedGeometry = true;
        dot.userData.sharedMaterial = true;
        hBondsGroup.add(dot);
      }
    }

    // Halo visual si es base mutada
    if (isMut) {
      const mutHalo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 10, 28), mutRingMat);
      mutHalo.position.set(DNA_CHORD_X, 0, centerShiftZ);
      mutHalo.userData.sharedMaterial = true;
      mutHalo.userData.noShadow = true;
      hBondsGroup.add(mutHalo);
    }

    // Nucleotido emergente de ARNm
    const mrnaColor = p.mrna === 'U' ? BASE_COLORS.U : BASE_COLORS[p.mrna];
    const mrnaMat = makeEmissiveGlowMat(mrnaColor, 0.85);
    const mrnaBase = buildNitrogenousBaseMesh(p.mrna, mrnaMat, -1);
    mrnaBase.scale.setScalar(0.75);
    mrna.add(mrnaBase);
    const mrnaPhos = new THREE.Mesh(phosGeo, mrnaRibbonMat);
    mrnaPhos.scale.setScalar(0.72);
    mrnaPhos.userData.sharedGeometry = true;
    mrnaPhos.userData.sharedMaterial = true;
    mrna.add(mrnaPhos);
    mrna.visible = false;

    row.add(left, right, hBondsGroup, mrna);
    group.add(row);

    pairs.push({
      index: p.index,
      y,
      angleA,
      midAngle,
      row,
      left,
      right,
      hBondsGroup,
      mrna,
      sep: 0,
    });
  }

  const polymerase = buildRnaPolymeraseComplex();
  group.add(polymerase);

  const dnaState = {
    pairs,
    halfH,
    strandMatA,
    strandMatB,
    mrnaRibbonMat,
    polymerase,
    tubeA: null,
    tubeB: null,
    mrnaTube: null,
    lastBucket: -1,
  };
  group.userData.dnaState = dnaState;

  updateDnaBackboneTubes(group, dnaState);
  enableGroupShadows(group);

  return { pairCount: pairs.length };
}

export function updateRealisticDna(group, { dnaTranscribing = false, dnaProg = 0, timeS = 0, dt = 0.016 } = {}) {
  const dnaState = group?.userData?.dnaState;
  if (!dnaState || !dnaState.pairs.length) return;

  const { pairs, halfH, polymerase } = dnaState;
  const safeDt = Math.max(0, Math.min(0.05, dt));
  const lerpFactor = 1 - Math.exp(-safeDt * 7.5);

  let anySep = false;
  let anyMrna = false;

  for (const n of pairs) {
    const dist = dnaProg - n.index;
    const bubble = dnaTranscribing ? Math.max(0, Math.min(1, 1 - Math.abs(dist - 1.2) / 4.2)) : 0;
    n.sep = THREE.MathUtils.lerp(n.sep, bubble * 1.45, lerpFactor);
    if (n.sep > 0.02) anySep = true;

    n.left.position.z = -n.sep;
    n.right.position.z = n.sep;

    // Los puentes de hidrogeno se rompen cuando la burbuja abre las hebras
    const intact = Math.max(0, 1 - n.sep / 0.45);
    n.hBondsGroup.visible = intact > 0.05;
    n.hBondsGroup.scale.set(1, 1, Math.max(0.15, intact));

    // Hebra emergente de ARNm
    const showMrna = dnaTranscribing && dist > 0.25;
    n.mrna.visible = showMrna;
    if (showMrna) {
      anyMrna = true;
      const drift = Math.min(2.6, dist * 0.28);
      const waveY = Math.sin(timeS * 2.4 + n.index * 0.55) * 0.08;
      n.mrna.position.set(DNA_CHORD_X + 0.65 + drift, waveY, 0.75 + drift * 0.32);
    }
  }

  // Complejo ARN Polimerasa deslizandose a lo largo de la burbuja de transcripcion
  if (polymerase) {
    const active = dnaTranscribing && dnaProg > 0.05;
    polymerase.visible = active;
    if (active) {
      const clampedIdx = Math.max(0, Math.min(pairs.length - 1, dnaProg - 0.8));
      const targetY = halfH - clampedIdx * DNA_STEP;
      const targetRot = clampedIdx * DNA_TWIST + DNA_HALF_GROOVE;
      polymerase.position.y = THREE.MathUtils.lerp(polymerase.position.y, targetY, 1 - Math.exp(-safeDt * 9));
      polymerase.rotation.y = targetRot;
      const breath = 1 + Math.sin(timeS * 3.8) * 0.035;
      polymerase.scale.setScalar(breath);
    }
  }

  const bucket = Math.round(dnaProg * 4);
  if (anySep || anyMrna || bucket !== dnaState.lastBucket) {
    dnaState.lastBucket = bucket;
    updateDnaBackboneTubes(group, dnaState);
    updateMrnaRibbon(group, dnaState);
  }
}

// =============================================================================
// 1B: NEURONA MULTIPOLAR ORGANICA CON MIELINA, NODOS DE RANVIER Y SINAPSIS
// =============================================================================

function createPostsynapticCupGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.42),
    new THREE.Vector2(0.32, 0.46),
    new THREE.Vector2(0.72, 0.62),
    new THREE.Vector2(0.95, 0.85),
    new THREE.Vector2(1.06, 0.78),
    new THREE.Vector2(1.02, 0.38),
    new THREE.Vector2(0.78, -0.05),
    new THREE.Vector2(0.42, -0.45),
    new THREE.Vector2(0.32, -1.15),
    new THREE.Vector2(0.0, -1.2),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.rotateZ(Math.PI / 2); // Abre la copa hacia -X (frente al boton terminal)
  geo.computeVertexNormals();
  return geo;
}

export function buildRealisticNeuron(group) {
  clearGroup(group);

  const somaPos = new THREE.Vector3(-7.0, 0, 0);

  // 1. Soma multipolar organico translucido + nucleo interno visible
  const somaOuterMat = makeOrganicCellMat(0x0ea5e9, {
    transparent: true,
    opacity: 0.68,
    clearcoat: 0.78,
    sheen: 0.85,
    emissiveIntensity: 0.14,
  });
  const somaGeo = new THREE.IcosahedronGeometry(1.48, 4);
  const sPos = somaGeo.attributes.position;
  for (let i = 0; i < sPos.count; i += 1) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const ripple = 1 + 0.065 * Math.sin(x * 2.4) * Math.cos(y * 2.1) + 0.045 * Math.sin(z * 3.1);
    sPos.setXYZ(i, x * ripple * 1.06, y * ripple * 0.96, z * ripple * 0.98);
  }
  somaGeo.computeVertexNormals();
  const somaMesh = new THREE.Mesh(somaGeo, somaOuterMat);
  somaMesh.position.copy(somaPos);
  group.add(somaMesh);

  // Nucleo interno visible (0xbae6fd) + nucleolo
  const nucleusMat = makeOrganicCellMat(0xbae6fd, {
    emissive: 0x38bdf8,
    emissiveIntensity: 0.32,
    clearcoat: 0.85,
  });
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), nucleusMat);
  nucleus.position.copy(somaPos).add(new THREE.Vector3(-0.08, 0.05, 0));
  group.add(nucleus);

  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    makeEmissiveGlowMat(0x7dd3fc, 0.95),
  );
  nucleolus.position.copy(nucleus.position).add(new THREE.Vector3(0.14, 0.1, 0.08));
  group.add(nucleolus);

  // Cono axonico (axon hillock)
  const hillock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.72, 1.35, 20),
    makeOrganicCellMat(0x0ea5e9, { clearcoat: 0.65 }),
  );
  hillock.rotation.z = -Math.PI / 2;
  hillock.position.set(-5.75, 0, 0);
  group.add(hillock);

  // 2. 6 arboles dendriticos ramificados y ahusados
  const dendriteMat = makeOrganicCellMat(0x38bdf8, { clearcoat: 0.68, emissiveIntensity: 0.14 });
  const dendriteSpecs = [
    {
      trunk: [[-7.9, 0.65, 0.25], [-9.2, 1.65, 0.65], [-10.6, 2.55, 1.05]],
      branches: [
        [[-9.2, 1.65, 0.65], [-10.1, 2.85, 0.15], [-11.0, 3.45, -0.25]],
        [[-9.2, 1.65, 0.65], [-10.2, 1.55, 1.75], [-11.1, 1.85, 2.35]],
      ],
    },
    {
      trunk: [[-7.9, -0.62, 0.28], [-9.3, -1.55, 0.7], [-10.7, -2.45, 1.15]],
      branches: [
        [[-9.3, -1.55, 0.7], [-10.2, -2.75, 0.2], [-11.1, -3.35, -0.15]],
        [[-9.3, -1.55, 0.7], [-10.3, -1.35, 1.85], [-11.2, -1.6, 2.4]],
      ],
    },
    {
      trunk: [[-7.8, 0.52, -0.65], [-9.1, 1.35, -1.55], [-10.4, 2.15, -2.35]],
      branches: [
        [[-9.1, 1.35, -1.55], [-9.9, 2.45, -1.85], [-10.7, 3.05, -2.1]],
        [[-9.1, 1.35, -1.55], [-10.1, 0.85, -2.55], [-10.9, 0.75, -3.15]],
      ],
    },
    {
      trunk: [[-7.8, -0.55, -0.62], [-9.1, -1.45, -1.5], [-10.5, -2.15, -2.25]],
      branches: [
        [[-9.1, -1.45, -1.5], [-10.0, -2.45, -1.75], [-10.8, -3.05, -2.0]],
        [[-9.1, -1.45, -1.5], [-10.1, -0.95, -2.5], [-10.9, -0.85, -3.1]],
      ],
    },
    {
      trunk: [[-7.35, 1.25, -0.1], [-7.85, 2.45, -0.25], [-8.45, 3.45, -0.45]],
      branches: [
        [[-7.85, 2.45, -0.25], [-7.25, 3.35, 0.45], [-7.05, 3.95, 0.85]],
        [[-7.85, 2.45, -0.25], [-8.85, 2.95, -1.05], [-9.55, 3.35, -1.55]],
      ],
    },
    {
      trunk: [[-7.35, -1.25, 0.08], [-7.9, -2.42, 0.2], [-8.55, -3.4, 0.35]],
      branches: [
        [[-7.9, -2.42, 0.2], [-7.25, -3.28, -0.45], [-7.0, -3.9, -0.85]],
        [[-7.9, -2.42, 0.2], [-8.9, -2.9, 1.0], [-9.6, -3.3, 1.5]],
      ],
    },
  ];

  for (const spec of dendriteSpecs) {
    const trunkPts = [somaPos.clone(), ...spec.trunk.map((p) => new THREE.Vector3(...p))];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
    const trunkMesh = new THREE.Mesh(
      createTaperedTubeGeometry(trunkCurve, 22, 0.32, 0.095, 10),
      dendriteMat,
    );
    group.add(trunkMesh);

    for (const br of spec.branches) {
      const brCurve = new THREE.CatmullRomCurve3(br.map((p) => new THREE.Vector3(...p)));
      const brMesh = new THREE.Mesh(
        createTaperedTubeGeometry(brCurve, 16, 0.115, 0.032, 8),
        dendriteMat,
      );
      group.add(brMesh);
    }
  }

  // 3. Axon curvo + 5 vainas de mielina de celulas de Schwann multicapa
  const axonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.6, 0, 0),
    new THREE.Vector3(-2.4, 0.35, 0.2),
    new THREE.Vector3(1.0, -0.3, -0.2),
    new THREE.Vector3(4.2, 0.25, 0.15),
    new THREE.Vector3(6.4, 0, 0),
  ]);
  const axonMesh = new THREE.Mesh(
    new THREE.TubeGeometry(axonCurve, 72, 0.19, 16, false),
    makeOrganicCellMat(0x0ea5e9, { emissiveIntensity: 0.18 }),
  );
  group.add(axonMesh);

  const myelinMat = makeOrganicCellMat(0xe2e8f0, {
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.92,
    roughness: 0.24,
  });
  const schwannNucMat = makeOrganicCellMat(0x94a3b8, { clearcoat: 0.65 });

  const myelinRanges = [
    [0.04, 0.165],
    [0.215, 0.365],
    [0.415, 0.565],
    [0.615, 0.765],
    [0.815, 0.94],
  ];
  const myelinSegs = [];

  for (let s = 0; s < myelinRanges.length; s += 1) {
    const [t0, t1] = myelinRanges[s];
    const segGroup = new THREE.Group();
    const pts = Array.from({ length: 13 }, (_, i) => axonCurve.getPoint(t0 + ((t1 - t0) * i) / 12));
    const segCurve = new THREE.CatmullRomCurve3(pts);

    // Perfil acolchado de vaina de Schwann con extremos redondeados
    const sheathGeo = createTaperedTubeGeometry(segCurve, 24, 0.46, 0.46, 16, (u) => {
      const endFade = Math.sin(Math.min(1, u * 6.5) * (Math.PI / 2)) * Math.sin(Math.min(1, (1 - u) * 6.5) * (Math.PI / 2));
      const lamellaWave = 1 + 0.04 * Math.sin(u * Math.PI * 6);
      return 0.22 + 0.26 * endFade * lamellaWave;
    });
    const sheathMesh = new THREE.Mesh(sheathGeo, myelinMat);
    segGroup.add(sheathMesh);

    // Nucleo de celula de Schwann sobre la cara externa de la vaina
    const midPt = segCurve.getPoint(0.5);
    const schwannNuc = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), schwannNucMat);
    schwannNuc.scale.set(1.6, 0.65, 0.85);
    schwannNuc.position.copy(midPt).add(new THREE.Vector3(0, s % 2 === 0 ? 0.42 : -0.42, 0.14));
    segGroup.add(schwannNuc);

    group.add(segGroup);
    myelinSegs.push(segGroup);
  }

  // 4. Nodos de Ranvier con anillos de canales Na+ voltaje-dependientes
  const ranvierTs = [0.19, 0.39, 0.59, 0.79];
  const ranvierNodes = [];
  const channelGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8);

  for (const nt of ranvierTs) {
    const pt = axonCurve.getPoint(nt);
    const tan = axonCurve.getTangent(nt).normalize();
    const nodeGroup = new THREE.Group();
    nodeGroup.position.copy(pt);
    nodeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan);

    const nodeMat = makeEmissiveGlowMat(0x38bdf8, 0.25);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.042, 10, 24), nodeMat);
    collar.rotation.y = Math.PI / 2;
    nodeGroup.add(collar);

    for (let k = 0; k < 6; k += 1) {
      const ang = (k / 6) * Math.PI * 2;
      const ch = new THREE.Mesh(channelGeo, nodeMat);
      ch.position.set(0, Math.cos(ang) * 0.23, Math.sin(ang) * 0.23);
      ch.rotation.x = ang;
      ch.userData.sharedGeometry = true;
      nodeGroup.add(ch);
    }

    group.add(nodeGroup);
    ranvierNodes.push({ t: nt, group: nodeGroup, mat: nodeMat, flash: 0 });
  }

  // 5. Hendidura sinaptica: boton terminal axonico + espina postsinaptica en copa + receptores
  const boutonGroup = new THREE.Group();
  boutonGroup.position.set(6.62, 0, 0);
  const boutonMat = makeOrganicCellMat(0x0ea5e9, {
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.8,
  });
  const boutonBulb = new THREE.Mesh(new THREE.SphereGeometry(0.76, 24, 24), boutonMat);
  boutonBulb.scale.set(1.15, 0.95, 0.95);
  boutonGroup.add(boutonBulb);

  const activeZone = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.045, 10, 24),
    makeEmissiveGlowMat(0x38bdf8, 0.9),
  );
  activeZone.rotation.y = Math.PI / 2;
  activeZone.position.x = 0.78;
  boutonGroup.add(activeZone);
  group.add(boutonGroup);

  // Espina dendritica postsinaptica en forma de copa (0x10b981)
  const postGroup = new THREE.Group();
  postGroup.position.set(8.65, 0, 0);
  const postCupMat = makeOrganicCellMat(0x10b981, { clearcoat: 0.72, emissiveIntensity: 0.16 });
  const postCup = new THREE.Mesh(createPostsynapticCupGeometry(), postCupMat);
  postGroup.add(postCup);

  // Receptores ionotropicos en el borde interno de la copa postsinaptica
  const receptorMat = makeEmissiveGlowMat(0x34d399, 0.45);
  const receptorGeo = new THREE.CylinderGeometry(0.065, 0.05, 0.18, 10);
  receptorGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2;
    const rec = new THREE.Mesh(receptorGeo, receptorMat);
    rec.position.set(-0.58, Math.cos(ang) * 0.56, Math.sin(ang) * 0.56);
    rec.userData.sharedGeometry = true;
    postGroup.add(rec);
  }
  group.add(postGroup);

  // Potencial de accion luminoso viajando por el axon
  const impulseGroup = new THREE.Group();
  const impulseCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 18, 18),
    makeEmissiveGlowMat(0x7dd3fc, 2.1),
  );
  const impulseHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 18, 18),
    makeEmissiveGlowMat(0x38bdf8, 1.4, { transparent: true, opacity: 0.32, depthWrite: false }),
  );
  impulseHalo.userData.noShadow = true;
  impulseGroup.add(impulseCore, impulseHalo);
  impulseGroup.visible = false;
  group.add(impulseGroup);

  // 24 vesiculas sinapticas con neurotransmisores luminosos
  const vesicleGeo = new THREE.SphereGeometry(0.078, 12, 12);
  const vesicleMat = makeEmissiveGlowMat(0x34d399, 1.45);
  const vesicles = Array.from({ length: 24 }, (_, idx) => {
    const m = new THREE.Mesh(vesicleGeo, vesicleMat);
    m.visible = false;
    m.userData.sharedGeometry = true;
    m.userData.sharedMaterial = true;
    group.add(m);
    const ang = (idx / 24) * Math.PI * 2 * 2.3;
    const rad = 0.14 + (idx % 5) * 0.11;
    return {
      mesh: m,
      sy: Math.cos(ang) * rad,
      sz: Math.sin(ang) * rad,
      delay: (idx % 8) * 0.045,
    };
  });

  group.userData.neuronState = {
    axonCurve,
    myelinMat,
    myelinSegs,
    ranvierNodes,
    impulseGroup,
    vesicles,
    receptorMat,
    myelinFactor: 1.0,
  };

  enableGroupShadows(group);
}

export function updateRealisticNeuron(
  group,
  { demyelinated = false, impulseActive = false, impulseT = 0, synapseProg = 0, dt = 0.016 } = {},
) {
  const ns = group?.userData?.neuronState;
  if (!ns) return;

  const safeDt = Math.max(0, Math.min(0.05, dt));
  const targetMyelin = demyelinated ? 0.25 : 1.0;
  ns.myelinFactor = THREE.MathUtils.lerp(ns.myelinFactor, targetMyelin, 1 - Math.exp(-safeDt * 5.5));

  ns.myelinMat.opacity = 0.18 + ns.myelinFactor * 0.74;
  for (const seg of ns.myelinSegs) {
    seg.scale.set(1, 0.45 + ns.myelinFactor * 0.55, 0.45 + ns.myelinFactor * 0.55);
  }

  // Potencial de accion + destello en Nodos de Ranvier
  if (impulseActive && impulseT <= 1.0) {
    ns.impulseGroup.visible = true;
    ns.impulseGroup.position.copy(ns.axonCurve.getPoint(Math.max(0, Math.min(1, impulseT))));
  } else {
    ns.impulseGroup.visible = false;
  }

  for (const node of ns.ranvierNodes) {
    const nearImpulse = impulseActive && impulseT <= 1.0 && Math.abs(impulseT - node.t) < 0.065;
    if (nearImpulse) {
      node.flash = 1.0;
    } else {
      node.flash = Math.max(0, node.flash - safeDt * 2.8);
    }
    node.mat.emissiveIntensity = 0.22 + node.flash * 1.85;
    const s = 1 + node.flash * 0.26;
    node.group.scale.set(1, s, s);
  }

  // Liberacion de las 24 vesiculas en la hendidura sinaptica
  let anyVesicleBound = false;
  if (impulseActive && impulseT > 1.0) {
    for (const v of ns.vesicles) {
      const loc = Math.max(0, Math.min(1, (synapseProg - v.delay) / 0.62));
      v.mesh.visible = loc > 0 && loc < 1;
      if (v.mesh.visible) {
        const x = THREE.MathUtils.lerp(7.15, 8.12, loc);
        const spread = 0.45 + loc * 0.75;
        v.mesh.position.set(x, v.sy * spread, v.sz * spread);
        if (loc > 0.7) anyVesicleBound = true;
      }
    }
  } else {
    for (const v of ns.vesicles) {
      v.mesh.visible = false;
    }
  }

  const targetRecGlow = anyVesicleBound ? 1.65 : 0.42;
  ns.receptorMat.emissiveIntensity = THREE.MathUtils.lerp(
    ns.receptorMat.emissiveIntensity,
    targetRecGlow,
    1 - Math.exp(-safeDt * 8),
  );
}

// =============================================================================
// 1C: MICROSCOPIO OPTICO DE LABORATORIO CON REVOLVER Y ACEITE DE INMERSION
// =============================================================================

function createStagePlateWithAperture() {
  const shape = new THREE.Shape();
  const hw = 4.1;
  const hd = 3.1;
  const r = 0.35;
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const hole = new THREE.Path();
  hole.absarc(0, 0, 1.05, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.5, 0);
  return geo;
}

function createOilMeniscusGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.28, 0.56),
    new THREE.Vector2(0.33, 0.66),
    new THREE.Vector2(0.0, 0.66),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function buildMachinedObjective({ length = 1.65, ringColor = 0x3b82f6, secondaryRing = null }) {
  const obj = new THREE.Group();
  const chromeMat = makeBrushedMetalMat(0xe2e8f0, { metalness: 0.9, roughness: 0.18 });
  const darkMetalMat = makeBrushedMetalMat(0x1e293b, { metalness: 0.85, roughness: 0.28 });
  const bandMat = makeEmissiveGlowMat(ringColor, 0.45);
  const lensMat = makeBorosilicateGlassMat(0xe0f2fe, { transmission: 0.88, opacity: 0.85 });

  // Rosca superior moleteada
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.28, 24), darkMetalMat);
  collar.position.y = -0.14;
  obj.add(collar);

  // Cuerpo principal maquinado
  const barrelLen = length * 0.66;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, barrelLen, 28), chromeMat);
  barrel.position.y = -0.28 - barrelLen * 0.5;
  obj.add(barrel);

  // Anillo de codigo de color ISO
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.045, 10, 28), bandMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.28 - barrelLen * 0.35;
  obj.add(band);

  if (secondaryRing !== null) {
    const band2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.036, 10, 28),
      makeEmissiveGlowMat(secondaryRing, 0.65),
    );
    band2.rotation.x = Math.PI / 2;
    band2.position.y = -0.28 - barrelLen * 0.72;
    obj.add(band2);
  }

  // Punta conica de laton/acero negro
  const noseLen = length * 0.34;
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.22, noseLen, 24), darkMetalMat);
  nose.position.y = -0.28 - barrelLen - noseLen * 0.5;
  obj.add(nose);

  // Lente frontal de vidrio borosilicato
  const frontLens = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), lensMat);
  frontLens.position.y = -0.28 - barrelLen - noseLen + 0.05;
  obj.add(frontLens);

  return obj;
}

function getTargetTurretAngle(microObj) {
  if (microObj === '10x' || microObj === '4x') return 0;
  if (microObj === '100x-oil') return -(2 * Math.PI) / 3;
  return -(4 * Math.PI) / 3; // 40x o 60x-water
}

export function buildRealisticMicroscope(group) {
  clearGroup(group);

  const anodizedMat = makeBrushedMetalMat(0x1e293b, { metalness: 0.72, roughness: 0.32 });
  const chromeMat = makeBrushedMetalMat(0xdbeafe, { metalness: 0.94, roughness: 0.14 });
  const steelClipMat = makeBrushedMetalMat(0xcbd5e1, { metalness: 0.9, roughness: 0.2 });
  const glassMat = makeBorosilicateGlassMat(0xe0f2fe, { transmission: 0.88, opacity: 0.46 });
  const coverMat = makeBorosilicateGlassMat(0xbae6fd, { transmission: 0.9, opacity: 0.34 });

  // 1. Platina mecanica XY anodizada negra con abertura central
  const microStageGroup = new THREE.Group();
  group.add(microStageGroup);

  const stagePlate = new THREE.Mesh(createStagePlateWithAperture(), anodizedMat);
  microStageGroup.add(stagePlate);

  // Rieles metalicos cromados XY
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 6.0, 14), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 3.85, -0.14, 0);
    microStageGroup.add(rail);
  }
  const backRail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7.7, 14), chromeMat);
  backRail.rotation.z = Math.PI / 2;
  backRail.position.set(0, -0.12, -2.85);
  microStageGroup.add(backRail);

  // Tornillos micrometricos moleteados laterales coaxiales
  for (const side of [-1, 1]) {
    const knobGroup = new THREE.Group();
    knobGroup.position.set(side * 4.55, -0.35, 1.35);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 14), chromeMat);
    shaft.rotation.z = Math.PI / 2;
    knobGroup.add(shaft);

    const macroKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 24), anodizedMat);
    macroKnob.rotation.z = Math.PI / 2;
    macroKnob.position.x = side * 0.25;
    knobGroup.add(macroKnob);

    const microKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.26, 20), chromeMat);
    microKnob.rotation.z = Math.PI / 2;
    microKnob.position.x = side * 0.52;
    knobGroup.add(microKnob);

    microStageGroup.add(knobGroup);
  }

  // Portaobjetos y cubreobjetos de vidrio borosilicato
  const glassSlide = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 4.2), glassMat);
  glassSlide.position.set(0, -0.07, 0);
  microStageGroup.add(glassSlide);

  const coverSlip = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.045, 3.75), coverMat);
  coverSlip.position.set(0, 0.14, 0);
  microStageGroup.add(coverSlip);

  // Pinzas de acero inoxidable con tornillos
  for (const side of [-1, 1]) {
    const clipArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 2.35), steelClipMat);
    clipArm.position.set(side * 2.65, 0.06, -0.25);
    microStageGroup.add(clipArm);

    const clipTip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), steelClipMat);
    clipTip.position.set(side * 2.55, 0.03, 0.95);
    microStageGroup.add(clipTip);

    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 14), chromeMat);
    screw.position.set(side * 2.65, 0.09, -1.25);
    microStageGroup.add(screw);
  }

  // Gota menisco de aceite de inmersion dorado (visible solo en 100x-oil)
  const oilMeniscus = new THREE.Mesh(
    createOilMeniscusGeometry(),
    makeLiquidMat(0xfbbf24, { ior: 1.515, transmission: 0.72, opacity: 0.9, roughness: 0.06 }),
  );
  oilMeniscus.position.set(0, 0.16, 0);
  oilMeniscus.visible = false;
  oilMeniscus.userData.noShadow = true;
  microStageGroup.add(oilMeniscus);

  // Contenedor de celulas 3D sobre el portaobjetos
  const microCellsGroup = new THREE.Group();
  microStageGroup.add(microCellsGroup);

  // 2. Condensador inferior con lente de vidrio borosilicato
  const condenserGroup = new THREE.Group();
  condenserGroup.position.set(0, -1.55, 0);
  const condHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 0.85, 28), anodizedMat);
  condenserGroup.add(condHousing);
  const condRing = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.06, 12, 28), chromeMat);
  condRing.rotation.x = Math.PI / 2;
  condRing.position.y = 0.36;
  condenserGroup.add(condRing);
  const condGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    makeBorosilicateGlassMat(0xe0f2fe, { transmission: 0.9, opacity: 0.78 }),
  );
  condGlass.position.y = 0.18;
  condenserGroup.add(condGlass);
  group.add(condenserGroup);

  // 3. Revolver giratorio con 3 objetivos metalicos maquinados (10x, 40x, 100x-oil)
  // Centrado en z = -1.55 con radio 1.55 para que el objetivo activo caiga exacto en (0, y, 0)
  const turretRadius = 1.55;
  const turretPivot = new THREE.Group();
  turretPivot.position.set(0, 3.05, -turretRadius);
  group.add(turretPivot);

  const turretHub = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.62, 0.44, 36), anodizedMat);
  turretHub.position.y = 0.18;
  turretPivot.add(turretHub);

  const turretGrip = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.08, 12, 36), chromeMat);
  turretGrip.rotation.x = Math.PI / 2;
  turretGrip.position.y = 0.24;
  turretPivot.add(turretGrip);

  const objectivesSpec = [
    { id: '10x', angle: 0, length: 1.55, ringColor: 0xfacc15, secondaryRing: null },
    { id: '100x-oil', angle: (2 * Math.PI) / 3, length: 2.02, ringColor: 0xf8fafc, secondaryRing: 0x10b981 },
    { id: '40x', angle: (4 * Math.PI) / 3, length: 1.78, ringColor: 0x3b82f6, secondaryRing: null },
  ];

  for (const spec of objectivesSpec) {
    const objMesh = buildMachinedObjective(spec);
    objMesh.position.set(Math.sin(spec.angle) * turretRadius, -0.02, Math.cos(spec.angle) * turretRadius);
    turretPivot.add(objMesh);
  }

  // Haces de iluminacion optica
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lowerBeam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.55, 28, 1, true), beamMat);
  lowerBeam.position.set(0, -0.68, 0);
  lowerBeam.rotation.x = Math.PI;
  lowerBeam.userData.noShadow = true;
  group.add(lowerBeam);

  const upperBeam = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.35, 28, 1, true), beamMat);
  upperBeam.position.set(0, 0.78, 0);
  upperBeam.userData.noShadow = true;
  group.add(upperBeam);

  group.userData.microState = {
    microStageGroup,
    microCellsGroup,
    oilMeniscus,
    turretPivot,
    beamMat,
    targetTurretY: getTargetTurretAngle('40x'),
    cellItems: [],
  };
  turretPivot.rotation.y = group.userData.microState.targetTurretY;

  enableGroupShadows(group);
}

export function rebuildRealisticMicroCells(
  group,
  { microSeg = null, microFluor = 'GFP', microObj = '40x', microFocusUm = 0 } = {},
) {
  const ms = group?.userData?.microState;
  if (!ms) return;

  clearGroup(ms.microCellsGroup);
  ms.cellItems = [];

  // Actualizar objetivo activo en el revolver y aceite de inmersion
  ms.targetTurretY = getTargetTurretAngle(microObj);
  const objSpec = OBJECTIVE_PRESETS[microObj] || OBJECTIVE_PRESETS['40x'];
  ms.oilMeniscus.visible = objSpec.immersionMedium === 'oil' || microObj === '100x-oil';

  const fluor = FLUOROPHORE_PRESETS[microFluor] || FLUOROPHORE_PRESETS.GFP;
  const beamInt = parseInt(fluor.colorHex.replace('#', ''), 16);
  ms.beamMat.color.setHex(beamInt);
  ms.beamMat.opacity = microFluor === 'BRIGHTFIELD' ? 0.11 : 0.2;

  if (!microSeg || !Array.isArray(microSeg.cells)) return;

  const isBrightfield = microFluor === 'BRIGHTFIELD';
  const isDapi = microFluor === 'DAPI';

  const cytoColorInt = isBrightfield ? 0x818cf8 : isDapi ? 0x334155 : beamInt;
  const nucColorInt = isDapi ? 0x60a5fa : isBrightfield ? 0x4338ca : beamInt;

  const cytoGeo = new THREE.SphereGeometry(0.145, 16, 14);
  const nucGeo = new THREE.SphereGeometry(0.062, 12, 10);

  const slideSpan = 3.35;
  const maxCells = Math.min(microSeg.cells.length, 160);
  const defocus = Math.abs(Number(microFocusUm) || 0);
  const initOpacity = Math.max(0.28, (isBrightfield ? 0.56 : 0.72) - defocus * 0.08);

  for (let i = 0; i < maxCells; i += 1) {
    const c = microSeg.cells[i];
    const nx = c.centroidX / Math.max(1, microSeg.width) - 0.5;
    const nz = c.centroidY / Math.max(1, microSeg.height) - 0.5;
    const radiusScale = Math.max(0.48, Math.min(2.1, Math.sqrt(c.areaPx / Math.PI) / 4.2));

    const cellHolder = new THREE.Group();
    cellHolder.position.set(nx * slideSpan, 0.055, nz * slideSpan);

    // Citoplasma organico aplanado translucido
    const cytoMat = makeOrganicCellMat(cytoColorInt, {
      transparent: true,
      opacity: initOpacity,
      emissiveIntensity: isBrightfield ? 0.12 : isDapi ? 0.15 : 0.62,
      clearcoat: 0.75,
    });
    const cytoMesh = new THREE.Mesh(cytoGeo, cytoMat);
    cytoMesh.scale.set(radiusScale, 0.34 * radiusScale, radiusScale);
    cytoMesh.userData.sharedGeometry = true;
    cellHolder.add(cytoMesh);

    // Nucleo interno definido
    const nucMat = makeOrganicCellMat(nucColorInt, {
      transparent: true,
      opacity: Math.min(0.95, initOpacity + 0.2),
      emissiveIntensity: isDapi ? 1.35 : isBrightfield ? 0.22 : 0.85,
      clearcoat: 0.85,
    });
    const nucMesh = new THREE.Mesh(nucGeo, nucMat);
    nucMesh.position.set(0.01 * radiusScale, 0.008, -0.01 * radiusScale);
    nucMesh.scale.set(radiusScale, 0.46 * radiusScale, radiusScale);
    nucMesh.userData.sharedGeometry = true;
    cellHolder.add(nucMesh);

    ms.microCellsGroup.add(cellHolder);
    ms.cellItems.push({
      holder: cellHolder,
      cytoMesh,
      cytoMat,
      nucMesh,
      nucMat,
      baseScale: radiusScale,
      baseCytoOp: isBrightfield ? 0.56 : 0.72,
      phase: i * 0.47,
    });
  }
}

export function updateRealisticMicroscope(
  group,
  { microFocusUm = 0, timeS = 0, dt = 0.016, reducedMotion = false } = {},
) {
  const ms = group?.userData?.microState;
  if (!ms) return;

  const safeDt = Math.max(0, Math.min(0.05, dt));
  const k = 1 - Math.exp(-safeDt * 8.5);

  // Rotacion suave del revolver hacia el objetivo seleccionado
  let diff = ms.targetTurretY - ms.turretPivot.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ms.turretPivot.rotation.y += diff * k;

  // Enfoque Z de la platina mecanica
  ms.microStageGroup.position.y = THREE.MathUtils.lerp(
    ms.microStageGroup.position.y,
    microFocusUm * 0.075,
    k,
  );

  // Respuesta de las celulas al desenfoque
  const defocus = Math.abs(microFocusUm);
  const spread = 1 + defocus * 0.16;

  for (const item of ms.cellItems) {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(timeS * 2.2 + item.phase) * 0.035;
    const s = item.baseScale * spread * pulse;
    item.cytoMesh.scale.set(s, 0.34 * item.baseScale, s);
    item.nucMesh.scale.set(s, 0.46 * item.baseScale, s);
    item.cytoMat.opacity = Math.max(0.24, item.baseCytoOp - defocus * 0.09);
    item.nucMat.opacity = Math.max(0.32, Math.min(0.96, item.baseCytoOp + 0.22 - defocus * 0.08));
  }
}

// =============================================================================
// 2A: VSEPR CON LOBULOS DE PARES SOLITARIOS (sp3) Y VECTOR DIPOLAR
// =============================================================================

function createLonePairPearGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.28, 0.46),
    new THREE.Vector2(0.46, 0.82),
    new THREE.Vector2(0.54, 1.12),
    new THREE.Vector2(0.48, 1.38),
    new THREE.Vector2(0.28, 1.56),
    new THREE.Vector2(0.0, 1.62),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function buildTurnedBond(p1, p2, radius, bondMat, ferruleMat) {
  const holder = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 16), bondMat);
  holder.add(shaft);

  // Virolas metalicas torneadas cerca de ambos atomos
  const ferruleGeo = new THREE.CylinderGeometry(radius * 1.32, radius * 1.32, 0.11, 16);
  const f1 = new THREE.Mesh(ferruleGeo, ferruleMat);
  f1.position.y = -len * 0.28;
  const f2 = new THREE.Mesh(ferruleGeo, ferruleMat);
  f2.position.y = len * 0.28;
  holder.add(f1, f2);

  holder.position.copy(mid);
  holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return holder;
}

function buildLonePairLobe(origin, direction) {
  const lobeGroup = new THREE.Group();
  lobeGroup.position.copy(origin);
  lobeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());

  const cloudMat = makeBorosilicateGlassMat(0xc084fc, {
    transmission: 0.72,
    opacity: 0.44,
    roughness: 0.08,
    thickness: 0.55,
  });
  const cloud = new THREE.Mesh(createLonePairPearGeometry(), cloudMat);
  cloud.userData.noShadow = true;
  lobeGroup.add(cloud);

  // Dos electrones luminosos dentro del lobulo
  const eMat = makeEmissiveGlowMat(0xe879f9, 1.55);
  const eGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const e1 = new THREE.Mesh(eGeo, eMat);
  e1.position.set(-0.18, 1.08, 0);
  const e2 = new THREE.Mesh(eGeo, eMat);
  e2.position.set(0.18, 1.08, 0);
  lobeGroup.add(e1, e2);

  return { group: lobeGroup, electrons: [e1, e2] };
}

function buildDipoleArrow3D(dipoleDebye) {
  const arrow = new THREE.Group();
  const len = 1.15 + Math.min(1.1, dipoleDebye * 0.42);
  const mat = makeEmissiveGlowMat(0xf59e0b, 1.35);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 14), mat);
  shaft.position.y = len * 0.5;
  arrow.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 18), mat);
  head.position.y = len + 0.18;
  arrow.add(head);

  // Cruz positiva en la cola (convencion quimica de momento dipolar)
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 10), mat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.y = 0.22;
  arrow.add(crossBar);

  arrow.position.set(2.05, -0.85, 0);
  return arrow;
}

export function rebuildRealisticVsepr(group, molId = 'H2O') {
  clearGroup(group);

  const mol = getMolecule(molId);
  const atoms = [];
  const lonePairs = [];

  const bondMat = makeBrushedMetalMat(0xcbd5e1, { metalness: 0.84, roughness: 0.2 });
  const ferruleMat = makeBrushedMetalMat(0x64748b, { metalness: 0.9, roughness: 0.18 });

  // Atomos PBR pulidos
  for (let i = 0; i < mol.atoms.length; i += 1) {
    const a = mol.atoms[i];
    const spec = ELEMENT_SPECS[a.element];
    const mat =
      a.element === 'C'
        ? makeBrushedMetalMat(0x334155, { metalness: 0.48, roughness: 0.2, clearcoat: 0.92 })
        : makeOrganicCellMat(spec.color, {
            roughness: 0.16,
            clearcoat: 0.95,
            clearcoatRoughness: 0.1,
            emissiveIntensity: a.element === 'O' ? 0.16 : 0.08,
          });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 32, 32), mat);
    const base = new THREE.Vector3(...a.pos);
    mesh.position.copy(base);
    group.add(mesh);
    atoms.push({ mesh, base, ph: i * 1.37 + 0.5 });
  }

  // Enlaces covalentes simples y dobles torneados con virolas
  for (const b of mol.bonds) {
    const p1 = new THREE.Vector3(...mol.atoms[b.from].pos);
    const p2 = new THREE.Vector3(...mol.atoms[b.to].pos);
    if (b.order === 2) {
      const axis = new THREE.Vector3().subVectors(p2, p1).normalize();
      const ref = Math.abs(axis.z) < 0.85 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
      const off = new THREE.Vector3().crossVectors(axis, ref).normalize().multiplyScalar(0.115);
      group.add(buildTurnedBond(p1.clone().add(off), p2.clone().add(off), 0.064, bondMat, ferruleMat));
      group.add(buildTurnedBond(p1.clone().sub(off), p2.clone().sub(off), 0.064, bondMat, ferruleMat));
    } else {
      group.add(buildTurnedBond(p1, p2, 0.092, bondMat, ferruleMat));
    }
  }

  // Anillo aromatico pi deslocalizado para Benceno (C6H6)
  if (mol.id === 'C6H6') {
    const piMat = makeEmissiveGlowMat(0x38bdf8, 0.85, { transparent: true, opacity: 0.42, depthWrite: false });
    for (const zOff of [-0.32, 0.32]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.055, 12, 48), piMat);
      ring.position.z = zOff;
      ring.userData.noShadow = true;
      group.add(ring);
    }
  }

  // Lobulos translucidos de pares solitarios sp3 en H2O (2) y NH3 (1)
  if (mol.id === 'H2O') {
    const oPos = new THREE.Vector3(...mol.atoms[0].pos);
    const lp1 = buildLonePairLobe(oPos, new THREE.Vector3(0, 0.62, 0.78));
    const lp2 = buildLonePairLobe(oPos, new THREE.Vector3(0, 0.62, -0.78));
    group.add(lp1.group, lp2.group);
    lonePairs.push(lp1, lp2);
  } else if (mol.id === 'NH3') {
    const nPos = new THREE.Vector3(...mol.atoms[0].pos);
    const lp1 = buildLonePairLobe(nPos, new THREE.Vector3(0, 1, 0));
    group.add(lp1.group);
    lonePairs.push(lp1);
  }

  // Vector momento dipolar 3D cuando dipoleDebye > 0
  let dipoleArrow = null;
  if (mol.dipoleDebye > 0) {
    dipoleArrow = buildDipoleArrow3D(mol.dipoleDebye);
    group.add(dipoleArrow);
  }

  group.userData.vseprState = { atoms, lonePairs, dipoleArrow };
  enableGroupShadows(group);
}

export function updateRealisticVsepr(group, { chemTempK = 300, timeS = 0, reducedMotion = false } = {}) {
  const vs = group?.userData?.vseprState;
  if (!vs) return;

  const amp = reducedMotion ? 0 : Math.max(0, (chemTempK - 100) / 700) * 0.13;
  for (const a of vs.atoms) {
    a.mesh.position.set(
      a.base.x + Math.sin(timeS * 19 + a.ph) * amp,
      a.base.y + Math.cos(timeS * 22 + a.ph) * amp,
      a.base.z + Math.sin(timeS * 16 - a.ph) * amp,
    );
  }

  // Oscilacion orbital sutil de los pares electronicos dentro de cada lobulo
  if (!reducedMotion) {
    for (let i = 0; i < vs.lonePairs.length; i += 1) {
      const lp = vs.lonePairs[i];
      const ang = timeS * 2.4 + i * Math.PI;
      const r = 0.18;
      lp.electrons[0].position.set(Math.cos(ang) * r, 1.08 + Math.sin(timeS * 3 + i) * 0.04, Math.sin(ang) * r);
      lp.electrons[1].position.set(-Math.cos(ang) * r, 1.08 - Math.sin(timeS * 3 + i) * 0.04, -Math.sin(ang) * r);
    }
  }
}

// =============================================================================
// 2B: CINETICA QUIMICA EN REACTOR DE BOROSILICATO CON LECHO CATALITICO
// =============================================================================

const KIN_RADIUS = 3.35;
const KIN_Y_MIN = -1.95;
const KIN_Y_MAX = 2.35;

function createDiatomicMolecule(reactantMatA, reactantMatB, bondMat, flashMat) {
  const mol = new THREE.Group();
  const aGeo = new THREE.SphereGeometry(0.175, 16, 16);
  const bGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.34, 10);
  bGeo.rotateZ(Math.PI / 2);

  const atomA = new THREE.Mesh(aGeo, reactantMatA);
  atomA.position.x = -0.17;
  const atomB = new THREE.Mesh(aGeo, reactantMatB);
  atomB.position.x = 0.17;
  const bond = new THREE.Mesh(bGeo, bondMat);

  const flashHalo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), flashMat);
  flashHalo.visible = false;
  flashHalo.userData.noShadow = true;

  mol.add(atomA, atomB, bond, flashHalo);
  return { mol, atomA, atomB, flashHalo };
}

export function buildRealisticKinetics(group) {
  clearGroup(group);

  const steelMat = makeBrushedMetalMat(0x94a3b8, { metalness: 0.88, roughness: 0.22 });
  const darkSteelMat = makeBrushedMetalMat(0x334155, { metalness: 0.82, roughness: 0.3 });
  const glassMat = makeBorosilicateGlassMat(0xdbeafe, {
    transmission: 0.88,
    opacity: 0.34,
    roughness: 0.06,
  });

  // 1. Camara cilindrica de vidrio borosilicato
  const vessel = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 5.4, 40, 1, true), glassMat);
  vessel.userData.noShadow = true;
  group.add(vessel);

  // Bridas de acero cepillado superior e inferior + pernos
  for (const yPos of [-2.76, 2.76]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.25, 0.26, 40), steelMat);
    flange.position.y = yPos;
    group.add(flange);

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(3.88, 0.08, 12, 40), darkSteelMat);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = yPos > 0 ? yPos - 0.14 : yPos + 0.14;
    group.add(innerRim);

    for (let b = 0; b < 8; b += 1) {
      const ang = (b / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 6), darkSteelMat);
      bolt.position.set(Math.cos(ang) * 4.05, yPos, Math.sin(ang) * 4.05);
      group.add(bolt);
    }
  }

  // 4 tirantes verticales de acero inoxidable
  for (let r = 0; r < 4; r += 1) {
    const ang = (r / 4) * Math.PI * 2 + Math.PI / 4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 5.6, 12), steelMat);
    rod.position.set(Math.cos(ang) * 4.05, 0, Math.sin(ang) * 4.05);
    group.add(rod);
  }

  // Manometro superior con caratula y aguja dinamica
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(0, 3.62, 0);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.85, 16), steelMat);
  stem.position.y = -0.45;
  gaugeGroup.add(stem);

  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.28, 32), darkSteelMat);
  casing.rotation.x = Math.PI / 2;
  gaugeGroup.add(casing);

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 12, 32), steelMat);
  bezel.position.z = 0.14;
  gaugeGroup.add(bezel);

  const dialTex = getManometerDialTexture();
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 32),
    new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.45, metalness: 0.05 }),
  );
  dialFace.position.z = 0.145;
  gaugeGroup.add(dialFace);

  const needlePivot = new THREE.Group();
  needlePivot.position.z = 0.165;
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.46, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }),
  );
  needle.position.y = 0.18;
  needlePivot.add(needle);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), darkSteelMat);
  pin.rotation.x = Math.PI / 2;
  needlePivot.add(pin);
  gaugeGroup.add(needlePivot);

  group.add(gaugeGroup);

  // 2. Lecho catalitico poroso en panal metalico/enzimatico en la base interior
  const catalystGroup = new THREE.Group();
  catalystGroup.position.y = -2.42;

  const bedPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(3.38, 3.45, 0.22, 36),
    makeBrushedMetalMat(0x10b981, { metalness: 0.76, roughness: 0.26 }),
  );
  catalystGroup.add(bedPlate);

  const activeSiteMat = makeEmissiveGlowMat(0x34d399, 0.2);
  const cellGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 6);
  const coreGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.27, 6);
  const hexMat = makeBrushedMetalMat(0x059669, { metalness: 0.82, roughness: 0.24 });

  // Distribucion en panal hexagonal
  const spacing = 0.74;
  for (let q = -3; q <= 3; q += 1) {
    for (let r = -3; r <= 3; r += 1) {
      const x = spacing * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r) * 0.56;
      const z = spacing * (1.5 * r) * 0.56;
      if (Math.hypot(x, z) > 2.95) continue;
      const hex = new THREE.Mesh(cellGeo, hexMat);
      hex.position.set(x, 0.16, z);
      hex.userData.sharedGeometry = true;
      hex.userData.sharedMaterial = true;
      catalystGroup.add(hex);

      const core = new THREE.Mesh(coreGeo, activeSiteMat);
      core.position.set(x, 0.17, z);
      core.userData.sharedGeometry = true;
      core.userData.sharedMaterial = true;
      catalystGroup.add(core);
    }
  }

  const catalystAura = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.06, 12, 48),
    makeEmissiveGlowMat(0x34d399, 1.4, { transparent: true, opacity: 0.0, depthWrite: false }),
  );
  catalystAura.rotation.x = Math.PI / 2;
  catalystAura.position.y = 0.45;
  catalystAura.userData.noShadow = true;
  catalystGroup.add(catalystAura);
  group.add(catalystGroup);

  const particlesGroup = new THREE.Group();
  group.add(particlesGroup);

  group.userData.kineticsState = {
    catalystGroup,
    activeSiteMat,
    catalystAura,
    needlePivot,
    particlesGroup,
    particles: [],
    reactedCount: 0,
  };

  resetRealisticKinetics(group);
  enableGroupShadows(group);
}

export function resetRealisticKinetics(group) {
  const ks = group?.userData?.kineticsState;
  if (!ks) return;

  clearGroup(ks.particlesGroup);
  ks.particles = [];
  ks.reactedCount = 0;

  const bondMat = makeBrushedMetalMat(0xcbd5e1, { metalness: 0.8, roughness: 0.22 });

  for (let i = 0; i < 32; i += 1) {
    const matA = makeOrganicCellMat(0x38bdf8, { clearcoat: 0.85, emissiveIntensity: 0.24 });
    const matB = makeOrganicCellMat(0x93c5fd, { clearcoat: 0.85, emissiveIntensity: 0.18 });
    const flashMat = makeEmissiveGlowMat(0xfde047, 2.0, { transparent: true, opacity: 0.85, depthWrite: false });

    const { mol, atomA, atomB, flashHalo } = createDiatomicMolecule(matA, matB, bondMat, flashMat);

    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (KIN_RADIUS - 0.35);
    mol.position.set(
      Math.cos(ang) * rad,
      KIN_Y_MIN + 0.3 + Math.random() * (KIN_Y_MAX - KIN_Y_MIN - 0.6),
      Math.sin(ang) * rad,
    );
    mol.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

    ks.particlesGroup.add(mol);
    ks.particles.push({
      mol,
      atomA,
      atomB,
      matA,
      matB,
      flashHalo,
      flashMat,
      flashT: 0,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3.1, (Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 3.1),
      angVel: new THREE.Vector3((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5),
      reacted: false,
    });
  }
}

export function updateRealisticKinetics(
  group,
  { kinTempK = 350, catalyzed = false, dt = 0.016, reducedMotion = false } = {},
) {
  const ks = group?.userData?.kineticsState;
  if (!ks) return { reactedCount: 0 };

  const safeDt = Math.max(0, Math.min(0.05, dt));
  const k = 1 - Math.exp(-safeDt * 6);

  // Elevacion e iluminacion del lecho catalitico
  const targetBedY = catalyzed ? -2.22 : -2.48;
  ks.catalystGroup.position.y = THREE.MathUtils.lerp(ks.catalystGroup.position.y, targetBedY, k);
  ks.activeSiteMat.emissiveIntensity = THREE.MathUtils.lerp(
    ks.activeSiteMat.emissiveIntensity,
    catalyzed ? 1.55 : 0.16,
    k,
  );
  ks.catalystAura.material.opacity = THREE.MathUtils.lerp(
    ks.catalystAura.material.opacity,
    catalyzed ? 0.65 : 0.0,
    k,
  );
  if (!reducedMotion && catalyzed) {
    ks.catalystAura.rotation.z += safeDt * 0.9;
  }

  // Aguja del manometro segun temperatura
  const tempNorm = Math.max(0, Math.min(1, (kinTempK - 200) / 500));
  const targetAngle = 0.72 * Math.PI - tempNorm * 1.44 * Math.PI;
  ks.needlePivot.rotation.z = THREE.MathUtils.lerp(ks.needlePivot.rotation.z, targetAngle, k);

  const speedScale = Math.sqrt(Math.max(150, kinTempK) / 300) * (reducedMotion ? 0.35 : 1.0);
  const baseProb = catalyzed ? 0.032 * speedScale : 0.0025 * speedScale;

  for (const p of ks.particles) {
    p.mol.position.addScaledVector(p.vel, safeDt * speedScale);
    if (!reducedMotion) {
      p.mol.rotation.x += p.angVel.x * safeDt * speedScale;
      p.mol.rotation.y += p.angVel.y * safeDt * speedScale;
      p.mol.rotation.z += p.angVel.z * safeDt * speedScale;
    }

    // Rebote cilindrico en las paredes del reactor
    const r = Math.hypot(p.mol.position.x, p.mol.position.z);
    if (r > KIN_RADIUS) {
      const nx = p.mol.position.x / r;
      const nz = p.mol.position.z / r;
      p.mol.position.x = nx * KIN_RADIUS;
      p.mol.position.z = nz * KIN_RADIUS;
      const dot = p.vel.x * nx + p.vel.z * nz;
      if (dot > 0) {
        p.vel.x -= 2 * dot * nx;
        p.vel.z -= 2 * dot * nz;
      }
    }
    if (p.mol.position.y < KIN_Y_MIN) {
      p.mol.position.y = KIN_Y_MIN;
      p.vel.y = Math.abs(p.vel.y);
    } else if (p.mol.position.y > KIN_Y_MAX) {
      p.mol.position.y = KIN_Y_MAX;
      p.vel.y = -Math.abs(p.vel.y);
    }

    // Barrera de activacion Ea (mayor probabilidad cerca del lecho catalitico)
    const nearCatalyst = catalyzed && p.mol.position.y < -1.0 ? 1.8 : 1.0;
    if (!p.reacted && Math.random() < baseProb * nearCatalyst) {
      p.reacted = true;
      p.flashT = 1.0;
      p.matA.color.setHex(0x34d399);
      p.matA.emissive.setHex(0x34d399);
      p.matA.emissiveIntensity = 0.72;
      p.matB.color.setHex(0x10b981);
      p.matB.emissive.setHex(0x10b981);
      p.matB.emissiveIntensity = 0.58;
      ks.reactedCount += 1;
    }

    // Destello del estado de transicion
    if (p.flashT > 0) {
      p.flashT = Math.max(0, p.flashT - safeDt * 2.8);
      p.flashHalo.visible = p.flashT > 0.02;
      const s = 1 + (1 - p.flashT) * 1.15;
      p.flashHalo.scale.setScalar(s);
      p.flashMat.opacity = p.flashT * 0.82;
    } else if (p.flashHalo.visible) {
      p.flashHalo.visible = false;
    }
  }

  return { reactedCount: ks.reactedCount };
}

// =============================================================================
// 3A: CUBA DE ONDAS DE LABORATORIO 3D (RIPPLE TANK)
// =============================================================================

export function buildRealisticWaveTank(group) {
  clearGroup(group);

  const aluMat = makeBrushedMetalMat(0x94a3b8, { metalness: 0.86, roughness: 0.24 });
  const cornerMat = makeBrushedMetalMat(0x334155, { metalness: 0.82, roughness: 0.3 });
  const acrylicMat = makeBorosilicateGlassMat(0xdbeafe, {
    transmission: 0.78,
    opacity: 0.32,
    roughness: 0.06,
  });

  const tankSpan = 16.0;
  const half = tankSpan * 0.5;
  const wallH = 2.6;
  const floorY = -1.65;

  // 1. Fondo oscuro con proyeccion optica sutil
  const floorTex = getWaveTankFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(tankSpan + 0.3, 0.22, tankSpan + 0.3),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x1e293b,
      roughness: 0.62,
      metalness: 0.25,
    }),
  );
  floor.position.y = floorY;
  group.add(floor);

  // 2. Paredes laterales transparentes de acrilico/vidrio
  const wallLongGeo = new THREE.BoxGeometry(tankSpan, wallH, 0.14);
  const wallSideGeo = new THREE.BoxGeometry(0.14, wallH, tankSpan);
  const wallY = floorY + wallH * 0.5 + 0.1;

  for (const s of [-1, 1]) {
    const wZ = new THREE.Mesh(wallLongGeo, acrylicMat);
    wZ.position.set(0, wallY, s * half);
    wZ.userData.noShadow = true;
    group.add(wZ);

    const wX = new THREE.Mesh(wallSideGeo, acrylicMat);
    wX.position.set(s * half, wallY, 0);
    wX.userData.noShadow = true;
    group.add(wX);
  }

  // 3. Marco perimetral de aluminio cepillado (superior e inferior) + esquineros
  const topY = floorY + wallH + 0.18;
  for (const yBar of [floorY + 0.12, topY]) {
    for (const s of [-1, 1]) {
      const barZ = new THREE.Mesh(new THREE.BoxGeometry(tankSpan + 0.5, 0.24, 0.34), aluMat);
      barZ.position.set(0, yBar, s * (half + 0.08));
      group.add(barZ);

      const barX = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, tankSpan + 0.5), aluMat);
      barX.position.set(s * (half + 0.08), yBar, 0);
      group.add(barX);
    }
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, wallH + 0.52, 0.46), cornerMat);
      post.position.set(sx * (half + 0.12), wallY, sz * (half + 0.12));
      group.add(post);

      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.28, 16), cornerMat);
      foot.position.set(sx * (half + 0.12), floorY - 0.22, sz * (half + 0.12));
      group.add(foot);
    }
  }

  // 4. Superficie de agua 64x64 con reflejo fisico liquido
  const waveGeo = new THREE.PlaneGeometry(15.6, 15.6, 64, 64);
  waveGeo.rotateX(-Math.PI / 2);
  waveGeo.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(waveGeo.attributes.position.count * 3), 3),
  );
  const waveMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.07,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.333,
    reflectivity: 0.92,
    side: THREE.DoubleSide,
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  group.add(waveMesh);

  // 5. Puente mecanico superior + 2 brazos actuadores con esferas percutoras
  const gantryY = 3.15;
  for (const sx of [-1, 1]) {
    const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.28, gantryY - topY + 0.3, 0.34), cornerMat);
    stanchion.position.set(sx * (half + 0.08), (gantryY + topY) * 0.5, 0);
    group.add(stanchion);
  }
  const gantryRail = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, tankSpan + 0.4, 16), aluMat);
  gantryRail.rotation.z = Math.PI / 2;
  gantryRail.position.set(0, gantryY, 0);
  group.add(gantryRail);

  const buildActuator = () => {
    const carriage = new THREE.Group();
    carriage.position.set(0, gantryY, 0);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.54), cornerMat);
    carriage.add(housing);

    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 16), aluMat);
    coil.position.y = -0.34;
    carriage.add(coil);

    const plunger = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, gantryY, 12), aluMat);
    rod.position.y = -gantryY * 0.5;
    plunger.add(rod);

    const dipper = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 18),
      makeEmissiveGlowMat(0x38bdf8, 1.45),
    );
    dipper.position.y = -gantryY;
    plunger.add(dipper);

    carriage.add(plunger);
    group.add(carriage);
    return { carriage, plunger };
  };

  const actL = buildActuator();
  const actR = buildActuator();

  group.userData.waveState = {
    waveGeo,
    actL,
    actR,
    c0: new THREE.Color(0x09192f),
    c1: new THREE.Color(0x0284c7),
    c2: new THREE.Color(0x7dd3fc),
    tmp: new THREE.Color(),
  };

  enableGroupShadows(group);
}

export function updateRealisticWaves(group, { waveParams = {}, timeS = 0 } = {}) {
  const ws = group?.userData?.waveState;
  if (!ws) return;

  const freq = Number(waveParams.frequency) || 1.6;
  const amp = Number(waveParams.amplitude) || 0.95;
  const phase = Number(waveParams.phaseOffset) || 0;
  const halfSep = (Number(waveParams.sourceSeparation) || 4.2) / 2;
  const omega = freq * 2.4;

  // Brazos actuadores posicionados sobre las dos fuentes y vibrando en fase
  ws.actL.carriage.position.x = -halfSep;
  ws.actR.carriage.position.x = halfSep;
  ws.actL.plunger.position.y = amp * Math.sin(-omega * timeS) * 0.85;
  ws.actR.plunger.position.y = amp * Math.sin(-omega * timeS + phase) * 0.85;

  const pos = ws.waveGeo.attributes.position;
  const col = ws.waveGeo.attributes.color;
  const { c0, c1, c2, tmp } = ws;

  for (let i = 0; i < pos.count; i += 1) {
    const y = waveHeightAt(pos.getX(i), pos.getZ(i), timeS, waveParams);
    pos.setY(i, y);
    const n = Math.max(0, Math.min(1, (y + 1.45) / 2.9));
    if (n < 0.52) {
      tmp.lerpColors(c0, c1, n / 0.52);
    } else {
      tmp.lerpColors(c1, c2, (n - 0.52) / 0.48);
    }
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }

  pos.needsUpdate = true;
  col.needsUpdate = true;
  ws.waveGeo.computeVertexNormals();
}

// =============================================================================
// 3B: KEPLER - ESTRELLA CONVECTIVA + SONDA ESPACIAL 3D DETALLADA
// =============================================================================

function createParabolicDishGeometry() {
  const pts = [];
  for (let i = 0; i <= 10; i += 1) {
    const r = (i / 10) * 0.34;
    const y = r * r * 1.45;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateX(Math.PI / 2); // Abre hacia +Z local
  geo.computeVertexNormals();
  return geo;
}

function buildDetailedSpaceProbe() {
  const probe = new THREE.Group();
  probe.name = 'kepler-space-probe';

  const kaptonMat = makeBrushedMetalMat(0xf59e0b, {
    metalness: 0.92,
    roughness: 0.25,
    clearcoat: 0.42,
  });
  const titaniumMat = makeBrushedMetalMat(0xcbd5e1, { metalness: 0.9, roughness: 0.2 });
  const dishMat = makeOrganicCellMat(0xf8fafc, { roughness: 0.22, clearcoat: 0.72, side: THREE.DoubleSide });
  const solarTex = getSolarPanelTexture();
  const solarMat = new THREE.MeshPhysicalMaterial({
    map: solarTex,
    color: 0x3b82f6,
    metalness: 0.45,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const plumeMat = makeEmissiveGlowMat(0x38bdf8, 1.85, {
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  // Bus hexagonal recubierto en lamina dorada Kapton
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 6), kaptonMat);
  bus.rotation.x = Math.PI / 2;
  probe.add(bus);

  // Modulo instrumental delantero
  const frontDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.14, 16), titaniumMat);
  frontDeck.rotation.x = Math.PI / 2;
  frontDeck.position.z = 0.28;
  probe.add(frontDeck);

  // 2 paneles solares fotovoltaicos azules con cuadricula y soportes
  for (const side of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), titaniumMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.x = side * 0.36;
    probe.add(boom);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.032, 0.44), titaniumMat);
    frame.position.x = side * 1.02;
    probe.add(frame);

    const cells = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.38), solarMat);
    cells.position.x = side * 1.02;
    probe.add(cells);
  }

  // Propulsor ionico trasero + pluma luminosa
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.22, 16), titaniumMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -0.32;
  probe.add(nozzle);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 16), plumeMat);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -0.7;
  plume.userData.noShadow = true;
  probe.add(plume);

  // Antena parabolica blanca articulada (apunta hacia la estrella)
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 0.34, 0.05);
  const dishMesh = new THREE.Mesh(createParabolicDishGeometry(), dishMat);
  dishPivot.add(dishMesh);

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.24, 10), titaniumMat);
  feedHorn.rotation.x = Math.PI / 2;
  feedHorn.position.z = 0.14;
  dishPivot.add(feedHorn);
  probe.add(dishPivot);

  return { probe, dishPivot, plume };
}

export function buildRealisticKepler(group) {
  clearGroup(group);

  // 1. Estrella central con fotosfera convectiva + corona luminosa + anillo ecuatorial
  const solTex = getPlanetTexture('SOL');
  const starMat = new THREE.MeshStandardMaterial({
    map: solTex,
    emissiveMap: solTex,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.05,
    roughness: 0.4,
    metalness: 0.0,
  });
  const starMesh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 36, 36), starMat);
  group.add(starMesh);

  const coronaInner = new THREE.Mesh(
    new THREE.SphereGeometry(1.52, 28, 28),
    makeEmissiveGlowMat(0xf59e0b, 1.35, { transparent: true, opacity: 0.26, depthWrite: false }),
  );
  coronaInner.userData.noShadow = true;
  group.add(coronaInner);

  const coronaOuter = new THREE.Mesh(
    new THREE.SphereGeometry(1.88, 24, 24),
    makeEmissiveGlowMat(0xfbbf24, 1.1, { transparent: true, opacity: 0.1, depthWrite: false }),
  );
  coronaOuter.userData.noShadow = true;
  group.add(coronaOuter);

  const eqRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.018, 8, 72),
    makeEmissiveGlowMat(0xfde68a, 0.8, { transparent: true, opacity: 0.35, depthWrite: false }),
  );
  eqRing.rotation.x = Math.PI / 2;
  eqRing.userData.noShadow = true;
  group.add(eqRing);

  // Anillo de referencia orbital en r = 6.0
  const refOrbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.0, 0.016, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.38, depthWrite: false }),
  );
  refOrbitRing.rotation.x = Math.PI / 2;
  refOrbitRing.userData.noShadow = true;
  group.add(refOrbitRing);

  // 2. Sonda espacial 3D detallada
  const { probe, dishPivot, plume } = buildDetailedSpaceProbe();
  group.add(probe);

  // 3. Estela orbital luminosa (buffer preasignado de 280 puntos sin realocacion GPU)
  const MAX_KEPLER_TRAIL = 280;
  const trailPositions = new Float32Array(MAX_KEPLER_TRAIL * 3);
  const trailAttr = new THREE.BufferAttribute(trailPositions, 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', trailAttr);
  trailGeo.setDrawRange(0, 1);
  const trailLine = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 }),
  );
  group.add(trailLine);

  group.userData.keplerState = {
    starMesh,
    coronaInner,
    probe,
    dishPivot,
    plume,
    trailGeo,
    trailPositions,
    trailAttr,
    maxTrail: MAX_KEPLER_TRAIL,
    satPos: { x: 6.0, y: 0, z: 0 },
    satVel: { x: 0, y: 0, z: 2.05 },
    trailPts: [new THREE.Vector3(6.0, 0, 0)],
    keplerV0: 2.05,
    timeS: 0,
  };

  launchRealisticKepler(group, 2.05);
  enableGroupShadows(group);
}

function syncKeplerTrailBuffer(ks) {
  const count = Math.min(ks.trailPts.length, ks.maxTrail);
  for (let i = 0; i < count; i += 1) {
    const p = ks.trailPts[i];
    ks.trailPositions[i * 3] = p.x;
    ks.trailPositions[i * 3 + 1] = p.y;
    ks.trailPositions[i * 3 + 2] = p.z;
  }
  ks.trailAttr.needsUpdate = true;
  ks.trailGeo.setDrawRange(0, count);
}

export function launchRealisticKepler(group, keplerV0 = 2.05) {
  const ks = group?.userData?.keplerState;
  if (!ks) return;

  const v0 = Number.isFinite(Number(keplerV0)) ? Number(keplerV0) : 2.05;
  ks.keplerV0 = v0;
  ks.satPos = { x: 6.0, y: 0, z: 0 };
  ks.satVel = { x: 0, y: 0, z: v0 };
  ks.trailPts = [new THREE.Vector3(6.0, 0, 0)];
  ks.probe.position.set(6.0, 0, 0);
  ks.probe.lookAt(6.0, 0, v0 >= 0 ? 7.0 : -7.0);
  syncKeplerTrailBuffer(ks);
}

export function updateRealisticKepler(
  group,
  { keplerGm = 25, dt = 0.016, reducedMotion = false, stepKeplerOrbit } = {},
) {
  const ks = group?.userData?.keplerState;
  if (!ks || typeof stepKeplerOrbit !== 'function') return null;

  const safeDt = Math.max(0, Math.min(0.05, dt));
  ks.timeS += safeDt;

  // Rotacion convectiva de la estrella y pulso suave de la corona
  if (!reducedMotion) {
    ks.starMesh.rotation.y += safeDt * 0.22;
    const pulse = 1 + Math.sin(ks.timeS * 2.4) * 0.025;
    ks.coronaInner.scale.setScalar(pulse);
  }

  const step = stepKeplerOrbit(ks.satPos, ks.satVel, keplerGm, safeDt * 1.2 * (reducedMotion ? 0.4 : 1));
  ks.satPos = step.pos;
  ks.satVel = step.vel;

  ks.probe.position.set(step.pos.x, step.pos.y, step.pos.z);

  // Actitud orbital: proa orientada a lo largo de la velocidad y antena apuntando a la estrella
  const speed = Math.hypot(step.vel.x, step.vel.y, step.vel.z);
  if (speed > 1e-4) {
    ks.probe.lookAt(step.pos.x + step.vel.x, step.pos.y + step.vel.y, step.pos.z + step.vel.z);
  }
  ks.dishPivot.lookAt(0, 0, 0);

  // Pulsacion sutil del propulsor ionico
  if (!reducedMotion) {
    const flame = 0.85 + Math.sin(ks.timeS * 16) * 0.18;
    ks.plume.scale.set(1, flame, 1);
  }

  ks.trailPts.push(new THREE.Vector3(step.pos.x, step.pos.y, step.pos.z));
  if (ks.trailPts.length > ks.maxTrail) ks.trailPts.shift();
  syncKeplerTrailBuffer(ks);

  if (Math.hypot(step.pos.x, step.pos.z) > 26) {
    launchRealisticKepler(group, ks.keplerV0);
  }

  return { pos: ks.satPos, vel: ks.satVel };
}
