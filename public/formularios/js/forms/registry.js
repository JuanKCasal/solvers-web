// Lista de formularios disponibles. Para agregar uno nuevo:
// 1) crear la carpeta js/forms/<id>/ (copiar acueducto como base)
// 2) importarlo aquí y agregarlo a FORMS
// 3) sumar sus archivos a la lista ASSETS de sw.js
// Sus ajustes declarativos (schema.settings) se registran aquí para que getSettings() conozca sus valores de fábrica.
import acueducto from './acueducto/schema.js';
import bomba from './bomba/schema.js';
import izaje from './izaje/schema.js';
import { registerFormDefaults } from '../storage.js';

export const FORMS = [acueducto, bomba, izaje];

FORMS.forEach((f) => registerFormDefaults(f.id, f.settings && f.settings.defaults, f.settings && f.settings.lists));

export function getForm(id) {
  return FORMS.find((f) => f.id === id) || null;
}
