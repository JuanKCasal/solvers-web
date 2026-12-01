// Mantenimiento de bombas · paso «Pruebas en taller» (propuesta §3.11). Partes especiales del paso:
// - slotHidLect: lecturas de la prueba hidrostática cada 5 min (de 0 a la duración), con mínimo, máximo y caída.
// - slotTemps: temperaturas de cojinetes (LA, LOA) y aceite en el tiempo durante el giro o el banco, evaluadas con
//   API 610 (< 82 °C y ≤ 40 °C sobre el ambiente) y la variación entre las dos últimas lecturas (estabilización).
// Lo demás (presiones, duración, fluido, resultado, rpm, caudal, fuga del sello) son campos del esquema (schema.js).
import { getSettings } from '../../storage.js';
import { confirmBox, icon } from '../../ui.js';
import { esc, uid, num, fmt } from '../../util.js';
import { prueStats, HID_PASO, COLS_T, T_MAX, T_SUBE, FUENTE_TEMP, resTxt, resCls } from './calc.js';

/** Asegura la forma de d.prue (informes viejos o recién migrados). */
export function prueBase(d) {
  if (!d.prue || typeof d.prue !== 'object') d.prue = {};
  const P = d.prue;
  if (!P.presU) P.presU = 'bar';
  if (!P.hid || typeof P.hid !== 'object') P.hid = {};
  if (!Array.isArray(P.hid.lect)) P.hid.lect = [];
  if (!P.giro || typeof P.giro !== 'object') P.giro = {};
  if (!Array.isArray(P.giro.obs)) P.giro.obs = [];
  if (!Array.isArray(P.giro.temps)) P.giro.temps = [];
  if (!Array.isArray(P.fotos)) P.fotos = [];
  return P;
}

const pill = (r, extra = '') => (r === null || r === undefined ? '' : `<span class="pill ${resCls(r)}">${extra}${resTxt(r)}</span>`);
const f1 = (x) => fmt(x, 1);

export function slotHidLect(el, ctx) {
  const d = ctx.d;
  const P = prueBase(d);
  function render() {
    const st = prueStats(d, getSettings());
    const u = P.presU || 'bar';
    el.innerHTML = `
      <span class="lbl">Lecturas del manómetro <small>cada ${HID_PASO} min, en ${esc(u)}</small></span>
      <div class="foot4 hl">${st.hid.lect.map((x, i) => `<label class="ft"><span>${x.min} min</span><input type="text" inputmode="decimal" data-hl="${i}" value="${esc(P.hid.lect[i] || '')}" aria-label="Presión a los ${x.min} min (${esc(u)})"></label>`).join('')}</div>
      <p class="help" data-hlres></p>`;
    paint();
  }
  function paint() {
    const st = prueStats(d, getSettings());
    const h = st.hid;
    const u = P.presU || 'bar';
    const r = el.querySelector('[data-hlres]');
    if (r) {
      r.textContent = h.nLect
        ? `${h.nLect} de ${h.lect.length} lecturas · mín. ${f1(h.min)} · máx. ${f1(h.max)} ${u}${h.caida !== null ? ` · caída ${f1(h.caida)} ${u} (primera − última)` : ''}`
        : 'La duración define cuántas lecturas hay (0, 5, 10… min).';
    }
    el.querySelectorAll('[data-hl]').forEach((inp) => {
      const v = num(inp.value);
      inp.closest('.ft').classList.toggle('x', v !== null && h.prueba !== null && v < h.prueba * 0.98);
    });
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-hl]');
    if (!t) return;
    const i = +t.dataset.hl;
    while (P.hid.lect.length <= i) P.hid.lect.push('');
    P.hid.lect[i] = t.value;
    ctx.changed('prue.hid.lect');
    paint();
  });
  render();
  return {
    refresh(k) {
      if (k === 'prue.hid.lect') return;
      if (k === undefined || k === 'prue.hid.dur' || k === 'prue.presU') render();
      else if (k === 'prue.hid.prueba') paint();
    }
  };
}

export function slotTemps(el, ctx) {
  const d = ctx.d;
  const P = prueBase(d);
  const T = P.giro.temps;
  function render() {
    el.innerHTML = `
      <span class="lbl">Temperaturas en el tiempo <small>°C · hasta que se estabilicen</small></span>
      ${T.length ? `<div class="tt"><div class="tt-h" aria-hidden="true"><span>min</span>${COLS_T.map((c) => `<span>${esc(c.l)}</span>`).join('')}<span></span></div>
        ${T.map((r, i) => `<div class="tt-r" data-tr="${i}">
          <input type="text" inputmode="decimal" data-tt="${i}" data-f="min" value="${esc(r.min ?? '')}" aria-label="Lectura ${i + 1}: minuto">
          ${COLS_T.map((c) => `<input type="text" inputmode="decimal" data-tt="${i}" data-f="${c.k}" value="${esc(r[c.k] ?? '')}" aria-label="Lectura ${i + 1}: temperatura ${esc(c.l)} (°C)">`).join('')}
          <button type="button" class="icon-btn danger" data-ttdel="${i}" aria-label="Quitar la lectura ${i + 1}">${icon.trash}</button></div>`).join('')}</div>` : ''}
      <button type="button" class="btn dash sm" data-ttadd>${icon.plus} Lectura</button>
      <p class="help" data-ttres></p>`;
    paint();
  }
  function paint() {
    const st = prueStats(d, getSettings());
    const g = st.giro;
    g.temps.forEach((t, i) => COLS_T.forEach((c) => {
      const inp = el.querySelector(`[data-tt="${i}"][data-f="${c.k}"]`);
      if (inp) inp.classList.toggle('x', t.res[c.k] === false);
    }));
    const r = el.querySelector('[data-ttres]');
    if (!r) return;
    const crit = `Criterio < ${T_MAX} °C y ≤ ${T_SUBE} °C sobre el ambiente${g.amb !== null ? ` (${f1(g.amb)} °C)` : ' (anota la temperatura ambiente)'} · ${FUENTE_TEMP.split(':')[0]}.`;
    const est = g.estab ? ` Últimas dos lecturas: variación ${f1(g.estab.dT)} °C en ${fmt(g.estab.dt, 0)} min.` : '';
    r.innerHTML = g.n ? `Máxima ${esc(f1(g.tMax))} °C ${pill(g.rT)}. ${esc(crit)}${esc(est)}` : esc(crit + ' Agrega una lectura al arrancar y luego cada 10–15 min.');
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-tt]');
    if (!t) return;
    T[+t.dataset.tt][t.dataset.f] = t.value;
    ctx.changed('prue.giro.temps');
    paint();
  });
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-ttadd]')) {
      const prev = T.length ? num(T[T.length - 1].min) : null;
      T.push({ id: uid(), min: T.length ? (prev !== null ? String(prev + 15) : '') : '0', la: '', loa: '', ac: '' });
      ctx.changed('prue.giro.temps');
      render();
      const inp = el.querySelector(`[data-tt="${T.length - 1}"][data-f="la"]`);
      if (inp) inp.focus();
      return;
    }
    const x = e.target.closest('[data-ttdel]');
    if (x) {
      const r = T[+x.dataset.ttdel];
      if (COLS_T.some((c) => String(r[c.k] || '').trim()) && !(await confirmBox({ title: '¿Quitar esta lectura?', ok: 'Quitar', danger: true }))) return;
      T.splice(+x.dataset.ttdel, 1);
      ctx.changed('prue.giro.temps');
      render();
    }
  });
  render();
  return {
    refresh(k) {
      if (k === 'prue.giro.temps') return;
      if (k === undefined) render();
      else if (k === 'prue.giro.amb') paint();
    }
  };
}
