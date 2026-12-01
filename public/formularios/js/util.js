// Utilidades comunes

/** Convierte texto a número aceptando coma o punto decimal. Devuelve null si está vacío o no es número. */
export function num(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (s === '' || s === '-' || s === '.') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Formatea un número con coma decimal (estilo venezolano). */
export function fmt(n, dec = 1, minDec = 0) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '';
  const r = Math.round(n * 10 ** dec) / 10 ** dec;
  return r.toLocaleString('es-VE', { minimumFractionDigits: minDec, maximumFractionDigits: dec, useGrouping: false });
}

/** Agrupa dígitos de a tres con punto: «17823176» → «17.823.176». */
export function grupoMiles(dig) {
  return String(dig ?? '').replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Separa una cédula escrita de cualquier forma («v17823176», «V-17.823.176»…) en { pref, dig }. */
export function parseCedula(v) {
  const s = String(v ?? '').trim().toUpperCase();
  const m = s.match(/^([VE])/);
  return { pref: m ? m[1] : 'V', dig: s.replace(/\D/g, '').replace(/^0+/, '') };
}

/** Cédula venezolana con formato: «V-17.823.176» ('' si no tiene números). */
export function fmtCedula(v, pref) {
  const c = parseCedula(v);
  return c.dig ? `${pref || c.pref}-${grupoMiles(c.dig)}` : '';
}

/** Valor tal como lo escribió el usuario, con coma decimal. */
export function fmtRaw(v) {
  if (v === null || v === undefined) return '';
  const n = num(v);
  if (n === null) return String(v);
  return fmt(n, 3);
}

/** Progresiva en metros → «0+045» (con decimales si los tiene: «0+045,5»). */
export function fmtPK(m) {
  if (m === null || m === undefined || !Number.isFinite(m)) return '';
  const neg = m < 0;
  const a = Math.round(Math.abs(m) * 10) / 10;
  const km = Math.floor(a / 1000);
  const r = a - km * 1000;
  const ent = Math.floor(r + 1e-9);
  const dec = Math.round((r - ent) * 10);
  return `${neg ? '−' : ''}${km}+${String(ent).padStart(3, '0')}${dec ? ',' + dec : ''}`;
}

export function sum(arr) {
  return arr.reduce((a, b) => a + (b ?? 0), 0);
}

export function avg(arr) {
  const v = arr.filter((x) => x !== null && x !== undefined && Number.isFinite(x));
  return v.length ? sum(v) / v.length : null;
}

export function uid() {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${t}${r}`;
}

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function nowHM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** «HH:MM» → minutos del día (null si no es válido). */
export function hmToMin(hm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hm || ''));
  return m ? +m[1] * 60 + +m[2] : null;
}

/** minutos del día → «HH:MM» (admite más de 24 h: da la vuelta). */
export function minToHM(min) {
  if (min === null || min === undefined || !Number.isFinite(min)) return '';
  const t = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function nowMin() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

/** Duración en minutos → «3 h 50 min». */
export function durTxt(min) {
  if (min === null || min === undefined || !Number.isFinite(min)) return '';
  const t = Math.max(0, Math.round(min));
  const h = Math.floor(t / 60);
  const m = t % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

/** 2026-11-29 -> 29-11-2026 */
export function fechaVE(iso) {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso;
}

export function fechaHoraVE(ts) {
  const d = new Date(ts);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function debounce(fn, ms) {
  let t;
  const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  d.flush = (...a) => { clearTimeout(t); fn(...a); };
  return d;
}

/** Nombre de archivo seguro */
/** Nombre base común de los archivos de un informe (PDF y respaldo) en todos los formularios:
 *  «<N° de informe>_<identificador>», p. ej. MB-2026-001_P-2101A o AC-2026-004_MH-12_hacia_MH-13. */
export function nombreInforme(numero, partes, defecto) {
  return safeName([numero || defecto, ...(partes || [])].filter(Boolean).join('_')) || defecto;
}

export function safeName(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

/** Lee una clave con puntos: get(d, 'gases.o2') */
export function getPath(o, k) {
  return String(k).split('.').reduce((a, p) => (a == null ? undefined : a[p]), o);
}

/** Escribe una clave con puntos, creando los objetos intermedios. */
export function setPath(o, k, v) {
  const ps = String(k).split('.');
  let a = o;
  for (let i = 0; i < ps.length - 1; i++) {
    if (a[ps[i]] === null || typeof a[ps[i]] !== 'object') a[ps[i]] = {};
    a = a[ps[i]];
  }
  a[ps[ps.length - 1]] = v;
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Comparte un archivo con la hoja de compartir del teléfono; si no se puede, lo descarga. */
export async function shareOrDownload(blob, filename, type, toast) {
  const file = new File([blob], filename, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (err) {
      if (err.name === 'AbortError') return 'cancel';
    }
  } else if (toast) {
    toast('Este navegador no permite compartir archivos; se descargó', 3500);
  }
  download(blob, filename);
  return 'downloaded';
}

/** Lee una progresiva o abscisa escrita como «0+480», «480» o «480,5» → metros. */
export function parsePK(v) {
  const t = String(v ?? '').trim();
  const m = /^(\d+)\s*\+\s*(\d+(?:[.,]\d+)?)$/.exec(t);
  if (m) return +m[1] * 1000 + num(m[2]);
  return num(t);
}
