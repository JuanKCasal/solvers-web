// Mantenimiento de bombas · fotos de una fase con leyenda (sitio, recepción, desarme…).
// Cada foto: { id, w, h, cap } en el arreglo de la fase; el archivo vive en IndexedDB (js/photos.js).
// El PDF las junta todas en el anexo fotográfico (fotosInforme).
import { pickFotos, delFoto, paintThumbs, viewFoto } from '../../photos.js';
import { confirmBox, icon } from '../../ui.js';
import { esc } from '../../util.js';

/**
 * Slot de fotos. o = { lista: () => arreglo de fotos de la fase, cap: leyenda por defecto, boton: texto del botón, ayuda,
 *   diferir: true = al quitar una foto no se borra el archivo (lo borra quien guarda; p. ej. la hoja de un componente) }.
 */
export function slotFotos(el, ctx, o) {
  async function render() {
    const L = o.lista();
    el.innerHTML = `
      ${o.ayuda ? `<p class="help">${esc(o.ayuda)}</p>` : ''}
      ${L.length ? `<div class="phs cap">${L.map((f) => `<div class="thw"><button type="button" class="th" data-thumb="${esc(f.id)}" data-fview="${esc(f.id)}" aria-label="Ver foto: ${esc(f.cap || '')}"></button><button type="button" class="icon-btn danger th-del" data-fdel="${esc(f.id)}" aria-label="Quitar foto">${icon.trash}</button>
        <input type="text" class="fcap" data-fcap="${esc(f.id)}" value="${esc(f.cap || '')}" placeholder="Leyenda" aria-label="Leyenda de la foto"></div>`).join('')}</div>` : ''}
      <button type="button" class="btn ghost sm" data-fadd>${icon.camera} ${esc(o.boton || 'Agregar foto')}</button>`;
    await paintThumbs(el);
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-fcap]');
    if (!t) return;
    const f = o.lista().find((x) => x.id === t.dataset.fcap);
    if (f) { f.cap = t.value; ctx.changed('fotos'); }
  });
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-fadd]')) {
      const fotos = await pickFotos(ctx.rec.id, { camera: true });
      fotos.forEach((f) => o.lista().push({ ...f, cap: o.cap || '' }));
      if (fotos.length) { ctx.changed('fotos'); render(); }
      return;
    }
    const v = e.target.closest('[data-fview]');
    if (v) { const f = o.lista().find((x) => x.id === v.dataset.fview); viewFoto(v.dataset.fview, (f && f.cap) || ''); return; }
    const del = e.target.closest('[data-fdel]');
    if (del && await confirmBox({ title: '¿Quitar esta foto?', ok: 'Quitar', danger: true })) {
      const L = o.lista();
      const i = L.findIndex((f) => f.id === del.dataset.fdel);
      if (i >= 0) L.splice(i, 1);
      if (!o.diferir) await delFoto(del.dataset.fdel).catch(() => null);
      ctx.changed('fotos');
      render();
    }
  });
  render();
  return { refresh: () => {} };
}

/**
 * Fotos obligatorias de una fase (recepción): un cuadro por foto pedida (cámara si falta, miniatura si está) y fotos extra.
 * o = { lista: () => arreglo de fotos, req: () => [nombres], ayuda }. Cada foto obligatoria lleva f.req = nombre.
 */
export function slotFotosReq(el, ctx, o) {
  async function render() {
    const L = o.lista();
    const req = o.req();
    const extra = L.filter((f) => !f.req || !req.includes(f.req));
    const ok = req.filter((r) => L.some((f) => f.req === r)).length;
    el.innerHTML = `
      ${o.ayuda ? `<p class="help">${esc(o.ayuda)}</p>` : ''}
      <p class="req-n"><span class="pill ${ok === req.length && req.length ? 'lv0' : 'az'}">${ok} de ${req.length}</span> fotos obligatorias</p>
      <div class="phs req">${req.map((r) => {
        const f = L.find((x) => x.req === r);
        return f
          ? `<div class="thw"><button type="button" class="th" data-thumb="${esc(f.id)}" data-fview="${esc(f.id)}" aria-label="Ver foto: ${esc(r)}"><em>${esc(r)}</em></button><button type="button" class="icon-btn danger th-del" data-fdel="${esc(f.id)}" aria-label="Quitar foto: ${esc(r)}">${icon.trash}</button></div>`
          : `<button type="button" class="th-req" data-freq="${esc(r)}">${icon.camera}<span>${esc(r)}</span></button>`;
      }).join('')}</div>
      ${extra.length ? `<h4 class="sub-s">Otras fotos</h4><div class="phs cap">${extra.map((f) => `<div class="thw"><button type="button" class="th" data-thumb="${esc(f.id)}" data-fview="${esc(f.id)}" aria-label="Ver foto: ${esc(f.cap || '')}"></button><button type="button" class="icon-btn danger th-del" data-fdel="${esc(f.id)}" aria-label="Quitar foto">${icon.trash}</button>
        <input type="text" class="fcap" data-fcap="${esc(f.id)}" value="${esc(f.cap || '')}" placeholder="Leyenda" aria-label="Leyenda de la foto"></div>`).join('')}</div>` : ''}
      <button type="button" class="btn ghost sm" data-fadd>${icon.camera} Otra foto</button>`;
    await paintThumbs(el);
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-fcap]');
    if (!t) return;
    const f = o.lista().find((x) => x.id === t.dataset.fcap);
    if (f) { f.cap = t.value; ctx.changed('fotos'); }
  });
  el.addEventListener('click', async (e) => {
    const rq = e.target.closest('[data-freq]');
    if (rq || e.target.closest('[data-fadd]')) {
      const fotos = await pickFotos(ctx.rec.id, { camera: true });
      fotos.forEach((f) => o.lista().push(rq ? { ...f, cap: rq.dataset.freq, req: rq.dataset.freq } : { ...f, cap: '' }));
      if (fotos.length) { ctx.changed('fotos'); render(); }
      return;
    }
    const v = e.target.closest('[data-fview]');
    if (v) { const f = o.lista().find((x) => x.id === v.dataset.fview); viewFoto(v.dataset.fview, (f && f.cap) || ''); return; }
    const del = e.target.closest('[data-fdel]');
    if (del && await confirmBox({ title: '¿Quitar esta foto?', ok: 'Quitar', danger: true })) {
      const L = o.lista();
      const i = L.findIndex((f) => f.id === del.dataset.fdel);
      if (i >= 0) L.splice(i, 1);
      await delFoto(del.dataset.fdel).catch(() => null);
      ctx.changed('fotos');
      render();
    }
  });
  render();
  return { refresh: (k) => { if (k === undefined) render(); } };
}

/** Todas las fotos del informe para el anexo del PDF, en el orden de las fases: [{ f, fase, sub }]. */
export function fotosInforme(d) {
  const out = [];
  const add = (arr, fase, sub = '') => (Array.isArray(arr) ? arr : []).forEach((f) => out.push({ f, fase, sub }));
  add(d.sitio && d.sitio.fotos, 'Sitio');
  add(d.recep && d.recep.fotos, 'Recepción');
  add(d.desarme && d.desarme.fotos, 'Desarme');
  ((d.desarme && d.desarme.comp) || []).forEach((c) => add(c.fotos, 'Desarme', c.nombre || 'Componente'));
  add(d.eje && d.eje.fotos, 'Eje');
  ((d.end && d.end.ens) || []).forEach((e) => add(e.fotos, 'END', [e.pieza, e.metodo].filter(Boolean).join(' ') || 'Ensayo'));
  if (d.rep && d.rep.bal && d.rep.bal.si) add(d.rep.bal.fotos, 'Balanceo');
  add(d.rep && d.rep.fotos, 'Ensamble');
  add(d.prue && d.prue.fotos, 'Pruebas');
  add(d.monta && d.monta.fotos, 'Montaje');
  if (d.arr && d.arr.vib && d.arr.vib.si) add(d.arr.vib.fotos, 'Arranque', 'Reporte de vibración');
  add(d.arr && d.arr.fotos, 'Arranque');
  return out;
}
