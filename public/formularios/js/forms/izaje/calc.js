// Levantamiento izaje cono-riser · cálculos de campo y catálogo de puntos.
// Proyecto SOLVERS solvers-izaje (regenerador D-6103/04, FCC, Refinería El Palito). Valores «de plano» tomados de
// parametros.yaml del proyecto (sesión 76): sirven solo para comparar; lo que manda es lo medido.
//
// Medición indirecta (no siempre se puede medir un ángulo):
//  - Radio de una superficie: R = circunferencia medida / 2π (cinta alrededor).
//  - Ángulo de un punto: directo; por arco s sobre la superficie desde la referencia (θ = s/R); por cuerda c (θ = 2·asin(c/2R));
//    o relativo a otro punto ya ubicado (arco o cuerda desde él).
//  - Cota: EL directa; o distancia vertical desde el nivel de referencia (+ arriba); o desde otro punto.
//  - Descentramiento del riser: separaciones radiales riser–casco en ≥ 3 direcciones → ajuste por mínimos cuadrados.
//  - Inclinación con plomada: desplazamiento horizontal dx en una altura h → atan(dx/h).
import { num } from '../../util.js';

export const DATA_V = 1;
const RAD = 180 / Math.PI;

/* ------------------------------ Valores de plano ------------------------------ */

export const PLANO = {
  plenumD: 5994,          // Ø exterior cámara plenum (MEM-001 ítem 5)
  cotas: { wl: 57721, j45: 56528, j56: 54796, j67: 52936 },   // EL de diseño (mm) W.L. riser–104 y juntas (P-033)
  sep: { wl_j45: 57721 - 56528, j45_j56: 56528 - 54796, j56_j67: 54796 - 52936 }, // alturas entre juntas
  largos: { l104: 1193, l105: 1966, l106: 2103 },              // largos sobre superficie VHICOA (P-033)
  d39: 60960,             // EL 200'-0" anillos D39 (riser) y E39 (casco), UOP 906658-327-39-A1
  traslape: [154, 204],   // V9 válido (MEM-001 Rev. C ítem 2); 192 si hay filete por el dorso
  traslapeDorso: 192,
  libreDetras: 35,        // mm mínimos detrás del refuerzo del ojo (placa igualadora)
  sepPar: [300, 420]      // separación entre ojos del par para la que está calculada la placa igualadora
};

export const SUPERFICIES = [
  { v: 'plenum', l: 'Plenum (exterior)' },
  { v: 'casco', l: 'Casco (interior)' },
  { v: 'riser', l: 'Riser (exterior)' },
  { v: 'c104', l: 'Cono 104' },
  { v: 'otro', l: 'Otro radio' }
];

export const GRUPOS = [
  { v: 'plenum', l: 'Orejas de la cámara plenum', sup: 'plenum' },
  { v: 'casco', l: 'Orejas del casco', sup: 'casco' },
  { v: 'riserA', l: 'Orejetas del tope del riser (A)', sup: 'riser' },
  { v: 'riserB', l: 'Muñones del riser (B)', sup: 'riser' },
  { v: 'c104', l: 'Orejas de la sección 104 (C)', sup: 'c104' },
  { v: 'otro', l: 'Otros puntos (2021, cartelas, marcas…)', sup: 'riser' }
];

/** Catálogo inicial de puntos según planos (ángulos aproximados, por verificar). */
export function catalogo() {
  const P = (grupo, nombre, ang, txt) => ({ grupo, nombre, plano: { ang, txt } });
  return [
    P('plenum', 'P-1', 17, 'Par D ≈ 17° (HAFRAN INF-002)'), P('plenum', 'P-2', 17, 'Par D ≈ 17°'),
    P('plenum', 'P-3', 90, 'Par A ≈ 90°'), P('plenum', 'P-4', 90, 'Par A ≈ 90°'),
    P('plenum', 'P-5', 162, 'Par B ≈ 162°'), P('plenum', 'P-6', 162, 'Par B ≈ 162°'),
    P('plenum', 'P-7', 270, 'Par C ≈ 270°'), P('plenum', 'P-8', 270, 'Par C ≈ 270°'),
    P('casco', 'Casco C-1', 34, '≈ 34° (HAFRAN, cono K-1)'), P('casco', 'Casco C-2', 80, '≈ 80° (K-1)'),
    P('casco', 'Casco C-3', 207, '≈ 207° (K-2)'), P('casco', 'Casco C-4', 265, '≈ 265° (K-2)'),
    P('riserA', 'A-1', 90, '90° FCP 1.71.881-06; TL 223\'-0"'), P('riserA', 'A-2', 270, '270° FCP 1.71.881-06'),
    P('riserA', 'A-3', 5, '≈ 5° segundo par (D-084)'), P('riserA', 'A-4', 186, '≈ 186° segundo par (D-084)'),
    P('riserB', 'B-1', 90, 'Muñón 12" a 90°, ≈ 0,5 m bajo EL 213\'-0"'), P('riserB', 'B-2', 270, 'Muñón 12" a 270°'),
    P('c104', '104 C-1', 49, 'Supuesto ≈ 49° (D-103); ≈ 894 bajo W.L.'), P('c104', '104 C-2', 240, 'Supuesto ≈ 240° (D-103)')
  ];
}

/* ------------------------------ Geometría ------------------------------ */

/** Radio (mm) de una superficie a partir de la circunferencia medida en Referencias. */
export function radioSup(d, sup, rOtro) {
  if (sup === 'otro') return num(rOtro);
  const c = num(((d.ref || {}).circ || {})[sup]);
  if (c !== null && c > 0) return c / (2 * Math.PI);
  if (sup === 'plenum') return PLANO.plenumD / 2;   // de plano si no se midió
  return null;
}
export const radioEsMedido = (d, sup) => sup === 'otro' || num(((d.ref || {}).circ || {})[sup]) !== null;

export const norm360 = (a) => ((a % 360) + 360) % 360;
export const dif180 = (a) => { const x = norm360(a + 180) - 180; return x; };

/** Ángulo de planta del punto p (grados) o null. Resuelve «relativo a» con una profundidad máxima. */
export function anguloPunto(d, p, prof = 0) {
  if (!p || prof > 8) return null;
  const R = d.ref || {};
  const m = p.angM || 'directo';
  if (m === 'directo') { const a = num(p.ang); return a === null ? null : norm360(a); }
  const r = radioSup(d, p.sup || supGrupo(p.grupo), p.rOtro);
  if (!r) return null;
  let delta = null;
  if (m === 'arco') { const s = num(p.arco); if (s === null) return null; delta = (s / r) * RAD; }
  if (m === 'cuerda') { const c = num(p.cuerda); if (c === null || c > 2 * r) return null; delta = 2 * Math.asin(c / (2 * r)) * RAD; }
  if (delta === null) return null;
  let base;
  if (!p.desde || p.desde === 'ref') base = num(R.ang0);
  else { const q = (d.puntos || []).find((x) => x.id === p.desde); base = q ? anguloPunto(d, q, prof + 1) : null; }
  if (base === null) return null;
  // sentido de los ángulos de planta (visto desde arriba) y lado del punto respecto a la base
  const sg = (R.sentido === 'Antihorario' ? -1 : 1) * (p.lado === '−' ? -1 : 1);
  return norm360(base + sg * delta);
}

export const supGrupo = (g) => (GRUPOS.find((x) => x.v === g) || {}).sup || 'riser';

/** Cota (EL, mm) del punto p o null. */
export function cotaPunto(d, p, prof = 0) {
  if (!p || prof > 8) return null;
  const m = p.elM || 'directo';
  if (m === 'directo') return num(p.el);
  const dz = num(p.dz);
  if (dz === null) return null;
  if (m === 'nivel') { const n = num((d.ref || {}).nivelEl); return n === null ? null : n + dz; }
  if (m === 'punto') { const q = (d.puntos || []).find((x) => x.id === p.desdeZ); const z = q ? cotaPunto(d, q, prof + 1) : null; return z === null ? null : z + dz; }
  return null;
}
/** Cota relativa al nivel de referencia cuando no hay EL absoluta (dz acumulado), o null. */
export function cotaRelPunto(d, p, prof = 0) {
  if (!p || prof > 8) return null;
  const m = p.elM || 'directo';
  if (m === 'nivel') return num(p.dz);
  if (m === 'punto') { const q = (d.puntos || []).find((x) => x.id === p.desdeZ); const z = q ? cotaRelPunto(d, q, prof + 1) : null; const dz = num(p.dz); return z === null || dz === null ? null : z + dz; }
  return null;
}

/** Inclinación (grados) desde plomada: dx horizontal en h vertical. */
export function inclinacion(dx, h) {
  const a = num(dx); const b = num(h);
  if (a === null || b === null || b <= 0) return null;
  return Math.atan(a / b) * RAD;
}

/**
 * Descentramiento a partir de separaciones radiales g_i medidas a los ángulos φ_i entre el riser y una superficie
 * concéntrica fija (casco, anillo E39…). Modelo g = g0 − (ex·cosφ + ey·sinφ): la separación baja hacia donde se corrió.
 * Devuelve { n, g0, e, dir, resMax } o null (hace falta ≥ 3 lecturas en direcciones distintas).
 */
export function descentramiento(lect, sentido) {
  const L = (lect || []).map((x) => ({ a: num(x.ang), g: num(x.g) })).filter((x) => x.a !== null && x.g !== null);
  if (L.length < 3) return null;
  const sg = sentido === 'Antihorario' ? -1 : 1;
  // mínimos cuadrados 3×3 sobre [1, −cos, −sin]
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; const b = [0, 0, 0];
  L.forEach(({ a, g }) => {
    const t = (sg * a) / RAD;
    const row = [1, -Math.cos(t), -Math.sin(t)];
    for (let i = 0; i < 3; i++) { b[i] += row[i] * g; for (let j = 0; j < 3; j++) A[i][j] += row[i] * row[j]; }
  });
  const x = resolver3(A, b);
  if (!x) return null;
  const [g0, ex, ey] = x;
  const e = Math.hypot(ex, ey);
  const dir = norm360(sg * Math.atan2(ey, ex) * RAD);
  const resMax = Math.max(...L.map(({ a, g }) => { const t = (sg * a) / RAD; return Math.abs(g - (g0 - ex * Math.cos(t) - ey * Math.sin(t))); }));
  return { n: L.length, g0, e, dir, resMax };
}
function resolver3(A, b) {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}

/** Giro del riser por arco entre una marca del riser y su posición de diseño (o una marca fija alineada). */
export function giroArco(g) {
  const s = num((g || {}).arco); const r = num((g || {}).radio);
  if (s === null || r === null || r <= 0) return null;
  return (s / r) * RAD * ((g.sentido || '') === 'Antihorario' ? -1 : 1);
}

/** Desnivel D39–E39: promedio de las lecturas (positivo = el riser está más abajo). */
export function descensoD39(lect) {
  const v = (lect || []).map((x) => num(x.dz)).filter((x) => x !== null);
  if (!v.length) return null;
  const prom = v.reduce((a, b) => a + b, 0) / v.length;
  return { n: v.length, prom, min: Math.min(...v), max: Math.max(...v) };
}

/** Por generatriz: EL (absolutas o sobre el nivel), separaciones entre juntas y diferencias con el diseño. */
export function generatriz(d, gRow) {
  const abs = (d.cono || {}).genModo !== 'nivel';
  const n0 = num((d.ref || {}).nivelEl);
  const el = (k) => { const v = num(gRow[k]); if (v === null) return null; return abs ? v : (n0 === null ? null : n0 + v); };
  const raw = (k) => num(gRow[k]);
  const out = { ang: num(gRow.ang) };
  const wl = el('wl');
  out.delta = wl === null ? null : PLANO.cotas.wl - wl;           // descenso de la W.L. (positivo = bajó)
  const sepK = [['wl', 'j45', 'wl_j45'], ['j45', 'j56', 'j45_j56'], ['j56', 'j67', 'j56_j67']];
  out.sep = sepK.map(([a, b, k]) => {
    const va = raw(a); const vb = raw(b);
    if (va === null || vb === null) return null;
    const s = va - vb;
    return { s, dif: s - PLANO.sep[k] };
  });
  out.largos = ['l104', 'l105', 'l106'].map((k) => { const v = num(gRow[k]); return v === null ? null : { v, dif: v - PLANO.largos[k] }; });
  return out;
}

/** Resumen de los puntos para la barra y la lista. */
export function puntosStats(d) {
  const L = d.puntos || [];
  let ubic = 0; let exist = 0; let no = 0; let fotos = 0; const giros = [];
  L.forEach((p) => {
    if (p.existe === 'Sí') exist++;
    if (p.existe === 'No') no++;
    const a = anguloPunto(d, p);
    if (a !== null) ubic++;
    if (p.grupo === 'riserA' && a !== null && p.plano && p.plano.ang !== undefined && p.existe !== 'No') giros.push(dif180(a - p.plano.ang));
    fotos += (p.fotos || []).length;
  });
  return { n: L.length, ubic, exist, no, fotos, giroA: giros.length ? giros.reduce((a, b) => a + b, 0) / giros.length : null, nGiroA: giros.length };
}

export const fmtAng = (a, dec = 1) => (a === null || a === undefined ? '' : `${a.toFixed(dec).replace('.', ',')}°`);
export const fmtMm = (v, dec = 0) => (v === null || v === undefined ? '' : `${Number(v).toLocaleString('es-VE', { maximumFractionDigits: dec, minimumFractionDigits: dec })} mm`);
export const fmtSig = (v, dec = 0, u = ' mm') => (v === null || v === undefined ? '' : `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v).toLocaleString('es-VE', { maximumFractionDigits: dec, minimumFractionDigits: dec })}${u}`);
