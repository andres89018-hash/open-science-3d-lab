import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DRUG_RECEPTOR_PRESETS,
  activationBarrierKj,
  bindingAffinityKd,
  getMolecule,
  michaelisMentenRate,
  molarMass,
  reactionEnergyProfile,
  receptorOccupancy,
  relativeReactionRate,
} from '../src/science/chemistry.mjs';
import {
  analyzeCrisprGuide,
  applyPointMutation,
  buildDnaModel,
  complementBase,
  formatAminoAcidChain,
  getGenePreset,
  hardyWeinbergEquilibrium,
} from '../src/science/genetics.mjs';
import {
  CONDUCTION_MS,
  classifyPhase,
  conductionMetrics,
  goldmanHodgkinKatzMv,
  membranePotentialMv,
  nernstPotentialMv,
  simulateChannelBlockers,
} from '../src/science/neuron.mjs';
import {
  interferenceType,
  orbitalElements3D,
  orbitalMetrics,
  specificMechanicalEnergy,
  stepKeplerOrbit,
  stepKeplerVerlet,
  waveHeightAt,
  wavelengthMeters,
} from '../src/science/physics.mjs';
import {
  buildTelemetryFilename,
  formatDeepLinkHash,
  formatExperimentQuery,
  parseDeepLinkHash,
  parseExperimentQuery,
  resolveShareableState,
  serializeTelemetryCsv,
  serializeTelemetryJson,
} from '../src/export/telemetry.mjs';
import {
  FLUOROPHORE_PRESETS,
  OBJECTIVE_PRESETS,
  computeColocalization,
  computeHemocytometer,
  computeOptics,
  computeOtsuThreshold,
  generateSyntheticSlide,
  segmentBioImage,
} from '../src/science/microscopy.mjs';
import {
  analyzePrimer,
  assessNucleicAcidPurity,
  computeQpcrLivak,
  fitMicrobialGrowth,
  fitStandardCurve,
  parseGrayscaleMatrix,
} from '../src/science/assays.mjs';
import { runScilabCli } from '../bin/scilab.mjs';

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

test('1A Genetics: Hardy-Weinberg equilibrium frequencies, expected counts, and range guard', () => {
  const hw = hardyWeinbergEquilibrium(0.7, 1000);
  assert.ok(Math.abs(hw.q - 0.3) < 1e-12);
  assert.ok(Math.abs(hw.freqAA - 0.49) < 1e-12);
  assert.ok(Math.abs(hw.freqAa - 0.42) < 1e-12);
  assert.ok(Math.abs(hw.freqaa - 0.09) < 1e-12);
  assert.ok(Math.abs(hw.sumFreq - 1) < 1e-12);
  assert.ok(Math.abs(hw.expectedCounts.Aa - 420) < 1e-9);
  assert.throws(() => hardyWeinbergEquilibrium(1.2, 1000), RangeError);
});

test('1A Genetics: CRISPR-Cas9 guide analysis (GC%, Tm Wallace/salt-adjusted, NGG PAM detection)', () => {
  const guide = analyzeCrisprGuide('GCTAGCTAGCTAGCTAGCTACGG');
  assert.equal(guide.length, 23);
  assert.ok(guide.gcPercent > 50 && guide.gcPercent < 60);
  assert.equal(guide.optimalGc, true);
  assert.equal(guide.endsWithPam, true);
  assert.equal(guide.hasPam, true);
  assert.equal(guide.pamSites[guide.pamSites.length - 1].pam, 'CGG');
  assert.equal(guide.pamSites[guide.pamSites.length - 1].protospacer20, 'GCTAGCTAGCTAGCTAGCTA');
  assert.ok(guide.tmWallaceC > 60 && guide.tmSaltAdjustedC > 50);
});

test('1B Neuron: Nernst equilibrium potential for K+ and Na+ at 310.15 K', () => {
  const eK = nernstPotentialMv({ z: 1, concOutMm: 4, concInMm: 140, tempK: 310.15 });
  const eNa = nernstPotentialMv({ z: 1, concOutMm: 145, concInMm: 12, tempK: 310.15 });
  assert.ok(eK < -90 && eK > -100, `Expected E_K near -95 mV, got ${eK}`);
  assert.ok(eNa > 60 && eNa < 70, `Expected E_Na near +66.5 mV, got ${eNa}`);
});

test('1B Neuron: Goldman-Hodgkin-Katz resting membrane potential in physiological range', () => {
  const vm = goldmanHodgkinKatzMv();
  assert.ok(vm < -60 && vm > -75, `Expected GHK resting Vm near -68 mV, got ${vm}`);
});

test('1B Neuron: Ion-channel blockers (TTX attenuates Na+ spike, TEA prolongs repolarization)', () => {
  const ctrlPeak = simulateChannelBlockers(0.34);
  const ttxPeak = simulateChannelBlockers(0.34, { ttxBlock: 0.9 });
  assert.ok(ttxPeak.voltageMv < ctrlPeak.voltageMv - 40);
  assert.ok(ttxPeak.gNaNorm < ctrlPeak.gNaNorm);

  const ctrlRepol = simulateChannelBlockers(0.65);
  const teaRepol = simulateChannelBlockers(0.65, { teaBlock: 0.9 });
  assert.ok(teaRepol.voltageMv > ctrlRepol.voltageMv);
  assert.ok(teaRepol.gKNorm < ctrlRepol.gKNorm);
});

test('2B Chemistry: Michaelis-Menten kinetics across competitive, noncompetitive & uncompetitive inhibition', () => {
  const base = michaelisMentenRate({ substrateMm: 10, vmax: 100, km: 10 });
  assert.equal(base.rate, 50);
  assert.equal(base.saturationFraction, 0.5);

  const comp = michaelisMentenRate({ substrateMm: 10, vmax: 100, km: 10, inhibitorMm: 5, ki: 5, inhibition: 'competitive' });
  assert.equal(comp.kmApp, 20);
  assert.equal(comp.vmaxApp, 100);
  assert.ok(comp.rate < base.rate);

  const noncomp = michaelisMentenRate({ substrateMm: 10, vmax: 100, km: 10, inhibitorMm: 5, ki: 5, inhibition: 'noncompetitive' });
  assert.equal(noncomp.kmApp, 10);
  assert.equal(noncomp.vmaxApp, 50);

  const uncomp = michaelisMentenRate({ substrateMm: 10, vmax: 100, km: 10, inhibitorMm: 5, ki: 5, inhibition: 'uncompetitive' });
  assert.equal(uncomp.kmApp, 5);
  assert.equal(uncomp.vmaxApp, 50);
});

test('3B Physics: Velocity Verlet integrator conserves specific mechanical energy (< 0.01% drift)', () => {
  const gm = 36;
  let state = { pos: { x: 6, y: 0, z: 0 }, vel: { x: 0, y: 0, z: Math.sqrt(gm / 6) * 1.15 } };
  const e0 = specificMechanicalEnergy(state.pos, state.vel, gm);
  for (let i = 0; i < 500; i++) {
    state = stepKeplerVerlet(state.pos, state.vel, gm, 0.02);
  }
  const eEnd = specificMechanicalEnergy(state.pos, state.vel, gm);
  const relDrift = Math.abs(eEnd - e0) / Math.abs(e0);
  assert.ok(relDrift < 1e-4, `Expected <0.01% drift, got ${relDrift}`);
});

test('3B Physics: 3D orbital elements verify circular eccentricity and Kepler 3rd Law', () => {
  const gm = 36;
  const r0 = 6;
  const vCirc = Math.sqrt(gm / r0);
  const el = orbitalElements3D({ x: r0, y: 0, z: 0 }, { x: 0, y: 0, z: vCirc }, gm);
  assert.ok(el.eccentricity < 1e-12);
  assert.ok(Math.abs(el.semiMajorAxis - r0) < 1e-12);
  const keplerRatio = (el.orbitalPeriod ** 2) / (el.semiMajorAxis ** 3);
  const expected = (4 * Math.PI * Math.PI) / gm;
  assert.ok(Math.abs(keplerRatio - expected) < 1e-10);
});

test('Export Telemetry: serializeTelemetryCsv obeys RFC-4180 escaping and empty-array guard', () => {
  assert.equal(serializeTelemetryCsv([]), '');
  const csv = serializeTelemetryCsv([
    { timestamp_s: 0.5, module: 'bio-dna', note: 'GFP, "wild-type"\nline2' },
    { timestamp_s: 1.0, module: 'bio-dna', note: 'ok' },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'timestamp_s,module,note');
  assert.ok(csv.includes('"GFP, ""wild-type""\nline2"'));
});

test('Export Telemetry: serializeTelemetryJson emits schemaVersion 2.1.0 with SI metadata', () => {
  const raw = serializeTelemetryJson(
    { module: 'phys-kepler', parameters: { gm: 36, v0: 2.45 }, exportedAt: '2026-01-01T00:00:00.000Z' },
    [{ timestamp_s: 0, radius_m: 6 }],
  );
  const doc = JSON.parse(raw);
  assert.equal(doc.schemaVersion, '2.1.0');
  assert.equal(doc.lab, 'open-science-3d-lab');
  assert.equal(doc.units, 'SI');
  assert.equal(doc.module, 'phys-kepler');
  assert.equal(doc.sampleCount, 1);
  assert.deepEqual(doc.parameters, { gm: 36, v0: 2.45 });
});

test('Export Telemetry: formatExperimentQuery and parseExperimentQuery round-trip and alias support', () => {
  const q = formatExperimentQuery('phys-kepler', { gm: 45, v0: '2.80' });
  assert.equal(q, '?module=phys-kepler&gm=45&v0=2.80');
  const parsed = parseExperimentQuery(`https://example.org/${q}#ignored`);
  assert.deepEqual(parsed, {
    moduleId: 'phys-kepler',
    discipline: 'phys',
    params: { gm: '45', v0: '2.80' },
  });
  assert.equal(parseExperimentQuery('?mod=chem-vsepr&mol=NH3')?.moduleId, 'chem-vsepr');
  assert.equal(parseExperimentQuery('?module=unknown-lab'), null);
});

test('Export Telemetry: resolveShareableState prioritizes query over hash and supports hash fallback', () => {
  const fromQuery = resolveShareableState({ search: '?module=chem-kinetics&temp=420', hash: '#mod=bio-dna' });
  assert.equal(fromQuery.moduleId, 'chem-kinetics');
  assert.equal(fromQuery.params.temp, '420');

  const fromHash = resolveShareableState({ search: '', hash: formatDeepLinkHash('bio-neuron', { demyelin: '1' }) });
  assert.equal(fromHash.moduleId, 'bio-neuron');
  assert.equal(fromHash.params.demyelin, '1');
  assert.equal(parseDeepLinkHash('#phys-waves')?.discipline, 'phys');
});

test('Export Telemetry: buildTelemetryFilename produces deterministic filesystem-safe UTC names', () => {
  const ts = new Date('2026-05-15T14:30:45.123Z');
  assert.equal(
    buildTelemetryFilename('chem-vsepr', 'csv', ts),
    'open-science-3d-lab_chem-vsepr_20260515T143045Z.csv',
  );
  assert.equal(
    buildTelemetryFilename('invalid-mod', 'JSON!', ts),
    'open-science-3d-lab_bio-dna_20260515T143045Z.json',
  );
});

test('1C Microscopy: computeOptics calculates Abbe diffraction limit, Nyquist sampling, and scale bar', () => {
  const oil100 = OBJECTIVE_PRESETS['100x-oil'];
  const gfp = FLUOROPHORE_PRESETS.GFP;
  const opt100 = computeOptics({
    magnification: oil100.magnification,
    na: oil100.na,
    wavelengthNm: gfp.wavelengthNm,
    refractiveIndex: oil100.refractiveIndex,
    sensorPixelUm: 6.5,
    viewportWidthPx: 512,
  });
  const expectedAbbe = (0.61 * 0.509) / 1.4;
  assert.ok(Math.abs(opt100.abbeLateralUm - expectedAbbe) < 1e-6);
  assert.equal(opt100.nyquistOk, true);
  assert.ok(opt100.scaleBar.lengthUm > 0 && opt100.scaleBar.widthPx > 0);
  assert.ok(opt100.scaleBar.label.endsWith(' µm'));

  const air40 = OBJECTIVE_PRESETS['40x'];
  const opt40 = computeOptics({
    magnification: air40.magnification,
    na: air40.na,
    wavelengthNm: gfp.wavelengthNm,
    refractiveIndex: air40.refractiveIndex,
  });
  assert.ok(opt100.abbeLateralUm < opt40.abbeLateralUm);
});

test('1C Microscopy: computeOptics guards against physically impossible NA > n', () => {
  assert.throws(
    () => computeOptics({ magnification: 40, na: 1.4, refractiveIndex: 1.0 }),
    RangeError,
  );
});

test('1C Microscopy: computeOtsuThreshold cleanly separates bimodal foreground/background', () => {
  const bimodal = new Uint8Array(200);
  bimodal.fill(20, 0, 120);
  bimodal.fill(220, 120, 200);
  const t = computeOtsuThreshold(bimodal);
  assert.ok(t >= 20 && t < 220, `Expected threshold between 20 and 220, got ${t}`);
});

test('1C Microscopy: segmentBioImage on generateSyntheticSlide matches expectedCount and circularity', () => {
  const slide = generateSyntheticSlide({ width: 128, height: 128, cellCount: 16, radiusPx: 5, seed: 42 });
  const seg = segmentBioImage({
    data: slide.gray,
    width: slide.width,
    height: slide.height,
    channels: 1,
    umPerPixel: 0.325,
  });
  assert.equal(seg.count, slide.expectedCount);
  assert.ok(seg.confluencePct > 0 && seg.confluencePct < 50);
  assert.ok(seg.meanAreaUm2 > 0 && seg.meanDiameterUm > 0);
  assert.ok(seg.meanCircularity > 0 && seg.meanCircularity <= 1);
  for (const cell of seg.cells) {
    assert.ok(cell.circularity > 0 && cell.circularity <= 1);
    assert.ok(cell.areaUm2 > 0);
  }
});

test('1C Microscopy: segmentBioImage supports 4-channel RGBA and brightfield inversion', () => {
  const w = 32;
  const h = 32;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const inCell = (x - 16) ** 2 + (y - 16) ** 2 <= 16;
      const val = inCell ? 25 : 235;
      rgba[idx] = val;
      rgba[idx + 1] = val;
      rgba[idx + 2] = val;
      rgba[idx + 3] = 255;
    }
  }
  const seg = segmentBioImage({
    data: rgba,
    width: w,
    height: h,
    channels: 4,
    channelMode: 'luma',
    invert: true,
    umPerPixel: 0.2,
  });
  assert.equal(seg.count, 1);
  assert.ok(Math.abs(seg.cells[0].centroidX - 16) <= 1);
  assert.ok(Math.abs(seg.cells[0].centroidY - 16) <= 1);
});

test('1C Microscopy: computeColocalization returns r=1 for identical channels and M1=M2=0 for orthogonal', () => {
  const a = new Uint8Array([0, 0, 120, 240, 180, 0]);
  const b = new Uint8Array([0, 0, 120, 240, 180, 0]);
  const identical = computeColocalization(a, b, 20, 20);
  assert.ok(Math.abs(identical.pearsonR - 1) < 1e-12);
  assert.equal(identical.mandersM1, 1);
  assert.equal(identical.mandersM2, 1);

  const c = new Uint8Array([200, 150, 0, 0, 0, 100]);
  const ortho = computeColocalization(a, c, 20, 20);
  assert.equal(ortho.mandersM1, 0);
  assert.equal(ortho.mandersM2, 0);
});

test('1C Microscopy: computeHemocytometer computes viability and cells/mL accurately', () => {
  const res = computeHemocytometer({
    liveCount: 180,
    deadCount: 20,
    squaresCounted: 4,
    dilutionFactor: 2,
  });
  assert.equal(res.totalCount, 200);
  assert.equal(res.viabilityPct, 90);
  assert.equal(res.liveCellsPerMl, 900000);
  assert.equal(res.totalCellsPerMl, 1000000);
});

test('Assays: fitStandardCurve achieves R^2 > 0.99 and interpolates diluted unknowns', () => {
  const standards = [
    { conc: 0, abs: 0.05 },
    { conc: 100, abs: 0.25 },
    { conc: 200, abs: 0.45 },
    { conc: 400, abs: 0.85 },
  ];
  const fit = fitStandardCurve(standards, [{ id: 'S1', abs: 0.55, dilution: 2 }]);
  assert.ok(fit.rSquared > 0.99);
  assert.ok(Math.abs(fit.slope - 0.002) < 1e-12);
  assert.ok(Math.abs(fit.intercept - 0.05) < 1e-12);
  assert.ok(Math.abs(fit.unknowns[0].estimatedConc - 250) < 1e-9);
  assert.ok(Math.abs(fit.unknowns[0].correctedConc - 500) < 1e-9);
  assert.equal(fit.unknowns[0].withinRange, true);
});

test('Assays: assessNucleicAcidPurity classifies dsDNA, RNA, contaminated, and low-signal samples', () => {
  const dna = assessNucleicAcidPurity({ a260: 1.8, a280: 1.0, a230: 0.9 });
  assert.equal(dna.moleculeGuess, 'dsDNA');
  assert.equal(dna.purityStatus, 'OPTIMAL');
  assert.equal(dna.concUgMl, 90);

  const rna = assessNucleicAcidPurity({ a260: 2.0, a280: 1.0, a230: 1.0 });
  assert.equal(rna.moleculeGuess, 'RNA');

  const dirty = assessNucleicAcidPurity({ a260: 1.0, a280: 0.8, a230: 0.9 });
  assert.equal(dirty.purityStatus, 'CONTAMINATED');
  assert.ok(dirty.warnings.length >= 2);

  const low = assessNucleicAcidPurity({ a260: 0.02, a280: 0.01, a230: 0.01 });
  assert.equal(low.purityStatus, 'LOW_CONCENTRATION');
});

test('Assays: computeQpcrLivak computes 2^(-ddCt) fold change and regulation status', () => {
  const up = computeQpcrLivak({
    targetCtrl: [24.0, 24.0],
    refCtrl: [18.0, 18.0],
    targetTreat: [21.0, 21.0],
    refTreat: [18.0, 18.0],
  });
  assert.equal(up.deltaDeltaCt, -3);
  assert.equal(up.foldChange, 8);
  assert.equal(up.log2FoldChange, 3);
  assert.equal(up.regulation, 'UPREGULATED');

  const down = computeQpcrLivak({
    targetCtrl: 20,
    refCtrl: 18,
    targetTreat: 22,
    refTreat: 18,
  });
  assert.equal(down.foldChange, 0.25);
  assert.equal(down.regulation, 'DOWNREGULATED');
});

test('Assays: analyzePrimer computes GC%, Tm Wallace/salt-adjusted, 3-prime clamp, and homopolymer warnings', () => {
  const good = analyzePrimer('ATGCGTACGTTAGCTAGCCG');
  assert.equal(good.length, 20);
  assert.ok(Math.abs(good.gcPct - 55) < 1e-12);
  assert.equal(good.hasGcClamp, true);
  assert.ok(good.tmWallaceC === 62);
  assert.ok(good.tmSaltAdjustedC > 50 && good.tmSaltAdjustedC < 65);
  assert.equal(good.warnings.length, 0);

  const bad = analyzePrimer('AAAAATTTTT');
  assert.equal(bad.hasGcClamp, false);
  assert.ok(bad.maxHomopolymer >= 5);
  assert.ok(bad.warnings.length >= 3);
});

test('Assays: fitMicrobialGrowth extracts exponential growth rate mu and doubling time with R^2 > 0.99', () => {
  const muTrue = Math.LN2 / 0.5; // 0.5 h (30 min) doubling time
  const samples = [0, 0.5, 1.0, 1.5, 2.0].map((t) => ({
    timeH: t,
    od600: 0.05 * Math.exp(muTrue * t),
  }));
  const fit = fitMicrobialGrowth(samples);
  assert.ok(fit.rSquared > 0.999);
  assert.ok(Math.abs(fit.doublingTimeHours - 0.5) < 1e-6);
  assert.ok(Math.abs(fit.doublingTimeMin - 30) < 1e-4);
});

test('Assays: parseGrayscaleMatrix parses ASCII PGM P2 with comments and CSV numeric matrices', () => {
  const pgm = 'P2\n# Synthetic 2x2\n2 2\n255\n0 128\n255 64\n';
  const m1 = parseGrayscaleMatrix(pgm);
  assert.equal(m1.width, 2);
  assert.equal(m1.height, 2);
  assert.deepEqual(Array.from(m1.gray), [0, 128, 255, 64]);

  const csv = '0, 50, 100\n150, 200, 255\n';
  const m2 = parseGrayscaleMatrix(csv);
  assert.equal(m2.width, 3);
  assert.equal(m2.height, 2);
  assert.deepEqual(Array.from(m2.gray), [0, 50, 100, 150, 200, 255]);
});

test('Assays: parseGrayscaleMatrix parses binary PGM P5 Uint8Array', () => {
  const header = new TextEncoder().encode('P5\n2 2\n255\n');
  const pixels = new Uint8Array([10, 80, 160, 250]);
  const combined = new Uint8Array(header.length + pixels.length);
  combined.set(header, 0);
  combined.set(pixels, header.length);
  const parsed = parseGrayscaleMatrix(combined);
  assert.equal(parsed.width, 2);
  assert.equal(parsed.height, 2);
  assert.deepEqual(Array.from(parsed.gray), [10, 80, 160, 250]);
});

test('Export Telemetry: bio-microscopy deep-links, query round-trip, and filename support', () => {
  const q = formatExperimentQuery('bio-microscopy', { obj: '100x-oil', fluor: 'GFP', focus: '0.0' });
  assert.equal(q, '?module=bio-microscopy&obj=100x-oil&fluor=GFP&focus=0.0');
  const parsed = parseExperimentQuery(q);
  assert.deepEqual(parsed, {
    moduleId: 'bio-microscopy',
    discipline: 'bio',
    params: { obj: '100x-oil', fluor: 'GFP', focus: '0.0' },
  });
  assert.equal(parseDeepLinkHash('#bio-microscopy')?.discipline, 'bio');
  const ts = new Date('2026-06-01T12:00:00.000Z');
  assert.equal(
    buildTelemetryFilename('bio-microscopy', 'csv', ts),
    'open-science-3d-lab_bio-microscopy_20260601T120000Z.csv',
  );
});

test('CLI: runScilabCli executes optics, count-cells, hemocytometer, assay-curve, purity, qpcr, and primer', async () => {
  const origLog = console.log;
  console.log = () => {};
  try {
    const opt = await runScilabCli(['optics', '--mag', '100', '--na', '1.4', '--wavelength-nm', '509', '--n', '1.515', '--json']);
    assert.ok(opt.abbeLateralUm > 0.2 && opt.abbeLateralUm < 0.25);

    const cells = await runScilabCli(['count-cells', '--demo', '--cells', '14', '--um-per-px', '0.325', '--json']);
    assert.equal(cells.count, 14);

    const hemo = await runScilabCli(['hemocytometer', '--live', '100', '--dead', '0', '--squares', '4', '--dilution', '1', '--json']);
    assert.equal(hemo.viabilityPct, 100);
    assert.equal(hemo.liveCellsPerMl, 250000);

    const curve = await runScilabCli(['assay-curve', '--standards', '0:0.05,100:0.25,200:0.45', '--unknowns', '0.35', '--json']);
    assert.ok(curve.rSquared > 0.99);
    assert.ok(Math.abs(curve.unknowns[0].estimatedConc - 150) < 1e-9);

    const pur = await runScilabCli(['purity', '--a260', '1.8', '--a280', '1.0', '--a230', '0.9', '--json']);
    assert.equal(pur.purityStatus, 'OPTIMAL');

    const qpcr = await runScilabCli([
      'qpcr',
      '--target-ctrl', '24,24',
      '--ref-ctrl', '18,18',
      '--target-treat', '22,22',
      '--ref-treat', '18,18',
      '--json',
    ]);
    assert.equal(qpcr.foldChange, 4);

    const prim = await runScilabCli(['primer', 'ATGCGTACGTTAGCTAGCCG', '--na-mm', '50', '--json']);
    assert.equal(prim.length, 20);
    assert.equal(prim.hasGcClamp, true);
  } finally {
    console.log = origLog;
  }
});
