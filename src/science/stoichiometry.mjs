/**
 * Pure stoichiometry model for high-school chemistry (2E: Equation Balancing & Limiting Reactant).
 * Zero-dependency ES module implementing Lavoisier mass conservation and minimal integer checks.
 */

const MASS_TOLERANCE_G = 1e-6;
const MOLES_EPSILON = 1e-9;

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const key of Object.keys(obj)) {
      deepFreeze(obj[key]);
    }
  }
  return obj;
}

/**
 * Frozen map of 5 classic high-school chemical reactions.
 * Molar masses use consistent IUPAC atomic weights (H 1.008, C 12.011, N 14.007, O 15.999,
 * Na 22.990, Cl 35.453) so every preset conserves total mass exactly.
 */
export const REACTION_PRESETS = deepFreeze({
  AGUA: {
    id: 'AGUA',
    nameEs: 'Síntesis del agua',
    everydayContextEs: 'Base de las pilas de hidrógeno y de la formación de vapor en la combustión limpia.',
    reactants: [
      {
        formula: 'H2',
        molarMassG: 2.016,
        trueCoeff: 2,
        atoms: { H: 2 },
        colorHex: '#e2e8f0',
      },
      {
        formula: 'O2',
        molarMassG: 31.998,
        trueCoeff: 1,
        atoms: { O: 2 },
        colorHex: '#ef4444',
      },
    ],
    products: [
      {
        formula: 'H2O',
        molarMassG: 18.015,
        trueCoeff: 2,
        atoms: { H: 2, O: 1 },
        colorHex: '#38bdf8',
      },
    ],
  },
  METANO: {
    id: 'METANO',
    nameEs: 'Combustión del metano',
    everydayContextEs: 'Combustión completa del gas doméstico en hornillas y calentadores con llama azul.',
    reactants: [
      {
        formula: 'CH4',
        molarMassG: 16.043,
        trueCoeff: 1,
        atoms: { C: 1, H: 4 },
        colorHex: '#64748b',
      },
      {
        formula: 'O2',
        molarMassG: 31.998,
        trueCoeff: 2,
        atoms: { O: 2 },
        colorHex: '#ef4444',
      },
    ],
    products: [
      {
        formula: 'CO2',
        molarMassG: 44.009,
        trueCoeff: 1,
        atoms: { C: 1, O: 2 },
        colorHex: '#94a3b8',
      },
      {
        formula: 'H2O',
        molarMassG: 18.015,
        trueCoeff: 2,
        atoms: { H: 2, O: 1 },
        colorHex: '#38bdf8',
      },
    ],
  },
  AMONIACO: {
    id: 'AMONIACO',
    nameEs: 'Síntesis de amoníaco (Haber-Bosch)',
    everydayContextEs: 'Proceso industrial clave para producir fertilizantes agrícolas a partir de nitrógeno del aire.',
    reactants: [
      {
        formula: 'N2',
        molarMassG: 28.014,
        trueCoeff: 1,
        atoms: { N: 2 },
        colorHex: '#3b82f6',
      },
      {
        formula: 'H2',
        molarMassG: 2.016,
        trueCoeff: 3,
        atoms: { H: 2 },
        colorHex: '#e2e8f0',
      },
    ],
    products: [
      {
        formula: 'NH3',
        molarMassG: 17.031,
        trueCoeff: 2,
        atoms: { N: 1, H: 3 },
        colorHex: '#8b5cf6',
      },
    ],
  },
  NEUTRALIZACION: {
    id: 'NEUTRALIZACION',
    nameEs: 'Neutralización ácido-base',
    everydayContextEs: 'Reacción clásica entre ácido fuerte y base fuerte que produce sal común y agua.',
    reactants: [
      {
        formula: 'HCl',
        molarMassG: 36.461,
        trueCoeff: 1,
        atoms: { H: 1, Cl: 1 },
        colorHex: '#facc15',
      },
      {
        formula: 'NaOH',
        molarMassG: 39.997,
        trueCoeff: 1,
        atoms: { Na: 1, O: 1, H: 1 },
        colorHex: '#06b6d4',
      },
    ],
    products: [
      {
        formula: 'NaCl',
        molarMassG: 58.443,
        trueCoeff: 1,
        atoms: { Na: 1, Cl: 1 },
        colorHex: '#f8fafc',
      },
      {
        formula: 'H2O',
        molarMassG: 18.015,
        trueCoeff: 1,
        atoms: { H: 2, O: 1 },
        colorHex: '#38bdf8',
      },
    ],
  },
  FOTOSINTESIS: {
    id: 'FOTOSINTESIS',
    nameEs: 'Fotosíntesis',
    everydayContextEs: 'Proceso mediante el cual las plantas convierten dióxido de carbono y agua en glucosa y oxígeno.',
    reactants: [
      {
        formula: 'CO2',
        molarMassG: 44.009,
        trueCoeff: 6,
        atoms: { C: 1, O: 2 },
        colorHex: '#94a3b8',
      },
      {
        formula: 'H2O',
        molarMassG: 18.015,
        trueCoeff: 6,
        atoms: { H: 2, O: 1 },
        colorHex: '#38bdf8',
      },
    ],
    products: [
      {
        formula: 'C6H12O6',
        molarMassG: 180.156,
        trueCoeff: 1,
        atoms: { C: 6, H: 12, O: 6 },
        colorHex: '#22c55e',
      },
      {
        formula: 'O2',
        molarMassG: 31.998,
        trueCoeff: 6,
        atoms: { O: 2 },
        colorHex: '#ef4444',
      },
    ],
  },
});

function resolveReaction(reactionId) {
  const key = String(reactionId ?? '').trim().toUpperCase();
  const reaction = REACTION_PRESETS[key];
  if (!reaction) {
    const valid = Object.keys(REACTION_PRESETS).join(', ');
    throw new Error(`Reacción desconocida: "${reactionId}". Opciones válidas: ${valid}.`);
  }
  return reaction;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function gcdList(values) {
  return values.reduce((acc, value) => gcd(acc, value), 0);
}

function assertPositiveIntCoeffs(coeffs, expectedLength, label) {
  if (!Array.isArray(coeffs) || coeffs.length !== expectedLength) {
    throw new Error(`${label} debe tener exactamente ${expectedLength} coeficientes enteros positivos.`);
  }
  return coeffs.map((raw, index) => {
    const num = Number(raw);
    if (!Number.isInteger(num) || num < 1) {
      throw new Error(`${label}[${index}] debe ser un entero positivo (recibido: ${raw}).`);
    }
    return num;
  });
}

function sumAtoms(speciesList, coeffs) {
  const totals = {};
  for (let i = 0; i < speciesList.length; i++) {
    const coeff = coeffs[i];
    const atoms = speciesList[i].atoms;
    for (const [element, count] of Object.entries(atoms)) {
      totals[element] = (totals[element] ?? 0) + count * coeff;
    }
  }
  return totals;
}

function formatEquation(reaction, reactantCoeffs, productCoeffs) {
  const lhs = reaction.reactants.map((sp, i) => `${reactantCoeffs[i]} ${sp.formula}`).join(' + ');
  const rhs = reaction.products.map((sp, i) => `${productCoeffs[i]} ${sp.formula}`).join(' + ');
  return `${lhs} -> ${rhs}`;
}

/**
 * Validates user-supplied stoichiometric coefficients against atomic conservation
 * and checks whether they are reduced to the smallest positive integer ratio.
 *
 * @param {string} reactionId
 * @param {number[]} [userReactantCoeffs=[]]
 * @param {number[]} [userProductCoeffs=[]]
 */
export function checkEquationBalance(
  reactionId,
  userReactantCoeffs = [],
  userProductCoeffs = []
) {
  const reaction = resolveReaction(reactionId);
  const reactantCoeffs = assertPositiveIntCoeffs(
    userReactantCoeffs,
    reaction.reactants.length,
    'userReactantCoeffs'
  );
  const productCoeffs = assertPositiveIntCoeffs(
    userProductCoeffs,
    reaction.products.length,
    'userProductCoeffs'
  );

  const leftTotals = sumAtoms(reaction.reactants, reactantCoeffs);
  const rightTotals = sumAtoms(reaction.products, productCoeffs);
  const elements = Array.from(new Set([...Object.keys(leftTotals), ...Object.keys(rightTotals)])).sort();

  const atomBalance = {};
  let isBalanced = true;
  for (const element of elements) {
    const left = leftTotals[element] ?? 0;
    const right = rightTotals[element] ?? 0;
    const equal = left === right;
    if (!equal) {
      isBalanced = false;
    }
    atomBalance[element] = { left, right, equal };
  }

  const allCoeffs = [...reactantCoeffs, ...productCoeffs];
  const coeffGcd = gcdList(allCoeffs);
  const isMinimalInteger = isBalanced && coeffGcd === 1;

  let feedbackEs;
  if (!isBalanced) {
    const unbalanced = elements
      .filter((el) => !atomBalance[el].equal)
      .map((el) => `${el} (${atomBalance[el].left} vs ${atomBalance[el].right})`)
      .join(', ');
    feedbackEs = `La ecuación aún no está balanceada. Revisa: ${unbalanced}.`;
  } else if (!isMinimalInteger) {
    feedbackEs = `Ecuación balanceada atómicamente, pero puedes simplificar dividiendo todos los coeficientes entre ${coeffGcd}.`;
  } else {
    feedbackEs = 'Ecuación balanceada correctamente con coeficientes enteros mínimos.';
  }

  return {
    reactionId: reaction.id,
    reactantCoeffs,
    productCoeffs,
    equationText: formatEquation(reaction, reactantCoeffs, productCoeffs),
    atomBalance,
    isBalanced,
    isMinimalInteger,
    gcd: coeffGcd,
    feedbackEs,
  };
}

/**
 * Computes limiting reactant, excess species, products formed, Lavoisier mass
 * conservation check, and optional percent yield.
 *
 * When actualYieldG is provided, percentYield is calculated against the
 * theoretical mass of the primary product (productsFormed[0].theoreticalMassG).
 *
 * @param {object} [params]
 * @param {string} [params.reactionId='AMONIACO']
 * @param {number[]} [params.reactantMoles=[1.0, 2.0]]
 * @param {number|null} [params.actualYieldG=null]
 */
export function computeLimitingReactant({
  reactionId = 'AMONIACO',
  reactantMoles = [1.0, 2.0],
  actualYieldG = null,
} = {}) {
  const reaction = resolveReaction(reactionId);
  if (!Array.isArray(reactantMoles) || reactantMoles.length !== reaction.reactants.length) {
    throw new Error(
      `reactantMoles debe tener exactamente ${reaction.reactants.length} valores para "${reaction.id}".`
    );
  }

  const initialMoles = reactantMoles.map((raw, index) => {
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      throw new Error(`reactantMoles[${index}] debe ser un número finito >= 0 (recibido: ${raw}).`);
    }
    return num;
  });

  if (actualYieldG !== null && actualYieldG !== undefined) {
    const actual = Number(actualYieldG);
    if (!Number.isFinite(actual) || actual < 0) {
      throw new Error(`actualYieldG debe ser un número finito >= 0 (recibido: ${actualYieldG}).`);
    }
  }

  const extents = reaction.reactants.map((sp, i) => initialMoles[i] / sp.trueCoeff);
  const extent = Math.min(...extents);

  const limitingFormulas = [];
  let limitingFormula = reaction.reactants[0].formula;
  let foundFirstLimiting = false;
  for (let i = 0; i < reaction.reactants.length; i++) {
    if (Math.abs(extents[i] - extent) <= MOLES_EPSILON) {
      if (!foundFirstLimiting) {
        limitingFormula = reaction.reactants[i].formula;
        foundFirstLimiting = true;
      }
      limitingFormulas.push(reaction.reactants[i].formula);
    }
  }
  const isStoichiometricMix = limitingFormulas.length === reaction.reactants.length;

  const excessReactants = [];
  let totalMassBeforeG = 0;
  let totalLeftoverMassG = 0;

  for (let i = 0; i < reaction.reactants.length; i++) {
    const sp = reaction.reactants[i];
    const startMoles = initialMoles[i];
    const consumedMoles = sp.trueCoeff * extent;
    const rawLeftover = startMoles - consumedMoles;
    const leftoverMoles = rawLeftover > MOLES_EPSILON ? rawLeftover : 0;
    const leftoverMassG = leftoverMoles * sp.molarMassG;

    totalMassBeforeG += startMoles * sp.molarMassG;
    totalLeftoverMassG += leftoverMassG;

    if (leftoverMoles > 0) {
      excessReactants.push({
        formula: sp.formula,
        molarMassG: sp.molarMassG,
        initialMoles: startMoles,
        consumedMoles,
        leftoverMoles,
        leftoverMassG,
      });
    }
  }

  const productsFormed = [];
  let totalProductMassG = 0;

  for (const sp of reaction.products) {
    const molesFormed = sp.trueCoeff * extent;
    const theoreticalMassG = molesFormed * sp.molarMassG;
    totalProductMassG += theoreticalMassG;
    productsFormed.push({
      formula: sp.formula,
      molarMassG: sp.molarMassG,
      molesFormed,
      theoreticalMassG,
    });
  }

  const totalMassAfterG = totalProductMassG + totalLeftoverMassG;
  const massDifferenceG = Math.abs(totalMassBeforeG - totalMassAfterG);
  const massConserved = massDifferenceG < MASS_TOLERANCE_G;

  let percentYield = null;
  if (actualYieldG !== null && actualYieldG !== undefined) {
    const actual = Number(actualYieldG);
    const primaryTheoreticalG = productsFormed[0].theoreticalMassG;
    percentYield = primaryTheoreticalG > 0 ? (actual / primaryTheoreticalG) * 100 : 0;
  }

  return {
    reactionId: reaction.id,
    extentMoles: extent,
    limitingFormula,
    limitingFormulas,
    isStoichiometricMix,
    excessReactants,
    productsFormed,
    totalMassBeforeG,
    totalMassAfterG,
    massDifferenceG,
    massConserved,
    percentYield,
  };
}
