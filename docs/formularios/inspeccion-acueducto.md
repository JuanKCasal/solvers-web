# Formularios SOLVERS · Inspección Acueducto — especificación

Acordada con Juan el 29-11-2026. Maqueta: `docs/formularios/maqueta-inspeccion-acueducto.html` (v2, datos de ejemplo).
Estado: **v1.0.0 programada (29-11-2026, sesión 8)** en `public/formularios/`; falta la prueba de Juan en el teléfono.

## Dónde y cómo
- App web estática en **https://solversindustriales.com/formularios/**: carpeta `public/formularios/` del repo `solvers-web`
  (Astro la copia tal cual; se publica con el mismo workflow). `robots.txt` → `Disallow: /formularios/`.
- Misma arquitectura que **formularios-merex** (`C:\dev\formularios-merex`): HTML + CSS + JS con módulos ES, sin build;
  jsPDF en `vendor/`; PWA con `sw.js` (scope `/formularios/`); informes en localStorage, fotos en IndexedDB (JPEG 1600 px);
  motor genérico de campos + carpeta por formulario (`js/forms/<id>/`) + `registry.js`. Pensada para sumar más formularios.
- Identidad SOLVERS: azul `#001B50` (barras), botones `#D42E00`, acento `#FE3600`; logo de `brand/`.
- **Encabezado del inicio con fondo azul `#001B50` y el logo blanco** (`brand/logo-solvers-blanco.svg`, letras blancas), con la
  franja naranja debajo (decisión de Juan, 29-11-2026). Nunca el logo de letras negras sobre fondo blanco en la app.
- Uso en celular, sin señal dentro del tubo, más selección que escritura.

## Decisiones de Juan
| Tema | Decisión |
|---|---|
| Ubicación | Dentro de solvers-web, `/formularios/` |
| Equipo | Personas (nombre, cédula, rol) **y** instrumentos (UT con serie y calibración, odómetro, cámara) |
| Espesores | **mm**, **una lectura** por posición, 8 posiciones (0°, 45° … 315°) en cuadrícula 3×3 con mínimo y promedio al centro |
| Teclado | Teclado propio en pantalla (pasa solo a la siguiente posición; tecla «Sin lectura» con motivo) |
| Semáforo | Umbrales amarillo/rojo en mm en Ajustes; vacíos = sin semáforo |
| Alcance de un informe | **Un manhole y un sentido**; otro sentido = otro informe («duplicar» con mismo equipo y manhole) |
| Videos | Solo la referencia del archivo de la cámara en cada registro |
| PDF | **Registro interno de campo**: solo logo SOLVERS, sin firmas |
| Gases | Sí: O₂ %, LEL %, H₂S ppm, CO ppm antes de entrar |
| Paso entre registros | 15 m por defecto (Ajustes). **Siguiente progresiva sugerida = último registro + paso** (28 → 43, no 30 → 45). Editable en cada registro |
| Defectos | Largo **y ancho** (cm; hasta la v1.0.0 eran m), espesor mínimo opcional, severidad, posición (una o varias, o toda la circunferencia), foto. **Sin «Lodo / sedimento»** |
| Horas | Cada registro guarda su hora; se registran entrada y salida del tubo |
| Plan | Meta del recorrido (250 m por defecto): registros previstos y tiempo estimado; dentro del tubo, avance y ritmo real, salida estimada y aviso si pasa la hora límite |
| Consolidado | **Sí, en esta versión**: junta los informes de varios teléfonos en un perfil de toda la línea |

## Inspección de los 680 m (dato de Juan)
- **3 equipos, entrando por 2 manholes separados 500 m**, para cubrir los 680 m; cada equipo cubre hasta 250 m.
- Reparto **confirmado por Juan**: Equipo 1 por MH-B hacia MH-C (250 m); Equipo 2 por MH-C hacia MH-B (250 m);
  Equipo 3: MH-B hacia MH-A (30 m) y luego MH-C hacia MH-D (150 m), en 2 informes.
- Abscisas de los manholes para el consolidado (D-089 del proyecto solvers-tuberia-72, **confirmadas por Juan como aproximadas**):
  MH-A 0+000 · MH-B 0+480 · MH-C 0+980 · MH-D 1+480; tramo a inspeccionar 0+450 a 1+130.
  Abscisa de un punto = abscisa del manhole ± progresiva local según el sentido.
- Ni los 680 m ni los 500 m entre manholes son exactos: todo (manholes, abscisas, tramo) va como valor por defecto **editable en Ajustes**.

### Estimado para 250 m (supuestos de Ajustes: 10 min por registro, 10 m/min caminando)
- Registros: 0+000 a 0+240 cada 15 m, más 0+250 = **18 registros** (144 lecturas de espesor).
- Tiempo: 18 × 10 min = 3 h 00 min + caminar 500 m ida y vuelta = 50 min → **≈ 3 h 50 min** dentro del tubo.
- Con 15 min por registro: 4 h 30 min + 50 min ≈ 5 h 20 min. El ritmo real lo corrige la app.

## Pantallas
1. Inicio (formularios, consolidado, ajustes) · 2. Lista de inspecciones (borradores / PDF, duplicar, borrar)
3. **General**: N° automático, fecha, cliente, línea, horas; tubería: diámetro, espesor nominal (9,525 mm), material, estado al entrar
4. **Equipo**: nombre del equipo, participantes (de lista guardada), instrumentos
5. **Manhole**: identificación (MH-A…D u otro), ubicación en texto, GPS (lat/lon/precisión/hora) + «ver en Maps», diámetro de boca,
   foto con cámara, captura de Google Maps (galería), progresiva 0+000, «avanza hacia MH-…», aguas arriba/abajo, rumbo, gases;
   meta, paso, hora límite, estimado y botón «Entrar al tubo» (marca la hora)
6. **Registros**: avance y ritmo, perfil del espesor mínimo, lista de registros, «Nuevo registro en …»
7. **Registro**: progresiva (sugerida, −1/+1/+5/escribir), hora automática, motivo (rutina/hallazgo), cuadrícula de espesores,
   fotos con posición (8 ángulos, axial, hacia atrás, detalle), boquillas (posición, Ø ½"–8"/otro, tipo, estado, foto),
   defectos, video y observación
8. **Cierre**: progresiva final, meta, entrada/salida del tubo, motivo de fin, salida por (mismo/otro manhole), observaciones,
   resumen, Generar PDF, Compartir, respaldo JSON
9. **Ajustes**: umbrales, espesor nominal, paso, meta, tiempo por registro, velocidad, manholes con abscisa, listas, respaldo
10. **Consolidado**: importar informes («Compartir › Para consolidado», sin fotos), cobertura de la línea, perfil global,
    resumen, reparto de equipos, PDF consolidado

Convención de ángulos: 0° = clave (arriba, lado del manhole), 90° = derecha mirando en el sentido del avance.
Progresiva en metros con formato 0+045.

## Decisiones de implementación (v1.0.0, por confirmar con Juan)
- Gases: aviso en pantalla si O₂ < 19,5 % o > 23,5 %, LEL ≥ 10 %, H₂S ≥ 10 ppm o CO ≥ 25 ppm (solo aviso, no bloquea).
- Teclado de espesores: avanza solo al escribir 1 decimal (2 si se elige en Ajustes); «Sin lectura» con motivo (lodo, agua, parche, no accesible, otro).
- Semáforo: rojo si la lectura es menor que «Rojo bajo»; amarillo si es menor que «Amarillo bajo».
- Ritmo real = tiempo entre el primer y el último registro ÷ (registros − 1); salida estimada = ahora + registros que faltan × ritmo + regreso a pie.
- Numeración: boquillas B-n y defectos D-n por informe; fotos F-n en el PDF (manhole primero, luego por progresiva).
- Consolidado: «Compartir › Para consolidado» genera un JSON sin fotos; se importa en el consolidado de otro teléfono. Los informes se pueden excluir con la casilla.

## Pendiente antes o durante la programación
- Umbrales del semáforo (Juan los fija en Ajustes).
- Tiempo real por registro (se mide en la primera inspección o en el taller).
