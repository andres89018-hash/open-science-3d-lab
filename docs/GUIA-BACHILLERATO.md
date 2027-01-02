# Guía de Bachillerato: Open Science 3D Lab

Aprende y enseña **Biología, Química y Física** de **1.º a 5.º año de Bachillerato** sin depender de laboratorios costosos. Con esta guía puedes usar tu teléfono, tableta o computadora del liceo o colegio para experimentar en 3D, superar misiones cortas, evitar trampas típicas de examen y entregar reportes con mediciones reales en formato SI.

---

## 1. Tabla rápida: los 15 Módulos 3D y sus temas de examen

Cada módulo conecta un tema clásico de evaluación en Venezuela y Latinoamérica con una analogía cotidiana, una fórmula clara y una misión práctica dentro de **Open Science 3D Lab** (`1A..1E`, `2A..2E`, `3A..3E`).

| Módulo 3D | Área y años de Bachillerato | Tema real de examen | Idea clave y fórmula | Misión 3D (Insignia) |
| :--- | :--- | :--- | :--- | :--- |
| **1A · ADN y ARNm** (`bio-dna`) | Biología (bases en 1.º y 2.º; examen fuerte en **3.º a 5.º año**) | Estructura del ADN, transcripción a ARNm, código genético (codones), síntesis de proteínas y mutaciones puntuales. | Cada 3 letras (codón) indican un aminoácido. Al copiar ADN a ARNm, la Timina (**T**) se reemplaza por Uracilo (**U**). | **1A:** Copia el gen GFP (>= 95%) o provoca una mutación puntual (*Decodificador Genético*). |
| **1B · Neurona y Sinapsis** (`bio-neuron`) | Biología (sistema nervioso en 2.º; fisiología en **4.º a 5.º año**) | Impulso nervioso, potencial de acción, umbral de disparo, vaina de mielina y conducción saltatoria vs axón desmielinizado. | Reposo en `-70 mV`, umbral en `-55 mV` y pico en `+40 mV`. Sin mielina la velocidad cae de ~`95 m/s` a ~`12 m/s`. | **1B:** Dispara el potencial de acción o activa el modo desmielinizado (*Chispa Sináptica*). |
| **1C · Microscopía y Bioimagen** (`bio-microscopy`) | Biología (manejo del microscopio en **1.º y 2.º año**; bioimagen en **3.º a 5.º año**) | Partes y aumento del microscopio óptico, lentes secos vs inmersión en aceite, poder de resolución y conteo celular con foto real del celular. | Límite de Abbe `d = 0.61 · λ / NA`. En `100x` aceite (`NA = 1.40`), `d` baja cerca de `0.22 µm` y aclara detalles finos. | **1C:** Usa `100x-oil`, ajusta el foco `Z` y resuelve al menos 5 células (*Ojo de Microscopista*). |
| **1D · Mitosis y Célula** (`bio-cell`) | Biología (célula animal vs vegetal en **1.º y 2.º año**; división celular en **3.º a 5.º año**) | Diferencias entre célula animal y célula vegetal (pared celular), ciclo celular y las 4 fases de la mitosis: Profase, Metafase, Anafase y Telofase. | En **Anafase** las cromátidas hermanas se separan hacia polos opuestos para repartir el 100% del ADN sin pérdidas. | **1D:** Lleva la mitosis a Anafase o explora célula vegetal >= 36% (*Guardián del Ciclo Celular*). |
| **1E · Ósmosis y Tonicidad** (`bio-osmosis`) | Biología (transporte de membrana en **2.º a 5.º año**) | Ósmosis, presión osmótica de van 't Hoff, medios hipotónico, isotónico e hipertónico, lisis/crenación en eritrocito y turgencia/plasmólisis vegetal. | `Π = (Osm / 1000) · R · T`. El agua neta va hacia mayor osmolaridad; la pared celular protege a la célula vegetal con turgencia (`P > 0`). | **1E:** Lleva un eritrocito a lisis o crenación y compara con una célula vegetal turgente (*Equilibrio Osmótico*). |
| **2A · VSEPR y Polaridad** (`chem-vsepr`) | Química (enlaces en **3.º a 5.º año**) | Enlaces químicos, pares de electrones libres, geometría molecular VSEPR, ángulo de enlace, momento dipolar y vibración térmica. | Dos pares libres en el oxígeno doblan el H2O (`104.5°`, polar), mientras que el CO2 queda lineal (`180°`, apolar). | **2A:** Explora el CO2 lineal o calienta H2O a `>= 500 K` (*Arquitecto Molecular*). |
| **2B · Cinética y Catálisis** (`chem-kinetics`) | Química (**4.º a 5.º año**) | Velocidad de reacción, teoría de colisiones, energía de activación (`Ea`), efecto de la temperatura y acción de catalizadores o enzimas. | Según Arrhenius, bajar la barrera `Ea` con un catalizador y subir `T` multiplica los choques efectivos por segundo. | **2B:** Activa el catalizador (`kin-catalyst`) y sube `T >= 400 K` (*Acelerador Químico*). |
| **2C · Escala de pH y Titulación** (`chem-ph`) | Química (mezclas en 1.º y 2.º; ácido-base en **4.º a 5.º año**) | Acidez y basicidad, escala de pH (`0` a `14`), concentración `[H+]`, neutralización con bureta y punto de equivalencia. | Cada punto de pH cambia por `10` la concentración `[H+]`. Al neutralizar el ácido con base, el pH llega cerca de `7.0`. | **2C:** Dosifica `> 5 mL` de base hasta estabilizar entre pH `6.7` y `7.5` (*Maestro de Titulación*). |
| **2D · Ley de los Gases Ideales** (`chem-gas`) | Química (estados de la materia en 1.º-3.º; gases en **4.º a 5.º año**) | Leyes de Boyle, Charles y Gay-Lussac unificadas en la ecuación de estado `PV = nRT` y teoría cinética de los gases. | `P · V = n · R · T`: si reduces el volumen `V` a la mitad con `T` constante, la presión `P` se duplica por más choques. | **2D:** Comprime el volumen o calienta el gas hasta lograr `>= 2.5 atm` (*Domador de Presión*). |
| **2E · Estequiometría y Reactivo Limitante** (`chem-stoich`) | Química (**3.º a 5.º año**) | Balanceo por coeficientes enteros mínimos, ley de conservación de la masa de Lavoisier, reactivo limitante, exceso y porcentaje de rendimiento. | Nunca compares gramos en bruto: divide `moles / coeficiente`. El menor cociente fija el reactivo limitante y conserva la masa total exacta. | **2E:** Balancea una de las 5 reacciones clásicas con coeficientes mínimos y detecta el reactivo limitante (*Guardia de Lavoisier*). |
| **3A · Ondas 3D e Interferencia** (`phys-waves`) | Física (sonido y luz en 1.º-2.º; ondas en **4.º a 5.º año**) | Frecuencia (`f`), amplitud (`A`), longitud de onda (`λ`), superposición, interferencia constructiva y cancelación destructiva. | `λ = v / f`. Con desfase `φ` cercano a `π rad` (`180°`), cresta y valle chocan y se cancelan en el centro. | **3A:** Ajusta el desfase `φ >= 2.8 rad` para ver interferencia destructiva (*Ingeniero Acústico*). |
| **3B · Órbitas de Kepler** (`phys-kepler`) | Física (**4.º a 5.º año**) | Ley de gravitación universal, leyes de Kepler, excentricidad orbital (`e`), órbitas circulares, elípticas y velocidad de escape. | `e ≈ 0` es círculo, `0 < e < 1` es elipse; al superar `√(2GM/r)` el satélite vence la gravedad y escapa. | **3B:** Logra órbita casi circular (`e < 0.08`) o velocidad de escape (*Navegante Orbital*). |
| **3C · Movimiento Parabólico** (`phys-projectile`) | Física (movimiento en 2.º; cinemática 2D en **3.º a 5.º año**) | Lanzamiento de proyectiles, descomposición en ejes X (MRU) e Y (caída libre), altura máxima y alcance horizontal. | Sin fricción del aire, el alcance crece con `v0²` y `sin(2θ)`, logrando su máximo horizontal a `45°`. | **3C:** Calibra ángulo y rapidez `v0` hasta dar en la diana (*Artillero Preciso*). |
| **3D · Óptica y Ley de Snell** (`phys-optics`) | Física (luz y espejos en 1.º-2.º; óptica geométrica en **4.º a 5.º año**) | Índice de refracción (`n`), ángulo de incidencia y refracción, Ley de Snell, ángulo crítico y Reflexión Interna Total (fibra óptica). | `n1 · sin(θ1) = n2 · sin(θ2)`. Si `n1 > n2` y pasas el ángulo crítico `arcsin(n2/n1)`, el rayo rebota 100%. | **3D:** Pasa de medio más denso a menos denso hasta activar Reflexión Interna Total (*Maestro de Fibra Óptica*). |
| **3E · Circuitos Eléctricos y Ley de Ohm** (`phys-circuits`) | Física (**4.º a 5.º año**) | Circuitos DC en serie, paralelo y mixto, resistencia equivalente (`Req`), potencia (`P = V·I`), leyes de Kirchhoff (KVL/KCL), interruptor y fusible. | En serie `Req = R1+R2+R3` y la corriente es igual; en paralelo `1/Req = 1/R1+1/R2+1/R3` y el voltaje es igual en cada rama. | **3E:** Compara serie, paralelo y mixto, verifica KVL/KCL y prueba la protección del fusible (*Ingeniero de Circuitos*). |

---

## 2. Dinámica de aula en 10 minutos (sin equipos costosos)

Esta rutina funciona con un solo proyector o televisor frente al salón, o con los teléfonos de los estudiantes trabajando en parejas o tríos. Una vez cargada la página, todo corre directo en el navegador sin necesitar insumos ni reactivos caros.

### Flujo de 4 pasos
**Proyectar o abrir en celulares -> Activar `Modo Bachillerato` -> Superar la Misión de 30 s -> Pulsar `Ficha Lab` para descargar la entrega con mediciones reales.**

### Cronograma minuto a minuto

1. **Minutos 0 a 2: Gancho cotidiano (en grupo)**
   - El docente proyecta el módulo del día (por ejemplo, `2E · Estequiometría`, `1E · Ósmosis` o `3E · Circuitos Eléctricos`) o comparte el enlace del experimento en el grupo del salón.
   - Se activa **`Modo Bachillerato`** para mostrar la analogía cotidiana y la fórmula sin tecnicismos innecesarios.
   - Pregunta rápida al curso antes de tocar nada: *"¿Qué creen que pasa si bajamos la concentración externa / quitamos la mielina / agregamos un bombillo en paralelo?"*

2. **Minutos 2 a 5: Misión de 30 segundos**
   - Cada estudiante o pareja mueve los controles 3D (deslizadores y botones del experimento) para cumplir la **Misión** del módulo en menos de 30 segundos mientras observa cómo cambian en vivo las mediciones en unidades SI.
   - Quien completa la misión desbloquea la insignia del módulo (la racha avanza hasta `15/15`) y verifica su razonamiento con el **Detector de Trampas de Examen**.

3. **Minutos 5 a 8: Descarga de `Ficha Lab` con mediciones reales**
   - Con el estado ganador en pantalla, cada estudiante pulsa **`Ficha Lab`**.
   - Se descarga automáticamente un archivo Markdown (`.md`) con su nombre, fecha, racha de misiones, tabla de mediciones SI capturadas de su simulación, estado de la misión, pregunta de reflexión y enlace reproducible del experimento.
   - El estudiante escribe en 2 líneas su explicación breve usando los números que obtuvo y puede apoyarse en el **Solucionador Paso a Paso**.

4. **Minutos 8 a 10: Cierre y entrega**
   - Los estudiantes envían su archivo de `Ficha Lab` (o pegan el enlace reproducible generado con `Link`) por WhatsApp, Google Classroom o correo del docente.
   - Cierre grupal de 1 minuto revisando el mito corregido y el resultado numérico con todo el salón.

> **Consejo para salones con pocos teléfonos o señal intermitente:** organiza equipos de 3 personas (un piloto que mueve el 3D, un lector que revisa la telemetría SI y un relator que redacta la explicación en la `Ficha Lab`). Si falla el internet durante la clase, evita recargar la pestaña: la simulación y la descarga de `Ficha Lab` siguen funcionando en local.

---

## 3. Guía práctica: módulo `1C · Microscopía y Bioimagen` con tu celular

No hace falta una cámara científica dedicada para medir y contar células o colonias reales. Con cualquier microscopio escolar (de cebolla, mucosa bucal, levaduras, agua de charco o placas Petri iluminadas) y la cámara de tu teléfono puedes analizar muestras reales usando **segmentación automática por umbral de Otsu**.

### Paso 1: Prepara el microscopio y el teléfono
1. Enfoca normalmente la muestra mirando primero por el ocular del microscopio escolar con el objetivo que tengas disponible (`10x` o `40x` seco son los más fáciles para empezar).
2. Limpia con un paño suave tanto el lente superior del ocular como el lente de la cámara principal de tu teléfono.
3. Desactiva el flash del teléfono.

### Paso 2: Pega la cámara al ocular sin perder el círculo de luz
1. Abre la cámara normal de tu teléfono (en modo Foto `1x`, sin zoom digital excesivo).
2. Acerca la lente principal lentamente al ocular dejando apenas unos **3 a 5 milímetros** de separación (o apoya los dedos sobre el borde metálico del ocular como tope para evitar vibraciones).
3. Busca en pantalla el círculo luminoso del campo visual. Cuando quede centrado y nítido, **toca la pantalla sobre una célula** para fijar el enfoque y bajar un poco el brillo si la imagen se ve quemada.
4. Toma 2 o 3 fotos y quédate con la más nítida y con mejor contraste entre las células (o colonias) y el fondo.
5. Si el borde negro alrededor del círculo es muy grande, recorta la foto ligeramente en la galería dejando solo la zona iluminada con las células.

### Paso 3: Sube la foto al módulo `1C` y deja que Otsu cuente por ti
1. En **Open Science 3D Lab**, entra en **Biología -> `1C · Microscopía y Bioimagen`**.
2. En el selector de objetivo, elige el aumento más cercano al que usaste en tu microscopio (por ejemplo `10x` o `40x`). Si vas a iluminar muestra teñida o de placa normal, selecciona **`Campo Claro (550 nm)`** (o `GFP` / `DAPI` / `mCherry` si trabajas con fluorescencia o quieres probar distintos filtros de visualización).
3. Pulsa **`Subir Foto Microscopio`** y selecciona la fotografía desde la galería de tu teléfono (la app acepta imágenes estándar de cámara como JPG/PNG/WebP, además de archivos `.pgm` y `.csv`, y ajusta la resolución internamente hasta `256 px` por lado para analizarla al instante).
4. En unos instantes verás en la tarjeta **Bioimagen 2D** y en el panel derecho:
   - **Umbral de Otsu (`Otsu`):** valor automático (`0` a `255`) que separa las células del fondo sin que tengas que adivinar a ojo.
   - **Células:** conteo total de células o colonias detectadas por componentes conexos.
   - **Confluencia (%):** porcentaje del campo visual cubierto por muestra.
   - **Área media (`µm²`) y Diámetro medio (`Ø µm`):** tamaño promedio calculado según la escala óptica del objetivo seleccionado.
   - **Abbe `d`:** límite físico de resolución (`d = 0.61 · λ / NA`) para entender qué tan fino puede ver ese lente.

### Paso 4: Completa la Misión `1C` y exporta tu entrega
1. Para comparar cómo cambia el límite de difracción de Abbe al pasar de aire a inmersión en aceite, cambia el objetivo a **`100x (NA 1.40 Aceite)`** y ajusta el deslizador de foco **`Z`** cerca de `0.0 µm`.
2. Verifica que tengas al menos **5 células** resueltas para completar la Misión `1C` (*Ojo de Microscopista*).
3. Si quieres guardar datos crudos para una tabla de clase o gráfica en hoja de cálculo, usa los botones **`CSV`** o **`JSON`**. Para entregar tu práctica escolar lista, pulsa **`Ficha Lab`**.

### Solución rápida de problemas con fotos reales
- **El conteo marca 0 o cuenta el borde negro:** recorta la foto para eliminar el anillo oscuro del ocular antes de subirla; así el umbral de Otsu evalúa solo el área iluminada con células.
- **Muchos puntos falsos por suciedad:** limpia el cubreobjetos y el ocular, evita burbujas de aire al montar la lámina y asegura buena iluminación uniforme desde el espejo o LED inferior del microscopio.
- **Las células salen borrosas o pegadas:** vuelve a enfocar con el tornillo micrométrico del microscopio y bloquea el enfoque tocando la pantalla del teléfono antes de disparar.

---

## 4. Detector de Trampas de Examen (OpenStax + Feynman)

Los 15 módulos incluyen **3 trampas conceptuales reales por módulo** (**45 trampas en total**), extraídas de los libros de referencia **OpenStax** (Biología, Química y Física), las **Conferencias de Feynman** (*Feynman Lectures Vol. I*), Serway & Jewett, Halliday/Resnick y Tipler/Mosca.

En lugar de mostrar una lista estática, el detector lee en vivo los controles que tú estás moviendo y resalta el error frecuente exacto para ese instante con su corrección y cita bibliográfica:

| Área | Módulos y total | Ejemplos de trampa frecuente detectada en vivo | Corrección rápida |
| :--- | :--- | :--- | :--- |
| **Biología** | `1A..1E` (15 trampas) | "En agua pura las células vegetales estallan igual que los glóbulos rojos" (`1E`) o "Un estímulo más fuerte supera `+40 mV`" (`1B`). | La pared celular produce turgencia sin lisis; por la Ley del Todo o Nada, la intensidad cambia la frecuencia, no el pico de voltaje. |
| **Química** | `2A..2E` (15 trampas) | "El reactivo limitante siempre es el de menos gramos" (`2E`) o "Un catalizador aumenta el producto final" (`2B`). | Se compara `moles / coeficiente`, nunca gramos; el catalizador solo reduce `Ea` para llegar más rápido, sin alterar `Delta H`. |
| **Física** | `3A..3E` (15 trampas) | "Agregar bombillos en paralelo aumenta `Req`" (`3E`) o "En el ápice de una parábola la aceleración vale cero" (`3C`). | Cada rama paralela abre un camino extra y reduce `Req`; en el ápice solo `vy = 0`, mientras `vx` y `g` siguen activos. |

---

## 5. Solucionador Paso a Paso con tus Valores Vivos

Cada uno de los **15 Módulos 3D** cuenta con un solucionador guiado de pizarra que toma automáticamente la telemetría viva de tu simulación (por ejemplo, `V`, `R1`, `R2` en `3E`; `pH` en `2C`; `c_in`, `c_out` y `T` en `1E`) y redacta un problema resuelto en **4 pasos claros** con unidades SI:

1. **Paso 1 (Datos):** extrae los valores reales que configuraste en el simulador (o valores realistas por defecto si aún no los mueves).
2. **Paso 2 (Fórmula):** muestra la ecuación exacta del tema (van 't Hoff, Arrhenius, Ley de Snell, Ley de Ohm, Abbe/Rayleigh, gases ideales o estequiometría).
3. **Paso 3 (Sustitución):** reemplaza tus números paso a paso para que puedas verificar cómo sale el resultado en la calculadora.
4. **Paso 4 (Interpretación):** explica qué significa físicamente o químicamente el resultado (`finalAnswerEs`) para que puedas justificar tu respuesta en el examen y en la `Ficha Lab`.

> **Consejo para estudiar antes de un examen:** mueve un control en el 3D, predice el resultado en tu cuaderno y luego abre el **Solucionador Paso a Paso** para comparar tu procedimiento contra los 4 pasos y revisar el **Detector de Trampas de Examen** del mismo módulo.

---

## 6. Novedades de la versión `v5.1.0` (12 libros digeridos: *OpenStax*, *Feynman* y *Faraday*)

Para llevar el laboratorio 3D aún más cerca de la enseñanza real en aula y casa, `v5.1.0` suma **3 nuevas capas pedagógicas** construidas a partir de los 12 textos de referencia (*OpenStax Biology, Chemistry, Physics, Anatomy, Microbiology, Organic Chemistry y Astronomy*, las *Conferencias de Feynman* y *The Chemical History of a Candle* de Faraday):

| Nueva capa `v5.1.0` | Cobertura | Qué aporta al estudiante y al docente |
| :--- | :--- | :--- |
| **Casos Reales 1-Clic** | **30 escenarios** (2 contrastantes por cada uno de los 15 módulos) | Carga en un clic situaciones concretas de medicina, industria, ambiente y vida diaria (por ejemplo, anemia falciforme en `1A`, emergencia IV hipotónica en `1E`, reactor Haber-Bosch en `2E`, fibra óptica en `3D` o sobrecarga de breaker en `3E`) con narrativa y cita bibliográfica. |
| **Puentes Interdisciplinarios + Glosario Visual** | **15 puentes cruzados** + **30 términos SI** (2 por módulo con buscador) | Conecta cada módulo con otra disciplina (Biología, Química o Física, por ejemplo la neurona `1B` con circuitos de Ohm `3E`, o la ósmosis `1E` con gases ideales `2D`) e incluye un glosario buscable sin distinción de mayúsculas ni tildes. |
| **Experimentos Caseros Seguros** | **15 prácticas sin laboratorio** (5 a 20 min, 3 pasos) | Propone una experiencia segura con materiales cotidianos para cada módulo (ADN de fresa, regla de tiempo de reacción, papa con sal, repollo morado, elipse con hilo o LED con pila AA), siempre con observación explicada y nota de seguridad obligatoria. |

Además, la **`Ficha Lab`** en Markdown ahora registra la racha completa sobre **`15/15`** e integra automáticamente las secciones **`## Puente Interdisciplinario`** y **`## Experimento Casero Seguro`** listas para entregar o practicar en casa.
