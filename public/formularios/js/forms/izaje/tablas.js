// Levantamiento izaje · tablas de lecturas como tarjetas (una por fila, sin scroll horizontal en el teléfono).
// o = { lista: () => arreglo, cols: [{ k, l, u, txt, w: 'half'|'third' }], titulo: (fila, i) => texto,
//       nueva: () => fila, preset: { label, filas: () => [...] }, res: (fila, i) => html de resultado, total: () => html,
//       add: 'Agregar lectura' }
import { confirmBox, icon } from '../../ui.js';
import { esc } from '../../util.js';

export function slotTabla(el, ctx, o) {
  function render() {
    const L = o.lista();
    el.innerHTML = `
      ${o.ayuda ? `<p class="help">${o.ayuda}</p>` : ''}
      ${L.map((r, i) => `<div class="card lvt-row" data-row="${i}">
        <div class="lvt-h"><b>${esc(o.titulo ? o.titulo(r, i) : `Fila ${i + 1}`)}</b><button type="button" class="icon-btn danger" data-rdel="${i}" aria-label="Quitar fila">${icon.trash}</button></div>
        <div class="grid">${o.cols.map((c) => `<div class="fld ${c.w || 'half'}"><label class="lbl" for="t-${i}-${c.k}">${esc(c.l)}</label><div class="inp-unit"><input id="t-${i}-${c.k}" type="text" ${c.txt ? '' : 'inputmode="decimal"'} data-r="${i}" data-c="${c.k}" value="${esc(r[c.k] ?? '')}" placeholder="${esc(c.ph || '')}" enterkeyhint="next">${c.u ? `<span class="unit">${esc(c.u)}</span>` : ''}</div></div>`).join('')}</div>
        ${o.res ? `<div class="lvt-res" data-res="${i}">${o.res(r, i) || ''}</div>` : ''}
      </div>`).join('')}
      ${o.total ? `<div class="lvt-tot" data-tot>${o.total() || ''}</div>` : ''}
      <div class="row2">
        ${o.preset && !L.length ? `<button type="button" class="btn secondary" data-rpre>${icon.plus} ${esc(o.preset.label)}</button>` : ''}
        <button type="button" class="btn ghost sm" data-radd>${icon.plus} ${esc(o.add || 'Agregar fila')}</button>
      </div>`;
  }
  function refrescarRes() {
    const L = o.lista();
    if (o.res) el.querySelectorAll('[data-res]').forEach((x) => { const i = +x.dataset.res; x.innerHTML = o.res(L[i], i) || ''; });
    const t = el.querySelector('[data-tot]');
    if (t && o.total) t.innerHTML = o.total() || '';
    if (o.titulo) el.querySelectorAll('[data-row]').forEach((x) => { const i = +x.dataset.row; x.querySelector('.lvt-h b').textContent = o.titulo(L[i], i); });
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-r]');
    if (!t) return;
    const r = o.lista()[+t.dataset.r];
    if (!r) return;
    r[t.dataset.c] = t.value;
    ctx.changed('tabla');
    refrescarRes();
  });
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-radd]')) { o.lista().push(o.nueva ? o.nueva(o.lista()) : {}); ctx.changed('tabla'); render(); return; }
    if (e.target.closest('[data-rpre]')) { o.preset.filas().forEach((f) => o.lista().push(f)); ctx.changed('tabla'); render(); return; }
    const del = e.target.closest('[data-rdel]');
    if (del && await confirmBox({ title: '¿Quitar esta fila?', ok: 'Quitar', danger: true })) {
      o.lista().splice(+del.dataset.rdel, 1);
      ctx.changed('tabla');
      render();
    }
  });
  render();
  return { refresh: () => refrescarRes() };
}
