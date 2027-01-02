/**
 * @fileoverview Detectores de errores conceptuales frecuentes (trampas de examen de Bachillerato)
 * para los 6 modulos de Fisica en open-science-3d-lab.
 * ES module puro, 0 dependencias externas, sin rayas largas.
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

function toFiniteNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export const PHYS_MISCONCEPTIONS = deepFreeze({
  'phys-waves': [
    {
      id: 'waves-mass-transport',
      mythEs: 'Las olas y ondas trasladan agua o materia de un extremo del estanque al otro.',
      truthEs:
        'Una onda mecanica transporta energia y fase, no masa neta. Cada particula del medio oscila alrededor de su posicion de equilibrio mientras la perturbacion avanza.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 16 (Ondas)',
      triggerHintEs: 'Observa un punto fijo en la malla 3D: sube y baja en su lugar mientras las crestas se desplazan.',
    },
    {
      id: 'waves-destructive-energy-lost',
      mythEs: 'En la interferencia destructiva la energia de ambas ondas desaparece para siempre.',
      truthEs:
        'La cancelacion ocurre solo donde las crestas coinciden con valles (desfase cercano a pi rad). La energia se redistribuye hacia las zonas de interferencia constructiva.',
      bookSourceEs: 'Feynman Lectures Vol. I, Cap. 28-29 (Interferencia)',
      triggerHintEs: 'Ajusta el desfase cerca de 3.14 rad (180°) y compara los nodos planos con las regiones vecinas de mayor amplitud.',
    },
    {
      id: 'waves-freq-changes-speed',
      mythEs: 'Si duplicas la frecuencia de una onda en el mismo medio, tambien se duplica su rapidez de propagacion.',
      truthEs:
        'La rapidez v depende del medio, no de la fuente. Como lambda = v / f, al duplicar la frecuencia f la longitud de onda lambda se reduce a la mitad.',
      bookSourceEs: 'Serway & Jewett, Fisica para Ciencias e Ingenieria, Cap. 16',
      triggerHintEs: 'Sube la frecuencia y verifica que las crestas se juntan (lambda menor) sin cambiar la rapidez del medio.',
    },
  ],
  'phys-kepler': [
    {
      id: 'kepler-zero-gravity-orbit',
      mythEs: 'Los astronautas flotan en orbita porque alla arriba la gravedad es cero.',
      truthEs:
        'En orbita baja la gravedad sigue siendo muy intensa (~90% de la superficial). Flotan porque la nave y los astronautas estan en caida libre continua alrededor de la Tierra.',
      bookSourceEs: 'Feynman Lectures Vol. I, Cap. 7 (La teoria de la gravitacion)',
      triggerHintEs: 'En una orbita cerrada (e < 1), el cuerpo cae todo el tiempo hacia el foco mientras su rapidez tangencial evita el choque.',
    },
    {
      id: 'kepler-escape-means-no-gravity',
      mythEs: 'Al alcanzar la velocidad de escape el planeta deja de atraer al satelite por completo.',
      truthEs:
        'La fuerza gravitatoria F = GMm/r² nunca es cero a distancia finita. Simplemente la energia mecanica total pasa a ser >= 0 y el cuerpo no vuelve a caer en orbita cerrada.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 13 (Gravitacion)',
      triggerHintEs: 'Prueba aumentar la velocidad inicial hasta el regimen de escape (e >= 1) y nota como la trayectoria se abre.',
    },
    {
      id: 'kepler-constant-speed-ellipse',
      mythEs: 'Un planeta en orbita eliptica se mueve siempre con la misma rapidez.',
      truthEs:
        'Por la Segunda Ley de Kepler (conservacion del momento angular), el planeta acelera en el perihelio (cerca del foco) y frena en el afelio (lejos del foco).',
      bookSourceEs: 'Tipler & Mosca, Fisica para la Ciencia y la Tecnologia, Cap. 11',
      triggerHintEs: 'Crea una orbita excentrica (e entre 0.25 y 0.8) y compara la rapidez cuando pasa cerca vs lejos del astro central.',
    },
  ],
  'phys-projectile': [
    {
      id: 'proj-apex-zero-accel',
      mythEs: 'En el punto mas alto (apice), tanto la velocidad total como la aceleracion valen cero.',
      truthEs:
        'En el apice solo la componente vertical de la velocidad (vy) es cero. La componente horizontal vx sigue constante y la aceleracion de gravedad g sigue apuntando hacia abajo (~9.81 m/s²).',
      bookSourceEs: 'Feynman Lectures Vol. I, Cap. 4 y OpenStax Vol. 1, Cap. 4',
      triggerHintEs: 'Observa la cima de la parabola: la trayectoria sigue avanzando en horizontal porque vx no desaparece.',
    },
    {
      id: 'proj-heavier-falls-faster',
      mythEs: 'Sin resistencia del aire, un proyectil mas pesado cae mucho antes que uno liviano.',
      truthEs:
        'La masa se cancela en F = m·g = m·a. En ausencia de arrastre aerodinamico, ambos comparten exactamente la misma aceleracion vertical g y el mismo tiempo de vuelo.',
      bookSourceEs: 'Halliday, Resnick & Walker, Fundamentos de Fisica, Cap. 4',
      triggerHintEs: 'La parabola depende de la rapidez inicial v0, el angulo y g, no de la masa del proyectil.',
    },
    {
      id: 'proj-angle-90-max-range',
      mythEs: 'Mientras mayor sea el angulo de lanzamiento (cercano a 90°), mayor sera el alcance horizontal.',
      truthEs:
        'En suelo plano sin friccion, el alcance es R = (v0² · sin(2·theta)) / g. El maximo ocurre a 45°; a 90° el cuerpo sube mucho pero el alcance horizontal es casi cero.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 4 (Movimiento en 2D)',
      triggerHintEs: 'Compara un disparo de 75° o 85° con uno de 45° usando la misma rapidez inicial.',
    },
  ],
  'phys-optics': [
    {
      id: 'optics-tir-air-to-glass',
      mythEs: 'La Reflexion Interna Total puede ocurrir cuando la luz pasa del aire (n=1.00) al vidrio (n=1.52) con un angulo muy grande.',
      truthEs:
        'Imposible: la Reflexion Interna Total exige viajar de un medio de mayor indice a uno de menor indice (n1 > n2). De aire a vidrio el rayo siempre se refracta acercandose a la normal.',
      bookSourceEs: 'Feynman Lectures Vol. I, Cap. 26-27 (Optica y principio de tiempo minimo)',
      triggerHintEs: 'Para ver reflexion total como en una fibra optica, invierte los medios de modo que n1 > n2 y supera el angulo critico.',
    },
    {
      id: 'optics-normal-zero-bend',
      mythEs: 'Cuando la luz entra perpendicular (0° respecto a la normal) a un vidrio, se desvia igual que a 45°.',
      truthEs:
        'A incidencia normal theta1 = 0°, la ley de Snell da sin(theta2) = 0, asi que theta2 = 0°. La luz cambia de rapidez dentro del vidrio, pero no cambia de direccion.',
      bookSourceEs: 'OpenStax University Physics Vol. 3, Cap. 1 (Naturaleza de la luz)',
      triggerHintEs: 'Coloca el angulo de incidencia cerca de 0° y confirma que el rayo atraviesa recto la frontera.',
    },
    {
      id: 'optics-angle-from-surface',
      mythEs: 'En la Ley de Snell se usa el angulo entre el rayo y la superficie plana.',
      truthEs:
        'En n1·sin(theta1) = n2·sin(theta2), ambos angulos se miden siempre respecto a la recta normal (perpendicular) a la frontera, no respecto a la superficie.',
      bookSourceEs: 'Serway & Jewett, Fisica para Ciencias e Ingenieria, Cap. 35',
      triggerHintEs: 'Verifica el rayo respecto a la linea punteada vertical (normal) antes de sustituir en sin(theta).',
    },
  ],
  'phys-circuits': [
    {
      id: 'circuits-parallel-increases-r',
      mythEs: 'Conectar una resistencia o bombillo adicional en paralelo aumenta la resistencia equivalente del circuito.',
      truthEs:
        'Ocurre lo contrario: cada rama paralela abre un camino extra para la carga. Como 1/Req = 1/R1 + 1/R2, la resistencia equivalente disminuye y la corriente total de la fuente sube.',
      bookSourceEs: 'OpenStax University Physics Vol. 2, Cap. 10 (Circuitos DC)',
      triggerHintEs: 'Agrega una rama en paralelo y compara Req con el valor de una sola resistencia.',
    },
    {
      id: 'circuits-current-consumed',
      mythEs: 'La corriente electrica se gasta dentro del primer bombillo y llega menos corriente al resto de un circuito en serie.',
      truthEs:
        'Por conservacion de la carga, en un circuito en serie la corriente I es exactamente la misma en cada componente. Lo que se reparte y consume es el voltaje (energia por carga).',
      bookSourceEs: 'Halliday, Resnick & Walker, Fundamentos de Fisica, Cap. 27',
      triggerHintEs: 'En modo serie, mide la corriente antes y despues de cada resistencia: el valor en amperios se mantiene igual.',
    },
    {
      id: 'circuits-series-keeps-voltage',
      mythEs: 'Dos bombillos en serie reciben ambos el voltaje completo de la bateria.',
      truthEs:
        'En serie el voltaje de la fuente se divide entre las resistencias (V = I·R1 + I·R2). Solo en paralelo cada rama recibe el mismo voltaje completo de la bateria.',
      bookSourceEs: 'Serway & Jewett, Fisica para Ciencias e Ingenieria, Cap. 28',
      triggerHintEs: 'Cambia entre serie y paralelo para notar como cambia la caida de voltaje por rama.',
    },
  ],
  'phys-energy': [
    {
      id: 'energy-turning-point-zero-accel',
      mythEs: 'En el punto de maxima elongacion de un resorte o pendulo, como la velocidad instantanea es v = 0, la aceleracion tambien es cero.',
      truthEs:
        'Falso: en el extremo de la oscilacion la velocidad se anula solo un instante, pero la fuerza restauradora |F| = k*|x| y la aceleracion alcanzan su valor MAXIMO.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 15 (Oscilaciones y MAS)',
      triggerHintEs: 'Observa el oscilador en x = +A o x = -A: alli v = 0 mientras la aceleracion apunta al equilibrio con magnitud maxima.',
    },
    {
      id: 'energy-pendulum-vs-spring-mass',
      mythEs: 'Colgar el doble de masa en un pendulo simple cambia su periodo T = 2*pi*sqrt(L/g).',
      truthEs:
        'Falso: en el pendulo simple la masa se cancela y el periodo solo depende de L y g. En cambio, en un resorte T = 2*pi*sqrt(m/k) la masa si aumenta el periodo y la gravedad no lo afecta.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 15 (Pendulo simple y sistema masa-resorte)',
      triggerHintEs: 'Selecciona el sistema pendulo y varia la masa para comprobar que T no cambia.',
    },
    {
      id: 'energy-damping-destroys-energy',
      mythEs: 'Cuando un oscilador se frena por roce o amortiguamiento, la energia desaparece violando la conservacion.',
      truthEs:
        'Falso: la energia mecanica macroscopica no se destruye, sino que se transforma integramente en energia termica microscopica del aire y el soporte.',
      bookSourceEs: 'OpenStax University Physics Vol. 1, Cap. 8 y Cap. 15 (Conservacion de la energia)',
      triggerHintEs: 'Activa amortiguamiento (dampingRatio > 0) y revisa como crece la energia termica disipada.',
    },
  ],
});

/**
 * Selecciona dinamicamente la trampa de examen mas relevante segun la telemetria viva del modulo.
 * @param {string} moduleId
 * @param {Record<string, unknown>} [liveState]
 * @returns {{ id: string, mythEs: string, truthEs: string, bookSourceEs: string, triggerHintEs: string } | null}
 */
export function detectPhysMisconception(moduleId, liveState = {}) {
  const list = PHYS_MISCONCEPTIONS[moduleId];
  if (!list || list.length === 0) return null;

  const s = liveState && typeof liveState === 'object' ? liveState : {};

  switch (moduleId) {
    case 'phys-waves': {
      const phaseRad = toFiniteNumber(s.phaseRad ?? s.phase);
      const freqHz = toFiniteNumber(s.freqHz ?? s.frequencyHz ?? s.frequency);
      if (phaseRad !== null && phaseRad >= 2.2) return list[1];
      if (freqHz !== null && freqHz >= 2.5) return list[2];
      return list[0];
    }
    case 'phys-kepler': {
      const e = toFiniteNumber(s.eccentricity ?? s.e);
      if (s.regime === 'escape' || (e !== null && e >= 1)) return list[1];
      if (e !== null && e >= 0.2) return list[2];
      return list[0];
    }
    case 'phys-projectile': {
      const angleDeg = toFiniteNumber(s.angleDeg ?? s.angle ?? s.thetaDeg);
      const massKg = toFiniteNumber(s.massKg ?? s.mass);
      if (angleDeg !== null && angleDeg >= 65) return list[2];
      if (massKg !== null && massKg >= 5) return list[1];
      return list[0];
    }
    case 'phys-optics': {
      const n1 = toFiniteNumber(s.n1);
      const n2 = toFiniteNumber(s.n2);
      const theta1 = toFiniteNumber(s.theta1Deg ?? s.angleDeg ?? s.incidenceDeg);
      if (n1 !== null && n2 !== null && n1 < n2 && theta1 !== null && theta1 >= 35) {
        return list[0];
      }
      if (theta1 !== null && Math.abs(theta1) <= 5) {
        return list[1];
      }
      if (theta1 !== null && theta1 > 5 && theta1 < 35) {
        return list[2];
      }
      return list[0];
    }
    case 'phys-circuits': {
      const mode = String(s.topology ?? s.mode ?? s.connection ?? '').toLowerCase();
      if (mode.includes('par')) return list[0];
      if (mode.includes('ser')) {
        const voltage = toFiniteNumber(s.voltageV ?? s.voltage);
        if (voltage !== null && voltage >= 12) return list[2];
        return list[1];
      }
      return list[0];
    }
    case 'phys-energy': {
      const dampingRatio = toFiniteNumber(s.dampingRatio ?? s.damping);
      if (dampingRatio !== null && dampingRatio > 0) return list[2];
      const system = String(s.system ?? s.mode ?? '').trim().toLowerCase();
      if (system === 'pendulum' || system === 'pendulo') return list[1];
      return list[0];
    }
    default:
      return list[0];
  }
}
