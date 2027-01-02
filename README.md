# `open-science-3d-lab` (`v3.0.0`)

<p>
  <img src="https://img.shields.io/badge/Type-Interactive%203D%20Web%20Project%20%2B%20Bio--Assay%20CLI-0284C7?style=flat-square" alt="Interactive 3D Web Project + Bio-Assay CLI" />
  <img src="https://img.shields.io/badge/Runtime%20Deps-0%20NPM%20Packages-2DD4BF?style=flat-square" alt="0 NPM Dependencies" />
  <img src="https://img.shields.io/badge/Tests-42%2F42%20PASS-10B981?style=flat-square" alt="42/42 Tests PASS" />
  <img src="https://img.shields.io/badge/License-Apache--2.0-6366F1?style=flat-square" alt="Apache-2.0" />
</p>

Proyecto web científico interactivo en **WebGL / Three.js ESM** (`0` paso de compilación, `$0/mes` en Cloudflare Pages) unido a **`scilab`**, una CLI bioanalítica sin dependencias para **microscopía digital, conteo celular sobre fotos reales y ensayos cuantitativos de laboratorio húmedo**.

---

## Por qué existe este proyecto

Herramientas clásicas como **Fiji/ImageJ**, **CellProfiler** o **Napari** son referentes extraordinarios para bioimagen, pero exigen instalar entornos pesados de Java o Python para tareas cotidianas de docencia y laboratorio: calcular el límite de difracción de Abbe de un objetivo, calibrar una barra micrométrica, contar colonias o células aisladas con umbral de Otsu, verificar pureza de ADN ($A_{260}/A_{280}$) o ajustar una curva estándar de Bradford/BCA.

`open-science-3d-lab` resuelve ese flujo en dos superficies sincronizadas sobre los mismos módulos matemáticos puros (`src/science/*.mjs`):

1. **Aplicación Web 3D Interactiva (`index.html`):** 7 módulos en Biología, Química y Física con subida de fotos reales de microscopio (`PNG`/`JPG`/`PGM`/`CSV`), exportación de telemetría en unidades SI (`CSV` RFC-4180 y `JSON`), enlaces reproducibles (`?module=bio-microscopy&obj=100x-oil&fluor=GFP`) y encuadre vertical `9:16`.
2. **CLI Bioanalítica Headless (`bin/scilab.mjs`):** ejecutable directo en Node 20+ para pipelines reproducibles en terminal sin interfaz gráfica.

---

## 7 Módulos Científicos Interactivos

### Biología Cuantitativa y Microscopía Digital
1. **1A · ADN, Transcripción ARNm y CRISPR:** genes reales (`GFP`, `Insulina`, `Hemoglobina`), traducción de codones en vivo, clasificador de mutaciones puntuales (ej. anemia falciforme `Glu -> Val`), equilibrio de Hardy-Weinberg y métricas de guías CRISPR-Cas9 (`PAM NGG`, `%GC`, $T_m$).
2. **1B · Neurona y Potencial de Acción:** conducción saltatoria (`95 m/s` mielinizada vs. `12 m/s` desmielinizada), osciloscopio `-70 mV -> +40 mV`, ecuaciones de Nernst y Goldman-Hodgkin-Katz, y bloqueadores de canales (`TTX` / `TEA`).
3. **1C · Microscopía Digital y Segmentación de Bioimagen (`v3.0.0`):**
   - **Óptica física real:** límite lateral de difracción de Abbe ($d_{xy} = 0.61\lambda / \text{NA}$), profundidad axial ($d_z = 2n\lambda / \text{NA}^2$), verificación de muestreo de Nyquist, torreta de objetivos (`10x`, `40x`, `60x Agua`, `100x Aceite n=1.515`), fluoróforos (`GFP`, `DAPI`, `mCherry`, `Campo Claro`) y barra de escala en `µm` autocalibrada.
   - **Conteo celular sobre fotos reales:** sube cualquier micrografía o foto de placa (`.png`, `.jpg`, `.pgm`, `.csv`) para ejecutar umbralización automática de **Otsu** + etiquetado iterativo de componentes conexos (8 vecinos) y obtener conteo, área media ($\mu\text{m}^2$), diámetro equivalente, circularidad ($4\pi A/P^2$), confluencia (`%`), colocalización (`Pearson r`, `Manders M1/M2`) y cálculo de cámara de Neubauer.

### Química Física y Bioquímica
4. **2A · Geometría VSEPR y Polaridad:** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` con hibridación (`sp`/`sp²`/`sp³`), momento dipolar (`D`) y vibración térmica (`K`).
5. **2B · Cinética, Catálisis y Farmacología:** cámara 3D de colisiones moleculares, barrera de activación de Arrhenius (`85 -> 42 kJ/mol`), ocupación receptor-ligando de Hill-Langmuir y cinética enzimática de Michaelis-Menten (inhibición competitiva, no competitiva y acompetitiva).

### Física Clásica y Ondulatoria
6. **3A · Interferencia de Ondas 3D:** superposición de dos fuentes coherentes con frecuencia, amplitud, desfase (`0°..180°`) y longitud de onda $\lambda = v/f$.
7. **3B · Gravitación y Órbitas de Kepler 3D:** integradores simplécticos (Euler simpléctico y Velocity Verlet con deriva energética `< 0.01%`), regímenes circular, elíptico y de escape.

---

## Uso Rápido (Web 3D y CLI `scilab`)

### 1. Abrir la Aplicación Web 3D en local

```bash
git clone https://github.com/andres89018-hash/open-science-3d-lab.git
cd open-science-3d-lab
python -m http.server 8791
# Abre http://localhost:8791/?module=bio-microscopy
```

### 2. Usar la CLI Bioanalítica (`scilab`) en terminal

Requiere únicamente Node.js 20+ (`0` paquetes `npm` en producción):

```bash
# 1) Óptica de microscopio y calibración micrométrica (100x inmersión en aceite, GFP 509 nm)
node bin/scilab.mjs optics --mag 100 --na 1.4 --wavelength-nm 509 --n 1.515 --pixel-um 6.5

# 2) Conteo celular y morfometría Otsu sobre matriz PGM/CSV o muestra sintética verificable
node bin/scilab.mjs count-cells --demo --cells 18 --um-per-px 0.325
node bin/scilab.mjs count-cells --input muestra.pgm --um-per-px 0.1625 --json

# 3) Cámara de Neubauer / hemocitómetro y viabilidad celular (Azul Tripán)
node bin/scilab.mjs hemocytometer --live 142 --dead 8 --squares 4 --dilution 2

# 4) Curva estándar espectrofotométrica Beer-Lambert (Bradford / BCA: pendiente, R², LOD, LOQ)
node bin/scilab.mjs assay-curve --standards "0:0.05,100:0.22,250:0.48,500:0.91" --unknowns "0.35,0.70"

# 5) Pureza y concentración de ADN/ARN (A260/A280 y A260/A230)
node bin/scilab.mjs purity --a260 0.85 --a280 0.47 --a230 0.41 --factor 50

# 6) Expresión génica relativa qPCR (método Livak 2^-ddCt) y análisis de primers PCR
node bin/scilab.mjs qpcr --target-ctrl 22.4,22.6 --ref-ctrl 18.1,18.0 --target-treat 19.3,19.5 --ref-treat 18.2,18.1
node bin/scilab.mjs primer ATGCGTACGTTAGCTAGCCG --na-mm 50
```

---

## Alcance Científico y Veracidad Técnica

| Qué resuelve con exactitud determinista | Límites honestos del motor actual |
|---|---|
| Óptica de difracción de Abbe, profundidad axial, criterio de Nyquist y escala `µm/px` exacta. | Modelos ópticos paraxiales/Abbe estándar; no simula deconvolución PSF 3D completa de microscopía confocal. |
| Segmentación automática por umbral global de **Otsu** + componentes conexos de 8 vecinos sobre células o colonias bien contrastadas (`PNG`, `JPG`, `PGM`, `CSV`). | En tejidos histológicos densos con núcleos superpuestos sin separación de borde, un umbral global fusiona clústeres; esos casos requieren *watershed* o modelos dedicados como Cellpose/StarDist en Napari. |
| Regresión lineal por mínimos cuadrados ($R^2$, LOD/LOQ), pureza $A_{260}/A_{280}$, Livak $2^{-\Delta\Delta C_t}$ con propagación de desviación estándar y tasa de crecimiento exponencial $\mu$ ($OD_{600}$). | Para curvas ELISA sigmoideas de 4 parámetros (4PL) fuera del rango lineal de Beer-Lambert debe emplearse regresión no lineal. |

---

## Verificación Determinista (`42/42` Tests)

```bash
npm test
```

## Licencia

Apache License 2.0. Autor: [Andrés Valero](https://soyandresvalero.com). Ver [LICENSE](LICENSE).
