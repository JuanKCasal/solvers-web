// Mantenimiento de bombas · catálogos, criterios por perfil normativo y cálculos (sin interfaz).
// Ver docs/formularios/mantenimiento-bombas-propuesta.md (§3.5, §3.6, §5) y la maqueta.
// Longitudes: se guardan en mm (texto con coma, «0,95»); se escriben en la unidad principal (js/unidades.js).
// Criterio resuelto = { min, max, maxExcl, fuente } en mm (o en la unidad de la medición si no es longitud).
import { num, fmt } from '../../util.js';
import { fmtLen } from '../../unidades.js';

export const DATA_V = 1;

export const TIPOS = [{ v: 'ch', l: 'Centrífuga horizontal' }, { v: 'vt', l: 'Vertical tipo turbina' }, { v: 'sum', l: 'Sumergible' }];
export const tipoTxt = (v) => (TIPOS.find((x) => x.v === v) || {}).l || '';
export const API_TIPOS = {
  ch: ['OH1', 'OH2', 'OH3', 'OH4', 'OH5', 'OH6', 'BB1', 'BB2', 'BB3', 'BB4', 'BB5', 'No API'],
  vt: ['VS1', 'VS2', 'VS3', 'VS4', 'VS5', 'VS6', 'VS7', 'No API'],
  sum: ['No API']
};

export const PERFILES = [
  { v: 'api', l: 'API (petróleo)', normas: 'API 610 / ISO 13709, API RP 697, API RP 686, API 682, PDVSA GA-201' },
  { v: 'ind', l: 'Industria general', normas: 'ASME B73.1, ISO 5199, ANSI/HI 9.6.4, ISO 10816-7' },
  { v: 'agua', l: 'Agua', normas: 'Normas del Hydraulic Institute (ANSI/HI 9.6.4), ISO 10816-7' },
  { v: 'jet', l: 'Jet A-1', normas: 'API 610, API 682, EI 1540, JIG 2 (confirmar la especificación del cliente)' },
  { v: 'oem', l: 'Fabricante', normas: 'Manual del fabricante (criterios cargados a mano)' }
];
export const perfilDe = (v) => PERFILES.find((p) => p.v === v) || PERFILES[0];

export const ROLES_BOMBA = ['Supervisor', 'Mecánico', 'Ayudante', 'Inspector END', 'Electricista', 'Tornero'];
export const TIPOS_INSTR_BOMBA = [
  'Micrómetro de exteriores', 'Micrómetro de interiores / alexómetro', 'Comparador de carátula', 'Calibre / vernier', 'Galgas',
  'Alineador láser', 'Termómetro infrarrojo', 'Megóhmetro', 'Torquímetro', 'Manómetro', 'Tacómetro'
];
export const SINTOMAS = ['Fuga de sello', 'Vibración', 'Ruido', 'Temperatura', 'Bajo caudal / presión', 'Se trabó', 'Consumo alto'];
export const TRABAJOS = ['Preventivo', 'Correctivo', 'Por condición', 'Reacondicionamiento general'];
export const CAUSAS = [
  'Desalineación', 'Desbalance', 'Cavitación / NPSH insuficiente', 'Operación fuera del BEP', 'Falla de lubricación',
  'Falla del sello o de su plan', 'Tensión de tuberías', 'Pata coja / base', 'Rodamiento mal montado', 'Corrosión / erosión',
  'Sólidos', 'Desgaste normal'
];
export const ESTADO_FINAL = ['Apto', 'Apto con observaciones', 'No apto'];

/* ---------------------------- Utilidades ---------------------------- */

const nums = (arr) => (arr || []).map(num).filter((x) => x !== null);
const mx = (a) => (a.length ? Math.max(...a) : null);
const mn = (a) => (a.length ? Math.min(...a) : null);

export function cumple(v, c) {
  if (v === null || v === undefined || !c || c.pend) return null;
  if (c.min !== undefined && c.min !== null && v < c.min - 1e-9) return false;
  if (c.max !== undefined && c.max !== null && (c.maxExcl ? v >= c.max - 1e-9 : v > c.max + 1e-9)) return false;
  return true;
}

/* ---------------------------- Ajustes ISO 286 (eje y alojamiento) ---------------------------- */
// Desviaciones en µm por rango de Ø (mm): [hasta, inferior, superior]. Verificar contra ISO 286-2 si hay duda.
export const AJUSTES = {
  k5: [[18, 1, 9], [30, 2, 11], [50, 2, 13], [80, 2, 15], [120, 3, 18], [180, 3, 21], [250, 4, 24]],
  j5: [[18, -3, 5], [30, -4, 5], [50, -5, 6], [80, -7, 6], [120, -9, 6], [180, -11, 7], [250, -13, 7]],
  m5: [[18, 7, 15], [30, 8, 17], [50, 9, 20], [80, 11, 24], [120, 13, 28], [180, 15, 33], [250, 17, 37]],
  H6: [[18, 0, 11], [30, 0, 13], [50, 0, 16], [80, 0, 19], [120, 0, 22], [180, 0, 25], [250, 0, 29], [315, 0, 32], [400, 0, 36]],
  J6: [[18, -5, 6], [30, -5, 8], [50, -6, 10], [80, -6, 13], [120, -6, 16], [180, -7, 18], [250, -7, 22], [315, -7, 25]],
  H7: [[18, 0, 18], [30, 0, 21], [50, 0, 25], [80, 0, 30], [120, 0, 35], [180, 0, 40], [250, 0, 46], [315, 0, 52], [400, 0, 57]]
};
export const AJ_EJE = ['k5', 'j5', 'm5'];
export const AJ_ALOJ = ['H6', 'J6', 'H7'];

/** Rango absoluto (mm) del Ø nominal con el ajuste dado, o null. */
export function critAjuste(nom, aj) {
  const t = AJUSTES[aj];
  if (!t || nom === null || nom === undefined || nom <= 10) return null;
  const r = t.find((x) => nom <= x[0]);
  if (!r) return null;
  return { min: nom + r[1] / 1000, max: nom + r[2] / 1000, aj };
}

/* ---------------------------- Mediciones (catálogo) ---------------------------- */
// kind: anillo (Ø carcasa ×3 y Ø impulsor ×3 → holgura) · valor (una longitud) · perp (valor y Ø del alojamiento)
//       asiento (Ø a 0° y 90° contra un ajuste ISO) · holgura2 (Ø interior − Ø eje) · tirEje (del levantamiento
//       del eje si no se escribe) · num (otra unidad) · fases (3 resistencias → desequilibrio %)
// Las filas que se muestran dependen del tipo de bomba (tipos). Pregunta abierta al papá de Juan: qué filas usa siempre.
export const MED = [
  { key: 'anilloDel', grupo: 'Anillos de desgaste', label: 'Anillo delantero (succión)', kind: 'anillo', tipos: ['ch', 'vt', 'sum'] },
  { key: 'anilloTras', grupo: 'Anillos de desgaste', label: 'Anillo trasero', kind: 'anillo', tipos: ['ch'] },
  { key: 'juegoAxial', grupo: 'Rotor y caja de sello', label: 'Juego axial del rotor', sub: 'rodamientos montados', kind: 'valor', tipos: ['ch', 'sum'] },
  { key: 'radial', grupo: 'Rotor y caja de sello', label: 'Movimiento radial del eje', sub: 'levantando el extremo del acople', kind: 'valor', tipos: ['ch'] },
  { key: 'tirSello', grupo: 'Rotor y caja de sello', label: 'TIR en la zona del sello', kind: 'tirEje', fn: ['sello'], tipos: ['ch', 'vt'] },
  { key: 'tirAcople', grupo: 'Rotor y caja de sello', label: 'TIR en el extremo del acople', kind: 'tirEje', fn: ['acople'], tipos: ['ch'] },
  { key: 'perpCaja', grupo: 'Rotor y caja de sello', label: 'Perpendicularidad de la cara de la caja de sello', kind: 'perp', tipos: ['ch'] },
  { key: 'concCaja', grupo: 'Rotor y caja de sello', label: 'Concentricidad del alojamiento del sello', kind: 'valor', tipos: ['ch'] },
  { key: 'asLA', grupo: 'Asientos de rodamientos', label: 'Asiento LA en el eje', kind: 'asiento', lado: 'eje', tipos: ['ch'] },
  { key: 'asLOA', grupo: 'Asientos de rodamientos', label: 'Asiento LOA en el eje', kind: 'asiento', lado: 'eje', tipos: ['ch'] },
  { key: 'alLA', grupo: 'Asientos de rodamientos', label: 'Alojamiento LA en la caja', kind: 'asiento', lado: 'aloj', tipos: ['ch'] },
  { key: 'alLOA', grupo: 'Asientos de rodamientos', label: 'Alojamiento LOA en la caja', kind: 'asiento', lado: 'aloj', tipos: ['ch'] },
  { key: 'impDiam', grupo: 'Impulsor', label: 'Ø exterior del impulsor', sub: 'comparar con el de placa', kind: 'valor', big: true, tipos: ['ch', 'vt', 'sum'] },
  { key: 'tirImp', grupo: 'Impulsor', label: 'TIR en el asiento del impulsor', kind: 'tirEje', fn: ['impulsor'], tipos: ['ch'] },
  { key: 'frontal', grupo: 'Impulsor', label: 'Holgura frontal impulsor–carcasa', sub: 'impulsor abierto o semiabierto', kind: 'valor', tipos: ['ch', 'sum'] },
  { key: 'garganta', grupo: 'Impulsor', label: 'Buje de garganta', sub: 'holgura diametral', kind: 'holgura2', tipos: ['ch'] },
  { key: 'bujTazon', grupo: 'Bujes y eje de línea', label: 'Bujes de tazón', sub: 'holgura diametral (el mayor)', kind: 'holgura2', tipos: ['vt'] },
  { key: 'bujLinea', grupo: 'Bujes y eje de línea', label: 'Bujes de línea', sub: 'holgura diametral (el mayor)', kind: 'holgura2', tipos: ['vt'] },
  { key: 'rectLinea', grupo: 'Bujes y eje de línea', label: 'Descentramiento del eje de línea', sub: 'el mayor, por tramo', kind: 'valor', tipos: ['vt'] },
  { key: 'levante', grupo: 'Bujes y eje de línea', label: 'Levante (ajuste lateral) del impulsor', kind: 'valor', big: true, tipos: ['vt'] },
  { key: 'motorJuego', grupo: 'Motor vertical', label: 'Juego axial del motor', kind: 'valor', tipos: ['vt'] },
  { key: 'motorTir', grupo: 'Motor vertical', label: 'Descentramiento del eje del motor', sub: 'girando libre', kind: 'valor', tipos: ['vt'] },
  { key: 'aislamiento', grupo: 'Motor sumergible', label: 'Resistencia de aislamiento a tierra', sub: 'megóhmetro', kind: 'num', unit: 'MΩ', tipos: ['sum'] },
  { key: 'devanados', grupo: 'Motor sumergible', label: 'Resistencia de devanados por fase', sub: 'desequilibrio entre fases', kind: 'fases', unit: '%', tipos: ['sum'] }
];
export const medDe = (key) => MED.find((m) => m.key === key);
export const medsDe = (tipo) => MED.filter((m) => m.tipos.includes(tipo || 'ch'));

/* ---------------------------- Criterios por perfil ---------------------------- */
// Valores por defecto de la propuesta §5 (Juan y su papá deben confirmar los marcados «verificar»).
// Se editan en ⚙ (forms.bomba.criterios.<perfil>); un informe puede reemplazar uno con el del fabricante.
const CRIT_API = {
  anilloDel: { tabla: true, factor: '2', fuente: 'API 610 (mín.) · cambio al doble: H. Bloch' },
  juegoAxial: { max: '0,13', fuente: 'Chesterton / John Crane' },
  tirEje: { max: '0,025', fuente: 'API 610 (OH) · verificar' },
  tirSello: { max: '0,05', fuente: 'John Crane IOM 588' },
  tirAcople: { max: '0,025', fuente: 'API 610 · verificar' },
  perpCaja: { porMm: '0,001', fuente: 'John Crane IOM 588 (0,001"/" de Ø)' },
  concCaja: { max: '0,15', fuente: 'John Crane IOM 588' },
  asLA: { ajuste: 'k5', fuente: 'ISO 286 · H. Bloch' },
  alLA: { ajuste: 'H6', fuente: 'ISO 286 · H. Bloch' },
  rectLinea: { max: '0,04', fuente: 'API 610 (VS: 0,04 mm por m) · verificar' },
  motorJuego: { max: '0,125', fuente: 'API 610 (accionador vertical)' },
  motorTir: { max: '0,025', fuente: 'API 610 (accionador vertical)' },
  aislamiento: { min: '5', fuente: 'IEEE 43' },
  pataCoja: { max: '0,05', fuente: 'API RP 686' },
  tension: { max: '0,05', fuente: 'ANSI/ASA S2.75' }
};
const copia = (o) => JSON.parse(JSON.stringify(o));
// Versión de la tabla de criterios: los ajustes guardados con una versión anterior no tienen las filas nuevas
// (CRIT_DESDE) y para esas usan el valor de fábrica hasta que se guarde ⚙ de nuevo.
export const CRIT_V = 2;
const CRIT_DESDE = { pataCoja: 2, tension: 2 };
export const CRITERIOS_FABRICA = {
  api: { ...copia(CRIT_API), _v: CRIT_V },
  ind: { ...copia(CRIT_API), _v: CRIT_V },
  agua: { ...copia(CRIT_API), _v: CRIT_V },
  jet: { ...copia(CRIT_API), tirAcople: { max: '0,025', fuente: 'UFGS 33 52 43.23 (combustible de aviación)' }, _v: CRIT_V },
  oem: { _v: CRIT_V }
};
/** Filas del editor de criterios (⚙). t: tipo de valor. */
export const CRIT_FILAS = [
  { key: 'anilloDel', l: 'Anillos de desgaste (tabla de holguras × factor de cambio)', t: 'tabla' },
  { key: 'juegoAxial', l: 'Juego axial del rotor', t: 'max' },
  { key: 'tirEje', l: 'TIR del eje (estaciones)', t: 'max' },
  { key: 'tirSello', l: 'TIR en la zona del sello', t: 'max' },
  { key: 'tirAcople', l: 'TIR en el extremo del acople', t: 'max' },
  { key: 'perpCaja', l: 'Cara de la caja de sello (mm por mm de Ø)', t: 'porMm' },
  { key: 'concCaja', l: 'Concentricidad del alojamiento del sello', t: 'max' },
  { key: 'asLA', l: 'Asientos de rodamientos en el eje', t: 'ajuste', opts: AJ_EJE },
  { key: 'alLA', l: 'Alojamientos de rodamientos', t: 'ajuste', opts: AJ_ALOJ },
  { key: 'rectLinea', l: 'Eje de línea (vertical)', t: 'max' },
  { key: 'motorJuego', l: 'Juego axial del motor vertical', t: 'max' },
  { key: 'motorTir', l: 'Descentramiento del motor vertical', t: 'max' },
  { key: 'aislamiento', l: 'Aislamiento del motor sumergible', t: 'min', unit: 'MΩ' },
  { key: 'pataCoja', l: 'Pata coja (por pata)', t: 'max' },
  { key: 'tension', l: 'Tensión de tuberías (movimiento del eje al soltar o apretar bridas)', t: 'max' }
];
// Mediciones que usan el criterio de otra fila (trasero = delantero, LOA = LA)
const ALIAS = { anilloTras: 'anilloDel', asLOA: 'asLA', alLOA: 'alLA' };

export const perfilInforme = (d, s) => d.perfil || (s.forms.bomba || {}).perfil || 'api';

/** Criterio del perfil del informe (sin el reemplazo del fabricante), tal como está en ⚙. */
export function critPerfil(key, d, s) {
  const B = s.forms.bomba || {};
  const perfil = perfilInforme(d, s);
  const tabla = (B.criterios && B.criterios[perfil]) || CRITERIOS_FABRICA[perfil] || {};
  const k = ALIAS[key] || key;
  if (!(k in tabla) && (tabla._v || 1) < (CRIT_DESDE[k] || 1)) return (CRITERIOS_FABRICA[perfil] || {})[k] || null;
  return tabla[k] || null;
}

/** Holgura mínima de anillos (mm) según el Ø del elemento giratorio y la tabla de ⚙. */
export function holguraMin(dImp, s) {
  const t = ((s.forms.bomba || {}).holguras || [])
    .map((r) => ({ d: num(r.desde), h: num(r.holgura) })).filter((r) => r.d !== null && r.h !== null).sort((a, b) => a.d - b.d);
  if (!t.length || dImp === null) return null;
  let h = t[0].h;
  for (const r of t) if (dImp >= r.d) h = r.h;
  return h;
}

/** Criterio del perfil resuelto a { min, max, maxExcl, fuente } con los datos de la medición (m = valores). */
export function critBase(key, d, s, m = {}) {
  const c = critPerfil(key, d, s);
  if (!c) return null;
  const out = { fuente: c.fuente || '' };
  if (c.tabla) {
    if (m.dImp === null || m.dImp === undefined) return { ...out, pend: 'Falta el Ø del cuello del impulsor' };
    const h = holguraMin(m.dImp, s);
    if (h === null) return null;
    out.min = h;
    const f = num(c.factor);
    if (f) { out.max = h * f; out.maxExcl = true; out.factor = f; }
    out.dImp = m.dImp;
    return out;
  }
  if (c.porMm) {
    if (m.dAloj === null || m.dAloj === undefined) return { ...out, pend: 'Falta el Ø del alojamiento' };
    out.max = num(c.porMm) * m.dAloj;
    return out;
  }
  if (c.ajuste) {
    const aj = m.ajuste || c.ajuste;
    if (m.nom === null || m.nom === undefined) return { ...out, pend: 'Falta el Ø nominal', ajuste: aj };
    const r = critAjuste(m.nom, aj);
    return r ? { ...out, ...r, fuente: aj === c.ajuste ? out.fuente : 'ISO 286' } : null;
  }
  if (num(c.min) !== null) out.min = num(c.min);
  if (num(c.max) !== null) out.max = num(c.max);
  return out.min !== undefined || out.max !== undefined ? out : null;
}

/* ---------------------------- Eje por estaciones ---------------------------- */

export const FUNCIONES = [
  { v: 'acople', l: 'Acople', fill: '#e9eef7' }, { v: 'rodamiento', l: 'Rodamiento', fill: '#cfdcf2' },
  { v: 'sello', l: 'Sello / camisa', fill: '#fde9cf' }, { v: 'impulsor', l: 'Impulsor', fill: '#e9eef7' },
  { v: 'rosca', l: 'Rosca', fill: '#f4f6f9' }, { v: 'hombro', l: 'Hombro', fill: '#e9eef7' }, { v: 'tramo', l: 'Tramo', fill: '#f4f6f9' }
];
export const funcionDe = (v) => FUNCIONES.find((f) => f.v === v) || FUNCIONES[6];
export const ESTADO_SUP = ['Bueno', 'Rayado', 'Picado', 'Desgaste por empaquetadura', 'Corrosión'];
export const letra = (i) => (i < 26 ? String.fromCharCode(65 + i) : 'Z' + (i - 25));

/** Criterio de TIR de una estación según su función (sello → zona del sello; rosca y hombro → sin criterio). */
export function critTirEst(e, d, s) {
  if (e.funcion === 'rosca' || e.funcion === 'hombro') return null;
  return critBase(e.funcion === 'sello' ? 'tirSello' : 'tirEje', d, s);
}

/** Cálculos de una estación: Ø mínimo, ovalidad, conicidad, desgaste y si está fuera de criterio. */
export function estStats(e, d, s) {
  const p = (e.p || []).filter((x) => x && (num(x.a0) !== null || num(x.a90) !== null));
  const all = nums(p.flatMap((x) => [x.a0, x.a90]));
  const ovs = p.map((x) => (num(x.a0) !== null && num(x.a90) !== null ? Math.abs(num(x.a0) - num(x.a90)) : null)).filter((x) => x !== null);
  const prom = p.map((x) => { const a = nums([x.a0, x.a90]); return a.length ? a.reduce((q, w) => q + w, 0) / a.length : null; });
  const nom = num(e.nom);
  const dmin = mn(all);
  const st = {
    dmin, dmax: mx(all), oval: mx(ovs),
    conic: prom.length > 1 && prom[0] !== null && prom[1] !== null ? Math.abs(prom[0] - prom[1]) : null,
    desg: nom !== null && dmin !== null ? nom - dmin : null,
    tir: num(e.tir), tirDej: num(e.tirDej), crit: critTirEst(e, d, s), ajuste: null, out: false, outDej: false, motivos: []
  };
  if (st.crit && cumple(st.tir, st.crit) === false) { st.out = true; st.motivos.push('TIR'); }
  if (st.crit && cumple(st.tirDej, st.crit) === false) st.outDej = true;
  if (e.funcion === 'rodamiento' && nom !== null) {
    const aj = critAjuste(nom, e.ajuste || 'k5');
    if (aj) {
      st.ajuste = { ...aj, fuente: 'ISO 286' };
      if (all.some((x) => cumple(x, aj) === false)) { st.out = true; st.motivos.push(`Ø fuera de ${aj.aj}`); }
    }
  }
  return st;
}

export function ejeStats(d, s) {
  const est = (d.eje && d.eje.est) || [];
  const rows = est.map((e, i) => ({ e, i, L: letra(i), st: estStats(e, d, s) }));
  const suma = est.reduce((a, e) => a + (num(e.L) || 0), 0);
  return { rows, suma, out: rows.filter((r) => r.st.out).length, n: rows.length };
}

/* ---------------------------- Evaluación de mediciones ---------------------------- */

/** Valor calculado de una medición en una etapa ('enc' | 'dej') y los datos que alimentan el criterio. */
export function valorMed(m, x, etapa, d) {
  const e = (x && x[etapa]) || {};
  switch (m.kind) {
    case 'anillo': {
      const c = mx(nums(e.c));
      const i = mn(nums(e.i));
      return { v: c !== null && i !== null ? c - i : null, dImp: i, det: c !== null && i !== null ? { c, i } : null };
    }
    case 'perp': return { v: num(e.v), dAloj: num(x && x.dAloj) };
    case 'asiento': {
      const a = nums([e.a0, e.a90]);
      return { v: mn(a), vMax: mx(a), oval: a.length === 2 ? Math.abs(a[0] - a[1]) : null, nom: num(x && x.nom), ajuste: x && x.ajuste, all: a };
    }
    case 'holgura2': {
      const c = num(e.c);
      const ej = num(e.e);
      return { v: c !== null && ej !== null ? c - ej : null };
    }
    case 'tirEje': {
      if (num(e.v) !== null) return { v: num(e.v) };
      const est = ((d.eje && d.eje.est) || []).map((q, i) => ({ q, i })).filter(({ q }) => m.fn.includes(q.funcion));
      const vals = est.map(({ q, i }) => ({ v: num(etapa === 'dej' ? q.tirDej : q.tir), L: letra(i) })).filter((y) => y.v !== null);
      if (!vals.length) return { v: null };
      const top = vals.reduce((a, b) => (b.v > a.v ? b : a));
      return { v: top.v, deEje: top.L };
    }
    case 'fases': {
      const r = nums([e.r1, e.r2, e.r3]);
      if (r.length < 2) return { v: null };
      const avg = r.reduce((a, b) => a + b, 0) / r.length;
      return { v: avg ? ((Math.max(...r) - Math.min(...r)) / avg) * 100 : null, r };
    }
    default: return { v: num(e.v) };
  }
}

/** Criterio que se usa: el del fabricante cargado en el informe (si se reemplazó) o el del perfil. */
export function critMed(m, x, val, d, s) {
  const o = x && x.crit;
  if (o && (num(o.min) !== null || num(o.max) !== null)) {
    const c = { fuente: o.fuente || 'Fabricante', fab: true };
    if (num(o.min) !== null) c.min = num(o.min);
    if (num(o.max) !== null) c.max = num(o.max);
    return c;
  }
  return critBase(m.key, d, s, val);
}

/** Evaluación completa: valores encontrado/dejado, criterio y resultado de cada etapa. */
export function evalMed(m, d, s) {
  const x = (d.med || {})[m.key] || {};
  const enc = valorMed(m, x, 'enc', d);
  const dej = valorMed(m, x, 'dej', d);
  const base = m.kind === 'anillo' && enc.dImp === null ? dej : enc;
  const c = critMed(m, x, base, d, s);
  const res = (val) => {
    if (m.kind === 'asiento' && val.all && val.all.length) return val.all.every((q) => cumple(q, c) !== false) ? cumple(val.v, c) : false;
    return cumple(val.v, c);
  };
  return { m, x, enc, dej, c, rEnc: res(enc), rDej: res(dej), ant: null };
}

export function medStats(d, s) {
  const rows = medsDe(d.bomba && d.bomba.tipo).map((m) => evalMed(m, d, s));
  return {
    rows,
    n: rows.filter((r) => r.enc.v !== null).length,
    nDej: rows.filter((r) => r.dej.v !== null).length,
    out: rows.filter((r) => r.rEnc === false).length,
    outDej: rows.filter((r) => r.rDej === false).length
  };
}

/* ---------------------------- Sitio y desmontaje (propuesta §3.2) ---------------------------- */
// d.sitio = { fecha, resp, op: { no, pSuc, pDes, caudal, iR, iS, iT, tLA, tLOA, obs[], nota },
//             pc: { b: [P1..P4], m: [P1..P4] } (mm), ten: { suc, des } (mm),
//             alin: { metodo, vp, va, hp, ha } (paralela en mm, angular en mm/m = milésimas por pulgada),
//             base, lechada, pernos, obs, fotos[] }
// Las mismas verificaciones se repiten «dejado» en Montaje y alineación (montaStats, montaje.js).

export const OBS_OPERANDO = ['Fuga de sello', 'Fuga de aceite', 'Ruido', 'Cavitación', 'Vibración perceptible', 'Calentamiento', 'Plan de sello con falla'];
export const METODOS_ALIN = ['Láser', 'Comparadores (inverso)', 'Borde y cara'];
export const PATAS = ['P1', 'P2', 'P3', 'P4'];
export const ALIN_FILAS = [
  { k: 'vp', l: 'Vertical · paralela', tipo: 'par' }, { k: 'va', l: 'Vertical · angular', tipo: 'ang' },
  { k: 'hp', l: 'Horizontal · paralela', tipo: 'par' }, { k: 'ha', l: 'Horizontal · angular', tipo: 'ang' }
];
// Tolerancias «aceptables» de alineación según rpm (DOE, «Importance of motor shaft alignment», tabla 1). Editables en ⚙.
export const TOL_ALIN = [{ rpm: '1200', par: '0,051', ang: '0,8' }, { rpm: '1800', par: '0,038', ang: '0,5' }, { rpm: '3600', par: '0,019', ang: '0,3' }];
export const FUENTE_ALIN = 'DOE «Importance of motor shaft alignment», tabla 1 (aceptable)';

/** Tolerancia de alineación para las rpm: la fila con las menores rpm que igualen o superen las del equipo. */
export function tolAlin(rpm, s) {
  const B = s.forms.bomba || {};
  const t = (Array.isArray(B.tolAlin) && B.tolAlin.length ? B.tolAlin : TOL_ALIN)
    .map((r) => ({ rpm: num(r.rpm), par: num(r.par), ang: num(r.ang) })).filter((r) => r.rpm !== null).sort((a, b) => a.rpm - b.rpm);
  const fuente = String(B.fuenteAlin ?? FUENTE_ALIN).trim() || FUENTE_ALIN;
  if (!t.length) return null;
  if (rpm === null || rpm === undefined) return { pend: 'Faltan las rpm en «Bomba»', fuente };
  const r = t.find((x) => rpm <= x.rpm + 1e-9) || t[t.length - 1];
  return { rpm, fila: r.rpm, par: r.par, ang: r.ang, mayor: rpm > t[t.length - 1].rpm, fuente };
}

/** Evaluación del paso «Sitio»: pata coja por pata, tensión de tuberías y alineación encontrada. */
export function sitioStats(d, s) {
  const S = d.sitio || {};
  const cPC = critBase('pataCoja', d, s);
  const cTen = critBase('tension', d, s);
  const ev = (v, c) => ({ v, r: cumple(v === null ? null : Math.abs(v), c) });
  const pc = {};
  ['b', 'm'].forEach((g) => { pc[g] = PATAS.map((_, i) => ev(num(((S.pc || {})[g] || [])[i]), cPC)); });
  const ten = { suc: ev(num((S.ten || {}).suc), cTen), des: ev(num((S.ten || {}).des), cTen) };
  const A = S.alin || {};
  const tol = tolAlin(num((d.bomba || {}).rpm), s);
  const alin = {};
  ALIN_FILAS.forEach((f) => {
    const v = num(A[f.k]);
    const lim = tol && !tol.pend ? tol[f.tipo] : null;
    alin[f.k] = { v, r: lim !== null && lim !== undefined ? cumple(v === null ? null : Math.abs(v), { max: lim }) : null };
  });
  const todos = [...pc.b, ...pc.m, ten.suc, ten.des, ...Object.values(alin)];
  const grupo = (arr) => (arr.some((x) => x.r === false) ? false : arr.some((x) => x.r === true) ? true : null);
  return {
    pc, ten, alin, cPC, cTen, tol,
    rPC: grupo([...pc.b, ...pc.m]), rTen: grupo([ten.suc, ten.des]), rAlin: grupo(Object.values(alin)),
    n: todos.filter((x) => x.v !== null).length,
    out: todos.filter((x) => x.r === false).length,
    aplica: !!(d.alcance && d.alcance.desmonta)
  };
}

/* ---------------------------- Recepción en taller (propuesta §3.3) ---------------------------- */
// d.recep = { fecha, hora, entrego, transporte, conjunto, estado[], faltantes, gira, ruido, axial, radial (mm),
//             aceite[], muestra, obs, fotos[] } · cada foto { id, w, h, cap, req } (req = foto obligatoria que cubre).

export const CONJUNTOS = ['Bomba sola', 'Con motor', 'Con motor y base', 'Solo rotor'];
export const ESTADO_LLEGADA = ['Bridas tapadas', 'Placa presente', 'Faltan piezas', 'Piezas sueltas', 'Daño de transporte', 'Pintura deteriorada'];
export const GIRO_LIBRE = ['Sí', 'Con dificultad', 'Trabada'];
export const ACEITE = ['Nivel normal', 'Nivel bajo', 'Sin aceite', 'Oscuro', 'Con agua / lechoso', 'Partículas metálicas', 'Lubricada con grasa'];
// Fotos obligatorias de recepción (propuesta §3.3). Editables en ⚙ (forms.bomba.fotosRecep).
export const FOTOS_RECEP = ['Frente', 'Atrás', 'Lado izquierdo', 'Lado derecho', 'Placa', 'Bridas', 'Zona de sello', 'Acople'];

export function fotosRecepReq(s) {
  const L = (s.forms.bomba || {}).fotosRecep;
  return (Array.isArray(L) ? L : FOTOS_RECEP).map((x) => String(x).trim()).filter(Boolean);
}

/** Recepción: juego axial «tal como llega» contra el criterio del juego axial del perfil y fotos obligatorias. */
export function recepStats(d, s) {
  const R = d.recep || {};
  const cAx = critBase('juegoAxial', d, s);
  const ax = num(R.axial);
  const fotos = Array.isArray(R.fotos) ? R.fotos : [];
  const req = fotosRecepReq(s).map((l) => ({ l, ok: fotos.some((f) => f.req === l) }));
  const rAx = cumple(ax, cAx);
  return {
    ax, rad: num(R.radial), cAx, rAx, req,
    nReq: req.length, okReq: req.filter((x) => x.ok).length,
    out: rAx === false ? 1 : 0,
    n: [R.conjunto, R.gira, ax, R.entrego].filter((x) => x !== undefined && x !== null && x !== '').length + fotos.length
  };
}

/* ---------------------------- Desarme e inspección visual (propuesta §3.4) ---------------------------- */
// d.desarme = { fecha, resp, marcas, comp: [{ id, nombre, estado, danos[], marca, ubic, obs, fotos[] }], obs, fotos[] }
// La lista de componentes sale del tipo de bomba (⚙: compCh, compVt, compSum) y se puede editar en cada informe.

export const ESTADOS_COMP = ['Bueno', 'Desgaste normal', 'Dañado', 'Reemplazar'];
export const estadoCls = (e) => (e === 'Bueno' ? 'lv0' : e === 'Dañado' ? 'lv1' : e === 'Reemplazar' ? 'lv2' : '');
export const DANOS = [
  'Desgaste', 'Rozamiento', 'Corrosión', 'Erosión', 'Cavitación', 'Picaduras', 'Fisura', 'Deformación', 'Depósitos / incrustación',
  'Decoloración por temperatura', 'Ataque químico', 'Falla de soldadura', 'Rosca dañada'
];
export const DANOS_ROD = ['Picadura', 'Desconchado', 'Falso brinelado', 'Corrosión', 'Sobrecalentamiento', 'Contaminación', 'Patinaje', 'Giro en el asiento'];
export const esRodamiento = (nombre) => /rodamiento/i.test(String(nombre || ''));
export const COMPONENTES = {
  ch: [
    'Carcasa / voluta', 'Tapa de la carcasa', 'Impulsor', 'Anillo de carcasa delantero', 'Anillo de carcasa trasero',
    'Anillo del impulsor delantero', 'Anillo del impulsor trasero', 'Eje', 'Camisa del eje', 'Tuerca del impulsor', 'Chavetas',
    'Sello mecánico / empaquetadura', 'Buje de garganta', 'Rodamiento LA', 'Rodamiento LOA', 'Caja de rodamientos',
    'Sellos de aceite / laberintos', 'Deflectores', 'Anillo de aceite', 'Acople', 'Juntas', 'Pernos y espárragos'
  ],
  vt: [
    'Cabezal de descarga', 'Columna', 'Eje de línea', 'Acoples del eje de línea', 'Bujes de línea', 'Tazones', 'Impulsores',
    'Bujes de tazón', 'Anillos de desgaste', 'Campana de succión / colador', 'Eje de la bomba', 'Sello mecánico / empaquetadura',
    'Tuerca de ajuste / collar de empuje', 'Acople del motor', 'Juntas', 'Pernos y espárragos'
  ],
  sum: [
    'Motor', 'Cable de potencia', 'Sello mecánico superior', 'Sello mecánico inferior', 'Cámara de aceite', 'Impulsor',
    'Anillo de desgaste', 'Voluta / carcasa', 'Eje', 'Rodamiento superior', 'Rodamiento inferior', 'Rejilla / colador de succión',
    'Juntas y o-rings', 'Pernos'
  ]
};
export const COMP_KEY = { ch: 'compCh', vt: 'compVt', sum: 'compSum' };

/** Lista de componentes del tipo de bomba según ⚙ (o la de fábrica). */
export function componentesDe(tipo, s) {
  const t = COMP_KEY[tipo] ? tipo : 'ch';
  const L = (s.forms.bomba || {})[COMP_KEY[t]];
  return (Array.isArray(L) ? L : COMPONENTES[t]).map((x) => String(x).trim()).filter(Boolean);
}

export function desStats(d) {
  const D = d.desarme || {};
  const comp = Array.isArray(D.comp) ? D.comp : [];
  const cnt = (e) => comp.filter((c) => c.estado === e).length;
  return {
    comp, n: comp.length, insp: comp.filter((c) => c.estado).length,
    bueno: cnt('Bueno'), normal: cnt('Desgaste normal'), danado: cnt('Dañado'), reemplazar: cnt('Reemplazar')
  };
}

/* ---------------------------- Ensayos no destructivos (propuesta §3.7) ---------------------------- */
// d.end = { fecha, resp, ens: [{ id, pieza, metodo, zona, res, det, reporte, insp, nivel, fotos[], obs }], obs }
// Un ensayo «Rechazable» cuenta como fuera de criterio y pasa solo al Diagnóstico.

export const METODOS_END = [
  { v: 'VT', l: 'Visual' }, { v: 'PT', l: 'Líquidos penetrantes' }, { v: 'MT', l: 'Partículas magnéticas' },
  { v: 'UT', l: 'Ultrasonido' }, { v: 'Dureza', l: 'Dureza' }
];
export const metodoTxt = (v) => (METODOS_END.find((x) => x.v === v) || {}).l || v || '';
export const RES_END = ['Sin indicaciones', 'Aceptable', 'Rechazable'];
export const resEndCls = (r) => (r === RES_END[0] ? 'lv0' : r === RES_END[1] ? 'lv1' : r === RES_END[2] ? 'lv2' : '');
export const NIVELES_END = ['I', 'II', 'III'];
// Piezas típicas (propuesta §3.7): botón rápido con la zona sugerida.
export const PIEZAS_END = [
  { pieza: 'Eje', zona: 'Chaveteros y cambios de sección', metodo: 'MT' },
  { pieza: 'Impulsor', zona: 'Álabes y cubo', metodo: 'PT' },
  { pieza: 'Carcasa / voluta', zona: 'Reparación por soldadura', metodo: 'PT' }
];

export function endStats(d) {
  const E = d.end || {};
  const ens = Array.isArray(E.ens) ? E.ens : [];
  return {
    ens, n: ens.length, conRes: ens.filter((e) => e.res).length,
    rech: ens.filter((e) => e.res === 'Rechazable').length,
    aplica: !!(d.alcance && d.alcance.end)
  };
}

/* ---------------------------- Diagnóstico interno (propuesta §3.9) ---------------------------- */
// d.diag = { fecha, resp, trab: { <clave>: { acc, det } }, extra: [{ id, nombre, comp }], just }
// La lista se arma sola: fichas del desarme «Dañado»/«Reemplazar», mediciones y eje fuera de criterio, juego axial de
// recepción y END rechazables. Cada hallazgo se pega al componente del desarme que corresponde (por nombre); si no hay
// ficha, va a un componente genérico. Claves: «c:<id de la ficha>», «g:<nombre genérico>», «x:<id del trabajo agregado>».
// Lo de la instalación en sitio (pata coja, tuberías, alineación) se lista aparte: se corrige en el montaje.

export const ACCIONES = ['Reparar', 'Reemplazar', 'Reacondicionar', 'Dejar igual'];
export const accionCls = (a) => (a === 'Reemplazar' ? 'lv2' : a === 'Reparar' || a === 'Reacondicionar' ? 'lv1' : a === 'Dejar igual' ? 'lv0' : '');
const RE_EJE = /^eje( de la bomba)?$/i;
const RE_ROD = /^rodamiento/i;
const DIAG_MED = {
  anilloDel: { re: /anillo.*(delanter|desgaste)/i, gen: 'Anillos de desgaste' },
  anilloTras: { re: /anillo.*traser/i, gen: 'Anillos de desgaste' },
  juegoAxial: { re: RE_ROD, gen: 'Rodamientos' },
  radial: { re: RE_ROD, gen: 'Rodamientos' },
  tirSello: { re: RE_EJE, gen: 'Eje' },
  tirAcople: { re: RE_EJE, gen: 'Eje' },
  tirImp: { re: RE_EJE, gen: 'Eje' },
  asLA: { re: RE_EJE, gen: 'Eje' },
  asLOA: { re: RE_EJE, gen: 'Eje' },
  perpCaja: { re: /caja de sello|tapa de la carcasa/i, gen: 'Caja de sello' },
  concCaja: { re: /caja de sello|tapa de la carcasa/i, gen: 'Caja de sello' },
  alLA: { re: /caja de rodamientos/i, gen: 'Caja de rodamientos' },
  alLOA: { re: /caja de rodamientos/i, gen: 'Caja de rodamientos' },
  impDiam: { re: /^impulsor(es)?$/i, gen: 'Impulsor' },
  frontal: { re: /^impulsor(es)?$/i, gen: 'Impulsor' },
  garganta: { re: /buje de garganta/i, gen: 'Buje de garganta' },
  bujTazon: { re: /bujes? de taz/i, gen: 'Bujes de tazón' },
  bujLinea: { re: /bujes? de l[ií]nea/i, gen: 'Bujes de línea' },
  rectLinea: { re: /^eje de l[ií]nea$/i, gen: 'Eje de línea' },
  levante: { re: /tuerca de ajuste|collar de empuje/i, gen: 'Ajuste del impulsor' },
  motorJuego: { re: /^motor/i, gen: 'Motor vertical' },
  motorTir: { re: /^motor/i, gen: 'Motor vertical' },
  aislamiento: { re: /^motor$/i, gen: 'Motor' },
  devanados: { re: /^motor$/i, gen: 'Motor' }
};
const norm = (x) => String(x || '').trim().toLowerCase();

/** Lista del diagnóstico: { items: [{ key, nombre, hall[], estado, sug, acc, det, extra }], inst[], n, dec, pend, cuenta }. */
export function diagStats(d, s) {
  const G = d.diag || {};
  const trab = G.trab || {};
  const comps = ((d.desarme || {}).comp || []).filter((c) => c && c.id);
  const items = new Map();
  const item = (key, nombre, c = null) => {
    if (!items.has(key)) items.set(key, { key, nombre, hall: [], estado: c ? c.estado : '', comp: c ? c.id : null, extra: null });
    return items.get(key);
  };
  const pegar = (re, gen, txt) => {
    const m = comps.filter((c) => re.test(String(c.nombre || '').trim()));
    if (m.length) m.forEach((c) => item('c:' + c.id, c.nombre, c).hall.push(txt));
    else item('g:' + gen, gen).hall.push(txt);
  };
  const L = (v, m) => valTxt(v, m, s, { ambas: false });

  // 1. Fichas del desarme
  comps.forEach((c) => {
    if (c.estado !== 'Dañado' && c.estado !== 'Reemplazar') return;
    const det = [(c.danos || []).join(', '), c.ubic].filter(Boolean).join(' · ');
    item('c:' + c.id, c.nombre, c).hall.push(`Desarme: ${c.estado.toLowerCase()}${det ? ' · ' + det : ''}`);
  });
  // 2. Recepción: juego axial tal como llega
  const rc = recepStats(d, s);
  if (rc.rAx === false) pegar(RE_ROD, 'Rodamientos', `Juego axial al llegar ${L(rc.ax)} (${critTxt(rc.cAx, null, s)})`);
  // 3. Levantamiento del eje
  ejeStats(d, s).rows.filter((r) => r.st.out).forEach((r) => {
    const q = r.st.motivos.map((x) => (x === 'TIR' ? `TIR ${L(r.st.tir)} (${critTxt(r.st.crit, null, s)})` : x)).join(', ');
    pegar(RE_EJE, 'Eje', `Eje est. ${r.L} ${(r.e.desc || funcionDe(r.e.funcion).l).toLowerCase()}: ${q}`);
  });
  // 4. Mediciones encontradas fuera de criterio
  medStats(d, s).rows.filter((r) => r.rEnc === false).forEach((r) => {
    const t = DIAG_MED[r.m.key] || { re: /$^/, gen: r.m.grupo };
    pegar(t.re, t.gen, `${r.m.label} ${L(r.enc.v, r.m)} (${critTxt(r.c, r.m, s)})`);
  });
  // 5. END rechazables
  if (d.alcance && d.alcance.end) {
    endStats(d).ens.filter((e) => e.res === 'Rechazable').forEach((e) => {
      const txt = `END ${e.metodo || ''} rechazable${e.zona ? ' en ' + e.zona.toLowerCase() : ''}${e.det ? ' · ' + e.det : ''}`.replace('  ', ' ');
      const c = comps.find((x) => norm(x.nombre) === norm(e.pieza));
      if (c) item('c:' + c.id, c.nombre, c).hall.push(txt);
      else item('g:' + (String(e.pieza || '').trim() || 'Pieza sin nombre'), String(e.pieza || '').trim() || 'Pieza sin nombre').hall.push(txt);
    });
  }
  // 6. Trabajos agregados a mano
  (Array.isArray(G.extra) ? G.extra : []).forEach((x) => {
    const c = x.comp && comps.find((q) => q.id === x.comp);
    const it = c ? item('c:' + c.id, c.nombre, c) : item('x:' + x.id, x.nombre || 'Trabajo');
    if (!it.extra) it.extra = x.id;
  });

  const lista = [...items.values()].map((it) => {
    const t = trab[it.key] || {};
    return { ...it, acc: t.acc || '', det: t.det || '', sug: it.estado === 'Reemplazar' ? 'Reemplazar' : '' };
  });
  // Orden: fichas en el orden del desarme, después genéricos y agregados
  const pos = new Map(comps.map((c, i) => [c.id, i]));
  lista.sort((a, b) => (a.comp !== null ? pos.get(a.comp) : 1e6) - (b.comp !== null ? pos.get(b.comp) : 1e6));

  // Instalación en sitio (si Solvers desmontó)
  const inst = [];
  const si = sitioStats(d, s);
  if (si.aplica) {
    [['b', 'bomba'], ['m', 'motor']].forEach(([g, l]) => {
      const f = si.pc[g].map((x, i) => (x.r === false ? `${PATAS[i]} ${L(x.v)}` : null)).filter(Boolean);
      if (f.length) inst.push(`Pata coja del ${l}: ${f.join(', ')} (${critTxt(si.cPC, null, s)})`);
    });
    [['suc', 'succión'], ['des', 'descarga']].forEach(([kk, l]) => {
      if (si.ten[kk].r === false) inst.push(`Tensión de la tubería de ${l}: ${L(si.ten[kk].v)} (${critTxt(si.cTen, null, s)})`);
    });
    const al = ALIN_FILAS.filter((f) => si.alin[f.k].r === false).map((f) => f.l.toLowerCase());
    if (al.length) inst.push(`Alineación encontrada fuera de tolerancia: ${al.join(', ')}`);
  }
  const cuenta = {};
  ACCIONES.forEach((a) => { cuenta[a] = lista.filter((x) => x.acc === a).length; });
  const dec = lista.filter((x) => x.acc).length;
  return { items: lista, inst, n: lista.length, dec, pend: lista.length - dec, cuenta, nSug: lista.filter((x) => !x.acc && x.sug).length };
}

/* ---------------------------- Reparación y ensamble (propuesta §3.10) ---------------------------- */
// d.rep = { fecha, resp,
//   trab: { <clave del diagnóstico>: { proc[], det, hecho, aprob } }  ← una por trabajo decidido (no «Dejar igual»),
//   rptos: [{ id, desc, parte, cant, origen, prov, key (clave del trabajo, opcional) }],
//   bal: { si, taller, fecha, reporte, pieza, planos, grado, masa (kg), i1, f1, i2, f2 (g·mm), fotos[] },
//   rodLA / rodLOA: { desig, marca, metodo, temp }, torqU, torq: [{ id, perno, valor, patron }],
//   sello: { fab, modelo, serie, cota (mm), centrado, plan }, emp: { n, material, linterna },
//   lub: { tipo, marca, vg, vol, nivel, aceitera, grasa, gramos }, giro, pres[], obs, fotos[] }
// Las medidas «dejado» no se repiten aquí: son la columna «Dejado» de Mediciones y el TIR dejado del Eje.

export const PROCESOS = [
  'Mecanizado / rectificado', 'Metalizado', 'Encamisado', 'Soldadura y mecanizado', 'Cambio de anillos', 'Enderezado',
  'Recorte de impulsor', 'Pulido', 'Recubrimiento'
];
export const ORIGEN_RPTO = ['Nuevo', 'Original reacondicionado'];
export const GRADOS_BAL = ['G1', 'G2.5', 'G6.3'];
export const PIEZAS_BAL = ['Impulsor', 'Rotor completo'];
export const PLANOS_BAL = ['Un plano', 'Dos planos'];
export const METODOS_ROD = ['Calentador de inducción', 'Prensa', 'Baño de aceite'];
export const PERNOS_TORQUE = ['Carcasa', 'Tapa de la carcasa', 'Caja de rodamientos', 'Tuerca del impulsor', 'Bridas'];
export const PATRONES = ['Cruz', 'Circular'];
export const UNID_TORQUE = ['N·m', 'lb·ft'];
export const LUBRICANTE = ['Aceite', 'Grasa'];
export const VG = ['32', '46', '68', '100', '150'];
export const GIRO_FINAL = ['Libre y uniforme', 'Con roce', 'Trabado'];
export const PRESERVACION = ['Pintura', 'Tapas en bridas', 'Inhibidor', 'Etiqueta'];
export const FUENTE_BAL = 'ISO 21940-11: Uper (g·mm) = 9549 · G · m (kg) / n (rpm)';

/** Desbalance residual admisible (g·mm) según ISO 21940-11 para el grado G, la masa del rotor (kg) y las rpm. */
export function uPer(grado, masa, rpm) {
  const G = num(String(grado || '').replace(/^G/i, ''));
  const m = num(masa);
  const n = num(rpm);
  return G && m && n ? (9549 * G * m) / n : null;
}

/** Datos del paso: trabajos (del diagnóstico) con lo hecho, repuestos, balanceo evaluado, torques y giro final. */
export function repStats(d, s) {
  const R = d.rep || {};
  const trab = R.trab || {};
  const rptos = (Array.isArray(R.rptos) ? R.rptos : []).filter((r) => r && r.id);
  const items = diagStats(d, s).items.filter((it) => it.acc && it.acc !== 'Dejar igual').map((it) => {
    const t = trab[it.key] || {};
    const proc = Array.isArray(t.proc) ? t.proc : [];
    return {
      ...it, proc, hecho: !!t.hecho, rdet: t.det || '', aprob: t.aprob || '',
      rptos: rptos.filter((r) => r.key === it.key),
      endz: proc.includes('Enderezado'),
      ejeSold: /^eje/i.test(String(it.nombre || '').trim()) && proc.includes('Soldadura y mecanizado')
    };
  });
  const B = R.bal || {};
  const bal = { aplica: !!B.si, planos: B.planos === 'Dos planos' ? 2 : 1, adm: null, admPl: null, r: [], out: false };
  if (bal.aplica) {
    bal.adm = uPer(B.grado, B.masa, (d.bomba || {}).rpm);
    bal.admPl = bal.adm === null ? null : bal.adm / bal.planos;
    bal.r = (bal.planos === 2 ? [B.f1, B.f2] : [B.f1]).map((x) => {
      const v = num(x);
      return v === null || bal.admPl === null ? null : v <= bal.admPl;
    });
    bal.out = bal.r.includes(false);
  }
  const hechos = items.filter((x) => x.hecho).length;
  const torq = (Array.isArray(R.torq) ? R.torq : []).filter((t) => t && (String(t.perno || '').trim() || num(t.valor) !== null));
  return {
    items, n: items.length, hechos, pend: items.length - hechos,
    rptos, nRpt: rptos.length, sinRpto: items.filter((x) => x.acc === 'Reemplazar' && !x.rptos.length).length,
    bal, torq, giro: R.giro || '', giroMal: !!R.giro && R.giro !== GIRO_FINAL[0]
  };
}

/* ---------------------------- Pruebas en taller (propuesta §3.11) ---------------------------- */
// d.prue = { fecha, resp, presU: 'bar'|'psi',
//   hid: { si, mawp, prueba, dur, fluido, temp, lect[] (cada 5 min desde 0), res, fuga, secado, secadoComo },
//   giro: { tipo, rpm, dur, amb, pSuc, pDes, caudal, corr, fuga, obs[], temps: [{ id, min, la, loa, ac }], res },
//   obs, fotos[] }

export const UNID_PRES = ['bar', 'psi'];
export const FLUIDOS_HID = ['Agua', 'Agua con inhibidor', 'Aceite'];
export const RES_HID = ['Sin fugas', 'Con fugas'];
export const TIPOS_GIRO = ['No se hizo', 'Giro', 'Banco'];
export const FUGA_SELLO = ['Sin fuga visible', 'Goteo', 'Fuga'];
export const OBS_GIRO = ['Ruido anormal', 'Vibración perceptible', 'Roce', 'Calentamiento', 'Fuga de aceite'];
export const RES_GIRO = ['Aceptada', 'Con observaciones', 'No aceptada'];
export const HID_FACTOR = 1.5;
export const HID_MIN = 30;
export const HID_PASO = 5;
export const FUENTE_HID = 'API 610: 1,5 × presión máxima de trabajo, mínimo 30 min, sin fugas';
export const T_MAX = 82;
export const T_SUBE = 40;
export const FUENTE_TEMP = 'API 610 (prueba mecánica): aceite < 82 °C y elevación ≤ 40 °C sobre el ambiente';
/** Piezas que contienen presión: si se sueldan, API 610 pide la prueba hidrostática. */
export const PIEZA_PRESION = /carcasa|voluta|taz[oó]n|columna|cabezal/i;
export const COLS_T = [{ k: 'la', l: 'LA' }, { k: 'loa', l: 'LOA' }, { k: 'ac', l: 'Aceite' }];

/** N° de lecturas de la hidrostática (cada 5 min, de 0 a la duración; 30 min si está vacía, hasta 120). */
export function hidLectN(dur) {
  const m = Math.min(Math.max(num(dur) || HID_MIN, HID_PASO), 120);
  return Math.floor(m / HID_PASO) + 1;
}

/** Evalúa una temperatura (°C) con el criterio de API 610 y la del ambiente (si se anotó). */
export function evalTemp(t, amb) {
  if (t === null) return null;
  return t < T_MAX && (amb === null || t - amb <= T_SUBE);
}

/** Datos del paso: hidrostática (criterios de presión y duración, lecturas, caída) y giro o banco (temperaturas). */
export function prueStats(d, s) {
  const P = d.prue || {};
  const H = P.hid || {};
  const G = P.giro || {};
  const aplica = !!(d.alcance && d.alcance.pruebas);
  const sold = repStats(d, s).items.filter((it) => PIEZA_PRESION.test(String(it.nombre || '')) && it.proc.includes('Soldadura y mecanizado')).map((it) => it.nombre);
  const hid = { si: !!H.si, mawp: num(H.mawp), prueba: num(H.prueba), dur: num(H.dur), req: null, rP: null, rDur: null, res: H.res || '' };
  if (hid.mawp !== null) hid.req = hid.mawp * HID_FACTOR;
  if (hid.req !== null && hid.prueba !== null) hid.rP = hid.prueba >= hid.req - 1e-9;
  if (hid.dur !== null) hid.rDur = hid.dur >= HID_MIN - 1e-9;
  const L = Array.isArray(H.lect) ? H.lect : [];
  hid.lect = Array.from({ length: hidLectN(H.dur) }, (_, i) => ({ min: i * HID_PASO, v: num(L[i]) }));
  const vs = hid.lect.map((x) => x.v).filter((x) => x !== null);
  hid.nLect = vs.length;
  hid.min = vs.length ? Math.min(...vs) : null;
  hid.max = vs.length ? Math.max(...vs) : null;
  hid.caida = vs.length >= 2 ? vs[0] - vs[vs.length - 1] : null;
  hid.rRes = hid.res ? hid.res === RES_HID[0] : null;
  hid.out = hid.si && (hid.rP === false || hid.rDur === false || hid.rRes === false);

  const tipo = G.tipo || '';
  const hecho = !!tipo && tipo !== TIPOS_GIRO[0];
  const amb = num(G.amb);
  const temps = (Array.isArray(G.temps) ? G.temps : []).filter((r) => r && r.id).map((r) => {
    const v = {};
    const res = {};
    COLS_T.forEach((c) => { v[c.k] = num(r[c.k]); res[c.k] = evalTemp(v[c.k], amb); });
    return { r, min: num(r.min), v, res };
  });
  const todas = temps.flatMap((t) => COLS_T.map((c) => t.v[c.k])).filter((x) => x !== null);
  const rs = temps.flatMap((t) => COLS_T.map((c) => t.res[c.k])).filter((x) => x !== null);
  const giro = {
    tipo, hecho, banco: tipo === 'Banco', amb, temps, n: todas.length,
    tMax: todas.length ? Math.max(...todas) : null,
    rT: rs.length ? !rs.includes(false) : null,
    res: G.res || '', fuga: G.fuga || ''
  };
  // Estabilización: variación entre las dos últimas lecturas (la mayor de las columnas)
  const conMin = temps.filter((t) => t.min !== null && COLS_T.some((c) => t.v[c.k] !== null));
  if (conMin.length >= 2) {
    const [a, b] = conMin.slice(-2);
    const dif = COLS_T.map((c) => (a.v[c.k] !== null && b.v[c.k] !== null ? Math.abs(b.v[c.k] - a.v[c.k]) : null)).filter((x) => x !== null);
    giro.estab = dif.length ? { dT: Math.max(...dif), dt: b.min - a.min } : null;
  } else giro.estab = null;
  giro.out = hecho && (giro.rT === false || giro.res === RES_GIRO[2] || giro.fuga === FUGA_SELLO[2]);

  const listo = aplica && (hid.si || hecho) && (!hid.si || !!hid.res) && !!tipo && (!hecho || !!giro.res);
  return { aplica, u: P.presU || 'bar', sold, hid, giro, out: aplica && (hid.out || giro.out), listo };
}

/* ---------------------------- Montaje y alineación (propuesta §3.12) ---------------------------- */
// d.monta = { fecha, resp,
//   base: { estado, lechada, vacios, nivL, nivT (mm/m) }, torqU: 'N·m'|'lb·ft', torqAnc, torqPatas,
//   pc: { b: [P1..P4], m: [P1..P4] } (mm, ya montada), ten: { suc, des } (mm, al apretar las bridas),
//   alin: { metodo, enc: { vp, va, hp, ha }, obj: {…} (objetivo en frío por crecimiento térmico; vacío = 0), dej: {…}, calzas },
//   acople[], giroMotor, guarda, jet: { guardaNC, motorEx, tierra }, obs, fotos[] }
// El paso aplica si Solvers monta (alcance.monta) o hace la alineación de garantía (alcance.alineacion). Base, lechada,
// nivel y torque de anclaje solo si monta. La desviación de la alineación es dejada − objetivo, contra la tolerancia por rpm.

export const BASE_MONTA = ['Buena', 'Reparada', 'Fisurada', 'Corroída'];
export const LECHADA_MONTA = ['Epóxica nueva', 'Cementicia nueva', 'Existente buena', 'Existente reparada'];
export const VACIOS = ['Sin vacíos (golpeteo)', 'Vacíos rellenados', 'Con vacíos'];
export const ACOPLE_MONTA = ['Elemento nuevo', 'Lubricado (rejilla / engranajes)', 'Pernos del acople con torque', 'Separación de cubos verificada'];
export const GIRO_MOTOR = ['Correcto', 'Corregido', 'No se verificó'];
export const NIV_MAX = 0.167;
export const FUENTE_NIV = 'API RP 686, cap. 5: superficies de montaje a nivel ≤ 0,167 mm/m (0,002 pulg/pie), longitudinal y transversal';

/** Asegura la forma de d.monta (informes viejos o recién migrados). */
export function montaBase(d) {
  if (!d.monta || typeof d.monta !== 'object') d.monta = {};
  const M = d.monta;
  if (!M.base || typeof M.base !== 'object') M.base = {};
  if (!M.torqU) M.torqU = 'N·m';
  if (!M.pc || typeof M.pc !== 'object') M.pc = {};
  ['b', 'm'].forEach((g) => { if (!Array.isArray(M.pc[g])) M.pc[g] = ['', '', '', '']; });
  if (!M.ten || typeof M.ten !== 'object') M.ten = {};
  if (!M.alin || typeof M.alin !== 'object') M.alin = {};
  ['enc', 'obj', 'dej'].forEach((c) => { if (!M.alin[c] || typeof M.alin[c] !== 'object') M.alin[c] = {}; });
  if (!Array.isArray(M.acople)) M.acople = [];
  if (!M.jet || typeof M.jet !== 'object') M.jet = {};
  if (!Array.isArray(M.fotos)) M.fotos = [];
  return M;
}

/** Evaluación del paso «Montaje»: pata coja y tensión (dejado), nivel de la base y alineación encontrada / dejada. */
export function montaStats(d, s) {
  const M = d.monta || {};
  const A0 = d.alcance || {};
  const aplica = !!(A0.monta || A0.alineacion);
  const monta = !!A0.monta;
  const cPC = critBase('pataCoja', d, s);
  const cTen = critBase('tension', d, s);
  const ev = (v, c) => ({ v, r: cumple(v === null ? null : Math.abs(v), c) });
  const pc = {};
  ['b', 'm'].forEach((g) => { pc[g] = PATAS.map((_, i) => ev(num(((M.pc || {})[g] || [])[i]), cPC)); });
  const ten = { suc: ev(num((M.ten || {}).suc), cTen), des: ev(num((M.ten || {}).des), cTen) };
  const Bs = M.base || {};
  const cNiv = { max: NIV_MAX, fuente: FUENTE_NIV };
  const niv = monta ? { L: ev(num(Bs.nivL), cNiv), T: ev(num(Bs.nivT), cNiv) } : { L: { v: null, r: null }, T: { v: null, r: null } };
  const A = M.alin || {};
  const tol = tolAlin(num((d.bomba || {}).rpm), s);
  const alin = {};
  ALIN_FILAS.forEach((f) => {
    const lim = tol && !tol.pend ? tol[f.tipo] : null;
    const enc = num((A.enc || {})[f.k]);
    const obj = num((A.obj || {})[f.k]);
    const dej = num((A.dej || {})[f.k]);
    const o = obj === null ? 0 : obj;
    const r = (x) => (x === null || lim === null || lim === undefined ? null : Math.abs(x - o) <= lim + 1e-9);
    alin[f.k] = { enc, obj, dej, lim, desvEnc: enc === null ? null : enc - o, desv: dej === null ? null : dej - o, rEnc: r(enc), r: r(dej) };
  });
  const grupo = (arr) => (arr.some((x) => x.r === false) ? false : arr.some((x) => x.r === true) ? true : null);
  const verif = [...pc.b, ...pc.m, ten.suc, ten.des, niv.L, niv.T];
  const alinV = Object.values(alin);
  const nDej = alinV.filter((x) => x.dej !== null).length;
  const giroMotor = M.giroMotor || '';
  const giroMal = giroMotor === GIRO_MOTOR[2];
  const out = verif.filter((x) => x.r === false).length + alinV.filter((x) => x.r === false).length;
  return {
    aplica, monta, pc, ten, niv, cPC, cTen, cNiv, tol, alin,
    rPC: grupo([...pc.b, ...pc.m]), rTen: grupo([ten.suc, ten.des]), rNiv: grupo([niv.L, niv.T]),
    rAlin: grupo(alinV), rAlinEnc: grupo(alinV.map((x) => ({ r: x.rEnc }))),
    n: verif.filter((x) => x.v !== null).length + alinV.filter((x) => x.enc !== null || x.dej !== null).length,
    nDej, out, giroMotor, giroMal, guarda: !!M.guarda,
    listo: aplica && nDej === ALIN_FILAS.length && !!giroMotor && !giroMal && !!M.guarda
  };
}

/* ---------------------------- Puesta en marcha (propuesta §3.13) ---------------------------- */
// d.arr = { fecha, hora, resp, presU: 'bar'|'psi', amb (°C),
//   pre: { lub, sello, cebada, vSuc, vDes, guarda, instr, permisos, giro } (true/false; sin marcar, guarda y giro salen del paso Montaje),
//   lect: [{ id, min, pSuc, pDes, caudal, rpm, iR, iS, iT, v, bLA, bLOA, mLA, mLOA, sello, ruido }],
//   vib: { si, quien, fotos[] } (Solvers no mide vibración: se anexa el reporte del cliente o de un tercero),
//   res, repCli, obs, fotos[] }
// El paso aplica si alcance.alineacion («Alineación y arranque»). Criterios: temperatura de cojinetes de la bomba con API 610
// (< 82 °C y ≤ 40 °C sobre el ambiente), corriente ≤ placa, desbalance de corriente ≤ 10 %, tensión ±10 % de la placa.

export const PRE_ARR = [
  { k: 'lub', l: 'Lubricación con nivel correcto (bomba y motor)' },
  { k: 'sello', l: 'Sello y su plan de lavado operativos', lEmp: 'Empaquetadura ajustada (con goteo) y su lavado operativo' },
  { k: 'cebada', l: 'Bomba cebada y venteada' },
  { k: 'vSuc', l: 'Válvula de succión abierta por completo' },
  { k: 'vDes', l: 'Válvula de descarga en posición de arranque (según el tipo de bomba y el manual)' },
  { k: 'guarda', l: 'Guarda del acople instalada', monta: true },
  { k: 'instr', l: 'Instrumentos instalados y operativos (manómetros, amperímetro, termómetro)' },
  { k: 'permisos', l: 'Permisos cerrados y bloqueos retirados' },
  { k: 'giro', l: 'Sentido de giro verificado', monta: true }
];
export const SELLO_ARR = ['Sin fuga visible', 'Goteo', 'Fuga'];
export const RUIDO_ARR = ['Normal', 'Ruido anormal', 'Cavitación'];
export const RES_ARR = ['Aceptada', 'Aceptada con observaciones', 'No aceptada'];
export const MIN_ARR = [0, 15, 30, 60];
export const DESB_MAX = 10;
export const TENS_TOL = 10;
export const FUENTE_CORR = 'Corriente ≤ corriente de placa; desbalance entre fases ≤ 10 % (desviación máxima del promedio; guía práctica, NEMA MG-1 limita el de tensión al 1 %)';
export const FUENTE_TENS = 'NEMA MG-1 12.44: tensión dentro de ±10 % de la de placa';
/** Columnas de cada lectura: g = grupo (proc, elec, temp); ev = se evalúa. */
export const COLS_ARR = [
  { k: 'pSuc', l: 'P. succión', c: 'P. succ.', g: 'proc', u: 'pres' }, { k: 'pDes', l: 'P. descarga', c: 'P. desc.', g: 'proc', u: 'pres' },
  { k: 'caudal', l: 'Caudal', g: 'proc', u: 'm³/h' }, { k: 'rpm', l: 'rpm', g: 'proc', u: '' },
  { k: 'iR', l: 'I fase R', g: 'elec', u: 'A' }, { k: 'iS', l: 'I fase S', g: 'elec', u: 'A' }, { k: 'iT', l: 'I fase T', g: 'elec', u: 'A' },
  { k: 'v', l: 'Tensión', g: 'elec', u: 'V' },
  { k: 'bLA', l: 'Bomba LA', g: 'temp', u: '°C' }, { k: 'bLOA', l: 'Bomba LOA', g: 'temp', u: '°C' },
  { k: 'mLA', l: 'Motor LA', g: 'temp', u: '°C' }, { k: 'mLOA', l: 'Motor LOA', g: 'temp', u: '°C' }
];
const FASES = ['iR', 'iS', 'iT'];
const T_BOMBA = ['bLA', 'bLOA'];
const T_TODAS = ['bLA', 'bLOA', 'mLA', 'mLOA'];

/** ¿El accionador es un motor eléctrico? (vacío = sí: es lo habitual). */
export const esElectrico = (d) => { const t = ((d.bomba || {}).acc || {}).tipo; return !t || t === 'Motor eléctrico'; };

/** Asegura la forma de d.arr (informes viejos o recién migrados). */
export function arrBase(d) {
  if (!d.arr || typeof d.arr !== 'object') d.arr = {};
  const P = d.arr;
  if (!P.presU) P.presU = 'bar';
  if (!P.pre || typeof P.pre !== 'object') P.pre = {};
  if (!Array.isArray(P.lect)) P.lect = [];
  if (!P.vib || typeof P.vib !== 'object') P.vib = {};
  if (!Array.isArray(P.vib.fotos)) P.vib.fotos = [];
  if (!Array.isArray(P.fotos)) P.fotos = [];
  return P;
}

/** Valor de un punto de la lista previa: lo marcado manda; sin marcar, guarda y giro salen del paso Montaje. */
export function preArr(d, it) {
  const v = ((d.arr || {}).pre || {})[it.k];
  if (v === true || v === false) return { on: v, auto: false };
  if (!it.monta) return { on: false, auto: false };
  const Mo = d.monta || {};
  const A0 = d.alcance || {};
  if (!(A0.monta || A0.alineacion)) return { on: false, auto: false };
  const on = it.k === 'guarda' ? !!Mo.guarda : GIRO_MOTOR.slice(0, 2).includes(Mo.giroMotor);
  return { on, auto: on };
}

/** Evaluación de una lectura de arranque. */
export function evalLect(r, ctxA) {
  const v = {};
  COLS_ARR.forEach((c) => { v[c.k] = num(r[c.k]); });
  const res = {};
  T_TODAS.forEach((k) => { res[k] = T_BOMBA.includes(k) ? evalTemp(v[k], ctxA.amb) : null; });
  const fases = FASES.map((k) => v[k]).filter((x) => x !== null);
  let iMax = fases.length ? Math.max(...fases) : null;
  let desb = null;
  if (fases.length === 3) {
    const prom = fases.reduce((a, b) => a + b, 0) / 3;
    desb = prom > 0 ? (Math.max(...fases.map((x) => Math.abs(x - prom))) / prom) * 100 : null;
  }
  const elec = ctxA.elec;
  const rI = elec && iMax !== null && ctxA.iPlaca !== null ? iMax <= ctxA.iPlaca + 1e-9 : null;
  const rDesb = elec && desb !== null ? desb <= DESB_MAX + 1e-9 : null;
  FASES.forEach((k) => { res[k] = v[k] === null ? null : rI === false && v[k] > ctxA.iPlaca + 1e-9 ? false : rDesb === false ? false : rI === null && rDesb === null ? null : true; });
  const dV = elec && v.v !== null && ctxA.vPlaca ? ((v.v - ctxA.vPlaca) / ctxA.vPlaca) * 100 : null;
  res.v = dV === null ? null : Math.abs(dV) <= TENS_TOL + 1e-9;
  const rSello = r.sello ? r.sello !== SELLO_ARR[2] : null;
  const rRuido = r.ruido ? r.ruido === RUIDO_ARR[0] : null;
  const todos = [...T_BOMBA.map((k) => res[k]), rI, rDesb, res.v, rSello, rRuido];
  const fuera = todos.includes(false);
  const n = COLS_ARR.filter((c) => v[c.k] !== null).length + (r.sello ? 1 : 0) + (r.ruido ? 1 : 0);
  return { r, min: num(r.min), v, res, iMax, desb, rI, rDesb, dV, rSello, rRuido, n, r0: fuera ? false : todos.some((x) => x === true) ? true : null };
}

/** Datos del paso: lista previa, lecturas en el tiempo (con criterios), estabilización y resultado. */
export function arrStats(d, s) {
  const P = d.arr || {};
  const B = d.bomba || {};
  const ac = B.acc || {};
  const aplica = !!(d.alcance && d.alcance.alineacion);
  const elec = esElectrico(d);
  const ctxA = { amb: num(P.amb), elec, iPlaca: num(ac.corriente), vPlaca: num(ac.tension) };
  const emp = B.sello === 'Empaquetadura';
  const pre = PRE_ARR.map((it) => ({ ...it, l: emp && it.lEmp ? it.lEmp : it.l, ...preArr(d, it) }));
  const preN = pre.filter((x) => x.on).length;
  const lect = (Array.isArray(P.lect) ? P.lect : []).filter((r) => r && r.id).map((r) => evalLect(r, ctxA));
  const conDatos = lect.filter((x) => x.n);
  const tB = conDatos.flatMap((x) => T_BOMBA.map((k) => x.v[k])).filter((x) => x !== null);
  const rTs = conDatos.flatMap((x) => T_BOMBA.map((k) => x.res[k])).filter((x) => x !== null);
  const conMin = lect.filter((t) => t.min !== null && T_TODAS.some((k) => t.v[k] !== null));
  let estab = null;
  if (conMin.length >= 2) {
    const [a, b] = conMin.slice(-2);
    const dif = T_TODAS.map((k) => (a.v[k] !== null && b.v[k] !== null ? Math.abs(b.v[k] - a.v[k]) : null)).filter((x) => x !== null);
    estab = dif.length ? { dT: Math.max(...dif), dt: b.min - a.min } : null;
  }
  const mins = lect.map((x) => x.min).filter((x) => x !== null);
  const res = P.res || '';
  const nFuera = conDatos.filter((x) => x.r0 === false).length;
  const preIncompleta = conDatos.length > 0 && preN < pre.length;
  return {
    aplica, elec, ...ctxA, u: P.presU || 'bar', pre, preN, preOk: preN === pre.length, lect, nLect: conDatos.length,
    tMax: tB.length ? Math.max(...tB) : null, rT: rTs.length ? !rTs.includes(false) : null, estab,
    dur: mins.length ? Math.max(...mins) : null, nFuera, preIncompleta, res,
    rRes: res ? (res === RES_ARR[2] ? false : true) : null,
    out: aplica && (nFuera > 0 || res === RES_ARR[2] || preIncompleta),
    listo: aplica && preN === pre.length && conDatos.length > 0 && !!res
  };
}

/* ---------------------------- Textos ---------------------------- */

const esLong = (m) => !m || (m.kind !== 'num' && m.kind !== 'fases');

/** Valor de una medición en texto (dos unidades si es longitud). */
export function valTxt(v, m, s, o = {}) {
  if (v === null || v === undefined) return '';
  if (!esLong(m)) return `${fmt(v, 1)} ${m.unit}`;
  const big = !!(m && (m.big || m.kind === 'asiento'));
  return fmtLen(v, s, { big, decMm: m && m.big ? 2 : 3, ...o });
}
/** Número en mm (3 decimales, o 2 si es medida grande). */
export const mmTxt = (v, big = false) => (v === null || v === undefined ? '' : fmt(v, big ? 2 : 3, big ? 1 : 2));

/** Criterio en texto corto: «≤ 0,130 mm», «mín. 0,430 · cambiar ≥ 0,860», «k5 50,002–50,013». */
export function critTxt(c, m, s, { mm = false } = {}) {
  if (!c) return 'Sin criterio';
  if (c.pend) return c.pend + (c.ajuste ? ` (${c.ajuste})` : '');
  const u = !esLong(m) ? ` ${m.unit}` : '';
  const f = (v) => (u ? fmt(v, 2) + u : mm ? mmTxt(v) : fmtLen(v, s, { ambas: false }));
  if (c.aj) return `${c.aj}: ${mmTxt(c.min)}–${mmTxt(c.max)}${mm ? '' : ' mm'}`;
  if (c.maxExcl && c.min !== undefined) return `mín. ${f(c.min)} · cambiar ≥ ${f(c.max)}`;
  if (c.min !== undefined && c.max !== undefined) return `${f(c.min)}–${f(c.max)}`;
  if (c.max !== undefined) return `≤ ${f(c.max)}`;
  return `≥ ${f(c.min)}`;
}

export const resTxt = (r) => (r === true ? '✔' : r === false ? '✖' : '');
export const resCls = (r) => (r === true ? 'lv0' : r === false ? 'lv2' : '');
