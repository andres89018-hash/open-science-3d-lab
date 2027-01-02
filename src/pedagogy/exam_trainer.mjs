/**
 * Entrenador de Examenes y Olimpiadas Cientificas para Bachillerato (13-18 anos).
 * Banco diagnostico progresivo de 54 retos (18 modulos x 3 niveles) para Open Science 3D Lab.
 * ES Module puro, 0 dependencias externas y sin rayas largas.
 */

const LEVEL_LABELS_ES = Object.freeze({
  1: 'Nivel 1 · Visual',
  2: 'Nivel 2 · Cálculo',
  3: 'Nivel 3 · Olimpiada',
});

function freezeQuestion(entry) {
  return Object.freeze({
    id: entry.id,
    moduleId: entry.moduleId,
    level: entry.level,
    levelLabelEs: LEVEL_LABELS_ES[entry.level],
    promptEs: entry.promptEs,
    optionsEs: Object.freeze([...entry.optionsEs]),
    correctIndex: entry.correctIndex,
    explanationEs: entry.explanationEs,
    demoParams: Object.freeze({ ...entry.demoParams }),
    bookSourceEs: entry.bookSourceEs,
  });
}

const EMPTY_QUESTIONS = Object.freeze([]);

export const EXAM_TRAINER_BANK = Object.freeze({
  'bio-dna': Object.freeze([
    freezeQuestion({
      id: 'exam-bio-dna-l1',
      moduleId: 'bio-dna',
      level: 1,
      promptEs:
        'Al activar la transcripción de un gen en la doble hélice de ADN, ¿qué base nitrogenada reemplaza a la Timina (T) en la hebra naciente de ARNm?',
      optionsEs: [
        'Uracilo (U), que se empareja con la Adenina (A) de la plantilla.',
        'Citosina (C), porque forma tres puentes de hidrógeno más estables.',
        'Guanina (G), para marcar el inicio de la traducción ribosómica.',
      ],
      correctIndex: 0,
      explanationEs:
        'En el dogma central de la biología molecular, el ARN utiliza Uracilo (U) en lugar de Timina (T) al emparejarse con la Adenina (A) de la hebra molde de ADN.',
      demoParams: { gene: 'INSULINA', mutate: false, transcribe: true },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 15 (Transcripción y código genético)',
    }),
    freezeQuestion({
      id: 'exam-bio-dna-l2',
      moduleId: 'bio-dna',
      level: 2,
      promptEs:
        'Un segmento codificante de ADN bicatenario tiene 30 pares de bases y un contenido de G+C del 40%. ¿Cuántos codones completos origina en el ARNm y qué porcentaje corresponde a Adenina (A)?',
      optionsEs: [
        '15 codones completos y 40% de Adenina.',
        '10 codones completos y 30% de Adenina.',
        '10 codones completos y 60% de Adenina.',
      ],
      correctIndex: 1,
      explanationEs:
        'Cada codón consta de 3 bases, así que 30 / 3 = 10 codones. Por la regla de Chargaff, A+T = 100% - 40% = 60%, y como A = T, corresponde 30% a Adenina.',
      demoParams: { gene: 'GFP', mutate: false, transcribe: true },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 14 (Reglas de Chargaff y estructura del ADN)',
    }),
    freezeQuestion({
      id: 'exam-bio-dna-l3',
      moduleId: 'bio-dna',
      level: 3,
      promptEs:
        'Trampa de olimpiada: una mutación puntual cambia la tercera base de un codón de ARNm, pero la proteína resultante conserva exactamente la misma secuencia de aminoácidos. ¿Por qué ocurre esto?',
      optionsEs: [
        'Porque el ribosoma corrige y edita el ADN original antes de traducir.',
        'Porque toda mutación puntual de una sola base es siempre inofensiva.',
        'Porque el código genético es degenerado (redundante) y varios codones codifican el mismo aminoácido.',
      ],
      correctIndex: 2,
      explanationEs:
        'Una mutación silenciosa aprovecha la redundancia del código genético (64 codones para 20 aminoácidos); en cambio, otras mutaciones puntuales como la de hemoglobina HBB sí alteran la proteína.',
      demoParams: { gene: 'HEMOGLOBINA', mutate: true, transcribe: false },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 15 (Degeneración del código y mutaciones puntuales)',
    }),
  ]),

  'bio-neuron': Object.freeze([
    freezeQuestion({
      id: 'exam-bio-neuron-l1',
      moduleId: 'bio-neuron',
      level: 1,
      promptEs:
        'Al comparar un axón sano cubierto por vainas de mielina frente a uno desmielinizado, ¿qué ocurre con el potencial de acción cuando se dispara?',
      optionsEs: [
        'Viaja mucho más rápido en el axón desmielinizado porque no tiene obstáculos.',
        'Salta velozmente entre nodos de Ranvier en el axón mielinizado (conducción saltatoria).',
        'Se detiene por completo en el primer nodo de Ranvier porque la mielina bloquea el sodio.',
      ],
      correctIndex: 1,
      explanationEs:
        'La mielina actúa como aislante eléctrico que reduce la fuga de corriente y concentra los canales de sodio en los nodos de Ranvier, permitiendo la conducción saltatoria rápida.',
      demoParams: { demyelin: false, fire: true },
      bookSourceEs: 'OpenStax Anatomy & Physiology 2e, Cap. 12 (Conducción saltatoria)',
    }),
    freezeQuestion({
      id: 'exam-bio-neuron-l2',
      moduleId: 'bio-neuron',
      level: 2,
      promptEs:
        'Un impulso nervioso recorre un axón motor mielinizado de 1.0 m de longitud a una rapidez constante de 50 m/s. ¿Cuánto tiempo tarda en llegar al músculo en milisegundos?',
      optionsEs: [
        '50 ms.',
        '2 ms.',
        '20 ms.',
      ],
      correctIndex: 2,
      explanationEs:
        'Por cinemática uniforme, t = d / v = 1.0 m / 50 m/s = 0.02 s. Al multiplicar por 1000 ms/s se obtienen exactamente 20 ms.',
      demoParams: { demyelin: false, fire: true },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 35 (Velocidad de conducción axonal)',
    }),
    freezeQuestion({
      id: 'exam-bio-neuron-l3',
      moduleId: 'bio-neuron',
      level: 3,
      promptEs:
        'Trampa de olimpiada: si aplicas un estímulo eléctrico el doble de intenso que el umbral sobre una neurona sana, ¿cómo cambia la amplitud de un potencial de acción individual?',
      optionsEs: [
        'No cambia su amplitud (ley del todo o nada); en su lugar aumenta la frecuencia de disparos.',
        'Se duplica el voltaje pico de +30 mV hasta +60 mV.',
        'Disminuye a la mitad para proteger a la sinapsis de una sobrecarga.',
      ],
      correctIndex: 0,
      explanationEs:
        'El potencial de acción obedece la ley del todo o nada: una vez superado el umbral, su amplitud es fija y el sistema nervioso codifica la intensidad mediante la frecuencia de impulsos.',
      demoParams: { demyelin: true, fire: true },
      bookSourceEs: 'OpenStax Anatomy & Physiology 2e, Cap. 12 (Ley del todo o nada y codificación)',
    }),
  ]),

  'bio-microscopy': Object.freeze([
    freezeQuestion({
      id: 'exam-bio-microscopy-l1',
      moduleId: 'bio-microscopy',
      level: 1,
      promptEs:
        'En microscopía de fluorescencia con objetivo 100x de inmersión en aceite, ¿qué función física cumple la gota de aceite entre el portaobjetos y la lente?',
      optionsEs: [
        'Teñir la muestra de verde fluorescente sin usar fluoróforos.',
        'Aumentar la distancia focal para enfocar tejidos gruesos sin mover el tornillo.',
        'Igualar el índice de refracción del vidrio para evitar pérdida de rayos y elevar la apertura numérica.',
      ],
      correctIndex: 2,
      explanationEs:
        'El aceite de inmersión tiene un índice de refracción cercano al del vidrio (n ~ 1.51), lo que evita la refracción en la interfaz con aire, aumenta NA y mejora la resolución.',
      demoParams: { obj: '100x-oil', fluor: 'GFP', focus: 0 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 4 (Microscopía óptica y lentes de inmersión)',
    }),
    freezeQuestion({
      id: 'exam-bio-microscopy-l2',
      moduleId: 'bio-microscopy',
      level: 2,
      promptEs:
        'Según el criterio de Rayleigh, d = (0.61 * lambda) / NA. Si observas una célula con luz de lambda = 500 nm y un objetivo de NA = 1.22, ¿cuál es la distancia mínima resoluble d?',
      optionsEs: [
        '250 nm.',
        '610 nm.',
        '100 nm.',
      ],
      correctIndex: 0,
      explanationEs:
        'Al sustituir en d = (0.61 * 500 nm) / 1.22, notamos que 0.61 / 1.22 = 0.5, por lo que d = 0.5 * 500 nm = 250 nm.',
      demoParams: { obj: '100x-oil', fluor: 'GFP', focus: 0 },
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 4 (Criterio de Rayleigh y resolución)',
    }),
    freezeQuestion({
      id: 'exam-bio-microscopy-l3',
      moduleId: 'bio-microscopy',
      level: 3,
      promptEs:
        'Trampa de olimpiada: si amplías digitalmente 10 veces una foto tomada con un objetivo 40x de baja apertura numérica, ¿logras distinguir dos orgánulos separados por 80 nm?',
      optionsEs: [
        'Sí, porque el aumento total ahora supera los 400x y revela cualquier detalle.',
        'No, porque ampliar sin mejorar el límite de difracción solo produce aumento vacío (imagen más grande pero igual de borrosa).',
        'Sí, siempre que subas al máximo el brillo de la lámpara de excitación.',
      ],
      correctIndex: 1,
      explanationEs:
        'La resolución óptica depende de la longitud de onda y la apertura numérica (límite de difracción de Abbe), no del aumento digital; sin menor d, los discos de Airy siguen superpuestos.',
      demoParams: { obj: '40x', fluor: 'DAPI', focus: 2.8 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 4 (Resolución frente a aumento vacío)',
    }),
  ]),

  'bio-cell': Object.freeze([
    freezeQuestion({
      id: 'exam-bio-cell-l1',
      moduleId: 'bio-cell',
      level: 1,
      promptEs:
        'Al observar el final de la división celular (citocinesis) en 3D, ¿cómo se distingue visualmente una célula vegetal de una célula animal?',
      optionsEs: [
        'La célula vegetal construye una placa celular desde el centro hacia afuera debido a su pared rígida.',
        'La célula vegetal estrangula su pared con un anillo contráctil de actina igual que la animal.',
        'La célula animal forma una vacuola central rígida que parte el núcleo en dos.',
      ],
      correctIndex: 0,
      explanationEs:
        'La pared celular de celulosa impide el estrangulamiento externo; por ello las células vegetales fusionan vesículas del aparato de Golgi en el plano ecuatorial para formar la placa celular.',
      demoParams: { cell: 'vegetal', prog: 0.92 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 10 (Citocinesis en células animales y vegetales)',
    }),
    freezeQuestion({
      id: 'exam-bio-cell-l2',
      moduleId: 'bio-cell',
      level: 2,
      promptEs:
        'Una célula somática humana diploide tiene 2n = 46 cromosomas. En metafase mitótica, ¿cuántas cromátidas hermanas están alineadas y cuántos cromosomas recibirá cada célula hija?',
      optionsEs: [
        '46 cromátidas hermanas y 23 cromosomas por célula hija.',
        '92 cromátidas hermanas y 23 cromosomas por célula hija.',
        '92 cromátidas hermanas y 46 cromosomas por célula hija.',
      ],
      correctIndex: 2,
      explanationEs:
        'Tras la replicación en fase S, cada uno de los 46 cromosomas posee 2 cromátidas hermanas (92 en total). Al separarse en anafase, cada célula hija hereda 46 cromosomas completos.',
      demoParams: { cell: 'animal', prog: 0.45 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 10 (Balance cromosómico en mitosis)',
    }),
    freezeQuestion({
      id: 'exam-bio-cell-l3',
      moduleId: 'bio-cell',
      level: 3,
      promptEs:
        'Trampa de olimpiada: si un fármaco impide que las fibras del huso mitótico se unan a un solo cinetocoro durante la metafase, ¿qué hace una célula sana con sus puntos de control intactos?',
      optionsEs: [
        'Continúa a anafase de inmediato y descarta el cromosoma sobrante.',
        'Detiene el paso a anafase en el punto de control del huso hasta corregir la unión.',
        'Retrocede a fase S para duplicar por segunda vez todo el ADN.',
      ],
      correctIndex: 1,
      explanationEs:
        'El punto de control M (del huso) bloquea la separación de cromátidas hasta verificar tensión bipolar en todos los cinetocoros, evitando aneuploidías en las células hijas.',
      demoParams: { cell: 'animal', prog: 0.48 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 10 (Control del ciclo celular y punto M)',
    }),
  ]),

  'bio-osmosis': Object.freeze([
    freezeQuestion({
      id: 'exam-bio-osmosis-l1',
      moduleId: 'bio-osmosis',
      level: 1,
      promptEs:
        'Si sumerges un glóbulo rojo (eritrocito) en una disolución externa casi pura de agua (medio fuertemente hipotónico), ¿qué le sucede al volumen celular?',
      optionsEs: [
        'El agua sale de la célula y el eritrocito se arruga por crenación.',
        'El agua entra por ósmosis, la célula se hincha y corre riesgo de lisis (hemólisis).',
        'El volumen no cambia porque la membrana celular es impermeable al agua.',
      ],
      correctIndex: 1,
      explanationEs:
        'Por ósmosis, el agua fluye desde la región de menor concentración de solutos (medio hipotónico) hacia el interior más concentrado del eritrocito; sin pared celular, la membrana puede romperse.',
      demoParams: { cell: 'eritrocito', sol: 'NaCl', conc: 0.03 },
      bookSourceEs: 'OpenStax Anatomy & Physiology 2e, Cap. 3 (Tonicidad y hemólisis)',
    }),
    freezeQuestion({
      id: 'exam-bio-osmosis-l2',
      moduleId: 'bio-osmosis',
      level: 2,
      promptEs:
        'Una disolución de NaCl 0.15 M se disocia completamente en Na+ y Cl- (factor i = 2). ¿Cuál es su osmolaridad efectiva y cómo actúa frente a un eritrocito de 0.30 Osm/L internos?',
      optionsEs: [
        '0.30 Osm/L, por lo que es isotónica y mantiene el volumen del eritrocito estable.',
        '0.15 Osm/L, por lo que es hipotónica y provoca hemólisis.',
        '0.45 Osm/L, por lo que es hipertónica y encoge al eritrocito.',
      ],
      correctIndex: 0,
      explanationEs:
        'La osmolaridad es i * M = 2 * 0.15 = 0.30 Osm/L, igual a la osmolaridad intracelular del eritrocito; el flujo neto de agua es cero (medio isotónico).',
      demoParams: { cell: 'eritrocito', sol: 'NaCl', conc: 0.15 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 5 (Osmolaridad, factor de van t Hoff y tonicidad)',
    }),
    freezeQuestion({
      id: 'exam-bio-osmosis-l3',
      moduleId: 'bio-osmosis',
      level: 3,
      promptEs:
        'Trampa de olimpiada: al sumergir una célula vegetal viva en agua destilada pura, ¿por qué NO estalla igual que un eritrocito?',
      optionsEs: [
        'Porque las células vegetales cierran sus acuaporinas e impiden que entre agua.',
        'Porque el agua destilada tiene la misma concentración de sal que la vacuola vegetal.',
        'Porque la pared celular rígida genera una presión de turgencia opuesta que detiene la entrada neta de agua.',
      ],
      correctIndex: 2,
      explanationEs:
        'El agua sí entra inicialmente a la vacuola central, pero la pared celular de celulosa resiste la expansión y crea una presión de pared (turgencia) que equilibra el potencial hídrico sin lisis.',
      demoParams: { cell: 'vegetal', sol: 'Glucosa', conc: 0.02 },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 5 (Potencial hídrico y turgencia vegetal)',
    }),
  ]),

  'bio-mendel': Object.freeze([
    freezeQuestion({
      id: 'exam-bio-mendel-l1',
      moduleId: 'bio-mendel',
      level: 1,
      promptEs:
        'En el cruce de flores con dominancia incompleta entre una planta roja (RR) y una blanca (BB), ¿qué fenotipo presenta el 100% de la generación F1 (RB)?',
      optionsEs: [
        'Todas rojas porque el alelo R domina por completo sobre B.',
        'Mitad rojas y mitad blancas en proporciones iguales.',
        'Todas rosadas, un fenotipo intermedio entre ambos progenitores.',
      ],
      correctIndex: 2,
      explanationEs:
        'En la dominancia incompleta ningún alelo enmascara totalmente al otro; el heterocigoto RB expresa un fenotipo intermedio rosado.',
      demoParams: { trait: 'FLOR_INCOMPLETA', p1: 'RR', p2: 'BB' },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 12 (Dominancia incompleta y extensiones de Mendel)',
    }),
    freezeQuestion({
      id: 'exam-bio-mendel-l2',
      moduleId: 'bio-mendel',
      level: 2,
      promptEs:
        'Al cruzar dos plantas de guisante heterocigotas amarillas (Aa x Aa, donde A = amarillo dominante y a = verde recesivo) y obtener 400 semillas, ¿cuántas se esperan amarillas y cuántas verdes?',
      optionsEs: [
        '300 amarillas y 100 verdes (proporción 3:1).',
        '200 amarillas y 200 verdes (proporción 1:1).',
        '400 amarillas y 0 verdes.',
      ],
      correctIndex: 0,
      explanationEs:
        'El cuadro de Punnett de Aa x Aa da 1 AA : 2 Aa : 1 aa. Tres cuartas partes (3/4 de 400 = 300) muestran fenotipo dominante amarillo y 1/4 (100) el recesivo verde.',
      demoParams: { trait: 'GUISANTE_COLOR', p1: 'Aa', p2: 'Aa' },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 12 (Primera ley de Mendel y cuadro de Punnett)',
    }),
    freezeQuestion({
      id: 'exam-bio-mendel-l3',
      moduleId: 'bio-mendel',
      level: 3,
      promptEs:
        'Trampa de olimpiada: un padre con daltonismo ligado al cromosoma X (XdY) tiene un hijo varón con una madre homocigota de visión normal (XDXD). ¿Cuál es la probabilidad de que el hijo varón sea daltónico?',
      optionsEs: [
        '50%, porque el padre le transmite uno de sus dos cromosomas sexuales.',
        '0%, porque el padre solo entrega el cromosoma Y a su hijo varón y la madre solo aporta XD.',
        '100%, porque el rasgo pasa directo de padre a hijo varón.',
      ],
      correctIndex: 1,
      explanationEs:
        'En la herencia recesiva ligada al X nunca hay transmisión de padre a hijo varón: el niño hereda el cromosoma Y del padre y un cromosoma XD sano de la madre, resultando XDY (sano).',
      demoParams: { trait: 'DALTONISMO_X', p1: 'XDXD', p2: 'XdY' },
      bookSourceEs: 'OpenStax Biology 2e, Cap. 12 (Herencia ligada al sexo y daltonismo)',
    }),
  ]),

  'chem-vsepr': Object.freeze([
    freezeQuestion({
      id: 'exam-chem-vsepr-l1',
      moduleId: 'chem-vsepr',
      level: 1,
      promptEs:
        'En el modelo 3D de geometría molecular, ¿por qué la molécula de agua (H2O) es angular en lugar de lineal como el CO2?',
      optionsEs: [
        'Porque el oxígeno posee dos pares de electrones libres que repelen a los enlaces O-H y los doblan.',
        'Porque los átomos de hidrógeno se atraen magnéticamente entre sí.',
        'Porque el agua tiene enlaces triples que impiden un ángulo de 180 grados.',
      ],
      correctIndex: 0,
      explanationEs:
        'Según la teoría VSEPR, los dos pares solitarios del átomo central de oxígeno ocupan más espacio angular y comprimen el ángulo H-O-H cerca de 104.5 grados.',
      demoParams: { mol: 'H2O', temp: 300 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 7 (Teoría VSEPR y pares solitarios)',
    }),
    freezeQuestion({
      id: 'exam-chem-vsepr-l2',
      moduleId: 'chem-vsepr',
      level: 2,
      promptEs:
        'El átomo de nitrógeno en el amoníaco (NH3) forma 3 enlaces simples con hidrógeno y conserva 1 par libre. ¿Cuál es su número estérico (SN) y su ángulo de enlace aproximado?',
      optionsEs: [
        'SN = 3 y ángulo de 120 grados (trigonal plana).',
        'SN = 4 y ángulo cercano a 107 grados (piramidal trigonal).',
        'SN = 4 y ángulo exacto de 90 grados.',
      ],
      correctIndex: 1,
      explanationEs:
        'SN = 3 regiones enlazantes + 1 par libre = 4 (geometría electrónica tetraédrica). La mayor repulsión del par libre reduce el ángulo desde 109.5 grados hasta aproximadamente 107 grados.',
      demoParams: { mol: 'NH3', temp: 300 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 7 (Geometría piramidal trigonal del NH3)',
    }),
    freezeQuestion({
      id: 'exam-chem-vsepr-l3',
      moduleId: 'chem-vsepr',
      level: 3,
      promptEs:
        'Trampa de olimpiada: el enlace C=O en el CO2 es claramente polar por diferencia de electronegatividad, entonces ¿por qué la molécula completa de CO2 es apolar?',
      optionsEs: [
        'Porque el carbono anula la electronegatividad del oxígeno al formar enlaces dobles.',
        'Porque a temperatura ambiente el CO2 es gas y los gases nunca tienen momento dipolar.',
        'Porque su geometría lineal a 180 grados hace que los dos vectores dipolares iguales apunten en sentidos opuestos y se cancelen.',
      ],
      correctIndex: 2,
      explanationEs:
        'La polaridad molecular es la suma vectorial de los dipolos de enlace. En el CO2 lineal (O=C=O), ambos dipolos tienen igual magnitud y dirección opuesta, dando un momento dipolar neto de cero.',
      demoParams: { mol: 'CO2', temp: 420 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 7 (Simetría molecular y momento dipolar neto)',
    }),
  ]),

  'chem-kinetics': Object.freeze([
    freezeQuestion({
      id: 'exam-chem-kinetics-l1',
      moduleId: 'chem-kinetics',
      level: 1,
      promptEs:
        'Al activar el catalizador en el perfil energético de reacción, ¿qué magnitud cambia visualmente para acelerar la formación de productos?',
      optionsEs: [
        'Aumenta la temperatura del recipiente de forma espontánea.',
        'Disminuye la barrera de energía de activación (Ea) ofreciendo una ruta alternativa.',
        'Cambia la energía final de los productos para volver endotérmica cualquier reacción.',
      ],
      correctIndex: 1,
      explanationEs:
        'Un catalizador provee un mecanismo alterno con menor energía de activación (Ea), permitiendo que una fracción mayor de colisiones alcance el estado de transición sin alterar delta H.',
      demoParams: { temp: 310, cat: true },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 12 (Catálisis y perfiles de energía)',
    }),
    freezeQuestion({
      id: 'exam-chem-kinetics-l2',
      moduleId: 'chem-kinetics',
      level: 2,
      promptEs:
        'Una reacción química duplica su rapidez cada vez que la temperatura sube 10 K. Si a 300 K su velocidad es 0.5 mol/(L*s), ¿cuál será a 330 K?',
      optionsEs: [
        '1.5 mol/(L*s).',
        '2.0 mol/(L*s).',
        '4.0 mol/(L*s).',
      ],
      correctIndex: 2,
      explanationEs:
        'Entre 300 K y 330 K hay 3 incrementos de 10 K. La velocidad se multiplica por 2^3 = 8, dando 0.5 * 8 = 4.0 mol/(L*s).',
      demoParams: { temp: 330, cat: false },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 12 (Dependencia térmica y ecuación de Arrhenius)',
    }),
    freezeQuestion({
      id: 'exam-chem-kinetics-l3',
      moduleId: 'chem-kinetics',
      level: 3,
      promptEs:
        'Trampa de olimpiada: si agregas un catalizador muy eficiente a una reacción reversible en equilibrio, ¿cómo cambia la constante de equilibrio K y el rendimiento final máximo?',
      optionsEs: [
        'No cambian: el catalizador acelera por igual las reacciones directa e inversa y solo reduce el tiempo para alcanzar el equilibrio.',
        'La constante K se duplica y se obtiene el doble de producto en el equilibrio.',
        'El catalizador se consume estequiométricamente para desplazar el equilibrio hacia productos.',
      ],
      correctIndex: 0,
      explanationEs:
        'Un catalizador reduce por igual la Ea directa e inversa y no modifica la termodinámica (delta G ni K); simplemente hace que el sistema llegue más rápido al mismo estado de equilibrio.',
      demoParams: { temp: 360, cat: true },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 13 (Efecto de un catalizador sobre el equilibrio)',
    }),
  ]),

  'chem-ph': Object.freeze([
    freezeQuestion({
      id: 'exam-chem-ph-l1',
      moduleId: 'chem-ph',
      level: 1,
      promptEs:
        'En una titulación de ácido fuerte (HCl) con base fuerte usando fenolftaleína, ¿qué señal visual indica que acabas de cruzar el punto de equivalencia?',
      optionsEs: [
        'La disolución pasa de rojo intenso a azul oscuro desde la primera gota.',
        'La curva se mantiene totalmente horizontal sin cambio de color.',
        'Un salto casi vertical de pH acompaña el viraje de incoloro a rosa pálido persistente.',
      ],
      correctIndex: 2,
      explanationEs:
        'La fenolftaleína vira entre pH 8.2 y 10.0, justo dentro del salto abrupto de pH que ocurre en el punto de equivalencia de un ácido fuerte con una base fuerte.',
      demoParams: { acid: 'HCL', ind: 'fenolftaleina', ml: 25.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 14 (Curvas de titulación e indicadores)',
    }),
    freezeQuestion({
      id: 'exam-chem-ph-l2',
      moduleId: 'chem-ph',
      level: 2,
      promptEs:
        'Una disolución acuosa de HCl a 25 °C tiene una concentración [H+] = 1.0 x 10^-3 M. ¿Cuáles son sus valores exactos de pH y pOH?',
      optionsEs: [
        'pH = 3 y pOH = 11.',
        'pH = 11 y pOH = 3.',
        'pH = 3 y pOH = 7.',
      ],
      correctIndex: 0,
      explanationEs:
        'Por definición, pH = -log10(1.0 x 10^-3) = 3. A 25 °C se cumple pH + pOH = 14, por lo que pOH = 14 - 3 = 11.',
      demoParams: { acid: 'HCL', ind: 'universal', ml: 5.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 14 (Escala logarítmica de pH y pOH)',
    }),
    freezeQuestion({
      id: 'exam-chem-ph-l3',
      moduleId: 'chem-ph',
      level: 3,
      promptEs:
        'Trampa de olimpiada: al titular completamente un ácido débil (ácido acético, CH3COOH) con una base fuerte (NaOH), ¿cómo es el pH en el punto exacto de equivalencia?',
      optionsEs: [
        'Exactamente 7.0, porque toda neutralización produce agua neutra.',
        'Mayor que 7.0 (básico), porque la base conjugada acetato (CH3COO-) se hidroliza generando iones OH-.',
        'Menor que 7.0 (ácido), porque siempre sobra ácido sin reaccionar.',
      ],
      correctIndex: 1,
      explanationEs:
        'En el punto de equivalencia todo el ácido acético se ha convertido en su base conjugada CH3COO-, que reacciona con el agua liberando OH- y elevando el pH por encima de 7 (cerca de 8.7).',
      demoParams: { acid: 'CH3COOH', ind: 'fenolftaleina', ml: 25.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 14 (Titulación de ácido débil con base fuerte)',
    }),
  ]),

  'chem-gas': Object.freeze([
    freezeQuestion({
      id: 'exam-chem-gas-l1',
      moduleId: 'chem-gas',
      level: 1,
      promptEs:
        'En el cilindro de gas 3D, si mantienes el volumen y los moles fijos pero aumentas la temperatura absoluta T, ¿qué sucede con las moléculas y el manómetro?',
      optionsEs: [
        'Las moléculas se mueven más rápido, chocan con mayor frecuencia y fuerza, y la presión sube.',
        'Las moléculas se expanden de tamaño físico hasta llenar todo el espacio sin cambiar su rapidez.',
        'La presión disminuye porque el calor hace que las moléculas se peguen al fondo.',
      ],
      correctIndex: 0,
      explanationEs:
        'Por la teoría cinético-molecular y la ley de Gay-Lussac (P proporcional a T a V y n constantes), mayor temperatura implica mayor energía cinética media y más impulso por choque.',
      demoParams: { gas: 'N2', vol: 12.0, temp: 460, moles: 1.5 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 9 (Teoría cinético-molecular de los gases)',
    }),
    freezeQuestion({
      id: 'exam-chem-gas-l2',
      moduleId: 'chem-gas',
      level: 2,
      promptEs:
        'Un gas ideal ocupa 20 L a 1.5 atm. Si el émbolo comprime el gas hasta 10 L manteniendo constante la temperatura y la cantidad de moles, ¿cuál es la presión final?',
      optionsEs: [
        '0.75 atm.',
        '2.5 atm.',
        '3.0 atm.',
      ],
      correctIndex: 2,
      explanationEs:
        'Según la ley de Boyle (P1 * V1 = P2 * V2), al reducir el volumen a la mitad la presión se duplica: P2 = (1.5 atm * 20 L) / 10 L = 3.0 atm.',
      demoParams: { gas: 'N2', vol: 10.0, temp: 300, moles: 1.2 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 9 (Ley de Boyle y relación presión-volumen)',
    }),
    freezeQuestion({
      id: 'exam-chem-gas-l3',
      moduleId: 'chem-gas',
      level: 3,
      promptEs:
        'Trampa de olimpiada: dos tanques idénticos a la misma temperatura de 300 K contienen 1 mol de Helio (M = 4 g/mol) y 1 mol de CO2 (M = 44 g/mol). ¿Cómo se comparan sus energías cinéticas medias y sus rapideces?',
      optionsEs: [
        'El CO2 tiene mayor energía cinética media porque sus moléculas son 11 veces más pesadas.',
        'Ambos gases tienen la misma energía cinética traslacional media, pero los átomos de Helio se mueven mucho más rápido.',
        'Ambos tienen exactamente la misma rapidez media porque están a la misma temperatura.',
      ],
      correctIndex: 1,
      explanationEs:
        'La energía cinética media depende solo de T (Ec = 3/2 kB T), por lo que es igual para ambos; al tener menor masa molar, el Helio alcanza una rapidez cuadrática media mucho mayor.',
      demoParams: { gas: 'HE', vol: 24.0, temp: 300, moles: 1.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 9 (Rapidez cuadrática media y ley de Graham)',
    }),
  ]),

  'chem-stoich': Object.freeze([
    freezeQuestion({
      id: 'exam-chem-stoich-l1',
      moduleId: 'chem-stoich',
      level: 1,
      promptEs:
        'En la síntesis industrial de amoníaco (N2 + 3 H2 -> 2 NH3), ¿qué proporción molar exacta de N2 respecto a H2 evita que sobre reactivo sin reaccionar?',
      optionsEs: [
        '1 mol de N2 por cada 1 mol de H2.',
        '1 mol de N2 por cada 3 moles de H2.',
        '2 moles de N2 por cada 3 moles de H2.',
      ],
      correctIndex: 1,
      explanationEs:
        'Los coeficientes estequiométricos de la ecuación balanceada indican que cada 1 mol de N2 consume exactamente 3 moles de H2 para producir 2 moles de NH3.',
      demoParams: { rxn: 'AMONIACO', m1: 2.0, m2: 6.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 4 (Estequiometría y proceso Haber-Bosch)',
    }),
    freezeQuestion({
      id: 'exam-chem-stoich-l2',
      moduleId: 'chem-stoich',
      level: 2,
      promptEs:
        'En la combustión del metano (CH4 + 2 O2 -> CO2 + 2 H2O), mezclas 3.0 mol de CH4 con 4.0 mol de O2. ¿Cuál es el reactivo limitante y cuántos moles de CO2 se forman como máximo?',
      optionsEs: [
        'El O2 es el reactivo limitante y se forman 2.0 mol de CO2.',
        'El CH4 es el reactivo limitante y se forman 3.0 mol de CO2.',
        'Ambos se agotan a la vez y se forman 4.0 mol de CO2.',
      ],
      correctIndex: 0,
      explanationEs:
        'Para quemar 3.0 mol de CH4 se requieren 6.0 mol de O2, pero solo hay 4.0 mol de O2. El O2 se agota primero y produce 4.0 / 2 = 2.0 mol de CO2, sobrando 1.0 mol de CH4.',
      demoParams: { rxn: 'METANO', m1: 3.0, m2: 4.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 4 (Reactivo limitante y rendimiento teórico)',
    }),
    freezeQuestion({
      id: 'exam-chem-stoich-l3',
      moduleId: 'chem-stoich',
      level: 3,
      promptEs:
        'Trampa de olimpiada: en la reacción 2 H2 + O2 -> 2 H2O, reaccionan 4 g de H2 (M = 2 g/mol) con 32 g de O2 (M = 32 g/mol). Un estudiante dice que H2 es el limitante porque hay menos gramos. ¿Es correcto?',
      optionsEs: [
        'Sí, porque el reactivo con menor masa en gramos siempre se agota primero.',
        'Sí, porque 4 g es ocho veces menor que 32 g.',
        'No, porque 4 g de H2 son 2 mol y 32 g de O2 son 1 mol: están en proporción estequiométrica exacta 2:1 y ambos se agotan juntos.',
      ],
      correctIndex: 2,
      explanationEs:
        'El reactivo limitante se determina en moles divididos por su coeficiente estequiométrico, nunca comparando masas en gramos directamente: 2 mol H2 y 1 mol O2 reaccionan por completo.',
      demoParams: { rxn: 'AGUA', m1: 2.0, m2: 1.0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 4 (Error clásico de masa frente a moles)',
    }),
  ]),

  'chem-atomic': Object.freeze([
    freezeQuestion({
      id: 'exam-chem-atomic-l1',
      moduleId: 'chem-atomic',
      level: 1,
      promptEs:
        'Al excitar un átomo de hidrógeno o sodio en el modelo 3D y dejar que el electrón regrese a un nivel de menor energía, ¿qué fenómeno físico se observa?',
      optionsEs: [
        'El núcleo pierde un protón y cambia de elemento químico.',
        'El átomo se vuelve un ion negativo al atrapar luz.',
        'Se emite un fotón con energía igual a la diferencia entre ambos niveles (espectro discreto de líneas).',
      ],
      correctIndex: 2,
      explanationEs:
        'Según el modelo cuántico de Bohr, las órbitas tienen energías cuantizadas; al descender de un nivel excitado a uno inferior, el electrón libera un fotón de frecuencia específica (E = h * f).',
      demoParams: { elem: 'Na', excited: true, charge: 0 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 6 (Modelo de Bohr y espectros de emisión)',
    }),
    freezeQuestion({
      id: 'exam-chem-atomic-l2',
      moduleId: 'chem-atomic',
      level: 2,
      promptEs:
        'El isótopo de sodio 23-Na tiene número atómico Z = 11 y número másico A = 23. Cuando forma el catión Na+, ¿cuántos protones, neutrones y electrones contiene?',
      optionsEs: [
        '11 protones, 12 neutrones y 10 electrones.',
        '10 protones, 13 neutrones y 10 electrones.',
        '11 protones, 12 neutrones y 12 electrones.',
      ],
      correctIndex: 0,
      explanationEs:
        'El número de protones siempre es Z = 11; los neutrones son A - Z = 23 - 11 = 12; la carga +1 significa que perdió 1 electrón, quedando 11 - 1 = 10 electrones.',
      demoParams: { elem: 'Na', excited: false, charge: 1 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 2 (Estructura atómica, isótopos e iones)',
    }),
    freezeQuestion({
      id: 'exam-chem-atomic-l3',
      moduleId: 'chem-atomic',
      level: 3,
      promptEs:
        'Trampa de olimpiada: al convertir un átomo neutro de cloro (Cl) en el anión cloruro (Cl-) sumando un electrón, ¿cómo cambia su radio iónico respecto al átomo neutro?',
      optionsEs: [
        'Disminuye porque la carga negativa extra atrae más fuerte al núcleo.',
        'Aumenta apreciablemente porque crece la repulsión electrón-electrón en la misma capa de valencia sin aumentar los protones.',
        'Permanece idéntico porque los electrones casi no tienen masa.',
      ],
      correctIndex: 1,
      explanationEs:
        'Los aniones siempre son más grandes que sus átomos neutros progenitores: la carga nuclear efectiva por electrón baja y la repulsión interelectrónica expande la nube electrónica.',
      demoParams: { elem: 'Cl', excited: false, charge: -1 },
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 6 (Tendencias periódicas y radios iónicos)',
    }),
  ]),

  'phys-waves': Object.freeze([
    freezeQuestion({
      id: 'exam-phys-waves-l1',
      moduleId: 'phys-waves',
      level: 1,
      promptEs:
        'Dos fuentes idénticas de ondas vibran con la misma amplitud pero con un desfase exacto de pi radianes (180 grados). ¿Qué patrón aparece sobre el eje central de simetría?',
      optionsEs: [
        'Interferencia destructiva: las crestas coinciden con valles y se forma una línea nodal plana.',
        'Interferencia constructiva: la amplitud se duplica en todo el eje central.',
        'La frecuencia se vuelve cero y las fuentes dejan de oscilar.',
      ],
      correctIndex: 0,
      explanationEs:
        'Por el principio de superposición, dos ondas de igual amplitud desfasadas pi radianes suman y(t) - y(t) = 0 en puntos equidistantes, que es el principio físico de los audífonos con cancelación activa.',
      demoParams: { freq: 1.8, amp: 1.0, phase: 3.14, sep: 3.5 },
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 16 (Superposición e interferencia)',
    }),
    freezeQuestion({
      id: 'exam-phys-waves-l2',
      moduleId: 'phys-waves',
      level: 2,
      promptEs:
        'Una onda armónica se propaga sobre una superficie de agua con rapidez v = 12 m/s y frecuencia f = 4.0 Hz. ¿Cuál es su longitud de onda lambda?',
      optionsEs: [
        '48 m.',
        '3.0 m.',
        '0.33 m.',
      ],
      correctIndex: 1,
      explanationEs:
        'De la ecuación fundamental de onda v = lambda * f se despeja lambda = v / f = 12 m/s / 4.0 Hz = 3.0 m.',
      demoParams: { freq: 2.0, amp: 1.0, phase: 0, sep: 3.0 },
      bookSourceEs: 'OpenStax High School Physics, Cap. 13 (Rapidez, frecuencia y longitud de onda)',
    }),
    freezeQuestion({
      id: 'exam-phys-waves-l3',
      moduleId: 'phys-waves',
      level: 3,
      promptEs:
        'Trampa de olimpiada: si duplicas la frecuencia con la que agitas una cuerda tensa sin cambiar su tensión ni su densidad lineal, ¿qué ocurre con la rapidez de propagación de la onda?',
      optionsEs: [
        'Se duplica porque v es proporcional a f.',
        'Se cuadruplica porque la energía crece con el cuadrado de la frecuencia.',
        'Permanece constante; lo que se reduce a la mitad es la longitud de onda.',
      ],
      correctIndex: 2,
      explanationEs:
        'La rapidez de una onda mecánica depende solo de las propiedades del medio (en una cuerda, raíz de T/mu). Al duplicar f en el mismo medio, v no cambia y lambda cae a la mitad.',
      demoParams: { freq: 2.8, amp: 1.0, phase: 0, sep: 2.8 },
      bookSourceEs: 'Feynman Lectures on Physics Vol. I, Cap. 28 y OpenStax Univ. Physics Vol. 1',
    }),
  ]),

  'phys-kepler': Object.freeze([
    freezeQuestion({
      id: 'exam-phys-kepler-l1',
      moduleId: 'phys-kepler',
      level: 1,
      promptEs:
        'En una órbita elíptica muy alargada alrededor de una estrella, ¿en qué punto se mueve el planeta con mayor rapidez tangencial?',
      optionsEs: [
        'En el afelio (punto más lejano), porque tiene más recorrido por delante.',
        'En el perihelio (punto más cercano), conservando el momento angular y barriendo áreas iguales en tiempos iguales.',
        'A la misma rapidez constante en toda la elipse.',
      ],
      correctIndex: 1,
      explanationEs:
        'La segunda ley de Kepler (conservación del momento angular L = m * r * v_perp) exige que al disminuir el radio r en el perihelio aumente la rapidez orbital.',
      demoParams: { gm: 36, v0: 1.95 },
      bookSourceEs: 'OpenStax Astronomy 2e, Cap. 3 (Segunda ley de Kepler)',
    }),
    freezeQuestion({
      id: 'exam-phys-kepler-l2',
      moduleId: 'phys-kepler',
      level: 2,
      promptEs:
        'La tercera ley de Kepler alrededor del Sol establece T^2 = a^3 (con T en años terrestres y a en unidades astronómicas, UA). Si un planeta orbita a a = 4 UA, ¿cuál es su periodo orbital T?',
      optionsEs: [
        '16 años.',
        '4 años.',
        '8 años.',
      ],
      correctIndex: 2,
      explanationEs:
        'Sustituyendo a = 4 UA: T^2 = 4^3 = 64. Al tomar la raíz cuadrada positiva se obtiene T = 8 años terrestres.',
      demoParams: { gm: 36, v0: 2.45 },
      bookSourceEs: 'OpenStax Astronomy 2e, Cap. 3 (Tercera ley de Kepler)',
    }),
    freezeQuestion({
      id: 'exam-phys-kepler-l3',
      moduleId: 'phys-kepler',
      level: 3,
      promptEs:
        'Trampa de olimpiada: los astronautas flotan dentro de la Estación Espacial Internacional a 400 km de altura. ¿Por qué experimentan ingravidez aparente?',
      optionsEs: [
        'Porque tanto la estación como los astronautas están en caída libre continua alrededor de la Tierra, aunque la gravedad ahí sigue siendo casi el 90% de la superficial.',
        'Porque a 400 km la gravedad terrestre ya vale exactamente cero.',
        'Porque el vacío del espacio elimina toda atracción gravitatoria.',
      ],
      correctIndex: 0,
      explanationEs:
        'A 400 km sobre la superficie, g aún ronda 8.7 m/s^2. La ingravidez ocurre porque la estación y sus ocupantes caen juntos con la misma aceleración centrípeta hacia la Tierra sin fuerza normal.',
      demoParams: { gm: 36, v0: 2.45 },
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 13 (Gravitación y caída libre orbital)',
    }),
  ]),

  'phys-projectile': Object.freeze([
    freezeQuestion({
      id: 'exam-phys-projectile-l1',
      moduleId: 'phys-projectile',
      level: 1,
      promptEs:
        'Si lanzas un proyectil desde suelo horizontal sin resistencia del aire con rapidez inicial fija, ¿qué ángulo de lanzamiento maximiza el alcance horizontal?',
      optionsEs: [
        '30 grados, porque la componente horizontal es mayor.',
        '60 grados, porque permanece más tiempo en el aire.',
        '45 grados, porque maximiza sen(2 * theta) = 1 equilibrando tiempo de vuelo y avance horizontal.',
      ],
      correctIndex: 2,
      explanationEs:
        'La fórmula del alcance sobre terreno nivelado es R = (v0^2 * sen(2 * theta)) / g, que alcanza su máximo cuando sen(2 * theta) = 1, es decir, theta = 45 grados.',
      demoParams: { world: 'TIERRA', v0: 18, ang: 45, target: 33 },
      bookSourceEs: 'OpenStax High School Physics, Cap. 5 (Alcance óptimo en tiro parabólico)',
    }),
    freezeQuestion({
      id: 'exam-phys-projectile-l2',
      moduleId: 'phys-projectile',
      level: 2,
      promptEs:
        'Un proyectil se dispara sobre suelo plano en la Tierra (usa g = 10 m/s^2) con v0 = 20 m/s y ángulo de 30 grados (sen 30° = 0.5). ¿Cuál es su tiempo total de vuelo sin fricción?',
      optionsEs: [
        '2.0 s.',
        '1.0 s.',
        '4.0 s.',
      ],
      correctIndex: 0,
      explanationEs:
        'La velocidad vertical inicial es v_y0 = 20 * 0.5 = 10 m/s. El tiempo de subida es t_sub = v_y0 / g = 10 / 10 = 1.0 s, y por simetría el tiempo total de vuelo es 2 * 1.0 = 2.0 s.',
      demoParams: { world: 'TIERRA', v0: 20, ang: 30, target: 35 },
      bookSourceEs: 'OpenStax High School Physics, Cap. 5 (Cinemática en dos dimensiones)',
    }),
    freezeQuestion({
      id: 'exam-phys-projectile-l3',
      moduleId: 'phys-projectile',
      level: 3,
      promptEs:
        'Trampa de olimpiada: en el punto más alto de una trayectoria parabólica (lanzada a 45 grados sin fricción), ¿cuánto valen la velocidad y la aceleración del proyectil?',
      optionsEs: [
        'Tanto la velocidad como la aceleración son cero en la cúspide.',
        'La velocidad vertical es cero pero la componente horizontal v_x sigue intacta, y la aceleración sigue siendo g hacia abajo.',
        'La velocidad es máxima y la aceleración cambia de signo hacia arriba.',
      ],
      correctIndex: 1,
      explanationEs:
        'En la altura máxima solo se anula v_y; el proyectil mantiene su velocidad horizontal constante v_x = v0 * cos(theta), y la gravedad actúa sin interrupción con aceleración g hacia abajo.',
      demoParams: { world: 'LUNA', v0: 14, ang: 45, target: 60 },
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 4 (Vectores de velocidad y aceleración)',
    }),
  ]),

  'phys-optics': Object.freeze([
    freezeQuestion({
      id: 'exam-phys-optics-l1',
      moduleId: 'phys-optics',
      level: 1,
      promptEs:
        'Cuando un rayo de luz viaja dentro de un núcleo de vidrio (n = 1.50) e incide hacia el aire (n = 1.00) con un ángulo mayor al crítico, ¿qué sucede en la interfaz?',
      optionsEs: [
        'Toda la luz rebota hacia dentro del vidrio por reflexión interna total y no existe rayo refractado.',
        'El rayo se desvía acercándose a la normal y atraviesa hacia el aire con mayor brillo.',
        'La luz se detiene y se absorbe por completo en la superficie.',
      ],
      correctIndex: 0,
      explanationEs:
        'Al pasar de un medio de mayor índice a uno de menor índice con ángulo superior al crítico (aprox. 41.8° para vidrio-aire), la ley de Snell no tiene solución real y ocurre reflexión interna total.',
      demoParams: { m1: 'VIDRIO', m2: 'AIRE', ang: 52 },
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 1 (Reflexión interna total y fibra)',
    }),
    freezeQuestion({
      id: 'exam-phys-optics-l2',
      moduleId: 'phys-optics',
      level: 2,
      promptEs:
        'Un rayo pasa del aire (n1 = 1.0) al vidrio (n2 = 1.5) con un ángulo de incidencia de 30 grados (sen 30° = 0.50). Según la ley de Snell, ¿cuánto vale sen(theta2)?',
      optionsEs: [
        '0.75.',
        '0.50.',
        '0.33 (exactamente 1/3).',
      ],
      correctIndex: 2,
      explanationEs:
        'Por la ley de Snell, n1 * sen(theta1) = n2 * sen(theta2). Despejando: sen(theta2) = (1.0 * 0.50) / 1.5 = 1/3, aproximadamente 0.33.',
      demoParams: { m1: 'AIRE', m2: 'VIDRIO', ang: 30 },
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 1 (Ley de refracción de Snell)',
    }),
    freezeQuestion({
      id: 'exam-phys-optics-l3',
      moduleId: 'phys-optics',
      level: 3,
      promptEs:
        'Trampa de olimpiada: cuando un láser verde entra desde el aire al agua (n = 1.33), ¿cuál de estas magnitudes de la onda luminosa NO cambia?',
      optionsEs: [
        'Su rapidez de propagación v permanece igual a c.',
        'Su frecuencia f permanece constante; solo disminuyen su rapidez y su longitud de onda.',
        'Su longitud de onda lambda permanece constante mientras cambia su frecuencia.',
      ],
      correctIndex: 1,
      explanationEs:
        'La frecuencia de la luz queda fijada por la fuente emisora y no cambia al cruzar la interfaz; en el medio más denso ópticamente bajan tanto la rapidez (v = c/n) como la longitud de onda (lambda/n).',
      demoParams: { m1: 'AIRE', m2: 'AGUA', ang: 40 },
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 1 (Frecuencia y longitud de onda en medios)',
    }),
  ]),

  'phys-circuits': Object.freeze([
    freezeQuestion({
      id: 'exam-phys-circuits-l1',
      moduleId: 'phys-circuits',
      level: 1,
      promptEs:
        '¿Por qué los tomacorrientes y bombillos de una casa se conectan en paralelo en lugar de en serie?',
      optionsEs: [
        'Porque así cada aparato recibe el mismo voltaje nominal y sigue funcionando aunque otro se apague o se desconecte.',
        'Porque en paralelo el voltaje se divide en partes iguales entre cada equipo conectado.',
        'Porque en paralelo no circula corriente por la fuente principal.',
      ],
      correctIndex: 0,
      explanationEs:
        'En un circuito paralelo todas las ramas comparten el mismo potencial eléctrico (voltaje) y son independientes: abrir una rama no interrumpe la corriente en las demás.',
      demoParams: { topo: 'paralelo', v: 12, r1: 6, r2: 12, sw: true },
      bookSourceEs: 'OpenStax University Physics Vol. 2, Cap. 10 (Circuitos en serie y paralelo)',
    }),
    freezeQuestion({
      id: 'exam-phys-circuits-l2',
      moduleId: 'phys-circuits',
      level: 2,
      promptEs:
        'Dos resistencias R1 = 6 ohm y R2 = 12 ohm se conectan en paralelo a una batería ideal de 12 V. ¿Cuál es la corriente total que entrega la batería?',
      optionsEs: [
        '0.67 A.',
        '3.0 A.',
        '1.5 A.',
      ],
      correctIndex: 1,
      explanationEs:
        'En paralelo cada rama recibe 12 V: I1 = 12 V / 6 ohm = 2.0 A e I2 = 12 V / 12 ohm = 1.0 A. Por la ley de nodos de Kirchhoff, I_total = 2.0 A + 1.0 A = 3.0 A (equivalente a R_eq = 4 ohm).',
      demoParams: { topo: 'paralelo', v: 12, r1: 6, r2: 12, sw: true },
      bookSourceEs: 'OpenStax High School Physics, Cap. 19 (Ley de Ohm y reglas de Kirchhoff)',
    }),
    freezeQuestion({
      id: 'exam-phys-circuits-l3',
      moduleId: 'phys-circuits',
      level: 3,
      promptEs:
        'Trampa de olimpiada: si conectas un bombillo adicional en paralelo a un circuito alimentado por una fuente ideal de voltaje constante, ¿qué pasa con la resistencia equivalente y la corriente total?',
      optionsEs: [
        'La resistencia equivalente aumenta porque hay más cargas conectadas, y la corriente total baja.',
        'Ambas permanecen iguales porque el voltaje de la fuente no cambió.',
        'La resistencia equivalente disminuye y la corriente total entregada por la fuente aumenta.',
      ],
      correctIndex: 2,
      explanationEs:
        'Cada nueva rama en paralelo abre un camino adicional para el flujo de carga, por lo que 1/R_eq = 1/R1 + 1/R2 + ... crece, R_eq siempre disminuye y la corriente total I = V / R_eq aumenta (riesgo de disparo de breaker).',
      demoParams: { topo: 'paralelo', v: 24, r1: 4, r2: 8, sw: true },
      bookSourceEs: 'OpenStax University Physics Vol. 2, Cap. 10 (Resistencia equivalente en paralelo)',
    }),
  ]),

  'phys-energy': Object.freeze([
    freezeQuestion({
      id: 'exam-phys-energy-l1',
      moduleId: 'phys-energy',
      level: 1,
      promptEs:
        'Si llevas un péndulo simple ideal de la Tierra a la Luna (donde la gravedad es seis veces menor) sin cambiar su longitud ni su masa, ¿qué ocurre con su periodo de oscilación?',
      optionsEs: [
        'Oscila más rápido porque pesa menos en la Luna.',
        'Oscila más lento (su periodo aumenta), ya que T = 2 * pi * sqrt(L / g) crece cuando g disminuye.',
        'Mantiene el mismo periodo porque la longitud L no cambió.',
      ],
      correctIndex: 1,
      explanationEs:
        'El periodo de un péndulo simple es inversamente proporcional a la raíz de la gravedad g; al reducir g en la Luna, la fuerza restauradora es más débil y cada oscilación tarda más.',
      demoParams: { sys: 'pendulum', mass: 1.5, k: 40, len: 1.2, damp: 0, world: 'LUNA' },
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 15 (Péndulo simple y gravedad)',
    }),
    freezeQuestion({
      id: 'exam-phys-energy-l2',
      moduleId: 'phys-energy',
      level: 2,
      promptEs:
        'Un bloque de 2.0 kg comprime un resorte ideal de constante k = 80 N/m una distancia de x = 0.50 m sobre una superficie sin fricción. ¿Cuánta energía potencial elástica queda almacenada?',
      optionsEs: [
        '40 J.',
        '20 J.',
        '10 J.',
      ],
      correctIndex: 2,
      explanationEs:
        'La energía potencial elástica es U_e = (1/2) * k * x^2 = 0.5 * 80 * (0.50)^2 = 40 * 0.25 = 10 J.',
      demoParams: { sys: 'spring', mass: 2.0, k: 80, len: 1.0, damp: 0, world: 'TIERRA' },
      bookSourceEs: 'OpenStax High School Physics, Cap. 9 (Energía potencial elástica)',
    }),
    freezeQuestion({
      id: 'exam-phys-energy-l3',
      moduleId: 'phys-energy',
      level: 3,
      promptEs:
        'Trampa de olimpiada: en un oscilador masa-resorte horizontal sin rozamiento, justo en el instante en que el bloque alcanza su máxima elongación (x = +A), ¿cómo son su velocidad y su aceleración?',
      optionsEs: [
        'Velocidad igual a cero, pero aceleración de magnitud máxima dirigida hacia la posición de equilibrio.',
        'Tanto la velocidad como la aceleración son cero porque el bloque se detiene.',
        'Velocidad máxima y aceleración cero porque el resorte dejó de empujar.',
      ],
      correctIndex: 0,
      explanationEs:
        'En el extremo x = +A el bloque invierte su sentido (v = 0), pero el resorte está al máximo estiramiento y ejerce la mayor fuerza restauradora F = -kA, produciendo aceleración máxima a = -kA/m hacia el centro.',
      demoParams: { sys: 'spring', mass: 1.5, k: 60, len: 1.0, damp: 0, world: 'TIERRA' },
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 15 (Movimiento armónico simple)',
    }),
  ]),
});

const QUESTIONS_BY_ID = Object.freeze(
  Object.values(EXAM_TRAINER_BANK)
    .flat()
    .reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, Object.create(null)),
);

export const TOTAL_EXAM_QUESTIONS = 54;

/**
 * Devuelve el arreglo congelado de 3 preguntas para el modulo indicado, o [].
 * @param {string} moduleId
 * @returns {readonly object[]}
 */
export function getExamQuestionsForModule(moduleId) {
  if (typeof moduleId !== 'string') return EMPTY_QUESTIONS;
  return Object.prototype.hasOwnProperty.call(EXAM_TRAINER_BANK, moduleId)
    ? EXAM_TRAINER_BANK[moduleId]
    : EMPTY_QUESTIONS;
}

/**
 * Busca una pregunta de examen por su ID unico, o devuelve null si no existe.
 * @param {string} questionId
 * @returns {object|null}
 */
export function findExamQuestionById(questionId) {
  if (typeof questionId !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(QUESTIONS_BY_ID, questionId)
    ? QUESTIONS_BY_ID[questionId]
    : null;
}

/**
 * Evalua un intento del estudiante contra el banco de examenes y devuelve retroalimentacion y demoParams.
 * @param {string} questionId
 * @param {number} selectedIndex
 * @returns {{ valid: boolean, questionId?: string, correct: boolean, correctIndex?: number, selectedIndex?: number, feedbackEs?: string, demoParams?: object }}
 */
export function gradeExamAttempt(questionId, selectedIndex) {
  const question = findExamQuestionById(questionId);
  if (!question) {
    return { valid: false, correct: false };
  }

  const isValidIndex =
    Number.isInteger(selectedIndex) &&
    selectedIndex >= 0 &&
    selectedIndex < question.optionsEs.length;

  if (!isValidIndex) {
    return {
      valid: false,
      questionId: question.id,
      correct: false,
      correctIndex: question.correctIndex,
      selectedIndex,
      feedbackEs: 'Selecciona una opción válida (0, 1 o 2) para calificar el reto.',
      demoParams: question.demoParams,
    };
  }

  const correct = selectedIndex === question.correctIndex;
  const prefix = correct ? 'Correcto: ' : 'Incorrecto: ';

  return {
    valid: true,
    questionId: question.id,
    correct,
    correctIndex: question.correctIndex,
    selectedIndex,
    feedbackEs: `${prefix}${question.explanationEs}`,
    demoParams: question.demoParams,
  };
}
