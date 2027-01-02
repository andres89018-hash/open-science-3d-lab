# Banco de 36 Problemas Interactivos de Ciencia (Bachillerato)

Cuaderno de práctica con **36 problemas cotidianos resueltos paso a paso** (2 por cada uno de los **18 módulos 3D**: `1A..1F`, `2A..2F`, `3A..3F`), inspirados en *OpenStax* (Biología, Química y Física Universitaria) y *The Feynman Lectures on Physics*.

Cada ejercicio incluye:
1. **Enunciado cotidiano (nivel Bachillerato).**
2. **Enlace directo al experimento (`?module=...`)** para verificarlo visualmente en 3D.
3. **Solución paso a paso y respuesta verificada con unidades SI.**
4. **Trampa típica de examen que debes evitar.**

> **Cómo usar este banco:** abre el enlace `?module=...` en tu navegador local (por ejemplo `http://localhost:8791/?module=...`), haz el cálculo primero en tu cuaderno y luego contrasta tus números con la telemetría 3D y el Solucionador Paso a Paso.

---

## Parte I. Biología (`1A` a `1F`)

### Módulo `1A` · ADN y ARNm (`bio-dna`)

#### Problema 1. Fragmento codificante y regla de Chargaff (GFP)
- **Enunciado:** En una práctica de genética escolar analizas un fragmento codificante de ADN del gen fluorescente `GFP` que mide `24` pares de bases (pb) y tiene un contenido `G + C = 50.0%`. ¿Cuántos codones completos se forman en el ARNm y qué porcentaje de la muestra corresponde a Adenina (`A`)?
- **Enlace directo al experimento:** [`?module=bio-dna&gene=GFP`](../?module=bio-dna&gene=GFP)
- **Referencia:** *OpenStax Biology 2e*, Cap. 14 y 15.
- **Solución paso a paso:**
  1. **Datos:** `L = 24 pb`, `G + C = 50.0%`. Cada codón contiene `3` bases consecutivas.
  2. **Fórmula:** `Codones = floor(L / 3)`. Por la regla de Chargaff, `%A = %T`, `%G = %C` y `%A + %T + %G + %C = 100%`.
  3. **Sustitución:** `Codones = 24 / 3 = 8`. Además, `A + T = 100% - 50.0% = 50.0%`, de modo que `%A = 50.0% / 2 = 25.0%` (igual que `%T`, `%G` y `%C`).
  4. **Interpretación:** Durante la transcripción, la Timina (`T`) de la copia pasa a Uracilo (`U`) en el ARNm y se leen `8` tripletas de aminoácidos.
- **Respuesta verificada (SI / conteo):** `8` codones completos; `%A = 25.0%` (`%T = 25.0%`, `%G = 25.0%`, `%C = 25.0%`).
- **Trampa típica de examen:** Creer que el ADN tiene Uracilo (`U`) en lugar de Timina (`T`), o que una mutación silenciosa no cambia el ARNm. El Uracilo solo existe en el ARN, y la mutación silenciosa sí cambia el codón del ARNm (solo conserva el aminoácido por degeneración del código genético).

#### Problema 2. Mutación puntual en hemoglobina (`GAG -> GTG`)
- **Enunciado:** Un paciente porta una mutación puntual en el gen de la beta-globina (`Hemoglobina`) donde el codón de la hebra codificante cambia de `GAG` (ácido glutámico, Glu) a `GTG` (valina, Val) en una secuencia modelo de `18` pb. ¿Cuántos codones tiene el fragmento, cómo queda el codón mutado en el ARNm y qué ocurre con la proteína?
- **Enlace directo al experimento:** [`?module=bio-dna&gene=HBB`](../?module=bio-dna&gene=HBB)
- **Referencia:** *OpenStax Concepts of Biology*, Cap. 9.
- **Solución paso a paso:**
  1. **Datos:** `L = 18 pb`, sustitución `A -> T` en la segunda base del codón `GAG -> GTG`.
  2. **Fórmula:** `Codones = floor(L / 3)`. En transcripción hacia ARNm codificante equivalente se sustituye `T` por `U`.
  3. **Sustitución:** `Codones = 18 / 3 = 6`. El codón `GAG` (Glu) cambia a `GUG` (Val) en el ARNm.
  4. **Interpretación:** No es una mutación silenciosa sino de cambio de sentido (*missense*): sustituye un aminoácido polar por uno hidrofóbico, alterando el plegamiento de la hemoglobina.
- **Respuesta verificada:** `6` codones; codón ARNm `GAG -> GUG` (cambio `Glu -> Val`).
- **Trampa típica de examen:** Pensar que el ADN sale del núcleo hacia los ribosomas para fabricar la proteína. En eucariotas el ADN permanece protegido en el núcleo; quien sale al citoplasma es el ARNm.

---

### Módulo `1B` · Neurona y Sinapsis (`bio-neuron`)

#### Problema 3. Reflejo al tocar una olla caliente (axón mielinizado)
- **Enunciado:** Tocas por accidente el mango caliente de una olla. La señal nerviosa viaja por un axón sensorial mielinizado de `95 cm` de longitud a una rapidez de `95 m/s`. ¿Cuánto tiempo tarda el potencial de acción en recorrer ese axón hasta la médula espinal?
- **Enlace directo al experimento:** [`?module=bio-neuron`](../?module=bio-neuron)
- **Referencia:** *OpenStax Biology 2e*, Cap. 35 (Sistema Nervioso).
- **Solución paso a paso:**
  1. **Datos:** `d = 95 cm = 0.950 m`, `v = 95.0 m/s` (conducción saltatoria).
  2. **Fórmula:** `t = d / v`.
  3. **Sustitución:** `t = 0.950 m / 95.0 m/s = 0.0100 s = 10.0 ms`.
  4. **Interpretación:** La vaina de mielina aísla tramos del axón y permite que el impulso salte entre nodos de Ranvier, logrando una reacción casi instantánea.
- **Respuesta verificada (SI):** `t = 0.010 s` (`10.0 ms`).
- **Trampa típica de examen:** Creer que un estímulo más doloroso o más fuerte genera un pico mayor a `+40 mV`. Por la Ley del Todo o Nada, al superar el umbral de `-55 mV` el pico siempre ronda `+40 mV`; la intensidad se codifica en la frecuencia de disparo.

#### Problema 4. Efecto de la desmielinización en la velocidad de conducción
- **Enunciado:** Compara el mismo recorrido axonal de `95 cm` cuando la mielina se deteriora y la rapidez cae a `12 m/s` (conducción continua). ¿Cuánto tarda ahora el impulso y cuántas veces más lento es?
- **Enlace directo al experimento:** [`?module=bio-neuron&demyelin=1`](../?module=bio-neuron&demyelin=1)
- **Referencia:** *OpenStax Concepts of Biology*, Cap. 16.
- **Solución paso a paso:**
  1. **Datos:** `d = 0.950 m`, `v_desm = 12.0 m/s`, `t_miel = 10.0 ms`.
  2. **Fórmula:** `t = d / v` y razón `k = t_desm / t_miel`.
  3. **Sustitución:** `t_desm = 0.950 / 12.0 = 0.0792 s = 79.2 ms`. Razón `k = 79.2 / 10.0 = 7.92`.
  4. **Interpretación:** Sin mielina se fuga corriente iónica a través de la membrana y el impulso tarda casi `8` veces más en llegar a la sinapsis.
- **Respuesta verificada (SI):** `t = 0.0792 s` (`79.2 ms`), `7.92` veces más lento.
- **Trampa típica de examen:** Pensar que la mielina "frena" o bloquea el impulso, o que el reposo de la neurona vale `0 mV`. En reposo la membrana está polarizada cerca de `-70 mV`, y la mielina acelera la señal.

---

### Módulo `1C` · Microscopía y Bioimagen (`bio-microscopy`)

#### Problema 5. Lente seco `40x` en el microscopio del liceo
- **Enunciado:** Observas células de cebolla con el objetivo seco `40x` (`NA = 0.65`) usando luz verde de campo claro (`λ = 550 nm`). ¿Cuál es la distancia mínima que el microscopio puede distinguir entre dos puntos vecinos?
- **Enlace directo al experimento:** [`?module=bio-microscopy&obj=40x&fluor=brightfield&focus=0.0`](../?module=bio-microscopy&obj=40x&fluor=brightfield&focus=0.0)
- **Referencia:** *OpenStax Microbiology*, Cap. 2 (Microscopía óptica).
- **Solución paso a paso:**
  1. **Datos:** `λ = 550 nm = 0.550 µm`, `NA = 0.65`.
  2. **Fórmula:** Criterio de Abbe / Rayleigh: `d = (0.61 * λ) / NA`.
  3. **Sustitución:** `d = (0.61 * 550 nm) / 0.65 = 335.5 / 0.65 = 516.2 nm = 0.516 µm`.
  4. **Interpretación:** Dos estructuras separadas por menos de `0.52 µm` se ven fusionadas como una sola mancha con este objetivo seco.
- **Respuesta verificada (SI):** `d = 5.16 × 10^-7 m` (`516.2 nm` o `0.516 µm`).
- **Trampa típica de examen:** Suponer que aumentar el zoom digital o el ocular (magnificación) siempre añade detalle. Sin elevar la apertura numérica `NA`, superar `1000 * NA` solo produce aumento vacío (imagen más grande pero igual de borrosa).

#### Problema 6. Inmersión en aceite `100x` con fluorescencia `GFP`
- **Enunciado:** Cambias al objetivo `100x` de inmersión en aceite (`n = 1.515`, `NA = 1.40`) y observas proteínas marcadas con `GFP` (`λ = 509 nm`). ¿Qué límite de resolución alcanzas ahora?
- **Enlace directo al experimento:** [`?module=bio-microscopy&obj=100x-oil&fluor=GFP&focus=0.0`](../?module=bio-microscopy&obj=100x-oil&fluor=GFP&focus=0.0)
- **Referencia:** *OpenStax Microbiology*, Cap. 2 (Refracción y lentes).
- **Solución paso a paso:**
  1. **Datos:** `λ = 509 nm`, `NA = 1.40`.
  2. **Fórmula:** `d = (0.61 * λ) / NA`.
  3. **Sustitución:** `d = (0.61 * 509 nm) / 1.40 = 310.49 / 1.40 = 221.8 nm = 0.222 µm`.
  4. **Interpretación:** El aceite rescata los rayos oblicuos que se perderían en el aire (`n = 1.000`), duplica la resolución frente al `40x` seco y permite resolver detalles cercanos a `0.22 µm`.
- **Respuesta verificada (SI):** `d = 2.22 × 10^-7 m` (`221.8 nm` o `0.222 µm`).
- **Trampa típica de examen:** Creer que el aceite agranda físicamente la célula como una lupa extra. Su función real es igualar el índice de refracción del vidrio para evitar desviación en el aire y elevar `NA`.

---

### Módulo `1D` · Mitosis y Célula (`bio-cell`)

#### Problema 7. Cicatrización de una herida en la piel (célula animal)
- **Enunciado:** Tras una raspadura en la rodilla, las células epiteliales humanas (`2n = 46` cromosomas) se dividen por mitosis para cerrar la piel. En plena Metafase (antes de Anafase), ¿cuántas cromátidas hermanas hay alineadas y cuántos cromosomas recibe cada célula hija tras la Telofase?
- **Enlace directo al experimento:** [`?module=bio-cell&cell=animal&prog=0.50`](../?module=bio-cell&cell=animal&prog=0.50)
- **Referencia:** *OpenStax Biology 2e*, Cap. 10 (Reproducción celular).
- **Solución paso a paso:**
  1. **Datos:** `2n = 46` cromosomas, división mitótica en célula animal.
  2. **Fórmula:** Tras la fase S cada cromosoma tiene `2` cromátidas hermanas (`Cromátidas = 2 * 2n`). La mitosis conserva la ploidía (`2n -> 2n`).
  3. **Sustitución:** `Cromátidas en Metafase = 2 * 46 = 92`. Tras Anafase y Citocinesis se obtienen `2` células hijas de `46` cromosomas cada una.
  4. **Interpretación:** El objetivo de la mitosis es repartir copias idénticas del ADN para regenerar tejido sin perder información genética.
- **Respuesta verificada:** `92` cromátidas hermanas en Metafase; `2` células hijas con `46` cromosomas (`2n`) cada una.
- **Trampa típica de examen:** Confundir mitosis con meiosis y responder que las células hijas reciben `23` cromosomas. La reducción `2n -> n` solo ocurre en meiosis.

#### Problema 8. Crecimiento de una raíz de cebolla (célula vegetal)
- **Enunciado:** Al estudiar una muestra de punta de raíz de cebolla (`Allium cepa`, `2n = 16` cromosomas), identificas células en Anafase tardía y Citocinesis. ¿Cuántas cromátidas se separan hacia los polos en total y qué diferencia estructural observas en la célula vegetal al dividirse?
- **Enlace directo al experimento:** [`?module=bio-cell&cell=plant&prog=0.72`](../?module=bio-cell&cell=plant&prog=0.72)
- **Referencia:** *OpenStax Concepts of Biology*, Cap. 3 y Cap. 6.
- **Solución paso a paso:**
  1. **Datos:** `2n = 16` cromosomas en célula vegetal con pared rígida.
  2. **Fórmula:** Total de cromátidas que migran = `2 * (2n)` (`2n` hacia cada polo).
  3. **Sustitución:** `2 * 16 = 32` cromátidas en total (`16` hacia el polo norte y `16` hacia el polo sur). Al final se forman `2` células hijas con `16` cromosomas cada una.
  4. **Interpretación:** Por tener pared celular rígida, la célula vegetal no se estrangula con anillo contráctil sino que construye una placa celular (fragmoplasto) en el centro.
- **Respuesta verificada:** `32` cromátidas separándose (`16` por polo); `2` células hijas con `16` cromosomas.
- **Trampa típica de examen:** Afirmar que las células vegetales tienen cloroplastos *en lugar de* mitocondrias. Las células vegetales poseen ambos: cloroplastos para fotosíntesis y mitocondrias para producir ATP por respiración celular.

---

### Módulo `1E` · Ósmosis y Tonicidad (`bio-osmosis`)

#### Problema 9. Suero fisiológico intravenoso en un hospital (IV drip)
- **Enunciado:** En una sala de emergencias se coloca un gotero intravenoso a un paciente (`T = 310.15 K`, `37 °C`). Los glóbulos rojos (eritrocitos) tienen osmolaridad interna `300 mOsm/L`. Si la enfermera administra suero fisiológico `NaCl 0.9% m/v` (`0.154 M`, factor real de van 't Hoff `i = 1.85`), ¿el suero es seguro (isotónico)? ¿Y qué presión osmótica se generaría si por un error grave se inyectara agua pura (`0 M`)?
- **Enlace directo al experimento:** [`?module=bio-osmosis&cell=eritrocito&solute=NaCl&conc=0.154`](../?module=bio-osmosis&cell=eritrocito&solute=NaCl&conc=0.154)
- **Referencia:** *OpenStax Biology 2e*, Cap. 5 (Transporte de membrana y tonicidad).
- **Solución paso a paso:**
  1. **Datos:** `Osm_int = 300 mOsm/L`, `T = 310.15 K`, `R = 0.082057 L*atm/(mol*K)`, `i(NaCl) = 1.85`, `1 atm = 0.101325 MPa`.
  2. **Fórmula:** `Osm_ext = c * 1000 * i` y `Π = (Osm / 1000) * R * T`.
  3. **Sustitución (suero 0.154 M):** `Osm_ext = 0.154 * 1000 * 1.85 = 284.9 mOsm/L`. Razón `284.9 / 300 = 0.950`, dentro del rango isotónico (`0.93` a `1.07`), por lo que el volumen celular permanece estable.
  4. **Sustitución (agua pura 0 M):** `ΔΠ = 0.300 * 0.082057 * 310.15 = 7.635 atm = 0.774 MPa` (`774 kPa`) hacia el interior del eritrocito.
  5. **Interpretación:** Sin pared celular, esa enorme presión osmótica provoca entrada masiva de agua y **lisis (hemólisis)** de los glóbulos rojos.
- **Respuesta verificada (SI):** Suero `0.154 M`: `284.9 mOsm/L` (**isotónico**, seguro). Agua pura: `ΔΠ = 0.774 MPa` (`7.64 atm`, **lisis**).
- **Trampa típica de examen:** Decir que en una solución isotónica las moléculas de agua dejan de cruzar la membrana. En realidad el agua sigue cruzando en ambos sentidos a igual ritmo; lo que vale cero es el *flujo neto*.

#### Problema 10. Hojas de lechuga crujientes remojadas en agua fría
- **Enunciado:** Para devolverle firmeza a una lechuga marchita, la sumerges en una solución muy diluida de glucosa (`0.020 M`, `i = 1.0`) a `298.15 K` (`25 °C`). Si las células vegetales tienen `Osm_int = 300 mOsm/L`, calcula la presión de turgencia aproximada en equilibrio y explica por qué no estallan.
- **Enlace directo al experimento:** [`?module=bio-osmosis&cell=vegetal&solute=Glucosa&conc=0.02`](../?module=bio-osmosis&cell=vegetal&solute=Glucosa&conc=0.02)
- **Referencia:** *OpenStax Concepts of Biology*, Cap. 3 (Transporte pasivo).
- **Solución paso a paso:**
  1. **Datos:** `c_ext = 0.020 M`, `i = 1.0`, `Osm_int = 300 mOsm/L`, `T = 298.15 K`.
  2. **Fórmula:** `ΔΠ = ((Osm_int - Osm_ext) / 1000) * R * T`, luego convertir a `MPa` multiplicando por `0.101325`.
  3. **Sustitución:** `Osm_ext = 20.0 mOsm/L`. `ΔΠ = 0.280 * 0.082057 * 298.15 = 6.850 atm = 0.694 MPa` (`694 kPa`).
  4. **Interpretación:** El agua entra al citoplasma y la vacuola presiona la membrana contra la pared celular rígida de celulosa, creando **turgencia** (`P_turgor = 0.694 MPa`) que pone crujiente la hoja sin romperla.
- **Respuesta verificada (SI):** `P_turgor = 0.694 MPa` (`6.85 atm`), estado **TURGENTE**.
- **Trampa típica de examen:** Afirmar que las células vegetales estallan en agua pura igual que los eritrocitos. La pared celular soporta la presión de turgencia e impide la lisis.

---

### Módulo `1F` · Genética de Mendel y Grupos ABO (`bio-mendel`)

#### Problema 31. Cruce de guisantes heterocigotos (`Aa x Aa`) y proporción `3:1`
- **Enunciado:** En una práctica de genética escolar cruzas dos plantas de guisante heterocigotas de semilla amarilla (`Aa x Aa`, donde `A` = amarillo dominante y `a` = verde recesivo) y obtienes `200` semillas. ¿Cuál es la probabilidad de obtener semillas verdes (`aa`) y cuántas semillas amarillas y verdes se esperan?
- **Enlace directo al experimento:** [`?module=bio-mendel&trait=GUISANTE_COLOR&p1=Aa&p2=Aa`](../?module=bio-mendel&trait=GUISANTE_COLOR&p1=Aa&p2=Aa)
- **Referencia:** *OpenStax Biology 2e*, Cap. 12 (Primera ley de Mendel y cuadro de Punnett).
- **Solución paso a paso:**
  1. **Datos:** Progenitores `Aa` y `Aa`; total `N = 200` semillas.
  2. **Fórmula:** Cuadro de Punnett 2x2: genotipos `1 AA : 2 Aa : 1 aa`, con `P(aa) = 1/4 = 25%` y proporción fenotípica `3:1`.
  3. **Sustitución:** Semillas amarillas (`AA` o `Aa`) = `(3/4) * 200 = 150`. Semillas verdes (`aa`) = `(1/4) * 200 = 50`.
  4. **Interpretación:** Aunque ambos padres muestran el rasgo dominante amarillo, portan el alelo recesivo `a` y 1 de cada 4 descendientes expresa el fenotipo verde.
- **Respuesta verificada:** `P(aa) = 1/4 = 25%`; se esperan `150` semillas amarillas y `50` semillas verdes (proporción `3:1`).
- **Trampa típica de examen:** Pensar que si ya nacieron 3 descendientes dominantes, el cuarto *obligatoriamente* será recesivo. Cada evento reproductivo es independiente y conserva siempre `P(aa) = 25%`.

#### Problema 32. Banco de sangre y herencia de Grupos ABO (`IAi x IBi`)
- **Enunciado:** Una madre con sangre tipo A heterocigota (`IAi`) y un padre con sangre tipo B heterocigoto (`IBi`) esperan un hijo. Usa el cuadro de Punnett para determinar los genotipos y fenotipos posibles del bebé y la probabilidad de que sea Grupo O (`ii`, donante universal de glóbulos rojos).
- **Enlace directo al experimento:** [`?module=bio-mendel&trait=SANGRE_ABO&p1=IAi&p2=IBi`](../?module=bio-mendel&trait=SANGRE_ABO&p1=IAi&p2=IBi)
- **Referencia:** *OpenStax Biology 2e*, Cap. 12 (Codominancia y alelos múltiples ABO).
- **Solución paso a paso:**
  1. **Datos:** Madre `IAi` (gametos `IA`, `i`), padre `IBi` (gametos `IB`, `i`). `IA` e `IB` son codominantes y ambos dominan sobre `i`.
  2. **Fórmula:** Cruce de gametos en cuadro de Punnett 2x2 con 4 casillas equiprobables (`25%` cada una).
  3. **Sustitución:** Resultados: `IAIB` (Grupo AB, `25%`), `IAi` (Grupo A, `25%`), `IBi` (Grupo B, `25%`) e `ii` (Grupo O, `25%`).
  4. **Interpretación:** Esta pareja puede tener hijos de cualquiera de los 4 grupos sanguíneos ABO en proporción `1:1:1:1`, incluido el Grupo O.
- **Respuesta verificada:** `25%` Grupo AB (`IAIB`), `25%` Grupo A (`IAi`), `25%` Grupo B (`IBi`) y `25%` Grupo O (`ii`).
- **Trampa típica de examen:** Creer que dos padres con sangre tipo A y tipo B nunca pueden tener un hijo tipo O, o confundir codominancia (`IAIB` expresa ambos antígenos A y B) con dominancia incompleta.

---

## Parte II. Química (`2A` a `2F`)

### Módulo `2A` · VSEPR y Polaridad (`chem-vsepr`)

#### Problema 11. ¿Por qué el agua no se mezcla con el aceite ni se comporta como el `CO2`?
- **Enunciado:** Tanto `H2O` como `CO2` tienen un átomo central unido a `2` átomos externos y ambos poseen enlaces covalentes polares. Usa el modelo VSEPR para calcular el número estérico (`SN`), el ángulo de enlace y la polaridad neta de ambas moléculas a `300 K`.
- **Enlace directo al experimento:** [`?module=chem-vsepr&mol=H2O&temp=300`](../?module=chem-vsepr&mol=H2O&temp=300)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 4.6 (Geometría molecular y polaridad).
- **Solución paso a paso:**
  1. **Datos:** En `H2O` el oxígeno tiene `2` enlaces y `2` pares solitarios (`AX2E2`). En `CO2` el carbono tiene `2` enlaces dobles y `0` pares solitarios (`AX2`).
  2. **Fórmula:** `SN = pares enlazantes + pares solitarios`. La polaridad neta es la suma vectorial 3D de los dipolos de enlace.
  3. **Sustitución:**
     - `H2O`: `SN = 2 + 2 = 4`, geometría angular comprimida a `104.5°`, dipolos no se cancelan -> **polar** (`1.85 D`).
     - `CO2`: `SN = 2 + 0 = 2`, geometría lineal de `180°`, dipolos opuestos se cancelan -> **apolar** (`0.00 D`).
  4. **Interpretación:** La polaridad del agua le permite formar puentes de hidrógeno y repeler moléculas apolares como el aceite.
- **Respuesta verificada:** `H2O`: `SN = 4`, `104.5°`, **polar** (`1.85 D`). `CO2`: `SN = 2`, `180°`, **apolar** (`0.00 D`).
- **Trampa típica de examen:** Suponer que tener enlaces polares garantiza que la molécula sea polar, o creer que el `H2O` es lineal de `180°` ignorando sus dos pares solitarios.

#### Problema 12. Gas de cocina (`CH4`) frente a limpiador con amoníaco (`NH3`)
- **Enunciado:** Determina la geometría molecular 3D, el ángulo aproximado y la polaridad del metano (`CH4`, gas doméstico) y del amoníaco (`NH3`, presente en limpiadores).
- **Enlace directo al experimento:** [`?module=chem-vsepr&mol=CH4&temp=300`](../?module=chem-vsepr&mol=CH4&temp=300)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 4.6.
- **Solución paso a paso:**
  1. **Datos:** `CH4` tiene `4` enlaces y `0` pares libres; `NH3` tiene `3` enlaces y `1` par libre.
  2. **Fórmula:** `SN = regiones enlazantes + pares libres`.
  3. **Sustitución:** Ambos tienen `SN = 4` (hibridación `sp³`):
     - `CH4`: geometría **tetraédrica**, ángulo `109.5°`, simétrica -> **apolar**.
     - `NH3`: geometría **piramidal trigonal**, ángulo comprimido `107°`, asimétrica -> **polar**.
  4. **Interpretación:** El par libre en el nitrógeno empuja los tres enlaces `N-H` hacia abajo e impide la cancelación de dipolos.
- **Respuesta verificada:** `CH4`: tetraédrica (`109.5°`, apolar). `NH3`: piramidal trigonal (`107°`, polar).
- **Trampa típica de examen:** Dibujar el metano `CH4` en el cuaderno y responder que sus ángulos de enlace valen `90°`. En el espacio 3D las cuatro regiones se separan a `109.5°`.

---

### Módulo `2B` · Cinética y Catálisis (`chem-kinetics`)

#### Problema 13. Burbujeo rápido del agua oxigenada en una herida (catalasa)
- **Enunciado:** Al echar agua oxigenada en un raspón, la enzima catalasa hace que se descomponga casi al instante. Si a `T = 300 K` la energía de activación baja de `Ea = 75.0 kJ/mol` (sin catalizador) a `Ea_cat = 42.0 kJ/mol` (con catalizador), ¿en qué factor se acelera la fracción de choques efectivos según Arrhenius?
- **Enlace directo al experimento:** [`?module=chem-kinetics&temp=300&cat=1`](../?module=chem-kinetics&temp=300&cat=1)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 17.7 (Catálisis).
- **Solución paso a paso:**
  1. **Datos:** `T = 300 K`, `Ea1 = 75.0 kJ/mol`, `Ea2 = 42.0 kJ/mol`, `R = 0.008314 kJ/(mol*K)`.
  2. **Fórmula:** `k_cat / k_sin = exp((Ea1 - Ea2) / (R * T))`.
  3. **Sustitución:** `ΔEa = 75.0 - 42.0 = 33.0 kJ/mol`. Exponente: `33.0 / (0.008314 * 300) = 13.231`. Factor: `exp(13.231) = 5.57 × 10^5`.
  4. **Interpretación:** Reducir la barrera `Ea` multiplica más de medio millón de veces la rapidez de la reacción a la misma temperatura.
- **Respuesta verificada (SI):** Aceleración aproximada de `5.57 × 10^5` veces (`~557,000x`).
- **Trampa típica de examen:** Creer que el catalizador aumenta la cantidad final de producto o cambia la entalpía (`Delta H`). Solo abre una ruta más rápida hacia el mismo equilibrio.

#### Problema 14. ¿Por qué los alimentos duran más en la nevera que a temperatura ambiente?
- **Enlace directo al experimento:** [`?module=chem-kinetics&temp=350&cat=0`](../?module=chem-kinetics&temp=350&cat=0)
- **Enunciado:** Una reacción de descomposición de alimentos sin catalizador tiene `Ea = 75.0 kJ/mol`. Compara la rapidez relativa cuando guardas la comida refrigerada (`T1 = 277 K`, `4 °C`) frente a dejarla en una olla caliente (`T2 = 350 K`, `77 °C`).
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 17.5 (Teoría de colisiones).
- **Solución paso a paso:**
  1. **Datos:** `Ea = 75.0 kJ/mol`, `T1 = 277 K`, `T2 = 350 K`, `R = 0.008314 kJ/(mol*K)`.
  2. **Fórmula:** `k2 / k1 = exp((Ea / R) * (1/T1 - 1/T2))`.
  3. **Sustitución:** `1/277 - 1/350 = 0.0036101 - 0.0028571 = 0.0007530 K^-1`. Exponente: `(75.0 / 0.008314) * 0.0007530 = 6.793`. Factor: `exp(6.793) = 891`.
  4. **Interpretación:** Bajar la temperatura reduce drásticamente la fracción de moléculas con energía suficiente para superar `Ea`, retardando el deterioro.
- **Respuesta verificada (SI):** A `350 K` la reacción ocurre aproximadamente `891` veces más rápido que en la nevera (`277 K`).
- **Trampa típica de examen:** Pensar que a temperatura ambiente o dentro de la nevera las moléculas están quietas y dejan de chocar. Las colisiones siguen ocurriendo todo el tiempo, pero menos superan la barrera `Ea`.

---

### Módulo `2C` · Escala de pH y Titulación (`chem-ph`)

#### Problema 15. Titulación de vinagre de cocina (`CH3COOH`) con `NaOH`
- **Enunciado:** En el laboratorio escolar tomas `25.0 mL` de vinagre diluido (`CH3COOH 0.100 M`, ácido débil) y lo titulas con `NaOH 0.100 M` usando fenolftaleína como indicador. ¿Qué volumen de base se necesita para alcanzar el punto de equivalencia y por qué el pH allí no es `7.00` sino `~8.72`?
- **Enlace directo al experimento:** [`?module=chem-ph&acid=CH3COOH&ind=fenolftaleina&ml=25.0`](../?module=chem-ph&acid=CH3COOH&ind=fenolftaleina&ml=25.0)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 14.7 (Titulaciones ácido-base).
- **Solución paso a paso:**
  1. **Datos:** `V_ac = 25.0 mL = 0.0250 L`, `M_ac = 0.100 mol/L`, `M_base = 0.100 mol/L`, estequiometría `1:1`.
  2. **Fórmula:** En el punto de equivalencia `M_ac * V_ac = M_base * V_base`.
  3. **Sustitución:** `V_base = (0.100 * 25.0) / 0.100 = 25.0 mL` (`0.0250 L`). En ese punto todo el ácido acético se convirtió en ion acetato (`CH3COO-`), una base conjugada débil que reacciona con el agua y libera `OH-`.
  4. **Interpretación:** Por esa hidrólisis básica del acetato, el viraje ocurre en medio ligeramente alcalino (`pH ≈ 8.72`), justo donde la fenolftaleína vira a rosa.
- **Respuesta verificada (SI):** `V_eq = 2.50 × 10^-2 L` (`25.0 mL`); `pH_eq ≈ 8.72` (básico).
- **Trampa típica de examen:** Memorizar que *toda* titulación alcanza su punto de equivalencia exactamente en `pH = 7.00`. Eso solo se cumple para ácido fuerte + base fuerte (como `HCl + NaOH`).

#### Problema 16. Escala logarítmica en lluvia ácida y refrescos
- **Enunciado:** Un refresco cítrico marca `pH = 3.0`, mientras que el agua pura marca `pH = 7.0` (a `25 °C`). Calcula la concentración de iones hidrógeno `[H+]`, el `pOH` del refresco y cuántas veces más ácido es respecto al agua pura.
- **Enlace directo al experimento:** [`?module=chem-ph&acid=HCL&ind=universal&ml=0.0`](../?module=chem-ph&acid=HCL&ind=universal&ml=0.0)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 14.2 (pH y pOH).
- **Solución paso a paso:**
  1. **Datos:** `pH_refresco = 3.0`, `pH_agua = 7.0`, `Kw = 1.0 × 10^-14` a `25 °C`.
  2. **Fórmula:** `[H+] = 10^(-pH)` y `pOH = 14.0 - pH`.
  3. **Sustitución:** `[H+]_refresco = 10^-3.0 = 1.0 × 10^-3 mol/L`; `[H+]_agua = 10^-7.0 = 1.0 × 10^-7 mol/L`. Razón: `10^-3 / 10^-7 = 10^4 = 10,000`. Además, `pOH = 14.0 - 3.0 = 11.0`.
  4. **Interpretación:** Como la escala es logarítmica en base 10, una diferencia de `4` unidades de pH equivale a `10,000` veces más acidez.
- **Respuesta verificada (SI):** `[H+] = 1.0 × 10^-3 mol/L`, `pOH = 11.0`, `10,000` veces más ácido que el agua pura.
- **Trampa típica de examen:** Decir que pasar de `pH = 5` a `pH = 3` duplica la acidez o la aumenta solo `2` veces. En realidad la multiplica por `10^2 = 100` veces.

---

### Módulo `2D` · Ley de los Gases Ideales (`chem-gas`)

#### Problema 17. Presión de los cauchos del carro al calentarse en carretera
- **Enunciado:** Un neumático rígido (`V = 24.5 L` aproximadamente constante) contiene `n = 1.00 mol` de aire (`N2`). Antes de salir a la autopista está a `20 °C` (`293.15 K`) y tras rodar alcanza `40 °C` (`313.15 K`). Calcula la presión inicial y final en `kPa` y `atm`, y el aumento porcentual real.
- **Enlace directo al experimento:** [`?module=chem-gas&gas=N2&vol=24.5&temp=313&mol=1.0`](../?module=chem-gas&gas=N2&vol=24.5&temp=313&mol=1.0)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 8.2 (Leyes de los gases).
- **Solución paso a paso:**
  1. **Datos:** `V = 24.5 L = 0.0245 m³`, `n = 1.00 mol`, `R = 8.314 J/(mol*K)`, `T1 = 293.15 K`, `T2 = 313.15 K`.
  2. **Fórmula:** `P = (n * R * T) / V` (en `Pa` si `V` está en `m³`).
  3. **Sustitución:**
     - `P1 = (1.00 * 8.314 * 293.15) / 0.0245 = 99.48 kPa` (`0.982 atm`).
     - `P2 = (1.00 * 8.314 * 313.15) / 0.0245 = 106.27 kPa` (`1.049 atm`).
     - Cambio: `(313.15 - 293.15) / 293.15 = +0.0682` (`+6.8%`).
  4. **Interpretación:** La presión sube apenas `6.8%` porque la temperatura absoluta en Kelvin solo subió `20 K` sobre casi `300 K`.
- **Respuesta verificada (SI):** `P1 = 99.48 kPa` (`0.982 atm`), `P2 = 106.27 kPa` (`1.049 atm`), incremento de `+6.8%`.
- **Trampa típica de examen:** Usar grados Celsius directamente y responder que de `20 °C` a `40 °C` la presión se duplica (`+100%`). En `PV = nRT` la temperatura siempre va en **Kelvin**.

#### Problema 18. Globo de helio (`He`) frente a gas pesado (`CO2`) a la misma temperatura
- **Enunciado:** Dos recipientes idénticos de `V = 10.0 L` guardan `n = 1.00 mol` de gas a `T = 300 K`: uno contiene helio (`M = 4.00 g/mol`) y el otro dióxido de carbono (`M = 44.01 g/mol`). Compara su presión, su energía cinética molar media y su rapidez `v_rms`.
- **Enlace directo al experimento:** [`?module=chem-gas&gas=He&vol=10.0&temp=300&mol=1.0`](../?module=chem-gas&gas=He&vol=10.0&temp=300&mol=1.0)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 8.5 (Teoría cinético-molecular).
- **Solución paso a paso:**
  1. **Datos:** `V = 0.0100 m³`, `n = 1.00 mol`, `T = 300 K`, `R = 8.314 J/(mol*K)`, `M_He = 0.00400 kg/mol`, `M_CO2 = 0.04401 kg/mol`.
  2. **Fórmula:** `P = nRT / V`, `Ek_avg = (3/2)RT`, `v_rms = sqrt(3RT / M)`.
  3. **Sustitución:**
     - `P = (1.00 * 8.314 * 300) / 0.0100 = 249.4 kPa` (`2.46 atm`) para **ambos** gases.
     - `Ek_avg = 1.5 * 8.314 * 300 = 3.74 kJ/mol` para **ambos** gases.
     - `v_rms(He) = sqrt((3 * 8.314 * 300) / 0.00400) = 1368 m/s`.
     - `v_rms(CO2) = sqrt((3 * 8.314 * 300) / 0.04401) = 412.3 m/s`.
  4. **Interpretación:** Por tener la misma energía cinética media, las moléculas ligeras de helio deben viajar `3.32` veces más rápido que las de `CO2`.
- **Respuesta verificada (SI):** `P = 249.4 kPa`, `Ek_avg = 3.74 kJ/mol` (ambos), `v_rms(He) = 1368 m/s`, `v_rms(CO2) = 412.3 m/s`.
- **Trampa típica de examen:** Creer que el gas más pesado (`CO2`) tiene mayor energía cinética promedio a la misma temperatura. A igual `T`, todos los gases ideales tienen exactamente la misma energía cinética media.

---

### Módulo `2E` · Estequiometría y Reactivo Limitante (`chem-stoich`)

#### Problema 19. Combustión del gas doméstico en la cocina (`CH4`)
- **Enunciado:** En una hornilla de cocina ocurre la combustión completa del gas metano: `CH4 + 2 O2 -> CO2 + 2 H2O`. Si entran `3.00 mol` de `CH4` (`16.043 g/mol`) y `4.00 mol` de `O2` (`31.998 g/mol`), identifica el reactivo limitante, la masa de `CO2` y `H2O` producida, y comprueba la ley de Lavoisier.
- **Enlace directo al experimento:** [`?module=chem-stoich&rxn=METANO`](../?module=chem-stoich&rxn=METANO)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 7.4 (Reactivo limitante y rendimiento).
- **Solución paso a paso:**
  1. **Datos:** `n(CH4) = 3.00 mol`, `n(O2) = 4.00 mol`, ecuación balanceada `1 CH4 + 2 O2 -> 1 CO2 + 2 H2O`.
  2. **Fórmula:** Compara `avance = moles / coeficiente` para cada reactivo. El menor determina el reactivo limitante.
  3. **Sustitución:**
     - `CH4`: `3.00 / 1 = 3.00 mol`.
     - `O2`: `4.00 / 2 = 2.00 mol` -> **reactivo limitante `O2`**.
     - Productos: `2.00 mol CO2` (`2.00 * 44.009 = 88.018 g`) y `4.00 mol H2O` (`4.00 * 18.015 = 72.060 g`).
     - Exceso de `CH4`: `3.00 - 2.00 = 1.00 mol` (`16.043 g`).
  4. **Comprobación de Lavoisier:** Masa inicial = `3.00 * 16.043 + 4.00 * 31.998 = 176.121 g`. Masa final = `88.018 + 72.060 + 16.043 = 176.121 g`. Diferencia = `0.000 g`.
- **Respuesta verificada (SI):** Limitante `O2`; se producen `88.02 g` de `CO2` y `72.06 g` de `H2O`; masa conservada = `0.1761 kg` (`176.121 g`).
- **Trampa típica de examen:** Elegir el reactivo limitante mirando solo cuál tiene menos moles o menos gramos al inicio (`CH4` tiene menos moles: `3.00` vs `4.00`, pero `O2` se agota primero porque se consume al doble de ritmo).

#### Problema 20. Síntesis industrial de fertilizante (`N2 + 3 H2 -> 2 NH3`)
- **Enunciado:** En el proceso Haber-Bosch se mezclan `2.00 mol` de `N2` (`28.014 g/mol`) con `4.50 mol` de `H2` (`2.016 g/mol`). ¿Cuál es el reactivo limitante, cuántos gramos de amoníaco (`NH3`, `17.031 g/mol`) se obtienen y cuántos gramos de reactivo sobran?
- **Enlace directo al experimento:** [`?module=chem-stoich&rxn=AMONIACO`](../?module=chem-stoich&rxn=AMONIACO)
- **Referencia:** *OpenStax Chemistry: Atoms First 2e*, Cap. 7.1 y 7.3.
- **Solución paso a paso:**
  1. **Datos:** `n(N2) = 2.00 mol`, `n(H2) = 4.50 mol`. Coeficientes `1 : 3 : 2`.
  2. **Fórmula:** `avance = n / coeff`.
  3. **Sustitución:**
     - `N2`: `2.00 / 1 = 2.00 mol`.
     - `H2`: `4.50 / 3 = 1.50 mol` -> **limitante `H2`**.
     - `NH3` producido: `2 * 1.50 = 3.00 mol` -> `3.00 * 17.031 = 51.093 g`.
     - `N2` en exceso: `2.00 - 1.50 = 0.50 mol` -> `0.50 * 28.014 = 14.007 g`.
  4. **Comprobación:** Antes: `56.028 + 9.072 = 65.100 g`. Después: `51.093 + 14.007 = 65.100 g`.
- **Respuesta verificada (SI):** Limitante `H2`; se forman `51.09 g` (`0.0511 kg`) de `NH3`; sobran `14.01 g` de `N2`.
- **Trampa típica de examen:** Intentar balancear una ecuación cambiando los subíndices de las fórmulas (por ejemplo convertir `H2` en `H3` o `H2O` en `H2O2`). Solo se modifican los coeficientes delante de cada molécula.

---

### Módulo `2F` · Átomo Cuántico y Prueba a la Llama (`chem-atomic`)

#### Problema 33. Luz amarilla del sodio en prueba a la llama y alumbrado público
- **Enunciado:** Al acercar una pizca de sal (`NaCl`) al mechero del laboratorio, la llama se tiñe de amarillo brillante por la emisión característica del sodio a `λ = 589 nm` (`5.89 × 10^-7 m`). Calcula la frecuencia `f` y la energía `E` de cada fotón emitido en Joules (`J`) y en electrón-voltios (`eV`).
- **Enlace directo al experimento:** [`?module=chem-atomic&elem=Na&excited=1&charge=0`](../?module=chem-atomic&elem=Na&excited=1&charge=0)
- **Referencia:** *OpenStax Chemistry 2e*, Cap. 6 (Energía cuantizada, Bohr y espectros de emisión).
- **Solución paso a paso:**
  1. **Datos:** `λ = 5.89 × 10^-7 m`, `c = 3.00 × 10^8 m/s`, `h = 6.626 × 10^-34 J·s`, `1 eV = 1.602 × 10^-19 J`.
  2. **Fórmula:** `f = c / λ` y `E = h · f = (h · c) / λ`.
  3. **Sustitución:**
     - `f = (3.00 × 10^8 m/s) / (5.89 × 10^-7 m) = 5.09 × 10^14 Hz`.
     - `E = 6.626 × 10^-34 J·s * 5.093 × 10^14 Hz = 3.38 × 10^-19 J`.
     - En `eV`: `E = (3.38 × 10^-19 J) / (1.602 × 10^-19 J/eV) = 2.11 eV`.
  4. **Interpretación:** Cada átomo de sodio excitado emite exactamente ese paquete de energía (`2.11 eV`) al caer su electrón de un nivel superior a uno inferior, formando una línea espectral amarilla única.
- **Respuesta verificada (SI):** `f = 5.09 × 10^14 Hz`, `E = 3.38 × 10^-19 J` (`2.11 eV`).
- **Trampa típica de examen:** Pensar que una mayor longitud de onda `λ` implica mayor energía del fotón. Como `E = h·c / λ`, la energía es *inversamente* proporcional a `λ`: la luz azul/violeta es más energética que la roja.

#### Problema 34. Isótopo `23-Na`, formación del catión `Na+` y configuración por capas
- **Enunciado:** El isótopo natural del sodio (`23-Na`) tiene número atómico `Z = 11` y número másico `A = 23`. Cuando forma el catión `Na+` al disolverse en agua, determina su número de protones, neutrones y electrones, así como su distribución electrónica por capas (`K, L, M`).
- **Enlace directo al experimento:** [`?module=chem-atomic&elem=Na&excited=0&charge=1`](../?module=chem-atomic&elem=Na&excited=0&charge=1)
- **Referencia:** *OpenStax Chemistry 2e*, Cap. 2 y Cap. 6 (Estructura atómica y configuración electrónica).
- **Solución paso a paso:**
  1. **Datos:** `Z = 11`, `A = 23`, carga iónica `q = +1`.
  2. **Fórmula:** `Protones = Z`, `Neutrones = A - Z`, `Electrones = Z - q`. Capacidad máxima por capa: `2n²` (`K = 2`, `L = 8`, `M = 18`).
  3. **Sustitución:**
     - `Protones = 11` (nunca cambian al ionizarse).
     - `Neutrones = 23 - 11 = 12`.
     - `Electrones = 11 - 1 = 10`.
     - Capas: el `Na` neutro tiene `2, 8, 1` (`1s² 2s² 2p⁶ 3s¹`); al perder su electrón de valencia, `Na+` queda con `2, 8` (`1s² 2s² 2p⁶`, configuración estable de gas noble Neón).
  4. **Interpretación:** Al perder la capa `M` completa, el catión `Na+` se vuelve más pequeño y químicamente estable.
- **Respuesta verificada:** `11` protones, `12` neutrones y `10` electrones; capas de `Na+`: `K = 2, L = 8`.
- **Trampa típica de examen:** Sumar un electrón cuando el ion tiene carga `+1`, o creer que formar un ion cambia los protones del núcleo. Carga positiva (`+1`) significa que *perdió* 1 electrón negativo.

---

## Parte III. Física (`3A` a `3F`)

### Módulo `3A` · Ondas 3D e Interferencia (`phys-waves`)

#### Problema 21. Audífonos con cancelación activa de ruido (ANC)
- **Enunciado:** Unos audífonos detectan el zumbido grave del motor de un avión (`f = 170 Hz`, rapidez del sonido en aire `v = 340 m/s`) y emiten una onda idéntica con desfase de `φ = 3.14 rad` (`180°`). Calcula la longitud de onda y explica el tipo de interferencia frente a tu oído.
- **Enlace directo al experimento:** [`?module=phys-waves&freq=1.70&phase=3.14`](../?module=phys-waves&freq=1.70&phase=3.14)
- **Referencia:** *Feynman Lectures on Physics Vol. I*, Cap. 28 y 29 (Interferencia).
- **Solución paso a paso:**
  1. **Datos:** `v = 340 m/s`, `f = 170 Hz`, `φ = π rad` (`180°`).
  2. **Fórmula:** `λ = v / f`.
  3. **Sustitución:** `λ = 340 / 170 = 2.00 m`.
  4. **Interpretación:** Con desfase `φ = π rad`, cada cresta del ruido coincide con un valle de la señal inversa, produciendo **interferencia destructiva** (cancelación).
- **Respuesta verificada (SI):** `λ = 2.00 m`; interferencia **destructiva**.
- **Trampa típica de examen:** Creer que en la interferencia destructiva la energía desaparece del universo. La energía no se destruye: se redistribuye hacia las zonas donde hay interferencia constructiva.

#### Problema 22. Subir una octava en un instrumento musical (mismo aire)
- **Enunciado:** Una cuerda de guitarra suena primero en la nota La (`f1 = 220 Hz`) y luego una octava más aguda (`f2 = 440 Hz`) en el mismo salón (`v = 343 m/s`). ¿Cómo cambian la rapidez y la longitud de onda del sonido en el aire?
- **Enlace directo al experimento:** [`?module=phys-waves&freq=2.20&phase=0.00`](../?module=phys-waves&freq=2.20&phase=0.00)
- **Referencia:** *OpenStax University Physics Vol. 1*, Cap. 16 (Ondas).
- **Solución paso a paso:**
  1. **Datos:** `v = 343 m/s` (fijo porque el medio es el mismo aire), `f1 = 220 Hz`, `f2 = 440 Hz`.
  2. **Fórmula:** `λ = v / f`.
  3. **Sustitución:** `λ1 = 343 / 220 = 1.56 m`; `λ2 = 343 / 440 = 0.780 m`.
  4. **Interpretación:** Al duplicar la frecuencia en el mismo medio, la longitud de onda se reduce exactamente a la mitad mientras la rapidez `v` no cambia.
- **Respuesta verificada (SI):** `v = 343 m/s` (constante); `λ1 = 1.56 m`, `λ2 = 0.780 m`.
- **Trampa típica de examen:** Pensar que duplicar la frecuencia también duplica la rapidez de la onda, o que las olas transportan agua de un extremo a otro del estanque. Una onda transporta energía y fase, no masa neta.

---

### Módulo `3B` · Órbitas de Kepler (`phys-kepler`)

#### Problema 23. Estación Espacial Internacional (órbita circular baja)
- **Enunciado:** Un satélite meteorológico orbita en trayectoria casi circular a `h = 400 km` de altura sobre la Tierra (`R_T = 6.371 × 10^6 m`, `G * M_T = 3.986 × 10^14 m³/s²`). Calcula su rapidez orbital circular y cuánto dura una vuelta completa.
- **Enlace directo al experimento:** [`?module=phys-kepler&gm=36&v0=2.45`](../?module=phys-kepler&gm=36&v0=2.45)
- **Referencia:** *Feynman Lectures on Physics Vol. I*, Cap. 7 (Gravitación).
- **Solución paso a paso:**
  1. **Datos:** `r = 6.371 × 10^6 + 0.400 × 10^6 = 6.771 × 10^6 m`, `GM = 3.986 × 10^14 m³/s²`.
  2. **Fórmula:** `v_circ = sqrt(GM / r)` y `T = (2 * π * r) / v_circ`.
  3. **Sustitución:**
     - `v_circ = sqrt(3.986 × 10^14 / 6.771 × 10^6) = 7673 m/s` (`7.67 km/s`).
     - `T = (2 * π * 6.771 × 10^6) / 7673 = 5545 s = 92.4 min`.
  4. **Interpretación:** Los astronautas dan unas `15` a `16` vueltas al planeta cada día en caída libre continua.
- **Respuesta verificada (SI):** `v_circ = 7.67 × 10^3 m/s` (`7.67 km/s`), `T = 5.54 × 10^3 s` (`92.4 min`).
- **Trampa típica de examen:** Decir que los astronautas flotan porque a `400 km` "no hay gravedad". En realidad la gravedad sigue siendo cerca de `89%` de la que sentimos en la superficie; flotan porque caen continuamente junto con la nave.

#### Problema 24. Velocidad de escape de una sonda interplanetaria
- **Enunciado:** Desde esa misma altura (`h = 400 km`, `r = 6.771 × 10^6 m`), ¿qué rapidez mínima necesita una sonda espacial para vencer el pozo gravitatorio terrestre y no regresar en una órbita cerrada?
- **Enlace directo al experimento:** [`?module=phys-kepler&gm=36&v0=3.55`](../?module=phys-kepler&gm=36&v0=3.55)
- **Referencia:** *OpenStax University Physics Vol. 1*, Cap. 13 (Gravitación).
- **Solución paso a paso:**
  1. **Datos:** `v_circ = 7673 m/s` en `r = 6.771 × 10^6 m`.
  2. **Fórmula:** `v_esc = sqrt(2 * GM / r) = sqrt(2) * v_circ`.
  3. **Sustitución:** `v_esc = 1.4142 * 7673 m/s = 10851 m/s` (`10.85 km/s`).
  4. **Interpretación:** Al alcanzar `e = 1`, la energía mecánica total deja de ser negativa y la trayectoria se abre en una parábola de escape.
- **Respuesta verificada (SI):** `v_esc = 1.085 × 10^4 m/s` (`10.85 km/s`).
- **Trampa típica de examen:** Creer que al llegar a la velocidad de escape la Tierra deja de ejercer fuerza gravitatoria. La gravedad `F = GMm / r²` nunca se vuelve cero a distancia finita.

---

### Módulo `3C` · Movimiento Parabólico (`phys-projectile`)

#### Problema 25. Tiro libre de fútbol en la Tierra vs salto / disparo en la Luna
- **Enunciado:** Un balón se patea a `v0 = 20.0 m/s` con ángulo óptimo `θ = 45°` (sin resistencia del aire). Compara su altura máxima, tiempo de vuelo y alcance horizontal en la Tierra (`g = 9.81 m/s²`) frente a la Luna (`g = 1.62 m/s²`).
- **Enlace directo al experimento:** [`?module=phys-projectile&world=MOON&ang=45&v0=20.0&target=40`](../?module=phys-projectile&world=MOON&ang=45&v0=20.0&target=40)
- **Referencia:** *OpenStax University Physics Vol. 1*, Cap. 4 (Movimiento en 2D).
- **Solución paso a paso:**
  1. **Datos:** `v0 = 20.0 m/s`, `θ = 45°` -> `vx = vy = 20.0 * 0.7071 = 14.14 m/s`.
  2. **Fórmula:** `h_max = vy² / (2g)`, `t_vuelo = 2 * vy / g`, `R = (v0² * sin(2θ)) / g`.
  3. **Sustitución (Tierra, `g = 9.81 m/s²`):**
     - `h_max = 200 / 19.62 = 10.19 m`; `t_vuelo = 28.28 / 9.81 = 2.88 s`; `R = 400 / 9.81 = 40.77 m`.
  4. **Sustitución (Luna, `g = 1.62 m/s²`):**
     - `h_max = 200 / 3.24 = 61.73 m`; `t_vuelo = 28.28 / 1.62 = 17.46 s`; `R = 400 / 1.62 = 246.91 m`.
  5. **Interpretación:** Como la gravedad lunar es `6.06` veces menor, el balón vuela `6.06` veces más alto, más lejos y más tiempo.
- **Respuesta verificada (SI):** Tierra: `h = 10.19 m`, `t = 2.88 s`, `R = 40.77 m`. Luna: `h = 61.73 m`, `t = 17.46 s`, `R = 246.91 m`.
- **Trampa típica de examen:** Afirmar que en el punto más alto (ápice) la velocidad total y la aceleración valen cero. En el ápice solo `vy = 0`; `vx` sigue constante (`14.14 m/s`) y la gravedad `g` sigue tirando hacia abajo.

#### Problema 26. ¿Por qué disparar muy alto (`75°`) no da el mayor alcance?
- **Enunciado:** Con la misma rapidez inicial `v0 = 20.0 m/s` en la Tierra (`g = 9.81 m/s²`), ahora se lanza el balón a `θ = 75°`. Calcula su alcance horizontal `R`, altura máxima y compáralo con el disparo a `45°`.
- **Enlace directo al experimento:** [`?module=phys-projectile&world=EARTH&ang=75&v0=20.0&target=20`](../?module=phys-projectile&world=EARTH&ang=75&v0=20.0&target=20)
- **Referencia:** *Halliday, Resnick & Walker*, Fundamentos de Física, Cap. 4.
- **Solución paso a paso:**
  1. **Datos:** `v0 = 20.0 m/s`, `θ = 75°`, `g = 9.81 m/s²`, `sin(150°) = 0.500`, `sin(75°) = 0.9659`.
  2. **Fórmula:** `R = (v0² * sin(2θ)) / g` y `h_max = (v0 * sin(θ))² / (2g)`.
  3. **Sustitución:** `R = (400 * 0.500) / 9.81 = 20.39 m`. `h_max = (19.32)² / 19.62 = 19.02 m`. `t_vuelo = (2 * 19.32) / 9.81 = 3.94 s`.
  4. **Interpretación:** Aunque casi duplica la altura del tiro a `45°`, el alcance se reduce exactamente a la **mitad** (igual que si hubieras disparado a `15°`).
- **Respuesta verificada (SI):** `R = 20.39 m`, `h_max = 19.02 m`, `t_vuelo = 3.94 s`.
- **Trampa típica de examen:** Creer que cuanto más grande sea el ángulo (cercano a `90°`), más lejos llega el proyectil, o que un proyectil más pesado cae más rápido sin aire.

---

### Módulo `3D` · Óptica y Ley de Snell (`phys-optics`)

#### Problema 27. Cable de fibra óptica de internet en tu casa
- **Enunciado:** Un pulso láser viaja por el núcleo de vidrio de un cable de fibra óptica (`n1 = 1.52`) rodeado por una cubierta ideal de aire (`n2 = 1.00`). Calcula el ángulo crítico `θ_c` y verifica si un rayo que incide a `45.0°` respecto a la normal logra Reflexión Interna Total.
- **Enlace directo al experimento:** [`?module=phys-optics&m1=GLASS&m2=AIR&ang=45`](../?module=phys-optics&m1=GLASS&m2=AIR&ang=45)
- **Referencia:** *Feynman Lectures on Physics Vol. I*, Cap. 26 y 27 (Principio del tiempo mínimo).
- **Solución paso a paso:**
  1. **Datos:** `n1 = 1.52`, `n2 = 1.00`, `θ1 = 45.0°`.
  2. **Fórmula:** `sin(θ_c) = n2 / n1` (solo existe si `n1 > n2`).
  3. **Sustitución:** `sin(θ_c) = 1.00 / 1.52 = 0.6579` -> `θ_c = arcsin(0.6579) = 41.1°`. Como `45.0° > 41.1°`, `sin(θ2) = 1.52 * sin(45°) = 1.075 > 1` (sin solución real refractada).
  4. **Interpretación:** El `100%` de la luz rebota hacia dentro del núcleo de vidrio sin escaparse, permitiendo transmitir datos de internet a larga distancia.
- **Respuesta verificada (SI):** `θ_c = 41.1°`; a `45.0°` ocurre **Reflexión Interna Total**.
- **Trampa típica de examen:** Intentar producir Reflexión Interna Total cuando la luz va del aire (`n = 1.00`) hacia el vidrio (`n = 1.52`). Es imposible porque exige `n1 > n2`.

#### Problema 28. ¿Por qué el fondo de una piscina parece más cercano?
- **Enunciado:** Un haz de luz pasa del aire (`n1 = 1.00`) al agua de una piscina (`n2 = 1.33`) incidiendo con `θ1 = 30.0°` respecto a la normal. Calcula el ángulo refractado `θ2` dentro del agua.
- **Enlace directo al experimento:** [`?module=phys-optics&m1=AIR&m2=WATER&ang=30`](../?module=phys-optics&m1=AIR&m2=WATER&ang=30)
- **Referencia:** *OpenStax University Physics Vol. 3*, Cap. 1 (Naturaleza de la luz).
- **Solución paso a paso:**
  1. **Datos:** `n1 = 1.00`, `n2 = 1.33`, `θ1 = 30.0°`.
  2. **Fórmula:** Ley de Snell: `n1 * sin(θ1) = n2 * sin(θ2)`.
  3. **Sustitución:** `sin(θ2) = (1.00 / 1.33) * sin(30.0°) = 0.500 / 1.33 = 0.3759` -> `θ2 = arcsin(0.3759) = 22.1°`.
  4. **Interpretación:** Al pasar a un medio ópticamente más denso, la luz se frena y se acerca a la normal (`22.1° < 30.0°`).
- **Respuesta verificada (SI):** `θ2 = 22.1°`.
- **Trampa típica de examen:** Medir el ángulo de Snell entre el rayo y la superficie del agua en vez de medirlo respecto a la **normal** (recta perpendicular a la frontera).

---

### Módulo `3E` · Circuitos Eléctricos y Ley de Ohm (`phys-circuits`)

#### Problema 29. ¿Por qué salta el breaker al conectar tostadora y aire acondicionado en paralelo?
- **Enunciado:** Un tomacorriente de tu cocina entrega `V = 120 V` en un circuito en paralelo protegido por un breaker (disyuntor) de `I_max = 20.0 A`. Conectas a la vez una tostadora (`R1 = 12.0 Ω`) y un aire acondicionado portátil (`R2 = 10.0 Ω`). Calcula `R_eq`, la corriente por cada aparato, la corriente total, la potencia consumida y determina si el breaker salta.
- **Enlace directo al experimento:** [`?module=phys-circuits&topo=paralelo&v=120&r1=12&r2=10&fuse=20`](../?module=phys-circuits&topo=paralelo&v=120&r1=12&r2=10&fuse=20)
- **Referencia:** *OpenStax University Physics Vol. 2*, Cap. 10 (Circuitos de corriente continua).
- **Solución paso a paso:**
  1. **Datos:** `V = 120 V`, `R1 = 12.0 Ω`, `R2 = 10.0 Ω`, conexión en paralelo, límite `I_max = 20.0 A`.
  2. **Fórmula:** `1/R_eq = 1/R1 + 1/R2`, `I1 = V / R1`, `I2 = V / R2`, `I_total = I1 + I2` (KCL), `P = V * I_total`.
  3. **Sustitución:**
     - `R_eq = (12.0 * 10.0) / (12.0 + 10.0) = 120 / 22.0 = 5.45 Ω`.
     - `I1 = 120 / 12.0 = 10.0 A` (`P1 = 1200 W`); `I2 = 120 / 10.0 = 12.0 A` (`P2 = 1440 W`).
     - `I_total = 10.0 + 12.0 = 22.0 A` (`P_total = 120 * 22.0 = 2640 W`).
  4. **Interpretación:** Como `I_total = 22.0 A > 20.0 A`, el breaker se dispara para proteger el cableado contra sobrecalentamiento.
- **Respuesta verificada (SI):** `R_eq = 5.45 Ω`, `I_total = 22.0 A`, `P_total = 2.64 × 10^3 W` (`2640 W`); **el breaker salta (sobrecarga)**.
- **Trampa típica de examen:** Pensar que agregar otro aparato en paralelo *aumenta* la resistencia equivalente. Cada rama nueva abre un camino extra para la corriente, reduce `R_eq` por debajo de la resistencia más chica y eleva `I_total`.

#### Problema 30. Guirnalda de tres bombillos en serie
- **Enunciado:** Una batería de `12.0 V` alimenta tres resistencias (bombillos antiguos de guirnalda) conectadas en serie: `R1 = 6.0 Ω`, `R2 = 12.0 Ω` y `R3 = 6.0 Ω`. Calcula `R_eq`, la corriente total, la caída de voltaje en cada bombillo (comprobando la Ley de Voltajes de Kirchhoff) y la potencia total disipada.
- **Enlace directo al experimento:** [`?module=phys-circuits&topo=serie&v=12&r1=6&r2=12&r3=6`](../?module=phys-circuits&topo=serie&v=12&r1=6&r2=12&r3=6)
- **Referencia:** *Halliday, Resnick & Walker*, Fundamentos de Física, Cap. 27.
- **Solución paso a paso:**
  1. **Datos:** `V = 12.0 V`, `R1 = 6.0 Ω`, `R2 = 12.0 Ω`, `R3 = 6.0 Ω`, conexión en serie.
  2. **Fórmula:** `R_eq = R1 + R2 + R3`, `I = V / R_eq`, `Vk = I * Rk`, `P = V * I`.
  3. **Sustitución:**
     - `R_eq = 6.0 + 12.0 + 6.0 = 24.0 Ω`.
     - `I = 12.0 / 24.0 = 0.50 A` (igual en los tres bombillos).
     - Caídas: `V1 = 0.50 * 6.0 = 3.0 V`, `V2 = 0.50 * 12.0 = 6.0 V`, `V3 = 0.50 * 6.0 = 3.0 V`.
     - Comprobación KVL: `V1 + V2 + V3 = 3.0 + 6.0 + 3.0 = 12.0 V`.
     - Potencia total: `P = 12.0 * 0.50 = 6.0 W`.
  4. **Interpretación:** En serie el bombillo de mayor resistencia (`R2`) recibe la mayor caída de voltaje y brilla más, mientras la corriente no se "gasta" al pasar de uno a otro.
- **Respuesta verificada (SI):** `R_eq = 24.0 Ω`, `I = 0.50 A`, `V1 = 3.0 V`, `V2 = 6.0 V`, `V3 = 3.0 V`, `P = 6.0 W`.
- **Trampa típica de examen:** Creer que la corriente se consume dentro del primer bombillo o que todos los bombillos en serie reciben los `12 V` completos. La corriente es idéntica en toda la malla y el voltaje se reparte.

---

### Módulo `3F` · Osciladores de Hooke y Energía Mecánica (`phys-energy`)

#### Problema 35. Resorte de amortiguador sin fricción: Hooke, periodo y rapidez máxima
- **Enunciado:** Un bloque de `m = 2.00 kg` unido a un resorte ideal horizontal (`k = 80.0 N/m`, sin rozamiento) se comprime `x = 0.50 m` respecto al equilibrio y se suelta desde el reposo. Calcula la fuerza restauradora máxima, la energía mecánica total `Emec`, el periodo `T_resorte` y la rapidez máxima `v_max` al pasar por el centro (`x = 0`).
- **Enlace directo al experimento:** [`?module=phys-energy&sys=spring&mass=2.0&k=80&len=1.0&damp=0&world=TIERRA`](../?module=phys-energy&sys=spring&mass=2.0&k=80&len=1.0&damp=0&world=TIERRA)
- **Referencia:** *OpenStax University Physics Vol. 1*, Cap. 8 y Cap. 15 (Energía potencial elástica y MAS).
- **Solución paso a paso:**
  1. **Datos:** `m = 2.00 kg`, `k = 80.0 N/m`, amplitud `A = 0.50 m`, amortiguamiento `0`.
  2. **Fórmula:** `F = -k · x`, `Emec = Ep + Ec = (1/2) · k · A²`, `T_resorte = 2 · π · sqrt(m / k)` y en el centro `(1/2) · m · v_max² = Emec`.
  3. **Sustitución:**
     - `|F_max| = 80.0 * 0.50 = 40.0 N` (hacia el equilibrio).
     - `Emec = 0.5 * 80.0 * (0.50)² = 10.0 J`.
     - `T_resorte = 2 * π * sqrt(2.00 / 80.0) = 2 * π * sqrt(0.0250) = 0.993 s`.
     - `v_max = sqrt((2 * 10.0) / 2.00) = sqrt(10.0) = 3.16 m/s`.
  4. **Interpretación:** Sin fricción, los `10.0 J` se transforman continuamente de energía potencial elástica en los extremos a energía cinética pura en el equilibrio.
- **Respuesta verificada (SI):** `|F_max| = 40.0 N`, `Emec = 10.0 J`, `T_resorte = 0.993 s`, `v_max = 3.16 m/s`.
- **Trampa típica de examen:** Afirmar que en el extremo (`x = +A`) tanto la velocidad como la aceleración valen cero. En el extremo solo `v = 0`; la fuerza restauradora `-kA` y la aceleración son **máximas** hacia el centro.

#### Problema 36. Reloj de péndulo llevado de la Tierra a la Luna
- **Enunciado:** Un péndulo simple de longitud `L = 1.20 m` (como un columpio corto) oscila con amplitud pequeña primero en la Tierra (`g_T = 9.81 m/s²`) y luego en una base lunar (`g_L = 1.62 m/s²`). Calcula su periodo `T_péndulo` en ambos mundos y cuántas veces más lento oscila en la Luna.
- **Enlace directo al experimento:** [`?module=phys-energy&sys=pendulum&mass=1.5&k=40&len=1.2&damp=0&world=LUNA`](../?module=phys-energy&sys=pendulum&mass=1.5&k=40&len=1.2&damp=0&world=LUNA)
- **Referencia:** *OpenStax University Physics Vol. 1*, Cap. 15 (Péndulo simple).
- **Solución paso a paso:**
  1. **Datos:** `L = 1.20 m`, `g_T = 9.81 m/s²`, `g_L = 1.62 m/s²`.
  2. **Fórmula:** `T_péndulo = 2 · π · sqrt(L / g)`.
  3. **Sustitución:**
     - Tierra: `T_Tierra = 2 * π * sqrt(1.20 / 9.81) = 2 * π * 0.3497 = 2.20 s`.
     - Luna: `T_Luna = 2 * π * sqrt(1.20 / 1.62) = 2 * π * 0.8607 = 5.41 s`.
     - Razón: `T_Luna / T_Tierra = sqrt(9.81 / 1.62) = 2.46`.
  4. **Interpretación:** Como la gravedad lunar es seis veces menor, la fuerza restauradora es más débil y cada vaivén tarda `2.46` veces más, sin importar la masa colgada.
- **Respuesta verificada (SI):** `T_Tierra = 2.20 s`, `T_Luna = 5.41 s` (`2.46` veces más lento en la Luna).
- **Trampa típica de examen:** Creer que duplicar la masa del péndulo cambia su periodo `T_péndulo`, o pensar que en la Luna oscila más rápido porque "pesa menos". La masa se cancela en la ecuación del péndulo simple.
