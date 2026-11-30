// Unidades de longitud de precisión (holguras, diámetros, espesores…).
// Regla: todo se GUARDA en mm. Se escribe y se muestra en la unidad principal de Ajustes generales
// (s.unidades.longitud = 'mm' | 'in'); las pulgadas, en milésimas ('mils') o en decimales ('dec').
// Los informes y el PDF muestran las dos unidades con fmtLen().
import { num, fmt } from './util.js';

export const MM_POR_PULG = 25.4;

/**
 * Unidad principal de captura: 'mm', 'mils' (milésimas de pulgada) o 'in' (pulgadas con decimales).
 * big = medida grande (Ø de impulsor, longitudes del eje): en pulgadas va siempre con decimales, no en milésimas.
 */
export function unidadCaptura(s, big = false) {
  const u = (s && s.unidades) || {};
  if (u.longitud !== 'in') return 'mm';
  return big || u.pulgadas === 'dec' ? 'in' : 'mils';
}

export const ETIQUETA = { mm: 'mm', mils: 'milésimas', in: 'pulg' };
const DEC = { mm: 3, mils: 1, in: 4 };

/** mm → valor en la unidad u. */
export function desdeMm(mm, u) {
  if (mm === null || mm === undefined) return null;
  if (u === 'mils') return (mm / MM_POR_PULG) * 1000;
  if (u === 'in') return mm / MM_POR_PULG;
  return mm;
}

/** Valor en la unidad u → mm. */
export function aMm(v, u) {
  if (v === null || v === undefined) return null;
  if (u === 'mils') return (v / 1000) * MM_POR_PULG;
  if (u === 'in') return v * MM_POR_PULG;
  return v;
}

/** Texto de un valor en una unidad: «0,25 mm», «9,8 milésimas», «0,0098"». */
export function fmtU(v, u, dec = DEC[u]) {
  if (v === null || v === undefined) return '';
  const t = fmt(v, dec);
  return u === 'in' ? `${t}"` : `${t} ${ETIQUETA[u]}`;
}

/**
 * Longitud guardada en mm → texto en las dos unidades, primero la principal.
 * fmtLen('0,25', s) → «0,25 mm (9,8 milésimas)» o «9,8 milésimas (0,25 mm)».
 */
export function fmtLen(mm, s, { decMm = 3, ambas = true, big = false } = {}) {
  const v = num(mm);
  if (v === null) return '';
  const u = unidadCaptura(s, big);
  const pulg = big || (s && s.unidades && s.unidades.pulgadas === 'dec') ? 'in' : 'mils';
  const enMm = fmtU(v, 'mm', decMm);
  const enIn = fmtU(desdeMm(v, pulg), pulg);
  if (!ambas) return u === 'mm' ? enMm : fmtU(desdeMm(v, u), u);
  return u === 'mm' ? `${enMm} (${enIn})` : `${enIn} (${enMm})`;
}

/** Texto escrito por el usuario en la unidad principal → mm como texto con coma («9,525»), o '' si está vacío. */
export function leerLen(txt, s, big = false) {
  const v = num(txt);
  if (v === null) return '';
  return fmt(aMm(v, unidadCaptura(s, big)), 4);
}

/** mm guardados → texto para un campo de captura en la unidad principal (sin la unidad). */
export function editarLen(mm, s, big = false) {
  const v = num(mm);
  if (v === null) return '';
  const u = unidadCaptura(s, big);
  return fmt(desdeMm(v, u), DEC[u]);
}
