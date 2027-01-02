// pure ES module: atomic structure, Bohr transitions, and flame test spectra for 2F (Open Science 3D Lab)

const H_PLANCK_JS = 6.62607015e-34;
const C_LIGHT_MS = 299792458;
const EV_TO_J = 1.602176634e-19;
const RYDBERG_INF_M_INV = 1.0973731568e7;
const HC_EV_NM = 1239.84193;

const AUFBAU_SUBSHELLS = Object.freeze([
  Object.freeze({ label: '1s', n: 1, capacity: 2 }),
  Object.freeze({ label: '2s', n: 2, capacity: 2 }),
  Object.freeze({ label: '2p', n: 2, capacity: 6 }),
  Object.freeze({ label: '3s', n: 3, capacity: 2 }),
  Object.freeze({ label: '3p', n: 3, capacity: 6 }),
  Object.freeze({ label: '4s', n: 4, capacity: 2 }),
  Object.freeze({ label: '3d', n: 3, capacity: 10 }),
  Object.freeze({ label: '4p', n: 4, capacity: 6 }),
  Object.freeze({ label: '5s', n: 5, capacity: 2 }),
  Object.freeze({ label: '4d', n: 4, capacity: 10 }),
  Object.freeze({ label: '5p', n: 5, capacity: 6 }),
]);

function deepFreeze(value) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  Object.freeze(value);
  for (const key of Object.keys(value)) {
    deepFreeze(value[key]);
  }
  return value;
}

function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function buildConfigAndShells(electronCount, symbol, charge) {
  if (electronCount === 0) {
    return {
      electronConfig: 'sin electrones',
      shells: Object.freeze([]),
    };
  }

  // Known Aufbau exception for neutral copper (Z=29): 4s1 3d10 for full d-subshell stability
  if (symbol === 'Cu' && charge === 0 && electronCount === 29) {
    return {
      electronConfig: '1s2 2s2 2p6 3s2 3p6 4s1 3d10',
      shells: Object.freeze([2, 8, 18, 1]),
    };
  }

  let remaining = electronCount;
  const parts = [];
  const shellMap = new Map();

  for (const subshell of AUFBAU_SUBSHELLS) {
    if (remaining <= 0) break;
    const placed = Math.min(remaining, subshell.capacity);
    parts.push(`${subshell.label}${placed}`);
    shellMap.set(subshell.n, (shellMap.get(subshell.n) || 0) + placed);
    remaining -= placed;
  }

  const maxShell = Math.max(...shellMap.keys());
  const shells = [];
  for (let n = 1; n <= maxShell; n += 1) {
    shells.push(shellMap.get(n) || 0);
  }

  return {
    electronConfig: parts.join(' '),
    shells: Object.freeze(shells),
  };
}

function wavelengthNmToHex(wavelengthNm) {
  if (!Number.isFinite(wavelengthNm) || wavelengthNm < 380 || wavelengthNm > 750) {
    return null;
  }

  let r = 0;
  let g = 0;
  let b = 0;

  if (wavelengthNm >= 380 && wavelengthNm < 440) {
    r = -(wavelengthNm - 440) / (440 - 380);
    b = 1;
  } else if (wavelengthNm >= 440 && wavelengthNm < 490) {
    g = (wavelengthNm - 440) / (490 - 440);
    b = 1;
  } else if (wavelengthNm >= 490 && wavelengthNm < 510) {
    g = 1;
    b = -(wavelengthNm - 510) / (510 - 490);
  } else if (wavelengthNm >= 510 && wavelengthNm < 580) {
    r = (wavelengthNm - 510) / (580 - 510);
    g = 1;
  } else if (wavelengthNm >= 580 && wavelengthNm < 645) {
    r = 1;
    g = -(wavelengthNm - 645) / (645 - 580);
  } else {
    r = 1;
  }

  let factor = 1;
  if (wavelengthNm >= 380 && wavelengthNm < 420) {
    factor = 0.3 + (0.7 * (wavelengthNm - 380)) / (420 - 380);
  } else if (wavelengthNm >= 700 && wavelengthNm <= 750) {
    factor = 0.3 + (0.7 * (750 - wavelengthNm)) / (750 - 700);
  }

  const gamma = 0.8;
  const toByte = (channel) => {
    if (channel <= 0) return 0;
    return Math.round(255 * ((channel * factor) ** gamma));
  };

  const toHex = (byte) => byte.toString(16).padStart(2, '0');
  return `#${toHex(toByte(r))}${toHex(toByte(g))}${toHex(toByte(b))}`;
}

export const ELEMENT_CATALOG = deepFreeze({
  H: {
    symbol: 'H',
    nameEs: 'Hidrogeno',
    atomicNumber: 1,
    defaultMassNumber: 1,
    group: 1,
    period: 1,
    categoryEs: 'No metal',
    shells: [1],
    electronConfig: '1s1',
    valenceElectrons: 1,
    atomicRadiusPm: 53,
    electronegativityPauling: 2.20,
    firstIonizationKjMol: 1312,
    flameTest: {
      active: true,
      wavelengthNm: 656.3,
      colorNameEs: 'Rojo Balmer H-alfa',
      colorHex: '#ef4444',
    },
  },
  He: {
    symbol: 'He',
    nameEs: 'Helio',
    atomicNumber: 2,
    defaultMassNumber: 4,
    group: 18,
    period: 1,
    categoryEs: 'Gas noble',
    shells: [2],
    electronConfig: '1s2',
    valenceElectrons: 2,
    atomicRadiusPm: 31,
    electronegativityPauling: null,
    firstIonizationKjMol: 2372,
    flameTest: {
      active: false,
      wavelengthNm: 587.6,
      colorNameEs: 'Amarillo melocoton (tubo de descarga)',
      colorHex: '#fbbf24',
    },
  },
  Li: {
    symbol: 'Li',
    nameEs: 'Litio',
    atomicNumber: 3,
    defaultMassNumber: 7,
    group: 1,
    period: 2,
    categoryEs: 'Metal alcalino',
    shells: [2, 1],
    electronConfig: '1s2 2s1',
    valenceElectrons: 1,
    atomicRadiusPm: 167,
    electronegativityPauling: 0.98,
    firstIonizationKjMol: 520,
    flameTest: {
      active: true,
      wavelengthNm: 670.8,
      colorNameEs: 'Rojo carmin',
      colorHex: '#dc2626',
    },
  },
  C: {
    symbol: 'C',
    nameEs: 'Carbono',
    atomicNumber: 6,
    defaultMassNumber: 12,
    group: 14,
    period: 2,
    categoryEs: 'No metal',
    shells: [2, 4],
    electronConfig: '1s2 2s2 2p2',
    valenceElectrons: 4,
    atomicRadiusPm: 67,
    electronegativityPauling: 2.55,
    firstIonizationKjMol: 1086,
    flameTest: {
      active: false,
      wavelengthNm: 247.9,
      colorNameEs: 'Ultravioleta (sin llama metalica visible)',
      colorHex: '#a78bfa',
    },
  },
  N: {
    symbol: 'N',
    nameEs: 'Nitrogeno',
    atomicNumber: 7,
    defaultMassNumber: 14,
    group: 15,
    period: 2,
    categoryEs: 'No metal',
    shells: [2, 5],
    electronConfig: '1s2 2s2 2p3',
    valenceElectrons: 5,
    atomicRadiusPm: 56,
    electronegativityPauling: 3.04,
    firstIonizationKjMol: 1402,
    flameTest: {
      active: false,
      wavelengthNm: 399.5,
      colorNameEs: 'Violeta tenue (tubo de descarga)',
      colorHex: '#8b5cf6',
    },
  },
  O: {
    symbol: 'O',
    nameEs: 'Oxigeno',
    atomicNumber: 8,
    defaultMassNumber: 16,
    group: 16,
    period: 2,
    categoryEs: 'No metal',
    shells: [2, 6],
    electronConfig: '1s2 2s2 2p4',
    valenceElectrons: 6,
    atomicRadiusPm: 48,
    electronegativityPauling: 3.44,
    firstIonizationKjMol: 1314,
    flameTest: {
      active: false,
      wavelengthNm: 777.4,
      colorNameEs: 'Infrarrojo cercano (tubo de descarga)',
      colorHex: '#991b1b',
    },
  },
  Na: {
    symbol: 'Na',
    nameEs: 'Sodio',
    atomicNumber: 11,
    defaultMassNumber: 23,
    group: 1,
    period: 3,
    categoryEs: 'Metal alcalino',
    shells: [2, 8, 1],
    electronConfig: '1s2 2s2 2p6 3s1',
    valenceElectrons: 1,
    atomicRadiusPm: 190,
    electronegativityPauling: 0.93,
    firstIonizationKjMol: 496,
    flameTest: {
      active: true,
      wavelengthNm: 589.3,
      colorNameEs: 'Amarillo intenso (doblete D)',
      colorHex: '#facc15',
    },
  },
  Cl: {
    symbol: 'Cl',
    nameEs: 'Cloro',
    atomicNumber: 17,
    defaultMassNumber: 35,
    group: 17,
    period: 3,
    categoryEs: 'Halogeno',
    shells: [2, 8, 7],
    electronConfig: '1s2 2s2 2p6 3s2 3p5',
    valenceElectrons: 7,
    atomicRadiusPm: 79,
    electronegativityPauling: 3.16,
    firstIonizationKjMol: 1251,
    flameTest: {
      active: false,
      wavelengthNm: 479.5,
      colorNameEs: 'Azul cian (tubo de descarga)',
      colorHex: '#38bdf8',
    },
  },
  Ca: {
    symbol: 'Ca',
    nameEs: 'Calcio',
    atomicNumber: 20,
    defaultMassNumber: 40,
    group: 2,
    period: 4,
    categoryEs: 'Metal alcalinoterreo',
    shells: [2, 8, 8, 2],
    electronConfig: '1s2 2s2 2p6 3s2 3p6 4s2',
    valenceElectrons: 2,
    atomicRadiusPm: 194,
    electronegativityPauling: 1.00,
    firstIonizationKjMol: 590,
    flameTest: {
      active: true,
      wavelengthNm: 622.0,
      colorNameEs: 'Naranja ladrillo',
      colorHex: '#fb923c',
    },
  },
  Cu: {
    symbol: 'Cu',
    nameEs: 'Cobre',
    atomicNumber: 29,
    defaultMassNumber: 63,
    group: 11,
    period: 4,
    categoryEs: 'Metal de transicion',
    shells: [2, 8, 18, 1],
    electronConfig: '1s2 2s2 2p6 3s2 3p6 4s1 3d10',
    valenceElectrons: 1,
    atomicRadiusPm: 145,
    electronegativityPauling: 1.90,
    firstIonizationKjMol: 745,
    flameTest: {
      active: true,
      wavelengthNm: 515.0,
      colorNameEs: 'Verde esmeralda',
      colorHex: '#10b981',
    },
  },
});

export function computeAtomState({
  symbol = 'Na',
  charge = 0,
  massNumber = null,
  excited = false,
} = {}) {
  const element = ELEMENT_CATALOG[symbol];
  if (!element) {
    throw new RangeError(`Elemento no soportado en ELEMENT_CATALOG: ${symbol}`);
  }
  if (!Number.isInteger(charge)) {
    throw new TypeError(`La carga debe ser un numero entero, recibido: ${charge}`);
  }

  const protons = element.atomicNumber;
  const electrons = protons - charge;
  if (electrons < 0) {
    throw new RangeError(`Carga imposible para ${symbol}: los electrones no pueden ser negativos.`);
  }

  const resolvedMassNumber = massNumber === null ? element.defaultMassNumber : massNumber;
  if (!Number.isInteger(resolvedMassNumber) || resolvedMassNumber < protons) {
    throw new RangeError(
      `Numero masico invalido (${resolvedMassNumber}) para ${symbol} (Z=${protons}).`
    );
  }

  const neutrons = resolvedMassNumber - protons;
  const ionTypeEs = charge === 0 ? 'Atomo neutro' : charge > 0 ? 'Cation' : 'Anion';
  const isNeutral = charge === 0;
  const configData = isNeutral
    ? {
        electronConfig: element.electronConfig,
        shells: element.shells,
      }
    : buildConfigAndShells(electrons, symbol, charge);

  const valenceElectrons = isNeutral
    ? element.valenceElectrons
    : configData.shells.length > 0
      ? configData.shells[configData.shells.length - 1]
      : 0;

  const isExcited = Boolean(excited) && electrons > 0;
  const photonWavelengthNm = isExcited ? element.flameTest.wavelengthNm : null;
  const photonEnergyEv = isExcited
    ? roundTo(HC_EV_NM / element.flameTest.wavelengthNm, 4)
    : null;
  const flameColorHex = isExcited || element.flameTest.active ? element.flameTest.colorHex : null;
  const flameLabelEs = isExcited
    ? element.flameTest.colorNameEs
    : element.flameTest.active
      ? element.flameTest.colorNameEs
      : 'Estado fundamental (sin emision)';

  return {
    symbol: element.symbol,
    nameEs: element.nameEs,
    protons,
    neutrons,
    electrons,
    charge,
    massNumber: resolvedMassNumber,
    ionTypeEs,
    shells: configData.shells,
    electronConfig: configData.electronConfig,
    valenceElectrons,
    atomicRadiusPm: element.atomicRadiusPm,
    electronegativityPauling: element.electronegativityPauling,
    firstIonizationKjMol: element.firstIonizationKjMol,
    excited: isExcited,
    photonWavelengthNm,
    photonEnergyEv,
    flameColorHex,
    flameLabelEs,
  };
}

export function computeBohrTransition({
  nInitial = 3,
  nFinal = 2,
  atomicNumber = 1,
} = {}) {
  if (!Number.isInteger(nInitial) || nInitial < 1) {
    throw new RangeError(`nInitial debe ser un entero >= 1, recibido: ${nInitial}`);
  }
  if (!Number.isInteger(nFinal) || nFinal < 1) {
    throw new RangeError(`nFinal debe ser un entero >= 1, recibido: ${nFinal}`);
  }
  if (nInitial === nFinal) {
    throw new RangeError('nInitial y nFinal deben ser distintos para una transicion de Bohr.');
  }
  if (!Number.isInteger(atomicNumber) || atomicNumber < 1) {
    throw new RangeError(`atomicNumber debe ser un entero >= 1, recibido: ${atomicNumber}`);
  }

  const mode = nInitial > nFinal ? 'emission' : 'absorption';
  const nLower = Math.min(nInitial, nFinal);
  const nUpper = Math.max(nInitial, nFinal);

  const inverseLambdaM = RYDBERG_INF_M_INV * (atomicNumber ** 2) * (1 / (nLower ** 2) - 1 / (nUpper ** 2));
  const wavelengthM = 1 / inverseLambdaM;
  const wavelengthNm = wavelengthM * 1e9;
  const frequencyHz = C_LIGHT_MS / wavelengthM;
  const deltaEnergyJ = H_PLANCK_JS * frequencyHz;
  const deltaEnergyEv = deltaEnergyJ / EV_TO_J;

  let spectralRegionEs = 'Infrarrojo (Paschen+)';
  if (nLower === 1 || wavelengthNm < 380) {
    spectralRegionEs = 'Ultravioleta (Lyman)';
  } else if (nLower === 2 && wavelengthNm >= 380 && wavelengthNm <= 750) {
    spectralRegionEs = 'Visible (Balmer)';
  }

  return {
    mode,
    deltaEnergyEv: roundTo(deltaEnergyEv, 4),
    deltaEnergyJ,
    wavelengthNm: roundTo(wavelengthNm, 2),
    frequencyHz,
    spectralRegionEs,
    visibleColorHex: wavelengthNmToHex(wavelengthNm),
  };
}
