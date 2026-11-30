# Formularios SOLVERS · Mantenimiento de bombas — propuesta de contenido

Borrador v1 (30-11-2026, sesión 10): v0 ajustada con las respuestas de Juan (§0). Sin código todavía.
**Maqueta (sesión 12):** `maqueta-mantenimiento-bombas.html`, con las preguntas para el papá de Juan al principio.
La hoja se diseña desde cero para que el papá de Juan la revise en la maqueta y la adapte a su gusto.
Investigación: API RP 697 (*Pump Repair*, 1.ª ed. 2023), API 610 / ISO 13709, API RP 686, API 682, ISO 10816-7 / 20816,
ISO 21940-11, IEEE 43, normas PDVSA GA-201 (bombas centrífugas, remite a API 610) y GA-202 (desplazamiento positivo).

## 0. Decisiones de Juan (30-11-2026)

| Tema | Decisión |
|---|---|
| Tipos de bomba v1 | **Centrífuga horizontal** (en voladizo OH y entre cojinetes BB), **vertical tipo turbina** y **sumergible**. Engranajes, tornillo y pistón en una v2 |
| Unidades | **Unidad principal en Ajustes** (mm o pulgadas); se captura en la principal y **el informe muestra las dos**. Pulgadas en **milésimas** por defecto (9,8 milésimas), cambiable a decimales (0,0098") en Ajustes |
| PDF | **Registro interno** primero (como Acueducto): logo SOLVERS, sin firmas; nombres de los responsables sí |
| Alineación y arranque | Se hacen **seguido: son parte de la garantía** del mantenimiento → fases normales del informe, se marcan «no aplica» si no se hicieron |
| Desmontaje / montaje | El paquete es **reparar la bomba**; el desmontaje y el montaje en sitio **pueden o no** estar incluidos (interruptores en General) |
| Aprobación del alcance | **No hay** aprobación intermedia del cliente: un solo informe de principio a fin |
| Historial por TAG | **Sí, solo en el teléfono**, con respaldo y recuperación: ficha de cada bomba y sus mediciones para comparar en la próxima reparación |
| Hoja de mediciones | **Desde cero**; el papá de Juan la revisa en la maqueta y la adapta |
| Criterios | **Por norma, con selector de norma** (perfil normativo por informe, §5); **API por defecto**. Incluye un perfil para **Jet A-1** (por lo general, plantas de suministro de combustible a aeropuertos) |
| Vibración | **No se mide la vibración en operación.** El balanceo lo hacen talleres externos: se anexan sus reportes o valores |

## 1. Alcance y supuestos

- **Solvers es contratista:** el alcance es **reparar la bomba**. El núcleo del informe va de **recepción → desarme →
  mediciones → reparación → ensamble → pruebas en taller**, seguido de **alineación y puesta en marcha** (parte de la
  garantía). Si Solvers además desmonta o monta la bomba en sitio, se activan esas fases en General.
- **Un informe = una bomba (TAG) = una orden de trabajo.** El accionador (motor, turbina) se registra como dato; si se
  repara el motor sumergible, entra en el módulo de sumergibles.
- **«Encontrado» y «dejado» en cada medición** (*as found / as left*). API RP 697 pide entregar al dueño un paquete de
  reparación con los resultados de inspección de antes y de después y la lista de todo componente reparado o reemplazado.
  Si el TAG ya tiene historial en el teléfono, cada tabla suma la columna **«anterior»** (última reparación).
- **Criterio de aceptación junto a cada medición**, con su fuente. El informe elige un **perfil normativo** (§5) que precarga
  los criterios; cualquier valor se puede reemplazar por el del manual del fabricante (que siempre manda) y el PDF dice qué
  criterio se usó en cada fila.
- **Unidades:** se guardan siempre en mm; se capturan en la unidad principal de Ajustes; pantalla y PDF muestran ambas
  (p. ej. «0,25 mm (0,0098")»).
- **Tipos de bomba:** un núcleo común y un módulo por tipo (§3.8).

## 2. Fases del informe

| # | Fase | Dónde | Cuándo |
|---|---|---|---|
| 0 | Datos generales, perfil normativo, equipo de trabajo e instrumentos | — | Siempre |
| 1 | Identificación de la bomba y del servicio (se precarga del historial del TAG) | — | Siempre |
| 2 | Inspección en sitio y desmontaje | Planta | Si Solvers desmonta |
| 3 | Recepción (estado tal como llega) | Taller | Siempre |
| 4 | Desarme e inspección visual por componente | Taller | Siempre |
| 5 | Levantamiento del eje (dibujo y medidas) | Taller | Siempre (si hay eje) |
| 6 | Mediciones dimensionales «encontrado» | Taller | Siempre |
| 7 | Ensayos no destructivos | Taller | Si aplica |
| 8 | Diagnóstico interno (hallazgos y trabajos a realizar) | — | Siempre |
| 9 | Reparaciones, repuestos y balanceo | Taller | Siempre |
| 10 | Ensamble y mediciones «dejado» | Taller | Siempre |
| 11 | Pruebas en taller (hidrostática, giro, banco) y preservación | Taller | Si aplica |
| 12 | Montaje, alineación y verificaciones de instalación | Planta | Habitual (garantía); montaje si Solvers monta |
| 13 | Puesta en marcha (lecturas de arranque) | Planta | Habitual (garantía) |
| 14 | Cierre: hallazgos, causa probable, recomendaciones, estado final | — | Siempre |

Cada fase admite fotos con leyenda y observación libre. El informe puede quedar abierto varios días (el trabajo de taller
dura días o semanas): cada fase guarda su fecha y responsable.

## 3. Contenido por fase

### 3.0 Datos generales
- N° de informe (correlativo por teléfono, editable, como en Acueducto), N° de orden/contrato del cliente, fechas de inicio y fin.
- Cliente, planta/instalación, área/unidad, contacto del cliente.
- Tipo de trabajo: preventivo / correctivo / predictivo (por condición) / reacondicionamiento general (*overhaul*).
- **Perfil normativo** (§5): API / Industria general / Agua / Jet A-1 / Fabricante.
- Interruptores de alcance: Solvers desmonta en sitio (sí/no), Solvers monta (sí/no), alineación y arranque (sí/no; por defecto sí).
- TAG: al escribirlo, la app busca el historial del teléfono y ofrece precargar la ficha.
- Equipo de trabajo (lista guardada de personas, como Acueducto) con rol: supervisor, mecánico, ayudante, inspector END…
- Instrumentos (lista guardada) con serie y fecha de calibración: micrómetros de exteriores e interiores, comparador de
  carátula y base magnética, calibre/vernier, galgas, alexómetro/medidor de interiores, alineador láser, vibrómetro/analizador,
  termómetro infrarrojo, megóhmetro, torquímetro, manómetros, tacómetro.

### 3.1 Identificación de la bomba y del servicio
- **TAG**, descripción del servicio, ubicación.
- **Placa de la bomba:** fabricante, modelo, tamaño (p. ej. 3×4-10), N° de serie, tipo API 610 (OH1…OH6, BB1…BB5, VS1…VS7)
  o tipo genérico, N° de etapas, caudal, altura, rpm, Ø de impulsor instalado y máximo, sentido de giro, material.
- **Accionador:** tipo (motor eléctrico, turbina, motor diésel), fabricante, potencia (kW/HP), tensión, corriente, rpm, carcasa (*frame*),
  rodamientos LA/LOA, N° de serie.
- **Condiciones de servicio:** fluido, temperatura, presión de succión y descarga, densidad, sólidos/abrasivos, horas de operación.
- **Sellado:** empaquetadura o sello mecánico (fabricante, modelo, tipo: sencillo/doble/cartucho, plan API 682 de lavado: 11, 13, 21, 23, 32, 52, 53, 54…).
- **Acople:** tipo (rejilla, engranajes, elastomérico, láminas/disco, rígido), fabricante, tamaño, separación entre extremos de ejes (DBSE).
- **Cojinetes y lubricación:** rodamientos (designación, p. ej. 6310-C3, par 7310-BECBM) o cojinetes de casquillo; lubricación
  con aceite (anillo, salpique, niebla, forzada; ISO VG) o grasa.
- **Historial:** fecha y motivo de la última reparación, síntoma reportado por el cliente (fuga de sello, vibración, ruido,
  temperatura, bajo caudal/presión, se trabó, consumo alto…), documentos recibidos (hoja de datos, curva, planos, manual).

### 3.2 Inspección en sitio y desmontaje (si Solvers desmonta)
- Con la bomba operando (si se puede): temperatura de cojinetes, presiones de succión y descarga, caudal si hay
  medidor, corriente por fase, ruido/cavitación, fugas, estado del sistema de sello y lubricación.
- Con la bomba parada y bloqueada: **alineación encontrada**, **pata coja** por pata, **tensión de tuberías** (movimiento del eje
  al soltar los pernos de las bridas de succión y descarga), estado de base, lechada (*grout*) y pernos de anclaje.
- Fotos del conjunto antes de desmontar.

### 3.3 Recepción en taller (estado tal como llega)
- Fecha y hora, quién entrega, medio de transporte. Conjunto recibido (bomba sola / con motor / con base / solo el rotor).
- Faltantes y piezas sueltas, daños de transporte, bridas tapadas o no, placas presentes, estado de pintura.
- ¿Gira libre a mano? (sí / con dificultad / trabada), ruido al girar.
- Juego axial y movimiento radial del eje **tal como llega** (comparador).
- Aceite: nivel, color, agua, partículas metálicas; tomar muestra (sí/no).
- Fotos obligatorias: vista general (4 lados), placa, bridas, zona de sello, acople.

### 3.4 Desarme e inspección visual
- Marcas de posición (*match marks*) antes de separar piezas (sí/no + foto).
- Una ficha por componente con: **estado** (bueno / desgaste normal / dañado / reemplazar), **tipo de daño** (desgaste,
  rozamiento, corrosión, erosión, cavitación, picaduras, fisura, deformación, depósitos/incrustación, decoloración por
  temperatura, ataque químico, falla de soldadura, rosca dañada), **ubicación**, foto y observación.
- Componentes de una centrífuga: carcasa/voluta, tapa, impulsor(es), anillos de desgaste (carcasa e impulsor), eje, camisa(s),
  tuerca del impulsor, chavetas, sello mecánico o empaquetadura (caras, elastómeros, resortes, camisa del sello, prensa),
  buje de garganta, rodamientos o casquillos, caja de rodamientos, sellos de aceite/laberintos, deflectores, anillo de aceite,
  difusores/tazones (multietapa), tambor o disco de balance, acople, juntas, pernos y espárragos.
- Para los rodamientos: marca y designación encontrada, modo de daño (picadura, desconchado, falso brinelado, corrosión,
  sobrecalentamiento, contaminación, patinaje, giro en el asiento) y foto de pistas y jaula.

### 3.5 Levantamiento del eje — el «dibujo del eje»
Pensado para la forma de trabajar del papá de Juan: medir el eje **por estaciones** desde el extremo del acople hasta el
extremo del impulsor y que la app **dibuje el eje escalonado a escala** con sus cotas (SVG, también en el PDF).
- Datos del eje: longitud total, material (si se conoce), sentido de rosca de la tuerca del impulsor.
- **Tabla de estaciones** (A, B, C…): función del tramo (asiento de acople, asiento de rodamiento LA/LOA, zona de sello/camisa,
  asiento del impulsor, rosca, cuello, hombro), Ø nominal/plano, **Ø medido a 0° y a 90°** (la app calcula ovalidad) y, en
  tramos largos, en dos puntos (conicidad), longitud del tramo, **descentramiento (TIR)** y estado superficial.
- **Chaveteros:** estación, ancho × profundidad × largo, estado. **Roscas:** designación (M48×2, 1-7/8"-12 UN…), sentido, estado.
  Radios y chaflanes en hombros de rodamiento.
- **Rectitud:** eje apoyado en bloques en V o entre puntos; TIR en cada estación → gráfico de descentramiento a lo largo del eje.
- Opción de adjuntar foto del croquis hecho a mano y del eje en el torno/bloques en V.
- Lo fuera de tolerancia se marca en rojo en el dibujo y en la tabla.

### 3.6 Mediciones dimensionales («encontrado») — centrífuga
Cada fila: elemento, medida(s) encontrada(s), valor calculado (holgura, ovalidad, interferencia), criterio y fuente,
**resultado** (✔ / ✖), y luego la medida «dejado» (§3.10).
- **Anillos de desgaste:** Ø interior del anillo de carcasa y Ø exterior del cuello del impulsor (en 3 posiciones, o 2 a 90°),
  holgura diametral = Ø carcasa (máx.) − Ø impulsor (mín.); delantero y trasero; por etapa en multietapa.
- **Impulsor:** Ø exterior (recorte), ancho de salida, estado de álabes y cubiertas, ajuste del agujero al eje, chavetero.
  Impulsor abierto/semiabierto: holgura frontal impulsor–carcasa (o placa de desgaste).
- **Ajustes eje–componentes:** asiento del impulsor, camisa, acople (holgura o interferencia medida).
- **Asientos de rodamientos:** Ø del eje en el asiento y Ø del alojamiento en la caja (2 planos a 90°), ajuste resultante.
  Cojinete de casquillo: holgura (plastigage o micrómetro), contacto, estado del babbitt.
- **Rotor y caja de sello:** juego axial (*end play*), movimiento radial del eje, perpendicularidad de la cara de la caja de
  sello, concentricidad del alojamiento del sello, TIR en la zona del sello y en el extremo del acople.
- **Carcasa:** Ø de alojamientos (anillos, buje de garganta), caras de junta, espesor en zonas erosionadas.
- **Buje de garganta, buje de estrangulamiento, tambor/disco de balance:** holgura diametral.

### 3.7 Ensayos no destructivos (si aplica)
Por pieza: método (visual VT, líquidos penetrantes PT, partículas magnéticas MT, ultrasonido UT, dureza), zona, resultado,
N° de reporte e inspector certificado (nivel). Típico: eje (fisuras en chaveteros y cambios de sección), impulsor, carcasa
reparada con soldadura.

### 3.8 Módulos por tipo de bomba (se activan según el tipo elegido en §3.1)
- **Vertical tipo turbina / eje largo (VS):** holgura de bujes de tazón y de bujes de línea (Ø buje − Ø eje), rectitud de cada
  tramo de eje de línea, estado y longitud de acoples roscados/de manguito, caras de los tramos de columna (paralelismo y
  estado de rosca/brida), ajuste lateral (levante) del impulsor, colador/canasta, cabezal de descarga. Si el motor es vertical
  de eje hueco: descentramiento del eje y juego axial del motor.
- **Sumergible (pozo, aguas residuales):** resistencia de aislamiento a tierra (megóhmetro, tensión de ensayo, MΩ, corregida a
  40 °C si se mide la temperatura) e índice de polarización si se hace; resistencia de devanados por fase y desequilibrio %;
  estado del cable (longitud, empalmes, cortes); aceite de la cámara de sellos (¿agua?, cambio); sellos mecánicos superior e
  inferior; sensores de temperatura y humedad; rodamientos del motor; estado de rejilla/cortador; **pruebas antes y después**.
- **Desplazamiento positivo rotativa (v2):** engranajes: holgura punta–carcasa, holgura axial (lateral), juego entre dientes,
  bujes; tornillo: holgura de flancos, engranajes de sincronismo; cavidad progresiva: Ø del rotor, estado del estator;
  válvula de alivio y su presión de calibración.
- **Reciprocante (v2):** émbolos/pistones (Ø, ovalidad, rayado), camisas, empaquetadura, válvulas, asientos y resortes
  (estanqueidad), cruceta–guía (holgura), bielas y cojinetes (holgura), cigüeñal (Ø de muñones, ovalidad, juego axial).

### 3.9 Diagnóstico interno
- Resumen de hallazgos (la app propone la lista con todo lo marcado ✖ o «reemplazar»).
- Trabajo a realizar por componente: reparar / reemplazar / reacondicionar / dejar igual. Sin aprobación intermedia del
  cliente (decisión de Juan): queda como registro de lo que se decidió y por qué.

### 3.10 Reparaciones, repuestos, balanceo y ensamble («dejado»)
- **Reparaciones realizadas** por componente: mecanizado/rectificado, metalizado, encamisado, soldadura y mecanizado, cambio de
  anillos (nuevo Ø mecanizado), enderezado (solo con aprobación del cliente; la especificación IOGP S-615 para bombas API 610 prohíbe reparar ejes con soldadura), recorte de impulsor, pulido, recubrimiento.
- **Repuestos:** descripción, código/N° de parte, cantidad, nuevo u original reacondicionado, proveedor.
- **Balanceo (taller externo):** taller, fecha, N° de reporte, pieza (impulsor, rotor completo), un plano o dos, grado ISO
  21940-11 pedido (G2.5 / G6.3), desbalance residual inicial y final por plano (g·mm) si el reporte los da; **foto o PDF del
  reporte anexado**.
- **Ensamble — mediciones «dejado»:** holguras de anillos y bujes, juego axial final, TIR en zona de sello y de acople,
  holgura frontal (impulsor abierto), ajustes de rodamientos; rodamientos montados (marca, designación, método: calentador de
  inducción y temperatura, o prensa).
- **Torques** de pernos críticos (carcasa, tapa, caja de rodamientos, tuerca del impulsor): valor y secuencia/patrón.
- **Sello mecánico instalado:** fabricante, modelo, N° de serie, cota de ajuste/compresión o cartucho centrado (separadores
  retirados: sí/no), plan de lavado conectado; o empaquetadura: N° y material de anillos, posición del anillo linterna.
- **Lubricación:** aceite (tipo, ISO VG, volumen, nivel) o grasa (tipo, cantidad); aceitera de nivel constante.
- Giro final a mano libre y uniforme (sí/no). Pintura y preservación (tapas en bridas, inhibidor, etiqueta).

### 3.11 Pruebas en taller (si aplica)
- **Prueba hidrostática** (si se reparó la carcasa con soldadura): presión de prueba, presión máxima de trabajo, duración,
  fluido, resultado (sin fugas / con fugas), gráfico o lecturas cada 5 min.
- **Prueba de giro o de banco** (si hay banco): rpm, presiones, caudal, temperatura de cojinetes, fuga del sello,
  duración (hasta estabilizar temperaturas).

### 3.12 Montaje, alineación y verificaciones de instalación (habitual: garantía)
- Base y lechada, nivelación, **pata coja** por cada pata de motor y bomba (mm), **tensión de tuberías** (movimiento del eje al
  apretar las bridas).
- **Alineación** encontrada y dejada: método (comparadores borde-cara, inverso o láser), desalineación paralela y angular en
  plano vertical y horizontal, DBSE, corrección por crecimiento térmico si el fabricante la da, rpm (define la tolerancia).
- Torque de pernos de anclaje, guarda del acople instalada, **sentido de giro** del motor desacoplado (sí/no).

### 3.13 Puesta en marcha (habitual: garantía)
- **Lista previa al arranque:** lubricación con nivel correcto, sello y su plan de lavado operativo, bomba cebada y venteada,
  válvula de succión abierta, válvula de descarga según el tipo de bomba, guarda instalada, instrumentos, permisos y
  bloqueos retirados, sentido de giro verificado.
- **Lecturas de arranque** (tabla en el tiempo: 0, 15, 30, 60 min y hasta estabilizar): presión de succión y descarga, caudal,
  corriente por fase, tensión, rpm, **temperatura de cojinetes** (bomba y motor), fuga del sello, ruido/cavitación.
- **Vibración:** no se mide (decisión de Juan). Si el cliente o un tercero la mide, se anexa su reporte (foto o PDF).
- Resultado: operación aceptada / aceptada con observaciones / no aceptada. Nombre del representante del cliente.

### 3.14 Cierre
- Hallazgos principales y **causa probable de la falla** (lista: desalineación, desbalance, cavitación/NPSH insuficiente, operación
  fuera del punto de mejor eficiencia, falla de lubricación, falla del sello o de su plan de lavado, tensión de tuberías,
  pata coja/base, rodamiento mal montado, corrosión/erosión, sólidos, desgaste normal, otra) con su justificación.
- Recomendaciones (operación, repuestos a tener en almacén, próxima inspección, mejoras: p. ej. cambiar a cartucho, anillos
  no metálicos, sello con otro plan).
- **Estado final del equipo:** apto / apto con observaciones / no apto.
- Responsables (nombres, sin firmas en esta versión): ejecutó, supervisó; representante del cliente en el arranque.
- Al cerrar, la ficha del TAG y sus mediciones se guardan en el **historial del teléfono** (§3.15).

### 3.15 Historial por TAG (en el teléfono)
- Ficha por TAG: cliente, planta, servicio, placa de bomba y accionador, sello, acople, rodamientos, Ø de impulsor, dibujo del eje.
- Por cada informe cerrado: fecha, N° de informe, síntoma, causa probable, trabajos y repuestos, y las mediciones «dejado».
- Al crear un informe con un TAG conocido: se precarga la identificación y cada tabla y el dibujo del eje muestran el valor
  anterior para comparar (p. ej. desgaste de anillos entre reparaciones). Lista de TAG con buscador.
- Vive solo en ese teléfono: entra en el respaldo (exportar/importar) que ya tiene la app; importar un informe de otro
  teléfono también actualiza el historial.

## 4. PDF del informe (registro interno, como Acueducto)
1. Encabezado SOLVERS (azul `#001B50`, logo, franja naranja) y datos generales, con el perfil normativo usado.
2. Resumen ejecutivo de 1 página: equipo, síntoma, hallazgos, trabajos realizados, estado final, semáforo de mediciones.
3. Identificación de bomba, accionador y servicio.
4. Recepción y desarme (fichas por componente con foto pequeña).
5. **Dibujo del eje** con cotas y TIR + gráfico de descentramiento.
6. **Tablas «anterior / encontrado / dejado / criterio / resultado»** por grupo de mediciones, en las dos unidades.
7. END, reparaciones, repuestos, balanceo, torques, sello y lubricación.
8. Pruebas, alineación y puesta en marcha (si aplican): tabla de lecturas de arranque y reportes anexados.
9. Cierre, recomendaciones y responsables (sin firmas en esta versión).
10. Normas y criterios usados (lista generada según los criterios aplicados).
11. Anexo fotográfico por fase (mismo armado que Acueducto).

## 5. Perfiles normativos (selector de norma) y valores de referencia

Cada informe elige un **perfil** en General; el perfil precarga los criterios de aceptación, la lista de normas que cita el PDF
y, si corresponde, verificaciones extra. Los perfiles se editan en Ajustes. El valor del manual del fabricante siempre manda.

| Perfil | Para qué | Normas base | Criterios / extras |
|---|---|---|---|
| **Petróleo y petroquímica (API)** — **por defecto** (decisión de Juan) | Refinerías, PDVSA, Pequiven | API 610 / ISO 13709, API RP 697, API RP 686, API 682, PDVSA GA-201 | Tabla de abajo; vibración según API 610 |
| **Industria general y química (ANSI / ISO)** | Bombas ASME B73.1 o ISO 5199 | ASME B73.1, ISO 5199, ANSI/HI 9.6.4, ISO 10816-7 cat. II | Holguras y TIR del fabricante o de los fabricantes de sellos; vibración ISO 10816-7 cat. II |
| **Agua potable y servida** | Hidroven, HidroCaribe, pozos | Normas del Hydraulic Institute (ANSI/HI 9.6.4 y afines), ISO 10816-7 cat. II | Igual que el anterior; módulos vertical y sumergible más usados |
| **Combustible de aviación (Jet A-1)** | Plantas de suministro de combustible a aeropuertos (recibo, trasiego, despacho, hidrantes) | API 610 y API 682 + EI 1540 (instalaciones de combustible de aviación) y JIG 2 (depósitos e hidrantes de aeropuerto) | Criterios API, más: **descentramiento ≤ 0,025 mm en el extremo del acople** y **deflexión ≤ 0,05 mm en la cara de la caja de sello** (especificación UFGS 33 52 43.23 de bombas de combustible de aviación); verificaciones extra (abajo) |
| **Fabricante (OEM)** | Cuando hay manual con valores propios | Manual del fabricante | Todos los criterios se cargan a mano desde el manual |

**Verificaciones extra del perfil Jet A-1** (lista de chequeo en las fases de reparación, ensamble y arranque):
- Repuestos y reparaciones en contacto con el combustible **sin zinc, latón, bronce ni otras aleaciones de cobre**
  (anillos, bujes, camisas, recubrimientos, metalizados); registrar el material de cada repuesto (UFGS 33 52 43.23).
- Sello mecánico según API 682 y **buje de estrangulamiento no chispeante**; guarda de acople no chispeante.
- Motor **a prueba de explosión** para el área clasificada (clase I, div. 1, grupo D o zona equivalente): registrar
  marcado y estado de la envolvente, prensaestopas y sellos de conduit.
- *Prácticas recomendadas (sin norma consultada; confirmar con el cliente):* continuidad de puesta a tierra y equipotencialidad (*bonding*) de bomba, motor y base.
- Limpieza: sin residuos de mecanizado, granallado, trapos ni pintura en pasajes internos; tapones en bridas.
  Tras la prueba hidrostática con agua, **secado completo** (práctica recomendada) (el agua contamina el combustible): registrar cómo se secó.
- Normas EI 1540 y JIG 2 son de pago: **confirmar con el cliente del aeropuerto** su especificación antes de usar el perfil.

**Tabla del perfil API** (valores por defecto; Juan y su papá deben confirmarlos):

| Medición | Criterio por defecto | Fuente |
|---|---|---|
| Holgura diametral mínima de anillos de desgaste | Según Ø del elemento giratorio: < 50 mm → 0,25 mm; 50–64,99 → 0,28; 65–79,99 → 0,30; 80–89,99 → 0,33; 90–99,99 → 0,36; 100–114,99 → 0,38; 115–124,99 → 0,41; 125–149,99 → 0,43; 150–174,99 → 0,46; 175–199,99 → 0,48; 200–224,99 → 0,51; 225–249,99 → 0,53; 250–274,99 → 0,56; 275–299,99 → 0,58; 300–324,99 → 0,61 (sigue hasta 650 mm) | API 610, tabla de holguras mínimas (reproducida en manuales Goulds 3600/3610/3620) |
| Holgura adicional | + 0,13 mm (0,005") sobre 260 °C o con materiales propensos al gripado (inoxidables) | API 610 (según Eng-Tips / Bloch) |
| Cambio de anillos | Cuando la holgura llega al doble de la original | Regla práctica (H. Bloch) |
| Descentramiento del eje (TIR) | OH: ≤ 0,025 mm; VS: ≤ 0,04 mm por metro de eje (medido en tramos ≤ 1,2 m); BB: según la tabla de API 610 | API 610 12.ª ed. y API RP 697 (según resumen publicado; **verificar en la norma**) |
| Motor vertical (VS) | Descentramiento del eje girando libre ≤ 0,025 mm; juego axial ≤ 0,125 mm | API 610 (tolerancias del accionador vertical) |
| Juego axial del rotor (rodamientos) | ≤ 0,13 mm (0,005") | Fabricantes de sellos (Chesterton, John Crane) |
| Cara de la caja de sello (perpendicularidad) | ≤ 0,001" por pulgada de Ø del alojamiento (≈ 0,03 mm por cada 25 mm) | John Crane (IOM 588) |
| Concentricidad del alojamiento del sello | ≤ 0,15 mm (0,006") | John Crane (IOM 588) |
| TIR del eje en la zona del sello | ≤ 0,05 mm (0,002") | John Crane (IOM 588) |
| Ajuste de rodamientos | Eje k5 (interferencia ≈ 0,0025–0,018 mm); alojamiento H6/J6 (holgura ≈ 0,0025–0,038 mm) | Bloch, «Pump repair and restoration guidelines» |
| Balanceo de impulsores | G2.5 (API 610); G6.3 uso general; dos planos si el ancho > 1/6 del Ø | ISO 21940-11 (antes ISO 1940-1); API 610 |
| Pata coja | ≤ 0,05 mm (0,002") | API RP 686 / práctica de puesta en marcha |
| Tensión de tuberías | Al apretar bridas, el eje no debe moverse más de 0,05 mm (2 milésimas) | ANSI/ASA S2.75-2017 |
| Alineación (desalineación paralela / angular) | 1200 rpm: 0,032/0,051 mm y 0,5/0,8 mm/m · 1800 rpm: 0,025/0,038 mm y 0,3/0,5 mm/m · 3600 rpm: 0,013/0,019 mm y 0,2/0,3 mm/m (excelente/aceptable) | DOE «Importance of motor shaft alignment», tabla 1 (o el fabricante del acople/láser) |
| Vibración en campo, ISO 10816-7 | Cat. I ≤ 200 kW: A/B 2,5 · B/C 4,0 · C/D 6,6 mm/s · Cat. I > 200 kW: 3,5 · 5,0 · 7,6 · Cat. II ≤ 200 kW: 3,2 · 5,1 · 8,5 · Cat. II > 200 kW: 4,2 · 6,1 · 9,5 (RMS) | ISO 10816-7:2009 (**verificar en la norma**) |
| Vibración, bombas API 610 (OH/BB ≤ 300 kW por etapa, ≤ 3600 rpm) | Global ≤ 3,0 mm/s RMS en la zona preferida (≤ 3,9 en la permitida); VS ≤ 5,0 mm/s | API 610 (según la guía de Europump; **verificar**) |
| Temperatura de aceite (anillo/salpique) | < 82 °C y elevación ≤ 40 °C sobre el ambiente | API 610 (prueba mecánica) |
| Prueba hidrostática | 1,5 × presión máxima de trabajo admisible, mínimo 30 min, sin fugas | API 610 |
| Aislamiento de motor | Mínimo 5 MΩ (devanado aleatorio o < 1 kV); 100 MΩ (bobinas preformadas); índice de polarización ≥ 2 | IEEE 43 |
| Resistencia de devanados | Comparar con el fabricante; diferencias de más de unos pocos % entre fases indican falla | Fluke / fabricantes de sumergibles |

Normas a citar en el PDF según el caso: API RP 697, API 610 / ISO 13709, API RP 686, API 682, API 674/675/676 (desplazamiento
positivo), ISO 10816-7 / ISO 20816, ISO 21940-11, IEEE 43, ANSI/ASA S2.75, normas Hydraulic Institute (bombas de agua),
PDVSA GA-201 y GA-202.

## 6. Preguntas respondidas (30-11-2026)
1. Pulgadas: **milésimas por defecto**, cambiable en Ajustes; siempre se muestran las dos unidades.
2. Perfil por defecto: **API**.
3. Jet A-1: por lo general **plantas de suministro a aeropuertos**.
4. Historial: **solo en el teléfono**, con respaldo y recuperación.
5. Vibración: **no se mide en operación**; el balanceo lo hacen talleres externos y se anexan sus reportes o valores.
   Los valores de vibración de §5 quedan solo como referencia para leer reportes de terceros.

## 7. Notas para la implementación (cuando se apruebe el contenido)
- Mismo motor que Acueducto: carpeta `js/forms/bomba/` registrada en `registry.js`; pasos = fases de §2; las fases
  condicionales (desmontaje, montaje, END, pruebas) se activan en «General».
- Unidades: guardar en mm; conversión en un solo módulo (`unidades.js`); la unidad principal en Ajustes.
- Historial por TAG en localStorage (`fs:bomba:tag:<TAG>`), incluido en el respaldo; fotos del historial no (solo datos).
- Perfiles normativos como datos (JSON) en Ajustes, con su fuente por criterio.
- Componente nuevo «tabla encontrado/dejado» reutilizable (fila = elemento, medidas, cálculo, criterio, resultado).
- Componente nuevo «eje por estaciones» con dibujo SVG a escala (pantalla y PDF).
- El informe puede durar semanas: estado por fase (pendiente / en curso / hecha) en la lista de informes.
- Sugerido: primero una **maqueta HTML** (como `maqueta-inspeccion-acueducto.html`) para que el papá de Juan la revise.

## Fuentes consultadas
- API, anuncio de RP 697 *Pump Repair*: https://www.api.org/products-and-services/standards/important-standards-announcements/rp697
- Alcance de API RP 697 (OH1–OH5, BB1–BB5): https://eshop.normservis.cz/run/print.html?cu=apirp%2F697-ed-1%2F1.4.2023
- Tabla de holguras mínimas API 610 (manual Goulds 3620): https://www.manualsdir.com/manuals/461690/goulds-pumps-3620-iom.html?page=74
- Holgura adicional > 260 °C: https://www.eng-tips.com/threads/api-610-clearances.378731
- H. Bloch, guías de reparación: https://www.chemicalprocessing.com/industrynews/2005/092
- Descentramiento OH/VS según API 610 y RP 697 (resumen): https://pk.linkedin.com/in/asifraza37201
- Tolerancias de accionador vertical API 610: https://tpm4u.wordpress.com/wp-content/uploads/2010/12/api_std_610_centrifugal_pumps.pdf
- John Crane 588 IOM (caja de sello): https://www.johncrane.com/media/c3fbyy5q/john-crane-588usp-iom.pdf
- Chesterton 155 (juego axial): https://chesterton.com/Files/Product%20Assets/Rotating/si155_EN.pdf
- Balanceo API 610 / ISO 1940: https://www.pumpsandsystems.com/following-industry-standard-guidelines-balancing-centrifugal-pumps
- Dos planos si ancho > 1/6 del Ø: https://hydroinc.com/?p=1160
- ANSI/ASA S2.75 (tensión de tuberías): https://pumpsandsystems.com/new-ansiasa-shaft-alignment-standard-adopted
- DOE, tolerancias de alineación: https://www.energy.gov/sites/prod/files/2014/04/f15/importance_motor_shaft_motor_systemts4.pdf
- Pata coja 0,05 mm: https://911metallurgist.com/wp-content/uploads/2016/01/Commissioning-and-Startups-of-New-Units-Pumps.pdf
- Guía de vibración de bombas (Europump; ISO 10816-7, API 610): https://www.scribd.com/doc/311454423/Guidelines-0n-Pump-Vibration
- Temperatura de aceite API 610: https://industrialmonitordirect.com/blogs/knowledgebase/resolving-api-610-pump-bearing-temperature-test-scope
- Prueba hidrostática (Sulzer TP-0020): https://www.sulzer.com/en/-/media/files/q_documents_pe/tp/tp-0020.pdf
- Reparación de bombas verticales (EASA): https://www.pumpsandsystems.com/best-practices-vertical-turbine-pump-repair
- Pruebas de motor sumergible (Grundfos SP): https://www.manualslib.com/manual/1717853/Grundfos-Sp.html?page=26
- PDVSA GA-201 y GA-202: https://www.scribd.com/document/488846880/gb-201-r
- UFGS 33 52 43.23 *Aviation Fuel Pumps* (materiales, sello, descentramiento): https://www.wbdg.org/FFC/DOD/UFGS/UFGS%2033%2052%2043.23.pdf
- EI 1540, 6.ª ed. 2023: https://publishing.energyinst.org/topics/aviation/aviation-fuel-handling/ei-1540-design,-construction,-operation-and-maintenance-of-aviation-fuelling-facilities
- JIG 2 (depósitos e hidrantes de aeropuerto): https://jig.org/standards-publications/jig-2-standard-2
- ANSI/HI 9.6.4 (vibración admisible por tipo de bomba): https://www.pumps.org/wp-content/uploads/2022/01/9.6.4c.pdf
- IOGP S-615 (suplemento a API 610): http://jip33.iogp.org/wp-content/uploads/2022/01/Supplementary-Spec-to-API-Standard-610-Centrifugal-Pumps-S-615v2022-01.pdf
