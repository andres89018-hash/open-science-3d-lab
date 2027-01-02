/**
 * Motor de Casos Reales 1-Clic para Open Science 3D Lab.
 * Contiene 36 escenarios contrastantes (2 por cada uno de los 18 modulos)
 * basados en bibliografia universitaria y de divulgacion cientifica.
 */

function freezeCase(entry) {
  return Object.freeze({
    id: entry.id,
    moduleId: entry.moduleId,
    shortLabelEs: entry.shortLabelEs,
    titleEs: entry.titleEs,
    narrativeEs: entry.narrativeEs,
    bookSourceEs: entry.bookSourceEs,
    params: Object.freeze({ ...entry.params }),
  });
}

const EMPTY_CASES = Object.freeze([]);

export const BOOK_CASES = Object.freeze({
  'bio-dna': Object.freeze([
    freezeCase({
      id: 'dna-sickle-cell-hbb',
      moduleId: 'bio-dna',
      shortLabelEs: 'Anemia falciforme HBB',
      titleEs: 'Mutación puntual en el gen de la beta-globina (HBB)',
      narrativeEs:
        'Un solo cambio de base en el gen HBB sustituye ácido glutámico por valina y deforma los glóbulos rojos en anemia falciforme. Observa en la doble hélice el par de bases alterado resaltado sobre la secuencia de hemoglobina.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 14 y 15 (Mutaciones puntuales en HBB)',
      params: { gene: 'HEMOGLOBINA', mutate: true, transcribe: false },
    }),
    freezeCase({
      id: 'dna-insulin-transcription',
      moduleId: 'bio-dna',
      shortLabelEs: 'Transcripción: insulina',
      titleEs: 'Transcripción activa del gen de la insulina humana',
      narrativeEs:
        'Las células beta del páncreas abren el gen INS para sintetizar ARNm de insulina tras una comida rica en glucosa. Observa la apertura de la hélice y la hebra naciente de ARNm copiando la plantilla intacta.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 15 (Transcripción y expresión génica)',
      params: { gene: 'INSULINA', mutate: false, transcribe: true },
    }),
  ]),

  'bio-neuron': Object.freeze([
    freezeCase({
      id: 'neuron-healthy-myelin-reflex',
      moduleId: 'bio-neuron',
      shortLabelEs: 'Reflejo sano mielinizado',
      titleEs: 'Reflejo motor rápido por conducción saltatoria',
      narrativeEs:
        'Cuando retiras la mano de una superficie caliente, las vainas de mielina permiten que el impulso salte velozmente entre nodos de Ranvier. Observa el pulso eléctrico limpio y rápido recorriendo todo el axón.',
      bookSourceEs: 'OpenStax Anatomy & Physiology 2e, Cap. 12 (Conducción saltatoria)',
      params: { demyelin: false, fire: true },
    }),
    freezeCase({
      id: 'neuron-multiple-sclerosis',
      moduleId: 'bio-neuron',
      shortLabelEs: 'Esclerosis múltiple (EM)',
      titleEs: 'Pérdida de mielina y retraso en la señal nerviosa',
      narrativeEs:
        'En la esclerosis múltiple, el daño autoinmune sobre las vainas de mielina provoca fugas de corriente y frena el potencial de acción. Compara en la escena 3D cómo el impulso pierde velocidad y se atenúa a lo largo del axón.',
      bookSourceEs: 'OpenStax Anatomy & Physiology 2e, Cap. 12 (Trastornos de la mielina)',
      params: { demyelin: true, fire: true },
    }),
  ]),

  'bio-microscopy': Object.freeze([
    freezeCase({
      id: 'micro-oil-immersion-gfp',
      moduleId: 'bio-microscopy',
      shortLabelEs: 'Inmersión 100x con GFP',
      titleEs: 'Microscopía de fluorescencia en inmersión de aceite',
      narrativeEs:
        'El aceite de inmersión iguala el índice de refracción del vidrio y captura más luz para resolver estructuras subcelulares marcadas con GFP. Observa el enfoque nítido en el plano cero y la señal verde definida.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 4 (Microscopía óptica y fluorescencia)',
      params: { obj: '100x-oil', fluor: 'GFP', focus: 0 },
    }),
    freezeCase({
      id: 'micro-defocused-40x-dapi',
      moduleId: 'bio-microscopy',
      shortLabelEs: 'Desenfoque 40x con DAPI',
      titleEs: 'Muestra nuclear teñida con DAPI fuera de plano focal',
      narrativeEs:
        'En el laboratorio clínico, un desplazamiento de pocos micrómetros en el tornillo micrométrico difumina los núcleos marcados con DAPI. Observa el halo borroso a 40x antes de devolver la muestra al plano focal.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 4 (Resolución y profundidad de campo)',
      params: { obj: '40x', fluor: 'DAPI', focus: 3.4 },
    }),
  ]),

  'bio-cell': Object.freeze([
    freezeCase({
      id: 'cell-animal-metaphase',
      moduleId: 'bio-cell',
      shortLabelEs: 'Metafase animal alineada',
      titleEs: 'Alineación cromosómica en la placa ecuatorial',
      narrativeEs:
        'Antes de repartir el ADN, la célula animal verifica en el punto de control de metafase que cada cromosoma esté unido al huso mitótico. Observa los cromosomas ordenados en el centro y las fibras tensadas desde los polos.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 10 (Mitosis y punto de control en metafase)',
      params: { cell: 'animal', prog: 0.45 },
    }),
    freezeCase({
      id: 'cell-plant-cytokinesis',
      moduleId: 'bio-cell',
      shortLabelEs: 'Placa celular vegetal',
      titleEs: 'Citocinesis vegetal mediante formación de placa celular',
      narrativeEs:
        'Al tener una pared celular rígida, las plantas no estrangulan su membrana sino que construyen una pared divisoria desde el centro hacia afuera. Observa la placa celular completando la separación entre ambas células hijas.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 10 (Citocinesis en células vegetales)',
      params: { cell: 'vegetal', prog: 0.92 },
    }),
  ]),

  'bio-osmosis': Object.freeze([
    freezeCase({
      id: 'osm-iv-water-emergency',
      moduleId: 'bio-osmosis',
      shortLabelEs: 'Urgencia IV: agua pura',
      titleEs: 'Riesgo de hemólisis por infusión hipotónica',
      narrativeEs:
        'Inyectar agua casi pura por vía intravenosa en lugar de suero fisiológico al 0.9% provoca entrada masiva de agua en los eritrocitos. Observa cómo el glóbulo rojo se hincha peligrosamente al borde de la lisis osmótica.',
      bookSourceEs: 'OpenStax Anatomy & Physiology 2e, Cap. 3 (Tonicidad y hemólisis)',
      params: { cell: 'eritrocito', sol: 'NaCl', conc: 0.03 },
    }),
    freezeCase({
      id: 'osm-plant-turgor-freshwater',
      moduleId: 'bio-osmosis',
      shortLabelEs: 'Lechuga turgente en agua',
      titleEs: 'Presión de turgencia en célula vegetal en medio hipotónico',
      narrativeEs:
        'Rociar hojas de lechuga con agua dulce llena la vacuola central y mantiene los tallos firmes sin que la célula estalle gracias a su pared celular. Observa la vacuola expandida presionando de forma estable contra la pared.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 5 (Ósmosis y presión de turgencia vegetal)',
      params: { cell: 'vegetal', sol: 'Glucosa', conc: 0.05 },
    }),
  ]),

  'chem-vsepr': Object.freeze([
    freezeCase({
      id: 'vsepr-water-bent-polarity',
      moduleId: 'chem-vsepr',
      shortLabelEs: 'Agua angular y polar',
      titleEs: 'Geometría angular del agua y polaridad molecular',
      narrativeEs:
        'Los dos pares libres del oxígeno doblan la molécula de H2O cerca de 104.5 grados y generan un dipolo fuerte que explica su papel como disolvente vital. Observa la asimetría de los enlaces y la vibración térmica moderada.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 7 (Teoría VSEPR y polaridad del H2O)',
      params: { mol: 'H2O', temp: 300 },
    }),
    freezeCase({
      id: 'vsepr-co2-linear-greenhouse',
      moduleId: 'chem-vsepr',
      shortLabelEs: 'CO2 lineal invernadero',
      titleEs: 'Simetría lineal del CO2 y agitación térmica elevada',
      narrativeEs:
        'El dióxido de carbono alinea sus dos enlaces dobles a 180 grados cancelando su dipolo neto, pero sus vibraciones absorben radiación infrarroja en la atmósfera. Observa la geometría lineal y el aumento de energía vibracional a 520 K.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 7 (Geometría lineal y efecto invernadero)',
      params: { mol: 'CO2', temp: 520 },
    }),
  ]),

  'chem-kinetics': Object.freeze([
    freezeCase({
      id: 'kin-enzyme-body-temp',
      moduleId: 'chem-kinetics',
      shortLabelEs: 'Enzima humana a 310 K',
      titleEs: 'Catálisis enzimática a temperatura corporal (37 °C)',
      narrativeEs:
        'Las enzimas metabólicas reducen la barrera de energía de activación para que las reacciones vitales ocurran en milisegundos sin dañar los tejidos por calor. Observa la curva energética rebajada y el flujo rápido de choques eficaces.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 12 (Catálisis enzimática y energía de activación)',
      params: { temp: 310, cat: true },
    }),
    freezeCase({
      id: 'kin-cold-storage-no-cat',
      moduleId: 'chem-kinetics',
      shortLabelEs: 'Frío 265 K sin catalizar',
      titleEs: 'Conservación de alimentos por enfriamiento sin catalizador',
      narrativeEs:
        'Al refrigerar alimentos a 265 K sin catálisis, muy pocas moléculas alcanzan la energía mínima para descomponerse y el deterioro se frena drásticamente. Observa las partículas lentas rebotando sin cruzar la barrera de activación.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 12 (Teoría de colisiones y ecuación de Arrhenius)',
      params: { temp: 265, cat: false },
    }),
  ]),

  'chem-ph': Object.freeze([
    freezeCase({
      id: 'ph-vinegar-half-equivalence',
      moduleId: 'chem-ph',
      shortLabelEs: 'Buffer vinagre (pH = pKa)',
      titleEs: 'Zona amortiguadora en la mitad de equivalencia del vinagre',
      narrativeEs:
        'Al añadir 12.5 mL de base sobre ácido acético se igualan las concentraciones de ácido débil y base conjugada, creando la máxima capacidad tampón donde pH iguala a pKa. Observa el color intermedio del indicador universal y la curva casi plana.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 14 (Amortiguadores y titulación de ácido débil)',
      params: { acid: 'CH3COOH', ind: 'universal', ml: 12.5 },
    }),
    freezeCase({
      id: 'ph-strong-acid-equivalence',
      moduleId: 'chem-ph',
      shortLabelEs: 'Equivalencia HCl exacto',
      titleEs: 'Salto abrupto de pH en neutralización de ácido fuerte',
      narrativeEs:
        'En el punto exacto de equivalencia de HCl con base fuerte, una sola gota dispara el pH y cambia el color de la fenolftaleína en control de calidad industrial. Observa la pendiente vertical de la curva y el viraje nítido del matraz.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 14 (Titulación ácido fuerte con base fuerte)',
      params: { acid: 'HCL', ind: 'fenolftaleina', ml: 25.0 },
    }),
  ]),

  'chem-gas': Object.freeze([
    freezeCase({
      id: 'gas-n2-tank-overpressure',
      moduleId: 'chem-gas',
      shortLabelEs: 'Tanque N2: sobrepresión',
      titleEs: 'Cilindro comprimido de nitrógeno expuesto a calor extremo',
      narrativeEs:
        'Reducir el volumen y calentar un tanque industrial de N2 a 460 K multiplica la frecuencia e intensidad de choques contra las paredes, disparando la presión interna. Observa la agitación intensa de las moléculas y la alerta del manómetro.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 9 (Ley de los gases ideales y presión térmica)',
      params: { gas: 'N2', vol: 8.5, temp: 460, moles: 1.8 },
    }),
    freezeCase({
      id: 'gas-helium-weather-balloon',
      moduleId: 'chem-gas',
      shortLabelEs: 'Globo meteo de Helio',
      titleEs: 'Expansión de helio frío en la alta atmósfera',
      narrativeEs:
        'Un globo meteorológico de helio asciende hacia capas frías a 240 K mientras su volumen crece hasta 32 L, reduciendo drásticamente la presión interna. Observa el amplio espacio libre entre átomos livianos de helio y la baja lectura de presión.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 9 (Teoría cinético-molecular del helio)',
      params: { gas: 'HE', vol: 32.0, temp: 240, moles: 1.2 },
    }),
  ]),

  'chem-stoich': Object.freeze([
    freezeCase({
      id: 'stoich-methane-limiting-o2',
      moduleId: 'chem-stoich',
      shortLabelEs: 'Estufa: O2 limitante',
      titleEs: 'Combustión de metano con oxígeno insuficiente',
      narrativeEs:
        'Cada mol de metano exige dos moles de oxígeno para quemarse por completo; con proporciones 3 a 3, el oxígeno se agota primero y queda combustible sin reaccionar. Observa el reactivo limitante agotado y el exceso de metano sobrante.',
      bookSourceEs: 'Faraday, The Chemical History of a Candle; OpenStax Chemistry 2e, Cap. 4',
      params: { rxn: 'METANO', m1: 3.0, m2: 3.0 },
    }),
    freezeCase({
      id: 'stoich-haber-bosch-exact',
      moduleId: 'chem-stoich',
      shortLabelEs: 'Reactor Haber-Bosch 1:3',
      titleEs: 'Síntesis estequiométrica de amoníaco para fertilizantes',
      narrativeEs:
        'El proceso Haber-Bosch combina nitrógeno e hidrógeno en relación molar exacta 1 a 3 para maximizar la producción de amoníaco sin desperdicio de reactivos. Observa el balance perfecto entre los 2 moles de N2 y los 6 moles de H2.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 4 (Estequiometría de reacción y rendimiento)',
      params: { rxn: 'AMONIACO', m1: 2.0, m2: 6.0 },
    }),
  ]),

  'phys-waves': Object.freeze([
    freezeCase({
      id: 'waves-anc-destructive',
      moduleId: 'phys-waves',
      shortLabelEs: 'Cancelación activa ANC',
      titleEs: 'Interferencia destructiva en audífonos con cancelación de ruido',
      narrativeEs:
        'Los audífonos ANC emiten una onda invertida con desfase de pi radianes (3.14) para que sus valles anulen las crestas del ruido exterior. Observa en la superficie 3D las bandas nodales planas donde ambas ondas se cancelan.',
      bookSourceEs: 'OpenStax University Physics Vol. 2 y Feynman Vol. I (Interferencia destructiva)',
      params: { freq: 1.8, amp: 1.0, phase: 3.14, sep: 3.5 },
    }),
    freezeCase({
      id: 'waves-in-phase-constructive',
      moduleId: 'phys-waves',
      shortLabelEs: 'Supercresta en fase',
      titleEs: 'Refuerzo acústico por interferencia constructiva en fase',
      narrativeEs:
        'Cuando dos altavoces emiten sincronizados con desfase cero, sus frentes de onda se suman y duplican la amplitud en el eje central. Observa la línea de supercrestas brillantes donde la energía se concentra al máximo.',
      bookSourceEs: 'Feynman Vol. I, Cap. 28 (Superposición e interferencia constructiva)',
      params: { freq: 1.6, amp: 1.1, phase: 0, sep: 3.0 },
    }),
  ]),

  'phys-kepler': Object.freeze([
    freezeCase({
      id: 'kepler-leo-circular-orbit',
      moduleId: 'phys-kepler',
      shortLabelEs: 'Órbita circular LEO',
      titleEs: 'Satélite estable en órbita terrestre baja (LEO)',
      narrativeEs:
        'Con la velocidad tangencial justa, la atracción gravitatoria curva continuamente la trayectoria del satélite sin dejarlo caer ni escapar. Observa la trayectoria casi circular con rapidez orbital constante en todo el recorrido.',
      bookSourceEs: 'OpenStax Astronomy 2e, Cap. 3 (Órbitas de satélites y leyes de Kepler)',
      params: { gm: 36, v0: 2.45 },
    }),
    freezeCase({
      id: 'kepler-interplanetary-escape',
      moduleId: 'phys-kepler',
      shortLabelEs: 'Velocidad de escape',
      titleEs: 'Maniobra de inyección para escape interplanetario',
      narrativeEs:
        'Al superar la velocidad de escape, la energía cinética vence al pozo gravitatorio y la sonda abandona el planeta rumbo al espacio profundo. Observa la trayectoria abierta hiperbólica que ya no regresa a cerrarse en elipse.',
      bookSourceEs: 'OpenStax Astronomy 2e, Cap. 3 (Velocidad de escape y trayectorias abiertas)',
      params: { gm: 30, v0: 3.65 },
    }),
  ]),

  'phys-projectile': Object.freeze([
    freezeCase({
      id: 'proj-earth-optimal-45',
      moduleId: 'phys-projectile',
      shortLabelEs: 'Tierra: alcance óptimo 45°',
      titleEs: 'Lanzamiento parabólico de máximo alcance en la Tierra',
      narrativeEs:
        'Sin resistencia del aire, lanzar a 45 grados equilibra tiempo de vuelo y velocidad horizontal para lograr la mayor distancia posible sobre suelo plano. Observa la parábola simétrica impactando exactamente el objetivo a 33 metros.',
      bookSourceEs: 'OpenStax High School Physics, Cap. 5 (Movimiento de proyectiles en 2D)',
      params: { world: 'TIERRA', v0: 18, ang: 45, target: 33 },
    }),
    freezeCase({
      id: 'proj-lunar-low-gravity',
      moduleId: 'phys-projectile',
      shortLabelEs: 'Salto balístico lunar',
      titleEs: 'Trayectoria extendida bajo un sexto de la gravedad terrestre',
      narrativeEs:
        'En la Luna la gravedad es apenas 1.62 m/s2, por lo que un impulso moderado de 12 m/s recorre distancias enormes antes de tocar el regolito. Observa el vuelo lento y prolongado superando fácilmente los 40 metros de alcance.',
      bookSourceEs: 'OpenStax High School Physics, Cap. 5 (Gravedad lunar y cinemática)',
      params: { world: 'LUNA', v0: 12, ang: 35, target: 42 },
    }),
  ]),

  'phys-optics': Object.freeze([
    freezeCase({
      id: 'optics-fiber-tir-glass',
      moduleId: 'phys-optics',
      shortLabelEs: 'Fibra óptica (RIT 52°)',
      titleEs: 'Confinamiento de luz por reflexión interna total en vidrio',
      narrativeEs:
        'En los cables de fibra óptica, la luz viaja dentro del núcleo de vidrio incidiendo por encima del ángulo crítico para rebotar sin perder señal hacia el aire. Observa la desaparición del rayo refractado y el rebote total a 52 grados.',
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 1 (Reflexión interna total y fibra)',
      params: { m1: 'VIDRIO', m2: 'AIRE', ang: 52 },
    }),
    freezeCase({
      id: 'optics-diamond-brilliance',
      moduleId: 'phys-optics',
      shortLabelEs: 'Brillo en diamante 30°',
      titleEs: 'Luz atrapada por el diminuto ángulo crítico del diamante',
      narrativeEs:
        'El altísimo índice de refracción del diamante reduce su ángulo crítico a unos 24.4 grados, atrapando la luz incluso a 30 grados para devolver destellos intensos. Observa el rayo reflejado por completo dentro de la gema.',
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 1 (Índice de refracción del diamante)',
      params: { m1: 'DIAMANTE', m2: 'AIRE', ang: 30 },
    }),
  ]),

  'phys-circuits': Object.freeze([
    freezeCase({
      id: 'circ-home-parallel-grid',
      moduleId: 'phys-circuits',
      shortLabelEs: 'Red hogar en paralelo',
      titleEs: 'Distribución doméstica estable con ramas independientes',
      narrativeEs:
        'Los enchufes de una vivienda se conectan en paralelo para que cada equipo reciba el mismo voltaje sin depender de si otro está encendido. Observa la corriente total segura de 3 A repartida entre ambas resistencias activas.',
      bookSourceEs: 'OpenStax University Physics Vol. 2, Cap. 10 (Circuitos domésticos en paralelo)',
      params: { topo: 'paralelo', v: 12, r1: 6, r2: 12, sw: true },
    }),
    freezeCase({
      id: 'circ-breaker-overload-8a',
      moduleId: 'phys-circuits',
      shortLabelEs: 'Breaker: sobrecarga >8 A',
      titleEs: 'Disparo de protección al conectar cargas pesadas en paralelo',
      narrativeEs:
        'Conectar aparatos de baja resistencia al mismo circuito paralelo eleva la corriente total a 9 A y supera el umbral térmico de un fusible de 8 A. Observa la sobrecarga de corriente que dispara la protección para evitar incendios.',
      bookSourceEs: 'OpenStax University Physics Vol. 2, Cap. 10 (Fusibles y seguridad eléctrica)',
      params: { topo: 'paralelo', v: 24, r1: 4, r2: 8, sw: true },
    }),
  ]),

  'bio-mendel': Object.freeze([
    freezeCase({
      id: 'mendel-abo-parents-o-child',
      moduleId: 'bio-mendel',
      shortLabelEs: 'Padres A y B -> hijo O',
      titleEs: 'Padres heterocigotos A y B con hijo Grupo O',
      narrativeEs:
        'Dos padres con tipo sanguíneo A (IAi) y B (IBi) portan cada uno un alelo recesivo i, lo que genera 25% de probabilidad de tener un bebé Grupo O (ii), donante universal de eritrocitos. Observa en el cuadro de Punnett cómo los cuatro fenotipos ABO emergen en proporción 1:1:1:1.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 12 (Codominancia y alelos múltiples ABO)',
      params: { trait: 'SANGRE_ABO', p1: 'IAi', p2: 'IBi' },
    }),
    freezeCase({
      id: 'mendel-xlinked-colorblindness',
      moduleId: 'bio-mendel',
      shortLabelEs: 'Daltonismo ligado al X',
      titleEs: 'Herencia ligada al cromosoma X en madre portadora',
      narrativeEs:
        'Cuando una madre portadora sana (XDXd) y un padre con visión normal (XDY) tienen hijos, 50% de los varones heredan el alelo recesivo y presentan daltonismo (XdY), mientras 0% de las hijas resultan daltónicas. Observa cómo la hemicigosis masculina en el cromosoma X explica la asimetría entre sexos.',
      bookSourceEs: 'OpenStax Biology 2e, Cap. 12 (Herencia ligada al sexo y cromosoma X)',
      params: { trait: 'DALTONISMO_X', p1: 'XDXd', p2: 'XDY' },
    }),
  ]),

  'chem-atomic': Object.freeze([
    freezeCase({
      id: 'atomic-copper-emerald-flame',
      moduleId: 'chem-atomic',
      shortLabelEs: 'Llama esmeralda del Cobre',
      titleEs: 'Emisión verde esmeralda del cobre excitado a 515 nm',
      narrativeEs:
        'Al calentar sales de cobre en un ensayo a la llama o en fuegos artificiales, sus electrones saltan a niveles superiores y al decaer emiten fotones cerca de 515 nm en verde esmeralda. Observa la transición cuántica discreta y el espectro característico del cobre.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 6 (Modelo de Bohr y espectros de emisión atómica)',
      params: { elem: 'Cu', excited: true, charge: 0 },
    }),
    freezeCase({
      id: 'atomic-sodium-cation-octet',
      moduleId: 'chem-atomic',
      shortLabelEs: 'Catión Sodio Na+ octeto',
      titleEs: 'Formación del catión Na+ con configuración estable de neón',
      narrativeEs:
        'El átomo de sodio cede su único electrón de valencia 3s1 para convertirse en el catión Na+ con capas completas [2, 8] idénticas al gas noble neón. Observa la contracción del radio iónico que sustenta la estabilidad de la sal de mesa y el impulso nervioso.',
      bookSourceEs: 'OpenStax Chemistry 2e, Cap. 6 y 7 (Configuración electrónica y regla del octeto)',
      params: { elem: 'Na', excited: false, charge: 1 },
    }),
  ]),

  'phys-energy': Object.freeze([
    freezeCase({
      id: 'energy-ideal-spring-no-friction',
      moduleId: 'phys-energy',
      shortLabelEs: 'Resorte ideal sin roce',
      titleEs: 'Conservación perpetua de energía mecánica en resorte ideal',
      narrativeEs:
        'Sin amortiguamiento ni fricción, un oscilador masa-resorte intercambia de forma continua energía cinética (Ek) y energía potencial elástica (Ep) manteniendo constante su suma total. Observa las barras de energía alternando en contrafase mientras la energía mecánica total permanece inmóvil.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 8 y 15 (Conservación de energía y MAS)',
      params: { sys: 'spring', mass: 1.5, k: 30, len: 1.5, damp: 0, world: 'TIERRA' },
    }),
    freezeCase({
      id: 'energy-lunar-slow-pendulum',
      moduleId: 'phys-energy',
      shortLabelEs: 'Péndulo lento en la Luna',
      titleEs: 'Oscilación prolongada de un péndulo bajo gravedad lunar',
      narrativeEs:
        'En la Luna la gravedad desciende a 1.62 m/s2, lo que multiplica el período del péndulo aproximadamente por 2.46 respecto a la Tierra mientras el amortiguamiento suave disipa energía poco a poco. Observa el vaivén pausado y la caída gradual de la energía mecánica total.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 15 (Péndulo simple y amortiguamiento)',
      params: { sys: 'pendulum', mass: 2.0, k: 25, len: 1.8, damp: 0.04, world: 'LUNA' },
    }),
  ]),
});

const CASES_BY_ID = Object.freeze(
  Object.values(BOOK_CASES)
    .flat()
    .reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, Object.create(null)),
);

/**
 * Devuelve el arreglo congelado de 2 casos reales para el modulo dado, o [].
 * @param {string} moduleId
 * @returns {readonly object[]}
 */
export function getBookCasesForModule(moduleId) {
  if (typeof moduleId !== 'string') return EMPTY_CASES;
  return Object.prototype.hasOwnProperty.call(BOOK_CASES, moduleId)
    ? BOOK_CASES[moduleId]
    : EMPTY_CASES;
}

/**
 * Busca un caso real por su identificador unico, o devuelve null si no existe.
 * @param {string} caseId
 * @returns {object|null}
 */
export function findBookCaseById(caseId) {
  if (typeof caseId !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(CASES_BY_ID, caseId)
    ? CASES_BY_ID[caseId]
    : null;
}
