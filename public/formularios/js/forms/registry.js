// Lista de formularios disponibles. Para agregar uno nuevo:
// 1) crear la carpeta js/forms/<id>/ (copiar acueducto como base)
// 2) importarlo aquí y agregarlo a FORMS
// 3) sumar sus archivos a la lista ASSETS de sw.js
import acueducto from './acueducto/schema.js';

export const FORMS = [acueducto];

export function getForm(id) {
  return FORMS.find((f) => f.id === id) || null;
}
