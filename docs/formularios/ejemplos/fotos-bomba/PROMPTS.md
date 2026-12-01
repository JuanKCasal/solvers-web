# Fotos del informe de ejemplo de Bombas — prompts para Gemini (Nano Banana)

Guardar cada imagen en esta carpeta, en JPG, con el **nombre exacto** (`<id>.jpg`). `../generar-ejemplo-bomba.py` las usa en vez
de los cuadros «FOTO DE EJEMPLO» (las reduce a 1600 px de ancho). Formato 16:9. Sin logos de marcas reales.

Para que salga la misma bomba: generar primero `ejemplo-bomba-recep-1.jpg`, adjuntarla en las demás y empezar el prompt con
«Usa la imagen adjunta como referencia: es la misma bomba.»

**Estilo común (al inicio de cada prompt):**
> Fotografía realista tomada con un teléfono Android por un mecánico en un taller de mantenimiento industrial en Venezuela. Luz de
> tubos fluorescentes mezclada con luz natural de un portón abierto; piso de concreto manchado de aceite; banco de trabajo de acero.
> Ligero desenfoque y ruido de cámara de teléfono, sin retoques. Sin personas reconocibles (solo manos o antebrazos con guantes de
> trabajo si hace falta). Sin logos ni marcas comerciales reales y sin marcas de agua. Formato horizontal 16:9.

**La bomba (cuando sale la bomba):**
> Bomba centrífuga horizontal de proceso API 610 tipo OH2 (en voladizo, montada en la línea de centros), tamaño 3×4-10, carcasa de
> acero fundido pintada de gris industrial algo desgastada, brida de succión de 4" en el extremo y brida de descarga de 3" arriba,
> caja de rodamientos con aceitera de nivel constante de vidrio, sello mecánico tipo cartucho. Servicio de nafta en una refinería.

## Sitio
- `ejemplo-bomba-sitio-1.jpg`: En una refinería, al aire libre, la bomba montada sobre su base de acero con lechada de concreto
  (agrietada en una esquina) y acoplada con un acople de discos a un motor eléctrico de 30 kW pintado de azul. Tuberías de 4" y 3"
  con bridas empernadas y válvulas. Etiqueta metálica «P-2101A». Mancha de producto bajo el sello. Día soleado, estructuras de la
  planta de fondo.

## Recepción en taller
(La bomba sola, sin motor, sobre un palé de madera en el piso del taller, con el cubo del acople montado y las bridas tapadas con
discos de madera atornillados.)
- `ejemplo-bomba-recep-1.jpg` (Frente): vista frontal mirando la brida de succión tapada.
- `ejemplo-bomba-recep-2.jpg` (Atrás): vista desde el lado del acople: cubo del acople de discos en el eje, caja de rodamientos y aceitera.
- `ejemplo-bomba-recep-3.jpg` (Lado izquierdo): vista lateral completa de la bomba, de la carcasa a la caja de rodamientos.
- `ejemplo-bomba-recep-4.jpg` (Lado derecho): la otra vista lateral, con un poco de aceite oscuro chorreado bajo la caja de rodamientos.
- `ejemplo-bomba-recep-5.jpg` (Placa): primer plano de la placa de acero inoxidable remachada en la carcasa, algo sucia, con texto
  grabado legible: «CENTRIFUGAL PUMP · MODEL 3x4-10 · S/N 00-0000 · TAG P-2101A · 120 m3/h · 85 m · 1780 RPM · API 610». Sin nombre
  de fabricante.
- `ejemplo-bomba-recep-6.jpg` (Bridas): primer plano de la brida de descarga de 3" tapada con un disco de madera atornillado y la cara
  con algo de óxido.

## Desarme
- `ejemplo-bomba-des-marcas.jpg`: primer plano de la unión entre la carcasa y la tapa, con marcas de posición hechas con punzón
  (puntos) y una línea de marcador de pintura amarillo cruzando la junta.
- `ejemplo-bomba-des-imp.jpg`: impulsor cerrado de acero inoxidable sobre el banco, visto de frente, con erosión leve en la entrada de
  los álabes y un anillo de desgaste con marcas de roce.
- `ejemplo-bomba-des-rodla1.jpg`: macro de la pista exterior de un rodamiento de bolas de contacto angular (desmontado), con
  desconchado (spalling) en la zona de carga y restos de aceite oscuro con partículas.
- `ejemplo-bomba-des-rodla2.jpg`: el mismo rodamiento abierto mostrando la jaula de latón y las bolas, con contaminación y decoloración.

## Eje
- `ejemplo-bomba-foto-1.jpg`: croquis de un eje de bomba hecho a mano con bolígrafo azul en una hoja cuadriculada sobre el banco, con
  escalones y cotas de diámetros y longitudes en mm (Ø38,1, Ø50, Ø58, rosca M30×2 izq.); una mano con guante sostiene un calibrador
  de metal al lado.
- `ejemplo-bomba-foto-2.jpg`: eje de acero de unos 58 cm apoyado sobre dos bloques en V en una mesa de granito, con un comparador de
  carátula con base magnética tocando el eje cerca de la zona del sello.

## END
- `ejemplo-bomba-des-end-eje.jpg`: ensayo de partículas magnéticas fluorescentes con luz UV en un cuarto oscuro: chavetero del eje con
  una línea fluorescente verde-amarilla (indicación lineal) en el borde del chavetero.

## Balanceo
- `ejemplo-bomba-rep-bal.jpg`: hoja impresa de un reporte de balanceo dinámico sobre un escritorio, con tablas de «Plano 1» y
  «Plano 2», desbalance inicial y final en g·mm, «G2.5» y «1780 rpm», sello de un taller y una firma ilegible (sin nombre de empresa real).

## Ensamble
- `ejemplo-bomba-rep-rotor.jpg`: rotor armado (eje nuevo con impulsor, camisa, sello de cartucho y caja de rodamientos) sobre soportes
  de madera en el banco.
- `ejemplo-bomba-rep-fin.jpg`: la bomba terminada y recién pintada de gris, con las bridas tapadas con plástico y cinta, lista para entregar.

## Pruebas
- `ejemplo-bomba-rep-man0.jpg`: primer plano de un manómetro con glicerina de 0–60 bar montado en la brida de la bomba durante una
  prueba hidrostática, aguja en 30 bar; gotas de agua en la carcasa.
- `ejemplo-bomba-rep-man30.jpg`: el mismo manómetro, aguja apenas por debajo de 30 bar; al lado, la pantalla de un cronómetro de
  teléfono marcando 30:00.

## Montaje
- `ejemplo-bomba-monta-calzas.jpg`: primer plano de una pata del motor eléctrico sobre la base, con un paquete de calzas de acero
  inoxidable ranuradas (2 o 3 calzas) bajo la pata y el perno a medio apretar.
- `ejemplo-bomba-monta-laser.jpg`: alineador láser de ejes montado con cadenas en los dos ejes del acople (bomba y motor), y en primer
  plano la pantalla del equipo con la lectura final en verde: «VERT offset -0.04 mm · angle 0.010 mm/100mm · HOR offset 0.01 mm ·
  angle 0.005 mm/100mm». Sin marca visible.
- `ejemplo-bomba-monta-guarda.jpg`: la bomba y el motor montados en la refinería, con la guarda de acople de lámina perforada pintada
  de amarillo instalada y la placa de TAG «P-2101A».

## Puesta en marcha
- `ejemplo-bomba-arr-vib.jpg`: hoja impresa de un reporte de vibración sobre una tabla de campo, con un espectro y una tabla de
  valores globales por punto (LA, LOA, motor), sin nombre de empresa real.
- `ejemplo-bomba-arr-man.jpg`: la bomba operando en la refinería, con los manómetros de succión (≈1,2 bar) y descarga (≈9,6 bar)
  instalados en las tomas de las bridas.
- `ejemplo-bomba-arr-pinza.jpg`: mano con guante sosteniendo una pinza amperimétrica en un cable de la caja de conexiones del motor;
  la pantalla marca «42.0 A». Sin marca visible.

Si un manómetro o una pantalla no sale con el número exacto no importa: el PDF toma los valores de las tablas.
