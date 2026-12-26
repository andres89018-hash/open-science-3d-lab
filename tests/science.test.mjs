import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DRUG_RECEPTOR_PRESETS,
  activationBarrierKj,
  bindingAffinityKd,
  getMolecule,
  molarMass,
  reactionEnergyProfile,
  receptorOccupancy,
  relativeReactionRate,
} from '../src/science/chemistry.mjs';
import {
  applyPointMutation,
  buildDnaModel,
  complementBase,
  formatAminoAcidChain,
  getGenePreset,
} from '../src/science/genetics.mjs';
import { CONDUCTION_MS, classifyPhase, conductionMetrics, membranePotentialMv } from '../src/science/neuron.mjs';
import {
  interferenceType,
  orbitalMetrics,
  specificMechanicalEnergy,
  stepKeplerOrbit,
  waveHeightAt,
  wavelengthMeters,
} from '../src/science/physics.mjs';

test('1A Biology: real gene presets (GFP, INSULINA, HEMOGLOBINA) translate cleanly', () => {
  for (const id of ['GFP', 'INSULINA', 'HEMOGLOBINA']) {
    const g = getGenePreset(id);
    const model = buildDnaModel(g.sequence);
    assert.ok(model.mrna.startsWith('AUG'));
    assert.ok(formatAminoAcidChain(model.mrna).startsWith('Met-'));
  }
});

test('1A Biology: DNA pairing and point mutation classification (sickle-cell Glu->Val)', () => {
  assert.equal(complementBase('A'), 'T');
  const hbb = getGenePreset('HEMOGLOBINA').sequence;
  // Position 19 (0-based) is A in GAG (codon 7: index 18..20) -> T gives GUG (Val)
  const mut = applyPointMutation(hbb, 19, 'T');
  assert.equal(mut.impactType, 'missense');
  assert.equal(mut.originalAa, 'Glu');
  assert.equal(mut.mutatedAa, 'Val');
});

test('1B Biology: Neuron action potential traverses -70mV -> -55mV -> +40mV -> -80mV -> -70mV', () => {
  assert.equal(membranePotentialMv(0), -70);
  assert.equal(Math.round(membranePotentialMv(0.12)), -55);
  assert.equal(Math.round(membranePotentialMv(0.34)), 40);
  assert.equal(Math.round(membranePotentialMv(0.72)), -80);
  assert.equal(classifyPhase(0.25).id, 'depolarization');
});

test('1B Biology: Demyelination drops conduction speed and peak voltage', () => {
  assert.equal(conductionMetrics(false).speedMs, CONDUCTION_MS.MYELINATED);
  assert.equal(conductionMetrics(true).speedMs, CONDUCTION_MS.DEMYELINATED);
  assert.ok(membranePotentialMv(0.34, true) < membranePotentialMv(0.34, false));
});

test('2A Chemistry: VSEPR geometries, hybridization, and dipole moments for 5 molecules', () => {
  const h2o = getMolecule('H2O');
  assert.equal(h2o.hybridization, 'sp³');
  assert.equal(h2o.dipoleDebye, 1.85);
  assert.equal(molarMass('H2O'), 18.02);

  const nh3 = getMolecule('NH3');
  assert.equal(nh3.bondAngleDeg, 107.0);
  assert.equal(nh3.polar, true);
  assert.equal(molarMass('NH3'), 17.03);

  assert.equal(getMolecule('CO2').hybridization, 'sp');
  assert.equal(getMolecule('CH4').dipoleDebye, 0.0);
  assert.equal(getMolecule('C6H6').hybridization, 'sp²');
});

test('2B Chemistry: Catalyst lowers activation barrier and accelerates Arrhenius rate', () => {
  assert.ok(activationBarrierKj(true) < activationBarrierKj(false));
  const rateUncat = relativeReactionRate(300, false);
  const rateCat = relativeReactionRate(300, true);
  assert.ok(rateCat > rateUncat * 10);
});

test('2B Chemistry: Reaction energy profile peaks lower with catalyst', () => {
  const peakUncat = reactionEnergyProfile(0.45, false);
  const peakCat = reactionEnergyProfile(0.45, true);
  assert.ok(peakCat < peakUncat);
  assert.ok(reactionEnergyProfile(1, false) < reactionEnergyProfile(0, false));
});

test('3A Physics: Wavelength formula lambda = v / f', () => {
  assert.equal(wavelengthMeters(3.2, 1.6), 2.0);
  assert.equal(wavelengthMeters(4.0, 2.0), 2.0);
});

test('3A Physics: Wave superposition constructive vs destructive interference', () => {
  assert.equal(interferenceType(0).id, 'constructive');
  assert.equal(interferenceType(Math.PI).id, 'destructive');
  const hDestr = Math.abs(
    waveHeightAt(0, 0, 0.4, { frequency: 1.5, amplitude: 1.0, phaseOffset: Math.PI, sourceSeparation: 4 }),
  );
  assert.ok(hDestr < 1e-9);
});

test('3B Physics: Kepler orbital regimes (circular, elliptical, escape) and symplectic step', () => {
  const gm = 36;
  const r0 = 6;
  const circ = orbitalMetrics(gm, r0, Math.sqrt(gm / r0));
  assert.equal(circ.regime, 'circular');
  assert.ok(circ.specificEnergy < 0);

  const ell = orbitalMetrics(gm, r0, Math.sqrt(gm / r0) * 1.2);
  assert.equal(ell.regime, 'elliptical');

  const esc = orbitalMetrics(gm, r0, Math.sqrt((2 * gm) / r0) * 1.05);
  assert.equal(esc.regime, 'escape');
  assert.ok(esc.specificEnergy > 0);

  const next = stepKeplerOrbit({ x: 6, y: 0, z: 0 }, { x: 0, y: 0, z: circ.vCircular }, gm, 0.05);
  assert.ok(Math.hypot(next.pos.x, next.pos.z) > 5.8 && Math.hypot(next.pos.x, next.pos.z) < 6.2);
});

test('2C Pharmacology: Drug-receptor Kd and Hill-Langmuir occupancy (50% at [L] = Kd)', () => {
  const kd = bindingAffinityKd(DRUG_RECEPTOR_PRESETS.AGONIST_FULL.deltaG_kJ, 310.15);
  assert.ok(kd > 0 && kd < 1e-6);
  assert.equal(receptorOccupancy(0, kd), 0);
  assert.ok(Math.abs(receptorOccupancy(kd, kd) - 0.5) < 1e-12);
  assert.ok(receptorOccupancy(kd * 100, kd) > 0.99);
});

test('2B Chemistry: Arrhenius rate increases monotonically with temperature', () => {
  assert.ok(relativeReactionRate(350, false) > relativeReactionRate(300, false));
  assert.ok(relativeReactionRate(400, true) > relativeReactionRate(320, true));
});

test('3B Physics: Symplectic Kepler integrator conserves specific energy (< 2% drift over 500 steps)', () => {
  const gm = 36;
  let state = { pos: { x: 6, y: 0, z: 0 }, vel: { x: 0, y: 0, z: Math.sqrt(gm / 6) * 1.15 } };
  const e0 = specificMechanicalEnergy(state.pos, state.vel, gm);
  for (let i = 0; i < 500; i++) {
    state = stepKeplerOrbit(state.pos, state.vel, gm, 0.02);
  }
  const eEnd = specificMechanicalEnergy(state.pos, state.vel, gm);
  const relDrift = Math.abs(eEnd - e0) / Math.abs(e0);
  assert.ok(relDrift < 0.02, `Expected <2% drift, got ${relDrift}`);
});
