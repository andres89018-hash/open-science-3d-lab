# `open-science-3d-lab` (`v5.1.0`)

<p>
  <img src="https://img.shields.io/badge/Type-Interactive%203D%20Web%20Lab%20%2B%2012%20Classic%20Books%20Tutor%20%2B%20CLI-0284C7?style=flat-square" alt="Interactive 3D Web Lab + 12 Classic Books Tutor + CLI" />
  <img src="https://img.shields.io/badge/Modules-15%203D%20Labs%20%C2%B7%2030%20Book%20Cases%20%C2%B7%2015%20Home%20Labs-38BDF8?style=flat-square" alt="15 3D Labs, 30 Book Cases, 15 Home Labs" />
  <img src="https://img.shields.io/badge/Runtime%20Deps-0%20NPM%20Packages-2DD4BF?style=flat-square" alt="0 NPM Dependencies" />
  <img src="https://img.shields.io/badge/License-Apache--2.0-6366F1?style=flat-square" alt="Apache-2.0" />
</p>

Laboratorio científico interactivo en **WebGL / Three.js ESM** (`0` paso de compilación, `$0/mes` en Cloudflare Pages) con **15 módulos 3D** (`5 Biología + 5 Química + 5 Física`), **30 Casos Reales 1-Clic**, **Tutor de 12 Libros Científicos Clásicos** (*OpenStax*, *Feynman Lectures* y *Faraday*, con **45 Detectores Vivos de Trampas de Examen** y **15 Solucionadores Dinámicos Paso a Paso**), **15 Puentes Interdisciplinarios Bio · Quím · Fís + Glosario de 30 términos**, **15 Experimentos Caseros Seguros estilo Faraday**, **Modo Bachillerato (Misiones `0/15` a `15/15` + Ficha Lab)**, **Modo Avanzado con rigor SI** y **`scilab`**, una CLI bioanalítica de **15 comandos** sin dependencias npm.

---

## Dos modos de uso + Tutor de 12 Libros Clásicos (`$0/mes`)

1. **Modo Bachillerato (por defecto, panel lateral abierto en escritorio):**
   - **Misiones Interactivas de 30 s (`0/15` a `15/15`):** predicados deterministas (`0` LLM) que validan en vivo la telemetría SI cuando el estudiante mueve los controles 3D, guardando su racha en `localStorage` (`scilab_missions_v4`).
   - **30 Casos Reales 1-Clic (`Casos del Libro (1 clic)`):** 2 escenarios contrastantes por cada uno de los 15 módulos (como anemia falciforme HBB vs transcripción de insulina, esclerosis múltiple vs reflejo mielinizado, fibra óptica RIT vs brillo en diamante, o sobrecarga de breaker >8 A). Con un solo clic ajustan toda la escena 3D, sincronizan los controles y despliegan la narrativa con su cita de libro.
   - **Biblioteca de 12 Libros Científicos Clásicos digeridos:** contenido pedagógico destilado de **10 textos universitarios y escolares de *OpenStax*** (*Biology 2e*, *Concepts of Biology*, *Anatomy & Physiology 2e*, *Microbiology*, *Chemistry 2e*, *Chemistry: Atoms First 2e*, *Organic Chemistry*, *High School Physics*, *University Physics Vol. 1, 2 y 3* y *Astronomy 2e*), ***The Feynman Lectures on Physics*** (Richard Feynman) y ***The Chemical History of a Candle*** (Michael Faraday).
   - **45 Detectores Vivos de Trampas de Examen (`Alerta de Examen (del Libro)`):** 3 errores conceptuales frecuentes por módulo reaccionando en vivo al estado del experimento con `Error típico`, `Lo que ocurre en realidad` y fuente del capítulo.
   - **15 Solucionadores Dinámicos Paso a Paso (`Resolución Paso a Paso (con tus valores)`):** pizarra interactiva de 4 pasos (Datos, Fórmula, Sustitución e Interpretación) que recalcula la respuesta exacta cada vez que mueves un control deslizante.
   - **15 Puentes Interdisciplinarios Bio · Quím · Fís + Glosario de 30 términos:** conecta cada módulo con otro de una disciplina distinta (por ejemplo, `1B Neurona` <-> `3E Circuitos de Ohm`, o `1E Ósmosis` <-> `2D Gases Ideales`) mediante un botón de salto directo, acompañado de 2 términos clave del glosario científico (10 Biología, 10 Química, 10 Física) con símbolo o unidad SI.
   - **15 Experimentos Caseros Seguros estilo Faraday (`Hazlo en Casa (Sin Laboratorio)`):** práctica guiada con materiales cotidianos (sin reactivos tóxicos ni corriente de pared), duración estimada en minutos, pasos numerados, explicación de la observación y aviso ámbar de seguridad, plegada por defecto para mantener limpieza visual.
   - **Analogías cotidianas, fórmula en español llano y botón `Ficha Lab`:** descarga al instante `Ficha-Lab-<modulo>.md` con mediciones SI reales, estado de la misión, insignia y deep-link `?module=...` para entregar por WhatsApp o Google Classroom.
   - **Guía docente:** consulta [docs/GUIA-BACHILLERATO.md](./docs/GUIA-BACHILLERATO.md) con tabla por año escolar, rutina de clase de 10 minutos y tutorial para fotografiar muestras con el celular.

2. **Modo Avanzado (Rigor SI + Exportación):**
   - Alterna desde el botón **`Modo Bachillerato`** del encabezado.
   - Desbloquea telemetría SI completa, fórmulas académicas, preguntas de verificación, `Fundamento`, exportación `CSV` (RFC-4180) / `JSON` y enlaces reproducibles (`Link`) con `?module=...`.

3. **CLI Científica Headless de 15 Comandos (`bin/scilab.mjs`):**
   - Ejecutable directo en Node 20+ para pipelines reproducibles en terminal sin interfaz gráfica ni dependencias npm.

---

## 15 Módulos Científicos 3D (`5 Biología + 5 Química + 5 Física`)

### Biología (`1A` a `1E`)
1. **1A · ADN y ARNm (`bio-dna`):** genes reales (`GFP`, `Insulina`, `Hemoglobina`), transcripción ADN -> ARNm, codones y mutaciones puntuales (`Glu -> Val`).
2. **1B · Neurona y Sinapsis (`bio-neuron`):** potencial de acción (`-70 mV -> +40 mV`), conducción saltatoria (`95 m/s` vs `12 m/s` sin mielina) y osciloscopio en vivo.
3. **1C · Microscopía y Bioimagen (`bio-microscopy`):** objetivos (`10x`, `40x`, `60x Agua`, `100x Aceite n=1.515`), límite de Abbe, muestreo de Nyquist, barra de escala `µm` y conteo celular Otsu sobre fotos reales (`.png`, `.jpg`, `.pgm`, `.csv`).
4. **1D · Mitosis y Célula (`bio-cell`):** comparación 3D en corte de **Célula Animal vs Vegetal** (pared celular, cloroplastos, vacuola central), animación de las 6 etapas del ciclo celular y curva ADN `2C -> 4C -> 2C`.
5. **1E · Ósmosis y Tonicidad (`bio-osmosis`):** glóbulo rojo vs célula vegetal en soluciones de `NaCl`, `Glucosa` y `CaCl₂`, presión osmótica de van 't Hoff (`Π = i·M·R·T`), hemólisis, crenación, turgencia, plasmólisis y curva `V/V₀(t)`.

### Química (`2A` a `2E`)
6. **2A · VSEPR y Polaridad (`chem-vsepr`):** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` con hibridación (`sp`/`sp²`/`sp³`), dipolo (`D`) y vibración térmica (`K`).
7. **2B · Cinética y Catálisis (`chem-kinetics`):** colisiones 3D, barrera de Arrhenius (`85 -> 42 kJ/mol`), perfil energético y efecto de catalizador/enzima.
8. **2C · Escala de pH y Titulación (`chem-ph`):** bureta interactiva con `NaOH`, `HCl` fuerte vs `CH₃COOH` (vinagre), indicadores (`Fenolftaleína`, `Azul Bromotimol`, `Universal`), iones `H₃O⁺`/`OH⁻` y curva sigmoidea en tiempo real.
9. **2D · Ley de los Gases Ideales (`chem-gas`):** cilindro con pistón móvil, manómetro, especies (`N₂`, `He`, `O₂`, `CO₂`), `PV = nRT`, velocidad `v_rms`, alerta de sobrepresión e isoterma de Boyle 2D.
10. **2E · Estequiometría y Reactivo Limitante (`chem-stoich`):** banco de reacción de Lavoisier con 5 reacciones (`AGUA`, `METANO`, `AMONIACO`, `NEUTRALIZACION`, `FOTOSINTESIS`), reactivo limitante, exceso sobrante, conservación exacta de masa y gráfico molar.

### Física (`3A` a `3E`)
11. **3A · Ondas 3D (`phys-waves`):** interferencia de dos fuentes coherentes con frecuencia, amplitud, desfase (`0°..180°`), separación `d` y `λ = v / f`.
12. **3B · Órbitas de Kepler (`phys-kepler`):** órbitas circulares, elípticas y escape gravitatorio con integrador simpléctico y elementos orbitales 3D.
13. **3C · Movimiento Parabólico (`phys-projectile`):** lanzamientos en Tierra (`9.81`), Luna (`1.62`) y Marte (`3.72 m/s²`), vectores `v_x`, `v_y`, `g`, diana ajustable y conservación de energía `E_c + E_p = E_m`.
14. **3D · Óptica y Ley de Snell (`phys-optics`):** medios (`Aire`, `Agua`, `Vidrio`, `Diamante`), haces incidente/reflejado/refractado, reflectancia Fresnel, ángulo crítico y Reflexión Interna Total tipo fibra óptica.
15. **3E · Circuitos Eléctricos DC 3D (`phys-circuits`):** topologías `Paralelo`, `Serie` y `Mixto`, Ley de Ohm (`I = V/Req`), potencia (`P = V·I`), brillo proporcional de bombillas 3D, electrones animados, interruptor maestro, fusible de seguridad y barras `P(W)/I(A)`.

---

## Uso Rápido

### 1. Abrir la Aplicación Web 3D en local

```bash
git clone https://github.com/andres89018-hash/open-science-3d-lab.git
cd open-science-3d-lab
python -m http.server 8791
# Abre http://localhost:8791/?module=bio-osmosis
# O directo en estequiometría: http://localhost:8791/?module=chem-stoich&rxn=AMONIACO&m1=2&m2=3
# O en circuitos DC: http://localhost:8791/?module=phys-circuits&topo=paralelo&v=12&r1=6&r2=12
```

### 2. Usar la CLI Científica de 15 Comandos (`scilab`) en terminal

Requiere Node.js 20+ (`0` paquetes `npm` en producción). Comandos disponibles: `optics`, `hemocytometer`, `assay-curve`, `purity`, `qpcr`, `primer`, `count-cells`, `mitosis`, `titration`, `gas`, `projectile`, `snell`, `osmosis`, `stoichiometry` y `circuit`:

```bash
# Nuevos comandos de libro de texto v5.0 (1E Ósmosis, 2E Estequiometría, 3E Circuitos)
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
| Presión osmótica de van 't Hoff (`i` real e ideal), conservación de masa de Lavoisier, Ley de Ohm con verificación KVL/KCL, balance ácido-base, `PV = nRT`, cinemática parabólica y Fresnel no polarizado. | Modelos ideales sin actividad iónica de Debye-Hückel, fuerzas de Van der Waals ni arrastre aerodinámico. |
| 30 casos reales 1-clic, 45 detectores de trampas de examen, 15 problemas resueltos paso a paso, 15 puentes interdisciplinarios + glosario de 30 términos, 15 experimentos caseros seguros, 15 misiones pedagógicas deterministas (`evaluateMission`) y reporte Markdown (`Ficha Lab`). | Corre 100% en cliente sin servidor ni LLM; el progreso se guarda localmente en el navegador. |

---

## Verificación Determinista

```bash
npm test
```

Ejecuta las pruebas unitarias deterministas de `tests/*.test.mjs` (ciencia SI, bachillerato, tutor de 12 libros, casos reales 1-clic, puentes conceptuales y experimentos caseros).

## Licencia

Apache License 2.0. Autor: [Andrés Valero](https://soyandresvalero.com). Ver [LICENSE](LICENSE).
