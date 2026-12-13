// Levantamiento izaje · fotos y croquis a mano (lápiz del teléfono) con leyenda.
// Cada medio: { id, w, h, cap, tipo: 'foto' | 'croquis' | 'anotada' } en el arreglo de la sección o de la ficha.
// El archivo (JPEG) vive en IndexedDB (js/photos.js) y el PDF lo pone en el anexo como cualquier foto.
// Croquis: lienzo a pantalla completa; con lápiz se ignoran los toques del dedo (palma). Lápiz con presión,
// borrador, deshacer, colores, grosor, texto con teclado y cuadrícula. «Anotar» dibuja sobre una foto ya tomada.
import { pickFotos, delFoto, paintThumbs, viewFoto, putFoto, getFoto } from '../../photos.js';
import { confirmBox, icon, toast, openSheet } from '../../ui.js';
import { esc, uid } from '../../util.js';

const LADO = 1600;

/**
 * Slot de fotos + croquis. o = { lista: () => arreglo, cap: leyenda por defecto, boton, ayuda,
 *   diferir: true = al quitar no se borra el archivo (lo decide quien guarda la ficha) }.
 */
export function slotMedios(el, ctx, o) {
  async function render() {
    const L = o.lista();
    el.innerHTML = `
      ${o.ayuda ? `<p class="help">${esc(o.ayuda)}</p>` : ''}
      ${L.length ? `<div class="phs cap">${L.map((f) => `<div class="thw"><button type="button" class="th" data-thumb="${esc(f.id)}" data-fview="${esc(f.id)}" aria-label="Ver: ${esc(f.cap || '')}">${f.tipo === 'croquis' ? '<em>Croquis</em>' : f.tipo === 'anotada' ? '<em>Anotada</em>' : ''}</button><button type="button" class="icon-btn danger th-del" data-fdel="${esc(f.id)}" aria-label="Quitar">${icon.trash}</button>
        <button type="button" class="icon-btn th-anot" data-fanot="${esc(f.id)}" aria-label="Anotar a mano sobre esta imagen" title="Anotar a mano">${icon.edit}</button>
        <input type="text" class="fcap" data-fcap="${esc(f.id)}" value="${esc(f.cap || '')}" placeholder="Leyenda (qué es, medida…)" aria-label="Leyenda"></div>`).join('')}</div>` : ''}
      <div class="row2 medios-b">
        <button type="button" class="btn ghost sm" data-fadd>${icon.camera} ${esc(o.boton || 'Foto')}</button>
        <button type="button" class="btn ghost sm" data-fcroq>${icon.edit} Croquis a mano</button>
      </div>`;
    await paintThumbs(el);
  }
  const agregar = (f) => { o.lista().push(f); ctx.changed('fotos'); render(); };
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-fcap]');
    if (!t) return;
    const f = o.lista().find((x) => x.id === t.dataset.fcap);
    if (f) { f.cap = t.value; ctx.changed('fotos'); }
  });
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-fadd]')) {
      const fotos = await pickFotos(ctx.rec.id, { camera: true });
      fotos.forEach((f) => o.lista().push({ ...f, cap: o.cap || '', tipo: 'foto' }));
      if (fotos.length) { ctx.changed('fotos'); render(); }
      return;
    }
    if (e.target.closest('[data-fcroq]')) {
      const r = await croquis(ctx.rec.id, { titulo: o.cap ? `Croquis · ${o.cap}` : 'Croquis' });
      if (r) agregar({ ...r, cap: o.cap ? `${o.cap} · croquis` : 'Croquis', tipo: 'croquis' });
      return;
    }
    const an = e.target.closest('[data-fanot]');
    if (an) {
      const f0 = o.lista().find((x) => x.id === an.dataset.fanot);
      const r = await croquis(ctx.rec.id, { fondo: an.dataset.fanot, titulo: 'Anotar sobre la imagen' });
      if (r) agregar({ ...r, cap: `${(f0 && f0.cap) || 'Foto'} · anotada`, tipo: 'anotada' });
      return;
    }
    const v = e.target.closest('[data-fview]');
    if (v) { const f = o.lista().find((x) => x.id === v.dataset.fview); viewFoto(v.dataset.fview, (f && esc(f.cap)) || ''); return; }
    const del = e.target.closest('[data-fdel]');
    if (del && await confirmBox({ title: '¿Quitar esta imagen?', ok: 'Quitar', danger: true })) {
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

/* ------------------------------ Lienzo de croquis ------------------------------ */

function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

/**
 * Abre el lienzo. o = { fondo: id de foto para anotar encima, titulo }. Devuelve { id, w, h } guardado o null.
 */
export function croquis(recId, o = {}) {
  return new Promise(async (resolve) => {
    let fondoImg = null;
    if (o.fondo) {
      const x = await getFoto(o.fondo).catch(() => null);
      if (x && x.blob) { const u = URL.createObjectURL(x.blob); try { fondoImg = await loadImg(u); } catch { fondoImg = null; } }
    }
    const root = document.getElementById('modal-root');
    const v = document.createElement('div');
    v.className = 'croq';
    const COLORES = [['#111111', 'Negro'], ['#d42e00', 'Rojo'], ['#0047c8', 'Azul']];
    v.innerHTML = `
      <div class="croq-bar">
        <button type="button" class="icon-btn" data-c="cancel" aria-label="Cancelar">${icon.x}</button>
        <div class="croq-tools" role="group" aria-label="Herramientas">
          ${COLORES.map(([c, n], i) => `<button type="button" class="croq-col${i === 0 ? ' on' : ''}" data-col="${c}" style="--c:${c}" aria-label="Lápiz ${n}"></button>`).join('')}
          <button type="button" class="croq-t" data-w aria-label="Grosor">Fino</button>
          <button type="button" class="croq-t" data-tool="borr" aria-label="Borrador">Borrar</button>
          <button type="button" class="croq-t" data-tool="txt" aria-label="Texto con teclado">T</button>
          <button type="button" class="croq-t" data-c="undo" aria-label="Deshacer">↶</button>
          ${fondoImg ? '' : '<button type="button" class="croq-t on" data-c="grid" aria-label="Cuadrícula">#</button>'}
          <button type="button" class="croq-t" data-c="clear" aria-label="Limpiar todo">Limpiar</button>
        </div>
        <button type="button" class="btn primary sm" data-c="ok">Guardar</button>
      </div>
      <div class="croq-area"><canvas class="croq-bg"></canvas><canvas class="croq-ink"></canvas></div>
      <p class="croq-hint">${esc(o.titulo || 'Croquis')} · con el lápiz se ignora la palma</p>`;
    root.appendChild(v);
    document.body.classList.add('noscroll');
    const area = v.querySelector('.croq-area');
    const bg = v.querySelector('.croq-bg');
    const ink = v.querySelector('.croq-ink');
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    let W = 0; let H = 0; let grid = !fondoImg;
    // área de dibujo con la proporción de la foto (anotar) o de la pantalla (croquis)
    function medir() {
      const aw = area.clientWidth; const ah = area.clientHeight;
      if (fondoImg) { const k = Math.min(aw / fondoImg.naturalWidth, ah / fondoImg.naturalHeight); W = Math.round(fondoImg.naturalWidth * k); H = Math.round(fondoImg.naturalHeight * k); } else { W = aw; H = ah; }
      [bg, ink].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; });
    }
    function pintarFondo(c, scale) {
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      if (fondoImg) { g.drawImage(fondoImg, 0, 0, c.width, c.height); return; }
      if (!grid) return;
      const paso = 20 * scale;
      g.strokeStyle = '#d6e2f3'; g.lineWidth = Math.max(1, scale * 0.8);
      g.beginPath();
      for (let x = paso; x < c.width; x += paso) { g.moveTo(x, 0); g.lineTo(x, c.height); }
      for (let y = paso; y < c.height; y += paso) { g.moveTo(0, y); g.lineTo(c.width, y); }
      g.stroke();
    }
    const trazos = []; // { tipo: 'l' | 'b' | 't', col, w, pts: [[x,y,p]], txt, x, y } en px CSS
    let col = COLORES[0][0]; let grueso = false; let tool = 'lapiz'; let cur = null; let vioLapiz = false;
    function dibujarTrazo(g, t, s) {
      g.save();
      if (t.tipo === 't') {
        g.fillStyle = t.col; g.font = `bold ${Math.round(16 * s * (t.big ? 1.5 : 1))}px Arial, sans-serif`; g.textBaseline = 'middle';
        g.fillText(t.txt, t.x * s, t.y * s);
        g.restore(); return;
      }
      g.globalCompositeOperation = t.tipo === 'b' ? 'destination-out' : 'source-over';
      g.strokeStyle = t.col; g.lineCap = 'round'; g.lineJoin = 'round';
      const P = t.pts;
      if (P.length === 1) { g.beginPath(); g.fillStyle = t.col; g.arc(P[0][0] * s, P[0][1] * s, (t.w * s * (0.5 + P[0][2])) / 2, 0, 7); g.fill(); g.restore(); return; }
      for (let i = 1; i < P.length; i++) {
        g.beginPath();
        g.lineWidth = t.tipo === 'b' ? t.w * s : t.w * s * (0.45 + 0.9 * ((P[i][2] + P[i - 1][2]) / 2));
        g.moveTo(P[i - 1][0] * s, P[i - 1][1] * s); g.lineTo(P[i][0] * s, P[i][1] * s); g.stroke();
      }
      g.restore();
    }
    function redibujar() {
      const g = ink.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ink.width, ink.height);
      trazos.forEach((t) => dibujarTrazo(g, t, dpr));
    }
    medir(); pintarFondo(bg, dpr);
    const pos = (e) => { const r = ink.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5]; };
    ink.addEventListener('pointerdown', async (e) => {
      if (e.pointerType === 'pen') vioLapiz = true;
      if (vioLapiz && e.pointerType === 'touch') return; // palma
      e.preventDefault();
      if (tool === 'txt') {
        const [x, y] = pos(e);
        const t = await pedirTexto();
        if (t) { trazos.push({ tipo: 't', col, txt: t, x, y, big: grueso }); redibujar(); }
        return;
      }
      ink.setPointerCapture(e.pointerId);
      cur = { tipo: tool === 'borr' ? 'b' : 'l', col, w: tool === 'borr' ? 22 : grueso ? 5 : 2.4, pts: [pos(e)], pid: e.pointerId };
      trazos.push(cur);
      redibujar();
    });
    ink.addEventListener('pointermove', (e) => {
      if (!cur || e.pointerId !== cur.pid) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      evs.forEach((q) => cur.pts.push(pos(q)));
      const g = ink.getContext('2d');
      const t = { ...cur, pts: cur.pts.slice(-evs.length - 1) };
      dibujarTrazo(g, t, dpr);
    });
    const fin = (e) => { if (cur && e.pointerId === cur.pid) { cur = null; redibujar(); } };
    ink.addEventListener('pointerup', fin);
    ink.addEventListener('pointercancel', fin);
    ink.style.touchAction = 'none';

    function pedirTexto() {
      return new Promise((res) => {
        let out = null;
        const { el: sh, close } = openSheet({
          title: 'Texto en el croquis',
          body: '<input type="text" id="croqTxt" placeholder="p. ej. 1.250 mm, ojo Ø58, P-3" enterkeyhint="done">',
          foot: '<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Poner</button>',
          onClose: () => res(out)
        });
        const inp = sh.querySelector('#croqTxt');
        const ok = () => { out = inp.value.trim(); close('ok'); };
        sh.querySelector('[data-ok]').onclick = ok;
        inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
        setTimeout(() => inp.focus(), 60);
      });
    }

    let cerrado = false;
    function cerrar(r) {
      if (cerrado) return; cerrado = true;
      v.remove();
      if (!root.querySelector('.sheet-back')) document.body.classList.remove('noscroll');
      window.removeEventListener('resize', onResize);
      resolve(r);
    }
    const onResize = () => { medir(); pintarFondo(bg, dpr); redibujar(); };
    window.addEventListener('resize', onResize);

    v.addEventListener('click', async (e) => {
      const c = e.target.closest('[data-col]');
      if (c) { col = c.dataset.col; tool = 'lapiz'; v.querySelectorAll('[data-col]').forEach((b) => b.classList.toggle('on', b === c)); v.querySelectorAll('[data-tool]').forEach((b) => b.classList.remove('on')); return; }
      const tl = e.target.closest('[data-tool]');
      if (tl) { const t = tl.dataset.tool; tool = tool === t ? 'lapiz' : t; v.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool)); return; }
      if (e.target.closest('[data-w]')) { grueso = !grueso; e.target.closest('[data-w]').textContent = grueso ? 'Grueso' : 'Fino'; return; }
      const b = e.target.closest('[data-c]');
      if (!b) return;
      const a = b.dataset.c;
      if (a === 'undo') { trazos.pop(); redibujar(); }
      if (a === 'grid') { grid = !grid; b.classList.toggle('on', grid); pintarFondo(bg, dpr); }
      if (a === 'clear' && trazos.length && await confirmBox({ title: '¿Borrar todo el dibujo?', ok: 'Borrar', danger: true })) { trazos.length = 0; redibujar(); }
      if (a === 'cancel') {
        if (trazos.length && !(await confirmBox({ title: '¿Salir sin guardar el croquis?', ok: 'Salir', danger: true }))) return;
        cerrar(null);
      }
      if (a === 'ok') {
        if (!trazos.length) { toast('Dibuja algo antes de guardar'); return; }
        b.disabled = true;
        try {
          const k = fondoImg ? Math.min(1, LADO / Math.max(fondoImg.naturalWidth, fondoImg.naturalHeight)) * (fondoImg.naturalWidth / W) : Math.min(LADO / Math.max(W, H), 2.5);
          const out = document.createElement('canvas');
          out.width = Math.round(W * k); out.height = Math.round(H * k);
          pintarFondo(out, k);
          const lay = document.createElement('canvas');
          lay.width = out.width; lay.height = out.height;
          const lg = lay.getContext('2d');
          trazos.forEach((t) => dibujarTrazo(lg, t, k));
          out.getContext('2d').drawImage(lay, 0, 0);
          const blob = await new Promise((res) => out.toBlob(res, 'image/jpeg', 0.88));
          if (!blob) throw new Error('jpeg');
          const id = uid();
          await putFoto({ id, rec: recId, blob, w: out.width, h: out.height, created: Date.now() });
          cerrar({ id, w: out.width, h: out.height });
        } catch (err) {
          console.error(err);
          toast(err && err.name === 'QuotaExceededError' ? 'No queda espacio en el teléfono' : 'No se pudo guardar el croquis', 3000);
          b.disabled = false;
        }
      }
    });
  });
}
