// Gráficos en pantalla (SVG): perfil de espesor mínimo y cobertura de la línea; selector de posición (dial).
import { esc, fmt, fmtPK } from '../../util.js';
import { ANG, marcasX } from './calc.js';

const LV_COLOR = ['#2e8b3e', '#b08a00', '#c0392b'];
export const SERIE_COLORES = ['#001B50', '#D42E00', '#2e8b3e', '#7b3fa0', '#0a7c86', '#8a5a00'];

/**
 * Perfil: series = [{ color, pts: [{ x, y, lv }] }]
 * opts: { xMin, xMax, yMax, am, ro, xFmt, marks: [{x, label}] }
 */
export function perfilSVG(series, o) {
  const W = 360;
  const H = 150;
  const L = 30;
  const R = 8;
  const T = 10;
  const B = 24;
  const xMin = o.xMin ?? 0;
  const xMax = o.xMax > xMin ? o.xMax : xMin + 1;
  const allY = series.flatMap((s) => s.pts.map((p) => p.y)).filter((y) => y !== null);
  const yMax = Math.max(o.yMax || 0, ...allY, 1) * 1.08;
  const X = (x) => L + ((x - xMin) / (xMax - xMin)) * (W - L - R);
  const Y = (y) => T + (1 - y / yMax) * (H - T - B);
  const xf = o.xFmt || fmtPK;
  let g = '';
  // rejilla y eje Y
  const stepY = yMax > 12 ? 4 : 2;
  for (let y = 0; y <= yMax; y += stepY) {
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#e3e7ee"/><text x="${L - 4}" y="${Y(y) + 3}" text-anchor="end" font-size="9" fill="#5d6878">${fmt(y, 0)}</text>`;
  }
  // eje X: marcas en el paso de registro o en un paso redondo (las etiquetas, como mucho 5)
  const mx = marcasX(xMin, xMax, o.paso);
  const cada = Math.ceil(mx.length / 5);
  mx.forEach((x, i) => {
    if (x > xMin && x < xMax) g += `<line x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${H - B}" stroke="#e3e7ee"/>`;
    if (i % cada) return;
    const an = X(x) - L < 15 ? 'start' : W - R - X(x) < 15 ? 'end' : 'middle';
    g += `<text x="${X(x)}" y="${H - 8}" text-anchor="${an}" font-size="9" fill="#5d6878">${esc(xf(x))}</text>`;
  });
  if (o.nom) g += `<line x1="${L}" x2="${W - R}" y1="${Y(o.nom)}" y2="${Y(o.nom)}" stroke="#7887a5" stroke-dasharray="4 3"/><text x="${W - R - 2}" y="${Y(o.nom) - 3}" text-anchor="end" font-size="8.5" fill="#5d6878">nominal ${esc(fmt(o.nom, 3))}</text>`;
  (o.marks || []).forEach((m) => {
    if (m.x < xMin || m.x > xMax) return;
    g += `<line x1="${X(m.x)}" x2="${X(m.x)}" y1="${T}" y2="${H - B}" stroke="#001B50" stroke-dasharray="2 3" opacity=".5"/><text x="${X(m.x) + 2}" y="${T + 8}" font-size="8.5" fill="#001B50">${esc(m.label)}</text>`;
  });
  if (o.am !== null && o.am !== undefined) g += `<line x1="${L}" x2="${W - R}" y1="${Y(o.am)}" y2="${Y(o.am)}" stroke="#d4a800" stroke-dasharray="5 3"/>`;
  if (o.ro !== null && o.ro !== undefined) g += `<line x1="${L}" x2="${W - R}" y1="${Y(o.ro)}" y2="${Y(o.ro)}" stroke="#c0392b" stroke-dasharray="5 3"/>`;
  for (const s of series) {
    const pts = s.pts.filter((p) => p.y !== null && p.x !== null).sort((a, b) => a.x - b.x);
    if (pts.length > 1) g += `<polyline fill="none" stroke="${s.color || '#001B50'}" stroke-width="1.6" points="${pts.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')}"/>`;
    for (const p of pts) {
      const c = p.lv !== null && p.lv !== undefined ? LV_COLOR[p.lv] : (s.color || '#001B50');
      g += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.2" fill="${c}" stroke="#fff" stroke-width="1"/>`;
    }
  }
  if (!allY.length) g += `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="11" fill="#8a94a3">Sin lecturas todavía</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="perfil" role="img" aria-label="${esc(o.aria || 'Perfil de espesor mínimo')}">${g}</svg>`;
}

/** Barra de cobertura: tramos = [{ a, b, color }] sobre [xMin, xMax]; huecos en rojo rayado. */
export function coberturaSVG(tramos, xMin, xMax, marks = []) {
  const W = 360;
  const H = 62;
  const L = 6;
  const R = 6;
  const X = (x) => L + ((x - xMin) / Math.max(1, xMax - xMin)) * (W - L - R);
  let g = `<defs><pattern id="hueco" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><rect width="2.5" height="5" fill="#c0392b"/></pattern></defs>`;
  g += `<rect x="${L}" y="20" width="${W - L - R}" height="18" fill="url(#hueco)" stroke="#c0392b" stroke-width=".6"/>`;
  for (const t of tramos) {
    const a = Math.max(xMin, Math.min(t.a, t.b));
    const b = Math.min(xMax, Math.max(t.a, t.b));
    if (b <= a) continue;
    g += `<rect x="${X(a).toFixed(1)}" y="20" width="${(X(b) - X(a)).toFixed(1)}" height="18" fill="${t.color}"/>`;
  }
  marks.forEach((m) => {
    if (m.x < xMin - 1 || m.x > xMax + 1) return;
    const x = Math.max(L, Math.min(W - R, X(m.x)));
    g += `<line x1="${x}" x2="${x}" y1="14" y2="44" stroke="#14202e" stroke-width="1"/><text x="${x}" y="11" text-anchor="middle" font-size="9" font-weight="700" fill="#14202e">${esc(m.label)}</text>`;
  });
  g += `<text x="${L}" y="56" font-size="9" fill="#5d6878">${esc(fmtPK(xMin))}</text><text x="${W - R}" y="56" text-anchor="end" font-size="9" fill="#5d6878">${esc(fmtPK(xMax))}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="cobertura" role="img" aria-label="Cobertura de la línea">${g}</svg>`;
}

/**
 * Dial de posiciones (0° arriba, 90° a la derecha mirando en el sentido del avance).
 * sel: array de ángulos seleccionados. centro: texto en el medio.
 */
export function dialHTML(sel = [], centro = '', { name = 'dial' } = {}) {
  const set = new Set((sel || []).map(Number));
  const btns = ANG.map((a) => {
    const rad = (a * Math.PI) / 180;
    const x = 50 + 39 * Math.sin(rad);
    const y = 50 - 39 * Math.cos(rad);
    return `<button type="button" class="dial-b${set.has(a) ? ' on' : ''}" data-${name}="${a}" style="left:${x}%;top:${y}%" aria-pressed="${set.has(a)}">${a}°</button>`;
  }).join('');
  return `<div class="dial"><div class="dial-ring"></div><span class="dial-c">${esc(centro)}</span>${btns}</div>`;
}
