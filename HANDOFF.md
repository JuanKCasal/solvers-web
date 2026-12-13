# HANDOFF — solvers-web

Estado vivo del proyecto. **Actualizar al final de cada sesión** (qué se hizo, qué sigue, qué falta saber).

## Sesión 22 (13-12-2026, desde solvers-izaje S76) — v1.11.0 Levantamiento izaje
- Formulario nuevo `js/forms/izaje/` para el levantamiento del cono-riser en la Refinería El Palito (Juan va hoy). Probado en Chrome móvil (412 px): cálculos, fichas, tablas, croquis, anotación de fotos y PDF sin errores.
- **v1.11.1 (08:50):** letra más chica y casillas alineadas en filas de 2 y 3 columnas en **todos** los formularios (etiqueta con 2 líneas reservadas, apoyada abajo; bloque al final de `css/app.css`); el editor lleva la clase `f-<id>`.
- **Siguiente paso:** Juan hace `git push`, abre la app (debe decir v1.11.1; si no, Ajustes → Buscar actualización) y prueba el croquis con el lápiz del S26 Ultra antes de entrar al equipo.

## Sesión 21 (01-dic-2026): Formularios SOLVERS v1.10.0 — Puesta en marcha de Bombas

**Hecho (sesión 21, en juankpc):** paso **Arranque** (14.º, «Puesta en marcha», propuesta §3.13) del formulario
Mantenimiento de bombas, app **v1.10.0** (`arranque.js` nuevo en `ASSETS`). Pasos: General · Equipo · Bomba · Sitio · Recepción ·
Desarme · Eje · Mediciones · END · Diagnóstico · Reparación · Pruebas · Montaje · Arranque · Cierre.
- **Cuándo aplica:** si `alcance.alineacion` («Alineación y arranque», encendida por defecto); aviso «no aplica» con botón.
- **Datos:** `d.arr = { fecha, hora, resp, presU, amb, pre: {…}, lect: [{ id, min, pSuc, pDes, caudal, rpm, iR, iS, iT, v, bLA, bLOA,
  mLA, mLOA, sello, ruido }], vib: { si, quien, fotos[] }, res, repCli, obs, fotos[] }`; `arrStats`, `arrBase`, `evalLect`, `preArr`
  en `calc.js`; `migrate()` crea `d.arr` en informes viejos (sin subir `DATA_V`).
- **Lista previa** (`slotArrPre`, 9 puntos: lubricación, sello y plan —o empaquetadura—, cebada y venteada, válvula de succión,
  válvula de descarga en posición de arranque, guarda, instrumentos, permisos y bloqueos, sentido de giro). **Guarda** y **giro**
  salen marcados del paso Montaje (etiqueta «del paso Montaje») mientras no se toquen; se pueden desmarcar.
- **Lecturas** (`slotArrLect`): una tarjeta por lectura; «+ Lectura» propone 0, 15, 30, 60 min y luego +30; el placeholder muestra
  el valor de la lectura anterior. Grupos: Proceso (P. succión/descarga en bar o psi, caudal, rpm), Eléctrico (corriente por fase
  R/S/T y tensión; se oculta si el accionador no es motor eléctrico) y Temperatura de cojinetes (bomba LA/LOA y motor —o turbina—
  LA/LOA); sello (Sin fuga visible / Goteo / Fuga) y ruido (Normal / Ruido anormal / Cavitación).
- **Criterios:** cojinetes de la bomba con **API 610: < 82 °C y ≤ 40 °C sobre el ambiente** (como en Pruebas); los del motor solo se
  informan. Corriente **≤ la de placa** (paso Bomba) y **desbalance entre fases ≤ 10 %** (desviación máxima del promedio; guía
  práctica, NEMA MG-1 limita el de tensión al 1 %). Tensión **±10 % de la placa (NEMA MG-1 12.44)**. Fuga del sello o ruido/cavitación
  marcan la lectura. Estabilización: variación entre las dos últimas lecturas (sin veredicto). Dato de placa a la vista (`arrPlaca`).
- **Vibración:** Solvers no la mide; casilla «El cliente o un tercero midió la vibración» con quién/resultado y fotos del reporte.
- **Resultado:** Aceptada / Aceptada con observaciones / No aceptada; representante del cliente; observaciones; fotos (fase «Arranque»
  del anexo, el reporte de vibración como «Arranque · Reporte de vibración»).
- Paso marcado si: alguna lectura fuera, «No aceptada», o hay lecturas con la lista previa incompleta. Listo: lista completa, al menos
  una lectura y resultado.
- PDF: sección «Puesta en marcha» después de Montaje: datos (fecha, hora, responsable, ambiente, duración, placa), lista previa en dos
  columnas, tabla de lecturas (fuera en rojo; sello y ruido coloreados), nota con criterios y estabilización, vibración, resultado y
  representante, aviso si se arrancó con la lista incompleta, observaciones y F-n. Las fuentes entran en «Normas y criterios».
- **Ejemplo** regenerado (`informe-ejemplo-bomba.json`, 7,5 MB, 25 fotos, 22 reales): lista completa (guarda y giro del Montaje),
  5 lecturas de 0 a 90 min (máx. bomba 58 °C, 41–43 A con placa 45 A, 477–479 V con placa 480 V), reporte de vibración del cliente,
  aceptada. Tres fotos nuevas aún son cuadros «FOTO DE EJEMPLO»: `ejemplo-bomba-arr-vib`, `-arr-man`, `-arr-pinza` (prompts en
  `fotos-bomba/PROMPTS.md`).
- Verificado en la nube (Playwright Pixel 7 e iPhone 13, `service_workers='block'`): restaurar el ejemplo; temperatura 90 °C, corriente
  47 A, tensión 420 V y cavitación marcan la tarjeta y el paso; desmarcar un punto de la lista marca el paso; «+ Lectura» → 120 min;
  bar → psi; persiste al recargar; Turbina oculta lo eléctrico; informe viejo sin `d.arr` migra (2 de 9 desde Montaje) y genera PDF;
  informe nuevo sin «alineación» → «no aplica» → botón; PDF revisado; axe WCAG A/AA 0 violaciones; sin scroll horizontal ni errores
  de consola; `npm run build` limpio (dist/formularios 49 archivos).

**Siguiente paso exacto (sesión 22):**
1. Juan hace `git push`, abre la app (debe decir v1.10.0; si no, Ajustes → Buscar actualización), borra el ejemplo viejo, restaura
   `informe-ejemplo-bomba.json` y revisa Arranque (idealmente con su papá). Si quiere, genera las 3 fotos nuevas con Gemini y
   regenera el ejemplo (`python generar-ejemplo-bomba.py` en `docs/formularios/ejemplos/`).
2. Juan le pasa a su papá el PDF del ejemplo y recoge sus comentarios (decisiones abiertas de las sesiones 11–21).
3. Programar **Historial por TAG** (§3.15): ficha por TAG en el teléfono, se guarda al cerrar (estado final), precarga al crear un
   informe con un TAG conocido, columna «anterior» en tablas y dibujo del eje, lista de TAG con buscador, entra en el respaldo.
   Con eso el formulario de Bombas queda completo (luego: Cierre con responsables y resumen ejecutivo del PDF, §3.14 y §4).
4. Decisiones de esta sesión sin el papá (cambiables en `calc.js`): el paso depende solo de «Alineación y arranque»; temperaturas del
   motor sin veredicto; desbalance de corriente ≤ 10 %; tensión ±10 %; «Ruido anormal» y «Cavitación» marcan la lectura; «Goteo» no
   marca; lista previa incompleta con lecturas marca el paso; resultado obligatorio para «listo» (el representante no).
   Siguen abiertas las de las sesiones 20, 19, 18, 17, 16, 15, 14 (punto 3) y 11 (punto 4).

## Sesión 20 (01-dic-2026): Formularios SOLVERS v1.9.0 — Montaje y alineación de Bombas

**Hecho (sesión 20, en juankpc):** paso **Montaje** (13.º, «Montaje y alineación», propuesta §3.12) del formulario
Mantenimiento de bombas, app **v1.9.0** (`montaje.js` nuevo en `ASSETS`). Pasos: General · Equipo · Bomba · Sitio · Recepción ·
Desarme · Eje · Mediciones · END · Diagnóstico · Reparación · Pruebas · Montaje · Cierre.
- **Cuándo aplica:** si `alcance.monta` **o** `alcance.alineacion` (esta viene encendida por defecto: garantía). El aviso
  «no aplica» enciende «Alineación y arranque». Base, lechada, nivel y torque de anclaje solo si Solvers monta.
- **Datos:** `d.monta = { fecha, resp, base: { estado, lechada, vacios, nivL, nivT }, torqU, torqAnc, torqPatas, pc: { b, m },
  ten: { suc, des }, alin: { metodo, enc, obj, dej, calzas }, acople[], giroMotor, guarda, jet: { guardaNC, motorEx, tierra },
  obs, fotos[] }`; `montaStats` y `montaBase` en `calc.js`; `migrate()` crea `d.monta` en informes viejos (sin subir `DATA_V`).
- **Encontrado al desmontar** (si Solvers desmonta): resumen automático del paso Sitio (pata coja, tuberías, alineación ✔/✖).
- **Base:** estado, lechada (epóxica/cementicia nueva, existente), vacíos por golpeteo y **nivel longitudinal y transversal**
  en mm/m con criterio **≤ 0,167 mm/m (0,002 pulg/pie), API RP 686 cap. 5** (`NIV_MAX`, `FUENTE_NIV`).
- **Ya montada · dejado** (`slotMontaVerif`): pata coja por pata (bomba y motor) y tensión de tuberías **al apretar** las bridas,
  con los mismos criterios del perfil que el paso Sitio.
- **Torques:** unidad N·m / lb·ft (`unitK`), pernos de anclaje (si monta) y pernos de las patas.
- **Alineación** (`slotMontaAlin`): método y tabla **Encontrada / Objetivo / Dejada** por fila (vertical y horizontal, paralela y
  angular, con signo). Objetivo = lectura en frío por crecimiento térmico (vacío = 0). Se evalúa **|dejada − objetivo|** con la
  tolerancia por rpm de ⚙ (la del paso Sitio, DOE); la encontrada solo se informa («N fuera, normal antes de corregir»).
  Datos del paso Bomba a la vista (rpm, DBSE, acople). Calzas (texto).
- **Acople, giro y guarda:** checklist del acople, giro de la bomba (del paso Bomba), **sentido de giro del motor
  desacoplado** (Correcto / Corregido / No se verificó), guarda instalada. Perfil Jet A-1: guarda no chispeante, motor a prueba
  de explosión y puesta a tierra (práctica recomendada). Fotos del montaje (fase «Montaje» del anexo).
- Paso marcado si: pata coja, tuberías, nivel o alineación dejada ✖, o giro «No se verificó». Listo: las 4 filas dejadas,
  giro verificado y guarda instalada.
- PDF: sección «Montaje y alineación» (o «Alineación» si solo se alinea) después de Pruebas: datos, base, tabla de
  verificaciones dejado (pata coja, tuberías, nivel), tabla de alineación encontrada/objetivo/dejada/tolerancia, giro del motor y
  guarda coloreados, torques, calzas, acople, Jet A-1, observaciones y F-n. Las fuentes entran en «Normas y criterios».
- **Ejemplo** regenerado (`informe-ejemplo-bomba.json`, 1,46 MB, 22 fotos): lechada epóxica nueva, nivel 0,08/0,12 mm/m,
  pata coja y tuberías dentro, alineación 0,35 / 0,8 / −0,22 / 0,6 → −0,04 (objetivo −0,05) / 0,1 / 0,01 / 0,05, giro correcto,
  guarda, 3 fotos. **Fotos reales:** el generador usa `docs/formularios/ejemplos/fotos-bomba/<id>.jpg` si existe (lo reduce a
  1600 px y corrige w/h). Juan va a generarlas con Gemini (Nano Banana) con los prompts de `fotos-bomba/PROMPTS.md`; los id:
  `ejemplo-bomba-sitio-1`, `-recep-1…6`, `-des-marcas`, `-des-imp`, `-des-rodla1`, `-des-rodla2`, `-foto-1`, `-foto-2`,
  `-des-end-eje`, `-rep-bal`, `-rep-rotor`, `-rep-fin`, `-rep-man0`, `-rep-man30`, `-monta-calzas`, `-monta-laser`,
  `-monta-guarda` (todos con el prefijo `ejemplo-bomba`).
- Al cierre de la sesión 20 Juan generó **las 22** (Juan: «no son perfectas pero estoy contento») y el ejemplo se regeneró
  con todas (JSON 7,3 MB; PDF de 9 páginas, 5,8 MB, anexo revisado). Los originales (~3 MB c/u) están en `.gitignore`: el JSON ya las lleva reducidas a 1600 px. Para regenerar en
  la otra PC hay que copiar la carpeta `fotos-bomba/` a mano. Detalle: en `sitio-1` la brida de succión quedó sin tubería
  (se puede rehacer).
- Verificado en la nube (Playwright Pixel 7 e iPhone 13, `service_workers='block'`): restaurar el ejemplo; dejada fuera (✖ y
  paso marcado); pata coja fuera; giro «No se verificó» marca el paso; N·m ↔ lb·ft; persiste al recargar; sin «monta» se ocultan
  base y anclaje; sin «monta» ni «alineación» → aviso «no aplica» → botón; informe viejo sin `d.monta` y con perfil Jet migra y
  genera PDF; PDF revisado; axe WCAG A/AA 0 violaciones (Montaje y Cierre); sin scroll horizontal ni errores de consola;
  `npm run build` limpio (dist/formularios 48 archivos).

**Siguiente paso exacto (sesión 21):**
1. Juan hace `git push`, abre la app (debe decir v1.9.0; si no, Ajustes → Buscar actualización), borra el ejemplo viejo,
   restaura `informe-ejemplo-bomba.json` y revisa Montaje (idealmente con su papá).
2. Juan le pasa a su papá el PDF del ejemplo con fotos reales y recoge sus comentarios (decisiones abiertas de las sesiones 11–20).
3. Programar **Puesta en marcha** (§3.13, si `alcance.alineacion`): lista previa al arranque (lubricación, sello y plan, cebada
   y venteada, válvulas, guarda, instrumentos, permisos, sentido de giro → precargar del paso Montaje), lecturas de arranque en el
   tiempo (0, 15, 30, 60 min…: P. succión/descarga, caudal, corriente por fase, tensión, rpm, temperaturas de cojinetes bomba y
   motor, fuga del sello, ruido/cavitación) reutilizando el patrón de `slotTemps`, vibración solo como reporte anexo, resultado y
   representante del cliente. Luego **Historial por TAG** (§3.15).
4. Decisiones de esta sesión sin el papá (cambiables en `calc.js`/`schema.js`): el paso aparece también si solo se alinea;
   objetivo térmico por fila (dejada − objetivo); la encontrada no marca el paso; nivel con API RP 686 (0,167 mm/m);
   torque de anclaje y de patas como un valor cada uno (sin tabla por perno); giro «No se verificó» marca el paso; guarda
   obligatoria para «listo». Siguen abiertas las de las sesiones 19, 18, 17, 16, 15, 14 (punto 3) y 11 (punto 4).

## Sesión 19 (01-dic-2026): Formularios SOLVERS v1.8.0 — Pruebas en taller de Bombas

**Hecho (sesión 19, en juankpc):** paso **Pruebas** (12.º, condicional: solo si `alcance.pruebas`, con aviso «no aplica»;
propuesta §3.11) del formulario Mantenimiento de bombas, app **v1.8.0** (`pruebas.js` nuevo en `ASSETS`). Pasos: General ·
Equipo · Bomba · Sitio · Recepción · Desarme · Eje · Mediciones · END · Diagnóstico · Reparación · Pruebas · Cierre.
- **Datos:** `d.prue = { fecha, resp, presU, hid: {...}, giro: {...}, obs, fotos[] }`; `prueStats` en `calc.js`; `migrate()`
  crea `d.prue` en informes viejos (sin subir `DATA_V`).
- **Unidad de presión** del paso: bar / psi (`prue.presU`, solo cambia la etiqueta). **Motor:** un `number` con `unitK` muestra
  como unidad el valor de otro campo (`applyWhen` la actualiza en cada cambio); sirve a cualquier formulario.
- **Hidrostática:** aviso automático si en la Reparación se soldó una pieza a presión (`PIEZA_PRESION`: carcasa, voluta, tazón,
  columna, cabezal; si no se hace la prueba, el paso queda marcado). Presión máx. de trabajo, presión de prueba, duración,
  temperatura y fluido; criterio **API 610: ≥ 1,5 × presión máx. de trabajo, ≥ 30 min, sin fugas** con ✔/✖; **lecturas cada
  5 min** de 0 a la duración (`slotHidLect`, 30 min si está vacía, hasta 120) con mínimo, máximo y caída (primera − última);
  lectura < 98 % de la presión de prueba en rojo; resultado Sin fugas / Con fugas (+ «dónde fugó»); con perfil Jet A-1,
  secado completo y cómo se secó.
- **Giro o banco:** No se hizo (sin banco) / Giro / Banco; rpm, duración, temperatura ambiente; con Banco además P. succión,
  P. descarga, caudal y corriente; **temperaturas en el tiempo** (`slotTemps`: min, cojinete LA, LOA y aceite; «+ Lectura»
  suma 15 min) evaluadas con **API 610 (prueba mecánica): < 82 °C y ≤ 40 °C sobre el ambiente** (se aplica a todas las
  lecturas) y la variación entre las dos últimas (estabilización, sin veredicto); sello Sin fuga visible / Goteo / Fuga;
  observado; resultado Aceptada / Con observaciones / No aceptada. Fotos de las pruebas (fase «Pruebas» del anexo).
- Paso marcado si: presión o duración ✖, «Con fugas», temperatura ✖, fuga del sello, «No aceptada», o soldadura sin
  hidrostática. Listo: se hizo al menos una prueba y cada una tiene resultado.
- PDF: sección «Pruebas en taller» después de Reparación (tabla de la hidrostática con criterio, lecturas en filas de 13,
  caída; datos del banco; tabla de temperaturas con las fuera en rojo; sello y resultado coloreados; observaciones y F-n);
  si no se hizo la hidrostática y hubo soldadura, lo advierte. Las fuentes de API 610 entran en «Normas y criterios».
- Ejemplo regenerado (`informe-ejemplo-bomba.json`, 1,26 MB, 19 fotos): hidrostática 20 → 30 bar, 30 min, 7 lecturas
  (caída 0,1 bar), sin fugas; banco 60 min con 5 lecturas (máx. 60 °C, ambiente 31 °C), sin fuga, aceptada; 2 fotos del manómetro.
- Verificado (Playwright Pixel 7 e iPhone 13, `service_workers='block'`): restaurar el ejemplo; criterio ✔ y ✖ (prueba 25 bar);
  bar → psi cambia las unidades; duración 45 min → 10 lecturas; lectura de 90 °C en rojo y paso marcado; persiste al recargar;
  informe viejo sin `d.prue` migra y genera PDF (con la advertencia de soldadura); informe nuevo con «no aplica» → botón →
  hidrostática y Giro (sin campos de banco); PDF revisado; axe WCAG A/AA 0 violaciones; sin scroll horizontal ni errores de
  consola; `npm run build` limpio en la nube (dist/formularios 47 archivos). En **juankpc**, el `node_modules` que ve el puente
  Linux está incompleto (falta `shiki`); el build de Windows no se probó.
- Ojo: restaurar un respaldo con un informe del mismo id que ya se editó en el teléfono conserva el más reciente (por diseño).

**Siguiente paso exacto (sesión 20):**
1. Juan hace `git push`, abre la app (debe decir v1.8.0; si no, Ajustes → Buscar actualización), restaura
   `informe-ejemplo-bomba.json` (si ya tenía el ejemplo editado, borrarlo antes) y revisa Pruebas (idealmente con su papá).
2. Programar **Montaje y alineación** (§3.12, si `alcance.monta` / `alcance.alineacion`: pata coja, tensión de tuberías y
   alineación «dejado» reutilizando `sitio.js`/`sitioStats`, base y lechada, torque de anclaje, guarda, sentido de giro del
   motor desacoplado). Luego Puesta en marcha (§3.13) e Historial por TAG (§3.15).
3. Decisiones de esta sesión sin el papá (cambiables en `calc.js`/`schema.js`): unidad bar/psi solo de etiqueta; criterio de
   temperatura de aceite aplicado también a los cojinetes; lecturas de la hidrostática cada 5 min fijas; lectura < 98 % de la
   presión de prueba en rojo; «+ Lectura» de temperaturas cada 15 min. Siguen abiertas las de las sesiones 18, 17, 16, 15, 14
   (punto 3) y 11 (punto 4).

## Sesión 18 (01-dic-2026): Formularios SOLVERS v1.7.0 — Reparación y ensamble de Bombas

**Hecho (sesión 18, en juankpc):** paso **Reparación** (11.º, «Reparación y ensamble», propuesta §3.10 en un solo paso por
decisión de Juan) del formulario Mantenimiento de bombas, app **v1.7.0** (`rep.js` nuevo en `ASSETS`). Pasos: General · Equipo ·
Bomba · Sitio · Recepción · Desarme · Eje · Mediciones · END · Diagnóstico · Reparación · Cierre.
- **Motor (sirve a todos los formularios):** cualquier campo del esquema acepta `when: (d) => boolean`; se oculta solo
  (`renderItems` lo envuelve en `.cw` con `display: contents`, `applyWhen` corre en cada cambio desde `app.js`). En `schema.js`
  de Bombas, `si(when, [campos])` aplica el mismo `when` a varios campos.
- **Reparaciones** (`slotRep`, `d.rep.trab[clave del diagnóstico] = { proc[], det, hecho, aprob }`; `repStats` en `calc.js`):
  una tarjeta por trabajo decidido en el Diagnóstico (Reparar / Reemplazar / Reacondicionar; «Dejar igual» y lo sin decidir no
  aparecen). Reparar/Reacondicionar: procesos (`PROCESOS`: mecanizado, metalizado, encamisado, soldadura, cambio de anillos,
  enderezado, recorte, pulido, recubrimiento), «qué se hizo» y casilla «Hecho». Enderezado pide quién del cliente lo aprobó; eje
  con soldadura muestra el aviso de IOGP S-615. Reemplazar: sus repuestos, botón «+ Repuesto» (precarga nombre y, en
  rodamientos LA/LOA, la designación de la placa) y casilla «Instalado». Aviso «N reemplazos sin repuesto».
- **Repuestos** (`slotRptos`, `d.rep.rptos[]`): descripción, código/N° de parte, cantidad, nuevo / original reacondicionado,
  proveedor y trabajo al que corresponde (opcional).
- **Balanceo** (campos con `when`, `d.rep.bal`): taller, fecha, reporte, masa, pieza, uno o dos planos, grado G1/G2.5/G6.3,
  residual inicial y final por plano y fotos del reporte. Calcula el **desbalance admisible ISO 21940-11** (`uPer`:
  9549·G·m/n con las rpm de «Bomba»); en dos planos lo reparte en mitades (rotor simétrico; el reporte del taller manda) y
  marca ✔/✖ cada residual final. ✖ marca el paso.
- **Medidas «dejado»** (`slotRepDej`): no se repiten; resumen de Mediciones (columna Dejado) y TIR dejado del Eje, cuáles faltan
  y cuáles quedan fuera, con botones «Ir a Mediciones / Eje».
- Rodamientos LA/LOA montados (designación, marca, método; temperatura si es calentador o baño; ocultos en vertical turbina),
  **torques** (`slotTorq`: perno, valor en N·m o lb·ft, patrón cruz/circular; botones rápidos carcasa, tapa, caja, tuerca del
  impulsor, bridas), **sello** instalado (fabricante, modelo, serie, cota, cartucho centrado, plan de lavado) o **empaquetadura**
  según «Sellado» en Bomba, **lubricación** aceite (marca, ISO VG, volumen, nivel, aceitera) o grasa (tipo, gramos), **giro final**
  (≠ «Libre y uniforme» marca el paso), preservación, observaciones y fotos del ensamble. Paso listo: todo hecho + giro.
- PDF: sección «Reparación y ensamble» antes del Cierre (trabajos con estado, repuestos, balanceo con tabla por plano y F-n del
  reporte, medidas dejado, rodamientos, torques, sello, lubricación y giro); fotos «Balanceo» y «Ensamble» en el anexo.
- Pedido de Juan: el PDF de Bombas ya no dice «REGISTRO INTERNO» (título «MANTENIMIENTO DE BOMBA», pie «Informe de
  mantenimiento»). Nombre de archivo **unificado** en los dos formularios con `nombreInforme()` (`util.js`):
  `<N° de informe>_<identificador>.pdf` → `MB-2026-001_P-2101A.pdf` y `IA-2026-001_MH-B_hacia_MH-C.pdf` (el respaldo igual
  con `respaldo_` delante). Bombas antes era `mantenimiento_<N°>_<TAG>`.
- Ejemplo regenerado (`informe-ejemplo-bomba.json`, 1,1 MB, 17 fotos): 8 trabajos (7 hechos; la caja de rodamientos pendiente),
  5 repuestos (las juntas sin repuesto), balanceo en dos planos dentro de G2.5, torques, sello, aceite VG 68.
- Verificado (Playwright Pixel 7 e iPhone 13, `service_workers='block'`): restaurar el ejemplo; repuesto desde la tarjeta;
  «Hecho»; enderezado con aprobación; residual fuera (✖ y paso marcado); un plano ↔ dos planos; aceite ↔ grasa; sello ↔
  empaquetadura; torque nuevo; giro con roce; todo persiste al recargar; informe nuevo (sin trabajos, balanceo sin datos);
  el ejemplo de la v1.6.0 migra (`d.rep` vacío) y genera PDF; Acueducto sin cambios; PDF revisado; axe WCAG A/AA 0 violaciones
  (paso, hoja de repuesto, Cierre); sin scroll horizontal ni errores de consola; `npm run build` limpio (dist/formularios 46
  archivos). En **juankpc** ya está `astro` en `node_modules` (Juan hizo `npm install`; actualizó `engines` del lock a 22.22).

**Siguiente paso exacto (sesión 19):**
1. Juan hace `git push`, abre la app (debe decir v1.7.0; si no, Ajustes → Buscar actualización), restaura
   `informe-ejemplo-bomba.json` y revisa Reparación (idealmente con su papá).
2. Programar **Pruebas en taller** (§3.11, si `alcance.pruebas`: hidrostática si se soldó la carcasa — presión de prueba, PMT,
   duración, fluido, resultado, lecturas cada 5 min —; giro o banco: rpm, presiones, caudal, temperaturas, fuga del sello).
   Luego Montaje y alineación («dejado», reutilizar `sitio.js`), Puesta en marcha e Historial por TAG.
3. Decisiones de esta sesión sin el papá (cambiables en `calc.js`/`schema.js`): procesos de reparación de la lista; balanceo con
   reparto en mitades entre planos; torque por perno sin secuencia por pasos; rodamientos ocultos en vertical turbina.
   Siguen abiertas las de las sesiones 17 (punto 3), 16 (punto 3), 15 (punto 3), 14 (punto 3) y 11 (punto 4).

## Sesión 17 (01-dic-2026): Formularios SOLVERS v1.6.0 — END y Diagnóstico de Bombas

**Hecho (sesión 17, en juankpc):** pasos **END** (9.º, condicional) y **Diagnóstico** (10.º) del formulario Mantenimiento de
bombas, app **v1.6.0** (`sw.js` con `end.js` y `diag.js` en `ASSETS`, `config.js`). Pasos: General · Equipo · Bomba · Sitio ·
Recepción · Desarme · Eje · Mediciones · END · Diagnóstico · Cierre.
- **END** (`end.js`, `d.end`; solo si `alcance.end`, con aviso «no aplica»): fecha, responsable y **una ficha por ensayo**: pieza
  (sugiere las del desarme), método VT/PT/MT/UT/Dureza, zona, resultado **Sin indicaciones / Aceptable / Rechazable**,
  indicaciones o valor, N° de reporte, inspector (sugiere el equipo) y nivel I/II/III, fotos (indicación o reporte) y observación.
  Botones rápidos «+ Eje / + Impulsor / + Carcasa / voluta» con zona y método sugeridos (`PIEZAS_END` en `calc.js`).
  Rechazable suma en «Fuera», marca el paso y pasa al Diagnóstico.
- **Diagnóstico** (`diag.js`, `d.diag = { fecha, resp, trab: {clave: {acc, det}}, extra[], just }`; `diagStats` en `calc.js`):
  la lista se arma sola con las fichas del desarme Dañado/Reemplazar, el juego axial de recepción, las estaciones del eje y las
  mediciones fuera de criterio y los END rechazables. Cada hallazgo se pega a la ficha del desarme por nombre (`DIAG_MED`:
  anillos → anillos delanteros/traseros, juego axial → rodamientos, TIR y asientos → eje, alojamientos → caja de rodamientos…);
  sin ficha va a un componente genérico. Por componente: **Reparar / Reemplazar / Reacondicionar / Dejar igual** + detalle;
  «Reemplazar los N que el desarme marcó así»; «Agregar trabajo» (ficha del desarme o texto libre); lo de la instalación en
  sitio (pata coja, tuberías, alineación) va aparte «se corrige en el montaje»; justificación. Listo cuando todo está decidido.
- PDF: secciones «Ensayos no destructivos» (tabla con resultado coloreado y F-n) y «Diagnóstico interno» (componente,
  hallazgos, trabajo coloreado, detalle; instalación y justificación) antes del Cierre; fotos END en el anexo.
- Accesibilidad (arreglos que también tocan pasos viejos): número del paso actual en `--naranja-boton` y el de los hechos en
  `#1e6e2d`; pasos «no aplica» con borde punteado en vez de opacidad; `.pill.lv0` con verde `#1e6e2d`; `.seg.wrap` ya no
  hereda el margen/padding de `.wrap` (el contenedor de página), que encogía el segmentado del Estado en la hoja del desarme.
- Ejemplo regenerado (`informe-ejemplo-bomba.json`, 942 KB, 14 fotos): 3 ensayos (MT del eje rechazable con foto, PT del impulsor
  sin indicaciones, PT de la carcasa aceptable) y diagnóstico con 10 componentes (Rodamiento LOA sin decidir, Juntas agregado).
- Verificado (Playwright Pixel 7 e iPhone 13, `service_workers='block'`, sobre `dist/` construido): restaurar el ejemplo; END y su
  hoja; decidir y escribir detalle (persiste al recargar); agregar trabajo; un END rechazable nuevo aparece en el Diagnóstico y
  sube «Fuera»; informe nuevo con END «no aplica» y diagnóstico vacío; el ejemplo de la v1.5.0 migra y genera PDF; PDF de 6 págs.
  revisado; axe WCAG A/AA 0 violaciones (END, hojas, Diagnóstico); sin scroll horizontal ni errores de consola; `npm run build`
  limpio (dist/formularios 45 archivos). El build se hizo en la nube: en **juankpc** `node_modules` está incompleto (no tiene
  `astro`): conviene `npm install` ahí.

**Siguiente paso exacto (sesión 18):**
1. Juan hace `git push`, abre la app (debe decir v1.6.0; si no, Ajustes → Buscar actualización), restaura
   `informe-ejemplo-bomba.json` y revisa END y Diagnóstico (idealmente con su papá).
2. Programar **Reparación, repuestos y balanceo** (propuesta §3.10: reparaciones por componente precargadas con lo decidido en el
   Diagnóstico, repuestos, balanceo de taller externo con reporte anexado, ensamble «dejado», torques, sello instalado,
   lubricación). Luego Pruebas en taller, Montaje y alineación («dejado», reutilizar `sitio.js`), Puesta en marcha e Historial por TAG.
3. Decisiones de esta sesión sin el papá (cambiables en `calc.js`): resultados END en tres niveles; la instalación en sitio no es un
   «trabajo» del diagnóstico sino una lista aparte; el radial de recepción no entra al diagnóstico (es referencia). Siguen abiertas
   las de las sesiones 16 (punto 3), 15 (punto 3), 14 (punto 3) y 11 (punto 4).
4. Ojo: `rec.section` guarda el índice del paso; los informes abiertos en «Cierre» con la v1.5.0 abren ahora en «END» (inofensivo).

## Sesión 16 (01-dic-2026): Formularios SOLVERS v1.5.0 — Recepción y Desarme de Bombas

**Hecho (sesión 16, en juankpc; Juan decidió seguir sin las respuestas de su papá):** pasos **Recepción** (5.º) y **Desarme** (6.º)
del formulario Mantenimiento de bombas, app **v1.5.0** (`sw.js` con `desarme.js` en `ASSETS`, `config.js`). Pasos: General · Equipo ·
Bomba · Sitio · Recepción · Desarme · Eje · Mediciones · Cierre.
- **Recepción** (`schema.js`, `d.recep`): fecha y hora, entregó, transporte, conjunto recibido (bomba sola / con motor / con motor y
  base / solo rotor), estado (bridas tapadas, placa, faltan piezas…), faltantes, ¿gira libre? y ruido, **juego axial y movimiento
  radial tal como llega** (el axial usa el criterio «Juego axial del rotor» del perfil y suma en «Fuera»; el radial es referencia),
  aceite y muestra, observaciones y **fotos obligatorias** (`slotFotosReq` en `fotos.js`: un cuadro por foto pedida, contador
  «n de 8», fotos extra con leyenda; lista en ⚙ `fotosRecep`: frente, atrás, lados, placa, bridas, zona de sello, acople). Solo avisa.
- **Desarme** (`desarme.js`, `d.desarme`): fecha, responsable, marcas de posición (casilla + fotos del desarme) y **una ficha por
  componente** (estado Bueno / Desgaste normal / Dañado / Reemplazar, tipo de daño; si el nombre dice «rodamiento»: modo de daño y
  marca/designación encontrada; ubicación, fotos, observación). «Cargar los N componentes» desde la lista del tipo de bomba (⚙
  `compCh` 22, `compVt` 16, `compSum` 14), agregar/renombrar/quitar, «Marcar pendientes como Bueno». Las fotos de la hoja se
  guardan al tocar Guardar (al cancelar se borran las nuevas; `slotFotos` admite `diferir`).
- Franja: nueva cifra «Reempl.»; Desarme con aviso si hay Dañado/Reemplazar; listo cuando todas las fichas tienen estado.
- PDF: secciones «Recepción en taller» y «Desarme e inspección visual» (tabla por componente con estado coloreado y referencias
  F-n al anexo) antes del eje; anexo por fase (Sitio, Recepción, Desarme por componente, Eje); fuente del axial en «Normas».
- Ejemplo regenerado (`informe-ejemplo-bomba.json`, 874 KB, 13 fotos): recepción con 6 de 8 fotos y axial 0,22 ✖; desarme con
  22 fichas (4 reemplazar, 2 dañados) y fotos del impulsor y del rodamiento LA.
- Verificado (Playwright Pixel 7 e iPhone 13, `service_workers='block'`): restaurar el ejemplo; pasos, franja y aviso; criterio del
  axial al instante (0,10 ✔ / 0,22 ✖); hoja del rodamiento; editar, agregar y quitar componente; informe nuevo con «Cargar los 22»;
  foto obligatoria tomada (0→1 de 8); foto en hoja cancelada se borra de IndexedDB y guardada persiste tras recargar; informe de
  la v1.4.0 restaurado migra sin errores; PDF de 6 págs. revisado; axe WCAG A/AA 0 violaciones (Recepción, Desarme, hoja, ⚙);
  sin scroll horizontal; sin errores de consola; `npm run build` limpio (dist/formularios 43 archivos).

**Siguiente paso exacto (sesión 17):**
1. Juan hace `git push` (desde juankpc), abre la app en el teléfono (debe decir v1.5.0; si no, Ajustes → Buscar actualización),
   restaura `informe-ejemplo-bomba.json` (reemplaza el ejemplo anterior por tener el mismo id) y lo revisa con su papá.
2. Programar **END** (si `alcance.end`: método PT/MT/UT, zona, resultado, indicaciones, fotos y reportes) y **Diagnóstico** (lista
   armada sola con lo ✖ de sitio/recepción/eje/mediciones y las fichas Dañado/Reemplazar; trabajo por componente: reparar /
   reemplazar / reacondicionar / dejar igual), según la maqueta y la propuesta §3.7 y §3.9. Luego: Reparación/repuestos/balanceo,
   Pruebas, Montaje y alineación («dejado», reutilizar `sitio.js`), Puesta en marcha e Historial por TAG.
3. Decisiones de esta sesión sin el papá (cambiables en ⚙ o en `calc.js`): 8 fotos obligatorias de recepción (solo avisan); listas
   de componentes por tipo (las de la propuesta §3.4); radial «tal como llega» sin criterio; el axial de recepción no llena el de
   Mediciones (son lecturas distintas). Siguen abiertas las de las sesiones 15 (punto 3), 14 (punto 3) y 11 (punto 4).

## Sesión 15 (01-dic-2026): Formularios SOLVERS v1.4.0 — paso «Sitio y desmontaje» de Bombas

**Trabajo en dos PC (desde la sesión 15):** Juan clonó el repo en una segunda PC (**juankpc**, `C:\dev\solvers-web`) además de
**Elizabeth**. Rutina: al empezar en cualquier PC `git pull`; al terminar, commit + `git push`; no cambiar de PC sin push.
En juankpc el `npm ci` desde el shell de Claude quedó a medias (tiempo límite): si Juan quiere compilar allí, `npm ci` en PowerShell.
El build de esta sesión se verificó en el entorno de Claude (clon de GitHub + cambios).

**Hecho (sesión 15):** paso **Sitio** (4.º) del formulario Mantenimiento de bombas, app **v1.4.0** (`sw.js` y `config.js`).
- **Fases condicionales genéricas** (`app.js`): una sección con `when(d)` muestra, si no aplica, un aviso con botón que marca la casilla
  de General (`na: { text, k, label }`); el paso se ve atenuado (`.steps button.na`). Servirá para Montaje, END, Pruebas y Arranque.
- Sitio (`schema.js` + `sitio.js`), solo si `alcance.desmonta`: fecha y responsable; **con la bomba operando** (P. succión/descarga,
  caudal, corriente R/S/T, T. cojinetes LA/LOA, observado, nota; casilla «no se pudo operar»); **parada y bloqueada · encontrado**:
  **pata coja** P1–P4 de bomba y motor, **tensión de tuberías** (succión, descarga) y **alineación encontrada** (método; paralela
  vertical/horizontal en la unidad principal, angular en mm/m = milésimas/pulg; se compara el valor absoluto); base, lechada y pernos;
  observaciones; **fotos con leyenda** (`fotos.js`, slot reutilizable; el anexo del PDF junta las fotos de todas las fases con su fase).
- Criterios (`calc.js`): filas nuevas `pataCoja` (≤ 0,05 mm, API RP 686) y `tension` (≤ 0,05 mm, ANSI/ASA S2.75) en ⚙ por perfil;
  `CRIT_V = 2`: ajustes guardados con la v1.3.0 (sin esas filas) usan el valor de fábrica hasta que se guarde ⚙. Alineación: tabla
  **Tolerancias de alineación** en ⚙ (`tolAlin`, DOE tabla 1 «aceptable»: 1200 rpm 0,051 mm / 0,8 mm/m · 1800: 0,038 / 0,5 ·
  3600: 0,019 / 0,3) y `fuenteAlin`; se usa la fila con las menores rpm ≥ las de la bomba (con menos de 1200 rpm se usa la de 1200;
  con más de 3600, la de 3600 y se avisa); sin rpm en «Bomba» queda pendiente.
- Lo fuera de criterio del sitio suma en «Fuera», en la lista y en el aviso del paso solo si el paso aplica (`sitioStats().aplica`).
- PDF: sección «Inspección en sitio y desmontaje» (datos, lecturas operando, tabla de verificaciones con criterio y fuente,
  observaciones) tras «Bomba»; numeración de secciones dinámica; fuentes del sitio en «Normas y criterios usados».
- Ejemplo regenerado (`informe-ejemplo-bomba.json`, 3 fotos): sitio con P3 del motor 0,12, descarga 0,08 y alineación fuera a 1780 rpm.
- Verificado (Playwright Pixel 7 e iPhone 13, `service_workers='block'`): restaurar el ejemplo; Sitio con 6 fuera (pata P3 motor,
  descarga, 4 de alineación), «Fuera» 13 (7 con el paso apagado); corregir una pata actualiza al instante; apagar «desmonta» muestra
  el aviso y su botón vuelve a encender la casilla de General; informe nuevo con Sitio «no aplica» y aviso de rpm; ⚙ con filas nuevas
  y tabla de tolerancias; PDF de 3 págs. revisado; axe WCAG A/AA 0 violaciones (Sitio, aviso, ⚙); sin scroll horizontal; sin errores
  de consola; compatibilidad con criterios guardados por la v1.3.0 probada; `npm run build` limpio (dist/formularios 42 archivos).

**Siguiente paso exacto (sesión 16):**
1. Juan hace `git push` (desde juankpc), abre la app en el teléfono (Ajustes → Buscar actualización si no se actualiza sola, debe
   decir v1.4.0), restaura de nuevo `informe-ejemplo-bomba.json` (suma un informe; el anterior se puede borrar) y lo revisa con su papá.
2. Programar **Recepción** (estado tal como llega: fecha/hora, quién entregó, conjunto recibido, estado, gira libre, juego axial
   y movimiento radial «tal como llega», aceite y muestra, fotos obligatorias) y **Desarme** (ficha por componente), según la
   maqueta (pantallas 8 y 9) y la propuesta §3.3–3.4. Luego: END, Diagnóstico, Reparación/repuestos/balanceo, Pruebas, Montaje y
   alineación (reutilizar pata coja/tensión/alineación de `sitio.js` como «dejado»), Puesta en marcha e Historial por TAG.
3. Decisiones de esta sesión sin el papá (cambiables en ⚙ o en `calc.js`): tolerancia de alineación «aceptable» (no «excelente»);
   pata coja con 4 patas por máquina; corriente por fase R/S/T; el signo de la alineación solo indica el sentido.
4. Siguen abiertas las decisiones de la sesión 14 (punto 3) y los pendientes de la sesión 11 (punto 4).

## Sesión 14 (30-nov-2026): Formularios SOLVERS v1.3.0 — Mantenimiento de bombas (1.ª parte) y actualización forzada

**Hecho (sesión 14):** formulario **Mantenimiento de bombas** en `public/formularios/js/forms/bomba/` (registrado en
`registry.js`, archivos en `ASSETS`, app **v1.3.0**). Pasos programados: **General · Equipo · Bomba · Eje · Mediciones · Cierre**.
- `calc.js`: catálogos, **perfiles normativos** (API por defecto, Industria, Agua, Jet A-1, Fabricante) con criterios de la
  propuesta §5, catálogo de mediciones por tipo de bomba (`MED`: centrífuga horizontal, vertical turbina, sumergible), ajustes
  ISO 286 (k5/j5/m5, H6/J6/H7), evaluación encontrado/dejado (`evalMed`, `medStats`) y cálculos del eje (`estStats`, `ejeStats`).
- `eje.js`: **levantamiento del eje** por estaciones (función, Ø nominal, L, Ø a 0°/90° en 1 o 2 puntos → ovalidad, conicidad,
  desgaste; TIR encontrado y dejado; estado superficial), **dibujo a escala** con cotas (SVG, mismo en el PDF) y gráfico de TIR.
  Rodamiento: Ø contra k5 del nominal. TIR: sello → criterio de zona de sello; rosca/hombro sin criterio; resto → «TIR del eje».
- `mediciones.js`: tarjetas **encontrado / dejado / criterio y fuente / ✔ ✖**; hoja por medición (anillos con 3 posiciones de
  carcasa e impulsor → holgura y holgura mínima por la tabla API de ⚙ con «cambiar al doble»; asientos con Ø nominal y ajuste;
  perpendicularidad con Ø del alojamiento; TIR tomado del eje si no se escribe; aislamiento MΩ; desequilibrio de devanados %).
  **«Reemplazar criterio» por el del fabricante** en cada medición (el PDF dice «Fabricante»).
- `ajustes.js` (⚙): perfil por defecto, **criterios por perfil** (campo `custom`, editable con fuente), **tabla de holguras API**
  hasta 650 mm, prefijo `MB`, validez de calibración (12 meses), alineación/arranque encendidos por defecto; listas Plantas, Fluidos, Fabricantes.
- `pdf.js`: datos generales, equipo (calibración vencida en rojo), bomba/accionador/servicio, eje (dibujo + tabla), mediciones en mm
  con pulgadas entre paréntesis, cierre, normas y fuentes usadas, anexo fotográfico (fotos del eje).
- Comunes nuevos: `js/equipo.js` (paso Equipo para todos; Acueducto lo usa; roles/tipos por formulario; **aviso de calibración
  vencida, no bloquea**), `js/pdfkit.js` (kit de PDF sacado de Acueducto; `nota()` ahora parte líneas), motor con campos
  `len` (longitud en unidad principal, `big` = Ø grandes en pulgadas con decimales), `multi` y `check`.
- **Actualización forzada (pedido de Juan):** `sw.js` instala con `cache: 'reload'` (antes podía instalar la versión nueva con
  archivos viejos de la caché HTTP de 10 min de GitHub Pages); `app.js` pide `reg.update()` al abrir, al volver a la app, al
  recuperar conexión y cada 30 min, y recarga sola al cambiar de versión; Ajustes → «Versión de la app» → **Buscar actualización**.
- Ejemplo: `docs/formularios/ejemplos/informe-ejemplo-bomba.json` (MB-EJEMPLO-001, P-2101A, 9 estaciones con 3 fuera,
  10 mediciones con 4 fuera, 2 fotos «FOTO DE EJEMPLO», sin `settings`); generador `generar-ejemplo-bomba.py`.
- Verificado (Playwright Pixel 7 e iPhone 13): restaurar el ejemplo 2 veces suma 1 informe y no toca ajustes/personas/contador;
  los 6 pasos, hoja de estación y de medición, nuevo informe MB-2026-005 con equipo y estación; ⚙ guarda criterios; pulgadas;
  PDF de bombas (2 págs.) y PDF de Acueducto (kit nuevo) revisados; axe WCAG A/AA 0 violaciones (inicio, lista, ajustes, ⚙ bombas,
  6 pasos, hojas); sin scroll horizontal; sin errores de consola; con service worker: 40 archivos en caché, funciona sin
  conexión y una versión nueva de `sw.js` se instala y recarga; `npm run build` limpio (dist/formularios 40 archivos).

**Siguiente paso exacto (sesión 15):**
1. Juan hace `git push`, abre la app en el teléfono (desde la v1.3.0 se actualiza sola; si no, Ajustes → Buscar actualización),
   restaura `informe-ejemplo-bomba.json` y se lo muestra a su papá.
2. Programar las fases que faltan, en este orden: **Sitio y desmontaje** (pata coja, tensión de tuberías, alineación encontrada),
   **Recepción**, **Desarme** (ficha por componente), **END**, **Diagnóstico** (lista armada con lo ✖), **Reparación/repuestos/
   balanceo**, **Pruebas**, **Montaje y alineación**, **Puesta en marcha** (encender pasos según `alcance`), y la herramienta
   **Historial por TAG** (`form.tools`; precarga de la ficha y columna «anterior» en mediciones y eje; `evalMed` ya deja `ant: null`).
3. Decisiones tomadas sin las respuestas del papá (todas cambiables en ⚙ o en `calc.js`): filas de mediciones de `MED`; anillos en
   3 posiciones; sin amarillo (solo ✔/✖); calibración vencida solo avisa (`calMeses`); Ø nominal y longitudes del eje en mm
   (Ø medidos en la unidad principal, pulgadas con decimales); TIR y holguras en milésimas si la unidad es pulgadas;
   criterios «verificar» tal cual la propuesta §5; perfiles Industria y Agua copian los valores de API.
4. Pendientes que siguen abiertos (sesión 11): en el teléfono, manholes/umbrales en ⚙ de Acueducto y Consolidado; cámara, GPS y
   WhatsApp; umbrales del semáforo de Acueducto.

## Sesión 13 (30-nov-2026): informe de ejemplo de Acueducto para importar

**Hecho (sesión 13):**
- **«Restaurar respaldo» SUMA, no reemplaza** (`restoreBackup()` en `js/shared.js`): informes por `id` (se agrega si no existe;
  si existe, solo se sobrescribe si el del archivo tiene `updated` más reciente); fotos por `id`; personas, instrumentos y listas se
  unen; ajustes de cada formulario solo ganan si `edited.<id>` del archivo es más reciente; contadores: el mayor. Nada se borra.
- **Informe de ejemplo** `docs/formularios/ejemplos/informe-ejemplo-acueducto.json` (IA-EJEMPLO-001, Equipo 1, MH-B → MH-C,
  19 registros de 0+000 a 0+240 con 2 por hallazgo, S/L por agua y lodo, 2 boquillas, 4 defectos, 21 fotos de relleno marcadas
  «FOTO DE EJEMPLO», gases, GPS, 6 participantes y 4 instrumentos «Ejemplo», cierre completo). **Sin `settings`**: al restaurarlo no
  toca ajustes, personas, instrumentos, listas ni contadores. Generador: `generar-ejemplo-acueducto.py` (misma carpeta; Python + Pillow).
- Verificado (Playwright Pixel 7 e iPhone 13, con ajustes e informe previos simulados): suma 1 informe y 21 fotos, ajustes idénticos,
  restaurar dos veces no duplica, los 5 pasos y un registro abren bien, PDF de 6 págs.; sin errores de consola; sin scroll horizontal.
- Ojo: el ejemplo entra al **Consolidado** (los informes propios entran solos): excluirlo ahí o eliminarlo al terminar de probar.

- Subido a GitHub (`9fd7fac`).

**Siguiente paso exacto (sesión 14) — decidido por Juan el 30-11-2026: programar Bombas YA, sin esperar las respuestas de su papá.**
1. Programar el formulario **Mantenimiento de bombas** en `public/formularios/js/forms/bomba/` tal como está en la maqueta
   (`docs/formularios/maqueta-mantenimiento-bombas.html`) y la propuesta (`mantenimiento-bombas-propuesta.md`), siguiendo el estándar
   (`estandar-formularios.md`): copiar la estructura de `forms/acueducto/`, registrarlo en `js/forms/registry.js`, archivos a `ASSETS`
   de `sw.js`, app **v1.3.0** (`VERSION` + `APP_VERSION`). Empezar por General, Equipo, Bomba, Eje y Mediciones; seguir con las
   demás fases si alcanza (el HANDOFF de cada sesión dice hasta dónde llegó).
2. Las 9 preguntas para el papá de Juan (arriba de la maqueta) siguen **abiertas**: donde la maqueta proponía algo, programarlo así y
   dejarlo fácil de cambiar (preferir que viva en `schema.settings`/ajustes del formulario y no fijo en el código). Anotar aquí cada
   punto que dependa de sus respuestas.
3. Al terminar: JSON de ejemplo de Bombas con un generador gemelo de `docs/formularios/ejemplos/generar-ejemplo-acueducto.py`
   (sin `settings`) y la misma prueba de restauración (suma, no toca ajustes, sin duplicar) + PDF.
4. Pendientes que siguen abiertos (sesión 11): en el teléfono, manholes/umbrales en ⚙ de Acueducto y Consolidado dentro de Acueducto;
   cámara, GPS y WhatsApp; umbrales del semáforo de Acueducto.

## Punto de partida — 30-nov-2026 (fin de sesión 12): maqueta de Mantenimiento de bombas

**Hecho (sesión 12):** Juan ya había subido la v1.2.0 (`main` = `origin/main` al empezar). Maqueta HTML
`docs/formularios/maqueta-mantenimiento-bombas.html` (estilo de la de Acueducto; sin código de la app): 26 pantallas del teléfono
y 4 páginas del PDF con un ejemplo inventado (bomba OH2 P-2101A, eje doblado, anillos gastados, rodamiento LA dañado):
- Inicio con la tarjeta nueva; lista del formulario con ⚙ y la herramienta **Historial por TAG**; **índice de fases** (estado,
  fecha y lugar Taller/Planta de cada una de las 16 fases).
- Pasos: General (TAG con historial → precarga; **selector de perfil normativo**; interruptores de alcance), Equipo (aviso de
  calibración vencida), Bomba (tipo → módulos), Sitio y desmontaje (pata coja por pata, tensión de tuberías, alineación
  encontrada), Recepción, Desarme (ficha por componente), **Levantamiento del eje** (dibujo SVG a escala con cotas, tabla de
  estaciones, gráfico de TIR encontrado/dejado; hoja de una estación con Ø a 0°/90°, ovalidad, conicidad), Mediciones
  (tarjetas **anterior · encontrado · dejado** con criterio y fuente; hoja del anillo con 3 posiciones y cálculo de la holgura
  contra la tabla API), END, Diagnóstico (lista armada sola con lo ✖), Reparación/repuestos/balanceo (desbalance permisible
  calculado por ISO 21940-11), Ensamble/dejado, Pruebas (hidrostática), Montaje y alineación, Puesta en marcha (lecturas en el
  tiempo), Cierre (causa probable, estado final, Generar PDF).
- Historial por TAG (tendencia de la holgura del anillo entre reparaciones), Ajustes del formulario (perfiles y criterios con
  fuente, tabla de holguras API, verificaciones Jet A-1, listas) y Ajustes generales con pulgadas/milésimas.
- PDF: datos y resumen, recepción/desarme y eje, tabla de mediciones en mm con milésimas, END/reparaciones/balanceo/ensamble,
  pruebas/alineación/arranque/cierre/normas usadas y muestra del anexo.
- Arriba de la maqueta: **9 preguntas para el papá de Juan** (orden de fases, medidas del eje, filas de mediciones, criterios
  «verificar», ¿amarillo además de ✔/✖?, calibración vencida avisar o bloquear, nombres de componentes y daños, torques, PDF).
- Verificado (Playwright): sin errores de consola; las 4 páginas del PDF caben en A4; cálculos del ejemplo revisados
  (holguras, milésimas, ovalidad, 1,5 × MAWP, desbalance permisible 188 g·mm).
- Generador de la maqueta: scripts de Python de la sesión (no están en el repo); la maqueta es un HTML autocontenido.

**Siguiente paso exacto (sesión 13):**
1. Juan hace `git push`, abre la maqueta (doble clic en el archivo) y se la muestra a su papá; traer sus respuestas a las 9
   preguntas y lo que quiera cambiar (fases, filas de mediciones, nombres, criterios).
2. Con eso: ajustar la propuesta (`mantenimiento-bombas-propuesta.md`) y, si no hay cambios grandes, **programar el formulario**
   en `public/formularios/js/forms/bomba/` (empezar por General, Equipo, Bomba, Eje y Mediciones; app v1.3.0).
3. Pendientes de la sesión 11 que siguen abiertos: revisar en el teléfono que los manholes/umbrales siguen en ⚙ de Acueducto y
   el Consolidado dentro de Acueducto; probar cámara, GPS y WhatsApp; umbrales del semáforo de Acueducto.

## Sesión 11 (30-nov-2026): Formularios SOLVERS v1.2.0 (estándar de formularios)

**Hecho (sesión 11):** programado el **estándar de formularios** (`docs/formularios/estandar-formularios.md`, §6 «Cómo quedó
programado»). App **v1.2.0** (`VERSION` en `sw.js` y `APP_VERSION`; `ASSETS` + `js/ajustes.js` y `js/unidades.js`):
- **Ajustes en dos niveles:** generales en «Ajustes y respaldo» (`#/ajustes`: personas, instrumentos, **unidades**, listas comunes
  Clientes/Materiales, respaldo) y **de cada formulario** con el botón ⚙ de su pantalla (`#/f/<id>/ajustes`).
- **Ajustes declarativos:** `schema.settings = { defaults, lists, sections }`; motor en `js/ajustes.js` (campos text, number, pk, seg,
  check, list, table, custom; `required`, `fixed`, `half`). Acueducto declarado en `js/forms/acueducto/ajustes.js` (mismos campos y
  valores que antes; «Líneas» pasó a sus ajustes). Botón «Restaurar valores de fábrica». Las pantallas de ajustes guardan también
  solas al volver si hubo cambios.
- **Almacenamiento:** `fs:settings` → `forms.acueducto` (`sv: 2`); `migrateSettings()` migra al abrir la app y al restaurar respaldos
  viejos. `edited.<general|id>` decide qué gana al restaurar (ver §6 del estándar); contadores: gana el mayor.
- **Unidades:** `js/unidades.js` (guardar en mm; unidad principal mm o pulgadas, pulgadas en milésimas por defecto o decimales;
  `fmtLen()` muestra las dos). Acueducto sigue **siempre en mm** (campos `fixed`).
- **Consolidado dentro de Acueducto** (`form.tools`, debajo de «Nueva inspección»); el inicio muestra solo formularios. El
  consolidado vuelve a la lista de Acueducto.
- Verificado (Playwright Pixel 7 e iPhone 13; script de prueba de la sesión, no está en el repo): migración desde ajustes v1.1.0, lista con ⚙ y Consolidado,
  ajustes de Acueducto (autoguardado, tabla de manholes, campo obligatorio, valores de fábrica conservando `excluir`), ajustes
  generales (unidades, sin listas de Acueducto), PDF del informe con semáforo, nueva inspección IA-2026-005, respaldo nuevo y
  restauración de respaldos viejos/nuevos (reglas de `edited`); axe WCAG A/AA 0 violaciones (inicio, lista, consolidado, ajustes
  de Acueducto, ajustes generales); sin scroll horizontal ni desbordes en tarjetas a 390 px; sin errores de consola;
  `npm run build` limpio (dist/formularios 32 archivos).

**Siguiente paso (sesión 12; el paso 2 se hizo en la sesión 12):**
1. Juan hace `git push` y abre la app en el teléfono (recargar dos veces para que el service worker tome la v1.2.0). Revisar que
   sus manholes/umbrales siguen en ⚙ de Acueducto y que el Consolidado aparece dentro de Acueducto.
2. **Maqueta HTML de Mantenimiento de bombas** (`docs/formularios/maqueta-mantenimiento-bombas.html`, estilo de la maqueta de
   Acueducto) siguiendo `docs/formularios/mantenimiento-bombas-propuesta.md` v1 y el estándar (ajustes declarativos: perfiles
   normativos, historial por TAG como herramienta del formulario, medidas con `fmtLen`), para que el papá de Juan la revise.
3. Pendientes viejos: probar en el teléfono cámara, GPS y WhatsApp; **umbrales del semáforo** (hoy vacíos de fábrica; van en `defaults` de `js/forms/acueducto/ajustes.js`); los valores
   de §5 de la propuesta de bombas marcados «verificar» deben contrastarse con la norma.

## Sesión 10 (30-nov-2026): propuesta de Mantenimiento de bombas y estándar de formularios (sin código)

**Hecho (sesión 10):** investigación (API RP 697, API 610, RP 686, API 682, ISO 10816-7, ISO 21940-11, IEEE 43, PDVSA GA-201/202)
y **propuesta de contenido** en `docs/formularios/mantenimiento-bombas-propuesta.md` (sin código ni maqueta): alcance de contratista
(decisiones finales en su §0), 15 fases, mediciones
«encontrado/dejado» con criterio y fuente, **levantamiento del eje por estaciones con dibujo SVG a escala**, módulos por tipo
(centrífuga OH/BB, vertical, sumergible; desplazamiento positivo en v2), PDF propuesto, perfiles normativos y valores de referencia (§5) y
preguntas ya respondidas (§6).

**Respuestas de Juan (30-11-2026), ya aplicadas en la propuesta (v1, §0):** v1 = centrífuga horizontal + vertical turbina +
sumergible; unidad principal en Ajustes y el informe muestra mm y pulgadas; PDF interno sin firmas; alineación y arranque son
habituales (garantía); desmontaje/montaje pueden o no estar incluidos; sin aprobación intermedia del cliente; **historial por TAG en
el teléfono**; hoja desde cero para que su papá la adapte; **selector de norma** (perfiles API / Industria general / Agua /
**Jet A-1** / Fabricante; §5).

**Pedido nuevo de Juan (30-11-2026): ajustes en dos niveles + estándar de formularios.** Propuesta en
`docs/formularios/estandar-formularios.md` (sin código): Ajustes generales en el inicio (personas, instrumentos, listas comunes,
unidad principal, respaldo) y ajustes de cada formulario en su pantalla (botón ⚙ → `#/f/<id>/ajustes`); ajustes **declarativos**
(`settings.defaults` + `sections` con campos `text/number/seg/list/table/check`), guardados en `fs:settings` → `forms.<id>` con
migración de `acueducto`; estándar de pantallas, editor y PDF. Código hoy: `screenAjustes()` en `app.js` (≈ l. 324–470) y
`forms/acueducto/ajustes.js` (render/mount/read); `DEFAULT_SETTINGS` y `getSettings()` en `storage.js`; `homeCards` (Consolidado)
en `forms/acueducto/schema.js`.
**Decidido por Juan:** el **Consolidado sale del inicio** y va dentro de la pantalla de Acueducto (debajo de «Nueva inspección»);
el inicio muestra solo formularios. Ver «Siguiente paso exacto».

**Respuestas a las 5 preguntas restantes (aplicadas en la propuesta, §0 y §6):** pulgadas en **milésimas** por defecto (cambiable a
decimales en Ajustes) y siempre las dos unidades; perfil por defecto **API**; Jet A-1 = por lo general **plantas de suministro a
aeropuertos**; historial **solo en el teléfono** con respaldo/recuperación; **no se mide vibración en operación** (balanceo en
talleres externos: se anexan sus reportes o valores). La propuesta de bombas está cerrada en contenido.
- Subido a GitHub (`20be7df`, `db98c1a`, `b0f7e7f`).

## Sesión 9 (29-nov-2026): Formularios SOLVERS v1.1.0 (ajustes tras la 1.ª prueba)

**Hecho (sesión 9):** Juan probó la v1.0.0 en su teléfono (informe IA-2026-001, MH-B hacia MH-C, 4 registros, 2 fotos).
Con sus comentarios se publicó la **v1.1.0** (`VERSION`/`APP_VERSION`; **`DATA_V` 2**, ahora en `calc.js` junto a `migrarDatos()`):
- **PDF sin horas:** al generar el PDF, si faltan la salida del tubo o la hora de fin, pregunta «¿Marcar … a las HH:MM?»
  (Marcar / Seguir sin hora). Sin salida, el **ritmo** se calcula con las horas de los registros («entre registros»).
- **Defectos: largo y ancho en cm** (antes m). `migrarDatos()` multiplica por 100 los borradores v1 y también los informes
  propios o importados al **consolidado** (`buildConsolidado` e `importar`). Medidas con coma (`medidaDef()`).
- **Anexo fotográfico:** cada fila al alto de sus fotos (horizontales 16:9 → 8 por página; verticales con tope → 4) y sigue
  en la misma página si cabe.
- **Gráfico (PDF y pantalla):** eje X en las progresivas del paso (`marcasX()`; si no caben, paso redondo) y línea punteada
  del **nominal**. Calibración sin fecha: «Verificado con patrón».
- **Cédula:** botones V/E + solo números; los puntos se ponen al escribir (`fmtCedula()` en `util.js`). Las cédulas ya guardadas no cambian.
- Verificado (Playwright Pixel 7 e iPhone 13, con el JSON de Juan): migración 0.25 m → 25 cm, aviso y marcado de horas, PDF de
  2 págs., consolidado importado y su PDF, cédula «V-7150312» pegada → V + 7.150.312; axe 0 violaciones (consolidado, aviso,
  hoja de persona); sin scroll horizontal; sin errores de consola; `npm run build` limpio (dist/formularios 30 archivos).

**Siguiente paso exacto:** Juan hace `git push` y prueba la v1.1.0 en el teléfono (recargar la app dos veces para que el
service worker tome la versión nueva). **Pendiente de Juan: umbrales amarillo/rojo del semáforo** (mm o % del nominal) para
ponerlos por defecto (desde la v1.2.0: `defaults` en `js/forms/acueducto/ajustes.js`); hoy están vacíos y el PDF no colorea (p. ej. 7 mm = 73 %).

## Sesión 8 (29-nov-2026): Formularios SOLVERS v1.0.0 programada

**Hecho (sesión 8):** app de formularios en `public/formularios/` → **https://solversindustriales.com/formularios/**
(se publica con el mismo workflow; Astro copia la carpeta tal cual). Primer formulario: **Inspección Acueducto**, según la
especificación y la maqueta v2 (`docs/formularios/`). Arquitectura copiada de formularios-merex (sin modificarlo) y adaptada:

- `index.html`, `manifest.webmanifest`, `sw.js` (alcance `/formularios/`, caché `formularios-solvers-v1.0.0`), `css/app.css`.
- `js/`: `app.js` (rutas, inicio, lista, editor por pasos, ajustes y respaldo), `engine.js` (campos simples + «slots»),
  `shared.js` (alta de informes, respaldo, personas/instrumentos), `storage.js` (localStorage `fs:*`), `photos.js` (IndexedDB
  `formularios-solvers`, JPEG 1600 px), `ui.js`, `util.js`, `config.js` (`APP_VERSION`).
- `js/forms/acueducto/`: `schema.js` (pasos, datos, cálculos de pantalla), `calc.js` (semáforo, plan, ritmo, abscisas),
  `slots.js` (equipo, GPS, fotos del manhole, reparto, plan, registros, resumen), `registro.js` (progresiva, teclado propio de
  espesores, fotos con posición, boquillas, defectos), `consolidado.js`, `pdf.js` (informe + consolidado), `svg.js`, `ajustes.js`.
- `robots.txt` → `Disallow: /formularios/`; la app lleva `noindex`. No entra al sitemap.
- Verificado (Playwright, Pixel 7 e iPhone 13): flujo completo (ajustes → nueva inspección → equipo → manhole con reparto,
  GPS y foto → entrar → 5 registros con teclado, «sin lectura», foto, boquilla y defecto → cierre → PDF; consolidado con un
  informe importado → PDF consolidado); sin errores de consola; sin scroll horizontal; axe WCAG A/AA sin violaciones en
  inicio, lista, ajustes, consolidado y los 5 pasos; con service worker: 30 archivos en caché y funciona sin conexión.
  `npm run build` sin advertencias (dist/formularios con 30 archivos).

**Siguiente paso (sesión 8; prueba hecha en la sesión 9, falta confirmar cámara, GPS y WhatsApp):** Juan hace `git push` y prueba en su teléfono (instalar la app; probar cámara, GPS y compartir por
WhatsApp, que Playwright no cubre). Luego, con sus comentarios: ajustar textos/campos, fijar umbrales del semáforo en Ajustes y
medir el tiempo real por registro.

**Para revisar con Juan:**
- Rangos de aviso de gases en pantalla (solo aviso): O₂ 19,5–23,5 %, LEL < 10 %, H₂S < 10 ppm, CO < 25 ppm (`GAS_LIM` en `schema.js`).
- Teclado: pasa solo a la siguiente posición al escribir 1 decimal (Ajustes permite 2 decimales si el medidor los da).
- N° de inspección: correlativo por teléfono (IA-2026-001…), editable. Con varios teléfonos puede repetirse: conviene que
  cada equipo lo ajuste o acordar un prefijo por teléfono.
- «Duplicar» copia general, equipo y manhole, pero no gases, fotos ni registros (los gases se miden de nuevo).

**Reglas al cambiar la app:** subir `VERSION` en `public/formularios/sw.js` y `APP_VERSION` en `js/config.js`; archivos nuevos →
`ASSETS` de `sw.js`; si cambian claves de datos, subir `DATA_V` y adaptar `migrarDatos()` en `calc.js` (desde la v1.1.0) (los borradores viven en los
teléfonos). Probar con `python -m http.server` sirviendo una carpeta que contenga `formularios/` (la app usa rutas relativas).

## Estado del sitio — 07-nov-2026 (fin de sesión 6)

**Fase:** 1 · Sitio v1 publicado en **https://solversindustriales.com** con HTTPS, DMARC en monitoreo y Search Console verificado. Pendiente: formulario y contenido.

### Hecho
**Sesión 1**
- Información del brochure → `docs/empresa.md`; brochure en PDF y 49 fotos → `fuentes/brochure/`.
- Logo vectorial (`brand/`) y paleta de marca. Repo inicializado y subido a `github.com/JuanKCasal/solvers-web`.

**Sesión 2**
- Proyecto **Astro 7.4** con `@astrojs/sitemap`, Barlow/Barlow Condensed autoalojadas, CSS propio.
- 22 páginas + 404: Inicio, Nosotros, Servicios (índice + 5 detalles), Proyectos (11 trabajos con galería), Maquinaria y equipos, Contacto — en español e inglés.
- Collages del brochure recortados en fotos individuales → `src/assets/fotos/` (95 fotos; Astro genera WebP).
- SEO: title/description por página, canonical, hreflang es/en/x-default, Open Graph (`public/og-image.jpg`), JSON-LD `Organization`, sitemap, robots.txt.
- Botón flotante de WhatsApp, galería con visor accesible, menú móvil, formulario de contacto (modo mailto hasta configurar servicio).
- Workflow `.github/workflows/deploy.yml` (checkout@v7, withastro/action@v6 con Node 24, deploy-pages@v5).
- Verificado: build limpio, 0 enlaces rotos, axe-core WCAG A/AA sin violaciones, sin scroll horizontal en 390 px.

**Sesión 3–4:** Pages activado, DNS en Squarespace → GitHub Pages, dominio propio verificado con HTTPS forzado (detalle abajo).

**Verificación previa a la sesión 6 (07-nov-2026)** — todo OK:
- Repo local limpio y sincronizado con `origin/main` (`a0caa2b`); sin `.lock` en `.git`.
- GitHub: repo público; 7 ejecuciones del workflow, las 6 últimas en verde (la #1 falló antes de activar Pages); Pages con origen
  GitHub Actions, dominio `solversindustriales.com` con "DNS check successful" y **Enforce HTTPS** activo.
- Web: las 22 URL del sitemap responden 200 con title, description, canonical, hreflang (3) y un `h1`; 22 enlaces internos y 180 recursos
  (imágenes/srcset/CSS/JS) sin rotos; 404 propia funciona; `http://` y `www` redirigen a `https://solversindustriales.com/`; sin errores de consola.
- DNS público: A ×4 de GitHub, `www` CNAME, MX Google, SPF, `google-site-verification` y DMARC `p=none` presentes.
- No revisado: Search Console (Browser 2 no estaba conectado).

**Sesión 6 (07-nov-2026) — brochure PDF (en revisión)**
- Brochure corporativo en PDF (carta vertical, 14 págs., solo español) en `brochure/salida/brochure-solvers-2026.pdf`, con fuente
  regenerable en `brochure/fuente/` (ver `brochure/README.md`). **`brochure/` está en `.gitignore`: nunca se publica** (contiene material confidencial).
- Incluye sección "Limpiezas químicas y mantenimiento en refinerías" (págs. 5–8) con el caso de la parada de la **Unidad FCC de la Refinería El Palito**
  redactado como experiencia del personal (sin año): caldera B-6102 (limpieza química y reemplazo de tubos), limpieza química de la torre
  fraccionadora D-6202 y despojadores D-6203/D-6204 (ALC)/D-6224 (APC), y reparaciones en el separador de 3.ª etapa.
- La presentación de terceros (`brochure/material/confidencial/`) **no se cita ni se usa** (ni fotos, esquemas, cifras ni marcas).
- Fotos de la FCC: 8 recortadas sin caras ni logos de casco de terceros (`brochure/fuente/fcc/`).
- v2 aprobada por Juan: fotos de la web escaladas con Real-ESRGAN, sin transparencias (un visor las pintaba rosadas), más contraste.
- **Web:** nuevo servicio **Limpieza química industrial** (`/servicios/limpieza-quimica-industrial/`, `/en/services/industrial-chemical-cleaning/`),
  ícono `flask`, foto `src/assets/fotos/limpieza-quimica/caldera-haces-tubos.jpg`; contadores "7 líneas de servicio".
  Correo de la web → **contacto@solversindustriales.com**. Corregido `label-content-name-mismatch` del selector de idioma.
  Verificado: build sin advertencias (24 páginas), 208 enlaces/recursos sin rotos, axe WCAG A/AA 0 violaciones en 9 páginas, sin scroll horizontal a 390 px.
- **Fotos de la web mejoradas:** las 92 fotos de `src/assets/fotos/` (todas menos `limpieza-quimica/`) escaladas ×4 con Real-ESRGAN
  (script `brochure/fuente/sr.py`, ncnn en CPU) y reducidas a ≤1000 px (JPEG q84; carpeta ~11 MB). Mismos nombres: sin cambios de código.
  La IA inventa algo de textura (sobre todo en caras pequeñas); los originales siguen en `fuentes/brochure/fotos/` y en el historial de git.
  Verificado: build sin advertencias, 337 enlaces/recursos sin rotos, axe 0 violaciones, 390 px OK.
- **Proporciones corregidas:** 18 fotos extraídas de los collages del brochure original venían estiradas/achatadas (el autor las
  ajustó sin mantener la proporción). Se llevaron a la proporción estándar más cercana (4:3, 3:4, 16:9, 9:16 o 1:1) encogiendo el lado
  estirado: caldera-02…05, tuberia-01/03/04/05, combustible-05, civiles-a01/b03, bombas-03/04/h02/h06/h09/h11/h12. Aplicado también al brochure.

**Sesión 5 (22-oct-2026)**
- **DMARC** creado en Squarespace: `TXT _dmarc  v=DMARC1; p=none; rua=mailto:presidencia@solversindustriales.com; fo=1` (resuelve en DNS público).
- **Search Console:** propiedad de **dominio** `solversindustriales.com` (cuenta presidencia@) verificada con
  `TXT @ google-site-verification=wDSJwH2Jgpw2zadYA_qeeAa_neq3Y82oZFum8r2WxrI` (**no borrarlo**: Google revalida). Sitemap
  `https://solversindustriales.com/sitemap-index.xml` enviado (estado *Success*). Indexación solicitada para `/` y `/en/`.
  - Ojo: `/` figuraba "Indexada, aunque bloqueada por robots.txt" por un rastreo del **12-oct-2026** (página de aparcamiento previa al sitio).
    El robots.txt actual permite todo; se pidió reindexar. Revisar en unos días en Search Console → Inspección de URL.
- **Maquinaria y equipos (comentarios de Solvers):** la página ahora tiene 3 secciones:
  1. *Alquiler de maquinaria* (5 equipos Volvo/compactador + **Camión Pickman**, con las fotos del camión con grúa articulada).
  2. *Alquiler de equipos y herramientas*: Soldadura de electrodos revestidos (ícono, sin foto), Moto soldadoras (foto Lincoln a motor),
     Sandblasting (foto del compresor CP), Pintura (ícono nuevo `paint`, sin foto).
  3. *Equipos de apoyo*: compresor portátil y torre de iluminación.
  Servicio `maquinaria` renombrado a "Alquiler de maquinaria y equipos" / "Machinery and equipment rental"; meta descriptions ES/EN y `docs/empresa.md` §4.6–4.8 actualizados.
  Verificado: build limpio, 0 enlaces rotos, axe sin violaciones nuevas, sin scroll horizontal en 390 px.

## Pendientes del sitio — sugerencias

### Navegadores Chrome (Claude in Chrome)
Hay **dos Chrome** con la extensión de Claude conectados. Usar `list_connected_browsers` y `select_browser` para cambiar entre ellos:

| Navegador | Perfil / cuenta | Para qué | deviceId (sesión 5, puede cambiar) |
|---|---|---|---|
| **Browser 1** | casaljuanc@gmail.com — sesión de **GitHub** (@JuanKCasal) | Repo, Pages, Actions | `ea888579-1cea-4116-9328-3bde543a082d` |
| **Browser 2** | **presidencia@solversindustriales.com** — Google Workspace Admin + **Squarespace Domains** (DNS) + Search Console | DNS, DMARC, Search Console | `2f0a376d-4f46-4ba7-8852-d04648c96711` |

- Squarespace pide **código de verificación de 6 dígitos** (app de autenticación) antes de cambiar DNS: pedírselo a Juan; Claude no lo ingresa.
  Conviene preparar todos los registros antes de pedir el código (se crean varios en la misma pasada).
- GitHub puede pedir "Confirm access" (GitHub Mobile) para acciones sensibles: lo aprueba Juan.
- DNS: https://account.squarespace.com/domains/managed/solversindustriales.com/dns/dns-settings → "Registros personalizados" → "Agregar registro".
  El combobox "Tipo" es personalizado: abrir y hacer clic en la opción (la lista puede abrirse hacia arriba).
- Build desde Claude: la carpeta no tiene `node_modules` (y no conviene instalar binarios de Linux en ella). Copiar el repo a `$HOME/sw`
  en la VM (`tar --exclude=.git --exclude=fuentes`), `npm ci` y `npm run build` ahí.

### Tareas
0. **Navegadores:** el 07-nov solo estaba conectado Browser 1 (ahora aparece con el nombre "ELIZABETH", mismo deviceId). Para Search Console,
   DNS o Workspace hay que abrir el Chrome de presidencia@ (Browser 2) con la extensión.
1. **Search Console:** confirmar que `/` y `/en/` aparecen indexadas sin el aviso de robots.txt y que el sitemap descubre las 22 URL; revisar "Páginas".
2. **DMARC:** revisar reportes en presidencia@ durante 2–4 semanas; si SPF/DKIM pasan, subir a `p=quarantine` (y luego `p=reject`).
   Opcional: en Workspace Admin → Apps → Gmail → Autenticar correo, confirmar que DKIM está "Autenticando".
3. **Fotos de alquiler:** pedir a Solvers fotos propias de equipos de soldadura por electrodo revestido, sandblasting (equipo de chorro) y pintura;
   hoy dos tarjetas usan ícono y Sandblasting reutiliza la foto del compresor (que también aparece en "Equipos de apoyo").
4. ~~Accesibilidad menor~~ (resuelto en sesión 6): el enlace de idioma del header en EN tiene `aria-label="View this page in Spanish"` y texto visible distinto
   → axe `label-content-name-mismatch` (WCAG 2.5.3). Incluir el texto visible en el `aria-label`.
5. **GitHub (opcional):** activar Dependabot alerts (Settings → Security; hoy desactivado) y completar el "About" del repo
   (descripción + website `https://solversindustriales.com`).

### Pendientes generales
0. **Correo contacto@:** confirmar que el buzón `contacto@solversindustriales.com` existe en Workspace y recibe correo (la web ya lo usa). `presidencia@` va solo en el brochure.
1. **Formulario:** crear cuenta en Web3Forms o Formspree y poner `endpoint`/`accessKey` en `src/config/site.ts` → `CONTACT_FORM`.
2. Revisión de textos con Solvers (versión en inglés, títulos de proyectos).
3. Completar contenido pendiente (ver preguntas abiertas). Las fotos ya están mejoradas con IA (sesión 6), pero siguen haciendo falta originales en alta.
4. Lighthouse sobre el sitio publicado.
5. Aviso de GitHub: `ubuntu-latest` migra a Ubuntu 26 desde el 19-oct-2026; si el build fallara por eso, fijar `runs-on: ubuntu-24.04`.

### Hecho en la sesión 4 (22-oct-2026)
- Squarespace DNS: eliminado el bloque "Opciones predeterminadas de Squarespace"; 4 A + 4 AAAA (@), CNAME `www → juankcasal.github.io`,
  TXT `_github-pages-challenge-JuanKCasal` (dominio verificado en GitHub). Correo intacto (MX `smtp.google.com`, SPF, DKIM). Sin DMARC aún.
- GitHub: dominio `solversindustriales.com` en Pages, **Enforce HTTPS** activo, variables `SITE_URL`/`BASE_PATH` borradas.
- Sitio en producción: **https://solversindustriales.com** (todo pusheado a `origin/main`).
- Caché: Pages sirve con `max-age=600`; si una página queda pegada en una versión vieja, volver a ejecutar el workflow y recargar con Ctrl+Shift+R.

## Cómo trabajar en local (Windows)

```powershell
cd C:\dev\solvers-web
node -v          # requiere >= 22.22 (recomendado 24 LTS)
npm install
npm run dev      # http://localhost:4321
```
`node_modules/` y `dist/` están en `.gitignore`.

## DNS — solversindustriales.com → GitHub Pages

En el panel DNS del dominio (comprado vía Google Workspace; hoy esos dominios suelen administrarse
desde Squarespace Domains — confirmar dónde está):

| Tipo | Host | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | juankcasal.github.io |
| TXT | `_github-pages-challenge-JuanKCasal` | (valor que da GitHub → Settings (perfil) → Pages → Verified domains) |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:presidencia@solversindustriales.com; fo=1` (sesión 5) |
| TXT | @ | `google-site-verification=wDSJwH2Jgpw2zadYA_qeeAa_neq3Y82oZFum8r2WxrI` (Search Console, sesión 5; convive con el SPF) |

- Eliminar cualquier A/CNAME previo del apex o `www` que apunte a otro lado (p. ej. parking).
- **No tocar** MX, SPF, DKIM ni DMARC de Google Workspace.
- En el repo → Settings → Pages: Custom domain = `solversindustriales.com` y **Enforce HTTPS** (cuando GitHub emita el certificado).
- Verificar los valores contra la documentación vigente de GitHub Pages antes de aplicarlos.

## Preguntas abiertas (para Solvers / Juan)

**Contenido**
- [ ] **Misión** de la empresa (el brochure solo trae Visión; la página Nosotros no muestra misión).
- [ ] Año de fundación exacto (el sitio dice "+6 años", según el brochure).
- [ ] Dirección física / ciudad / estado y si se quiere mapa (Google Maps). Hoy el sitio solo dice "cobertura nacional".
- [ ] Horario de atención.
- [ ] Redes sociales (Instagram, LinkedIn, Facebook…).
- [ ] Certificaciones, registros y afiliaciones (RNC, ISO, normas de soldadura, etc.).
- [ ] Autorización para mostrar **logos** de PDVSA, Pequiven, Hidroven, HidroCaribe, ENT (hoy solo nombres en texto).
- [ ] Más clientes, proyectos recientes o cifras publicables.
- [ ] Compactador: la placa dice **BW 211 D-40** (modelo típico de Bomag); el brochure dice "Mobac". Confirmar marca. Hoy se muestra solo el modelo.
- [x] "Pickman": Solvers lo llama **Camión Pickman** y lo ofrece en alquiler (22-oct-2026). Aplicado en la sesión 5.
- [ ] Confirmar que "Soldadura de electrodos revestidos" = alquiler de equipos SMAW y que "Pintura" = equipos de aplicación (así se describe hoy en el sitio).
- [ ] En las fotos de maquinaria aparecen equipos que no están en la lista del brochure (motoniveladora sobre lowboy, camión plataforma,
      mezcladora, compactadores manuales). ¿Se ofrecen en alquiler? Hoy no se muestran.
- [ ] Fotos en **alta resolución** de proyectos y maquinaria (muchas del brochure rondan 300 px).
- [ ] ¿Foto del presidente (Edgar J. Hernández R.) para "Nosotros"? Hoy hay un mensaje suyo basado en la carta del brochure.
- [ ] Revisar textos derivados: títulos y descripciones cortas de proyectos, "sectores que atendemos", lema del hero.

**Técnicas / operativas**
- [ ] Servicio y correo de destino del formulario (Web3Forms vs Formspree).
- [ ] ¿Correo corporativo `@solversindustriales.com` en Workspace para publicarlo en lugar del Gmail?
- [ ] ¿Analítica? (ninguna / Plausible / GA4). Hoy no hay ninguna.
- [ ] Confirmar que el repo es público.
- [x] DNS en Squarespace Domains (cuenta presidencia@solversindustriales.com, con 2FA).

## Registro de sesiones

| Fecha | Sesión | Resumen |
|---|---|---|
| 2026-10-19 | 1 | Extracción del brochure, logo vectorial, CLAUDE.md, HANDOFF.md, primer commit; push a GitHub. |
| 2026-10-19 | 2 | Sitio v1 en Astro 7 (ES/EN, 22 páginas), workflow de Pages, SEO, accesibilidad verificada. |
| 2026-10-19 | 3 | GitHub Pages activado (Actions) y sitio publicado en juankcasal.github.io/solvers-web. |
| 2026-10-22 | 4 | DNS en Squarespace → GitHub Pages; dominio propio con HTTPS forzado; dominio verificado; variables de vista previa eliminadas. |
| 2026-10-22 | — | Comentarios de Solvers recibidos (alquiler de equipos/herramientas y Camión Pickman). Próxima sesión: DMARC, Search Console y esos cambios. |
| 2026-10-22 | 5 | DMARC (p=none), Search Console verificado + sitemap + indexación de / y /en/; alquiler de equipos/herramientas y Camión Pickman en Maquinaria. |
| 2026-11-07 | 6 | Brochure PDF local (ignorado por git) con sección de limpiezas químicas / FCC, aprobado (v2). Web: servicio Limpieza química industrial y correo contacto@. |
| 2026-11-07 | — | Verificación de repo, Pages, web (22 URL, enlaces, recursos, redirecciones) y DNS: todo OK. HANDOFF listo para la sesión 6. |
| 2026-11-29 | 7 | Formularios SOLVERS: requisitos del formulario Inspección Acueducto, maquetas v1 y v2 aceptadas, especificación en `docs/formularios/`; reparto de equipos y abscisas confirmados como aproximados. Sin código aún. |
| 2026-11-29 | 8 | Formularios SOLVERS v1.0.0: app en `public/formularios/` (Inspección Acueducto con registros, PDF y consolidado), `robots.txt` con `Disallow: /formularios/`; probada con Playwright y axe. |
| 2026-11-29 | 9 | Formularios v1.1.0 tras la 1.ª prueba de Juan: aviso de horas al generar PDF, ritmo entre registros, defectos en cm (DATA_V 2), anexo fotográfico por proporción, eje X por paso y línea nominal, cédula con formato automático. Falta: umbrales del semáforo. |
| 2026-11-30 | 10 | Propuesta de contenido de Mantenimiento de bombas (`docs/formularios/mantenimiento-bombas-propuesta.md`, v1 cerrada con las respuestas de Juan: perfiles normativos con Jet A-1, historial por TAG, milésimas, sin vibración en operación) y estándar de formularios (`docs/formularios/estandar-formularios.md`: ajustes en dos niveles, Consolidado dentro de Acueducto). Sin código. Siguiente: programar el estándar, luego la maqueta. |
| 2026-11-30 | 11 | Formularios v1.2.0: estándar de formularios — ajustes generales y de cada formulario (⚙, declarativos, `fs:settings` → `forms.<id>` con migración y reglas de restauración), unidades mm/pulgadas (`js/unidades.js`), Consolidado dentro de Acueducto. Siguiente: maqueta de bombas. |
| 2026-11-30 | 12 | Maqueta HTML de Mantenimiento de bombas (`docs/formularios/maqueta-mantenimiento-bombas.html`): 26 pantallas + 4 páginas de PDF, dibujo del eje a escala, tablas anterior/encontrado/dejado, historial por TAG, perfiles normativos; 9 preguntas para el papá de Juan. Siguiente: sus respuestas y programar el formulario. |
| 2026-11-30 | 13 | «Restaurar respaldo» suma; informe de ejemplo de Acueducto para importar. |
| 2026-11-30 | 14 | Formularios v1.3.0: Mantenimiento de bombas (General, Equipo, Bomba, Eje con dibujo a escala, Mediciones encontrado/dejado con criterios por perfil, Cierre y PDF), ejemplo importable, actualización forzada de la app. |
| 2026-12-01 | 15 | Segunda PC (juankpc) con el repo clonado. Formularios v1.4.0: paso Sitio y desmontaje de Bombas (lecturas operando, pata coja, tensión de tuberías, alineación encontrada con tolerancias por rpm, base, fotos con leyenda), fases condicionales genéricas, PDF y ejemplo actualizados. |
| 2026-12-01 | 16 | Formularios v1.5.0: pasos Recepción (tal como llega, juego axial con criterio, aceite, fotos obligatorias) y Desarme (fichas por componente con estado, daño, rodamientos, fotos) de Bombas; PDF y ejemplo actualizados. |
| 2026-12-01 | 17 | Formularios v1.6.0: pasos END (una ficha por ensayo, rechazable pasa al diagnóstico) y Diagnóstico interno (lista armada sola, trabajo por componente) de Bombas; PDF y ejemplo actualizados. |
| 2026-12-01 | 18 | Formularios v1.7.0: paso Reparación y ensamble de Bombas (trabajos del diagnóstico, repuestos, balanceo con admisible ISO 21940-11, dejado, rodamientos, torques, sello, lubricación, giro final); campos condicionales `when` en el motor; PDF y ejemplo actualizados. |
| 2026-12-01 | 19 | Formularios v1.8.0: paso Pruebas en taller de Bombas (hidrostática con criterio API 610 y lecturas cada 5 min; giro o banco con temperaturas en el tiempo); unidad variable `unitK` en el motor; PDF y ejemplo actualizados. |
| 2026-12-01 | 20 | Formularios v1.9.0: paso Montaje y alineación de Bombas (base, lechada y nivel API RP 686; pata coja y tuberías dejado; alineación encontrada/objetivo/dejada con tolerancia por rpm; torques, giro del motor, guarda, Jet A-1); PDF y ejemplo actualizados; generador acepta fotos reales (`fotos-bomba/`) y prompts de Nano Banana para ellas. |
| 2026-12-01 | 21 | Formularios v1.10.0: paso Puesta en marcha de Bombas (lista previa con guarda y giro del Montaje, lecturas en el tiempo con criterios de temperatura API 610, corriente y tensión de placa; vibración como reporte de terceros; resultado y representante del cliente); PDF y ejemplo actualizados. |
