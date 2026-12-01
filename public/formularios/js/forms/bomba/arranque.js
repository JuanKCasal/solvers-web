// Mantenimiento de bombas · paso «Puesta en marcha» (propuesta §3.13). Partes especiales del paso:
// - slotArrPre: lista previa al arranque; «Guarda» y «Sentido de giro» salen marcados del paso Montaje mientras no se toquen.
// - slotArrLect: lecturas de arranque en el tiempo (0, 15, 30, 60 min y luego cada 30), una tarjeta por lectura: proceso
//   (presiones, caudal, rpm), eléctrico (corriente por fase y tensión, si el accionador es un motor eléctrico), temperaturas
//   de cojinetes (bomba con API 610; motor solo se informa), sello y ruido. Los criterios están en calc.js (arrStats).
// Resultado, representante del cliente, vibración (reporte de terceros) y fotos son campos del esquema (schema.js).
import { getSettings } from '../../storage.js';
import { confirmBox, icon } from '../../ui.js';
import { esc, uid, num, fmt } from '../../util.js';
import { arrStats, arrBase, COLS_ARR, SELLO_ARR, RUIDO_ARR, MIN_ARR, T_MAX, T_SUBE, DESB_MAX, TENS_TOL, resTxt, resCls } from './calc.js';

const pill = (r) => (r === null || r === undefined ? '' : `<span class="pill ${resCls(r)}">${resTxt(r)}</span>`);
const f1 = (x) => fmt(x, 1);
const ok = (r) => (r === null || r === undefined ? '' : ` ${resTxt(r)}`);

export function slotArrPre(el, ctx) {
  const d = ctx.d;
  const P = arrBase(d);
  function render() {
    const st = arrStats(d, getSettings());
    el.innerHTML = `
      <p class="req-n" data-pren>${pill(st.preOk ? true : null)} ${st.preN} de ${st.pre.length} verificados</p>
      <div class="pre-l">${st.pre.map((x) => `<label class="chk pre"><input type="checkbox" data-pre="${x.k}" ${x.on ? 'checked' : ''}> <span>${esc(x.l)}${x.auto ? ' <small class="tag">del paso Montaje</small>' : ''}</span></label>`).join('')}</div>`;
  }
  el.addEventListener('change', (e) => {
    const t = e.target.closest('[data-pre]');
    if (!t) return;
    P.pre[t.dataset.pre] = t.checked;
    ctx.changed('arr.pre');
    render();
    const nt = el.querySelector(`[data-pre="${t.dataset.pre}"]`);
    if (nt) nt.focus();
  });
  render();
  return {
    refresh(k) {
      if (k === 'arr.pre' || k === 'arr.lect' || k === 'fotos') return;
      if (k === undefined || k === 'bomba.sello') render();
    }
  };
}

export function slotArrLect(el, ctx) {
  const d = ctx.d;
  const P = arrBase(d);
  const L = P.lect;

  const unidad = (c) => (c.u === 'pres' ? P.presU || 'bar' : c.u);
  function campo(r, i, c) {
    const prev = i > 0 ? L[i - 1][c.k] : '';
    const u = unidad(c);
    const lab = ((d.bomba || {}).acc || {}).tipo === 'Turbina' ? c.l.replace('Motor', 'Turbina') : c.l;
    return `<label class="ft" data-c="${i}.${c.k}"><span>${esc(c.c || lab)}${u ? ` <small>${esc(u)}</small>` : ''}</span><input type="text" inputmode="decimal" data-al="${i}" data-f="${c.k}" value="${esc(r[c.k] ?? '')}" placeholder="${esc(prev || '')}" aria-label="Lectura ${i + 1}: ${esc(lab)}${u ? ` (${esc(u)})` : ''}"></label>`;
  }
  function seg(r, i, f, opts, lab) {
    return `<div class="fld"><span class="lbl" id="al-${f}-${i}">${lab}</span><div class="seg wrap" role="group" aria-labelledby="al-${f}-${i}">${opts.map((o) => `<button type="button" data-als="${i}" data-f="${f}" data-v="${esc(o)}" class="${r[f] === o ? 'on' : ''}" aria-pressed="${r[f] === o}">${esc(o)}</button>`).join('')}</div></div>`;
  }
  function render() {
    const st = arrStats(d, getSettings());
    const grupos = [['proc', 'Proceso'], ...(st.elec ? [['elec', 'Eléctrico']] : []), ['temp', 'Temperatura de cojinetes']];
    el.innerHTML = `
      ${L.map((r, i) => `<div class="lc" data-lc="${i}">
        <div class="lc-h"><span class="lc-t">Lectura ${i + 1}</span>
          <label class="lc-min"><input type="text" inputmode="numeric" data-al="${i}" data-f="min" value="${esc(r.min ?? '')}" aria-label="Lectura ${i + 1}: minuto desde el arranque"> min</label>
          <button type="button" class="icon-btn danger" data-aldel="${i}" aria-label="Quitar la lectura ${i + 1}">${icon.trash}</button></div>
        ${grupos.map(([g, gl]) => `<span class="lc-g">${gl}</span><div class="foot4">${COLS_ARR.filter((c) => c.g === g).map((c) => campo(r, i, c)).join('')}</div>`).join('')}
        ${seg(r, i, 'sello', SELLO_ARR, 'Sello / empaquetadura')}
        ${seg(r, i, 'ruido', RUIDO_ARR, 'Ruido')}
        <p class="help" data-alres="${i}"></p></div>`).join('')}
      <button type="button" class="btn dash sm" data-aladd>${icon.plus} Lectura${L.length ? '' : ' al arrancar (0 min)'}</button>
      <p class="help" data-altot></p>`;
    paint();
  }
  function paint() {
    const st = arrStats(d, getSettings());
    const u = P.presU || 'bar';
    st.lect.forEach((x, i) => {
      Object.keys(x.res).forEach((k) => {
        const c = el.querySelector(`[data-c="${i}.${k}"]`);
        if (c) c.classList.toggle('x', x.res[k] === false);
      });
      const h = el.querySelector(`[data-alres="${i}"]`);
      if (!h) return;
      const p = [];
      if (st.elec && x.iMax !== null) p.push(`I máx. ${f1(x.iMax)} A${st.iPlaca !== null ? ` (placa ${f1(st.iPlaca)})${ok(x.rI)}` : ''}${x.desb !== null ? ` · desbalance ${fmt(x.desb, 1)} %${ok(x.rDesb)}` : ''}`);
      if (st.elec && x.dV !== null) p.push(`tensión ${x.dV >= 0 ? '+' : ''}${fmt(x.dV, 1)} % de la placa${ok(x.res.v)}`);
      const tb = ['bLA', 'bLOA'].map((k) => x.v[k]).filter((v) => v !== null);
      if (tb.length) p.push(`bomba máx. ${f1(Math.max(...tb))} °C${ok(['bLA', 'bLOA'].some((k) => x.res[k] === false) ? false : true)}`);
      if (x.v.pSuc !== null && x.v.pDes !== null) p.push(`ΔP ${f1(x.v.pDes - x.v.pSuc)} ${u}`);
      if (x.rSello === false) p.push('fuga del sello ✖');
      if (x.rRuido === false) p.push(`${x.r.ruido.toLowerCase()} ✖`);
      h.textContent = p.join(' · ');
      h.className = `help ${x.r0 === false ? 'warn-t' : ''}`;
      const card = el.querySelector(`[data-lc="${i}"]`);
      if (card) card.classList.toggle('x', x.r0 === false);
    });
    const t = el.querySelector('[data-altot]');
    if (!t) return;
    const crit = [`Bomba: < ${T_MAX} °C y ≤ ${T_SUBE} °C sobre el ambiente${st.amb !== null ? ` (${f1(st.amb)} °C)` : ' (anota la temperatura ambiente)'}, API 610; el accionador solo se informa`,
      st.elec && `corriente ≤ placa${st.iPlaca === null ? ' (falta en «Bomba»)' : ''} y desbalance ≤ ${DESB_MAX} %`,
      st.elec && `tensión ±${TENS_TOL} % de la placa${st.vPlaca === null ? ' (falta en «Bomba»)' : ''}, NEMA MG-1`].filter(Boolean).join('; ');
    const est = st.estab ? ` Últimas dos lecturas: variación ${f1(st.estab.dT)} °C en ${fmt(st.estab.dt, 0)} min.` : '';
    t.textContent = `${st.nLect ? `${st.nLect} lectura${st.nLect > 1 ? 's' : ''}${st.dur !== null ? ` hasta ${fmt(st.dur, 0)} min` : ''}${st.nFuera ? ` · ${st.nFuera} con algo fuera de criterio` : ''}.${est} ` : 'Lecturas a los 0, 15, 30 y 60 min y luego cada 30, hasta que las temperaturas se estabilicen. '}Criterios: ${crit}.`;
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-al]');
    if (!t) return;
    L[+t.dataset.al][t.dataset.f] = t.value;
    ctx.changed('arr.lect');
    paint();
  });
  el.addEventListener('click', async (e) => {
    const sb = e.target.closest('[data-als]');
    if (sb) {
      const r = L[+sb.dataset.als];
      r[sb.dataset.f] = r[sb.dataset.f] === sb.dataset.v ? '' : sb.dataset.v;
      sb.parentElement.querySelectorAll('button').forEach((b) => { const on = b.dataset.v === r[sb.dataset.f]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      ctx.changed('arr.lect');
      paint();
      return;
    }
    if (e.target.closest('[data-aladd]')) {
      const prev = L.length ? num(L[L.length - 1].min) : null;
      let min = '';
      if (!L.length) min = '0';
      else if (prev !== null) { const sig = MIN_ARR.find((m) => m > prev); min = String(sig !== undefined ? sig : prev + 30); }
      L.push({ id: uid(), min, sello: '', ruido: '' });
      ctx.changed('arr.lect');
      render();
      const inp = el.querySelector(`[data-al="${L.length - 1}"][data-f="pSuc"]`);
      if (inp) inp.focus();
      return;
    }
    const x = e.target.closest('[data-aldel]');
    if (x) {
      const r = L[+x.dataset.aldel];
      if (COLS_ARR.some((c) => String(r[c.k] || '').trim()) && !(await confirmBox({ title: '¿Quitar esta lectura?', ok: 'Quitar', danger: true }))) return;
      L.splice(+x.dataset.aldel, 1);
      ctx.changed('arr.lect');
      render();
    }
  });
  render();
  return {
    refresh(k) {
      if (k === 'arr.lect' || k === 'arr.pre' || k === 'fotos') return;
      if (k === undefined || k === 'arr.presU' || k === 'bomba.acc.tipo') render();
      else if (k === 'arr.amb' || String(k).startsWith('bomba.acc')) paint();
    }
  };
}
