/** Pure VSEPR molecular geometry data & validation for 3D Chemistry Lab. */

export const ELEMENT_SPECS = Object.freeze({
  H: { nameEs: 'Hidrógeno', color: 0xf8fafc, radius: 0.32, mass: 1.008 },
  C: { nameEs: 'Carbono', color: 0x475569, radius: 0.56, mass: 12.011 },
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
    geometryEs: 'Angular (VSEPR AX₂E₂)',
    bondAngleDeg: 104.5,
    polar: true,
    summaryEs: 'Dos pares solitarios en el oxígeno comprimen el ángulo H-O-H a 104.5°, generando una molécula fuertemente polar.',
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
    geometryEs: 'Lineal (VSEPR AX₂)',
    bondAngleDeg: 180.0,
    polar: false,
    summaryEs: 'Dos dobles enlaces simétricos a 180° cancelan sus dipolos: molécula apolar clave en el ciclo del carbono.',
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
    geometryEs: 'Tetraédrica (VSEPR AX₄)',
    bondAngleDeg: 109.5,
    polar: false,
    summaryEs: 'Cuatro enlaces C-H equidistantes a 109.5° en simetría tetraédrica perfecta; molécula completamente apolar.',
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
  C6H6: {
    id: 'C6H6',
    formula: 'C₆H₆',
    nameEs: 'Benceno',
    geometryEs: 'Anillo plano hexagonal (sp²)',
    bondAngleDeg: 120.0,
    polar: false,
    summaryEs: 'Anillo aromático plano de 6 carbonos a 120° con electrones pi deslocalizados que le otorgan alta estabilidad.',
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
