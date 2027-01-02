# `open-science-3d-lab` (`v6.1.0`)

<p>
  <img src="https://img.shields.io/badge/Type-Interactive%203D%20Web%20Lab%20%2B%20Marco%20PBR%20Studio%20%2B%20CLI-0284C7?style=flat-square" alt="Interactive 3D Web Lab + Marco PBR Studio + CLI" />
  <img src="https://img.shields.io/badge/Modules-18%203D%20Labs%20%C2%B7%2054%20Exam%20Drills%20%C2%B7%2036%20Book%20Cases-38BDF8?style=flat-square" alt="18 3D Labs, 54 Exam Drills, 36 Book Cases" />
  <img src="https://img.shields.io/badge/Runtime%20Deps-0%20NPM%20Packages-2DD4BF?style=flat-square" alt="0 NPM Dependencies" />
  <img src="https://img.shields.io/badge/License-Apache--2.0-6366F1?style=flat-square" alt="Apache-2.0" />
</p>

Laboratorio científico interactivo en **WebGL / Three.js ESM** (`0` paso de compilación, `$0/mes` en Cloudflare Pages) potenciado con **Marco 3D Studio Realism (PBR + IBL `RoomEnvironment` + Refracción Borosilicato `IOR 1.52` + `PCFSoftShadowMap` + `UnrealBloomPass` selectivo + Geometrías Biofísicas Torneadas)** y captura instantánea `Foto 3D` HD. Incluye **18 módulos 3D** (`6 Biología + 6 Química + 6 Física`), **Entrenador de Examen de 54 retos en 3 niveles** con comprobación 3D en 1 clic, **36 Casos Reales 1-Clic**, **Tutor vivo de 16 Libros Científicos Clásicos** (*OpenStax*, *Feynman Lectures*, *Faraday* y *College Physics 2e*, con **54 Detectores Vivos de Trampas de Examen** y **18 Pizarras Paso a Paso**), **18 Puentes Interdisciplinarios Bio · Quím · Fís + Glosario de 36 términos SI**, **18 Experimentos Caseros Seguros estilo Faraday**, **Modo Bachillerato (Misiones `0/18` a `18/18` + Ficha Lab)**, **Modo Avanzado con rigor SI** y **`scilab`**, una CLI bioanalítica y física de **18 comandos** sin dependencias npm.

---

## Marco 3D Studio Realism (`v6.1.0`)

- **Iluminación basada en imagen (`RoomEnvironment` + `PMREMGenerator`):** reflejos físicos reales sobre cristalería de laboratorio, objetivos metálicos maquinados y aleaciones cepilladas.
- **Materiales PBR físicos:** vidrio borosilicato con transmisión y refracción real (`IOR 1.52`), soluciones acuosas (`IOR 1.333`), acero y aluminio cepillado procedural con micro-relieve y tejidos celulares orgánicos con brillo de membrana (`sheen` + `clearcoat`).
- **Sombras suaves y pedestal de calibración:** mapa de sombras `PCFSoftShadowMap` (`2048x2048`) proyectado sobre un pedestal radial con retícula métrica sin bordes duros, sincronizado automáticamente con la altura de cada módulo.
- **Post-procesado selectivo `UnrealBloomPass`:** umbral calibrado para resaltar únicamente haces láser, fluorescencia GFP/DAPI/mCherry, potenciales de acción, llamas de emisión y destellos de estado de transición sin quemar la lectura científica.
- **Geometrías biofísicas torneadas y captura `Foto 3D`:** eritrocitos bicóncavos de Evans-Fung, doble hélice B-DNA con surcos mayor/menor y ARN polimerasa, neurona multipolar con vainas de Schwann y nodos de Ranvier, microscopio con revólver giratorio y menisco de aceite, reactor de cinética con manómetro, cuba de ondas con actuadores, sonda espacial de Kepler y botón **`Foto 3D`** para exportar capturas PNG HD en un clic.

---

## Dos modos de uso + Tutor de 16 Libros Clásicos (`$0/mes`)

1. **Modo Bachillerato (por defecto, panel lateral abierto en escritorio):**
   - **Misiones Interactivas de 30 s (`0/18` a `18/18`):** predicados deterministas (`0` LLM) que validan en vivo la telemetría SI cuando el estudiante mueve los controles 3D, guardando su racha en `localStorage` (`scilab_missions_v4`).
   - **Entrenador de Examen de 54 retos en 3 niveles (`Dominio 0/54` a `54/54`):** 3 retos graduados por módulo (`N1 Visual`, `N2 Cálculo` y `N3 Olimpiada`) con retroalimentación explicada, cita del libro, persistencia local (`scilab_exam_mastery_v6`) y botón **`Comprobar este caso en 3D`** que configura la simulación en 1 clic.
   - **36 Casos Reales 1-Clic (`Casos del Libro (1 clic)`):** 2 escenarios contrastantes por cada uno de los 18 módulos (como padres A/B con hijo O, daltonismo ligado al X, llama verde esmeralda del cobre, catión Na+ octeto, resorte ideal sin roce o péndulo lunar lento). Con un solo clic ajustan toda la escena 3D, sincronizan los controles y despliegan la narrativa con su cita de libro.
   - **Biblioteca de 16 Libros Científicos Clásicos digeridos:** contenido pedagógico destilado de textos universitarios y escolares de *OpenStax* (*Biology 2e*, *Concepts of Biology*, *Anatomy & Physiology 2e*, *Microbiology*, *Chemistry 2e*, *Chemistry: Atoms First 2e*, *Organic Chemistry*, *High School Physics*, *College Physics 2e*, *University Physics Vol. 1, 2 y 3*, *Astronomy 2e*), ***The Feynman Lectures on Physics*** (Richard Feynman), ***The Chemical History of a Candle*** (Michael Faraday) y referencias clásicas de genética y óptica.
   - **54 Trampas de Examen (`Alerta de Examen (del Libro)`):** 3 errores conceptuales frecuentes por módulo reaccionando en vivo al estado del experimento con `Error típico`, `Lo que ocurre en realidad` y fuente del capítulo.
   - **18 Pizarras Paso a Paso (`Resolución Paso a Paso (con tus valores)`):** pizarra interactiva de 4 pasos (Datos, Fórmula, Sustitución e Interpretación) que recalcula la respuesta exacta cada vez que mueves un control deslizante.
   - **18 Puentes Interdisciplinarios Bio · Quím · Fís + 36 términos SI:** conecta cada módulo con otro de una disciplina distinta (por ejemplo, `1F Mendel` <-> `2F Átomo`, `1B Neurona` <-> `3E Circuitos de Ohm`, o `1E Ósmosis` <-> `2D Gases Ideales`) mediante un botón de salto directo, acompañado de 2 términos clave del glosario científico con símbolo o unidad SI.
   - **18 Experimentos Caseros Seguros estilo Faraday (`Hazlo en Casa (Sin Laboratorio)`):** práctica guiada con materiales cotidianos (sin reactivos tóxicos ni corriente de pared), duración estimada en minutos, pasos numerados, explicación de la observación y aviso ámbar de seguridad.
   - **Analogías cotidianas, fórmula en español llano y botón `Ficha Lab`:** descarga al instante `Ficha-Lab-<modulo>.md` con mediciones SI reales, estado de la misión, insignia y deep-link `?module=...` para entregar por WhatsApp o Google Classroom.
   - **Guía docente:** consulta [docs/GUIA-BACHILLERATO.md](./docs/GUIA-BACHILLERATO.md) con tabla por año escolar, rutina de clase de 10 minutos y tutorial para fotografiar muestras con el celular.

2. **Modo Avanzado (Rigor SI + Exportación):**
   - Alterna desde el botón **`Modo Bachillerato`** del encabezado.
   - Desbloquea telemetría SI completa, fórmulas académicas, preguntas de verificación, `Fundamento`, exportación `CSV` (RFC-4180) / `JSON` y enlaces reproducibles (`Link`) con `?module=...`.

3. **CLI Científica Headless de 18 Comandos (`bin/scilab.mjs`):**
   - Ejecutable directo en Node 20+ para pipelines reproducibles en terminal sin interfaz gráfica ni dependencias npm.

---

## 18 Módulos Científicos 3D (`6 Biología + 6 Química + 6 Física`)

### Biología (`1A` a `1F`)
1. **1A · ADN y ARNm (`bio-dna`):** genes reales (`GFP`, `Insulina`, `Hemoglobina`), transcripción ADN -> ARNm, codones y mutaciones puntuales (`Glu -> Val`).
2. **1B · Neurona y Sinapsis (`bio-neuron`):** potencial de acción (`-70 mV -> +40 mV`), conducción saltatoria (`95 m/s` vs `12 m/s` sin mielina) y osciloscopio en vivo.
3. **1C · Microscopía y Bioimagen (`bio-microscopy`):** objetivos (`10x`, `40x`, `60x Agua`, `100x Aceite n=1.515`), límite de Abbe, muestreo de Nyquist, barra de escala `µm` y conteo celular Otsu sobre fotos reales (`.png`, `.jpg`, `.pgm`, `.csv`).
4. **1D · Mitosis y Célula (`bio-cell`):** comparación 3D en corte de **Célula Animal vs Vegetal** (pared celular, cloroplastos, vacuola central), animación de las 6 etapas del ciclo celular y curva ADN `2C -> 4C -> 2C`.
5. **1E · Ósmosis y Tonicidad (`bio-osmosis`):** glóbulo rojo vs célula vegetal en soluciones de `NaCl`, `Glucosa` y `CaCl₂`, presión osmótica de van 't Hoff (`Π = i·M·R·T`), hemólisis, crenación, turgencia, plasmólisis y curva `V/V₀(t)`.
6. **1F · Genética de Mendel y ABO (`bio-mendel`):** tablero de Punnett 3D interactivo para guisantes dominantes, flores con dominancia incompleta, grupos sanguíneos `ABO` con eritrocitos y antígenos, y herencia ligada al cromosoma `X` (daltonismo), con gráfico de frecuencias fenotípicas en vivo.

### Química (`2A` a `2F`)
7. **2A · VSEPR y Polaridad (`chem-vsepr`):** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` con hibridación (`sp`/`sp²`/`sp³`), dipolo (`D`) y vibración térmica (`K`).
8. **2B · Cinética y Catálisis (`chem-kinetics`):** colisiones 3D, barrera de Arrhenius (`85 -> 42 kJ/mol`), perfil energético y efecto de catalizador/enzima.
9. **2C · Escala de pH y Titulación (`chem-ph`):** bureta interactiva con `NaOH`, `HCl` fuerte vs `CH₃COOH` (vinagre), indicadores (`Fenolftaleína`, `Azul Bromotimol`, `Universal`), iones `H₃O⁺`/`OH⁻` y curva sigmoidea en tiempo real.
10. **2D · Ley de los Gases Ideales (`chem-gas`):** cilindro con pistón móvil, manómetro, especies (`N₂`, `He`, `O₂`, `CO₂`), `PV = nRT`, velocidad `v_rms`, alerta de sobrepresión e isoterma de Boyle 2D.
11. **2E · Estequiometría y Reactivo Limitante (`chem-stoich`):** banco de reacción de Lavoisier con 5 reacciones (`AGUA`, `METANO`, `AMONIACO`, `NEUTRALIZACION`, `FOTOSINTESIS`), reactivo limitante, exceso sobrante, conservación exacta de masa y gráfico molar.
12. **2F · Átomo Cuántico de Bohr (`chem-atomic`):** catálogo de 10 elementos (`H`, `He`, `Li`, `C`, `N`, `O`, `Na`, `Cl`, `Ca`, `Cu`), núcleo 3D Fibonacci de protones y neutrones, configuración electrónica, cationes/aniones, excitación a la llama con haz de fotón y espectro discreto visible `380-750 nm`.

### Física (`3A` a `3F`)
13. **3A · Ondas 3D (`phys-waves`):** interferencia de dos fuentes coherentes con frecuencia, amplitud, desfase (`0°..180°`), separación `d` y `λ = v / f`.
14. **3B · Órbitas de Kepler (`phys-kepler`):** órbitas circulares, elípticas y escape gravitatorio con integrador simpléctico y elementos orbitales 3D.
15. **3C · Movimiento Parabólico (`phys-projectile`):** lanzamientos en Tierra (`9.81`), Luna (`1.62`) y Marte (`3.72 m/s²`), vectores `v_x`, `v_y`, `g`, diana ajustable y conservación de energía `E_c + E_p = E_m`.
16. **3D · Óptica y Ley de Snell (`phys-optics`):** medios (`Aire`, `Agua`, `Vidrio`, `Diamante`), haces incidente/reflejado/refractado, reflectancia Fresnel, ángulo crítico y Reflexión Interna Total tipo fibra óptica.
17. **3E · Circuitos Eléctricos DC 3D (`phys-circuits`):** topologías `Paralelo`, `Serie` y `Mixto`, Ley de Ohm (`I = V/Req`), potencia (`P = V·I`), brillo proporcional de bombillas 3D, electrones animados, interruptor maestro, fusible de seguridad y barras `P(W)/I(A)`.
18. **3F · Energía y Osciladores 3D (`phys-energy`):** resorte helicoidal de Hooke y péndulo simple planetario (`Tierra`, `Luna`, `Marte`, `Júpiter`), amortiguamiento `ζ`, columnas 3D en vivo de `Ec`, `Ep` y energía térmica disipada `Eterm`, y gráfico temporal `Ec(t)/Ep(t)`.

---

## Uso Rápido

### 1. Abrir la Aplicación Web 3D en local

```bash
git clone https://github.com/andres89018-hash/open-science-3d-lab.git
cd open-science-3d-lab
python -m http.server 8791
# Abre http://localhost:8791/?module=bio-mendel&trait=SANGRE_ABO&p1=IAi&p2=IBi
# O en átomo de Bohr: http://localhost:8791/?module=chem-atomic&elem=Cu&charge=0&excited=1
# O en energía y péndulo lunar: http://localhost:8791/?module=phys-energy&sys=pendulum&world=LUNA&len=1.8
```

### 2. Usar la CLI Científica de 18 Comandos (`scilab`) en terminal

Requiere Node.js 20+ (`0` paquetes `npm` en producción). Comandos disponibles: `optics`, `hemocytometer`, `assay-curve`, `purity`, `qpcr`, `primer`, `count-cells`, `mitosis`, `titration`, `gas`, `projectile`, `snell`, `osmosis`, `stoichiometry`, `circuit`, `mendel`, `atom` y `oscillator`:

```bash
# Nuevos comandos curriculares v6.0 (1F Mendel, 2F Átomo, 3F Oscilador y Energía)
node bin/scilab.mjs mendel --trait SANGRE_ABO --p1 IAi --p2 IBi --json
node bin/scilab.mjs atom --symbol Cu --charge 0 --excited --bohr --n1 3 --n2 2 --json
node bin/scilab.mjs oscillator --system pendulum --world LUNA --length 1.8 --mass 2.0 --json

# Comandos de libro de texto (1E Ósmosis, 2E Estequiometría, 3E Circuitos)
node bin/scilab.mjs osmosis --cell vegetal --solute NaCl --conc-m 0.05 --json
node bin/scilab.mjs stoichiometry --reaction AMONIACO --moles "2,3" --json
node bin/scilab.mjs circuit --v 12 --r "6,12,12" --topology paralelo --json

# Óptica de microscopio, conteo celular Otsu y ensayos bioanalíticos
node bin/scilab.mjs optics --mag 100 --na 1.4 --wavelength-nm 509 --n 1.515 --pixel-um 6.5
node bin/scilab.mjs count-cells --demo --cells 18 --um-per-px 0.325
node bin/scilab.mjs hemocytometer --live 142 --dead 8 --squares 4 --dilution 2
node bin/scilab.mjs assay-curve --standards "0:0.05,100:0.22,250:0.48,500:0.91" --unknowns "0.35,0.70"
node bin/scilab.mjs purity --a260 0.85 --a280 0.47 --a230 0.41 --factor 50
node bin/scilab.mjs qpcr --target-ctrl 22.4,22.6 --ref-ctrl 18.1,18.0 --target-treat 19.3,19.5 --ref-treat 18.2,18.1
node bin/scilab.mjs primer ATGCGTACGTTAGCTAGCCG --na-mm 50
```

---

## Alcance Científico y Veracidad Técnica

| Qué resuelve con exactitud determinista | Límites honestos del motor actual |
|---|---|
| Difracción de Abbe, muestreo de Nyquist, escala `µm/px` y umbralización global Otsu (8 vecinos). | No ejecuta deconvolución PSF 3D confocal ni segmentación *watershed*/deep-learning para tejidos superpuestos. |
| Genética mendeliana, ABO, herencia ligada al X, Chi-cuadrado, modelo cuántico de Bohr, transiciones Rydberg, conservación de energía en oscilador subamortiguado, presión osmótica de van 't Hoff, conservación de masa de Lavoisier, Ley de Ohm con KVL/KCL, balance ácido-base, `PV = nRT`, cinemática parabólica y Fresnel no polarizado. | Modelos ideales sin epistasis poligénica, correcciones relativistas multielectrónicas, fuerzas de Van der Waals ni arrastre aerodinámico. |
| 54 retos del Entrenador de Examen en 3 niveles con comprobación 3D en 1 clic, 36 casos reales 1-clic, 54 trampas de examen, 18 pizarras paso a paso, 18 puentes interdisciplinarios + 36 términos SI, 18 experimentos caseros estilo Faraday, 18 misiones pedagógicas deterministas (`evaluateMission`) y reporte Markdown (`Ficha Lab`). | Corre 100% en cliente sin servidor ni LLM; el progreso de misiones y dominio de examen se guarda localmente en el navegador. |

---

## Verificación Determinista

```bash
npm test
```

Ejecuta las pruebas unitarias deterministas de `tests/*.test.mjs` (ciencia SI, genética mendeliana, átomo de Bohr, osciladores y energía, entrenador de examen de 54 retos, bachillerato, tutor de 16 libros, casos reales 1-clic, puentes conceptuales y experimentos caseros).

## Licencia

Apache License 2.0. Autor: [Andrés Valero](https://soyandresvalero.com). Ver [LICENSE](LICENSE).
