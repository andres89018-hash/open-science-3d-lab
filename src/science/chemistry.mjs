/** Pure VSEPR molecular geometry, dipole moment & Arrhenius kinetics / catalysis model. */

export const ELEMENT_SPECS = Object.freeze({
  H: { nameEs: 'Hidrógeno', color: 0xf8fafc, radius: 0.32, mass: 1.008 },
  C: { nameEs: 'Carbono', color: 0x475569, radius: 0.56, mass: 12.011 },
  N: { nameEs: 'Nitrógeno', color: 0x3b82f6, radius: 0.54, mass: 14.007 },
  O: { nameEs: 'Oxígeno', color: 0xef4444, radius: 0.52, mass: 15.999 },
});

function buildBenzene() {
  const atoms = [];
  const bonds = [];
  const rC = 1.65;
  const rH = 2.75;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    atoms.push({ element: 'C', pos: [Math.cos(a) * rC, Math.sin(a) * rC, 0] });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    atoms.push({ element: 'H', pos: [Math.cos(a) * rH, Math.sin(a) * rH, 0] });
  }
  for (let i = 0; i < 6; i++) {
    bonds.push({ from: i, to: (i + 1) % 6, order: i % 2 === 0 ? 2 : 1 });
    bonds.push({ from: i, to: i + 6, order: 1 });
  }
  return { atoms, bonds };
}

const benzene = buildBenzene();

export const MOLECULES = Object.freeze({
  H2O: {
    id: 'H2O',
    formula: 'H₂O',
    nameEs: 'Agua',
    geometryEs: 'Angular (AX₂E₂)',
    hybridization: 'sp³',
    bondAngleDeg: 104.5,
    dipoleDebye: 1.85,
    polar: true,
    summaryEs: 'Dos pares solitarios en el oxígeno comprimen el ángulo H-O-H a 104.5°, generando un dipolo fuerte (1.85 D).',
    atoms: [
      { element: 'O', pos: [0, 0.35, 0] },
      { element: 'H', pos: [-1.18, -0.56, 0] },
      { element: 'H', pos: [1.18, -0.56, 0] },
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 0, to: 2, order: 1 },
    ],
  },
  CO2: {
    id: 'CO2',
    formula: 'CO₂',
    nameEs: 'Dióxido de carbono',
    geometryEs: 'Lineal (AX₂)',
    hybridization: 'sp',
    bondAngleDeg: 180.0,
    dipoleDebye: 0.0,
    polar: false,
    summaryEs: 'Dos dobles enlaces simétricos a 180° cancelan sus dipolos: momento dipolar neto 0.00 D.',
    atoms: [
      { element: 'C', pos: [0, 0, 0] },
      { element: 'O', pos: [-1.75, 0, 0] },
      { element: 'O', pos: [1.75, 0, 0] },
    ],
    bonds: [
      { from: 0, to: 1, order: 2 },
      { from: 0, to: 2, order: 2 },
    ],
  },
  CH4: {
    id: 'CH4',
    formula: 'CH₄',
    nameEs: 'Metano',
    geometryEs: 'Tetraédrica (AX₄)',
    hybridization: 'sp³',
    bondAngleDeg: 109.5,
    dipoleDebye: 0.0,
    polar: false,
    summaryEs: 'Cuatro enlaces C-H equidistantes a 109.5° en simetría tetraédrica perfecta; molécula apolar (0.00 D).',
    atoms: [
      { element: 'C', pos: [0, 0, 0] },
      { element: 'H', pos: [1.05, 1.05, 1.05] },
      { element: 'H', pos: [1.05, -1.05, -1.05] },
      { element: 'H', pos: [-1.05, 1.05, -1.05] },
      { element: 'H', pos: [-1.05, -1.05, 1.05] },
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 0, to: 2, order: 1 },
      { from: 0, to: 3, order: 1 },
      { from: 0, to: 4, order: 1 },
    ],
  },
  NH3: {
    id: 'NH3',
    formula: 'NH₃',
    nameEs: 'Amoníaco',
    geometryEs: 'Piramidal trigonal (AX₃E)',
    hybridization: 'sp³',
    bondAngleDeg: 107.0,
    dipoleDebye: 1.47,
    polar: true,
    summaryEs: 'Un par solitario en el nitrógeno cierra los ángulos H-N-H a 107°, produciendo polaridad neta (1.47 D).',
    atoms: [
      { element: 'N', pos: [0, 0.48, 0] },
      { element: 'H', pos: [1.08, -0.32, 0] },
      { element: 'H', pos: [-0.54, -0.32, 0.94] },
      { element: 'H', pos: [-0.54, -0.32, -0.94] },
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 0, to: 2, order: 1 },
      { from: 0, to: 3, order: 1 },
    ],
  },
  C6H6: {
    id: 'C6H6',
    formula: 'C₆H₆',
    nameEs: 'Benceno',
    geometryEs: 'Hexagonal plana (aromática)',
    hybridization: 'sp²',
    bondAngleDeg: 120.0,
    dipoleDebye: 0.0,
    polar: false,
    summaryEs: 'Anillo plano de 6 carbonos sp² a 120° con electrones pi deslocalizados; simetría total (0.00 D).',
    atoms: benzene.atoms,
    bonds: benzene.bonds,
  },
});

export function getMolecule(id) {
  const mol = MOLECULES[String(id ?? '').toUpperCase()];
  if (!mol) throw new Error(`Molécula desconocida: "${id}"`);
  return mol;
}

export function molarMass(id) {
  const mol = getMolecule(id);
  const sum = mol.atoms.reduce((acc, a) => acc + ELEMENT_SPECS[a.element].mass, 0);
  return Math.round(sum * 100) / 100;
}

// ─── Kinetics & Catalysis (Arrhenius) ─────────────────────────────────────────
const R_KJ_MOL_K = 0.008314462618;

export function activationBarrierKj(catalyzed = false) {
  return catalyzed ? 42 : 85;
}

/** Normalized relative reaction rate k(T, Ea) scaled for real-time visualization. */
export function relativeReactionRate(tempK, catalyzed = false) {
  const T = Math.max(150, Number(tempK) || 300);
  const ea = activationBarrierKj(catalyzed);
  const ref = Math.exp(-85 / (R_KJ_MOL_K * 300));
  const val = Math.exp(-ea / (R_KJ_MOL_K * T));
  return Math.round((val / ref) * 100) / 100;
}

/** Exothermic reaction coordinate profile E(x) in kJ/mol for x in [0, 1]. */
export function reactionEnergyProfile(x, catalyzed = false) {
  const u = Math.max(0, Math.min(1, Number(x) || 0));
  const ea = activationBarrierKj(catalyzed);
  const baseline = 20 * (1 - u) + -15 * u; // ΔH = -35 kJ/mol
  const bell = Math.exp(-((u - 0.45) ** 2) / 0.032) * ea;
  return baseline + bell;
}

// ─── Drug-Receptor Pharmacodynamics (Hill / Langmuir) ─────────────────────────
export const DRUG_RECEPTOR_PRESETS = Object.freeze({
  AGONIST_FULL: {
    id: 'AGONIST_FULL',
    nameEs: 'Agonista pleno (ej. adrenalina en receptor beta-2)',
    deltaG_kJ: -45.0,
    intrinsicActivity: 1.0,
  },
  ANTAGONIST_COMPETITIVE: {
    id: 'ANTAGONIST_COMPETITIVE',
    nameEs: 'Antagonista competitivo (ej. propranolol)',
    deltaG_kJ: -50.0,
    intrinsicActivity: 0.0,
  },
});

/** Dissociation constant Kd (mol/L) from Gibbs free energy deltaG (kJ/mol) at tempK. */
export function bindingAffinityKd(deltaG_kJ, tempK = 310.15) {
  const T = Math.max(200, Number(tempK) || 310.15);
  const dG = Number(deltaG_kJ);
  if (!Number.isFinite(dG)) throw new Error('deltaG_kJ debe ser un numero finito');
  return Math.exp(dG / (R_KJ_MOL_K * T));
}

/** Fractional receptor occupancy theta in [0, 1] using Hill-Langmuir binding equation. */
export function receptorOccupancy(ligandConc, kd, hillCoeff = 1) {
  const c = Number(ligandConc);
  const k = Number(kd);
  const n = Math.max(0.1, Number(hillCoeff) || 1);
  if (!Number.isFinite(c) || c < 0) throw new Error('ligandConc debe ser >= 0');
  if (!Number.isFinite(k) || k <= 0) throw new Error('kd debe ser > 0');
  if (c === 0) return 0;
  return 1 / (1 + (k / c) ** n);
}

// ─── Michaelis-Menten Enzyme Kinetics & Reversible Inhibition ─────────────────

const VALID_INHIBITION_MODES = new Set(['none', 'competitive', 'noncompetitive', 'uncompetitive']);

/**
 * Computes steady-state Michaelis-Menten enzymatic reaction velocity and apparent
 * kinetic constants (Km_app, Vmax_app) across reversible inhibition mechanisms:
 * - 'none':           Km_app = Km,         Vmax_app = Vmax
 * - 'competitive':    Km_app = alpha * Km, Vmax_app = Vmax
 * - 'noncompetitive': Km_app = Km,         Vmax_app = Vmax / alpha
 * - 'uncompetitive':  Km_app = Km / alpha, Vmax_app = Vmax / alpha
 * where alpha = 1 + [I] / Ki.
 */
export function michaelisMentenRate({
  substrateMm,
  vmax,
  km,
  inhibitorMm = 0,
  ki = 1,
  inhibition = 'none',
} = {}) {
  const s = Number(substrateMm);
  const vMax = Number(vmax);
  const kM = Number(km);
  const inh = Number(inhibitorMm);
  const kI = Number(ki);
  const mode = String(inhibition ?? 'none').toLowerCase().trim();

  if (!Number.isFinite(s) || s < 0) throw new Error('substrateMm debe ser >= 0');
  if (!Number.isFinite(vMax) || vMax <= 0) throw new Error('vmax debe ser > 0');
  if (!Number.isFinite(kM) || kM <= 0) throw new Error('km debe ser > 0');
  if (!Number.isFinite(inh) || inh < 0) throw new Error('inhibitorMm debe ser >= 0');
  if (!Number.isFinite(kI) || kI <= 0) throw new Error('ki debe ser > 0');
  if (!VALID_INHIBITION_MODES.has(mode)) {
    throw new Error(`Modo de inhibicion invalido: "${inhibition}"`);
  }

  const alpha = mode === 'none' || inh === 0 ? 1 : 1 + inh / kI;

  let kmApp = kM;
  let vmaxApp = vMax;
  if (mode === 'competitive') {
    kmApp = kM * alpha;
  } else if (mode === 'noncompetitive') {
    vmaxApp = vMax / alpha;
  } else if (mode === 'uncompetitive') {
    kmApp = kM / alpha;
    vmaxApp = vMax / alpha;
  }

  const rate = s === 0 ? 0 : (vmaxApp * s) / (kmApp + s);
  const saturationFraction = rate / vmaxApp;

  return {
    rate,
    kmApp,
    vmaxApp,
    Km_app: kmApp,
    Vmax_app: vmaxApp,
    alpha,
    saturationFraction,
    inhibition: mode,
  };
}
