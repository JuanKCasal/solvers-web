// Mantenimiento de bombas · paso «Diagnóstico interno» (propuesta §3.9): la lista se arma sola con lo fuera de criterio
// (recepción, eje, mediciones, END rechazables) y las fichas del desarme «Dañado» o «Reemplazar»; por cada componente se
// decide el trabajo (reparar / reemplazar / reacondicionar / dejar igual) con un detalle opcional. Sin aprobación
// intermedia del cliente: queda como registro de lo decidido. Lo de la instalación en sitio se lista aparte.
import { getSettings } from '../../storage.js';
import { openSheet, confirmBox, toast, icon } from '../../ui.js';
import { esc, uid } from '../../util.js';
import { diagStats, ACCIONES, accionCls } from './calc.js';

export function slotDiag(el, ctx) {
  const d = ctx.d;
  if (!d.diag || typeof d.diag !== 'object') d.diag = {};
  const G = d.diag;
  if (!G.trab || typeof G.trab !== 'object') G.trab = {};
  if (!Array.isArray(G.extra)) G.extra = [];
  let st = null;

  function render() {
    st = diagStats(d, getSettings());
    const cnt = ACCIONES.filter((a) => st.cuenta[a]).map((a) => `<span class="pill ${accionCls(a)}">${st.cuenta[a]} ${esc(a.toLowerCase())}</span>`).join(' ');
    el.innerHTML = `
      ${st.n ? `<p class="req-n">${st.n} componente${st.n > 1 ? 's' : ''} · ${st.dec} decidido${st.dec === 1 ? '' : 's'} ${cnt}</p>
        ${st.nSug ? `<button type="button" class="btn ghost sm" data-dsug>Reemplazar los ${st.nSug} que el desarme marcó «Reemplazar»</button>` : ''}
        <div class="dgs">${st.items.map((it, i) => `<div class="dg${it.acc ? '' : ' pend'}">
          <div class="dg-h"><b>${esc(it.nombre)}</b>${it.extra && !it.hall.length ? `<button type="button" class="icon-btn danger" data-dx="${esc(it.extra)}" aria-label="Quitar el trabajo de ${esc(it.nombre)}">${icon.trash}</button>` : ''}</div>
          ${it.hall.length ? `<ul>${it.hall.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '<p class="help">Agregado a mano (sin hallazgo).</p>'}
          <div class="chips" role="group" aria-label="Trabajo: ${esc(it.nombre)}">${ACCIONES.map((a) => `<button type="button" class="chip sm${it.acc === a ? ' on' : ''}" aria-pressed="${it.acc === a}" data-dacc="${i}" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>
          <input type="text" class="dg-det" data-ddet="${i}" value="${esc(it.det)}" placeholder="${esc(it.acc === 'Reparar' ? 'Cómo: soldadura y mecanizado, metalizado…' : 'Detalle (opcional)')}" aria-label="Detalle del trabajo: ${esc(it.nombre)}">
        </div>`).join('')}</div>`
        : '<p class="help">Sin hallazgos: no hay mediciones fuera de criterio, ensayos rechazables ni componentes dañados o para reemplazar. Agrega un trabajo si igual se hará algo (p. ej. cambio preventivo del sello).</p>'}
      <button type="button" class="btn ghost sm" data-dadd>${icon.plus} Agregar trabajo</button>
      ${st.inst.length ? `<h4 class="sub-s">Instalación en sitio · se corrige en el montaje</h4><ul class="dg-inst">${st.inst.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}`;
  }

  const guardar = (key) => {
    const t = G.trab[key] || (G.trab[key] = { acc: '', det: '' });
    return t;
  };

  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-ddet]');
    if (!t) return;
    const it = st.items[+t.dataset.ddet];
    if (!it) return;
    guardar(it.key).det = t.value;
    ctx.changed('diag');
  });

  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-dacc]');
    if (a) {
      const it = st.items[+a.dataset.dacc];
      const t = guardar(it.key);
      t.acc = t.acc === a.dataset.v ? '' : a.dataset.v;
      ctx.changed('diag');
      render();
      const b = el.querySelector(`[data-dacc="${a.dataset.dacc}"][data-v="${CSS.escape(a.dataset.v)}"]`);
      if (b) b.focus();
      return;
    }
    if (e.target.closest('[data-dsug]')) {
      st.items.filter((x) => !x.acc && x.sug).forEach((x) => { guardar(x.key).acc = x.sug; });
      ctx.changed('diag');
      render();
      return;
    }
    const dx = e.target.closest('[data-dx]');
    if (dx) {
      if (!(await confirmBox({ title: '¿Quitar este trabajo?', ok: 'Quitar', danger: true }))) return;
      const x = G.extra.find((q) => q.id === dx.dataset.dx);
      G.extra = G.extra.filter((q) => q.id !== dx.dataset.dx);
      if (x) delete G.trab[x.comp ? 'c:' + x.comp : 'x:' + x.id];
      ctx.changed('diag');
      render();
      return;
    }
    if (e.target.closest('[data-dadd]')) agregar();
  });

  /** Agregar un trabajo sin hallazgo: un componente del desarme o uno escrito a mano. */
  function agregar() {
    const enLista = new Set(st.items.map((x) => x.comp).filter(Boolean));
    const libres = ((d.desarme || {}).comp || []).filter((c) => c.id && !enLista.has(c.id));
    const { el: sh, close } = openSheet({
      title: 'Agregar trabajo',
      body: `${libres.length ? `<p class="help">Componentes del desarme:</p><div class="chips" role="group" aria-label="Componentes del desarme">${libres.map((c) => `<button type="button" class="chip sm" data-dcomp="${esc(c.id)}">${esc(c.nombre)}</button>`).join('')}</div>` : ''}
        <div class="fld" style="margin-top:12px"><label class="lbl" for="dNom">Otro componente</label><input id="dNom" type="text" placeholder="Pintura, base, acople…"></div>`,
      foot: '<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Agregar</button>'
    });
    const add = (o) => { G.extra.push({ id: uid(), ...o }); close('ok'); ctx.changed('diag'); render(); toast('Trabajo agregado'); };
    sh.addEventListener('click', (e) => {
      const c = e.target.closest('[data-dcomp]');
      if (c) add({ comp: c.dataset.dcomp, nombre: '' });
    });
    sh.querySelector('[data-ok]').onclick = () => {
      const n = sh.querySelector('#dNom').value.trim();
      if (!n) { toast('Elige un componente o escribe uno'); sh.querySelector('#dNom').focus(); return; }
      add({ comp: null, nombre: n });
    };
  }

  render();
  return { refresh: (k) => { if (k !== 'diag') render(); } };
}
