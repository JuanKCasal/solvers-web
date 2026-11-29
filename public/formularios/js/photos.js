// Fotos adjuntas a los informes.
// Las imágenes se reducen (lado mayor 1600 px, JPEG) y se guardan en IndexedDB,
// que soporta mucho más espacio que localStorage. En el informe solo queda la
// referencia: { id, w, h, ... } y los datos propios de cada formulario (posición, nota…).

import { uid } from './util.js';
import { icon, toast } from './ui.js';
import { APP_ID } from './config.js';

const DB = APP_ID;
const STORE = 'fotos';
const LADO = 1600;
const CALIDAD = 0.75;

let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      const s = r.result.createObjectStore(STORE, { keyPath: 'id' });
      s.createIndex('rec', 'rec');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}

function tx(mode, fn) {
  return db().then((d) => new Promise((res, rej) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}

export const putFoto = (f) => tx('readwrite', (s) => s.put(f));
export const getFoto = (id) => tx('readonly', (s) => s.get(id));
export const delFoto = (id) => tx('readwrite', (s) => s.delete(id));
export const allFotos = () => tx('readonly', (s) => s.getAll());

export async function fotosDeInforme(recId) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, 'readonly');
    const req = t.objectStore(STORE).index('rec').getAll(IDBKeyRange.only(recId));
    req.onsuccess = () => res(req.result || []);
    req.onerror = () => rej(req.error);
  });
}

export async function delFotosDeInforme(recId) {
  try {
    const d = await db();
    await new Promise((res, rej) => {
      const t = d.transaction(STORE, 'readwrite');
      const req = t.objectStore(STORE).index('rec').openCursor(IDBKeyRange.only(recId));
      req.onsuccess = () => { const c = req.result; if (c) { c.delete(); c.continue(); } };
      t.oncomplete = res;
      t.onerror = () => rej(t.error);
    });
  } catch (e) { console.warn('fotos', e); }
}

export function blobToDataURL(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

export async function dataURLToBlob(u) {
  return (await fetch(u)).blob();
}

function loadImg(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('imagen'));
    i.src = src;
  });
}

/** Reduce la foto a LADO px y la pasa a JPEG. */
export async function comprimir(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url);
    const k = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k);
    const h = Math.round(img.naturalHeight * k);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', CALIDAD));
    if (!blob) throw new Error('jpeg');
    return { blob, w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Abre la cámara o la galería y guarda las fotos elegidas.
 * Devuelve [{ id, w, h }] (vacío si se canceló).
 */
export function pickFotos(recId, { camera = true, multiple = false } = {}) {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    if (camera) inp.setAttribute('capture', 'environment');
    if (multiple) inp.multiple = true;
    inp.style.display = 'none';
    document.body.appendChild(inp);
    let done = false;
    const finish = (v) => { if (done) return; done = true; inp.remove(); resolve(v); };
    inp.addEventListener('change', async () => {
      const files = [...(inp.files || [])];
      const out = [];
      for (const file of files) {
        try {
          const { blob, w, h } = await comprimir(file);
          const id = uid();
          await putFoto({ id, rec: recId, blob, w, h, created: Date.now() });
          out.push({ id, w, h });
        } catch (e) {
          console.error(e);
          toast(e && e.name === 'QuotaExceededError' ? 'No queda espacio en el teléfono para más fotos' : 'No se pudo agregar una foto', 3000);
        }
      }
      finish(out);
    });
    inp.addEventListener('cancel', () => finish([]));
    inp.click();
  });
}

/* Miniaturas: URL de objeto por id (se liberan con releaseThumbs) */
const urls = new Map();
export async function thumbURL(id) {
  if (urls.has(id)) return urls.get(id);
  const x = await getFoto(id).catch(() => null);
  const u = x && x.blob ? URL.createObjectURL(x.blob) : '';
  urls.set(id, u);
  return u;
}
export function releaseThumbs() {
  urls.forEach((u) => u && URL.revokeObjectURL(u));
  urls.clear();
}

/** Pinta las miniaturas de los elementos [data-thumb="<id>"] dentro de root. */
export async function paintThumbs(root) {
  for (const el of root.querySelectorAll('[data-thumb]')) {
    const u = await thumbURL(el.dataset.thumb);
    if (u) el.style.backgroundImage = `url("${u}")`;
    else el.classList.add('missing');
  }
}

export async function viewFoto(id, caption = '') {
  const u = await thumbURL(id);
  if (!u) { toast('Foto no disponible'); return; }
  const root = document.getElementById('modal-root');
  const v = document.createElement('div');
  v.className = 'ph-view';
  v.innerHTML = `<img src="${u}" alt="Foto">${caption ? `<p class="ph-cap">${caption}</p>` : ''}<button type="button" class="icon-btn" aria-label="Cerrar">${icon.x}</button>`;
  v.onclick = () => v.remove();
  root.appendChild(v);
}

/** Data URL de una foto para el PDF (con su tamaño). */
export async function fotoParaPdf(id) {
  try {
    const x = await getFoto(id);
    if (x && x.blob) return { data: await blobToDataURL(x.blob), w: x.w, h: x.h };
  } catch (e) { console.warn('foto', e); }
  return null;
}
