/**
 * @fileoverview Pedagogia interactiva de Bachillerato para open-science-3d-lab v6.0.0.
 * ES module puro, 0 dependencias externas y predicados deterministicos sobre telemetria SI.
 */

import { getConceptBridge } from './concept_bridges.mjs';
import { getHomeLabExperiment } from './home_labs.mjs';

const MODULE_META = Object.freeze({
  'bio-dna': Object.freeze({ titleEs: '1A · ADN y ARNm', areaEs: 'Biología' }),
  'bio-neuron': Object.freeze({ titleEs: '1B · Neurona y Sinapsis', areaEs: 'Biología' }),
  'bio-microscopy': Object.freeze({ titleEs: '1C · Microscopía y Bioimagen', areaEs: 'Biología' }),
  'bio-cell': Object.freeze({ titleEs: '1D · Mitosis y Célula', areaEs: 'Biología' }),
  'bio-osmosis': Object.freeze({ titleEs: '1E · Ósmosis y Tonicidad', areaEs: 'Biología' }),
  'bio-mendel': Object.freeze({ code: '1F', titleEs: '1F · Genética de Mendel y Grupos ABO', areaEs: 'Biología' }),
  'chem-vsepr': Object.freeze({ titleEs: '2A · VSEPR y Polaridad', areaEs: 'Química' }),
  'chem-kinetics': Object.freeze({ titleEs: '2B · Cinética y Catálisis', areaEs: 'Química' }),
  'chem-ph': Object.freeze({ titleEs: '2C · Escala de pH y Titulación', areaEs: 'Química' }),
  'chem-gas': Object.freeze({ titleEs: '2D · Ley de los Gases Ideales', areaEs: 'Química' }),
  'chem-stoich': Object.freeze({ titleEs: '2E · Balanceo y Reactivo Limitante', areaEs: 'Química' }),
  'chem-atomic': Object.freeze({ code: '2F', titleEs: '2F · Átomo Cuántico y Prueba a la Llama', areaEs: 'Química' }),
  'phys-waves': Object.freeze({ titleEs: '3A · Ondas 3D e Interferencia', areaEs: 'Física' }),
  'phys-kepler': Object.freeze({ titleEs: '3B · Órbitas de Kepler', areaEs: 'Física' }),
  'phys-projectile': Object.freeze({ titleEs: '3C · Movimiento Parabólico', areaEs: 'Física' }),
  'phys-optics': Object.freeze({ titleEs: '3D · Óptica y Ley de Snell', areaEs: 'Física' }),
  'phys-circuits': Object.freeze({ titleEs: '3E · Circuitos de Ohm (Serie y Paralelo)', areaEs: 'Física' }),
  'phys-energy': Object.freeze({ code: '3F', titleEs: '3F · Osciladores de Hooke y Energía Mecánica', areaEs: 'Física' }),
});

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

function sanitizeNoEmDash(text) {
  return String(text ?? '')
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-');
}

export const BACHILLERATO_GUIDES = deepFreeze({
  'bio-dna': {
    gradeLevelEs: 'Biología · 3.º a 5.º año',
    everydayAnalogyEs:
      'El ADN es el recetario maestro guardado en casa de la abuela: no sale de la cocina, así que le sacas una copia rápida (ARNm) para preparar la receta exacta. Si cambias una sola letra del texto, puede cambiar el plato completo.',
    plainFormulaEs:
      'Cada 3 letras del código (codón) indican qué aminoácido pegar en la proteína. Al copiarse a ARNm, la base T del ADN siempre se reemplaza por U.',
    mission: {
      id: '1A',
      titleEs: 'Copia el gen o detecta una mutación',
      goalEs: 'Transcribe el gen GFP completo o provoca una mutación puntual en HEMOGLOBINA.',
      hintEs: 'Activa la transcripción hasta llegar al 95% o selecciona una base para mutarla.',
      badgeEs: 'Decodificador Genético',
    },
    quiz: {
      q: '¿Qué base reemplaza a la Timina (T) cuando el ADN se transcribe a ARNm?',
      options: ['Uracilo (U)', 'Citosina (C)', 'Guanina (G)'],
      correct: 0,
      explain: 'En el ARNm, la Timina (T) del ADN se sustituye por Uracilo (U).',
    },
  },
  'bio-neuron': {
    gradeLevelEs: 'Biología · 4.º a 5.º año',
    everydayAnalogyEs:
      'Un impulso nervioso viaja como una chispa por un cable forrado: la mielina es la cinta aislante que permite saltar rápido de un tramo a otro. Sin ese forro, la señal se fuga y llega tarde.',
    plainFormulaEs:
      'La neurona dispara cuando su voltaje sube de -70 mV hasta el umbral de -55 mV y alcanza +40 mV. Con mielina la conducción saltatoria supera los 90 m/s.',
    mission: {
      id: '1B',
      titleEs: 'Salva la neurona en 30s',
      goalEs: 'Dispara el impulso eléctrico en la neurona o compara un axón sin mielina.',
      hintEs: 'Pulsa el botón de disparo (neuron-fire) o activa el modo desmielinizado.',
      badgeEs: 'Chispa Sináptica',
    },
    quiz: {
      q: '¿Qué pasa con la velocidad del impulso si el axón pierde su capa de mielina?',
      options: [
        'Se duplica al instante',
        'Cae bruscamente de ~95 m/s a ~12 m/s',
        'No cambia en absoluto',
      ],
      correct: 1,
      explain: 'Sin mielina se pierde la conducción saltatoria y la velocidad cae drásticamente.',
    },
  },
  'bio-microscopy': {
    gradeLevelEs: 'Biología · 3.º a 5.º año',
    everydayAnalogyEs:
      'Pasar de un lente seco a inmersión en aceite es como ponerte lentes de buceo bien pegados al agua en lugar de mirar desde afuera: el aceite evita que la luz se desvíe y aclara detalles diminutos.',
    plainFormulaEs:
      'Límite de detalle d = 0.61 · λ / NA: mientras mayor es la apertura del lente (NA = 1.40 en 100x aceite), más pequeña es la distancia mínima que logras distinguir.',
    mission: {
      id: '1C',
      titleEs: 'Enfoque profesional 100x aceite',
      goalEs: 'Cambia al objetivo 100x-oil, ajusta el plano focal y resuelve al menos 5 células.',
      hintEs: 'Elige el objetivo 100x-oil con fluorescencia GFP y lleva el foco Z cerca de 0.',
      badgeEs: 'Ojo de Microscopista',
    },
    quiz: {
      q: '¿Por qué el objetivo 100x con aceite (NA = 1.40) muestra células mucho más nítidas?',
      options: [
        'Porque elimina la luz de la muestra',
        'Porque aumenta NA y reduce el tamaño mínimo resoluble d',
        'Porque hace más grandes las células físicamente',
      ],
      correct: 1,
      explain: 'Al subir NA a 1.40 con aceite, d = 0.61 · λ / NA baja cerca de 0.22 µm y revela más detalle.',
    },
  },
  'bio-cell': {
    gradeLevelEs: 'Biología · 3.º a 5.º año',
    everydayAnalogyEs:
      'La mitosis es como hacer una mudanza repartiendo copias exactas de cada llave y documento en dos cajas iguales. En la célula vegetal se levanta una pared en el medio; en la animal se aprieta la cintura hasta separarse.',
    plainFormulaEs:
      'La división sigue 4 fases (Profase, Metafase, Anafase y Telofase) para que cada célula hija reciba exactamente el 100% del ADN original sin perder cromosomas.',
    mission: {
      id: '1D',
      titleEs: 'Separa los cromosomas en Anafase',
      goalEs: 'Avanza la mitosis hasta Anafase o explora una célula vegetal en división (>= 36%).',
      hintEs: 'Desliza el progreso de la mitosis hasta Anafase o cambia el tipo a célula vegetal.',
      badgeEs: 'Guardián del Ciclo Celular',
    },
    quiz: {
      q: '¿En qué fase de la mitosis se separan las cromátidas hermanas hacia los polos opuestos?',
      options: ['Profase', 'Metafase', 'Anafase'],
      correct: 2,
      explain: 'En la Anafase las fibras del huso tiran de las cromátidas hacia cada polo celular.',
    },
  },
  'chem-vsepr': {
    gradeLevelEs: 'Química · 3.º a 5.º año',
    everydayAnalogyEs:
      'Los electrones alrededor de un átomo son como pasajeros en una camionetica evitando rozarse: en el agua dos pares libres empujan los enlaces formando un ángulo (104.5°), mientras que el CO2 queda recto (180°).',
    plainFormulaEs:
      'La forma 3D depende de los enlaces y pares libres del átomo central. Además, al subir la temperatura (T en Kelvin), los átomos vibran con más energía.',
    mission: {
      id: '2A',
      titleEs: 'Duelo molecular: H2O vs CO2',
      goalEs: 'Explora la geometría lineal del CO2 o calienta la molécula polar de H2O a >= 500 K.',
      hintEs: 'Selecciona CO2 en el selector o sube la temperatura de H2O hasta 500 K o más.',
      badgeEs: 'Arquitecto Molecular',
    },
    quiz: {
      q: '¿Por qué la molécula de agua (H2O) es doblada (~104.5°) y no recta como el CO2 (180°)?',
      options: [
        'Por los dos pares de electrones libres en el oxígeno que repelen los enlaces',
        'Porque el hidrógeno pesa más que el oxígeno',
        'Porque el agua tiene enlaces triples',
      ],
      correct: 0,
      explain: 'Los dos pares libres sobre el oxígeno ocupan espacio extra y empujan los enlaces O-H.',
    },
  },
  'chem-kinetics': {
    gradeLevelEs: 'Química · 4.º a 5.º año',
    everydayAnalogyEs:
      'Reaccionar moléculas es como cruzar una loma en bicicleta: calentar es pedalear con más fuerza, y agregar un catalizador o enzima es abrir un túnel por debajo para cruzar mucho más rápido.',
    plainFormulaEs:
      'Rapidez según Arrhenius: mientras menor sea la barrera energética (Ea) gracias al catalizador y mayor la temperatura (T), más choques logran transformarse en producto.',
    mission: {
      id: '2B',
      titleEs: 'Abre el túnel catalítico',
      goalEs: 'Activa el catalizador y eleva la temperatura a 400 K o más para acelerar choques.',
      hintEs: 'Marca el control kin-catalyst y sube el deslizador de temperatura hasta >= 400 K.',
      badgeEs: 'Acelerador Químico',
    },
    quiz: {
      q: '¿Cómo logra un catalizador acelerar una reacción química sin consumirse?',
      options: [
        'Aumentando la masa de los reactivos',
        'Ofreciendo una ruta alternativa con menor energía de activación (Ea)',
        'Enfriando el recipiente por debajo de 0 °C',
      ],
      correct: 1,
      explain: 'El catalizador rebaja la barrera Ea para que más moléculas reaccionen por segundo.',
    },
  },
  'chem-ph': {
    gradeLevelEs: 'Química · 4.º a 5.º año',
    everydayAnalogyEs:
      'El pH mide qué tan ácida o jabonosa es una mezcla: el jugo de limón tiene pH bajo, el agua pura es neutra en 7 y el bicarbonato tiene pH alto. Al combinarlos en la medida justa se neutralizan.',
    plainFormulaEs:
      'Cada punto en la escala de pH cambia por 10 la concentración de iones ácidos [H+]. Al agregar base suficiente hasta el punto de equivalencia, la mezcla llega cerca de pH 7.',
    mission: {
      id: '2C',
      titleEs: 'Punto de equivalencia exacto',
      goalEs: 'Agrega más de 5 mL de base para neutralizar el ácido entre pH 6.7 y 7.5.',
      hintEs: 'Dosifica la bureta poco a poco (> 5 mL) vigilando que el pH se estacione cerca de 7.0.',
      badgeEs: 'Maestro de Titulación',
    },
    quiz: {
      q: 'Si una solución pasa de pH 4 a pH 7 al añadir una base, ¿qué ocurrió con su acidez?',
      options: [
        'Se volvió neutra porque bajaron los iones ácidos [H+]',
        'Se volvió 3 veces más ácida',
        'El agua se evaporó por completo',
      ],
      correct: 0,
      explain: 'Al añadir base se neutralizan los iones H+ hasta alcanzar el equilibrio neutro cerca de pH 7.',
    },
  },
  'chem-gas': {
    gradeLevelEs: 'Química · 4.º a 5.º año',
    everydayAnalogyEs:
      'Un gas atrapado funciona como una olla de presión o un caucho de bicicleta al sol: si reduces el espacio o subes el calor, las moléculas golpean las paredes con más fuerza y la presión sube.',
    plainFormulaEs:
      'P · V = n · R · T: la presión (P) aumenta cuando subes la temperatura (T) o agregas gas (n), y también sube cuando achicas el volumen (V) del pistón.',
    mission: {
      id: '2D',
      titleEs: 'Presión crítica >= 2.5 atm',
      goalEs: 'Comprime el recipiente o calienta el gas hasta medir al menos 2.5 atm de presión.',
      hintEs: 'Reduce el volumen del cilindro o eleva la temperatura T en el panel de control.',
      badgeEs: 'Domador de Presión',
    },
    quiz: {
      q: 'Si mantienes la cantidad de gas y la temperatura constantes, ¿qué pasa al reducir el volumen a la mitad?',
      options: [
        'La presión cae a la mitad',
        'La presión se duplica porque hay más choques contra las paredes',
        'La presión siempre queda en 1 atm',
      ],
      correct: 1,
      explain: 'Por la ley P · V = n · R · T, presión y volumen son inversamente proporcionales a T constante.',
    },
  },
  'phys-waves': {
    gradeLevelEs: 'Física · 4.º a 5.º año',
    everydayAnalogyEs:
      'Dos ondas cruzándose son como audífonos con cancelación de ruido o dos niños saltando en una cama elástica: si una ola sube justo cuando la otra baja (180°), ambas se anulan en el medio.',
    plainFormulaEs:
      'Longitud de onda λ = v / f (velocidad entre frecuencia). Cuando el desfase φ se acerca a π radianes (180°), las crestas chocan con valles y ocurre cancelación destructiva.',
    mission: {
      id: '3A',
      titleEs: 'Modo cancelación de ruido',
      goalEs: 'Ajusta el desfase de fase φ a >= 2.8 rad (cerca de π) para ver interferencia destructiva.',
      hintEs: 'Mueve el control de fase cerca de 3.14 rad (180°) y observa cómo se aplana el centro.',
      badgeEs: 'Ingeniero Acústico',
    },
    quiz: {
      q: '¿Qué sucede en el centro cuando dos ondas iguales se encuentran exactamente en contrafase (180°)?',
      options: [
        'Se cancelan entre sí por interferencia destructiva',
        'La amplitud se multiplica por cuatro',
        'Se detiene el tiempo de la simulación',
      ],
      correct: 0,
      explain: 'En contrafase (φ = π rad), la cresta de una onda suma exactamente con el valle de la otra.',
    },
  },
  'phys-kepler': {
    gradeLevelEs: 'Física · 4.º a 5.º año',
    everydayAnalogyEs:
      'Poner un satélite en órbita es como lanzar una piedra tan rápido que cae alrededor de la Tierra sin chocar nunca con el suelo. Si la lanzas aún más rápido, rompe el lazo y escapa al espacio.',
    plainFormulaEs:
      'La excentricidad (e) mide qué tan estirada es la órbita: e cerca de 0 es un círculo, entre 0 y 1 es un óvalo, y al superar la velocidad de escape √(2GM/r) la trayectoria queda abierta.',
    mission: {
      id: '3B',
      titleEs: 'Órbita circular o fuga espacial',
      goalEs: 'Logra una órbita casi circular (e < 0.08) o alcanza la velocidad de escape.',
      hintEs: 'Ajusta la rapidez inicial kep-vel para redondear el óvalo o superar la velocidad de escape.',
      badgeEs: 'Navegante Orbital',
    },
    quiz: {
      q: '¿Qué pasa si un satélite supera la velocidad de escape √(2GM/r)?',
      options: [
        'Forma un círculo perfecto alrededor del planeta',
        'Escapa por una trayectoria abierta y no regresa',
        'Cae en línea recta hacia el centro',
      ],
      correct: 1,
      explain: 'Al superar la velocidad de escape su energía total es positiva y vence la atracción gravitatoria.',
    },
  },
  'phys-projectile': {
    gradeLevelEs: 'Física · 3.º a 5.º año',
    everydayAnalogyEs:
      'Un tiro libre de fútbol o un batazo hacia las gradas mezcla dos viajes al mismo tiempo: avanza hacia adelante de forma pareja mientras la gravedad lo frena al subir y lo jala al bajar en arco.',
    plainFormulaEs:
      'El alcance horizontal crece con la rapidez inicial al cuadrado (v0²) y depende del ángulo de disparo (θ): sin fricción del aire, 45° logra la distancia máxima en suelo plano.',
    mission: {
      id: '3C',
      titleEs: 'Tiro directo a la diana',
      goalEs: 'Calibra el ángulo y la rapidez inicial v0 hasta impactar en el blanco.',
      hintEs: 'Ajusta ángulo y velocidad inicial observando la curva parabólica hasta acertar la diana.',
      badgeEs: 'Artillero Preciso',
    },
    quiz: {
      q: 'En terreno plano y sin resistencia del aire, ¿qué ángulo logra el mayor alcance horizontal?',
      options: ['15°', '45°', '85°'],
      correct: 1,
      explain: 'La función sin(2θ) alcanza su valor máximo cuando 2θ = 90°, es decir a 45°.',
    },
  },
  'phys-optics': {
    gradeLevelEs: 'Física · 4.º a 5.º año',
    everydayAnalogyEs:
      'Un pitillo en un vaso de agua se ve partido porque la luz cambia de velocidad al entrar al agua. Si la inclinas lo bastante desde adentro hacia el aire, rebota completa hacia adentro como en la fibra óptica.',
    plainFormulaEs:
      'Ley de Snell: n1 · sin(θ1) = n2 · sin(θ2). Cuando la luz intenta salir de un medio más denso (n1 > n2) con ángulo mayor al crítico, rebota al 100% en Reflexión Interna Total.',
    mission: {
      id: '3D',
      titleEs: 'Activa la fibra óptica',
      goalEs: 'Inclina el rayo desde un medio más denso hasta producir Reflexión Interna Total.',
      hintEs: 'Usa n1 > n2 (por ejemplo vidrio o agua hacia aire) y aumenta el ángulo de incidencia.',
      badgeEs: 'Maestro de Fibra Óptica',
    },
    quiz: {
      q: '¿Qué condición es obligatoria para que ocurra Reflexión Interna Total como en una fibra óptica?',
      options: [
        'La luz debe viajar de un medio de mayor índice (n1) a uno menor (n2) superando el ángulo crítico',
        'La luz debe entrar siempre completamente perpendicular (0°)',
        'El rayo debe viajar del vacío hacia el diamante',
      ],
      correct: 0,
      explain: 'Solo ocurre cuando n1 > n2 y el ángulo de incidencia supera el ángulo crítico arcsin(n2 / n1).',
    },
  },
  'bio-osmosis': {
    gradeLevelEs: 'Biología · 3.º a 5.º año',
    everydayAnalogyEs:
      'Aliñar una ensalada con sal la marchita porque el agua sale de las hojas hacia afuera. En cambio, al remojar caraotas en agua pura se hinchan porque el agua entra; por eso en los hospitales se usa suero fisiológico 0.9% que mantiene a los glóbulos rojos en equilibrio.',
    plainFormulaEs:
      'La osmolaridad mide la concentración total de solutos y la tonicidad compara el exterior frente al interior celular. El agua siempre cruza la membrana hacia donde hay mayor osmolaridad (de hipotónico a hipertónico) hasta equilibrarse.',
    mission: {
      id: '1E',
      titleEs: 'Turgencia vegetal o suero isotónico',
      goalEs: 'Logra Turgencia en la célula vegetal o equilibrio Isotónico en el glóbulo rojo sin reventarlo.',
      hintEs: 'Coloca la célula vegetal en medio hipotónico para verla turgente, o ajusta el suero a isotónico para el eritrocito.',
      badgeEs: 'Equilibrista Osmótico',
    },
    quiz: {
      q: '¿Por qué un glóbulo rojo estalla en agua pura (hipotónica) mientras una célula vegetal se vuelve turgente sin romperse?',
      options: [
        'Porque la célula vegetal tiene pared celular rígida que frena el exceso de presión interna',
        'Porque la célula vegetal no deja entrar nada de agua por su membrana',
        'Porque el glóbulo rojo siempre bombea sal hacia afuera hasta explotar',
      ],
      correct: 0,
      explain: 'Los glóbulos rojos carecen de pared celular y sufren hemólisis; la pared rígida vegetal resiste la entrada de agua y genera turgencia.',
    },
  },
  'chem-stoich': {
    gradeLevelEs: 'Química · 3.º a 5.º año',
    everydayAnalogyEs:
      'Es igual que armar perros calientes o arepas rellenas: si tienes 10 panes pero solo 6 salchichas, únicamente salen 6 perros calientes y sobran 4 panes. Las salchichas son el reactivo limitante que detiene la producción.',
    plainFormulaEs:
      'Según la Ley de Lavoisier la masa se conserva al balancear con coeficientes. Para hallar el reactivo limitante calcula avance = moles / coeficiente para cada reactivo: el menor avance define cuántos moles de producto se forman.',
    mission: {
      id: '2E',
      titleEs: 'Balancea y domina el limitante',
      goalEs: 'Balancea la ecuación química y produce al menos 2.0 moles de producto identificando el reactivo limitante.',
      hintEs: 'Ajusta los coeficientes sin alterar subíndices y asegúrate de tener reactivos suficientes para formar >= 2.0 mol.',
      badgeEs: 'Maestro Estequiométrico',
    },
    quiz: {
      q: 'En una reacción balanceada, ¿cómo se determina con seguridad cuál es el reactivo limitante?',
      options: [
        'El que tenga menor masa en gramos al inicio',
        'El que tenga el menor valor de avance (moles disponibles / coeficiente estequiométrico)',
        'El que tenga el coeficiente más grande en la ecuación',
      ],
      correct: 1,
      explain: 'El avance = moles / coeficiente compara las cantidades en la proporción exacta de la reacción; el menor valor marca quién se agota primero.',
    },
  },
  'phys-circuits': {
    gradeLevelEs: 'Física · 4.º a 5.º año',
    everydayAnalogyEs:
      'Los enchufes de tu casa están en paralelo: si apagas la licuadora, el televisor sigue encendido con todo el voltaje. En cambio, en las luces navideñas viejas en serie se quema un bombillo y se apaga toda la cadena.',
    plainFormulaEs:
      'Ley de Ohm: I = V / Req (la corriente sube cuando baja la resistencia equivalente) y potencia disipada P = I² · R (equivalente a P = V · I). En paralelo, 1/Req = 1/R1 + 1/R2 + ... y todas las ramas reciben el mismo voltaje V.',
    mission: {
      id: '3E',
      titleEs: 'Red doméstica en paralelo',
      goalEs: 'Conecta el circuito en paralelo encendiendo las 3 bombillas con potencia total >= 20 W sin quemar el fusible.',
      hintEs: 'Elige topología paralelo, cierra el interruptor y ajusta el voltaje para alcanzar >= 20 W manteniendo segura la corriente.',
      badgeEs: 'Ingeniero de Circuitos',
    },
    quiz: {
      q: '¿Por qué agregar una bombilla adicional en paralelo disminuye la resistencia equivalente Req del circuito?',
      options: [
        'Porque abre un camino adicional para la corriente eléctrica, aumentando la conductancia total',
        'Porque reduce automáticamente el voltaje de la fuente a la mitad',
        'Porque los electrones dejan de pasar por las otras bombillas',
      ],
      correct: 0,
      explain: 'Cada rama en paralelo suma un nuevo cauce en 1/Req = 1/R1 + 1/R2 + ..., por lo que Req siempre resulta menor que la resistencia individual más baja.',
    },
  },
  'bio-mendel': {
    gradeLevelEs: 'Biología · 3.º a 5.º año',
    everydayAnalogyEs:
      'Heredar genes es como recibir una carta de tu mamá y otra de tu papá: un rasgo recesivo (como ojos claros o sangre tipo O) puede viajar escondido en ambos padres y reaparecer en los hijos. Por eso en bancos de sangre conocer el grupo ABO salva vidas al donar.',
    plainFormulaEs:
      'En un cruce heterocigoto Aa x Aa el cuadro de Punnett da 1 AA : 2 Aa : 1 aa, con probabilidad recesiva P(aa) = 1/4 = 25% y proporción fenotípica 3:1. En grupos ABO, los alelos IA e IB son codominantes y el alelo i es recesivo (Grupo O = ii).',
    mission: {
      id: '1F',
      titleEs: 'Logra un cruce con descendencia recesiva o Grupo O',
      goalEs: 'Configura un cruce mendeliano con descendencia recesiva (aa) o explora herencia de Grupos ABO o Daltonismo ligado al X.',
      hintEs: 'Cruza dos portadores heterocigotos (por ejemplo Aa x Aa o IAi x IBi) o selecciona SANGRE_ABO / DALTONISMO_X.',
      badgeEs: 'Genetista Mendeliano',
    },
    quiz: {
      q: 'Si dos padres heterocigotos para un rasgo mendeliano (Aa x Aa) tienen descendencia, ¿cuál es la probabilidad de obtener el fenotipo recesivo (aa)?',
      options: ['1/4 (25%)', '1/2 (50%)', '3/4 (75%)'],
      correct: 0,
      explain: 'El cuadro de Punnett de Aa x Aa produce 4 combinaciones equiprobables (AA, Aa, Aa, aa), de modo que P(aa) = 1/4 = 25% y la proporción fenotípica es 3:1.',
    },
  },
  'chem-atomic': {
    gradeLevelEs: 'Química · 3.º a 5.º año',
    everydayAnalogyEs:
      'Los fuegos artificiales verdes con cobre y las lámparas amarillas de sodio en las avenidas brillan por el mismo truco: al calentar un átomo, sus electrones saltan a capas altas y, al bajar de vuelta, sueltan un destello de color único como una huella digital luminosa.',
    plainFormulaEs:
      'Cada fotón emitido lleva energía cuantizada E = h·f = h·c / λ, exactamente igual al salto entre niveles de energía. Los electrones se acomodan en capas (K, L, M) siguiendo su configuración electrónica según Z.',
    mission: {
      id: '2F',
      titleEs: 'Excita un átomo y emite su fotón espectral',
      goalEs: 'Excita un elemento químico para que su electrón salte de capa y emita un fotón con longitud de onda característica.',
      hintEs: 'Activa el botón de excitación / prueba a la llama y observa la longitud de onda λ (nm) del fotón emitido.',
      badgeEs: 'Espectroscopista Cuántico',
    },
    quiz: {
      q: '¿Por qué la prueba a la llama del sodio siempre produce luz amarilla (~589 nm) y la del cobre luz verde?',
      options: [
        'Porque cada elemento tiene saltos discretos únicos entre sus niveles de energía y emite fotones con E = h·c / λ',
        'Porque la temperatura del mechero cambia la masa de los protones en el núcleo',
        'Porque todos los átomos emiten el mismo color y solo cambia el brillo',
      ],
      correct: 0,
      explain: 'Los niveles electrónicos están cuantizados de forma única en cada elemento; al volver al estado base emiten fotones de longitud de onda λ específica.',
    },
  },
  'phys-energy': {
    gradeLevelEs: 'Física · 4.º a 5.º año',
    everydayAnalogyEs:
      'Un amortiguador de carro usa un resorte para absorber baches y disipar vibraciones, mientras un columpio de parque transforma continuamente tu altura (energía potencial) en velocidad en el punto más bajo (energía cinética) una y otra vez.',
    plainFormulaEs:
      'Ley de Hooke: F = -k·x. Periodos armónicos: T_resorte = 2π√(m/k) y T_péndulo = 2π√(L/g). Sin rozamiento, la energía mecánica total se conserva constante: Emec = Ec + Ep.',
    mission: {
      id: '3F',
      titleEs: 'Compara el péndulo fuera de la Tierra o conserva energía',
      goalEs: 'Lleva el péndulo a otro mundo (Luna, Marte o Júpiter) o almacena al menos 4.0 J de energía mecánica inicial.',
      hintEs: 'Cambia al modo péndulo y selecciona un planeta distinto a TIERRA, o aumenta la amplitud/constante k hasta superar 4.0 J.',
      badgeEs: 'Maestro de la Energía',
    },
    quiz: {
      q: 'Si llevas el mismo péndulo simple de la Tierra a la Luna (donde la gravedad g es 6 veces menor), ¿qué ocurre con su periodo T_péndulo = 2π√(L/g)?',
      options: [
        'Disminuye porque pesa menos y oscila más rápido',
        'Aumenta y oscila más lento porque g está en el denominador',
        'Permanece idéntico porque la longitud L no cambió',
      ],
      correct: 1,
      explain: 'Como T_péndulo = 2π√(L/g), al bajar la gravedad g en la Luna el periodo crece y el péndulo oscila más despacio.',
    },
  },
});

/**
 * Evalua de forma pura y determinista si la telemetria SI viva cumple la mision del modulo.
 * @param {string} moduleId
 * @param {Record<string, unknown>} [snapshot]
 * @returns {boolean}
 */
export function evaluateMission(moduleId, snapshot = {}) {
  const s = snapshot && typeof snapshot === 'object' ? snapshot : {};
  switch (moduleId) {
    case 'bio-dna':
      return Boolean(
        (isFiniteNumber(s.dnaMutIdx) && s.dnaMutIdx >= 0) ||
          (isFiniteNumber(s.dnaProg) && s.dnaProg >= 0.95),
      );
    case 'bio-neuron':
      return Boolean(s.impulseActive || s.demyelinated);
    case 'bio-microscopy':
      return Boolean(
        s.microObj === '100x-oil' && isFiniteNumber(s.cellCount) && s.cellCount >= 5,
      );
    case 'bio-cell':
      return Boolean(
        s.mitosisStageId === 'anafase' ||
          (s.cellType === 'vegetal' &&
            isFiniteNumber(s.mitosisProgress) &&
            s.mitosisProgress >= 0.36),
      );
    case 'chem-vsepr':
      return (
        Boolean(
          s.molId === 'H2O' && isFiniteNumber(s.chemTempK) && s.chemTempK >= 500,
        ) || Boolean(s.molId === 'CO2')
      );
    case 'chem-kinetics':
      return Boolean(
        s.catalyzed && isFiniteNumber(s.kinTempK) && s.kinTempK >= 400,
      );
    case 'chem-ph':
      return Boolean(
        isFiniteNumber(s.ph) &&
          s.ph >= 6.7 &&
          s.ph <= 7.5 &&
          isFiniteNumber(s.baseAddedMl) &&
          s.baseAddedMl > 5,
      );
    case 'chem-gas':
      return Boolean(isFiniteNumber(s.pressureAtm) && s.pressureAtm >= 2.5);
    case 'phys-waves':
      return Boolean(isFiniteNumber(s.phaseRad) && s.phaseRad >= 2.8);
    case 'phys-kepler':
      return Boolean(
        s.regime === 'escape' ||
          (isFiniteNumber(s.eccentricity) && s.eccentricity < 0.08),
      );
    case 'phys-projectile':
      return Boolean(s.hitsTarget === true);
    case 'phys-optics':
      return Boolean(s.totalInternalReflection === true);
    case 'bio-osmosis':
      return Boolean(
        (s.cellType === 'vegetal' && s.cellularState === 'TURGENTE') ||
          (s.cellType === 'eritrocito' &&
            s.tonicity === 'ISOTONICO' &&
            s.interacted === true) ||
          s.cellularState === 'TURGENTE',
      );
    case 'chem-stoich':
      return Boolean(
        s.isBalanced === true &&
          typeof s.productMolesFormed === 'number' &&
          s.productMolesFormed >= 2.0,
      );
    case 'phys-circuits':
      return Boolean(
        s.topology === 'paralelo' &&
          s.switchClosed === true &&
          !s.fuseBlown &&
          typeof s.totalPowerW === 'number' &&
          s.totalPowerW >= 20,
      );
    case 'bio-mendel':
      return Boolean(
        s.interacted &&
          (s.hasRecessiveOffspring ||
            s.traitId === 'SANGRE_ABO' ||
            s.traitId === 'DALTONISMO_X'),
      );
    case 'chem-atomic':
      return Boolean(
        s.excited === true &&
          typeof s.photonWavelengthNm === 'number' &&
          s.photonWavelengthNm > 0,
      );
    case 'phys-energy':
      return Boolean(
        s.interacted &&
          ((s.system === 'pendulum' && s.worldId && s.worldId !== 'TIERRA') ||
            (typeof s.totalInitialEnergyJ === 'number' && s.totalInitialEnergyJ >= 4.0)),
      );
    default:
      return false;
  }
}

function escapeMarkdownCell(value) {
  return sanitizeNoEmDash(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function formatMetricRows(metrics) {
  if (!Array.isArray(metrics) || metrics.length === 0) {
    return ['| Sin mediciones registradas | Ajusta los controles 3D para capturar telemetría SI |'];
  }
  const rows = [];
  for (const item of metrics) {
    if (Array.isArray(item)) {
      const label = escapeMarkdownCell(item[0] ?? 'Parámetro');
      const val = escapeMarkdownCell(item[1] ?? '');
      rows.push(`| ${label} | ${val} |`);
      continue;
    }
    if (item && typeof item === 'object') {
      const label = escapeMarkdownCell(item.label ?? item.name ?? item.metric ?? 'Parámetro');
      const rawVal = item.value ?? item.val ?? '';
      const unit = item.unit ? ` ${item.unit}` : '';
      const val = escapeMarkdownCell(`${rawVal}${unit}`.trim());
      rows.push(`| ${label} | ${val} |`);
      continue;
    }
    if (item !== undefined && item !== null && String(item).trim() !== '') {
      rows.push(`| Registro | ${escapeMarkdownCell(item)} |`);
    }
  }
  return rows.length > 0
    ? rows
    : ['| Sin mediciones registradas | Ajusta los controles 3D para capturar telemetría SI |'];
}

/**
 * Genera una Ficha de Laboratorio en Markdown lista para entregar o imprimir (0 rayas largas).
 * @param {object} [params]
 * @returns {string}
 */
export function generateStudentLabReportMarkdown({
  studentName = 'Estudiante',
  moduleId,
  metrics = [],
  readout = '',
  missionCompleted = false,
  completedCount = 0,
  shareUrl = '',
  exportedAt = new Date().toISOString(),
} = {}) {
  const modKey = MODULE_META[moduleId] ? moduleId : 'bio-dna';
  const meta = MODULE_META[modKey];
  const guide = BACHILLERATO_GUIDES[modKey];

  const cleanStudent = sanitizeNoEmDash(studentName || 'Estudiante').trim() || 'Estudiante';
  const cleanDate = sanitizeNoEmDash(exportedAt || new Date().toISOString()).trim();
  const totalModules = Object.keys(MODULE_META).length;
  const safeCompleted = Number.isFinite(Number(completedCount))
    ? Math.max(0, Math.min(totalModules, Math.trunc(Number(completedCount))))
    : 0;
  const cleanReadout = sanitizeNoEmDash(readout).trim();
  const cleanShareUrl = sanitizeNoEmDash(shareUrl).trim();

  const missionStatusText = missionCompleted
    ? `Completada (Insignia: ${guide.mission.badgeEs})`
    : `En progreso (Pista: ${guide.mission.hintEs})`;

  const lines = [
    `# Ficha de Laboratorio: ${meta.titleEs}`,
    '',
    `- **Estudiante:** ${cleanStudent}`,
    `- **Área y nivel:** ${guide.gradeLevelEs}`,
    `- **Fecha:** ${cleanDate}`,
    `- **Racha de misiones:** ${safeCompleted}/${totalModules}`,
    '',
    '## En tu día a día',
    guide.everydayAnalogyEs,
    '',
    '## Idea clave y fórmula sencilla',
    guide.plainFormulaEs,
    '',
    '## Mediciones SI obtenidas',
    '| Variable / Indicador | Valor medido |',
    '| --- | --- |',
    ...formatMetricRows(metrics),
  ];

  if (cleanReadout) {
    lines.push('', `**Lectura del laboratorio:** ${cleanReadout}`);
  }

  lines.push(
    '',
    `## Misión Interactiva (${guide.mission.id}): ${guide.mission.titleEs}`,
    `- **Objetivo:** ${guide.mission.goalEs}`,
    `- **Estado:** ${missionStatusText}`,
  );

  const bridge = getConceptBridge(modKey);
  if (bridge) {
    lines.push(
      '',
      '## Puente Interdisciplinario',
      `- **Conexión:** ${bridge.bridgeTitleEs}`,
      `- **Módulo conectado:** ${bridge.connectedLabelEs}`,
      '',
      bridge.bridgeInsightEs,
    );
  }

  const homeLab = getHomeLabExperiment(modKey);
  if (homeLab) {
    lines.push(
      '',
      '## Experimento Casero Seguro',
      `**${homeLab.titleEs}** (${homeLab.durationMin} min)`,
      '',
      '**Materiales:**',
      ...homeLab.materialsEs.map((item) => `- ${item}`),
      '',
      '**Pasos:**',
      ...homeLab.stepsEs.map((step, idx) => `${idx + 1}. ${step}`),
      '',
      `**Observación:** ${homeLab.observationEs}`,
      '',
      `**Seguridad:** ${homeLab.safetyEs}`,
    );
  }

  lines.push(
    '',
    '## Pregunta de reflexión',
    `**${guide.quiz.q}**`,
    '',
    `- [ ] A) ${guide.quiz.options[0]}`,
    `- [ ] B) ${guide.quiz.options[1]}`,
    `- [ ] C) ${guide.quiz.options[2]}`,
    '',
    '**Tu explicación breve:** _Escribe aquí por qué elegiste esa respuesta usando tus mediciones._',
    '',
    '## Enlace reproducible del experimento',
    cleanShareUrl ? `- ${cleanShareUrl}` : '- Sin enlace adjunto (exportado en modo local)',
    '',
  );

  return sanitizeNoEmDash(lines.join('\n'));
}
