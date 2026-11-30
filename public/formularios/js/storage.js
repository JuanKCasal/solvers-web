// Almacenamiento local en el teléfono (localStorage).
// Informes propios: fs:rec:<id> · informes importados (consolidado): fs:imp:<id> · ajustes: fs:settings (ver más abajo)

const REC = 'fs:rec:';
const IMP = 'fs:imp:';
const SETTINGS = 'fs:settings';

function read(key) {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

function write(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch (e) {
    console.error('No se pudo guardar', e);
    return false;
  }
}

function listPrefix(prefix, formId) {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(prefix)) {
      const r = read(k);
      if (r && (!formId || r.form === formId)) out.push(r);
    }
  }
  return out.sort((a, b) => (b.updated || 0) - (a.updated || 0));
}

export const listRecords = (formId) => listPrefix(REC, formId);
export const getRecord = (id) => read(REC + id);

export function saveRecord(rec, keepTime = false) {
  if (!keepTime) rec.updated = Date.now();
  return write(REC + rec.id, rec);
}

export function deleteRecord(id) {
  try { localStorage.removeItem(REC + id); } catch { /* nada */ }
}

export const listImported = (formId) => listPrefix(IMP, formId);
export const saveImported = (rec) => write(IMP + rec.id, rec);
export function deleteImported(id) {
  try { localStorage.removeItem(IMP + id); } catch { /* nada */ }
}

/* ---------------------------- Ajustes ---------------------------- */
// fs:settings = { sv, personas, instrumentos, listas, contador, unidades, edited, forms: { <id>: {…} } }
// - Ajustes generales: personas, instrumentos, listas comunes, unidad principal (unidades) y contadores.
// - Ajustes de cada formulario: forms.<id>; sus valores de fábrica los declara el formulario
//   (settings.defaults) y se registran desde forms/registry.js con registerFormDefaults().
// - edited.<general|id>: hora del último «Guardar» de esa pantalla (decide qué gana al restaurar un respaldo).
// Las listas recordadas viven todas en «listas»; cada formulario declara cuáles son suyas (settings.lists).

export const SETTINGS_V = 2;

export const DEFAULT_SETTINGS = {
  personas: [],
  instrumentos: [],
  listas: { cliente: ['HIDROVEN'], material: ['Acero al carbono'] },
  contador: {},
  // Unidad principal de las longitudes de precisión: 'mm' o 'in'; pulgadas en milésimas ('mils') o decimales ('dec').
  unidades: { longitud: 'mm', pulgadas: 'mils' },
  edited: {},
  forms: {}
};

const FORM_DEFAULTS = {};
const FORM_LISTS = {};

/** Registra los valores de fábrica y las listas recordadas propias de un formulario. */
export function registerFormDefaults(id, defaults = {}, lists = {}) {
  FORM_DEFAULTS[id] = defaults;
  FORM_LISTS[id] = lists;
}
export const formDefaults = (id) => clone(FORM_DEFAULTS[id] || {});

const clone = (o) => JSON.parse(JSON.stringify(o));

/**
 * Lleva unos ajustes guardados (o los de un respaldo) a la estructura actual. Devuelve true si cambió algo.
 * v1 (hasta la app 1.1.0): los ajustes de Acueducto estaban en la raíz (s.acueducto) → forms.acueducto.
 */
export function migrateSettings(s) {
  if (!s || typeof s !== 'object') return false;
  let ch = false;
  if (!s.forms || typeof s.forms !== 'object') { s.forms = {}; ch = true; }
  if (s.acueducto && typeof s.acueducto === 'object') {
    s.forms.acueducto = { ...s.acueducto, ...(s.forms.acueducto || {}) };
    delete s.acueducto;
    ch = true;
  }
  if ((s.sv || 1) < SETTINGS_V) { s.sv = SETTINGS_V; ch = true; }
  return ch;
}

/** Migra los ajustes guardados en este teléfono (al abrir la app). */
export function migrateStoredSettings() {
  const raw = read(SETTINGS);
  if (!raw) return;
  // Un teléfono que ya usaba la app conserva sus ajustes de Acueducto aunque luego se restaure un respaldo viejo.
  if (raw.acueducto && !(raw.edited && raw.edited.acueducto)) raw.edited = { ...(raw.edited || {}), acueducto: Date.now() };
  if (migrateSettings(raw)) write(SETTINGS, raw);
}

export function getSettings() {
  const s = read(SETTINGS) || {};
  migrateSettings(s);
  const D = clone(DEFAULT_SETTINGS);
  const forms = {};
  const ids = new Set([...Object.keys(FORM_DEFAULTS), ...Object.keys(s.forms || {})]);
  ids.forEach((id) => { forms[id] = { ...formDefaults(id), ...((s.forms || {})[id] || {}) }; });
  // Listas propias de cada formulario: sus valores de fábrica también
  const listas = { ...D.listas };
  Object.values(FORM_LISTS).forEach((l) => Object.entries(l).forEach(([k, x]) => { if (x.defaults && !listas[k]) listas[k] = [...x.defaults]; }));
  return {
    ...D,
    ...s,
    sv: SETTINGS_V,
    listas: { ...listas, ...(s.listas || {}) },
    contador: { ...(s.contador || {}) },
    personas: Array.isArray(s.personas) ? s.personas : [],
    instrumentos: Array.isArray(s.instrumentos) ? s.instrumentos : [],
    unidades: { ...D.unidades, ...(s.unidades || {}) },
    edited: { ...(s.edited || {}) },
    forms
  };
}

export function saveSettings(s) {
  return write(SETTINGS, s);
}

/** Nombres de las listas que declaran los formularios (para no mostrarlas como comunes). */
export function formListNames() {
  const out = {};
  Object.entries(FORM_LISTS).forEach(([id, l]) => Object.keys(l).forEach((k) => { out[k] = id; }));
  return out;
}

/** Agrega un valor a una lista recordada (líneas, clientes, materiales…). */
export function rememberValue(list, value) {
  const v = String(value || '').trim();
  if (!v) return;
  const s = getSettings();
  const arr = s.listas[list] || [];
  if (!arr.some((x) => x.toLowerCase() === v.toLowerCase())) {
    arr.push(v);
    arr.sort((a, b) => a.localeCompare(b, 'es'));
    s.listas[list] = arr;
    saveSettings(s);
  }
}

/** Siguiente número correlativo por prefijo y año (IA-2026-001, IA-2026-002…). */
export function nextNumber(prefix) {
  const s = getSettings();
  const y = new Date().getFullYear();
  const key = `${prefix}-${y}`;
  const n = (s.contador[key] || 0) + 1;
  s.contador[key] = n;
  saveSettings(s);
  return `${key}-${String(n).padStart(3, '0')}`;
}

/** Pide al navegador que no borre los datos automáticamente. */
export async function requestPersist() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (!already) await navigator.storage.persist();
    }
  } catch { /* nada */ }
}
