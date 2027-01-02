/**
 * @fileoverview Experimentos caseros seguros y sin reactivos toxicos para los 18 modulos
 * de open-science-3d-lab (Biologia, Quimica y Fisica, Bachillerato 13-18 anos).
 * ES module puro, 0 dependencias externas y sin rayas largas.
 */

function freezeLab(entry) {
  return Object.freeze({
    moduleId: entry.moduleId,
    titleEs: entry.titleEs,
    durationMin: entry.durationMin,
    materialsEs: Object.freeze(entry.materialsEs.slice()),
    stepsEs: Object.freeze(entry.stepsEs.slice()),
    observationEs: entry.observationEs,
    safetyEs: entry.safetyEs,
    bookSourceEs: entry.bookSourceEs,
  });
}

export const HOME_LAB_EXPERIMENTS = Object.freeze({
  'bio-dna': freezeLab({
    moduleId: 'bio-dna',
    titleEs: 'Extraccion casera de ADN de fresa o cambur',
    durationMin: 15,
    materialsEs: [
      'Media fresa o un trozo de cambur maduro',
      'Agua, 1 cucharadita de sal y 1 cucharadita de jabon liquido',
      'Alcohol antiseptico frio (70%) en un vaso pequeño',
      'Bolsa hermetica y colador de cafe o tela fina',
    ],
    stepsEs: [
      'Tritura la fruta en la bolsa durante 2 minutos con 3 cucharadas de agua, la sal y el jabon liquido hasta obtener una papilla uniforme.',
      'Filtra el liquido con el colador dentro de un vaso transparente para retener la pulpa solida.',
      'Inclina el vaso y vierte despacio el alcohol frio por la pared para que forme una capa superior sin mezclarse.',
    ],
    observationEs:
      'En la interfaz entre el agua y el alcohol aparecen hebras blancas viscosas: es ADN precipitado. El jabon rompe las membranas lipidicas, la sal neutraliza las cargas negativas del esqueleto fosfato y el alcohol frio reduce su solubilidad.',
    safetyEs:
      'No ingieras la mezcla ni el alcohol antiseptico, y manten el alcohol lejos de llamas o estufas. Lavate las manos al terminar.',
    bookSourceEs: 'OpenStax Organic Chemistry y OpenStax Biology 2e (ADN y membranas celulares)',
  }),

  'bio-neuron': freezeLab({
    moduleId: 'bio-neuron',
    titleEs: 'Medicion del tiempo de reaccion con una regla',
    durationMin: 10,
    materialsEs: [
      'Regla escolar de 30 cm',
      'Cuaderno y lapiz para anotar distancias',
      'Un compañero o familiar que suelte la regla',
    ],
    stepsEs: [
      'Pide a tu compañero que sostenga la regla vertical por el extremo de 30 cm mientras colocas tus dedos pulgar e indice abiertos a la altura del 0 cm.',
      'Sin avisar el instante exacto, tu compañero suelta la regla y tu la atrapas lo mas rapido posible.',
      'Anota la distancia en centimetros caida en 5 intentos y repite la prueba usando tu mano no dominante.',
    ],
    observationEs:
      'La distancia media suele ser entre 12 y 22 cm, lo que equivale a unos 0.16 a 0.21 segundos usando t = sqrt(2d/g). Ese retraso refleja el viaje del impulso nervioso por axones desde el ojo hasta el cerebro y de vuelta a los musculos de la mano.',
    safetyEs:
      'Usa solo una regla plastica o de madera liviana y evita lanzarla cerca de los ojos de otras personas.',
    bookSourceEs: 'OpenStax Anatomy and Physiology 2e (Señalizacion neuronal y arcos reflejos)',
  }),

  'bio-microscopy': freezeLab({
    moduleId: 'bio-microscopy',
    titleEs: 'Lupa de gota de agua sobre la camara del celular',
    durationMin: 10,
    materialsEs: [
      'Telefono inteligente con camara trasera',
      'Una gota limpia de agua potable',
      'Tira pequeña de papel transparente (o cinta adhesiva clara)',
      'Hoja verde, tela tejida o granos de sal para observar',
    ],
    stepsEs: [
      'Coloca un trocito de cinta transparente seca sobre la lente de la camara para protegerla y deposita encima una gota minuscula de agua con un palillo limpio.',
      'Pon la hoja, la tela o los granos de sal sobre una mesa muy bien iluminada cerca de una ventana.',
      'Acerca con suavidad la camara a unos milimetros de la muestra sin mojarla y enfoca lentamente hasta ver la textura ampliada.',
    ],
    observationEs:
      'La gota curva actua como una lente convexa que refracta los rayos de luz y amplia las fibras de la tela o los cristales cubicos de sal. Cuanto mas curva y pequeña sea la gota, mayor sera el aumento optico.',
    safetyEs:
      'Usa una gota muy pequeña lejos de los puertos de carga del telefono y seca la cinta con cuidado al finalizar.',
    bookSourceEs: 'OpenStax High School Physics (Lentes delgadas) y OpenStax Microbiology',
  }),

  'bio-cell': freezeLab({
    moduleId: 'bio-cell',
    titleEs: 'Modelo de celula y prueba de enzima catalasa en papa',
    durationMin: 12,
    materialsEs: [
      'Dos trozos pequeños de papa cruda y un trozo de papa cocida',
      'Agua oxigenada farmaceutica (peroxido de hidrogeno al 3%)',
      'Tres vasos transparentes pequeños',
    ],
    stepsEs: [
      'Coloca un trozo de papa cruda entera en el primer vaso, otro triturado en el segundo y la papa cocida en el tercero.',
      'Agrega la misma cantidad pequeña de agua oxigenada (unos 2 cm) a cada vaso al mismo tiempo.',
      'Observa la velocidad e intensidad de las burbujas en los tres vasos durante 3 minutos.',
    ],
    observationEs:
      'La papa cruda triturada genera espuma abundante mucho mas rapido que la entera porque expone mas superficie de la enzima catalasa, que descompone H2O2 en agua y oxigeno gaseoso. La papa cocida casi no burbujea porque el calor desnaturalizo la proteina enzimatica.',
    safetyEs:
      'No bebas el agua oxigenada ni toques tus ojos mientras la manipulas. Usa peroxido farmaceutico al 3%, nunca soluciones industriales.',
    bookSourceEs: 'OpenStax Biology 2e y OpenStax Organic Chemistry (Estructura proteica y enzimas)',
  }),

  'bio-osmosis': freezeLab({
    moduleId: 'bio-osmosis',
    titleEs: 'Osmosis real con rodajas de papa y sal',
    durationMin: 20,
    materialsEs: [
      'Dos vasos transparentes con agua potable',
      'Dos rodajas de papa cruda de igual grosor y tamaño',
      'Dos cucharadas colmadas de sal de cocina',
    ],
    stepsEs: [
      'Disuelve las dos cucharadas de sal en uno de los vasos (medio hipertonico) y deja el otro solo con agua pura (medio hipotonico).',
      'Sumerge una rodaja de papa firme en cada vaso y espera entre 15 y 20 minutos.',
      'Saca ambas rodajas, intenta doblarlas con suavidad y compara su firmeza y textura.',
    ],
    observationEs:
      'La papa en agua salada se vuelve blanda y flexible porque el agua sale de sus celulas hacia el exterior con mayor concentracion de solutos (plasmolisis). La papa en agua pura se mantiene rigida y turgente porque absorbe agua a traves de sus membranas semipermeables.',
    safetyEs:
      'Usa un cuchillo con ayuda de un adulto para cortar las rodajas de forma pareja y desecha el agua salada por el desague al terminar.',
    bookSourceEs: 'OpenStax Biology 2e (Transporte pasivo y bicapa fosfolipidica)',
  }),

  'chem-vsepr': freezeLab({
    moduleId: 'chem-vsepr',
    titleEs: 'Geometria molecular 3D con globos y repulsiones',
    durationMin: 10,
    materialsEs: [
      'Cuatro globos de colores inflados al mismo tamaño',
      'Pabilo o hilo para atarlos por los nudos',
      'Transportador escolar o hoja para estimar angulos',
    ],
    stepsEs: [
      'Ata dos globos por sus nudos para representar 2 dominios electronicos y observa el angulo entre ellos.',
      'Agrega un tercer globo atado al mismo centro para simular 3 dominios electronicos alrededor del atomo central.',
      'Suma el cuarto globo al mismo nudo central y compara la forma final en tres dimensiones.',
    ],
    observationEs:
      'Los globos se acomodan solos lo mas lejos posible entre si: 2 forman una linea (180°, hibridacion sp como CO2), 3 un triangulo plano (120°, sp2) y 4 un tetraedro (109.5°, sp3 como CH4). Asi funciona la repulsion entre pares de electrones en VSEPR.',
    safetyEs:
      'No infles los globos en exceso para evitar que revienten cerca de los oidos o los ojos, y recoge los restos si alguno se rompe.',
    bookSourceEs: 'OpenStax Organic Chemistry (Hibridacion del carbono y forma 3D)',
  }),

  'chem-kinetics': freezeLab({
    moduleId: 'chem-kinetics',
    titleEs: 'Carrera de pastilla efervescente en agua fria vs caliente',
    durationMin: 8,
    materialsEs: [
      'Dos vasos transparentes iguales',
      'Agua fria de la nevera y agua tibia del grifo',
      'Dos pastillas efervescentes de vitamina C o antiacido iguales',
      'Cronometro del telefono',
    ],
    stepsEs: [
      'Llena un vaso con agua fria y el otro con la misma cantidad de agua tibia.',
      'Deja caer una pastilla entera en cada vaso al mismo tiempo e inicia el cronometro.',
      'Anota el tiempo exacto en que desaparece por completo cada pastilla.',
    ],
    observationEs:
      'La pastilla se disuelve y reacciona mucho mas rapido en agua tibia. A mayor temperatura, las moleculas se mueven con mayor energia cinetica, producen choques mas frecuentes y superan con mayor probabilidad la energia de activacion.',
    safetyEs:
      'Usa agua tibia que puedas tocar comodamente con los dedos, nunca agua hirviendo, y no bebas el agua si usaste un antiacido que no necesites.',
    bookSourceEs: 'OpenStax Chemistry 2e (Cinetica quimica y teoria de colisiones)',
  }),

  'chem-ph': freezeLab({
    moduleId: 'chem-ph',
    titleEs: 'Indicador de pH con agua de repollo morado',
    durationMin: 15,
    materialsEs: [
      'Tres hojas de repollo morado en un vaso con agua caliente',
      'Tres vasos transparentes pequeños',
      'Jugo de limon o vinagre blanco (acido)',
      'Media cucharadita de bicarbonato de sodio disuelto en agua (base)',
    ],
    stepsEs: [
      'Remoja las hojas picadas en agua caliente durante 10 minutos y cuela el liquido violeta en una taza.',
      'Sirve un poco de ese indicador en los tres vasos pequeños.',
      'Deja el primer vaso como control, agrega gotas de limon o vinagre al segundo y solucion de bicarbonato al tercero.',
    ],
    observationEs:
      'Las antocianinas del repollo morado cambian de color segun la concentracion de iones H+: se tornan rosado-rojo en medio acido (vinagre, acido acetico CH3COOH), se mantienen violetas en neutro y viran a azul-verde en medio basico (bicarbonato).',
    safetyEs:
      'Pide ayuda a un adulto para calentar el agua y nunca pruebes mezclas quimicas ni uses productos de limpieza fuertes como cloro o amoniaco.',
    bookSourceEs: 'OpenStax Chemistry 2e y OpenStax Organic Chemistry (Acidos debiles y pH)',
  }),

  'chem-gas': freezeLab({
    moduleId: 'chem-gas',
    titleEs: 'Expansion termica de un globo en una botella',
    durationMin: 10,
    materialsEs: [
      'Botella plastica vacia de medio litro con boca estrecha',
      'Un globo pequeño sin inflar',
      'Dos recipientes: uno con agua tibia y otro con agua muy fria o con hielo',
    ],
    stepsEs: [
      'Ajusta la boca del globo firmemente alrededor del cuello de la botella vacia.',
      'Sumerge la parte inferior de la botella en el recipiente con agua tibia durante 2 minutos.',
      'Traslada de inmediato la misma botella al recipiente con agua fria y espera otros 2 minutos.',
    ],
    observationEs:
      'El globo se infla en agua tibia y se desinfla en agua fria aunque la cantidad de aire dentro nunca cambio. Segun la ley de Charles (V/T constante a presion casi constante), al aumentar la temperatura las moleculas del gas golpean con mas fuerza y expanden el volumen.',
    safetyEs:
      'Utiliza agua tibia moderada (no hirviendo) para evitar quemaduras y para no deformar el plastico de la botella.',
    bookSourceEs: 'OpenStax Chemistry 2e (Gases ideales y teoria cinetico-molecular)',
  }),

  'chem-stoich': freezeLab({
    moduleId: 'chem-stoich',
    titleEs: 'Reactivo limitante con vinagre, bicarbonato y globo',
    durationMin: 12,
    materialsEs: [
      'Dos botellas plasticas pequeñas vacias',
      'Vinagre blanco casero (misma cantidad: 4 cucharadas por botella)',
      'Bicarbonato de sodio (media cucharadita para una y 3 para la otra)',
      'Dos globos iguales',
    ],
    stepsEs: [
      'Vierte exactamente 4 cucharadas de vinagre en cada botella.',
      'Coloca media cucharadita de bicarbonato dentro del primer globo y 3 cucharaditas dentro del segundo, luego acoplalos sin volcarlos en cada botella.',
      'Levanta ambos globos a la vez para que el polvo caiga en el vinagre y compara el tamaño final de cada globo.',
    ],
    observationEs:
      'La reaccion produce gas CO2 que infla los globos. Con poca cantidad de bicarbonato el globo queda pequeño porque el bicarbonato es el reactivo limitante; cuando sobra bicarbonato y se agota el acido del vinagre, el tamaño se detiene aunque quede polvo sin reaccionar.',
    safetyEs:
      'Sujeta bien la base del globo en el cuello de la botella para evitar que salga disparado y no apuntes la botella hacia la cara.',
    bookSourceEs: 'Faraday (Historia Quimica de una Vela) y OpenStax Chemistry 2e (Estequiometria)',
  }),

  'phys-waves': freezeLab({
    moduleId: 'phys-waves',
    titleEs: 'Ondas estacionarias y nodos en una cuerda o liga',
    durationMin: 8,
    materialsEs: [
      'Cuerda liviana de 2 metros o varios resortes/ligas unidos',
      'Manilla de puerta o pata firme de mesa para atar un extremo',
      'Cinta adhesiva de color para marcar un punto medio de la cuerda',
    ],
    stepsEs: [
      'Ata un extremo de la cuerda a una manilla fija y tensa ligeramente el otro extremo con tu mano.',
      'Mueve tu mano arriba y abajo con ritmo lento hasta ver un solo arco amplio que sube y baja (frecuencia fundamental).',
      'Duplica suavemente la frecuencia de tu mano hasta formar dos arcos con un punto quieto en el centro (nodo).',
    ],
    observationEs:
      'La onda que viaja hacia la pared se refleja e interfiere consigo misma creando ondas estacionarias. Los puntos fijos son nodos (interferencia destructiva) y los puntos de maxima vibracion son antinodos (interferencia constructiva), base de las cuerdas de guitarra.',
    safetyEs:
      'Asegurate de que el nudo este firme y no sueltes la cuerda bajo tension para evitar latigazos en las manos o la cara.',
    bookSourceEs: 'Feynman Lectures Vol. 1 (Superposicion de ondas) y OpenStax High School Physics',
  }),

  'phys-kepler': freezeLab({
    moduleId: 'phys-kepler',
    titleEs: 'Trazo de una elipse real con dos chinchetas e hilo',
    durationMin: 10,
    materialsEs: [
      'Hoja de papel sobre carton grueso',
      'Dos chinchetas o alfileres con cabeza grande',
      'Hilo cerrado en lazo de unos 20 cm y un lapiz',
    ],
    stepsEs: [
      'Fija las dos chinchetas en el papel sobre el carton separadas entre 4 y 6 cm: cada una representa un foco de la orbita.',
      'Pasa el lazo de hilo alrededor de ambas chinchetas y tensalo con la punta del lapiz.',
      'Desliza el lapiz manteniendo siempre tenso el hilo para completar una vuelta entera y repite acercando mas los focos.',
    ],
    observationEs:
      'La curva dibujada es una elipse donde la suma de distancias a los dos focos es constante (primera ley de Kepler). El Sol ocupa uno de los focos, no el centro; si acercas los focos, la excentricidad baja y la orbita se parece mas a un circulo como la de la Tierra.',
    safetyEs:
      'Clava las chinchetas sobre una base gruesa de carton para no pincharte los dedos ni dañar la mesa.',
    bookSourceEs: 'OpenStax Astronomy 2e (Leyes de Kepler y excentricidad orbital)',
  }),

  'phys-projectile': freezeLab({
    moduleId: 'phys-projectile',
    titleEs: 'Tiro parabolico y angulo de alcance maximo',
    durationMin: 10,
    materialsEs: [
      'Una bola pequeña de papel bien apretada o borrador liviano',
      'Cinta metrica o regla larga',
      'Cinta adhesiva para marcar la linea de salida en el piso',
    ],
    stepsEs: [
      'Marca una linea de lanzamiento en el suelo y lanza la bola con fuerza similar a un angulo rasante (~20°) midiendo donde cae.',
      'Repite con la misma fuerza intentando un angulo intermedio (~45°) y mide el alcance.',
      'Haz un tercer intento lanzando casi hacia arriba (~75°) y compara los tres alcances.',
    ],
    observationEs:
      'Sin resistencia fuerte del aire, el alcance horizontal es maximo cerca de 45°, porque equilibra el tiempo de vuelo vertical con la rapidez horizontal. Dos angulos complementarios (como 20° y 70°) logran alcances parecidos.',
    safetyEs:
      'Usa solo objetos blandos y livianos como una bola de papel en un pasillo despejado, lejos de ventanas u objetos fragiles.',
    bookSourceEs: 'Feynman Lectures Vol. 1 (Movimiento bidimensional y caida libre)',
  }),

  'phys-optics': freezeLab({
    moduleId: 'phys-optics',
    titleEs: 'Refraccion en vaso de agua y lapiz quebrado',
    durationMin: 6,
    materialsEs: [
      'Vaso transparente liso lleno hasta tres cuartos con agua',
      'Un lapiz recto',
      'Linterna del celular con rendija de carton (opcional para ver el haz)',
    ],
    stepsEs: [
      'Introduce el lapiz inclinado dentro del vaso con agua y observalo desde un costado a la altura del nivel del agua.',
      'Gira suavemente el vaso y mira el punto exacto donde el lapiz cruza la superficie aire-agua.',
      'Opcional: añade una gota de leche al agua e ilumina de lado con la linterna del celular para ver el rayo doblarse al entrar.',
    ],
    observationEs:
      'El lapiz parece quebrado y desplazado porque la luz cambia de velocidad al pasar del agua al aire, desviando su trayectoria segun la ley de Snell (n1 sin theta1 = n2 sin theta2).',
    safetyEs:
      'Nunca mires directamente un puntero laser ni lo apuntes a los ojos de personas o mascotas; para esta practica basta la linterna del celular.',
    bookSourceEs: 'OpenStax High School Physics (Refraccion, ley de Snell y dispersion)',
  }),

  'phys-circuits': freezeLab({
    moduleId: 'phys-circuits',
    titleEs: 'Circuito simple con pila AA, papel aluminio y LED',
    durationMin: 12,
    materialsEs: [
      'Una pila AA de 1.5 V (o dos en serie de 3 V para LED de color)',
      'Dos tiras estrechas de papel aluminio de cocina como cables',
      'Un LED pequeño (o bombillito de linterna) y cinta adhesiva',
    ],
    stepsEs: [
      'Pega una tira de aluminio al polo negativo (-) de la pila y la otra tira al polo positivo (+).',
      'Toca con los extremos libres la pata larga (+) y la pata corta (-) del LED respetando la polaridad.',
      'Si usas dos pilas en serie, repite conectando en un solo lazo cerrado e intercala un clip metalico como interruptor.',
    ],
    observationEs:
      'La luz enciende solo cuando el circuito forma una trayectoria cerrada continua desde el polo positivo al negativo. Con un LED es necesario respetar la polaridad porque funciona como diodo; al abrir el clip, la corriente cae a cero (ley de Ohm).',
    safetyEs:
      'NUNCA uses corriente de pared AC (110V/220V) ni cargadores abiertos. Trabaja exclusivamente con pilas AA de 1.5 V (o maximo 3 V en serie) y retira el aluminio si sientes calor.',
    bookSourceEs: 'OpenStax High School Physics (Circuitos electricos y ley de Ohm)',
  }),

  'bio-mendel': freezeLab({
    moduleId: 'bio-mendel',
    titleEs: 'Segregacion mendeliana 1:2:1 y 3:1 con dos monedas',
    durationMin: 15,
    materialsEs: [
      'Dos monedas iguales marcadas con cinta (cara = alelo A, sello = alelo a)',
      'Cuaderno y lapiz con tabla para registrar AA, Aa y aa',
      'Un vaso plastico para agitar y lanzar ambas monedas a la vez',
      'Calculadora o telefono para sacar porcentajes acumulados',
    ],
    stepsEs: [
      'Coloca cinta pequena en cada moneda para identificar cara como alelo dominante A y sello como alelo recesivo a (dos padres heterocigotos Aa x Aa).',
      'Agita ambas monedas dentro del vaso y lanzalas 40 veces seguidas, anotando cada resultado como AA, Aa (o aA) y aa.',
      'Calcula los porcentajes tras los primeros 10 lanzamientos y comparalos con el total de 40 lanzamientos frente a la prediccion teorica 25% AA, 50% Aa y 25% aa.',
    ],
    observationEs:
      'Con solo 10 lanzamientos los resultados suelen desviarse bastante por azar, pero al llegar a 40 lanzamientos las frecuencias se acercan a la proporcion genotipica 1:2:1 (25% AA, 50% Aa, 25% aa) y fenotipica 3:1. Esto demuestra la Ley de los Grandes Numeros y permite evaluar el ajuste estadistico con Chi-cuadrado.',
    safetyEs:
      'Lanza las monedas sobre una mesa despejada y manten las monedas pequenas fuera del alcance de ninos menores para evitar riesgo de atragantamiento.',
    bookSourceEs: 'OpenStax Biology 2e, Cap. 12 (Probabilidad mendeliana y prueba de Chi-cuadrado)',
  }),

  'chem-atomic': freezeLab({
    moduleId: 'chem-atomic',
    titleEs: 'Espectroscopio casero con CD reciclado y rendija de carton',
    durationMin: 15,
    materialsEs: [
      'Un CD o DVD viejo reciclado (cara brillante sin rayar)',
      'Caja pequena de carton o tubo de papel higienico',
      'Tijeras escolares y cinta adhesiva opaca',
      'Fuentes de luz indirecta: bombillo LED blanco, tubo fluorescente y papel blanco iluminado por el Sol',
    ],
    stepsEs: [
      'Corta una rendija muy fina (1 a 2 mm de ancho) en un extremo del carton y fija el CD en el interior inclinado unos 45 grados frente a una mirilla opuesta.',
      'Apunta la rendija hacia un bombillo LED blanco y luego hacia un tubo fluorescente o luz solar reflejada sobre una hoja de papel blanco.',
      'Observa la banda de colores reflejada en el CD y compara si aparece un arcoiris continuo o lineas luminosas discretas separadas por bandas oscuras.',
    ],
    observationEs:
      'Las pistas microscopicas del CD actuan como red de difraccion que separa la luz por longitud de onda. La luz solar reflejada y muchos LED muestran un espectro continuo, mientras los tubos fluorescentes revelan lineas discretas brillantes producidas por saltos cuanticos de electrones en atomos de mercurio.',
    safetyEs:
      'NUNCA apuntes el espectroscopio ni mires directamente al Sol, pues puede causar dano ocular permanente. Observa unicamente luz solar reflejada sobre una hoja de papel blanco o lamparas domesticas.',
    bookSourceEs: 'OpenStax Chemistry 2e, Cap. 6 (Espectros continuos, espectros de lineas y transiciones cuanticas)',
  }),

  'phys-energy': freezeLab({
    moduleId: 'phys-energy',
    titleEs: 'Pendulo casero: efecto de la masa vs la longitud del hilo',
    durationMin: 12,
    materialsEs: [
      'Hilo resistente o pabilo de 1 metro y cinta adhesiva',
      'Cuatro monedas iguales para variar la masa sin cambiar el hilo',
      'Regla o cinta metrica para medir L = 80 cm y L/4 = 20 cm',
      'Cronometro del celular y borde firme de una mesa o marco de puerta',
    ],
    stepsEs: [
      'Fija el hilo con longitud L = 80 cm, pega 1 moneda en el extremo, separalo unos 15 grados y cronometra 10 oscilaciones completas (divide entre 10 para obtener el periodo T).',
      'Sin cambiar los 80 cm de hilo, pega las 4 monedas juntas para cuadruplicar la masa y vuelve a cronometrar 10 oscilaciones completas.',
      'Acorta el hilo a una cuarta parte (L/4 = 20 cm) con la misma masa, mide otras 10 oscilaciones y compara el nuevo periodo con el anterior.',
    ],
    observationEs:
      'Con 1 moneda o con 4 monedas a 80 cm el periodo resulta practicamente identico (alrededor de 1.8 s), demostrando que en un pendulo simple el periodo no depende de la masa. Al reducir la longitud a 20 cm (L/4), el periodo cae a la mitad (~0.9 s) porque T = 2*pi*sqrt(L/g).',
    safetyEs:
      'Asegura firmemente las monedas con cinta adhesiva para que no se desprendan al oscilar y manten angulos pequenos menores a 20 grados lejos de objetos fragiles.',
    bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 15 (Pendulo simple y conservacion de energia)',
  }),
});

/**
 * Devuelve la ficha del experimento casero para un modulo dado, o null si no existe.
 * @param {string} moduleId
 */
export function getHomeLabExperiment(moduleId) {
  if (typeof moduleId !== 'string') return null;
  if (!Object.prototype.hasOwnProperty.call(HOME_LAB_EXPERIMENTS, moduleId)) {
    return null;
  }
  return HOME_LAB_EXPERIMENTS[moduleId];
}
