/**
 * @fileoverview Detectores de errores conceptuales (trampas de examen de Bachillerato)
 * para los 6 modulos de Biologia de open-science-3d-lab.
 * ES module puro, 0 dependencias externas y predicados deterministicos sobre liveState.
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

function toAlert(trap) {
  if (!trap) return null;
  return {
    id: trap.id,
    mythEs: trap.mythEs,
    truthEs: trap.truthEs,
    bookSourceEs: trap.bookSourceEs,
  };
}

export const BIO_MISCONCEPTIONS = deepFreeze({
  'bio-dna': [
    {
      id: 'dna-silent-mutation-no-mrna-change',
      mythEs: 'Una mutacion silenciosa nunca cambia el ARNm.',
      truthEs:
        'La mutacion silenciosa si cambia una base del ADN y del codon correspondiente en el ARNm, pero por la degeneracion del codigo genetico sigue codificando el mismo aminoacido.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 9 (Molecular Biology)',
      triggerHintEs: 'Activa o inspecciona una mutacion puntual silenciosa en la secuencia.',
    },
    {
      id: 'dna-contains-uracil',
      mythEs: 'El ADN contiene Uracilo (U) en lugar de Timina (T).',
      truthEs:
        'El Uracilo (U) solo aparece en el ARN (incluido el ARNm). En el ADN la base pirimidinica emparejada con Adenina (A) siempre es Timina (T).',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 9 (Structure of DNA)',
      triggerHintEs: 'Compara la hebra molde de ADN con la transcripcion a ARNm.',
    },
    {
      id: 'dna-leaves-nucleus',
      mythEs: 'El ADN sale del nucleo hacia los ribosomas para fabricar proteinas directamente.',
      truthEs:
        'El ADN eucarionte permanece protegido dentro del nucleo. Quien sale al citoplasma hacia los ribosomas es la copia mensajera (ARNm).',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 9 (Transcription)',
      triggerHintEs: 'Observa el paso de transcripcion ADN hacia ARNm.',
    },
  ],

  'bio-neuron': [
    {
      id: 'neuron-stronger-stimulus-higher-peak',
      mythEs: 'Un estimulo mas fuerte hace que el potencial de accion supere los +40 mV.',
      truthEs:
        'Por la Ley del Todo o Nada, si se alcanza el umbral (-55 mV) el pico siempre ronda +40 mV. La intensidad del estimulo se codifica en la frecuencia de disparo, no en la amplitud.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 16 (Action Potential)',
      triggerHintEs: 'Dispara el impulso nervioso y observa la amplitud maxima de voltaje.',
    },
    {
      id: 'neuron-myelin-blocks-signal',
      mythEs: 'La mielina frena o bloquea el paso del impulso nervioso por el axon.',
      truthEs:
        'La mielina aisla tramos del axon para evitar fugas ionicas y permite la conduccion saltatoria entre nodos de Ranvier, elevando la velocidad por encima de 90 m/s.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 16 (How Neurons Communicate)',
      triggerHintEs: 'Activa el modo desmielinizado para comparar la velocidad del impulso.',
    },
    {
      id: 'neuron-rest-is-zero-mv',
      mythEs: 'Cuando la neurona esta en reposo su voltaje de membrana es 0 mV.',
      truthEs:
        'En reposo existe una diferencia electrica polarizada cercana a -70 mV (interior negativo) mantenida por la bomba Na+/K+ y los canales de fuga.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 16 (Resting Membrane Potential)',
      triggerHintEs: 'Revisa el potencial base antes de disparar el estimulo.',
    },
  ],

  'bio-microscopy': [
    {
      id: 'microscopy-empty-magnification',
      mythEs: 'Mas aumento (magnificacion) siempre significa mejor resolucion y mas detalle.',
      truthEs:
        'Si se supera aproximadamente 1000 * NA sin aumentar la apertura numerica NA (por ejemplo con aceite de inmersion n = 1.515), se obtiene aumento vacio: una imagen mas grande pero igual de borrosa.',
      bookSourceEs: 'OpenStax Microbiology, Cap. 2 (How We See the Invisible World)',
      triggerHintEs: 'Usa alto aumento con NA baja o sin aceite de inmersion.',
    },
    {
      id: 'microscopy-oil-changes-cell-size',
      mythEs: 'El aceite de inmersion agranda fisicamente la celula o actua como lupa extra.',
      truthEs:
        'El aceite (n = 1.515) iguala el indice de refraccion del vidrio para rescatar los rayos oblicuos que se perderian en el aire (n = 1.000), aumentando NA y reduciendo el limite resoluble d.',
      bookSourceEs: 'OpenStax Microbiology, Cap. 2 (Refraction and Lenses)',
      triggerHintEs: 'Compara objetivo seco con el objetivo 100x-oil.',
    },
    {
      id: 'microscopy-out-of-focus-means-low-na',
      mythEs: 'Si la muestra se ve borrosa, la unica causa es falta de apertura numerica NA.',
      truthEs:
        'Antes de culpar a NA o al lente, hay que ajustar el plano focal Z cerca de 0. Un enfoque desplazado difumina la imagen incluso en un objetivo 100x con aceite.',
      bookSourceEs: 'OpenStax Microbiology, Cap. 2 (Brightfield Microscopy)',
      triggerHintEs: 'Desplaza el plano focal Z lejos de 0.',
    },
  ],

  'bio-cell': [
    {
      id: 'cell-plant-only-chloroplasts',
      mythEs: 'Las celulas vegetales tienen cloroplastos en lugar de mitocondrias.',
      truthEs:
        'Las celulas vegetales tienen AMBOS organelos: cloroplastos para fotosintesis y mitocondrias para respirar 24/7 y generar ATP utilizable.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 3 (Eukaryotic Cells)',
      triggerHintEs: 'Cambia el tipo de celula a vegetal.',
    },
    {
      id: 'cell-sister-vs-homologous',
      mythEs: 'Cromatidas hermanas y cromosomas homologos son exactamente lo mismo.',
      truthEs:
        'Las cromatidas hermanas son copias identicas de un mismo cromosoma unidas por el centromero; los homologos son pares de origen materno y paterno con los mismos genes pero posibles alelos distintos.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 6 y Cap. 7 (Mitosis and Meiosis)',
      triggerHintEs: 'Observa la separacion de cromatidas en Anafase.',
    },
    {
      id: 'cell-mitosis-halves-ploidy',
      mythEs: 'La mitosis reduce a la mitad el numero de cromosomas de las celulas hijas.',
      truthEs:
        'La mitosis conserva la ploidia (2n -> 2n) repartiendo copias exactas del ADN. La reduccion a la mitad (2n -> n) ocurre unicamente en la meiosis.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 6 (The Cell Cycle)',
      triggerHintEs: 'Completa el progreso de mitosis hasta Telofase.',
    },
  ],

  'bio-osmosis': [
    {
      id: 'osmosis-direction-random-or-solute',
      mythEs: 'El agua se mueve al azar o el soluto siempre cruza la membrana para igualar concentraciones.',
      truthEs:
        'En la osmosis se mueve netamente el agua a traves de una membrana semipermeable desde menor osmolaridad (mayor potencial quimico del agua libre) hacia mayor osmolaridad.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 3 (Passive Transport)',
      triggerHintEs: 'Ajusta la diferencia de osmolaridad entre ambos lados de la membrana.',
    },
    {
      id: 'osmosis-plant-bursts-hypotonic',
      mythEs: 'En agua pura (medio hipotonico), las celulas vegetales estallan igual que los globulos rojos.',
      truthEs:
        'Los globulos rojos sufren lisis porque no tienen pared celular. En cambio, las celulas vegetales ganan agua hasta entrar en turgencia gracias a la resistencia rigida de su pared celular.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 3 (Tonicity)',
      triggerHintEs: 'Coloca una celula vegetal o un eritrocito en solucion hipotonica.',
    },
    {
      id: 'osmosis-isotonic-no-movement',
      mythEs: 'En una solucion isotonica las moleculas de agua dejan de cruzar la membrana por completo.',
      truthEs:
        'El agua sigue cruzando en ambas direcciones a igual velocidad; lo que es cero es el flujo neto, por eso el volumen celular permanece estable.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 3 (Tonicity)',
      triggerHintEs: 'Iguala la tonicidad dentro y fuera de la celula.',
    },
  ],

  'bio-mendel': [
    {
      id: 'mendel-gamblers-fallacy',
      mythEs: 'Si una pareja heterocigota (Aa x Aa) ya tuvo 3 hijos con fenotipo dominante (AA o Aa), el 4.º hijo tiene que ser recesivo (aa).',
      truthEs:
        'Cada fecundacion es un evento independiente (falacia del jugador). Aunque los 3 hijos previos hayan sido dominantes, el 4.º hijo mantiene exactamente 1/4 (25%) de probabilidad de heredar aa.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 8 (Patterns of Inheritance)',
      triggerHintEs: 'Ejecuta un cruce monohibrido Aa x Aa y observa la probabilidad independiente de cada nacimiento.',
    },
    {
      id: 'mendel-abo-codominance-and-o-child',
      mythEs: 'El grupo sanguineo AB es dominancia incompleta, y padres de sangre A y B nunca pueden tener un hijo tipo O.',
      truthEs:
        'IA e IB son codominantes: el genotipo IAIB expresa ambos antigenos A y B a la vez en el eritrocito. Ademas, padres heterocigotos IAi x IBi tienen un 25% (1/4) de probabilidad de tener un hijo ii (grupo O).',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 8 (Extensions of the Laws of Inheritance)',
      triggerHintEs: 'Selecciona el rasgo SANGRE_ABO y cruza progenitores IAi x IBi.',
    },
    {
      id: 'mendel-x-linked-father-to-son',
      mythEs: 'Un padre varon daltonico (XdY) le hereda el daltonismo a su hijo varon.',
      truthEs:
        'Falso: al hijo varon el padre siempre le entrega el cromosoma Y, nunca su cromosoma Xd. El hijo varon hereda su unico cromosoma X exclusivamente de la madre.',
      bookSourceEs: 'OpenStax Concepts of Biology, Cap. 8 (X-Linked Traits)',
      triggerHintEs: 'Selecciona el rasgo DALTONISMO_X y rastrea la transmision de los cromosomas X e Y.',
    },
  ],
});

/**
 * Devuelve la trampa conceptual activa segun el estado en vivo del simulador,
 * o la trampa principal del modulo si no se activa un caso borde especifico.
 *
 * @param {string} moduleId ID del modulo ('bio-dna' | 'bio-neuron' | 'bio-microscopy' | 'bio-cell' | 'bio-osmosis' | 'bio-mendel')
 * @param {Record<string, any>} [liveState={}] Telemetria o estado actual del modulo
 * @returns {{ id: string, mythEs: string, truthEs: string, bookSourceEs: string } | null}
 */
export function detectBioMisconception(moduleId, liveState = {}) {
  const traps = BIO_MISCONCEPTIONS[moduleId];
  if (!Array.isArray(traps) || traps.length === 0) {
    return null;
  }

  const state = liveState && typeof liveState === 'object' ? liveState : {};
  const byId = (id) => traps.find((item) => item.id === id) || traps[0];

  if (moduleId === 'bio-dna') {
    const mutationType = String(state.mutationType ?? '').toLowerCase();
    const hasSilent =
      state.isSilentMutation === true ||
      state.silentMutation === true ||
      mutationType === 'silent' ||
      mutationType === 'silenciosa';
    if (hasSilent) {
      return toAlert(byId('dna-silent-mutation-no-mrna-change'));
    }
    if (state.hasUracilInDna === true || state.base === 'U' || state.showRna === true) {
      return toAlert(byId('dna-contains-uracil'));
    }
    if (state.inNucleus === false || state.transcriptionProgress >= 0.5) {
      return toAlert(byId('dna-leaves-nucleus'));
    }
    return toAlert(traps[0]);
  }

  if (moduleId === 'bio-neuron') {
    const myelin = state.myelinated;
    const isDemyelinated =
      state.demyelinated === true ||
      myelin === false ||
      (isFiniteNumber(state.velocityMs) && state.velocityMs > 0 && state.velocityMs < 30);
    if (isDemyelinated) {
      return toAlert(byId('neuron-myelin-blocks-signal'));
    }
    const highStimulus =
      state.fired === true ||
      (isFiniteNumber(state.stimulusMv) && state.stimulusMv >= -55) ||
      (isFiniteNumber(state.peakMv) && state.peakMv >= 30);
    if (highStimulus) {
      return toAlert(byId('neuron-stronger-stimulus-higher-peak'));
    }
    if (isFiniteNumber(state.voltageMv) && Math.abs(state.voltageMv + 70) <= 5) {
      return toAlert(byId('neuron-rest-is-zero-mv'));
    }
    return toAlert(traps[0]);
  }

  if (moduleId === 'bio-microscopy') {
    const focusZ = isFiniteNumber(state.focusZ)
      ? state.focusZ
      : isFiniteNumber(state.focus)
        ? state.focus
        : 0;
    if (Math.abs(focusZ) > 0.25) {
      return toAlert(byId('microscopy-out-of-focus-means-low-na'));
    }
    const mag = isFiniteNumber(state.magnification) ? state.magnification : 0;
    const na = isFiniteNumber(state.na) ? state.na : isFiniteNumber(state.NA) ? state.NA : 0;
    const isDry = state.oilImmersion === false || String(state.objective ?? '').includes('dry');
    if ((mag > 0 && na > 0 && mag > 1000 * na) || (mag >= 800 && na < 1.0) || (mag >= 100 && isDry)) {
      return toAlert(byId('microscopy-empty-magnification'));
    }
    if (state.oilImmersion === true || String(state.objective ?? '').includes('oil')) {
      return toAlert(byId('microscopy-oil-changes-cell-size'));
    }
    return toAlert(traps[0]);
  }

  if (moduleId === 'bio-cell') {
    const cellType = String(state.cellType ?? '').toLowerCase();
    if (cellType === 'vegetal' || cellType === 'plant') {
      return toAlert(byId('cell-plant-only-chloroplasts'));
    }
    const phase = String(state.phase ?? '').toLowerCase();
    if (phase.includes('ana') || (isFiniteNumber(state.mitosisProgress) && state.mitosisProgress >= 0.5 && state.mitosisProgress < 0.85)) {
      return toAlert(byId('cell-sister-vs-homologous'));
    }
    if (phase.includes('telo') || (isFiniteNumber(state.mitosisProgress) && state.mitosisProgress >= 0.85)) {
      return toAlert(byId('cell-mitosis-halves-ploidy'));
    }
    return toAlert(traps[0]);
  }

  if (moduleId === 'bio-osmosis') {
    const tonicity = String(state.tonicity ?? '').toLowerCase();
    const cellType = String(state.cellType ?? '').toLowerCase();
    const isHypotonic =
      tonicity === 'hypotonic' ||
      tonicity === 'hipotonico' ||
      (isFiniteNumber(state.externalOsmolarity) &&
        isFiniteNumber(state.internalOsmolarity) &&
        state.externalOsmolarity < state.internalOsmolarity);
    if (isHypotonic || cellType === 'vegetal' || cellType === 'plant' || state.rbcLysis === true) {
      return toAlert(byId('osmosis-plant-bursts-hypotonic'));
    }
    const isIsotonic =
      tonicity === 'isotonic' ||
      tonicity === 'isotonico' ||
      (isFiniteNumber(state.externalOsmolarity) &&
        isFiniteNumber(state.internalOsmolarity) &&
        state.externalOsmolarity === state.internalOsmolarity);
    if (isIsotonic) {
      return toAlert(byId('osmosis-isotonic-no-movement'));
    }
    return toAlert(byId('osmosis-direction-random-or-solute'));
  }

  if (moduleId === 'bio-mendel') {
    const traitId = String(state.traitId ?? '').trim().toUpperCase();
    if (traitId === 'DALTONISMO_X') {
      return toAlert(byId('mendel-x-linked-father-to-son'));
    }
    if (traitId === 'SANGRE_ABO') {
      return toAlert(byId('mendel-abo-codominance-and-o-child'));
    }
    return toAlert(byId('mendel-gamblers-fallacy'));
  }

  return toAlert(traps[0]);
}
