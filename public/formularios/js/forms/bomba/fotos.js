// Mantenimiento de bombas · fotos de una fase con leyenda (sitio, recepción, desarme…).
// Cada foto: { id, w, h, cap } en el arreglo de la fase; el archivo vive en IndexedDB (js/photos.js).
// El PDF las junta todas en el anexo fotográfico (fotosInforme).
import { pickFotos, delFoto, paintThumbs, viewFoto } from '../../photos.js';
import { confirmBox, icon } from '../../ui.js';
import { esc } from '../../util.js';

/**
 * Slot de fotos. o = { lista: () => arreglo de fotos de la fase, cap: leyenda por defecto, boton: texto del botón, ayuda }.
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
      await delFoto(del.dataset.fdel).catch(() => null);
      ctx.changed('fotos');
      render();
    }
  });
  render();
  return { refresh: () => {} };
}

/** Todas las fotos del informe para el anexo del PDF, en el orden de las fases: [{ f, fase }]. */
export function fotosInforme(d) {
  const out = [];
  const add = (arr, fase) => (Array.isArray(arr) ? arr : []).forEach((f) => out.push({ f, fase }));
  add(d.sitio && d.sitio.fotos, 'Sitio');
  add(d.eje && d.eje.fotos, 'Eje');
  return out;
}
