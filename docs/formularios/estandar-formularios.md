# Formularios SOLVERS · Estándar de diseño de formularios

Propuesta del 30-11-2026 (sesión 10), a partir del pedido de Juan: separar los ajustes generales de los de cada formulario y
fijar un estándar para que todos los formularios se vean y funcionen igual. **Sin código todavía.**

## 1. Ajustes: dos niveles

| Nivel | Dónde se abre | Qué contiene |
|---|---|---|
| **Ajustes generales** | Inicio → «Ajustes y respaldo» (`#/ajustes`) | Personas, instrumentos, listas comunes (clientes, materiales…), **unidad principal** (mm / pulgadas), respaldo (descargar/restaurar), uso de almacenamiento, versión |
| **Ajustes del formulario** | Pantalla del formulario → botón ⚙ en la barra azul (`#/f/<id>/ajustes`) | Solo lo de ese formulario: valores por defecto, criterios/semáforo, catálogos propios (manholes, reparto, perfiles normativos…), listas propias (líneas…) |

- La tarjeta del inicio pasa a decir «Personas, instrumentos, unidades y respaldo» (ya no «manholes, umbrales»).
- El respaldo sigue siendo uno solo (todos los formularios), en Ajustes generales.

## 2. Estándar de ajustes de un formulario (declarativo)

Cada formulario **declara** sus ajustes como datos y la app los dibuja, lee y guarda siempre igual (mismo aspecto en todos):

```js
settings: {
  defaults: { nominal: '9,525', paso: '15', amarillo: '', rojo: '' },   // valores de fábrica
  sections: [
    { title: 'Semáforo de espesores', help: 'Vacíos = sin semáforo.', fields: [
      { key: 'amarillo', label: 'Amarillo bajo', type: 'number', unit: 'mm', half: true },
      { key: 'rojo',     label: 'Rojo bajo',     type: 'number', unit: 'mm', half: true } ] },
    { title: 'Línea', fields: [
      { key: 'manholes', label: 'Manholes y su abscisa', type: 'table',
        columns: [ { key: 'id', label: 'Manhole' }, { key: 'abs', label: 'Abscisa', type: 'pk' } ] } ] }
  ]
}
```

- **Tipos de campo:** `text`, `number` (con `unit`), `seg` (botones de opción), `list` (un valor por línea), `table` (filas
  con columnas), `check`; `custom` solo para casos que no encajen (con `render/read`).
- **Unidades:** un campo con `unit: 'mm'` (o cualquier longitud) se muestra y se escribe en la unidad principal de Ajustes
  generales y se guarda siempre en mm. Igual en los informes y el PDF (que muestra las dos).
- **Almacenamiento:** `fs:settings` → `forms.<id>` (hoy `acueducto` está en la raíz; se migra solo al abrir la app y al
  restaurar respaldos viejos).
- **Listas recordadas:** cada lista se declara con su alcance: **común** (clientes, materiales → Ajustes generales) o
  **del formulario** (líneas → ajustes de Acueducto).
- Botón «Restaurar valores de fábrica» por formulario.

## 3. Estándar de pantallas

**Inicio:** logo, tarjetas de formularios (título, descripción, «N borradores · N con PDF»), aviso de instalar, «Este teléfono»
→ Ajustes generales. Solo formularios: las herramientas propias de un formulario van dentro de su pantalla
(**decidido por Juan**: el Consolidado de Acueducto sale del inicio).

**Pantalla del formulario (lista):**
1. Barra azul: volver · título · ⚙ ajustes del formulario.
2. Botón principal naranja «Nuevo/Nueva <informe>».
3. Herramientas del formulario (tarjetas secundarias): Consolidado (Acueducto), Historial por TAG (Bombas)…
4. Listas «Borradores» y «Con PDF»; cada informe con título, subtítulo, estado, fecha de edición, duplicar y eliminar.

**Editor por pasos:** barra con el N° de informe y los pasos; botones Anterior/Siguiente abajo; guardado automático.
Pasos comunes en todos los formularios:
- **General** (primero): N° correlativo `<PREFIJO>-<año>-<nnn>` (IA, MB…), fecha, cliente, datos propios.
- **Equipo** (segundo): personas e instrumentos de los catálogos generales (mismo componente para todos).
- Pasos propios del formulario.
- **Cierre** (último): observaciones, resumen y **Generar PDF**.

## 4. Estándar del PDF (registro interno)

- Encabezado: franja azul `#001B50` con el logo, franja naranja, título del formulario y N° de informe.
- Bloques en este orden: datos generales → equipo (personas e instrumentos con calibración) → contenido propio →
  observaciones y cierre → anexo fotográfico (mismo armado que Acueducto).
- Pie: N° de informe, página X de Y, versión de la app, «Registro interno de campo».
- Medidas en las dos unidades cuando el formulario usa longitudes de precisión.

## 5. Lista de control para un formulario nuevo
1. Carpeta `js/forms/<id>/` con `schema.js` (id, prefijo, título, pasos), `pdf.js` y, si hace falta, `slots.js`.
2. `settings` declarativo (§2) y sus listas con alcance.
3. Registrar en `js/forms/registry.js`; archivos nuevos en `ASSETS` de `sw.js`; subir `VERSION` y `APP_VERSION`.
4. Probar con Playwright (Pixel 7 e iPhone 13), axe sin violaciones, sin scroll horizontal, PDF descargado y revisado.
