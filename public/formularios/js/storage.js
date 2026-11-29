// Almacenamiento local en el teléfono (localStorage).
// Informes propios: fs:rec:<id> · informes importados (consolidado): fs:imp:<id> · ajustes: fs:settings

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

// Valores por defecto. Los de la línea (manholes, abscisas, tramo, reparto) son
// aproximados (confirmados así por Juan el 29-11-2026) y se cambian en Ajustes.
export const DEFAULT_SETTINGS = {
  personas: [],
  instrumentos: [],
  listas: { linea: ['Acueducto 72"'], cliente: ['HIDROVEN'], material: ['Acero al carbono'] },
  contador: {},
  acueducto: {
    amarillo: '',
    rojo: '',
    nominal: '9,525',
    paso: '15',
    meta: '250',
    minReg: '10',
    vel: '10',
    decimales: '1',
    linea: 'Acueducto 72"',
    cliente: 'HIDROVEN',
    manholes: [
      { id: 'MH-A', abs: '0' },
      { id: 'MH-B', abs: '480' },
      { id: 'MH-C', abs: '980' },
      { id: 'MH-D', abs: '1480' }
    ],
    tramoDesde: '450',
    tramoHasta: '1130',
    reparto: [
      { equipo: 'Equipo 1', entrada: 'MH-B', hacia: 'MH-C', metros: '250' },
      { equipo: 'Equipo 2', entrada: 'MH-C', hacia: 'MH-B', metros: '250' },
      { equipo: 'Equipo 3', entrada: 'MH-B', hacia: 'MH-A', metros: '30' },
      { equipo: 'Equipo 3', entrada: 'MH-C', hacia: 'MH-D', metros: '150' }
    ],
    excluir: []
  }
};

const clone = (o) => JSON.parse(JSON.stringify(o));

export function getSettings() {
  const s = read(SETTINGS) || {};
  const D = clone(DEFAULT_SETTINGS);
  return {
    ...D,
    ...s,
    listas: { ...D.listas, ...(s.listas || {}) },
    contador: { ...(s.contador || {}) },
    personas: Array.isArray(s.personas) ? s.personas : [],
    instrumentos: Array.isArray(s.instrumentos) ? s.instrumentos : [],
    acueducto: { ...D.acueducto, ...(s.acueducto || {}) }
  };
}

export function saveSettings(s) {
  return write(SETTINGS, s);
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
