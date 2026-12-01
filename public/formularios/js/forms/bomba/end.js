// Mantenimiento de bombas · paso «Ensayos no destructivos» (propuesta §3.7), si se marcó en General → Alcance.
// Una ficha por ensayo: pieza, método (VT, PT, MT, UT, dureza), zona, resultado, indicaciones o valor, N° de reporte,
// inspector y nivel, fotos (indicaciones y reporte) y observación. «Rechazable» pasa solo al Diagnóstico.
import { openSheet, confirmBox, toast, icon } from '../../ui.js';
import { delFoto } from '../../photos.js';
import { esc, uid } from '../../util.js';
import { slotFotos } from './fotos.js';
import { endStats, METODOS_END, RES_END, resEndCls, NIVELES_END, PIEZAS_END, metodoTxt } from './calc.js';

const nuevoEns = (o = {}) => ({ id: uid(), pieza: '', metodo: '', zona: '', res: '', det: '', reporte: '', insp: '', nivel: '', obs: '', fotos: [], ...o });

/** Resumen de un ensayo para la lista y el PDF. */
export function resumenEns(e) {
  return [e.zona, e.det, e.reporte && 'rep. ' + e.reporte, (e.fotos || []).length ? `${e.fotos.length} foto${e.fotos.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
}

export function slotEnd(el, ctx) {
  const d = ctx.d;
  if (!d.end || typeof d.end !== 'object') d.end = {};
  const E = d.end;
  if (!Array.isArray(E.ens)) E.ens = [];

  function render() {
    const st = endStats(d);
    el.innerHTML = `
      ${st.n ? `<p class="req-n">${st.n} ensayo${st.n > 1 ? 's' : ''} · ${st.conRes} con resultado${st.rech ? ` · <span class="pill lv2">${st.rech} rechazable${st.rech > 1 ? 's' : ''}</span>` : ''}</p>
        <div class="comps">${E.ens.map((e, i) => `<button type="button" class="li comp" data-ens="${i}">
          <span class="tx"><b>${esc(e.pieza || 'Sin pieza')}${e.metodo ? ' · ' + esc(e.metodo) : ''}</b>${esc(resumenEns(e) || 'Sin datos')}</span>
          <span class="pill ${resEndCls(e.res)}">${esc(e.res || 'Pendiente')}</span></button>`).join('')}</div>`
        : '<p class="help">Una ficha por ensayo: pieza, método, zona, resultado, N° de reporte e inspector. Típico: eje (chaveteros y cambios de sección), impulsor y carcasa reparada con soldadura.</p>'}
      <div class="chips" role="group" aria-label="Ensayo rápido">${PIEZAS_END.map((p, i) => `<button type="button" class="chip sm" data-pend="${i}">${icon.plus} ${esc(p.pieza)}</button>`).join('')}</div>
      <button type="button" class="btn ghost sm" data-eadd>${icon.plus} Agregar ensayo</button>`;
  }

  el.addEventListener('click', (e) => {
    const p = e.target.closest('[data-pend]');
    if (p) { const x = PIEZAS_END[+p.dataset.pend]; hoja(null, { pieza: x.pieza, zona: x.zona, metodo: x.metodo }); return; }
    if (e.target.closest('[data-eadd]')) { hoja(null); return; }
    const b = e.target.closest('[data-ens]');
    if (b) hoja(+b.dataset.ens);
  });

  /** Hoja de un ensayo (i = null: nuevo, con valores iniciales o0). Las fotos se guardan al tocar «Guardar». */
  function hoja(i, o0 = {}) {
    const orig = i === null ? nuevoEns(o0) : E.ens[i];
    const x = JSON.parse(JSON.stringify(orig));
    if (!Array.isArray(x.fotos)) x.fotos = [];
    const fotos0 = new Set((orig.fotos || []).map((f) => f.id));
    const piezas = [...new Set([...((d.desarme || {}).comp || []).map((c) => c.nombre), ...PIEZAS_END.map((q) => q.pieza)].filter(Boolean))];
    const nombres = [...new Set((d.participantes || []).map((q) => q.nombre).filter(Boolean))];
    const seg = (k, opts, wrap = false, cls = () => '') => `<div class="seg${wrap ? ' wrap' : ''}" role="group" aria-labelledby="${k}L" data-eseg="${k}">${opts.map((o) => {
      const v = typeof o === 'string' ? o : o.v;
      const t = typeof o === 'string' ? o : o.v;
      return `<button type="button" data-v="${esc(v)}" class="${x[k] === v ? 'on ' + cls(v) : ''}" aria-pressed="${x[k] === v}"${typeof o === 'string' ? '' : ` title="${esc(o.l)}"`}>${esc(t)}</button>`;
    }).join('')}</div>`;
    const resCls = (v) => ({ 'Sin indicaciones': 's1', Aceptable: 's2', Rechazable: 's3' }[v] || '');
    const phDet = () => (x.metodo === 'Dureza' ? 'Valor medido: 220 HB…' : x.metodo === 'UT' ? 'Espesor mínimo, defectos…' : 'Indicaciones: lineal 3 mm en el chavetero…');
    const { el: sh, close } = openSheet({
      title: i === null ? 'Ensayo nuevo' : esc([x.pieza, x.metodo].filter(Boolean).join(' · ') || 'Ensayo'),
      body: `<div class="grid">
        <div class="fld"><label class="lbl" for="ePie">Pieza</label><input id="ePie" type="text" list="dl-end-piezas" value="${esc(x.pieza)}" placeholder="Eje, impulsor, carcasa…">
          <datalist id="dl-end-piezas">${piezas.map((q) => `<option value="${esc(q)}">`).join('')}</datalist></div>
        <div class="fld"><span class="lbl" id="metodoL">Método</span>${seg('metodo', METODOS_END)}<small class="help" id="eMetT">${esc(metodoTxt(x.metodo))}</small></div>
        <div class="fld"><label class="lbl" for="eZon">Zona</label><input id="eZon" type="text" value="${esc(x.zona)}" placeholder="Chaveteros, cambio de sección, soldadura…"></div>
        <div class="fld"><span class="lbl" id="resL">Resultado</span>${seg('res', RES_END, true, resCls)}</div>
        <div class="fld"><label class="lbl" for="eDet">Indicaciones o valor <small>(opcional)</small></label><input id="eDet" type="text" value="${esc(x.det)}" placeholder="${esc(phDet())}"></div>
        <div class="fld half"><label class="lbl" for="eRep">N° de reporte</label><input id="eRep" type="text" value="${esc(x.reporte)}" placeholder="END-2026-118"></div>
        <div class="fld half"><label class="lbl" for="eIns">Inspector</label><input id="eIns" type="text" list="dl-end-insp" value="${esc(x.insp)}">
          <datalist id="dl-end-insp">${nombres.map((q) => `<option value="${esc(q)}">`).join('')}</datalist></div>
        <div class="fld"><span class="lbl" id="nivelL">Nivel del inspector</span>${seg('nivel', NIVELES_END)}</div>
        <div class="fld"><span class="lbl">Fotos</span><div id="eFotos"></div></div>
        <div class="fld"><label class="lbl" for="eObs">Observación <small>(opcional)</small></label><textarea id="eObs" rows="2">${esc(x.obs || '')}</textarea></div>
      </div>`,
      foot: `${i === null ? '' : `<button type="button" class="btn ghost danger-t" data-edel>${icon.trash} Quitar</button>`}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>`,
      onClose: (why) => {
        if (why === 'ok') return;
        x.fotos.filter((f) => !fotos0.has(f.id)).forEach((f) => delFoto(f.id).catch(() => null));
      }
    });
    slotFotos(sh.querySelector('#eFotos'), { rec: ctx.rec, changed: () => {} }, {
      lista: () => x.fotos, cap: [x.pieza, x.metodo].filter(Boolean).join(' · '), boton: 'Foto de la indicación o del reporte', diferir: true
    });
    sh.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-eseg] button');
      if (b) {
        const grp = b.closest('[data-eseg]');
        const k = grp.dataset.eseg;
        x[k] = x[k] === b.dataset.v ? '' : b.dataset.v;
        grp.querySelectorAll('button').forEach((q) => {
          const on = q.dataset.v === x[k];
          q.className = on ? 'on ' + (k === 'res' ? resCls(q.dataset.v) : '') : '';
          q.setAttribute('aria-pressed', String(on));
        });
        if (k === 'metodo') { sh.querySelector('#eMetT').textContent = metodoTxt(x.metodo); sh.querySelector('#eDet').placeholder = phDet(); }
        return;
      }
      if (e.target.closest('[data-edel]')) {
        if (!(await confirmBox({ title: '¿Quitar este ensayo?', text: 'Se borran su ficha y sus fotos.', ok: 'Quitar', danger: true }))) return;
        [...(orig.fotos || []), ...x.fotos].forEach((f) => delFoto(f.id).catch(() => null));
        E.ens.splice(i, 1);
        close('ok');
        ctx.changed('end');
        render();
        toast('Ensayo quitado');
      }
    });
    sh.querySelector('[data-ok]').onclick = () => {
      const val = (id) => sh.querySelector(id).value.trim();
      x.pieza = val('#ePie');
      if (!x.pieza) { toast('Escribe la pieza ensayada'); sh.querySelector('#ePie').focus(); return; }
      x.zona = val('#eZon'); x.det = val('#eDet'); x.reporte = val('#eRep'); x.insp = val('#eIns'); x.obs = val('#eObs');
      const ahora = new Set(x.fotos.map((f) => f.id));
      (orig.fotos || []).filter((f) => !ahora.has(f.id)).forEach((f) => delFoto(f.id).catch(() => null));
      if (i === null) E.ens.push(x); else E.ens[i] = x;
      close('ok');
      ctx.changed('end');
      render();
      toast('Ensayo guardado');
    };
  }

  render();
  return { refresh: () => {} };
}
