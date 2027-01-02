/**
 * @fileoverview Puentes conceptuales interdisciplinarios (Biologia + Quimica + Fisica)
 * y glosario cientifico conectado para los 18 modulos de open-science-3d-lab.
 * ES module puro, 0 dependencias externas y sin rayas largas.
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

function normalizeSearchText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Puentes conceptuales que conectan cada uno de los 18 modulos con un modulo
 * de otra disciplina cientifica (bio != chem != phys).
 */
export const CONCEPT_BRIDGES = deepFreeze({
  'bio-dna': {
    moduleId: 'bio-dna',
    connectedModuleId: 'chem-vsepr',
    connectedLabelEs: '2A Geometria VSEPR',
    bridgeTitleEs: 'La doble helice existe gracias a la geometria molecular y los puentes de hidrogeno',
    bridgeInsightEs:
      'Las bases A-T y C-G encajan con precision porque sus enlaces covalentes polares adoptan angulos VSEPR exactos que orientan los puentes de hidrogeno. Si cambia la geometria de una base por una mutacion quimica, la polimerasa detecta el desajuste espacial.',
    bookSourceEs: 'OpenStax Concepts of Biology + OpenStax Chemistry: Atoms First 2e',
  },
  'bio-neuron': {
    moduleId: 'bio-neuron',
    connectedModuleId: 'phys-circuits',
    connectedLabelEs: '3E Circuitos de Ohm',
    bridgeTitleEs: 'Tu neurona es un circuito electrico con resistencia y voltaje',
    bridgeInsightEs:
      'La membrana del axon actua como un circuito donde los canales ionicos son resistencias variables y la diferencia de carga (-70 mV a +40 mV) funciona como una bateria. La vaina de mielina aumenta la resistencia lateral de fuga para que la corriente viaje mas rapido.',
    bookSourceEs: 'OpenStax Anatomy & Physiology 2e + OpenStax University Physics Vol. 2',
  },
  'bio-microscopy': {
    moduleId: 'bio-microscopy',
    connectedModuleId: 'phys-optics',
    connectedLabelEs: '3D Optica y Snell',
    bridgeTitleEs: 'El aceite de inmersion 100x usa la Ley de Snell para rescatar luz perdida',
    bridgeInsightEs:
      'Entre el cubreobjetos de vidrio (n = 1.52) y el aire (n = 1.00), muchos rayos se refractan o sufren reflexion interna total antes de entrar al lente. El aceite de inmersion iguala el indice de refraccion del vidrio, eleva la apertura numerica a 1.40 y revela organulos diminutos.',
    bookSourceEs: 'OpenStax Microbiology + OpenStax University Physics Vol. 3',
  },
  'bio-cell': {
    moduleId: 'bio-cell',
    connectedModuleId: 'chem-stoich',
    connectedLabelEs: '2E Estequiometria',
    bridgeTitleEs: 'Dividir una celula exige un presupuesto estequiometrico exacto de ATP y fosfolipidos',
    bridgeInsightEs:
      'Antes de entrar en mitosis, la celula debe duplicar su ADN y sintetizar suficiente membrana plasmatica consumiendo glucosa y oxigeno en proporciones molares fijas. Si falta un nutriente esencial, actua como reactivo limitante y detiene el ciclo celular en el punto de control.',
    bookSourceEs: 'OpenStax Biology 2e + OpenStax Chemistry 2e',
  },
  'bio-osmosis': {
    moduleId: 'bio-osmosis',
    connectedModuleId: 'chem-gas',
    connectedLabelEs: '2D Gases Ideales',
    bridgeTitleEs: 'La presion osmotica obedece la misma matematica que los gases ideales',
    bridgeInsightEs:
      'La ecuacion de van t Hoff (Pi = i M R T) tiene la misma estructura que P V = n R T porque las particulas disueltas en agua generan un empuje termico proporcional a su concentracion y temperatura en Kelvin. Por eso un globulo rojo se hincha o se arruga al cambiar la osmolaridad.',
    bookSourceEs: 'OpenStax Biology 2e + OpenStax Chemistry: Atoms First 2e',
  },
  'chem-vsepr': {
    moduleId: 'chem-vsepr',
    connectedModuleId: 'bio-dna',
    connectedLabelEs: '1A ADN y ARNm',
    bridgeTitleEs: 'Los angulos VSEPR deciden que moleculas pueden leer tu codigo genetico',
    bridgeInsightEs:
      'El agua doblada a 104.5 grados es altamente polar y rodea el esqueleto fosfato del ADN estabilizando la doble helice. Al mismo tiempo, la forma tridimensional de cada nucleotido determina que codon de ARNm se acopla sin errores durante la transcripcion.',
    bookSourceEs: 'OpenStax Chemistry: Atoms First 2e + OpenStax Concepts of Biology',
  },
  'chem-kinetics': {
    moduleId: 'chem-kinetics',
    connectedModuleId: 'bio-neuron',
    connectedLabelEs: '1B Neurona y Sinapsis',
    bridgeTitleEs: 'Sin catalisis enzimatica, una sinapsis tardaria horas en reciclar neurotransmisores',
    bridgeInsightEs:
      'En la hendidura sinaptica, enzimas como la acetilcolinesterasa reducen la energia de activacion (Ea) para degradar miles de moleculas por segundo. Gracias a esta catalisis biologica, la neurona puede reiniciarse en milisegundos y disparar el siguiente impulso.',
    bookSourceEs: 'OpenStax Chemistry: Atoms First 2e + OpenStax Anatomy & Physiology 2e',
  },
  'chem-ph': {
    moduleId: 'chem-ph',
    connectedModuleId: 'bio-osmosis',
    connectedLabelEs: '1E Osmosis y Tonicidad',
    bridgeTitleEs: 'La sangre protege tus celulas controlando pH y tonicidad a la vez',
    bridgeInsightEs:
      'Un cambio pequeno en el pH sanguineo (fuera de 7.35 a 7.45) altera la carga electrica de las proteinas de membrana y perturba el equilibrio de iones como Na+ y H+. Mantener amortiguadores quimicos estables evita que las celulas pierdan su balance osmotico.',
    bookSourceEs: 'OpenStax Chemistry 2e + OpenStax Anatomy & Physiology 2e',
  },
  'chem-gas': {
    moduleId: 'chem-gas',
    connectedModuleId: 'phys-projectile',
    connectedLabelEs: '3C Movimiento Parabolico',
    bridgeTitleEs: 'La expansion de un gas ideal impulsa la velocidad inicial de un proyectil',
    bridgeInsightEs:
      'Al aumentar la temperatura o la cantidad de moles gaseosos en una camara cerrada, la presion P = n R T / V ejerce una fuerza neta sobre el objeto antes de despegar. Esa rapidez inicial v0 determina el alcance horizontal y la altura maxima de su parabola.',
    bookSourceEs: 'OpenStax Chemistry: Atoms First 2e + OpenStax University Physics Vol. 1',
  },
  'chem-stoich': {
    moduleId: 'chem-stoich',
    connectedModuleId: 'bio-cell',
    connectedLabelEs: '1D Mitosis y Celula',
    bridgeTitleEs: 'La respiracion celular es una ecuacion balanceada que alimenta cada division',
    bridgeInsightEs:
      'Por cada mol de glucosa (C6H12O6) que reacciona con 6 moles de O2 se producen exactamente 6 moles de CO2, 6 moles de H2O y energia en forma de ATP. Ese balance molar sostiene el ensamblaje del huso mitotico cuando la celula separa sus cromosomas.',
    bookSourceEs: 'OpenStax Chemistry 2e + OpenStax Concepts of Biology',
  },
  'phys-waves': {
    moduleId: 'phys-waves',
    connectedModuleId: 'bio-microscopy',
    connectedLabelEs: '1C Microscopia 100x',
    bridgeTitleEs: 'La longitud de onda de la luz pone un techo fisico a lo que ve un microscopio',
    bridgeInsightEs:
      'Como la luz es una onda que sufre difraccion e interferencia, el limite de resolucion d = 0.61 lambda / NA impide distinguir detalles mucho menores que media longitud de onda. Por eso la fluorescencia con luz azul o violeta ofrece imagenes celulares mas nitidas que la luz roja.',
    bookSourceEs: 'OpenStax University Physics Vol. 1 + OpenStax Microbiology',
  },
  'phys-kepler': {
    moduleId: 'phys-kepler',
    connectedModuleId: 'chem-gas',
    connectedLabelEs: '2D Gases Ideales',
    bridgeTitleEs: 'Por que la Tierra retiene N2 pero pierde Helio al espacio',
    bridgeInsightEs:
      'La gravedad planetaria fija una velocidad de escape v_esc, mientras la temperatura fija la rapidez cuadratica media v_rms de cada gas segun su masa molar. El helio es tan liviano que una fraccion importante de sus atomos supera el umbral de escape, mientras el nitrogeno (N2) permanece ligado a la atmosfera.',
    bookSourceEs: 'Feynman Lectures Vol. I + OpenStax Chemistry: Atoms First 2e',
  },
  'phys-projectile': {
    moduleId: 'phys-projectile',
    connectedModuleId: 'chem-stoich',
    connectedLabelEs: '2E Estequiometria',
    bridgeTitleEs: 'La trayectoria de un cohete nace en la proporcion exacta de combustible y oxidante',
    bridgeInsightEs:
      'La estequiometria de combustion define cuantos moles de gas caliente se expulsan por segundo y que reactivo se agota primero. Optimizar esa mezcla maximiza el impulso inicial y extiende el alcance parabolico del vehiculo.',
    bookSourceEs: 'Serway & Jewett Fisica para Ciencias e Ingenieria + OpenStax Chemistry 2e',
  },
  'phys-optics': {
    moduleId: 'phys-optics',
    connectedModuleId: 'bio-microscopy',
    connectedLabelEs: '1C Microscopia 100x',
    bridgeTitleEs: 'Tu ojo y el microscopio optico obedecen la misma ley de refraccion',
    bridgeInsightEs:
      'La cornea y el cristalino desvian la luz hacia la retina aplicando la Ley de Snell, del mismo modo que las lentes objetivo concentran los rayos provenientes de una muestra teñida. Controlar el indice de refraccion en cada interfaz elimina aberraciones y permite enfocar celulas vivas.',
    bookSourceEs: 'OpenStax University Physics Vol. 3 + OpenStax Biology 2e',
  },
  'phys-circuits': {
    moduleId: 'phys-circuits',
    connectedModuleId: 'bio-neuron',
    connectedLabelEs: '1B Neurona y Sinapsis',
    bridgeTitleEs: 'La Ley de Ohm tambien gobierna las corrientes ionicas en el cerebro',
    bridgeInsightEs:
      'En un axon biologico la corriente ionica cumple I = Delta V / R igual que en un circuito de laboratorio, aunque los portadores de carga son iones Na+ y K+ en lugar de electrones en cobre. Reducir la resistencia axial o aislar la membrana acelera la transmision de informacion.',
    bookSourceEs: 'OpenStax University Physics Vol. 2 + OpenStax Anatomy & Physiology 2e',
  },
  'bio-mendel': {
    moduleId: 'bio-mendel',
    connectedModuleId: 'chem-atomic',
    connectedLabelEs: '2F Atomo y Orbitales',
    bridgeTitleEs: 'Los grupos sanguineos ABO nacen de la estructura quimica que ensambla cada enzima',
    bridgeInsightEs:
      'Cada alelo IA o IB codifica una enzima glucosiltransferasa con una configuracion electronica y espacial distinta en su sitio activo, capaz de unir azucares especificos (antigenos A o B) sobre la membrana de los globulos rojos. El alelo recesivo i produce una enzima inactiva y deja la membrana sin esos antigenos quimicos.',
    bookSourceEs: 'OpenStax Biology 2e + OpenStax Chemistry: Atoms First 2e',
  },
  'chem-atomic': {
    moduleId: 'chem-atomic',
    connectedModuleId: 'bio-microscopy',
    connectedLabelEs: '1C Microscopia 100x',
    bridgeTitleEs: 'Los mismos saltos cuanticos de los fuegos artificiales iluminan celulas con GFP y DAPI',
    bridgeInsightEs:
      'Cuando un electron absorbe energia y regresa a un nivel inferior emite un foton de longitud de onda exacta, tanto en la llama verde del cobre o amarilla del sodio como en los fluoroforos GFP y DAPI usados en microscopia de fluorescencia. Esa emision cuantica permite distinguir organulos vivos con precision nanometrica.',
    bookSourceEs: 'OpenStax Chemistry 2e + OpenStax Biology 2e',
  },
  'phys-energy': {
    moduleId: 'phys-energy',
    connectedModuleId: 'chem-vsepr',
    connectedLabelEs: '2A Geometria VSEPR',
    bridgeTitleEs: 'Cada enlace covalente vibra como un resorte microscopico de Hooke',
    bridgeInsightEs:
      'Entre dos atomos enlazados la energia potencial cerca del equilibrio se comporta como un resorte armonico (E_vib), cuya amplitud crece al aumentar la temperatura en Kelvin. Cuando la frecuencia de esa vibracion coincide con la radiacion infrarroja, moleculas como el CO2 absorben energia y calientan la atmosfera.',
    bookSourceEs: 'OpenStax University Physics Vol. 1 + OpenStax Chemistry 2e',
  },
});

/**
 * Glosario cientifico congelado con 36 terminos fundamentales:
 * 12 de Biologia, 12 de Quimica y 12 de Fisica (2 exactos por cada uno de los 18 modulos).
 */
export const SCIENCE_GLOSSARY = deepFreeze([
  // 1A bio-dna
  {
    termId: 'bio-codon',
    termEs: 'Codon',
    discipline: 'bio',
    moduleId: 'bio-dna',
    plainDefinitionEs:
      'Secuencia de tres nucleotidos consecutivos en el ARNm que especifica un aminoacido concreto o una senal de parada durante la sintesis de proteinas.',
    siUnitOrSymbol: '3 nt (tripleta)',
  },
  {
    termId: 'bio-transcription',
    termEs: 'Transcripcion genetica',
    discipline: 'bio',
    moduleId: 'bio-dna',
    plainDefinitionEs:
      'Proceso mediante el cual la enzima ARN polimerasa copia un segmento de ADN en una hebra complementaria de ARNm, sustituyendo timina (T) por uracilo (U).',
    siUnitOrSymbol: 'ADN -> ARNm',
  },

  // 1B bio-neuron
  {
    termId: 'bio-action-potential',
    termEs: 'Potencial de accion',
    discipline: 'bio',
    moduleId: 'bio-neuron',
    plainDefinitionEs:
      'Cambio rapido y transitorio del voltaje de membrana neuronal, desde el reposo (-70 mV) por encima del umbral (-55 mV) hasta el pico positivo (+40 mV).',
    siUnitOrSymbol: 'mV',
  },
  {
    termId: 'bio-saltatory-conduction',
    termEs: 'Conduccion saltatoria',
    discipline: 'bio',
    moduleId: 'bio-neuron',
    plainDefinitionEs:
      'Propagacion acelerada del impulso nervioso en axones mielinizados donde el potencial de accion se regenera unicamente en los nodos de Ranvier.',
    siUnitOrSymbol: 'm/s',
  },

  // 1C bio-microscopy
  {
    termId: 'bio-numerical-aperture',
    termEs: 'Apertura numerica',
    discipline: 'bio',
    moduleId: 'bio-microscopy',
    plainDefinitionEs:
      'Numero adimensional que mide la capacidad de un objetivo de microscopio para captar luz y resolver detalles finos en funcion del indice de refraccion y el angulo de cono.',
    siUnitOrSymbol: 'NA = n * sin(theta)',
  },
  {
    termId: 'bio-resolution-limit',
    termEs: 'Limite de resolucion',
    discipline: 'bio',
    moduleId: 'bio-microscopy',
    plainDefinitionEs:
      'Distancia minima entre dos puntos cercanos que un sistema optico puede distinguir como objetos separados, dada por el criterio de Abbe y Rayleigh.',
    siUnitOrSymbol: 'um / nm',
  },

  // 1D bio-cell
  {
    termId: 'bio-mitosis',
    termEs: 'Mitosis',
    discipline: 'bio',
    moduleId: 'bio-cell',
    plainDefinitionEs:
      'Division nuclear ordenada en profase, metafase, anafase y telofase que reparte copias identicas de los cromosomas a dos nucleos hijos.',
    siUnitOrSymbol: '2n -> 2 x 2n',
  },
  {
    termId: 'bio-cytokinesis',
    termEs: 'Citocinesis',
    discipline: 'bio',
    moduleId: 'bio-cell',
    plainDefinitionEs:
      'Division fisica del citoplasma al final de la mitosis que separa la celula madre en dos celulas hijas independientes mediante anillo contractil o placa celular.',
    siUnitOrSymbol: '2 celulas hijas',
  },

  // 1E bio-osmosis
  {
    termId: 'bio-osmotic-pressure',
    termEs: 'Presion osmotica',
    discipline: 'bio',
    moduleId: 'bio-osmosis',
    plainDefinitionEs:
      'Presion hidrostatica minima necesaria para detener el flujo neto de agua a traves de una membrana semipermeable hacia una disolucion mas concentrada.',
    siUnitOrSymbol: 'Pa (Pi)',
  },
  {
    termId: 'bio-tonicity',
    termEs: 'Tonicidad',
    discipline: 'bio',
    moduleId: 'bio-osmosis',
    plainDefinitionEs:
      'Capacidad de una solucion externa (hipotonica, isotonica o hipertonica) para hacer que una celula gane, mantenga o pierda volumen de agua por osmosis.',
    siUnitOrSymbol: 'Osm/L',
  },

  // 2A chem-vsepr
  {
    termId: 'chem-vsepr-geometry',
    termEs: 'Geometria VSEPR',
    discipline: 'chem',
    moduleId: 'chem-vsepr',
    plainDefinitionEs:
      'Modelo que predice la forma tridimensional de una molecula minimizando la repulsion electrostatica entre pares de electrones enlazantes y pares solitarios.',
    siUnitOrSymbol: 'grados (deg)',
  },
  {
    termId: 'chem-dipole-moment',
    termEs: 'Momento dipolar',
    discipline: 'chem',
    moduleId: 'chem-vsepr',
    plainDefinitionEs:
      'Magnitud vectorial que cuantifica la separacion neta de cargas parciales en una molecula polar; resulta cero cuando enlaces polares se cancelan por simetria.',
    siUnitOrSymbol: 'D (Debye) / C*m',
  },

  // 2B chem-kinetics
  {
    termId: 'chem-activation-energy',
    termEs: 'Energia de activacion',
    discipline: 'chem',
    moduleId: 'chem-kinetics',
    plainDefinitionEs:
      'Barrera energetica minima que deben superar las moleculas al colisionar con orientacion adecuada para transformarse de reactivos en productos.',
    siUnitOrSymbol: 'kJ/mol (Ea)',
  },
  {
    termId: 'chem-catalyst',
    termEs: 'Catalizador',
    discipline: 'chem',
    moduleId: 'chem-kinetics',
    plainDefinitionEs:
      'Sustancia que acelera una reaccion quimica ofreciendo un mecanismo alternativo de menor energia de activacion sin consumirse al final del proceso.',
    siUnitOrSymbol: 'Ea reducido',
  },

  // 2C chem-ph
  {
    termId: 'chem-ph-scale',
    termEs: 'Escala de pH',
    discipline: 'chem',
    moduleId: 'chem-ph',
    plainDefinitionEs:
      'Medida logaritmica de la acidez o basicidad de una disolucion acuosa basada en la concentracion molar de iones hidrogeno; cada unidad cambia la acidez por un factor de 10.',
    siUnitOrSymbol: 'pH = -log10[H+]',
  },
  {
    termId: 'chem-equivalence-point',
    termEs: 'Punto de equivalencia',
    discipline: 'chem',
    moduleId: 'chem-ph',
    plainDefinitionEs:
      'Instante de una titulacion acido-base en el que los moles de titulante anadido neutralizan exactamente a los moles de analito presentes inicialmente.',
    siUnitOrSymbol: 'mol/L (M)',
  },

  // 2D chem-gas
  {
    termId: 'chem-ideal-gas-law',
    termEs: 'Ley de los gases ideales',
    discipline: 'chem',
    moduleId: 'chem-gas',
    plainDefinitionEs:
      'Ecuacion de estado que relaciona presion, volumen, cantidad de sustancia y temperatura absoluta de un gas diluido mediante la constante universal R.',
    siUnitOrSymbol: 'PV = nRT (Pa, m^3, mol, K)',
  },
  {
    termId: 'chem-rms-speed',
    termEs: 'Rapidez cuadratica media',
    discipline: 'chem',
    moduleId: 'chem-gas',
    plainDefinitionEs:
      'Medida de la rapidez tipica de las moleculas de un gas que aumenta con la raiz de la temperatura absoluta y disminuye con la raiz de su masa molar.',
    siUnitOrSymbol: 'm/s (v_rms)',
  },

  // 2E chem-stoich
  {
    termId: 'chem-mole',
    termEs: 'Mol',
    discipline: 'chem',
    moduleId: 'chem-stoich',
    plainDefinitionEs:
      'Unidad del Sistema Internacional para cantidad de sustancia equivalente exactamente a 6.02214076 x 10^23 entidades elementales como atomos o moleculas.',
    siUnitOrSymbol: 'mol (N_A)',
  },
  {
    termId: 'chem-limiting-reagent',
    termEs: 'Reactivo limitante',
    discipline: 'chem',
    moduleId: 'chem-stoich',
    plainDefinitionEs:
      'Reactivo que se consume primero por completo en una reaccion quimica y determina la cantidad maxima teorica de producto que puede formarse.',
    siUnitOrSymbol: 'mol / g',
  },

  // 3A phys-waves
  {
    termId: 'phys-wavelength',
    termEs: 'Longitud de onda',
    discipline: 'phys',
    moduleId: 'phys-waves',
    plainDefinitionEs:
      'Distancia espacial entre dos crestas consecutivas o dos puntos en la misma fase de una onda periodica; satisface la relacion v = lambda * f.',
    siUnitOrSymbol: 'm (lambda)',
  },
  {
    termId: 'phys-interference',
    termEs: 'Interferencia de ondas',
    discipline: 'phys',
    moduleId: 'phys-waves',
    plainDefinitionEs:
      'Superposicion de dos o mas ondas que se refuerzan en interferencia constructiva o se cancelan en interferencia destructiva segun su diferencia de fase.',
    siUnitOrSymbol: 'rad (Delta phi)',
  },

  // 3B phys-kepler
  {
    termId: 'phys-eccentricity',
    termEs: 'Excentricidad orbital',
    discipline: 'phys',
    moduleId: 'phys-kepler',
    plainDefinitionEs:
      'Parametro adimensional que describe cuanto se aparta una orbita de un circulo perfecto (e = 0): elipse cerrada si 0 < e < 1, parabola si e = 1 e hiperbola si e > 1.',
    siUnitOrSymbol: 'e (adimensional)',
  },
  {
    termId: 'phys-escape-velocity',
    termEs: 'Velocidad de escape',
    discipline: 'phys',
    moduleId: 'phys-kepler',
    plainDefinitionEs:
      'Rapidez minima que necesita un cuerpo sin propulsion adicional para vencer por completo la atraccion gravitacional de un planeta o estrella.',
    siUnitOrSymbol: 'm/s (v_esc)',
  },

  // 3C phys-projectile
  {
    termId: 'phys-parabolic-trajectory',
    termEs: 'Trayectoria parabolica',
    discipline: 'phys',
    moduleId: 'phys-projectile',
    plainDefinitionEs:
      'Curva descrita por un proyectil bajo gravedad uniforme sin resistencia del aire, resultado de combinar velocidad horizontal constante con aceleracion vertical constante.',
    siUnitOrSymbol: 'm (x, y)',
  },
  {
    termId: 'phys-horizontal-range',
    termEs: 'Alcance horizontal',
    discipline: 'phys',
    moduleId: 'phys-projectile',
    plainDefinitionEs:
      'Distancia horizontal total recorrida por un proyectil desde el lanzamiento hasta regresar al mismo nivel de altura; es maximo a 45 grados en vacio.',
    siUnitOrSymbol: 'm (R)',
  },

  // 3D phys-optics
  {
    termId: 'phys-refractive-index',
    termEs: 'Indice de refraccion',
    discipline: 'phys',
    moduleId: 'phys-optics',
    plainDefinitionEs:
      'Cociente entre la rapidez de la luz en el vacio y su rapidez dentro de un medio transparente; indica cuanto se frena y desvia un rayo de luz.',
    siUnitOrSymbol: 'n = c / v',
  },
  {
    termId: 'phys-snell-law',
    termEs: 'Ley de Snell',
    discipline: 'phys',
    moduleId: 'phys-optics',
    plainDefinitionEs:
      'Relacion matematica que predice el angulo de refraccion de un rayo al cruzar la frontera entre dos medios con distintos indices de refraccion.',
    siUnitOrSymbol: 'n1*sin(theta1) = n2*sin(theta2)',
  },

  // 3E phys-circuits
  {
    termId: 'phys-ohm-law',
    termEs: 'Ley de Ohm',
    discipline: 'phys',
    moduleId: 'phys-circuits',
    plainDefinitionEs:
      'Relacion lineal que establece que la diferencia de potencial en un conductor ohmico es proporcional a la corriente electrica y a su resistencia.',
    siUnitOrSymbol: 'V = I * R (V, A, Ohm)',
  },
  {
    termId: 'phys-electric-power',
    termEs: 'Potencia electrica',
    discipline: 'phys',
    moduleId: 'phys-circuits',
    plainDefinitionEs:
      'Tasa a la cual un componente de un circuito transfiere o disipa energia electrica por unidad de tiempo, calculada como P = V * I.',
    siUnitOrSymbol: 'W (J/s)',
  },

  // 1F bio-mendel
  {
    termId: 'bio-allele',
    termEs: 'Alelo',
    discipline: 'bio',
    moduleId: 'bio-mendel',
    plainDefinitionEs:
      'Cada una de las variantes alternativas de un mismo gen que ocupan la misma posicion en cromosomas homologos y pueden producir fenotipos dominantes, recesivos o codominantes.',
    siUnitOrSymbol: 'A / a / IA / IB / i',
  },
  {
    termId: 'bio-punnett-square',
    termEs: 'Cuadro de Punnett',
    discipline: 'bio',
    moduleId: 'bio-mendel',
    plainDefinitionEs:
      'Tabla combinatoria que cruza los gametos posibles de dos progenitores para calcular las probabilidades teoricas de cada genotipo y fenotipo en la descendencia.',
    siUnitOrSymbol: 'proporcion (1:2:1, 3:1)',
  },

  // 2F chem-atomic
  {
    termId: 'chem-electron-configuration',
    termEs: 'Configuracion electronica',
    discipline: 'chem',
    moduleId: 'chem-atomic',
    plainDefinitionEs:
      'Distribucion ordenada de los electrones de un atomo o ion en niveles y subniveles energeticos (s, p, d, f) que determina su valencia y reactividad quimica.',
    siUnitOrSymbol: '1s2 2s2 2p6 ...',
  },
  {
    termId: 'chem-quantum-transition',
    termEs: 'Salto cuantico',
    discipline: 'chem',
    moduleId: 'chem-atomic',
    plainDefinitionEs:
      'Transicion discreta de un electron entre dos niveles de energia permitidos en un atomo, absorbiendo o emitiendo un foton con energia exacta E = h * f.',
    siUnitOrSymbol: 'eV / nm (h*f)',
  },

  // 3F phys-energy
  {
    termId: 'phys-mechanical-energy',
    termEs: 'Energia mecanica',
    discipline: 'phys',
    moduleId: 'phys-energy',
    plainDefinitionEs:
      'Suma de la energia cinetica asociada al movimiento y la energia potencial elastica o gravitatoria de un sistema; se conserva constante cuando no actuan fuerzas disipativas.',
    siUnitOrSymbol: 'J (Em = Ek + Ep)',
  },
  {
    termId: 'phys-simple-harmonic-motion',
    termEs: 'Movimiento armonico simple',
    discipline: 'phys',
    moduleId: 'phys-energy',
    plainDefinitionEs:
      'Oscilacion periodica alrededor de una posicion de equilibrio producida por una fuerza restauradora proporcional al desplazamiento, como en un resorte ideal o pendulo de angulo pequeno.',
    siUnitOrSymbol: 'Hz / s (T, f)',
  },
]);

/**
 * Devuelve el puente conceptual interdisciplinario para un moduleId dado, o null si no existe.
 *
 * @param {string} moduleId
 * @returns {object | null}
 */
export function getConceptBridge(moduleId) {
  const key = String(moduleId ?? '');
  if (!Object.prototype.hasOwnProperty.call(CONCEPT_BRIDGES, key)) {
    return null;
  }
  return CONCEPT_BRIDGES[key];
}

/**
 * Devuelve los terminos del glosario asociados a un moduleId especifico.
 *
 * @param {string} moduleId
 * @returns {Array<object>}
 */
export function getGlossaryForModule(moduleId) {
  const key = String(moduleId ?? '');
  if (!key) return [];
  return SCIENCE_GLOSSARY.filter((entry) => entry.moduleId === key);
}

/**
 * Busca terminos en SCIENCE_GLOSSARY de forma insensible a mayusculas y acentos
 * sobre termEs y plainDefinitionEs.
 *
 * @param {string} [query='']
 * @returns {Array<object>}
 */
export function searchGlossaryTerms(query = '') {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return [...SCIENCE_GLOSSARY];
  }
  return SCIENCE_GLOSSARY.filter((entry) => {
    const haystackTerm = normalizeSearchText(entry.termEs);
    const haystackDef = normalizeSearchText(entry.plainDefinitionEs);
    return haystackTerm.includes(normalizedQuery) || haystackDef.includes(normalizedQuery);
  });
}
