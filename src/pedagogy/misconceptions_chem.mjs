/**
 * @fileoverview Detectores deterministicos de trampas de examen de Quimica (Bachillerato)
 * basados en OpenStax Chemistry: Atoms First 2e (Flowers et al., Rice University, CC BY 4.0).
 * ES module puro, 0 dependencias externas.
 */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) {
      deepFreeze(value[key]);
    }
  }
  return value;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Catalogo congelado de errores conceptuales frecuentes en examenes de Bachillerato
 * para los 6 modulos de Quimica de open-science-3d-lab.
 */
export const CHEM_MISCONCEPTIONS = deepFreeze({
  'chem-vsepr': [
    {
      id: 'vsepr-dipole-cancellation',
      mythEs: 'Si una molécula tiene enlaces polares (como C=O en CO₂ o C-Cl simétricos), la molécula siempre es polar.',
      truthEs: 'La polaridad molecular depende de la suma vectorial en 3D. En CO₂ (lineal, 180°) o CH₄/CCl₄ (tetraédricas, 109.5°), los dipolos de enlace se cancelan y el momento dipolar neto es 0.00 D.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 4.6 (Geometría molecular y polaridad)',
      triggerHintEs: 'Activa al inspeccionar moléculas simétricas como CO₂ o CH₄.',
    },
    {
      id: 'vsepr-lone-pairs-water',
      mythEs: 'El agua (H₂O) tiene forma lineal de 180° porque solo tiene dos átomos unidos al oxígeno.',
      truthEs: 'Los dos pares solitarios en el oxígeno ocupan espacio y repelen con mayor fuerza que los enlaces O-H, comprimiendo el ángulo a 104.5° (geometría angular AX₂E₂) y generando un dipolo fuerte de 1.85 D.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 4.6 (Teoría VSEPR y pares no enlazantes)',
      triggerHintEs: 'Activa al seleccionar H₂O o comparar pares solitarios en el átomo central.',
    },
    {
      id: 'vsepr-tetrahedral-90',
      mythEs: 'En CH₄ los cuatro enlaces C-H forman ángulos planos de 90° como una cruz sobre el papel.',
      truthEs: 'Las moléculas existen en 3D, no en 2D. Cuatro pares enlazantes se alejan al máximo formando un tetraedro con ángulos de 109.5°.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 4.6 (Estructuras tridimensionales)',
      triggerHintEs: 'Activa al rotar moléculas tetraédricas (sp³) en 3D.',
    },
  ],
  'chem-kinetics': [
    {
      id: 'kinetics-catalyst-yield',
      mythEs: 'Un catalizador aumenta la cantidad de producto final o cambia la entalpía (Delta H) de la reacción.',
      truthEs: 'Un catalizador solo ofrece un camino alternativo con menor energía de activación (Ea). Acelera qué tan rápido se alcanza el equilibrio, pero no altera Delta H ni el rendimiento máximo.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 17.7 (Catálisis)',
      triggerHintEs: 'Activa al habilitar o alternar el catalizador en la curva de energía.',
    },
    {
      id: 'kinetics-room-temp-collisions',
      mythEs: 'A temperatura ambiente las moléculas están quietas y dejan de chocar hasta que se aplica calor.',
      truthEs: 'Las moléculas se mueven y colisionan continuamente a temperatura ambiente; la reacción ocurre solo cuando un choque supera la barrera Ea y posee la orientación correcta.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 17.5 (Teoría de colisiones)',
      triggerHintEs: 'Activa en condiciones cercanas a 298 K o con baja tasa de reacción.',
    },
    {
      id: 'kinetics-ea-vs-dh',
      mythEs: 'Una reacción muy exotérmica (Delta H muy negativo) siempre ocurre a gran velocidad.',
      truthEs: 'Delta H mide la diferencia energética entre reactivos y productos (termodinámica), mientras la velocidad depende exclusivamente de la barrera Ea (cinética).',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 17.5 (Perfiles de energía de reacción)',
      triggerHintEs: 'Activa al comparar Ea elevada frente a un Delta H negativo.',
    },
  ],
  'chem-ph': [
    {
      id: 'ph-weak-acid-equivalence',
      mythEs: 'Todo punto de equivalencia en una titulación ácido-base ocurre exactamente en pH = 7.00.',
      truthEs: 'Solo un ácido fuerte con base fuerte da pH = 7.00. Al titular un ácido débil (CH₃COOH) con NaOH, la base conjugada (acetato) hidroliza el agua y el punto de equivalencia sube a pH ~ 8.72.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 14.7 (Titulaciones ácido-base)',
      triggerHintEs: 'Activa al titular CH₃COOH cerca del punto de equivalencia.',
    },
    {
      id: 'ph-strong-vs-concentrated',
      mythEs: 'Un ácido fuerte (como HCl) siempre es lo mismo que un ácido concentrado (alta molaridad).',
      truthEs: 'Fuerte vs. débil describe el grado de ionización (100% para HCl vs. parcial para CH₃COOH). Concentrado vs. diluido describe cuántos moles hay por litro (mol/L).',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 14.3 (Fuerza relativa de ácidos y bases)',
      triggerHintEs: 'Activa al variar concentración molar o alternar entre HCl y CH₃COOH.',
    },
    {
      id: 'ph-linear-scale',
      mythEs: 'Bajar el pH de 5 a 3 significa que la acidez aumentó solamente 2 veces.',
      truthEs: 'La escala de pH es logarítmica en base 10. Cada unidad menos multiplica [H₃O⁺] por 10, así que pasar de pH 5 a pH 3 aumenta la acidez 100 veces.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 14.2 (pH y pOH)',
      triggerHintEs: 'Activa cuando el pH se desplaza en varias unidades durante la titulación.',
    },
  ],
  'chem-gas': [
    {
      id: 'gas-ek-vs-vrms',
      mythEs: 'A 300 K, las moléculas más pesadas (CO₂) tienen mayor energía cinética promedio que las ligeras (He).',
      truthEs: 'La energía cinética media solo depende de la temperatura: Ek_avg = (3/2) RT. A la misma T, CO₂ y He tienen igual Ek_avg, por lo que el helio (4.00 g/mol) viaja mucho más rápido que CO₂ (44.01 g/mol).',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 8.5 (Teoría cinético-molecular)',
      triggerHintEs: 'Activa al comparar CO₂ frente a HE en la cámara de gas.',
    },
    {
      id: 'gas-celsius-doubling',
      mythEs: 'Si duplicas la temperatura en Celsius (20 °C a 40 °C), la presión del gas también se duplica.',
      truthEs: 'Las leyes de los gases exigen escala absoluta Kelvin (K = °C + 273.15). Pasar de 293.15 K a 313.15 K solo incrementa la presión en ~6.8%, no en 100%.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 8.2 (Relación entre presión y temperatura)',
      triggerHintEs: 'Activa al modificar la temperatura cerca de 20 °C a 40 °C.',
    },
    {
      id: 'gas-ideal-size-assumption',
      mythEs: 'En la ley PV = nRT, el volumen V corresponde al espacio físico que ocupan las propias moléculas.',
      truthEs: 'El modelo ideal asume partículas puntuales con volumen propio despreciable; V es el espacio libre total del recipiente donde chocan.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 8.6 (Comportamiento no ideal de gases)',
      triggerHintEs: 'Activa cuando la presión se vuelve alta o el volumen del recipiente se reduce.',
    },
  ],
  'chem-stoich': [
    {
      id: 'stoich-limiting-ratio',
      mythEs: 'El reactivo limitante siempre es el que tiene menos gramos o menos moles al inicio.',
      truthEs: 'Nunca se compara masa ni moles en bruto. Debes dividir los moles disponibles entre su coeficiente estequiométrico (moles / coeff); el cociente más pequeño define al reactivo limitante.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 7.4 (Rendimiento y reactivo limitante)',
      triggerHintEs: 'Activa cuando se evalúan masas o moles iniciales frente a coeficientes distintos de 1.',
    },
    {
      id: 'stoich-subscripts-balance',
      mythEs: 'Para balancear una ecuación química se pueden cambiar los subíndices (por ejemplo, H₂O a H₂O₂).',
      truthEs: 'Cambiar subíndices transforma la sustancia en un compuesto distinto con otras propiedades. Para balancear solo se modifican los coeficientes delante de cada fórmula.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 7.1 (Escritura y balanceo de ecuaciones)',
      triggerHintEs: 'Activa al ajustar coeficientes durante el balanceo de reacciones.',
    },
    {
      id: 'stoich-grams-direct-ratio',
      mythEs: 'Si una ecuación dice 2A + B -> C, entonces 2 g de A reaccionan con 1 g de B.',
      truthEs: 'Los coeficientes estequiométricos representan proporciones de moléculas y moles, no de gramos. Primero se convierte masa a moles usando la masa molar.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 7.3 (Estequiometría de reacciones)',
      triggerHintEs: 'Activa cuando se introducen datos en gramos antes de convertirlos a moles.',
    },
  ],
  'chem-atomic': [
    {
      id: 'atomic-radius-period-trend',
      mythEs: 'Al avanzar hacia la derecha en un mismo período, el átomo se hace más grande porque tiene más electrones.',
      truthEs: 'Falso: al avanzar hacia la derecha en un período los electrones ingresan a la misma capa principal mientras aumenta la carga nuclear efectiva (Z_eff), atrayendo con más fuerza la nube electrónica y encogiendo el radio atómico.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 3.5 (Tendencias periódicas del radio atómico)',
      triggerHintEs: 'Activa al comparar elementos del mismo período en la tabla periódica.',
    },
    {
      id: 'atomic-ions-vs-isotopes',
      mythEs: 'Un catión como Na⁺ se forma ganando un protón adicional en el núcleo.',
      truthEs: 'Falso: cambiar protones cambiaría la identidad del elemento (de Sodio a Magnesio). Los iones solo pierden o ganan electrones de valencia, mientras que los isótopos de un mismo elemento varían únicamente en neutrones.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 2.3 (Estructura atómica, iones e isótopos)',
      triggerHintEs: 'Activa cuando el átomo tiene carga neta distinta de cero (charge !== 0).',
    },
    {
      id: 'atomic-bohr-emission-jump',
      mythEs: 'El átomo emite luz de color en la llama justo cuando el electrón sube a un nivel energético superior.',
      truthEs: 'Falso: para subir de nivel el electrón absorbe energía. El fotón característico (E = h*f) se emite únicamente cuando el electrón cae desde un nivel excitado hacia un nivel inferior.',
      bookSourceEs: 'OpenStax Chemistry: Atoms First 2e, Cap. 3.2 (El modelo de Bohr y espectros de emisión)',
      triggerHintEs: 'Activa al excitar el átomo (excited = true) para observar la emisión de fotones.',
    },
  ],
});

function findTrap(moduleId, trapId) {
  const list = CHEM_MISCONCEPTIONS[moduleId];
  if (!list) return null;
  return list.find((item) => item.id === trapId) || list[0] || null;
}

/**
 * Selecciona dinamicamente la trampa de examen mas relevante segun el modulo y el estado en vivo.
 * @param {string} moduleId - ID del modulo de quimica ('chem-vsepr', 'chem-kinetics', 'chem-ph', 'chem-gas', 'chem-stoich', 'chem-atomic').
 * @param {object} [liveState={}] - Telemetria o parametros actuales de la escena.
 * @returns {object|null} Objeto congelado de trampa conceptual o null si el modulo no es de quimica.
 */
export function detectChemMisconception(moduleId, liveState = {}) {
  const list = CHEM_MISCONCEPTIONS[moduleId];
  if (!list) return null;

  const state = liveState && typeof liveState === 'object' ? liveState : {};

  switch (moduleId) {
    case 'chem-vsepr': {
      const molId = String(state.molId ?? state.moleculeId ?? '').trim().toUpperCase();
      if (molId === 'H2O') return findTrap(moduleId, 'vsepr-lone-pairs-water');
      if (molId === 'CO2') return findTrap(moduleId, 'vsepr-dipole-cancellation');
      if (molId === 'CH4' || molId === 'CCL4') {
        if (state.show3DAngleHint) return findTrap(moduleId, 'vsepr-tetrahedral-90');
        return findTrap(moduleId, 'vsepr-dipole-cancellation');
      }
      if (isFiniteNumber(state.lonePairs) && state.lonePairs > 0) {
        return findTrap(moduleId, 'vsepr-lone-pairs-water');
      }
      if (state.polar === false) {
        return findTrap(moduleId, 'vsepr-dipole-cancellation');
      }
      return findTrap(moduleId, 'vsepr-dipole-cancellation');
    }

    case 'chem-kinetics': {
      if (state.catalyst === true || state.hasCatalyst === true || state.catalystEnabled === true) {
        return findTrap(moduleId, 'kinetics-catalyst-yield');
      }
      const tempK = isFiniteNumber(state.temperatureK)
        ? state.temperatureK
        : isFiniteNumber(state.tempK)
          ? state.tempK
          : null;
      if (tempK !== null && tempK <= 305) {
        return findTrap(moduleId, 'kinetics-room-temp-collisions');
      }
      if (isFiniteNumber(state.deltaH) && state.deltaH < 0 && isFiniteNumber(state.ea) && state.ea >= 60) {
        return findTrap(moduleId, 'kinetics-ea-vs-dh');
      }
      return findTrap(moduleId, 'kinetics-catalyst-yield');
    }

    case 'chem-ph': {
      const acidId = String(state.acidId ?? '').trim().toUpperCase();
      const ph = isFiniteNumber(state.ph) ? state.ph : null;
      const nearEquivalence =
        state.nearEquivalence === true ||
        (isFiniteNumber(state.equivalenceProgress) &&
          state.equivalenceProgress >= 0.8 &&
          state.equivalenceProgress <= 1.2) ||
        (isFiniteNumber(state.addedMl) &&
          isFiniteNumber(state.equivalenceMl) &&
          state.equivalenceMl > 0 &&
          Math.abs(state.addedMl - state.equivalenceMl) / state.equivalenceMl <= 0.15) ||
        (ph !== null && ph >= 6.0 && ph <= 10.0);

      if (acidId === 'CH3COOH' && nearEquivalence) {
        return findTrap(moduleId, 'ph-weak-acid-equivalence');
      }
      if (isFiniteNumber(state.concentrationM) && (state.concentrationM <= 0.02 || state.concentrationM >= 0.5)) {
        return findTrap(moduleId, 'ph-strong-vs-concentrated');
      }
      if (isFiniteNumber(state.phDelta) && Math.abs(state.phDelta) >= 2) {
        return findTrap(moduleId, 'ph-linear-scale');
      }
      if (acidId === 'CH3COOH') {
        return findTrap(moduleId, 'ph-weak-acid-equivalence');
      }
      return findTrap(moduleId, 'ph-strong-vs-concentrated');
    }

    case 'chem-gas': {
      const gasId = String(state.gasId ?? '').trim().toUpperCase();
      const compareGasId = String(state.compareGasId ?? '').trim().toUpperCase();
      if (gasId === 'CO2' || gasId === 'HE' || compareGasId === 'CO2' || compareGasId === 'HE') {
        return findTrap(moduleId, 'gas-ek-vs-vrms');
      }
      const tempC = isFiniteNumber(state.tempC)
        ? state.tempC
        : isFiniteNumber(state.temperatureC)
          ? state.temperatureC
          : isFiniteNumber(state.tempK)
            ? state.tempK - 273.15
            : null;
      if (tempC !== null && tempC >= 15 && tempC <= 45) {
        return findTrap(moduleId, 'gas-celsius-doubling');
      }
      if (isFiniteNumber(state.pressureAtm) && state.pressureAtm >= 4.5) {
        return findTrap(moduleId, 'gas-ideal-size-assumption');
      }
      return findTrap(moduleId, 'gas-ek-vs-vrms');
    }

    case 'chem-stoich': {
      if (state.subscriptChanged === true || state.alteredSubscript === true) {
        return findTrap(moduleId, 'stoich-subscripts-balance');
      }
      if (state.inputUnit === 'g' || state.usedGramsDirectly === true) {
        return findTrap(moduleId, 'stoich-grams-direct-ratio');
      }
      return findTrap(moduleId, 'stoich-limiting-ratio');
    }

    case 'chem-atomic': {
      if (state.excited === true || state.isExcited === true) {
        return findTrap(moduleId, 'atomic-bohr-emission-jump');
      }
      if (isFiniteNumber(state.charge) && state.charge !== 0) {
        return findTrap(moduleId, 'atomic-ions-vs-isotopes');
      }
      return findTrap(moduleId, 'atomic-radius-period-trend');
    }

    default:
      return null;
  }
}
