# `open-science-3d-lab` (`v4.0.0`)

<p>
  <img src="https://img.shields.io/badge/Type-Interactive%203D%20Web%20Lab%20%2B%20Bio--Assay%20CLI-0284C7?style=flat-square" alt="Interactive 3D Web Lab + Bio-Assay CLI" />
  <img src="https://img.shields.io/badge/Modules-12%203D%20Labs%20(Bio%20%C2%B7%20Qu%C3%ADm%20%C2%B7%20F%C3%ADs)-38BDF8?style=flat-square" alt="12 3D Labs" />
  <img src="https://img.shields.io/badge/Runtime%20Deps-0%20NPM%20Packages-2DD4BF?style=flat-square" alt="0 NPM Dependencies" />
  <img src="https://img.shields.io/badge/License-Apache--2.0-6366F1?style=flat-square" alt="Apache-2.0" />
</p>

Laboratorio científico interactivo en **WebGL / Three.js ESM** (`0` paso de compilación, `$0/mes` en Cloudflare Pages) con **12 módulos 3D**, **Modo Bachillerato (Misiones Activas + Analogías + Ficha Lab)**, **Modo Avanzado con rigor SI** y **`scilab`**, una CLI bioanalítica sin dependencias para microscopía digital, conteo celular y ensayos cuantitativos de laboratorio húmedo.

---

## Dos modos de uso en una sola web (`$0/mes`)

1. **Modo Bachillerato (por defecto):**
   - **Misiones Interactivas de 30 s (`0/12` a `12/12`):** predicados deterministas (`0` LLM) que validan en vivo la telemetría SI cuando el estudiante mueve los controles 3D, guardando su racha en `localStorage` (`scilab_missions_v4`).
   - **Analogías cotidianas y fórmula en español llano:** cada módulo explica el fenómeno sin jerga innecesaria ni muros de texto.
   - **Botón `Ficha Lab`:** descarga al instante `Ficha-Lab-<modulo>.md` con mediciones SI reales, estado de la misión, insignia, pregunta de reflexión y deep-link `?module=...` para entregar por WhatsApp o Google Classroom.
   - **Guía docente:** consulta [docs/GUIA-BACHILLERATO.md](./docs/GUIA-BACHILLERATO.md) con tabla por año escolar, rutina de clase de 10 minutos y tutorial para fotografiar muestras con el celular.

2. **Modo Avanzado (Rigor SI + Exportación):**
   - Alterna desde el botón **`Modo Bachillerato`** del encabezado.
   - Desbloquea telemetría SI completa, fórmulas académicas, preguntas de verificación, `Fundamento`, exportación `CSV` (RFC-4180) / `JSON` y enlaces reproducibles (`Link`) con `?module=...`.

3. **CLI Bioanalítica Headless (`bin/scilab.mjs`):**
   - Ejecutable directo en Node 20+ para pipelines reproducibles en terminal sin interfaz gráfica ni dependencias npm.

---

## 12 Módulos Científicos 3D

### Biología (`1A` a `1D`)
1. **1A · ADN y ARNm (`bio-dna`):** genes reales (`GFP`, `Insulina`, `Hemoglobina`), transcripción ADN -> ARNm, codones y mutaciones puntuales (`Glu -> Val`).
2. **1B · Neurona y Sinapsis (`bio-neuron`):** potencial de acción (`-70 mV -> +40 mV`), conducción saltatoria (`95 m/s` vs `12 m/s` sin mielina) y osciloscopio en vivo.
3. **1C · Microscopía y Bioimagen (`bio-microscopy`):** objetivos (`10x`, `40x`, `60x Agua`, `100x Aceite n=1.515`), límite de Abbe, muestreo de Nyquist, barra de escala `µm` y conteo celular Otsu sobre fotos reales (`.png`, `.jpg`, `.pgm`, `.csv`).
4. **1D · Mitosis y Célula (`bio-cell`):** comparación 3D en corte de **Célula Animal vs Vegetal** (pared celular, cloroplastos, vacuola central), animación de las 6 etapas del ciclo celular y curva ADN `2C -> 4C -> 2C`.

### Química (`2A` a `2D`)
5. **2A · VSEPR y Polaridad (`chem-vsepr`):** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` con hibridación (`sp`/`sp²`/`sp³`), dipolo (`D`) y vibración térmica (`K`).
6. **2B · Cinética y Catálisis (`chem-kinetics`):** colisiones 3D, barrera de Arrhenius (`85 -> 42 kJ/mol`), perfil energético y efecto de catalizador/enzima.
7. **2C · Escala de pH y Titulación (`chem-ph`):** bureta interactiva con `NaOH`, `HCl` fuerte vs `CH₃COOH` (vinagre), indicadores (`Fenolftaleína`, `Azul Bromotimol`, `Universal`), iones `H₃O⁺`/`OH⁻` y curva sigmoidea en tiempo real.
8. **2D · Ley de los Gases Ideales (`chem-gas`):** cilindro con pistón móvil, manómetro, especies (`N₂`, `He`, `O₂`, `CO₂`), `PV = nRT`, velocidad `v_rms`, alerta de sobrepresión e isoterma de Boyle 2D.

### Física (`3A` a `3D`)
9. **3A · Ondas 3D (`phys-waves`):** interferencia de dos fuentes coherentes con frecuencia, amplitud, desfase (`0°..180°`), separación `d` y `λ = v / f`.
10. **3B · Órbitas de Kepler (`phys-kepler`):** órbitas circulares, elípticas y escape gravitatorio con integrador simpléctico y elementos orbitales 3D.
11. **3C · Movimiento Parabólico (`phys-projectile`):** lanzamientos en Tierra (`9.81`), Luna (`1.62`) y Marte (`3.72 m/s²`), vectores `v_x`, `v_y`, `g`, diana ajustable y conservación de energía `E_c + E_p = E_m`.
12. **3D · Óptica y Ley de Snell (`phys-optics`):** medios (`Aire`, `Agua`, `Vidrio`, `Diamante`), haces incidente/reflejado/refractado, reflectancia Fresnel, ángulo crítico y Reflexión Interna Total tipo fibra óptica.

---

## Uso Rápido

### 1. Abrir la Aplicación Web 3D en local

```bash
git clone https://github.com/andres89018-hash/open-science-3d-lab.git
cd open-science-3d-lab
python -m http.server 8791
# Abre http://localhost:8791/?module=bio-cell
# O directo en microscopía: http://localhost:8791/?module=bio-microscopy&obj=100x-oil&fluor=GFP
```

### 2. Usar la CLI Bioanalítica (`scilab`) en terminal

Requiere Node.js 20+ (`0` paquetes `npm` en producción):

```bash
# Óptica de microscopio y calibración micrométrica (100x inmersión en aceite, GFP 509 nm)
node bin/scilab.mjs optics --mag 100 --na 1.4 --wavelength-nm 509 --n 1.515 --pixel-um 6.5

# Conteo celular y morfometría Otsu sobre muestra sintética o matriz PGM/CSV
node bin/scilab.mjs count-cells --demo --cells 18 --um-per-px 0.325
node bin/scilab.mjs count-cells --input muestra.pgm --um-per-px 0.1625 --json

# Hemocitómetro Neubauer y viabilidad celular (Azul Tripán)
node bin/scilab.mjs hemocytometer --live 142 --dead 8 --squares 4 --dilution 2

# Curva estándar Beer-Lambert (Bradford / BCA)
node bin/scilab.mjs assay-curve --standards "0:0.05,100:0.22,250:0.48,500:0.91" --unknowns "0.35,0.70"

# Pureza ADN/ARN (A260/A280), qPCR Livak (2^-ddCt) y diseño de primers
node bin/scilab.mjs purity --a260 0.85 --a280 0.47 --a230 0.41 --factor 50
node bin/scilab.mjs qpcr --target-ctrl 22.4,22.6 --ref-ctrl 18.1,18.0 --target-treat 19.3,19.5 --ref-treat 18.2,18.1
node bin/scilab.mjs primer ATGCGTACGTTAGCTAGCCG --na-mm 50
```

---

## Alcance Científico y Veracidad Técnica

| Qué resuelve con exactitud determinista | Límites honestos del motor actual |
|---|---|
| Difracción de Abbe, muestreo de Nyquist, escala `µm/px` y umbralización global Otsu (8 vecinos). | No ejecuta deconvolución PSF 3D confocal ni segmentación *watershed*/deep-learning para tejidos superpuestos. |
| Estequiometría ácido-base por balance de carga exacto, `PV = nRT`, cinemática parabólica, conservación exacta `E_c + E_p = E_m` y Fresnel no polarizado. | Modelos ideales sin actividad iónica de Debye-Hückel, fuerzas de Van der Waals ni arrastre aerodinámico. |
| Misiones pedagógicas deterministas (`evaluateMission`) y reporte Markdown (`Ficha Lab`). | Corre 100% en cliente sin servidor ni LLM; el progreso se guarda localmente en el navegador. |

---

## Verificación Determinista

```bash
npm test
```

Ejecuta las suites `tests/science.test.mjs` y `tests/highschool.test.mjs`.

## Licencia

Apache License 2.0. Autor: [Andrés Valero](https://soyandresvalero.com). Ver [LICENSE](LICENSE).
