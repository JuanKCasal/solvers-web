// Kit común de PDF (A4 vertical, registro interno: logo SOLVERS, franja naranja, pie con página X de Y).
// Lo usan todos los formularios (estándar §4). Extraído de forms/acueducto/pdf.js en la v1.3.0.
import { APP_VERSION, APP_NAME, EMPRESA, RIF } from './config.js';
export const AZUL = [0, 27, 80];
export const NARANJA = [254, 54, 0];
export const TEXTO = [20, 32, 46];
export const GRIS = [93, 104, 120];
export const LINEA = [190, 198, 210];
export const CAB = [233, 238, 247];
export const LV_FILL = [[227, 244, 225], [255, 244, 184], [253, 226, 223]];
export const LV_TXT = [[30, 110, 45], [110, 85, 0], [170, 40, 30]];
export const SERIES = [[0, 27, 80], [212, 46, 0], [46, 139, 62], [123, 63, 160], [10, 124, 134], [138, 90, 0]];

export const M = 12;
export const PW = 210;
export const W = PW - 2 * M;
export const BOTTOM = 282;

/** Caracteres que la fuente estándar del PDF no tiene. */
export const T = (s) => String(s ?? '')
  .replace(/₂/g, '2').replace(/→/g, '>').replace(/≈/g, '~').replace(/[✓✔]/g, '').replace(/⚠/g, '!')
  .replace(/−/g, '-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/✖/g, 'X').replace(/Ω/g, 'ohm').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

let logoCache = null;
export async function getLogo() {
  if (logoCache) return logoCache;
  try {
    const blob = await (await fetch('img/logo-solvers.png')).blob();
    logoCache = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  } catch { logoCache = null; }
  return logoCache;
}

/* ---------------------------- Kit de dibujo ---------------------------- */

export async function crear({ titulo, sub, derecha, pie }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const logo = await getLogo();
  const k = {
    doc, y: 0,
    header() {
      if (logo) doc.addImage(logo, 'PNG', M, 8, 34, 34 / 2.778);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...AZUL);
      doc.text(T(titulo), M + 40, 13);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...GRIS);
      doc.text(T(sub), M + 40, 18.2, { maxWidth: 100 });
      doc.setFontSize(8);
      (derecha || []).forEach((l, i) => {
        doc.setFont('helvetica', i === 0 ? 'bold' : 'normal'); doc.setTextColor(...(i === 0 ? AZUL : TEXTO));
        doc.text(T(l), PW - M, 11.5 + i * 4.3, { align: 'right' });
      });
      doc.setDrawColor(...NARANJA); doc.setLineWidth(0.7); doc.line(M, 24, PW - M, 24);
      doc.setLineWidth(0.2);
      k.y = 29;
    },
    ensure(h) {
      if (k.y + h > BOTTOM) { doc.addPage(); k.header(); return true; }
      return false;
    },
    h4(text, need = 20) {
      k.ensure(need + 8);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...AZUL);
      doc.text(T(text), M, k.y + 3.5);
      doc.setDrawColor(...AZUL); doc.setLineWidth(0.3); doc.line(M, k.y + 5, PW - M, k.y + 5); doc.setLineWidth(0.2);
      k.y += 7.5;
    },
    fit(text, maxW, size, bold = false) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      let s = size;
      let t = T(text);
      doc.setFontSize(s);
      while (s > 5 && doc.getTextWidth(t) > maxW) { s -= 0.25; doc.setFontSize(s); }
      if (doc.getTextWidth(t) > maxW) { while (t.length > 1 && doc.getTextWidth(t + '…') > maxW) t = t.slice(0, -1); t += '…'; }
      return t;
    },
    /**
     * Tabla. cols: [{ t, w, align }]; rows: [[valor | { t, fill, color, bold, align }]]
     * o: { fs, rh, head (true), wrap: [índices de columnas que parten el texto], x }
     */
    table(cols, rows, o = {}) {
      const fs = o.fs || 7.2;
      const rh = o.rh || 5.2;
      const x0 = o.x ?? M;
      const lh = fs * 0.42;
      const drawHead = () => {
        let x = x0;
        cols.forEach((c) => {
          // el color de texto y el de relleno comparten operador en el PDF: fijarlo en cada celda
          doc.setFillColor(...CAB); doc.setDrawColor(...LINEA);
          doc.rect(x, k.y, c.w, rh, 'FD');
          const t = k.fit(c.t, c.w - 1.6, fs - 0.4, true);
          doc.setTextColor(...AZUL);
          const tx = c.align === 'center' ? x + c.w / 2 : c.align === 'right' ? x + c.w - 0.8 : x + 0.8;
          doc.text(t, tx, k.y + rh / 2, { align: c.align || 'left', baseline: 'middle' });
          x += c.w;
        });
        k.y += rh;
      };
      if (o.head !== false) { k.ensure(rh * 2); drawHead(); }
      for (const row of rows) {
        const cells = row.map((c) => (c !== null && typeof c === 'object' ? c : { t: c }));
        let h = rh;
        const lines = cells.map((c, i) => {
          if (!(o.wrap || []).includes(i)) return null;
          doc.setFont('helvetica', c.bold ? 'bold' : 'normal'); doc.setFontSize(fs);
          const ls = doc.splitTextToSize(T(c.t ?? ''), cols[i].w - 1.6);
          h = Math.max(h, ls.length * lh + 2);
          return ls;
        });
        if (k.ensure(h) && o.head !== false) drawHead();
        let x = x0;
        cells.forEach((c, i) => {
          const w = cols[i].w;
          doc.setDrawColor(...LINEA);
          if (c.fill) { doc.setFillColor(...c.fill); doc.rect(x, k.y, w, h, 'FD'); } else doc.rect(x, k.y, w, h);
          doc.setTextColor(...(c.color || TEXTO));
          const al = c.align || cols[i].align || 'left';
          const tx = al === 'center' ? x + w / 2 : al === 'right' ? x + w - 0.8 : x + 0.8;
          if (lines[i]) {
            doc.setFont('helvetica', c.bold ? 'bold' : 'normal'); doc.setFontSize(fs);
            doc.text(lines[i], tx, k.y + 1 + lh * 0.8, { align: al });
          } else if (c.t !== undefined && c.t !== null && c.t !== '') {
            const t = k.fit(c.t, w - 1.6, fs, c.bold);
            doc.text(t, tx, k.y + h / 2, { align: al, baseline: 'middle' });
          }
          x += w;
        });
        k.y += h;
      }
      k.y += 2;
    },
    /** Pares etiqueta/valor en columnas: pairs = [[etiqueta, valor], …], n pares por fila */
    kv(pairs, n = 3, o = {}) {
      const lw = o.lw || 22;
      const w = (o.w || W) / n;
      const cols = [];
      for (let i = 0; i < n; i++) cols.push({ t: '', w: lw }, { t: '', w: w - lw });
      const rows = [];
      for (let i = 0; i < pairs.length; i += n) {
        const r = [];
        for (let j = 0; j < n; j++) {
          const p = pairs[i + j] || ['', ''];
          r.push({ t: p[0], fill: CAB, color: AZUL, bold: true }, { t: p[1] });
        }
        rows.push(r);
      }
      k.table(cols, rows, { head: false, fs: o.fs || 7.4, rh: o.rh || 5.4, x: o.x, wrap: o.wrap });
    },
    texto(t, fs = 8) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(fs); doc.setTextColor(...TEXTO);
      const ls = doc.splitTextToSize(T(t), W);
      for (const l of ls) { k.ensure(4.2); doc.text(l, M, k.y + 3); k.y += fs * 0.45; }
      k.y += 1.5;
    },
    nota(t) {
      doc.setFont('helvetica', 'italic'); doc.setFontSize(7);
      for (const l of doc.splitTextToSize(T(t), W)) {
        k.ensure(4);
        doc.setFont('helvetica', 'italic'); doc.setFontSize(7); doc.setTextColor(...GRIS);
        doc.text(l, M, k.y + 2.5); k.y += 3.2;
      }
      k.y += 1.3;
    },
    finish() {
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        doc.setDrawColor(...LINEA); doc.line(M, 287, PW - M, 287);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(6.8); doc.setTextColor(...GRIS);
        doc.text(T(`${EMPRESA} · RIF ${RIF} · ${pie}`), M, 291);
        doc.text(T(`${APP_NAME} v${APP_VERSION} · Pág. ${i} de ${n}`), PW - M, 291, { align: 'right' });
      }
      return doc.output('blob');
    }
  };
  k.header();
  return k;
}

export function fotoBox(k, img, x, y, w, h, cap) {
  const { doc } = k;
  doc.setDrawColor(...LINEA); doc.rect(x, y, w, h);
  const ih = h - (cap ? 6 : 0);
  if (img) {
    const r = Math.min((w - 2) / img.w, (ih - 2) / img.h);
    const iw = img.w * r;
    const hh = img.h * r;
    doc.addImage(img.data, 'JPEG', x + (w - iw) / 2, y + (ih - hh) / 2, iw, hh, undefined, 'FAST');
  } else {
    doc.setFontSize(7); doc.setTextColor(...GRIS); doc.text('Foto no disponible', x + w / 2, y + ih / 2, { align: 'center' });
  }
  if (cap) {
    doc.setFillColor(...CAB); doc.rect(x, y + ih, w, 6, 'F');
    doc.setTextColor(...TEXTO);
    doc.text(k.fit(cap, w - 2, 6.8), x + 1, y + ih + 3, { baseline: 'middle' });
  }
}
