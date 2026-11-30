// Mantenimiento de bombas · Mediciones «encontrado / dejado» con criterio y fuente (propuesta §3.6 y §3.10).
// Cada tarjeta: valor encontrado, dejado, criterio del perfil (o del fabricante) y resultado ✔/✖.
// La columna «anterior» la llenará el Historial por TAG (pendiente).
import { getSettings } from '../../storage.js';
import { openSheet, toast } from '../../ui.js';
import { esc, num, fmt } from '../../util.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen } from '../../unidades.js';
import { medStats, evalMed, medDe, valTxt, critTxt, resTxt, resCls, mmTxt, AJ_EJE, AJ_ALOJ, critPerfil } from './calc.js';

const ETAPAS = [{ v: 'enc', l: 'Encontrado' }, { v: 'dej', l: 'Dejado' }];

function detalle(r, et, s) {
  const val = r[et];
  if (val.v === null) return '';
  if (r.m.kind === 'anillo' && val.det) return `Ø carcasa ${mmTxt(val.det.c)} − Ø impulsor ${mmTxt(val.det.i)}`;
  if (r.m.kind === 'asiento' && val.all.length) return `Ø ${val.all.map((x) => mmTxt(x)).join(' / ')}${val.oval !== null ? ` · oval. ${mmTxt(val.oval)}` : ''}`;
  if (r.m.kind === 'tirEje' && val.deEje) return `del levantamiento del eje (${val.deEje})`;
  if (r.m.kind === 'fases' && val.r) return `${val.r.map((x) => fmt(x, 3)).join(' / ')} Ω`;
  void s;
  return '';
}

export function cardMed(r, s) {
  const { m } = r;
  const fila = (et, lab) => {
    const v = r[et].v;
    const res = et === 'enc' ? r.rEnc : r.rDej;
    const det = detalle(r, et, s);
    return `<div class="mrow"><span class="ml">${lab}</span><span class="mv ${resCls(res)}">${v !== null ? `<b>${esc(valTxt(v, m, s, { ambas: false }))}</b>${m.kind !== 'num' && m.kind !== 'fases' ? `<small>${esc(valTxt(v, m, s).replace(/^[^(]*\(|\)$/g, ''))}</small>` : ''}` : '—'}</span>${det ? `<small class="md">${esc(det)}</small>` : ''}</div>`;
  };
  const head = r.rEnc === false || r.rDej === false ? 'lv2' : r.rEnc === true || r.rDej === true ? 'lv0' : '';
  const pill = r.rDej !== null ? `<span class="pill ${resCls(r.rDej)}">Dejado ${resTxt(r.rDej)}</span>` : r.rEnc !== null ? `<span class="pill ${resCls(r.rEnc)}">${resTxt(r.rEnc)}</span>` : '';
  return `<button type="button" class="mcard ${head}" data-med="${m.key}">
    <span class="mh"><span class="mt"><b>${esc(m.label)}</b>${m.sub ? `<small>${esc(m.sub)}</small>` : ''}</span>${pill}</span>
    ${fila('enc', 'Encontrado')}${fila('dej', 'Dejado')}
    <span class="mc">${r.c ? `${r.c.fab ? '<b>Fabricante</b> · ' : ''}${esc(critTxt(r.c, m, s))}${r.c.fuente && !r.c.fab ? ` · ${esc(r.c.fuente)}` : ''}` : 'Sin criterio en este perfil'}</span>
  </button>`;
}

export function slotMediciones(el, ctx) {
  const d = ctx.d;
  if (!d.med || typeof d.med !== 'object') d.med = {};

  function render() {
    const s = getSettings();
    const st = medStats(d, s);
    let grupo = '';
    const cards = st.rows.map((r) => {
      const h = r.m.grupo !== grupo ? `<h3 class="sub">${esc(r.m.grupo)}</h3>` : '';
      grupo = r.m.grupo;
      return h + cardMed(r, s);
    }).join('');
    el.innerHTML = `
      ${st.n ? `<div class="tip ${st.out ? '' : 'ok'}"><p>${st.out ? `<span class="warn-t">✖ ${st.out} de ${st.n} fuera de criterio</span> (encontrado)` : `<span class="ok-t">✔ ${st.n} medición${st.n > 1 ? 'es' : ''} dentro de criterio</span>`}${st.nDej ? ` · dejado: ${st.outDej ? `<span class="warn-t">${st.outDej} fuera</span>` : `${st.nDej} ✔`}` : ''}</p></div>` : '<p class="help">Toca una medición para cargar lo encontrado y, después del ensamble, lo dejado. Las filas dependen del tipo de bomba (paso «Bomba»).</p>'}
      ${cards}`;
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-med]');
    if (b) hojaMedicion(b.dataset.med);
  });

  function hojaMedicion(key) {
    const s = getSettings();
    const m = medDe(key);
    const x0 = JSON.parse(JSON.stringify(d.med[key] || {}));
    ETAPAS.forEach((et) => { if (!x0[et.v] || typeof x0[et.v] !== 'object') x0[et.v] = {}; });
    let et = 'enc';
    const u = unidadCaptura(s);
    const uD = unidadCaptura(s, true);
    const lenIn = (k, mm, lab, big) => `<div class="inp-unit"><input type="text" inputmode="decimal" data-mk="${k}" value="${esc(editarLen(mm, s, big))}" aria-label="${esc(lab)}"><span class="unit">${esc(ETIQUETA[big ? uD : u])}</span></div>`;
    const numIn = (k, v, lab, unit) => `<div class="inp-unit"><input type="text" inputmode="decimal" data-mk="${k}" value="${esc(v ?? '')}" aria-label="${esc(lab)}"><span class="unit">${esc(unit)}</span></div>`;
    const cp = critPerfil(key, d, s) || {};

    const campos = () => {
      const e = x0[et];
      switch (m.kind) {
        case 'anillo': {
          const c = Array.isArray(e.c) ? e.c : ['', '', ''];
          const i = Array.isArray(e.i) ? e.i : ['', '', ''];
          const pos = ['Pos. 1', 'Pos. 2 (120°)', 'Pos. 3 (240°)'];
          return `<div class="fld"><span class="lbl">Ø interior del anillo de carcasa <small>(usa el mayor)</small></span>${pos.map((p, k) => `<div class="trow pt-row two"><span>${p}</span>${lenIn(`c.${k}`, c[k], `Ø carcasa ${p}`, true)}</div>`).join('')}</div>
            <div class="fld"><span class="lbl">Ø exterior del cuello del impulsor <small>(usa el menor)</small></span>${pos.map((p, k) => `<div class="trow pt-row two"><span>${p}</span>${lenIn(`i.${k}`, i[k], `Ø impulsor ${p}`, true)}</div>`).join('')}</div>`;
        }
        case 'asiento': return `<div class="fld"><span class="lbl">Ø medido</span><div class="trow pt-row two"><span>a 0°</span>${lenIn('a0', e.a0, 'Ø a 0°', true)}</div><div class="trow pt-row two"><span>a 90°</span>${lenIn('a90', e.a90, 'Ø a 90°', true)}</div></div>`;
        case 'holgura2': return `<div class="fld half"><span class="lbl">Ø interior (buje)</span>${lenIn('c', e.c, 'Ø interior', true)}</div><div class="fld half"><span class="lbl">Ø del eje / camisa</span>${lenIn('e', e.e, 'Ø eje', true)}</div>`;
        case 'fases': return `<div class="fld"><span class="lbl">Resistencia por fase</span>${['r1', 'r2', 'r3'].map((k, n) => `<div class="trow pt-row two"><span>Fase ${n + 1}</span>${numIn(k, e[k], `Fase ${n + 1}`, 'Ω')}</div>`).join('')}</div>`;
        case 'num': return `<div class="fld"><span class="lbl">Valor</span>${numIn('v', e.v, m.label, m.unit)}</div>`;
        case 'tirEje': return `<div class="fld"><span class="lbl">TIR</span>${lenIn('v', e.v, m.label, false)}<small class="help">Vacío = se toma del levantamiento del eje (estaciones de ${esc(m.fn.join(', '))}).</small></div>`;
        default: return `<div class="fld"><span class="lbl">Valor</span>${lenIn('v', e.v, m.label, !!m.big)}</div>`;
      }
    };
    const extra = () => {
      if (m.kind === 'perp') return `<div class="fld half"><span class="lbl">Ø del alojamiento</span><div class="inp-unit"><input type="text" inputmode="decimal" data-mx="dAloj" value="${esc(x0.dAloj || '')}" aria-label="Ø del alojamiento en mm"><span class="unit">mm</span></div></div>`;
      if (m.kind === 'asiento') {
        const opts = m.lado === 'aloj' ? AJ_ALOJ : AJ_EJE;
        const aj = x0.ajuste || cp.ajuste || opts[0];
        return `<div class="fld half"><span class="lbl">Ø nominal</span><div class="inp-unit"><input type="text" inputmode="decimal" data-mx="nom" value="${esc(x0.nom || '')}" aria-label="Ø nominal en mm"><span class="unit">mm</span></div></div>
          <div class="fld half"><span class="lbl">Ajuste</span><div class="seg" role="group" data-maj>${opts.map((o) => `<button type="button" data-v="${o}" class="${aj === o ? 'on' : ''}">${o}</button>`).join('')}</div></div>`;
      }
      return '';
    };
    const fab = x0.crit || {};
    const { el: sh, close } = openSheet({
      title: m.label,
      body: `<div class="grid">
        ${extra()}
        <div class="fld"><div class="seg" role="group" aria-label="Etapa" data-met>${ETAPAS.map((x) => `<button type="button" data-v="${x.v}" class="${et === x.v ? 'on' : ''}" aria-pressed="${et === x.v}">${x.l}</button>`).join('')}</div></div>
        <div id="mCampos" class="grid sub-grid">${campos()}</div>
        <div class="mres" id="mRes" aria-live="polite"></div>
        <details class="fab" ${fab.min || fab.max ? 'open' : ''}><summary>¿Valor del fabricante? Reemplazar criterio</summary>
          <div class="grid">
            <div class="fld half"><span class="lbl">Mínimo</span>${m.kind === 'num' || m.kind === 'fases' ? numIn('min', fab.min, 'Mínimo del fabricante', m.unit).replace('data-mk', 'data-mf') : lenIn('min', fab.min, 'Mínimo del fabricante', m.kind === 'asiento' || !!m.big).replace('data-mk', 'data-mf')}</div>
            <div class="fld half"><span class="lbl">Máximo</span>${m.kind === 'num' || m.kind === 'fases' ? numIn('max', fab.max, 'Máximo del fabricante', m.unit).replace('data-mk', 'data-mf') : lenIn('max', fab.max, 'Máximo del fabricante', m.kind === 'asiento' || !!m.big).replace('data-mk', 'data-mf')}</div>
            <div class="fld"><span class="lbl">Fuente</span><input type="text" data-mfs value="${esc(fab.fuente || '')}" placeholder="Manual del fabricante, pág. …" aria-label="Fuente del criterio del fabricante"></div>
            <p class="help">Vacíos = se usa el criterio del perfil. El PDF dice «Fabricante» en esta fila.</p>
          </div></details>
        <div class="fld"><label class="lbl" for="mObs">Observación <small>(opcional)</small></label><input id="mObs" type="text" value="${esc(x0.obs || '')}"></div>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>'
    });
    const big = (k) => m.kind === 'anillo' || m.kind === 'asiento' || m.kind === 'holgura2' ? true : k === 'v' ? !!m.big : false;
    const leer = () => {
      const e = x0[et];
      sh.querySelectorAll('[data-mk]').forEach((inp) => {
        const k = inp.dataset.mk;
        const val = m.kind === 'num' || m.kind === 'fases' ? (num(inp.value) !== null ? inp.value.trim().replace('.', ',') : '') : leerLen(inp.value, s, big(k.split('.')[0]));
        if (k.includes('.')) { const [a, n] = k.split('.'); if (!Array.isArray(e[a])) e[a] = ['', '', '']; e[a][+n] = val; } else e[k] = val;
      });
      sh.querySelectorAll('[data-mx]').forEach((inp) => { x0[inp.dataset.mx] = num(inp.value) !== null ? inp.value.trim().replace('.', ',') : ''; });
      const fb = { fuente: sh.querySelector('[data-mfs]').value.trim() };
      sh.querySelectorAll('[data-mf]').forEach((inp) => {
        fb[inp.dataset.mf] = m.kind === 'num' || m.kind === 'fases' ? (num(inp.value) !== null ? inp.value.trim().replace('.', ',') : '') : leerLen(inp.value, s, m.kind === 'asiento' || !!m.big);
      });
      x0.crit = num(fb.min) !== null || num(fb.max) !== null ? fb : null;
      x0.obs = sh.querySelector('#mObs').value.trim();
    };
    const calc = () => {
      leer();
      const tmp = { ...d, med: { ...d.med, [key]: x0 } };
      const r = evalMed(m, tmp, s);
      const val = r[et];
      const res = et === 'enc' ? r.rEnc : r.rDej;
      let t = '';
      if (val.v !== null) t += `<p class="mres-v ${resCls(res)}"><span>${m.kind === 'anillo' || m.kind === 'holgura2' ? 'Holgura diametral' : m.kind === 'fases' ? 'Desequilibrio' : 'Valor'}</span><b>${esc(valTxt(val.v, m, s))}</b> ${resTxt(res)}</p>`;
      if (r.c) {
        t += `<p class="help"><b>Criterio${r.c.fab ? ' · fabricante' : ''}:</b> ${esc(critTxt(r.c, m, s))}${r.c.fuente ? ` (${esc(r.c.fuente)})` : ''}`;
        if (m.kind === 'anillo' && r.c.dImp !== undefined) t += `<br>Ø del elemento giratorio ${esc(mmTxt(r.c.dImp))} mm → holgura mínima ${esc(mmTxt(r.c.min))} mm (tabla de ⚙)${r.c.factor ? `; cambiar al llegar a ${fmt(r.c.factor, 1)} × la mínima` : ''}.`;
        t += '</p>';
      } else t += '<p class="help">Sin criterio en este perfil: se registra el valor. Puedes cargar el del fabricante abajo.</p>';
      sh.querySelector('#mRes').innerHTML = t;
    };
    sh.addEventListener('input', calc);
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('[data-met] button');
      if (b && b.dataset.v !== et) {
        leer();
        et = b.dataset.v;
        sh.querySelectorAll('[data-met] button').forEach((q) => { const on = q === b; q.classList.toggle('on', on); q.setAttribute('aria-pressed', String(on)); });
        sh.querySelector('#mCampos').innerHTML = campos();
        calc();
        return;
      }
      const a = e.target.closest('[data-maj] button');
      if (a) {
        x0.ajuste = a.dataset.v;
        sh.querySelectorAll('[data-maj] button').forEach((q) => q.classList.toggle('on', q === a));
        calc();
      }
    });
    calc();
    sh.querySelector('[data-ok]').onclick = () => {
      leer();
      d.med[key] = x0;
      close('ok');
      ctx.changed('med');
      render();
      toast('Medición guardada');
    };
  }

  render();
  return { refresh: (k) => { if (k === 'eje' || k === 'bomba.tipo' || k === 'perfil') render(); } };
}
