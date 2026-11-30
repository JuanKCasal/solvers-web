// Inspección Acueducto: constantes y cálculos (espesores, semáforo, plan del recorrido, ubicación en la línea).
import { num, fmt, fmtPK, hmToMin, minToHM, nowMin, avg } from '../../util.js';

/* Posiciones de lectura. 0° = clave (arriba, lado del manhole); 90° = derecha mirando en el sentido del avance. */
export const ANG = [0, 45, 90, 135, 180, 225, 270, 315];
export const ANG_LBL = { 0: '0° clave', 45: '45°', 90: '90° der.', 135: '135°', 180: '180° fondo', 225: '225°', 270: '270° izq.', 315: '315°' };
/* Cuadrícula 3×3 tal como se ve mirando en el sentido del avance */
export const GRID = [315, 0, 45, 270, 'ctr', 90, 225, 180, 135];
export const SL_MOTIVOS = ['Lodo', 'Agua', 'Parche', 'No accesible', 'Otro'];

export const FOTO_POS = { axial: 'Axial (hacia adelante)', atras: 'Hacia atrás', detalle: 'Detalle' };
export const fotoPosTxt = (p) => (p === undefined || p === null || p === '' ? '' : FOTO_POS[p] ? FOTO_POS[p].replace(' (hacia adelante)', '') : `${p}°`);

export const BOQ_DIAM = ['½"', '¾"', '1"', '1½"', '2"', '3"', '4"', '6"', '8"'];
export const BOQ_TIPO = ['Toma de servicio', 'Derivación', 'Ventosa', 'Purga / drenaje', 'No identificada'];
export const BOQ_EST = ['Activa', 'Tapada / soldada', 'Con fuga', 'No se sabe'];
export const DEF_TIPO = ['Reparación / parche', 'Bajo espesor', 'Picadura', 'Grieta', 'Fuga', 'Corrosión generalizada', 'Tubérculos / incrustación', 'Abolladura / deformación', 'Soldadura defectuosa', 'Revestimiento dañado', 'Objeto extraño'];
export const DEF_SEV = ['Leve', 'Moderado', 'Severo'];
export const MOTIVO_FIN = ['Llegó al manhole siguiente', 'Fin del alcance / meta', 'Fin del tiempo', 'Obstrucción', 'Seguridad'];

/**
 * Marcas del eje X de un perfil: en el paso de registro si caben ≤ 10, si no en un paso redondo
 * (1, 2, 2,5 o 5 × 10ⁿ) con unas 8 marcas.
 */
export function marcasX(xMin, xMax, paso) {
  const rango = xMax - xMin;
  let p = paso > 0 && rango / paso <= 10 ? paso : null;
  if (!p) {
    const r = rango / 8;
    const e = 10 ** Math.floor(Math.log10(r > 0 ? r : 1));
    p = [1, 2, 2.5, 5, 10].map((m) => m * e).find((v) => v >= r - 1e-9);
  }
  const out = [];
  for (let x = Math.ceil(xMin / p - 1e-9) * p; x <= xMax + 1e-6 && out.length < 50; x += p) out.push(Math.round(x * 10) / 10 || 0);
  return out;
}

/** Largo × ancho de un defecto en cm, con coma decimal («25 × 12,5 cm»); '' si no tiene medidas. */
export function medidaDef(x) {
  if (!x || (!x.largo && !x.ancho)) return '';
  const f = (v) => { const n = num(v); return n === null ? (v ? String(v) : '?') : fmt(n, 1); };
  return `${f(x.largo)} × ${f(x.ancho)} cm`;
}

/* ---------------------------- Versión de los datos ---------------------------- */

/** Versión de las claves/unidades del informe. Subirla al cambiarlas y adaptar migrarDatos(). */
export const DATA_V = 2;

/**
 * Adapta un informe guardado con una versión anterior (los borradores viven en los teléfonos y
 * el consolidado importa informes de otros teléfonos). Devuelve true si cambió algo.
 * v2: largo y ancho de los defectos pasan de metros a centímetros.
 */
export function migrarDatos(d) {
  let ch = false;
  if (!d.gases || typeof d.gases !== 'object') { d.gases = { o2: '', lel: '', h2s: '', co: '' }; ch = true; }
  ['registros', 'participantes', 'instrumentos', 'fotosMh'].forEach((k) => { if (!Array.isArray(d[k])) { d[k] = []; ch = true; } });
  const v = num(d.DATA_V) ?? 1;
  if (v < 2) {
    for (const r of d.registros) {
      for (const x of r.defectos || []) {
        ['largo', 'ancho'].forEach((k) => { const n = num(x[k]); if (n !== null) x[k] = fmt(n * 100, 1); });
      }
    }
  }
  if (v < DATA_V) { d.DATA_V = DATA_V; ch = true; }
  return ch;
}

/** Texto de la posición de un defecto: «Toda la circunferencia», «135°–180°», «90°, 270°». */
export function posTxt(def) {
  if (def.toda) return 'Toda la circ.';
  const p = (def.pos || []).map(Number).sort((a, b) => a - b);
  if (!p.length) return '';
  if (p.length === 1) return `${p[0]}°`;
  const contiguo = p.every((x, i) => i === 0 || x - p[i - 1] === 45);
  return contiguo ? `${p[0]}°–${p[p.length - 1]}°` : p.map((x) => `${x}°`).join(', ');
}

/* ---------------------------- Semáforo ---------------------------- */

export function umbrales(s) {
  const a = s.forms.acueducto || {};
  return { am: num(a.amarillo), ro: num(a.rojo) };
}

/** 0 verde, 1 amarillo, 2 rojo; null si no hay valor o no hay umbrales. */
export function nivel(v, s) {
  if (v === null || v === undefined) return null;
  const { am, ro } = umbrales(s);
  if (ro !== null && v < ro) return 2;
  if (am !== null && v < am) return 1;
  if (am !== null || ro !== null) return 0;
  return null;
}
export const lvCls = (n) => (n === null || n === undefined ? '' : `lv${n}`);

export const nominal = (d, s) => num(d.espesorNominal) ?? num(s.forms.acueducto.nominal);

/* ---------------------------- Registros ---------------------------- */

export function regStats(r, d, s) {
  const nom = nominal(d, s);
  const vals = ANG.map((a) => num(r.esp && r.esp[a]));
  let min = null;
  let minAng = null;
  vals.forEach((v, i) => { if (v !== null && (min === null || v < min)) { min = v; minAng = ANG[i]; } });
  const prom = avg(vals);
  const n = vals.filter((v) => v !== null).length;
  const sl = ANG.filter((a) => r.sl && r.sl[a]).length;
  return {
    vals, min, minAng, prom, n, sl,
    pct: min !== null && nom ? (min / nom) * 100 : null,
    lv: nivel(min, s),
    fotos: (r.fotos || []).length,
    def: (r.defectos || []).length,
    boq: (r.boquillas || []).length
  };
}

export const pctTxt = (v, d, s) => {
  const nom = nominal(d, s);
  return v !== null && nom ? `${fmt((v / nom) * 100, 0)} %` : '';
};

export function sortedRegs(d) {
  return [...(d.registros || [])].sort((a, b) => (num(a.pk) ?? 0) - (num(b.pk) ?? 0) || String(a.hora).localeCompare(String(b.hora)));
}

export function lastPk(d) {
  const r = sortedRegs(d);
  return r.length ? num(r[r.length - 1].pk) : null;
}

/** Progresiva sugerida para el próximo registro: último registro + paso. */
export function nextPk(d, s) {
  const lp = lastPk(d);
  const p = num(d.paso) ?? num(s.forms.acueducto.paso) ?? 15;
  if (lp === null) return 0;
  return Math.round((lp + p) * 10) / 10;
}

/** Resumen de todo el informe. */
export function informeStats(d, s) {
  const regs = sortedRegs(d);
  let min = null;
  let minReg = null;
  let nAm = 0;
  let nRo = 0;
  let fotos = (d.fotosMh || []).length;
  let def = 0;
  let boq = 0;
  const defTipos = {};
  const perfil = [];
  for (const r of regs) {
    const st = regStats(r, d, s);
    if (st.min !== null && (min === null || st.min < min)) { min = st.min; minReg = { r, st }; }
    if (st.lv === 1) nAm++;
    if (st.lv === 2) nRo++;
    fotos += st.fotos;
    def += st.def;
    boq += st.boq;
    (r.defectos || []).forEach((x) => { const t = x.tipo || 'Otro'; defTipos[t] = (defTipos[t] || 0) + 1; });
    perfil.push({ pk: num(r.pk), min: st.min, lv: st.lv });
  }
  const lp = regs.length ? num(regs[regs.length - 1].pk) : null;
  const pkFin = num(d.pkFinal) ?? lp;
  const ent = hmToMin(d.entrada);
  const sal = hmToMin(d.salida);
  let dentro = null;
  if (ent !== null && sal !== null) dentro = sal >= ent ? sal - ent : sal + 1440 - ent;
  // ritmo: tiempo dentro ÷ registros; sin hora de salida, el intervalo medio entre las horas de los registros
  let ritmo = dentro !== null && regs.length ? dentro / regs.length : null;
  let ritmoEntreReg = false;
  const horas = regs.map((r) => hmToMin(r.hora)).filter((x) => x !== null);
  if (ritmo === null && horas.length >= 2) {
    let span = horas[horas.length - 1] - horas[0];
    if (span < 0) span += 1440; // pasó la medianoche
    if (span > 0) { ritmo = span / (horas.length - 1); ritmoEntreReg = true; }
  }
  return {
    regs, n: regs.length, min, minReg, nAm, nRo, fotos, def, boq, defTipos, perfil, lastPk: lp, pkFin,
    longitud: pkFin, dentro, ritmo, ritmoEntreReg,
    pct: min !== null && nominal(d, s) ? (min / nominal(d, s)) * 100 : null,
    lv: nivel(min, s)
  };
}

/* ---------------------------- Plan del recorrido ---------------------------- */

/** Progresivas previstas desde `desde` cada `paso` hasta la meta (incluida). */
export function posiciones(meta, paso, desde = 0) {
  const out = [];
  if (!(meta > 0) || !(paso > 0)) return out;
  for (let p = desde; p < meta - 1e-6 && out.length < 500; p += paso) out.push(Math.round(p * 10) / 10);
  if (desde <= meta + 1e-6) out.push(meta);
  return out;
}

/** Estimado antes de entrar (supuestos de Ajustes). */
export function planEstimado(d, s) {
  const A = s.forms.acueducto;
  const meta = num(d.meta);
  const paso = num(d.paso) ?? num(A.paso);
  const minReg = num(A.minReg) ?? 10;
  const vel = num(A.vel) ?? 10;
  if (!(meta > 0) || !(paso > 0)) return null;
  const pos = posiciones(meta, paso);
  const tReg = pos.length * minReg;
  const walk = vel > 0 ? (2 * meta) / vel : 0;
  const total = tReg + walk;
  const ent = hmToMin(d.entrada);
  const base = ent ?? nowMin();
  const salida = base + total;
  const lim = hmToMin(d.horaLimite);
  return {
    meta, paso, minReg, vel, n: pos.length, pos, tReg, walk, total,
    entrada: base, entradaReal: ent !== null, salida,
    limite: lim, okLimite: lim === null ? null : salida <= lim,
    rango: pos.length > 1 ? `${fmtPK(0)} a ${fmtPK(pos[pos.length - 2])} cada ${fmt(paso, 1)} m${pos[pos.length - 1] !== pos[pos.length - 2] + paso ? `, más ${fmtPK(meta)}` : ''}` : fmtPK(meta)
  };
}

/** Avance y ritmo reales dentro del tubo. */
export function progreso(d, s) {
  const A = s.forms.acueducto;
  const ent = hmToMin(d.entrada);
  const regs = sortedRegs(d);
  if (ent === null || !regs.length) return null;
  const meta = num(d.meta);
  const paso = num(d.paso) ?? num(A.paso) ?? 15;
  const vel = num(A.vel) ?? 10;
  const minRegAj = num(A.minReg) ?? 10;
  const last = num(regs[regs.length - 1].pk) ?? 0;
  const k = regs.length;
  const horas = regs.map((r) => hmToMin(r.hora)).filter((x) => x !== null).sort((a, b) => a - b);
  let ritmo = null;
  if (horas.length >= 2) ritmo = (horas[horas.length - 1] - horas[0]) / (horas.length - 1);
  const ritmoReal = ritmo !== null && ritmo > 0;
  if (!ritmoReal) ritmo = minRegAj + paso / vel;
  const sal = hmToMin(d.salida);
  let ahora = sal ?? nowMin();
  if (horas.length && ahora < horas[horas.length - 1] - 600) ahora += 1440; // pasó la medianoche
  const ref = Math.max(ahora, horas.length ? horas[horas.length - 1] : ent);
  const out = { last, k, ritmo, ritmoReal, meta, paso, pct: meta > 0 ? Math.min(100, (last / meta) * 100) : null };
  if (meta > 0) {
    const rest = last < meta - 1e-6 ? posiciones(meta, paso, last + paso) : [];
    out.previstos = k + rest.length;
    out.restantes = rest.length;
    const fin = ref + rest.length * ritmo + (vel > 0 ? meta / vel : 0);
    out.salidaEst = fin;
    const lim = hmToMin(d.horaLimite);
    out.limite = lim;
    if (lim !== null && fin > lim) {
      // hasta dónde se llega antes de la hora límite (contando el regreso)
      let t = ref;
      let reach = last;
      for (const p of rest) {
        t += ritmo;
        if (t + (vel > 0 ? p / vel : 0) > lim) break;
        reach = p;
      }
      out.alcance = reach;
      // paso necesario para llegar a la meta a tiempo
      const tReg0 = Math.max(ritmo - paso / vel, 1);
      const falta = meta - last;
      const avail = lim - ref - (vel > 0 ? (falta + meta) / vel : 0);
      const cnt = Math.floor(avail / tReg0);
      if (cnt >= 1 && falta > 0) {
        const p2 = Math.ceil(falta / cnt / 5) * 5;
        if (p2 > paso) out.pasoSugerido = p2;
      }
    }
  }
  return out;
}

/* ---------------------------- Ubicación en la línea ---------------------------- */

export function mhAbs(s, id) {
  const m = (s.forms.acueducto.manholes || []).find((x) => x.id === id);
  return m ? num(m.abs) : null;
}

/** Función que pasa una progresiva local a abscisa de la línea (o null si faltan datos). */
export function abscisaFn(d, s) {
  const a = mhAbs(s, d.mh);
  const b = mhAbs(s, d.hacia);
  if (a === null || b === null || a === b) return null;
  const sign = b > a ? 1 : -1;
  return (pk) => (pk === null || pk === undefined ? null : a + sign * pk);
}

export const hm = minToHM;
