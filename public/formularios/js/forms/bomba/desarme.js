// Mantenimiento de bombas · paso «Desarme e inspección visual» (propuesta §3.4): una ficha por componente con estado,
// tipo de daño (o modo de daño si es un rodamiento), ubicación, fotos y observación.
// La lista sale del tipo de bomba (⚙ → Componentes por tipo) y se edita en cada informe (agregar, renombrar, quitar).
import { getSettings } from '../../storage.js';
import { openSheet, confirmBox, toast, icon } from '../../ui.js';
import { delFoto } from '../../photos.js';
import { esc, uid } from '../../util.js';
import { slotFotos } from './fotos.js';
import { desStats, componentesDe, tipoTxt, ESTADOS_COMP, estadoCls, DANOS, DANOS_ROD, esRodamiento } from './calc.js';

const nuevoComp = (nombre = '') => ({ id: uid(), nombre, estado: '', danos: [], marca: '', ubic: '', obs: '', fotos: [] });

/** Resumen de una ficha: daños, ubicación y fotos. */
export function resumenComp(c) {
  const partes = [(c.danos || []).join(', '), c.marca && esRodamiento(c.nombre) ? c.marca : '', c.ubic, (c.fotos || []).length ? `${c.fotos.length} foto${c.fotos.length > 1 ? 's' : ''}` : ''];
  return partes.filter(Boolean).join(' · ');
}

export function slotDesarme(el, ctx) {
  const d = ctx.d;
  if (!d.desarme || typeof d.desarme !== 'object') d.desarme = {};
  const D = d.desarme;
  if (!Array.isArray(D.comp)) D.comp = [];

  function render() {
    const s = getSettings();
    const st = desStats(d);
    const tipo = (d.bomba && d.bomba.tipo) || 'ch';
    const cat = componentesDe(tipo, s);
    const faltan = cat.filter((n) => !D.comp.some((c) => c.nombre === n));
    const pend = st.n - st.insp;
    el.innerHTML = `
      ${st.n ? `<p class="req-n">${st.n} componente${st.n > 1 ? 's' : ''} · ${st.insp} revisado${st.insp === 1 ? '' : 's'}${st.reemplazar ? ` · <span class="pill lv2">${st.reemplazar} reemplazar</span>` : ''}${st.danado ? ` <span class="pill lv1">${st.danado} dañado${st.danado > 1 ? 's' : ''}</span>` : ''}</p>
        <div class="comps">${D.comp.map((c, i) => `<button type="button" class="li comp" data-comp="${i}">
          <span class="tx"><b>${esc(c.nombre || 'Sin nombre')}</b>${esc(resumenComp(c) || (c.estado ? 'Sin observaciones' : 'Sin revisar'))}</span>
          <span class="pill ${estadoCls(c.estado)}">${esc(c.estado || 'Pendiente')}</span></button>`).join('')}</div>`
        : `<p class="help">Una ficha por componente: estado, tipo de daño, ubicación, fotos y observación. La lista sale del tipo de bomba (${esc(tipoTxt(tipo) || 'centrífuga horizontal')}) y se edita en ⚙.</p>
        <button type="button" class="btn secondary" data-cargar>${icon.plus} Cargar los ${cat.length} componentes</button>`}
      <div class="row2">
        <button type="button" class="btn ghost sm" data-cadd>${icon.plus} Agregar componente</button>
        ${pend && st.insp ? `<button type="button" class="btn ghost sm" data-cbueno>Marcar ${pend} pendiente${pend > 1 ? 's' : ''} como «Bueno»</button>` : ''}
      </div>
      ${st.n && faltan.length ? `<p class="help">Del tipo de bomba faltan: ${esc(faltan.join(', '))}. <button type="button" class="link-btn" data-cfalt>Agregarlos</button></p>` : ''}`;
  }

  el.addEventListener('click', async (e) => {
    const s = getSettings();
    const tipo = (d.bomba && d.bomba.tipo) || 'ch';
    if (e.target.closest('[data-cargar]') || e.target.closest('[data-cfalt]')) {
      componentesDe(tipo, s).filter((n) => !D.comp.some((c) => c.nombre === n)).forEach((n) => D.comp.push(nuevoComp(n)));
      ctx.changed('desarme');
      render();
      return;
    }
    if (e.target.closest('[data-cadd]')) { hoja(null); return; }
    if (e.target.closest('[data-cbueno]')) {
      const pend = D.comp.filter((c) => !c.estado);
      if (!(await confirmBox({ title: `¿Marcar ${pend.length} como «Bueno»?`, text: pend.map((c) => c.nombre).join(', '), ok: 'Marcar' }))) return;
      pend.forEach((c) => { c.estado = 'Bueno'; });
      ctx.changed('desarme');
      render();
      return;
    }
    const b = e.target.closest('[data-comp]');
    if (b) hoja(+b.dataset.comp);
  });

  /** Hoja de un componente (i = null: componente nuevo). Las fotos se guardan al tocar «Guardar». */
  function hoja(i) {
    const orig = i === null ? nuevoComp() : D.comp[i];
    const x = JSON.parse(JSON.stringify(orig));
    ['danos', 'fotos'].forEach((k) => { if (!Array.isArray(x[k])) x[k] = []; });
    const fotos0 = new Set((orig.fotos || []).map((f) => f.id));
    const chips = (lista, sel) => lista.map((o) => `<button type="button" class="chip sm${sel.includes(o) ? ' on' : ''}" aria-pressed="${sel.includes(o)}" data-dano="${esc(o)}">${esc(o)}</button>`).join('');
    const danosHtml = () => {
      const rod = esRodamiento(x.nombre);
      const lista = rod ? DANOS_ROD : DANOS;
      const otros = x.danos.filter((q) => !lista.includes(q));
      return `<span class="lbl">${rod ? 'Modo de daño' : 'Tipo de daño'}</span><div class="chips" role="group">${chips([...lista, ...otros], x.danos)}</div>`;
    };
    const { el: sh, close } = openSheet({
      title: i === null ? 'Componente nuevo' : esc(x.nombre || 'Componente'),
      body: `<div class="grid">
        <div class="fld"><label class="lbl" for="cNom">Componente</label><input id="cNom" type="text" value="${esc(x.nombre)}" placeholder="Impulsor, anillo, rodamiento…"></div>
        <div class="fld"><span class="lbl" id="cEstL">Estado</span><div class="seg wrap" role="group" aria-labelledby="cEstL" data-cest>${ESTADOS_COMP.map((o) => `<button type="button" data-v="${esc(o)}" class="${x.estado === o ? 'on' : ''}" aria-pressed="${x.estado === o}">${esc(o)}</button>`).join('')}</div></div>
        <div class="fld" id="cDanos">${danosHtml()}</div>
        <div class="fld" id="cMarcaF" ${esRodamiento(x.nombre) ? '' : 'hidden'}><label class="lbl" for="cMarca">Marca y designación encontrada</label><input id="cMarca" type="text" value="${esc(x.marca || '')}" placeholder="7310 BECBM · SKF"></div>
        <div class="fld"><label class="lbl" for="cUbic">Ubicación <small>(opcional)</small></label><input id="cUbic" type="text" value="${esc(x.ubic || '')}" placeholder="Entrada de álabes, zona de carga, 6 en punto…"></div>
        <div class="fld"><span class="lbl">Fotos</span><div id="cFotos"></div></div>
        <div class="fld"><label class="lbl" for="cObs">Observación <small>(opcional)</small></label><textarea id="cObs" rows="2">${esc(x.obs || '')}</textarea></div>
      </div>`,
      foot: `${i === null ? '' : `<button type="button" class="btn ghost danger-t" data-cdel>${icon.trash} Quitar</button>`}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>`,
      onClose: (why) => {
        if (why === 'ok') return;
        // Cancelar: se borran las fotos tomadas en esta hoja
        x.fotos.filter((f) => !fotos0.has(f.id)).forEach((f) => delFoto(f.id).catch(() => null));
      }
    });
    slotFotos(sh.querySelector('#cFotos'), { rec: ctx.rec, changed: () => {} }, {
      lista: () => x.fotos, cap: x.nombre, boton: esRodamiento(x.nombre) ? 'Foto de pistas y jaula' : 'Foto del componente', diferir: true
    });
    sh.querySelector('#cNom').addEventListener('input', (e) => {
      const antes = esRodamiento(x.nombre);
      x.nombre = e.target.value;
      if (antes !== esRodamiento(x.nombre)) {
        sh.querySelector('#cDanos').innerHTML = danosHtml();
        sh.querySelector('#cMarcaF').hidden = !esRodamiento(x.nombre);
      }
    });
    sh.addEventListener('click', async (e) => {
      const st = e.target.closest('[data-cest] button');
      if (st) {
        x.estado = x.estado === st.dataset.v ? '' : st.dataset.v;
        sh.querySelectorAll('[data-cest] button').forEach((q) => { const on = q.dataset.v === x.estado; q.classList.toggle('on', on); q.setAttribute('aria-pressed', String(on)); });
        return;
      }
      const dn = e.target.closest('[data-dano]');
      if (dn) {
        const v = dn.dataset.dano;
        x.danos = x.danos.includes(v) ? x.danos.filter((q) => q !== v) : [...x.danos, v];
        dn.classList.toggle('on', x.danos.includes(v));
        dn.setAttribute('aria-pressed', String(x.danos.includes(v)));
        return;
      }
      if (e.target.closest('[data-cdel]')) {
        if (!(await confirmBox({ title: `¿Quitar «${x.nombre || 'este componente'}»?`, text: 'Se borran su ficha y sus fotos.', ok: 'Quitar', danger: true }))) return;
        [...(orig.fotos || []), ...x.fotos].forEach((f) => delFoto(f.id).catch(() => null));
        D.comp.splice(i, 1);
        close('ok');
        ctx.changed('desarme');
        render();
        toast('Componente quitado');
      }
    });
    sh.querySelector('[data-ok]').onclick = () => {
      x.nombre = sh.querySelector('#cNom').value.trim();
      if (!x.nombre) { toast('Escribe el nombre del componente'); sh.querySelector('#cNom').focus(); return; }
      x.ubic = sh.querySelector('#cUbic').value.trim();
      x.obs = sh.querySelector('#cObs').value.trim();
      x.marca = esRodamiento(x.nombre) ? sh.querySelector('#cMarca').value.trim() : '';
      const ahora = new Set(x.fotos.map((f) => f.id));
      (orig.fotos || []).filter((f) => !ahora.has(f.id)).forEach((f) => delFoto(f.id).catch(() => null));
      if (i === null) D.comp.push(x); else D.comp[i] = x;
      close('ok');
      ctx.changed('desarme');
      render();
      toast('Ficha guardada');
    };
  }

  render();
  return { refresh: (k) => { if (k === undefined || k === 'bomba.tipo') render(); } };
}
