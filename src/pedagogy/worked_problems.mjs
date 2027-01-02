/**
 * @fileoverview Generador dinamico de problemas resueltos paso a paso (4 pasos de pizarra)
 * para los 15 modulos de open-science-3d-lab (Biologia, Quimica y Fisica).
 * ES module puro, 0 dependencias externas, unidades SI y sin rayas largas.
 */

const R_GAS_L_ATM = 0.082057;
const G_ACCEL = 9.81;
const G_CONST = 6.674e-11;
const EARTH_MASS = 5.972e24;
const EARTH_RADIUS_M = 6.371e6;

function numOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function fmt(value, decimals = 2) {
  if (!Number.isFinite(value)) return '0';
  return Number(value).toFixed(decimals);
}

function sanitize(text) {
  return String(text ?? '')
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-');
}

function buildResult({ moduleId, titleEs, bookRefEs, problemStatementEs, stepsEs, finalAnswerEs }) {
  return {
    moduleId,
    titleEs: sanitize(titleEs),
    bookRefEs: sanitize(bookRefEs),
    problemStatementEs: sanitize(problemStatementEs),
    stepsEs: stepsEs.map((s) => sanitize(s)),
    finalAnswerEs: sanitize(finalAnswerEs),
  };
}

/**
 * Construye una solucion guiada de 4 pasos (Datos, Formula, Sustitucion, Interpretacion)
 * usando la telemetria viva del modulo con valores por defecto realistas.
 * @param {string} moduleId
 * @param {Record<string, unknown>} [liveState]
 */
export function buildWorkedProblem(moduleId, liveState = {}) {
  const s = liveState && typeof liveState === 'object' ? liveState : {};

  switch (moduleId) {
    case 'bio-dna': {
      const dnaLen = Math.max(3, Math.round(numOr(s.dnaLengthBp ?? s.lengthBp, 18)));
      const codons = Math.floor(dnaLen / 3);
      const gcPct = Math.min(100, Math.max(0, numOr(s.gcContentPct ?? s.gcPct, 50)));
      const atPct = 100 - gcPct;
      const gPct = gcPct / 2;
      const aPct = atPct / 2;
      return buildResult({
        moduleId,
        titleEs: 'Regla de Chargaff y codones de ARNm',
        bookRefEs: 'OpenStax Biology 2e, Cap. 14 y 15 (ADN y Transcripcion)',
        problemStatementEs: `Una secuencia codificante de ADN mide ${dnaLen} pares de bases y presenta ${fmt(gcPct, 1)}% de contenido G+C. Cuantos codones completos origina en el ARNm y que porcentaje corresponde a Adenina (A)?`,
        stepsEs: [
          `Paso 1 (Datos): L = ${dnaLen} pb, G+C = ${fmt(gcPct, 1)}%. Cada codon consta de 3 bases consecutivas.`,
          'Paso 2 (Formula): Codones = floor(L / 3). Por Chargaff, A = T y G = C, con A + T + G + C = 100%.',
          `Paso 3 (Sustitucion): Codones = ${dnaLen} / 3 = ${codons}. A+T = 100% - ${fmt(gcPct, 1)}% = ${fmt(atPct, 1)}%, entonces %A = ${fmt(atPct, 1)}% / 2 = ${fmt(aPct, 1)}% (y %G = ${fmt(gPct, 1)}%).`,
          `Paso 4 (Interpretacion): Al transcribir a ARNm cada Timina (T) pasa a Uracilo (U) y se forman ${codons} tripletas para traducir aminoacidos.`,
        ],
        finalAnswerEs: `${codons} codones completos; %A = ${fmt(aPct, 1)}%, %T = ${fmt(aPct, 1)}%, %G = ${fmt(gPct, 1)}%, %C = ${fmt(gPct, 1)}%.`,
      });
    }

    case 'bio-neuron': {
      const myelinated = s.demyelinated === true ? false : s.myelinated !== false;
      const speedMs = numOr(s.conductionSpeedMs ?? s.velocityMs, myelinated ? 95 : 12);
      const lengthCm = Math.max(1, numOr(s.axonLengthCm ?? s.lengthCm, 80));
      const lengthM = lengthCm / 100;
      const timeMs = (lengthM / Math.max(0.1, speedMs)) * 1000;
      return buildResult({
        moduleId,
        titleEs: 'Tiempo de conduccion del potencial de accion',
        bookRefEs: 'OpenStax Biology 2e, Cap. 35 (Sistema Nervioso)',
        problemStatementEs: `Un impulso nervioso recorre un axon de ${fmt(lengthCm, 1)} cm ${myelinated ? 'con mielina' : 'desmielinizado'} a una rapidez de ${fmt(speedMs, 1)} m/s. Cuanto tarda en llegar a la sinapsis en milisegundos?`,
        stepsEs: [
          `Paso 1 (Datos): d = ${fmt(lengthCm, 1)} cm = ${fmt(lengthM, 3)} m; v = ${fmt(speedMs, 1)} m/s (${myelinated ? 'conduccion saltatoria' : 'conduccion continua'}).`,
          'Paso 2 (Formula): t = d / v, luego convertir segundos a milisegundos multiplicando por 1000.',
          `Paso 3 (Sustitucion): t = ${fmt(lengthM, 3)} m / ${fmt(speedMs, 1)} m/s = ${fmt(lengthM / Math.max(0.1, speedMs), 5)} s = ${fmt(timeMs, 2)} ms.`,
          `Paso 4 (Interpretacion): ${myelinated ? 'La mielina permite saltos entre nodos de Ranvier y logra una respuesta casi instantanea.' : 'Sin mielina se fuga corriente a lo largo de la membrana y el retardo crece drasticamente.'}`,
        ],
        finalAnswerEs: `t = ${fmt(timeMs, 2)} ms.`,
      });
    }

    case 'bio-microscopy': {
      const wavelengthNm = Math.max(200, numOr(s.wavelengthNm ?? s.lambdaNm, 510));
      const na = Math.max(0.1, numOr(s.na ?? s.numericalAperture, s.microObj === '100x-oil' ? 1.4 : 0.65));
      const dUm = (0.61 * (wavelengthNm / 1000)) / na;
      const dNm = dUm * 1000;
      return buildResult({
        moduleId,
        titleEs: 'Limite de resolucion de Abbe / Rayleigh',
        bookRefEs: 'OpenStax Biology 2e, Cap. 4 y Principios de Microscopia Optica',
        problemStatementEs: `Un microscopio opera con luz de longitud de onda ${fmt(wavelengthNm, 0)} nm y apertura numerica NA = ${fmt(na, 2)}. Cual es la distancia minima resoluble entre dos estructuras?`,
        stepsEs: [
          `Paso 1 (Datos): lambda = ${fmt(wavelengthNm, 0)} nm = ${fmt(wavelengthNm / 1000, 3)} um; NA = ${fmt(na, 2)}.`,
          'Paso 2 (Formula): Criterio de Rayleigh: d = (0.61 * lambda) / NA.',
          `Paso 3 (Sustitucion): d = (0.61 * ${fmt(wavelengthNm, 0)} nm) / ${fmt(na, 2)} = ${fmt(dNm, 1)} nm = ${fmt(dUm, 3)} um.`,
          `Paso 4 (Interpretacion): Mientras mayor sea NA (por ejemplo 1.40 con aceite de inmersion), menor es d y mayor el detalle visible.`,
        ],
        finalAnswerEs: `d = ${fmt(dNm, 1)} nm (${fmt(dUm, 3)} um).`,
      });
    }

    case 'bio-cell': {
      const parentChromosomes = Math.max(2, Math.round(numOr(s.diploidN ?? s.chromosomes, 46)));
      const stageId = String(s.mitosisStageId ?? s.stage ?? 'metafase').toLowerCase();
      const progressPct = Math.min(100, Math.max(0, numOr(s.mitosisProgress ?? s.progress, 0.5) * (numOr(s.mitosisProgress ?? s.progress, 0.5) <= 1 ? 100 : 1)));
      const chromatidsAtG2 = parentChromosomes * 2;
      return buildResult({
        moduleId,
        titleEs: 'Balance de cromosomas y cromatidas en Mitosis',
        bookRefEs: 'OpenStax Biology 2e, Cap. 10 (Reproduccion Celular)',
        problemStatementEs: `Una celula diploide con 2n = ${parentChromosomes} cromosomas avanza por mitosis (fase actual: ${stageId}, progreso ${fmt(progressPct, 0)}%). Cuantas cromatidas existen antes de separarse y cuantos cromosomas recibe cada celula hija?`,
        stepsEs: [
          `Paso 1 (Datos): 2n = ${parentChromosomes} cromosomas; fase observada = ${stageId}; progreso = ${fmt(progressPct, 0)}%.`,
          'Paso 2 (Formula): Tras la fase S cada cromosoma tiene 2 cromatidas hermanas: Cromatidas = 2 * (2n). En mitosis, cada hija conserva 2n.',
          `Paso 3 (Sustitucion): Cromatidas en Profase/Metafase = 2 * ${parentChromosomes} = ${chromatidsAtG2}. Tras Telofase/Citocinesis: 2 celulas hijas de ${parentChromosomes} cromosomas cada una.`,
          'Paso 4 (Interpretacion): La mitosis es una division ecuacional; el numero total de cromosomas no se reduce a la mitad (eso ocurre en meiosis).',
        ],
        finalAnswerEs: `${chromatidsAtG2} cromatidas antes de Anafase; 2 celulas hijas con ${parentChromosomes} cromosomas cada una.`,
      });
    }

    case 'bio-osmosis': {
      const cIn = Math.max(0.01, numOr(s.cInM ?? s.intracellularM ?? s.cCellM, 0.3));
      const cOut = Math.max(0.01, numOr(s.cOutM ?? s.extracellularM ?? s.cSolM, 0.1));
      const tempK = Math.max(200, numOr(s.tempK ?? s.temperatureK, 298));
      const deltaC = cIn - cOut;
      const piBar = Math.abs(deltaC) * R_GAS_L_ATM * tempK * 1.01325;
      const tonicity =
        Math.abs(deltaC) < 0.01 ? 'isotonica' : cOut > cIn ? 'hipertonica' : 'hipotonica';
      const direction =
        tonicity === 'isotonica'
          ? 'equilibrio dinamico sin flujo neto'
          : tonicity === 'hipertonica'
            ? 'salida neta de agua (la celula se encoge)'
            : 'entrada neta de agua (la celula se hincha)';
      return buildResult({
        moduleId,
        titleEs: 'Presion osmotica (van t Hoff) y tonicidad',
        bookRefEs: 'OpenStax Biology 2e, Cap. 5 (Transporte de Membrana)',
        problemStatementEs: `Una celula con concentracion interna ${fmt(cIn, 2)} M se sumerge en una solucion externa de ${fmt(cOut, 2)} M a ${fmt(tempK, 1)} K. Calcula la diferencia de presion osmotica ideal (i = 1) e indica la direccion del agua.`,
        stepsEs: [
          `Paso 1 (Datos): c_in = ${fmt(cIn, 2)} M, c_out = ${fmt(cOut, 2)} M, T = ${fmt(tempK, 1)} K, R = 0.08206 L*atm/(mol*K).`,
          'Paso 2 (Formula): delta_pi = |c_in - c_out| * R * T (y 1 atm = 1.01325 bar).',
          `Paso 3 (Sustitucion): |delta_c| = ${fmt(Math.abs(deltaC), 2)} M; delta_pi = ${fmt(Math.abs(deltaC) * R_GAS_L_ATM * tempK, 2)} atm = ${fmt(piBar, 2)} bar.`,
          `Paso 4 (Interpretacion): La solucion externa es ${tonicity}, por lo que ocurre ${direction}.`,
        ],
        finalAnswerEs: `delta_pi = ${fmt(piBar, 2)} bar; medio externo ${tonicity} (${direction}).`,
      });
    }

    case 'chem-vsepr': {
      const molId = String(s.molId ?? 'H2O').toUpperCase();
      const tempK = Math.max(100, numOr(s.chemTempK ?? s.tempK, 300));
      const presets = {
        H2O: { bp: 2, lp: 2, angle: '104.5°', geom: 'angular (bent)', polar: 'polar' },
        CO2: { bp: 2, lp: 0, angle: '180°', geom: 'lineal', polar: 'apolar (dipolos opuestos se cancelan)' },
        CH4: { bp: 4, lp: 0, angle: '109.5°', geom: 'tetraedrica', polar: 'apolar (simetrica)' },
        NH3: { bp: 3, lp: 1, angle: '107°', geom: 'piramidal trigonal', polar: 'polar' },
      };
      const info = presets[molId] ?? presets.H2O;
      const steric = info.bp + info.lp;
      return buildResult({
        moduleId,
        titleEs: `Geometria VSEPR y polaridad de ${molId}`,
        bookRefEs: 'OpenStax Chemistry 2e, Cap. 7 (Enlace y Geometria Molecular)',
        problemStatementEs: `Determina el numero esterico, el angulo aproximado de enlace y la polaridad de la molecula ${molId} a T = ${fmt(tempK, 0)} K.`,
        stepsEs: [
          `Paso 1 (Datos): Molecula ${molId}; pares enlazantes (regiones) = ${info.bp}, pares libres centrales = ${info.lp}, T = ${fmt(tempK, 0)} K.`,
          'Paso 2 (Formula): Numero esterico (SN) = regiones enlazantes + pares libres del atomo central.',
          `Paso 3 (Sustitucion): SN = ${info.bp} + ${info.lp} = ${steric}. Esta repulsion produce geometria ${info.geom} con angulo ~${info.angle}.`,
          `Paso 4 (Interpretacion): Por su simetria de enlaces y pares libres, ${molId} es ${info.polar}. La temperatura de ${fmt(tempK, 0)} K solo incrementa su vibracion termica.`,
        ],
        finalAnswerEs: `SN = ${steric}, geometria ${info.geom} (${info.angle}), ${info.polar}.`,
      });
    }

    case 'chem-kinetics': {
      const tempK = Math.max(150, numOr(s.kinTempK ?? s.tempK, 350));
      const catalyzed = Boolean(s.catalyzed);
      const eaKj = numOr(s.eaKjMol ?? s.eaKj, catalyzed ? 42 : 75);
      const rKj = 8.314e-3;
      const exponent = -eaKj / (rKj * tempK);
      const relFactor = Math.exp(exponent);
      return buildResult({
        moduleId,
        titleEs: 'Factor de Boltzmann / Arrhenius en cinetica quimica',
        bookRefEs: 'OpenStax Chemistry 2e, Cap. 12 (Cinetica)',
        problemStatementEs: `Una reaccion opera a T = ${fmt(tempK, 0)} K con energia de activacion Ea = ${fmt(eaKj, 1)} kJ/mol (${catalyzed ? 'con catalizador' : 'sin catalizador'}). Cual es el exponente -Ea/(RT) y la fraccion relativa de choques efectivos?`,
        stepsEs: [
          `Paso 1 (Datos): T = ${fmt(tempK, 0)} K, Ea = ${fmt(eaKj, 1)} kJ/mol, R = 0.008314 kJ/(mol*K).`,
          'Paso 2 (Formula): Ecuacion de Arrhenius: k = A * exp(-Ea / (R * T)).',
          `Paso 3 (Sustitucion): -Ea / (R*T) = -${fmt(eaKj, 1)} / (0.008314 * ${fmt(tempK, 0)}) = ${fmt(exponent, 2)}; exp(${fmt(exponent, 2)}) = ${relFactor.toExponential(2)}.`,
          `Paso 4 (Interpretacion): ${catalyzed ? 'El catalizador redujo la barrera Ea y disparo el numero de choques exitosos por segundo.' : 'Sin catalizador la barrera es mas alta; subir T o catalizar aumenta drasticamente la rapidez k.'}`,
        ],
        finalAnswerEs: `Factor exp(-Ea/RT) = ${relFactor.toExponential(2)} (exponente = ${fmt(exponent, 2)}).`,
      });
    }

    case 'chem-ph': {
      const ph = Math.min(14, Math.max(0, numOr(s.ph, 7)));
      const poh = 14 - ph;
      const hConc = Math.pow(10, -ph);
      const nature =
        Math.abs(ph - 7) < 0.2 ? 'neutra' : ph < 7 ? 'acida' : 'basica (alcalina)';
      return buildResult({
        moduleId,
        titleEs: 'Calculo de pH, pOH y concentracion [H+]',
        bookRefEs: 'OpenStax Chemistry 2e, Cap. 14 (Equilibrios Acido-Base)',
        problemStatementEs: `Una disolucion acuosa a 25 °C marca pH = ${fmt(ph, 2)}. Determina su concentracion de iones [H+], su pOH y si la mezcla es acida, neutra o basica.`,
        stepsEs: [
          `Paso 1 (Datos): pH = ${fmt(ph, 2)} a 25 °C (Kw = 1.0e-14).`,
          'Paso 2 (Formula): [H+] = 10^(-pH) y pH + pOH = 14.',
          `Paso 3 (Sustitucion): [H+] = 10^(-${fmt(ph, 2)}) = ${hConc.toExponential(2)} M; pOH = 14 - ${fmt(ph, 2)} = ${fmt(poh, 2)}.`,
          `Paso 4 (Interpretacion): Como pH ${ph < 7 ? '< 7' : ph > 7 ? '> 7' : '= 7'}, la solucion es ${nature}. Cada unidad de pH cambia [H+] por un factor de 10.`,
        ],
        finalAnswerEs: `[H+] = ${hConc.toExponential(2)} M; pOH = ${fmt(poh, 2)}; solucion ${nature}.`,
      });
    }

    case 'chem-gas': {
      const nMol = Math.max(0.01, numOr(s.nMol ?? s.moles, 1.0));
      const tempK = Math.max(50, numOr(s.tempK ?? s.temperatureK, 300));
      const volL = Math.max(0.1, numOr(s.volumeL ?? s.volL, 10.0));
      const pressureAtm = numOr(s.pressureAtm, (nMol * R_GAS_L_ATM * tempK) / volL);
      return buildResult({
        moduleId,
        titleEs: 'Ley de los Gases Ideales (PV = nRT)',
        bookRefEs: 'OpenStax Chemistry 2e, Cap. 9 (Gases)',
        problemStatementEs: `Un recipiente contiene ${fmt(nMol, 2)} mol de gas ideal en un volumen de ${fmt(volL, 2)} L a ${fmt(tempK, 1)} K. Calcula la presion en atmosferas.`,
        stepsEs: [
          `Paso 1 (Datos): n = ${fmt(nMol, 2)} mol, V = ${fmt(volL, 2)} L, T = ${fmt(tempK, 1)} K, R = 0.08206 L*atm/(mol*K).`,
          'Paso 2 (Formula): P = (n * R * T) / V.',
          `Paso 3 (Sustitucion): P = (${fmt(nMol, 2)} * 0.08206 * ${fmt(tempK, 1)}) / ${fmt(volL, 2)} = ${fmt(pressureAtm, 2)} atm.`,
          `Paso 4 (Interpretacion): Si mantienes n y T constantes y reduces V a la mitad, la presion se duplica porque aumentan los choques contra las paredes.`,
        ],
        finalAnswerEs: `P = ${fmt(pressureAtm, 2)} atm.`,
      });
    }

    case 'chem-stoich': {
      const nH2 = Math.max(0, numOr(s.molesH2 ?? s.nH2 ?? s.reactantA, 4.0));
      const nO2 = Math.max(0, numOr(s.molesO2 ?? s.nO2 ?? s.reactantB, 1.5));
      const maxH2OFromH2 = nH2;
      const maxH2OFromO2 = 2 * nO2;
      const limiting = maxH2OFromH2 <= maxH2OFromO2 ? 'H2' : 'O2';
      const molesH2O = Math.min(maxH2OFromH2, maxH2OFromO2);
      const gramsH2O = molesH2O * 18.015;
      return buildResult({
        moduleId,
        titleEs: 'Estequiometria y reactivo limitante (2 H2 + O2 -> 2 H2O)',
        bookRefEs: 'OpenStax Chemistry 2e, Cap. 4 (Estequiometria)',
        problemStatementEs: `Se hacen reaccionar ${fmt(nH2, 2)} mol de H2 con ${fmt(nO2, 2)} mol de O2 segun 2 H2 + O2 -> 2 H2O. Cual es el reactivo limitante y cuanta agua (mol y g) se produce?`,
        stepsEs: [
          `Paso 1 (Datos): n(H2) = ${fmt(nH2, 2)} mol, n(O2) = ${fmt(nO2, 2)} mol, M(H2O) = 18.015 g/mol.`,
          'Paso 2 (Formula): Relacion molar 2:1:2. El reactivo que produce menos moles de H2O es el limitante.',
          `Paso 3 (Sustitucion): Desde H2 se forman ${fmt(maxH2OFromH2, 2)} mol H2O; desde O2 se forman 2 * ${fmt(nO2, 2)} = ${fmt(maxH2OFromO2, 2)} mol H2O. Menor = ${fmt(molesH2O, 2)} mol.`,
          `Paso 4 (Interpretacion): El reactivo limitante es ${limiting}. Masa de agua = ${fmt(molesH2O, 2)} * 18.015 = ${fmt(gramsH2O, 1)} g.`,
        ],
        finalAnswerEs: `Limitante: ${limiting}; produccion = ${fmt(molesH2O, 2)} mol (${fmt(gramsH2O, 1)} g de H2O).`,
      });
    }

    case 'phys-waves': {
      const waveSpeed = Math.max(0.1, numOr(s.speedMs ?? s.waveSpeedMs ?? s.v, 340));
      const freqHz = Math.max(0.1, numOr(s.freqHz ?? s.frequencyHz ?? s.f, 170));
      const phaseRad = numOr(s.phaseRad ?? s.phase, 0);
      const lambdaM = waveSpeed / freqHz;
      const interfType =
        Math.abs(Math.cos(phaseRad / 2)) < 0.2
          ? 'destructiva'
          : Math.abs(Math.cos(phaseRad / 2)) > 0.85
            ? 'constructiva'
            : 'parcial';
      return buildResult({
        moduleId,
        titleEs: 'Longitud de onda y tipo de interferencia',
        bookRefEs: 'OpenStax University Physics Vol. 1, Cap. 16 (Ondas)',
        problemStatementEs: `Dos fuentes coherentes emiten ondas a v = ${fmt(waveSpeed, 1)} m/s con frecuencia f = ${fmt(freqHz, 1)} Hz y desfase ${fmt(phaseRad, 2)} rad. Calcula la longitud de onda e identifica la interferencia en el centro.`,
        stepsEs: [
          `Paso 1 (Datos): v = ${fmt(waveSpeed, 1)} m/s, f = ${fmt(freqHz, 1)} Hz, phi = ${fmt(phaseRad, 2)} rad.`,
          'Paso 2 (Formula): lambda = v / f. Hay interferencia destructiva cerca de phi = pi (3.14 rad) y constructiva cerca de 0 o 2*pi.',
          `Paso 3 (Sustitucion): lambda = ${fmt(waveSpeed, 1)} / ${fmt(freqHz, 1)} = ${fmt(lambdaM, 2)} m.`,
          `Paso 4 (Interpretacion): Con desfase ${fmt(phaseRad, 2)} rad, el cruce central produce interferencia ${interfType}.`,
        ],
        finalAnswerEs: `lambda = ${fmt(lambdaM, 2)} m; interferencia ${interfType}.`,
      });
    }

    case 'phys-kepler': {
      const altKm = Math.max(100, numOr(s.altitudeKm ?? s.altKm, 400));
      const rM = EARTH_RADIUS_M + altKm * 1000;
      const vCirc = Math.sqrt((G_CONST * EARTH_MASS) / rM);
      const vEsc = Math.sqrt(2) * vCirc;
      const vInit = numOr(s.velocityMs ?? s.velMs, vCirc);
      const periodMin = (2 * Math.PI * rM) / vCirc / 60;
      return buildResult({
        moduleId,
        titleEs: 'Velocidad orbital circular y de escape',
        bookRefEs: 'Feynman Lectures Vol. I, Cap. 7 y OpenStax Vol. 1, Cap. 13',
        problemStatementEs: `Un satelite se ubica a ${fmt(altKm, 0)} km sobre la Tierra (r = ${fmt(rM / 1e6, 2)} x 10^6 m). Calcula su rapidez orbital circular, el periodo y la rapidez de escape desde esa altura.`,
        stepsEs: [
          `Paso 1 (Datos): G*M = ${(G_CONST * EARTH_MASS).toExponential(2)} m^3/s^2; r = R_T + h = ${rM.toExponential(3)} m; v_actual = ${fmt(vInit, 0)} m/s.`,
          'Paso 2 (Formula): v_circ = sqrt(G*M / r), v_esc = sqrt(2) * v_circ, T = 2*pi*r / v_circ.',
          `Paso 3 (Sustitucion): v_circ = ${fmt(vCirc, 0)} m/s (${fmt(vCirc / 1000, 2)} km/s); v_esc = ${fmt(vEsc, 0)} m/s (${fmt(vEsc / 1000, 2)} km/s); T = ${fmt(periodMin, 1)} min.`,
          `Paso 4 (Interpretacion): Con v >= ${fmt(vEsc / 1000, 2)} km/s la orbita se abre y el satelite escapa; por debajo permanece ligado en caida libre continua.`,
        ],
        finalAnswerEs: `v_circ = ${fmt(vCirc / 1000, 2)} km/s; v_esc = ${fmt(vEsc / 1000, 2)} km/s; T = ${fmt(periodMin, 1)} min.`,
      });
    }

    case 'phys-projectile': {
      const v0 = Math.max(1, numOr(s.v0Ms ?? s.v0 ?? s.speedMs, 20));
      const angleDeg = Math.min(89, Math.max(1, numOr(s.angleDeg ?? s.angle ?? s.thetaDeg, 45)));
      const rad = (angleDeg * Math.PI) / 180;
      const vx = v0 * Math.cos(rad);
      const vy = v0 * Math.sin(rad);
      const hMax = (vy * vy) / (2 * G_ACCEL);
      const tFlight = (2 * vy) / G_ACCEL;
      const rangeM = (v0 * v0 * Math.sin(2 * rad)) / G_ACCEL;
      return buildResult({
        moduleId,
        titleEs: 'Alcance, altura maxima y tiempo de vuelo parabolico',
        bookRefEs: 'OpenStax University Physics Vol. 1, Cap. 4 (Movimiento en 2D)',
        problemStatementEs: `Se lanza un proyectil desde el suelo con rapidez inicial v0 = ${fmt(v0, 1)} m/s y angulo ${fmt(angleDeg, 1)}° (sin arrastre). Calcula su altura maxima, tiempo total y alcance horizontal.`,
        stepsEs: [
          `Paso 1 (Datos): v0 = ${fmt(v0, 1)} m/s, theta = ${fmt(angleDeg, 1)}°, g = 9.81 m/s² -> vx = ${fmt(vx, 2)} m/s, vy = ${fmt(vy, 2)} m/s.`,
          'Paso 2 (Formula): h_max = vy² / (2g), t_vuelo = 2*vy / g, R = v0² * sin(2*theta) / g.',
          `Paso 3 (Sustitucion): h_max = ${fmt(hMax, 2)} m; t_vuelo = ${fmt(tFlight, 2)} s; R = ${fmt(rangeM, 2)} m.`,
          `Paso 4 (Interpretacion): En el apice vy = 0, pero vx = ${fmt(vx, 2)} m/s y g = 9.81 m/s² siguen activos. El alcance maximo en suelo plano ocurre a 45°.`,
        ],
        finalAnswerEs: `h_max = ${fmt(hMax, 2)} m; t_vuelo = ${fmt(tFlight, 2)} s; R = ${fmt(rangeM, 2)} m.`,
      });
    }

    case 'phys-optics': {
      const n1 = Math.max(1.0, numOr(s.n1, 1.0));
      const n2 = Math.max(1.0, numOr(s.n2, 1.52));
      const theta1Deg = Math.min(89, Math.max(0, numOr(s.theta1Deg ?? s.angleDeg ?? s.incidenceDeg, 40)));
      const sinTheta2 = (n1 * Math.sin((theta1Deg * Math.PI) / 180)) / n2;
      const isTir = sinTheta2 > 1;
      const critDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
      const theta2Deg = isTir ? null : (Math.asin(Math.max(-1, Math.min(1, sinTheta2))) * 180) / Math.PI;
      return buildResult({
        moduleId,
        titleEs: 'Ley de Snell y angulo critico',
        bookRefEs: 'Feynman Lectures Vol. I, Cap. 26-27 (Principio de tiempo minimo)',
        problemStatementEs: `Un rayo pasa de un medio con indice n1 = ${fmt(n1, 2)} a otro con n2 = ${fmt(n2, 2)} incidiendo a ${fmt(theta1Deg, 1)}° respecto a la normal. Calcula el angulo refractado.`,
        stepsEs: [
          `Paso 1 (Datos): n1 = ${fmt(n1, 2)}, n2 = ${fmt(n2, 2)}, theta1 = ${fmt(theta1Deg, 1)}°.`,
          'Paso 2 (Formula): n1 * sin(theta1) = n2 * sin(theta2) -> sin(theta2) = (n1 / n2) * sin(theta1).',
          isTir
            ? `Paso 3 (Sustitucion): sin(theta2) = ${fmt(sinTheta2, 3)} > 1. No hay solucion real de refraccion; angulo critico = ${fmt(critDeg, 1)}°.`
            : `Paso 3 (Sustitucion): sin(theta2) = ${fmt(sinTheta2, 3)} -> theta2 = arcsin(${fmt(sinTheta2, 3)}) = ${fmt(theta2Deg, 1)}°.`,
          isTir
            ? 'Paso 4 (Interpretacion): Ocurre Reflexion Interna Total; el rayo rebota al 100% dentro del medio mas denso como en una fibra optica.'
            : `Paso 4 (Interpretacion): El rayo se ${n2 > n1 ? 'acerca a' : 'aleja de'} la normal para minimizar el tiempo de viaje.${critDeg !== null ? ` Habria reflexion total sobre ${fmt(critDeg, 1)}°.` : ' Como n1 <= n2, no existe reflexion interna total.'}`,
        ],
        finalAnswerEs: isTir
          ? `Reflexion Interna Total (theta_crit = ${fmt(critDeg, 1)}°).`
          : `theta2 = ${fmt(theta2Deg, 1)}°.`,
      });
    }

    case 'phys-circuits': {
      const voltageV = Math.max(0.5, numOr(s.voltageV ?? s.voltage, 12));
      const arr = Array.isArray(s.resistancesOhm) && s.resistancesOhm.length >= 2 ? s.resistancesOhm : null;
      const r1 = Math.max(0.5, numOr(arr ? arr[0] : (s.r1Ohm ?? s.r1), 6));
      const r2 = Math.max(0.5, numOr(arr ? arr[1] : (s.r2Ohm ?? s.r2), 12));
      const hasR3 = (arr && arr.length >= 3) || s.r3Ohm !== undefined || s.r3 !== undefined;
      const r3 = hasR3 ? Math.max(0.5, numOr(arr ? arr[2] : (s.r3Ohm ?? s.r3), 12)) : null;
      const modeRaw = String(s.topology ?? s.mode ?? s.connection ?? 'parallel').toLowerCase();
      const isMixto = modeRaw.includes('mix');
      const isParallel = !isMixto && modeRaw.includes('par');
      let rEq;
      let modeLabelEs;
      let formulaStepEs;
      if (isMixto && r3 !== null) {
        rEq = r1 + (r2 * r3) / (r2 + r3);
        modeLabelEs = 'mixto (R1 en serie con R2 || R3)';
        formulaStepEs = 'Paso 2 (Formula): Req = R1 + (R2*R3)/(R2+R3); I = V/Req; P = V*I.';
      } else if (isParallel) {
        rEq = r3 !== null ? 1 / (1 / r1 + 1 / r2 + 1 / r3) : (r1 * r2) / (r1 + r2);
        modeLabelEs = 'en paralelo';
        formulaStepEs = r3 !== null
          ? 'Paso 2 (Formula): 1/Req = 1/R1 + 1/R2 + 1/R3; I = V/Req; P = V*I.'
          : 'Paso 2 (Formula): 1/Req = 1/R1 + 1/R2 -> Req = (R1*R2)/(R1+R2); I = V/Req; P = V*I.';
      } else {
        rEq = r3 !== null ? r1 + r2 + r3 : r1 + r2;
        modeLabelEs = 'en serie';
        formulaStepEs = r3 !== null
          ? 'Paso 2 (Formula): Req = R1 + R2 + R3; I = V/Req; P = V*I.'
          : 'Paso 2 (Formula): Req = R1 + R2; I = V/Req; P = V*I.';
      }
      const currentA = s.switchClosed === false || s.fuseBlown === true ? 0 : voltageV / rEq;
      const powerW = voltageV * currentA;
      const rListText = r3 !== null
        ? `R1 = ${fmt(r1, 1)} ohm, R2 = ${fmt(r2, 1)} ohm y R3 = ${fmt(r3, 1)} ohm`
        : `R1 = ${fmt(r1, 1)} ohm y R2 = ${fmt(r2, 1)} ohm`;
      return buildResult({
        moduleId,
        titleEs: `Ley de Ohm en circuito ${modeLabelEs}`,
        bookRefEs: 'OpenStax High School Physics, Cap. 19-20 (Circuitos DC)',
        problemStatementEs: `Una fuente de ${fmt(voltageV, 1)} V alimenta ${rListText} conectadas ${modeLabelEs}. Calcula Req, la corriente total I y la potencia P.`,
        stepsEs: [
          `Paso 1 (Datos): V = ${fmt(voltageV, 1)} V, ${rListText}, conexion ${modeLabelEs}.`,
          formulaStepEs,
          `Paso 3 (Sustitucion): Req = ${fmt(rEq, 2)} ohm; I = ${fmt(currentA, 2)} A; P = ${fmt(powerW, 2)} W.`,
          isParallel
            ? `Paso 4 (Interpretacion): Al abrir ramas en paralelo, Req (${fmt(rEq, 2)} ohm) es menor que la resistencia individual mas chica y la corriente total sube.`
            : `Paso 4 (Interpretacion): En conexion ${modeLabelEs}, Req sube a ${fmt(rEq, 2)} ohm y limita la corriente entregada por la bateria.`,
        ],
        finalAnswerEs: `Req = ${fmt(rEq, 2)} ohm; I = ${fmt(currentA, 2)} A; P = ${fmt(powerW, 2)} W.`,
      });
    }

    default:
      return null;
  }
}
