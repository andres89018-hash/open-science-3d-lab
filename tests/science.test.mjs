import assert from 'node:assert/strict';
import test from 'node:test';
import { getMolecule, molarMass } from '../src/science/chemistry.mjs';
import { applyPointMutation, buildDnaModel, complementBase } from '../src/science/genetics.mjs';
import { interferenceType, waveHeightAt } from '../src/science/physics.mjs';

test('Biology: DNA pairing, mRNA transcription (T->U), and point mutation classification', () => {
  assert.equal(complementBase('A'), 'T');
  assert.equal(complementBase('C'), 'G');
  const model = buildDnaModel('ATGGCTTAG');
  assert.equal(model.mrna, 'AUGGCUUAG');
  const nonsense = applyPointMutation('ATGTACTAG', 5, 'G');
  assert.equal(nonsense.impactType, 'nonsense');
  assert.equal(nonsense.mutatedAa, 'STOP');
});

test('Chemistry: VSEPR geometries, polarity, bond angles, and molar masses', () => {
  const h2o = getMolecule('H2O');
  assert.equal(h2o.bondAngleDeg, 104.5);
  assert.equal(h2o.polar, true);
  assert.equal(molarMass('H2O'), 18.02);

  const co2 = getMolecule('CO2');
  assert.equal(co2.bondAngleDeg, 180.0);
  assert.equal(co2.polar, false);

  const ch4 = getMolecule('CH4');
  assert.equal(ch4.bondAngleDeg, 109.5);
  assert.equal(ch4.atoms.length, 5);

  const c6h6 = getMolecule('C6H6');
  assert.equal(c6h6.atoms.length, 12);
  assert.equal(c6h6.bonds.length, 12);
});

test('Physics: wave superposition constructive vs destructive interference at midpoint', () => {
  assert.equal(interferenceType(0).id, 'constructive');
  assert.equal(interferenceType(Math.PI).id, 'destructive');

  const hConstructive = Math.abs(
    waveHeightAt(0, 0, 0.35, { frequency: 1.5, amplitude: 1.0, phaseOffset: 0, sourceSeparation: 4 }),
  );
  const hDestructive = Math.abs(
    waveHeightAt(0, 0, 0.35, { frequency: 1.5, amplitude: 1.0, phaseOffset: Math.PI, sourceSeparation: 4 }),
  );
  assert.ok(hConstructive > 0.1);
  assert.ok(hDestructive < 1e-9);
});
