// Inspección Acueducto · PDF (A4 vertical, registro interno de campo: solo logo SOLVERS, sin firmas).
// Dos documentos: el informe de un equipo (un manhole y un sentido) y el consolidado de la línea.
import { APP_VERSION, APP_NAME, EMPRESA, RIF } from '../../config.js';
import { fotoParaPdf } from '../../photos.js';
import { num, fmt, fmtPK, fechaVE, durTxt } from '../../util.js';
import {
  ANG, regStats, informeStats, nominal, nivel, umbrales, abscisaFn, posTxt, fotoPosTxt, hm, medidaDef, marcasX
} from './calc.js';

const AZUL = [0, 27, 80];
const NARANJA = [254, 54, 0];
const TEXTO = [20, 32, 46];
const GRIS = [93, 104, 120];
const LINEA = [190, 198, 210];
const CAB = [233, 238, 247];
const LV_FILL = [[227, 244, 225], [255, 244, 184], [253, 226, 223]];
const LV_TXT = [[30, 110, 45], [110, 85, 0], [170, 40, 30]];
const SERIES = [[0, 27, 80], [212, 46, 0], [46, 139, 62], [123, 63, 160], [10, 124, 134], [138, 90, 0]];

const M = 12;
const PW = 210;
const W = PW - 2 * M;
const BOTTOM = 282;

/** Caracteres que la fuente estándar del PDF no tiene. */
const T = (s) => String(s ?? '')
  .replace(/₂/g, '2').replace(/→/g, '>').replace(/≈/g, '~').replace(/[✓✔]/g, '').replace(/⚠/g, '!')
  .replace(/−/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

let logoCache = null;
async function getLogo() {
  if (logoCache) return logoCache;
  try {
    const blob = await (await fetch('img/logo-solvers.png')).blob();
    logoCache = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  } catch { logoCache = null; }
  return logoCache;
}

/* ---------------------------- Kit de dibujo ---------------------------- */

async function crear({ titulo, sub, derecha, pie }) {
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
      doc.setFont('helvetica', 'italic'); doc.setFontSize(7); doc.setTextColor(...GRIS);
      k.ensure(4); doc.text(T(t), M, k.y + 2.5); k.y += 4.5;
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

/** Gráfico de perfil en el PDF. series: [{ color, pts: [{x, y, lv}] }] */
function perfil(k, series, o) {
  const { doc } = k;
  const h = o.h || 46;
  k.ensure(h + 8);
  const x0 = M + 9;
  const y0 = k.y;
  const w = W - 11;
  const ph = h - 8;
  const xMin = o.xMin ?? 0;
  const xMax = o.xMax > xMin ? o.xMax : xMin + 1;
  const ys = series.flatMap((s) => s.pts.map((p) => p.y)).filter((y) => y !== null);
  const yMax = Math.max(o.yMax || 0, ...ys, 1) * 1.08;
  const X = (x) => x0 + ((x - xMin) / (xMax - xMin)) * w;
  const Y = (y) => y0 + (1 - y / yMax) * ph;
  doc.setFontSize(6.5); doc.setTextColor(...GRIS); doc.setFont('helvetica', 'normal');
  const step = yMax > 12 ? 4 : 2;
  doc.setDrawColor(225, 229, 236);
  for (let y = 0; y <= yMax; y += step) { doc.line(x0, Y(y), x0 + w, Y(y)); doc.text(fmt(y, 0), x0 - 1.5, Y(y), { align: 'right', baseline: 'middle' }); }
  // eje X: en las progresivas del paso de registro (si caben ≤ 10 marcas) o en un paso redondo
  for (const xv of marcasX(xMin, xMax, o.paso)) {
    if (xv > xMin + 1e-6 && xv < xMax - 1e-6) doc.line(X(xv), y0, X(xv), y0 + ph);
    const al = X(xv) - x0 < 6 ? 'left' : x0 + w - X(xv) < 6 ? 'right' : 'center';
    doc.text(T(fmtPK(xv)), X(xv), y0 + ph + 4, { align: al });
  }
  doc.setDrawColor(...LINEA); doc.rect(x0, y0, w, ph);
  (o.marks || []).forEach((m) => {
    if (m.x < xMin || m.x > xMax) return;
    doc.setDrawColor(...AZUL); doc.setLineDashPattern([0.8, 1], 0); doc.line(X(m.x), y0, X(m.x), y0 + ph); doc.setLineDashPattern([], 0);
    doc.setTextColor(...AZUL); doc.text(T(m.label), X(m.x) + 0.8, y0 + 3);
  });
  const dash = (v, c) => { if (v === null || v === undefined) return; doc.setDrawColor(...c); doc.setLineDashPattern([2, 1.2], 0); doc.line(x0, Y(v), x0 + w, Y(v)); doc.setLineDashPattern([], 0); };
  if (o.nom) {
    dash(o.nom, [120, 135, 165]);
    doc.setTextColor(120, 135, 165); doc.setFontSize(6.3);
    doc.text(T(`nominal ${fmt(o.nom, 3)}`), x0 + w - 1, Y(o.nom) - 1, { align: 'right' });
  }
  dash(o.am, [212, 168, 0]);
  dash(o.ro, [192, 57, 43]);
  series.forEach((s, si) => {
    const c = s.color || SERIES[si % SERIES.length];
    const pts = s.pts.filter((p) => p.y !== null && p.x !== null).sort((a, b) => a.x - b.x);
    doc.setDrawColor(...c); doc.setLineWidth(0.45);
    for (let i = 1; i < pts.length; i++) doc.line(X(pts[i - 1].x), Y(pts[i - 1].y), X(pts[i].x), Y(pts[i].y));
    doc.setLineWidth(0.2);
    pts.forEach((p) => {
      const f = p.lv !== null && p.lv !== undefined ? LV_TXT[p.lv] : c;
      doc.setFillColor(...f); doc.setDrawColor(255, 255, 255); doc.circle(X(p.x), Y(p.y), 0.9, 'FD');
    });
  });
  if (!ys.length) { doc.setTextColor(...GRIS); doc.text('Sin lecturas', x0 + w / 2, y0 + ph / 2, { align: 'center' }); }
  doc.setTextColor(...GRIS); doc.setFontSize(6.3);
  doc.text(T(o.leyenda || 'mm'), x0, y0 + ph + 8);
  k.y += h + 4;
}

function fotoBox(k, img, x, y, w, h, cap) {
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

/** Calibración del instrumento: «29-11-2026 · verificado con patrón», «Verificado con patrón» o «—». */
const calTxt = (x) => {
  const t = [x.calibracion ? fechaVE(x.calibracion) : '', x.verificado ? 'verificado con patrón' : ''].filter(Boolean).join(' · ');
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '—';
};
const v = (x, suf = '') => (x === null || x === undefined || x === '' ? '—' : `${x}${suf}`);
const lvCell = (val, s, dec = 1, bold = false) => {
  const n = nivel(val, s);
  return { t: val === null ? '' : fmt(val, dec), fill: n !== null ? LV_FILL[n] : null, color: n !== null ? LV_TXT[n] : TEXTO, bold, align: 'center' };
};

/* ---------------------------- PDF del informe ---------------------------- */

export async function generarPdfInforme(d, s, rec) {
  const st = informeStats(d, s);
  const nom = nominal(d, s);
  const { am, ro } = umbrales(s);
  const ab = abscisaFn(d, s);
  const k = await crear({
    titulo: 'REGISTRO DE CAMPO — INSPECCIÓN INTERNA DE ACUEDUCTO',
    sub: [d.linea, d.cliente, d.mh && `${d.mh} hacia ${d.hacia || '?'}`].filter(Boolean).join(' · '),
    derecha: [`N° ${d.numero || '—'}`, `Fecha ${fechaVE(d.fecha) || '—'}`, d.equipo || ''],
    pie: 'Registro interno de campo'
  });

  // numeración de fotos: manhole primero, luego los registros por progresiva
  const fotos = [];
  (d.fotosMh || []).forEach((f) => fotos.push({ f, cap: f.tipo === 'mapa' ? 'Captura de Maps' : 'Manhole ' + (d.mh || '') }));
  const fnum = new Map();
  for (const r of st.regs) {
    for (const f of r.fotos || []) {
      fotos.push({ f, r, cap: [`PK ${fmtPK(num(r.pk))}`, fotoPosTxt(f.pos), f.ref, f.nota].filter(Boolean).join(' · ') });
    }
  }
  fotos.forEach((x, i) => { x.n = i + 1; fnum.set(x.f.id, i + 1); });
  const fRef = (r, ref) => (r.fotos || []).filter((f) => f.ref === ref).map((f) => 'F-' + fnum.get(f.id)).join(', ');
  const fRango = (r) => {
    const ns = (r.fotos || []).map((f) => fnum.get(f.id)).sort((a, b) => a - b);
    return !ns.length ? '—' : ns.length === 1 ? `F-${ns[0]}` : `F-${ns[0]}–${ns[ns.length - 1]}`;
  };

  /* 1. Datos generales */
  k.h4('1. DATOS GENERALES');
  k.kv([
    ['Línea', v(d.linea)], ['Cliente', v(d.cliente)], ['Diámetro', v(d.diametro)],
    ['Esp. nominal', nom ? `${fmt(nom, 3)} mm` : '—'], ['Material', v(d.material)], ['Estado al entrar', v(d.estadoEntrada)],
    ['Horario', `${v(d.horaInicio)} – ${v(d.horaFin)}`], ['Equipo', v(d.equipo)], ['N° inspección', v(d.numero)]
  ], 3, { lw: 21 });

  /* 2. Equipo */
  k.h4('2. EQUIPO');
  const yEq = k.y;
  const per = (d.participantes || []).map((p) => [p.nombre, p.cedula || '—', p.rol || '—']);
  k.table([{ t: 'Nombre', w: 40 }, { t: 'Cédula', w: 25 }, { t: 'Rol', w: 26 }], per.length ? per : [['—', '', '']], { x: M });
  const yA = k.y;
  k.y = yEq;
  const ins = (d.instrumentos || []).map((x) => [x.tipo + (x.modelo ? ` (${x.modelo})` : ''), x.serie || '—', calTxt(x)]);
  k.table([{ t: 'Instrumento', w: 44 }, { t: 'Serie', w: 20 }, { t: 'Calibración', w: 29 }], ins.length ? ins : [['—', '', '']], { x: M + 93 });
  k.y = Math.max(k.y, yA);

  /* 3. Manhole y sentido */
  k.h4('3. MANHOLE DE ENTRADA Y SENTIDO', 50);
  const g = d.gps;
  const gas = d.gases || {};
  const gasTxt = ['o2', 'lel', 'h2s', 'co'].some((x) => (gas[x] ?? '') !== '')
    ? `O2 ${v(gas.o2, ' %')} · LEL ${v(gas.lel, ' %')} · H2S ${v(gas.h2s, ' ppm')} · CO ${v(gas.co, ' ppm')}` : '—';
  const fin = st.pkFin;
  const pairs = [
    ['Manhole', `${v(d.mh)}${d.bocaDiam ? ' · boca ' + d.bocaDiam : ''}${ab ? ' · abscisa ' + fmtPK(ab(0)) : ''}`],
    ['Ubicación', v(d.ubicacion)],
    ['Coordenadas', g ? `${g.lat.toFixed(5)}, ${g.lon.toFixed(5)} (±${Math.round(g.acc)} m, ${g.hora})` : '—'],
    ['Sentido', [d.hacia && `Hacia ${d.hacia}`, d.flujo, d.rumbo && `rumbo ${d.rumbo}`].filter(Boolean).join(' · ') || '—'],
    ['Gases', gasTxt],
    ['Meta / paso', `${num(d.meta) !== null ? fmtPK(num(d.meta)) : '—'} · paso ${v(d.paso, ' m')}${d.horaLimite ? ` · hora límite ${d.horaLimite}` : ''}`],
    ['Recorrido', `${fmtPK(0)} a ${fin !== null ? fmtPK(fin) : '—'}${ab && fin !== null ? ` (abscisas ${fmtPK(ab(0))} a ${fmtPK(ab(fin))})` : ''}`],
    ['Dentro del tubo', `${v(d.entrada)} – ${v(d.salida)}${st.dentro !== null ? ` (${durTxt(st.dentro)})` : ''}`],
    ['Fin', [d.motivoFin, d.salidaPor && `salida por ${d.salidaPor === 'Otro manhole' ? (d.salidaMh || 'otro manhole') : 'el mismo manhole'}`].filter(Boolean).join(' · ') || '—']
  ];
  const fmh = fotos.filter((x) => !x.r).slice(0, 2);
  const yM = k.y;
  const kvW = fmh.length ? 124 : W;
  k.kv(pairs, 1, { w: kvW, lw: 24, wrap: [1] });
  if (fmh.length) {
    const yEnd = k.y;
    const bw = (W - kvW - 3) / 1;
    const bh = Math.min(34, (yEnd - yM - 2) / fmh.length - 1.5);
    for (let i = 0; i < fmh.length; i++) {
      const img = await fotoParaPdf(fmh[i].f.id);
      fotoBox(k, img, M + kvW + 3, yM + i * (bh + 2), bw, bh, `F-${fmh[i].n} · ${fmh[i].cap}`);
    }
    k.y = Math.max(yEnd, yM + fmh.length * (bh + 2));
  }

  /* 4. Perfil */
  k.h4('4. PERFIL DE ESPESOR MÍNIMO', 50);
  const pts = st.regs.map((r) => { const x = regStats(r, d, s); return { x: num(r.pk), y: x.min, lv: x.lv }; });
  perfil(k, [{ color: AZUL, pts }], { xMin: 0, xMax: Math.max(num(d.meta) || 0, st.lastPk || 0, 10), paso: num(d.paso), yMax: nom, nom, am, ro, leyenda: `mm · progresiva desde ${d.mh || 'el manhole'}${am !== null ? ` · amarillo < ${fmt(am, 1)}` : ''}${ro !== null ? ` · rojo < ${fmt(ro, 1)}` : ''}` });

  /* 5. Espesores */
  k.h4('5. ESPESORES POR PROGRESIVA (mm)', 20);
  const cols = [{ t: 'PK', w: 15 }, { t: 'Hora', w: 10 }, ...ANG.map((a) => ({ t: `${a}°`, w: 11.5, align: 'center' })), { t: 'Mín', w: 13, align: 'center' }, { t: '% nom.', w: 12, align: 'center' }, { t: 'Def. / Boq. / Fotos', w: 44 }];
  const dec = num(s.forms.acueducto.decimales) === 2 ? 2 : 1;
  const rows = st.regs.map((r) => {
    const x = regStats(r, d, s);
    return [
      { t: fmtPK(num(r.pk)) + (r.motivo === 'hallazgo' ? ' *' : ''), bold: r.motivo === 'hallazgo' },
      r.hora || '',
      ...ANG.map((a) => (r.sl && r.sl[a] ? { t: 'S/L', color: GRIS, align: 'center' } : lvCell(x.vals[ANG.indexOf(a)], s, dec))),
      lvCell(x.min, s, dec, true),
      { t: x.pct !== null ? `${fmt(x.pct, 0)} %` : '', align: 'center' },
      [(r.defectos || []).map((y) => 'D-' + y.n).join(', ') || '—', (r.boquillas || []).map((y) => 'B-' + y.n).join(', ') || '—', fRango(r)].join(' / ')
    ];
  });
  k.table(cols, rows.length ? rows : [['Sin registros']], { fs: 7 });
  const sls = st.regs.flatMap((r) => ANG.filter((a) => r.sl && r.sl[a]).map((a) => `${fmtPK(num(r.pk))} ${a}°: ${r.sl[a]}`));
  k.nota(`* = registro por hallazgo. S/L = sin lectura${sls.length ? ' (' + sls.join('; ') + ')' : ''}. Ángulos: 0° = clave, 90° = derecha mirando hacia ${d.hacia || 'el avance'}.`);

  /* 6. Resumen */
  k.h4('6. RESUMEN', 24);
  const tipos = Object.entries(st.defTipos).map(([t, n]) => `${t} ${n}`).join(', ');
  k.kv([
    ['Longitud', st.longitud !== null ? `${fmt(st.longitud, 1)} m` : '—'], ['Registros', String(st.n)], ['Tiempo dentro', st.dentro !== null ? durTxt(st.dentro) : '—'],
    ['Espesor mín.', st.min !== null ? `${fmt(st.min, 2)} mm (${fmt(st.pct, 0)} %) · PK ${fmtPK(num(st.minReg.r.pk))}${st.minReg.st.minAng !== null ? ' a ' + st.minReg.st.minAng + '°' : ''}` : '—'],
    ['Bajo umbral', am !== null || ro !== null ? `amarillo ${st.nAm} · rojo ${st.nRo}` : 'sin umbrales'], ['Ritmo', st.ritmo !== null ? `${fmt(st.ritmo, st.ritmo < 10 ? 1 : 0)} min/registro${st.ritmoEntreReg ? ' (entre registros)' : ''}` : '—'],
    ['Boquillas', String(st.boq)], ['Defectos', `${st.def}${tipos ? ' · ' + tipos : ''}`], ['Fotos', String(fotos.length)]
  ], 3, { lw: 20 });

  /* 7. Boquillas */
  const boqs = st.regs.flatMap((r) => (r.boquillas || []).map((b) => ({ r, b })));
  if (boqs.length) {
    k.h4('7. BOQUILLAS');
    k.table([{ t: 'N°', w: 12 }, { t: 'PK', w: 16 }, { t: 'Posición', w: 17, align: 'center' }, { t: 'Ø', w: 12, align: 'center' }, { t: 'Tipo', w: 42 }, { t: 'Estado', w: 34 }, { t: 'Fotos', w: 53 }],
      boqs.map(({ r, b }) => ['B-' + b.n, fmtPK(num(r.pk)), b.pos !== '' && b.pos !== undefined ? b.pos + '°' : '—', b.diam || '—', b.tipo || '—', b.estado || '—', fRef(r, 'B-' + b.n) || '—']));
  }

  /* 8. Defectos */
  const defs = st.regs.flatMap((r) => (r.defectos || []).map((x) => ({ r, x })));
  if (defs.length) {
    k.h4(`${boqs.length ? '8' : '7'}. DEFECTOS`);
    k.table([{ t: 'N°', w: 11 }, { t: 'PK', w: 15 }, { t: 'Tipo', w: 40 }, { t: 'Posición', w: 22, align: 'center' }, { t: 'Largo × ancho', w: 22, align: 'center' }, { t: 'Esp. mín', w: 15, align: 'center' }, { t: 'Severidad', w: 18 }, { t: 'Fotos', w: 43 }],
      defs.map(({ r, x }) => {
        const em = num(x.espMin);
        return ['D-' + x.n, fmtPK(num(r.pk)), x.tipo || '—', posTxt(x) || '—', medidaDef(x) || '—', em !== null ? lvCell(em, s, 2) : '—',
          { t: x.sev || '—', color: x.sev === 'Severo' ? LV_TXT[2] : TEXTO, bold: x.sev === 'Severo' }, fRef(r, 'D-' + x.n) || '—'];
      }), { wrap: [2] });
  }

  /* Observaciones */
  const obs = st.regs.filter((r) => r.obs || r.video).map((r) => `PK ${fmtPK(num(r.pk))}${r.hora ? ' (' + r.hora + ')' : ''}${r.video ? ' · video ' + r.video : ''}${r.obs ? ': ' + r.obs : ''}`);
  if (obs.length || d.obs) {
    k.h4('OBSERVACIONES');
    obs.forEach((t) => k.texto(t));
    if (d.obs) k.texto('Generales: ' + d.obs);
  }

  /* Anexo fotográfico: 2 por fila, cada fila al alto de sus fotos (horizontales 16:9 → 8 por página;
     verticales, con tope de alto → 4). Sigue en la misma página si cabe la primera fila. */
  if (fotos.length) {
    const bw = (W - 4) / 2;
    const CAP = 6;
    const imgs = [];
    for (const x of fotos) imgs.push(await fotoParaPdf(x.f.id));
    const alto = (img) => (img && img.w > 0 ? Math.min(100, ((bw - 2) * img.h) / img.w) + 2 : 40);
    const filaH = (i) => Math.max(alto(imgs[i]), i + 1 < imgs.length ? alto(imgs[i + 1]) : 0) + CAP;
    k.h4(`ANEXO FOTOGRÁFICO (${fotos.length} foto${fotos.length > 1 ? 's' : ''})`, filaH(0));
    for (let i = 0; i < fotos.length; i += 2) {
      const rh = filaH(i);
      if (k.ensure(rh)) k.h4('ANEXO FOTOGRÁFICO (cont.)', rh);
      for (let j = 0; j < 2 && i + j < fotos.length; j++) {
        fotoBox(k, imgs[i + j], M + j * (bw + 4), k.y, bw, rh, `F-${fotos[i + j].n} · ${fotos[i + j].cap}`);
      }
      k.y += rh + 4;
    }
  }
  void rec;
  return k.finish();
}

/* ---------------------------- PDF consolidado ---------------------------- */

export async function generarPdfConsolidado(c, s) {
  const k = await crear({
    titulo: 'CONSOLIDADO DE INSPECCIÓN INTERNA — LÍNEA COMPLETA',
    sub: [c.linea, s.forms.acueducto.cliente, `tramo ${fmtPK(c.tramo.a)} a ${fmtPK(c.tramo.b)}`].filter(Boolean).join(' · '),
    derecha: [`${c.inc.length} informe${c.inc.length === 1 ? '' : 's'}`, `Fecha ${fechaVE(new Date().toISOString().slice(0, 10))}`],
    pie: 'Consolidado interno'
  });
  const { doc } = k;
  const col = (x) => { const h = x.color.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const largo = c.tramo.b - c.tramo.a;

  /* 1. Cobertura */
  k.h4(`1. COBERTURA · ${fmt(c.cubierto, 0)} de ${fmt(largo, 0)} m`, 26);
  const X = (x) => M + ((x - c.tramo.a) / Math.max(1, largo)) * W;
  const y = k.y + 5;
  doc.setFillColor(...LV_FILL[2]); doc.setDrawColor(192, 57, 43); doc.rect(M, y, W, 7, 'FD');
  c.inc.forEach((x) => {
    const a = Math.max(c.tramo.a, Math.min(x.a, x.b));
    const b = Math.min(c.tramo.b, Math.max(x.a, x.b));
    if (b > a) { doc.setFillColor(...col(x)); doc.rect(X(a), y, X(b) - X(a), 7, 'F'); }
  });
  doc.setFontSize(6.8); doc.setFont('helvetica', 'bold'); doc.setTextColor(...TEXTO);
  c.manholes.forEach((m) => {
    if (m.x < c.tramo.a - 1 || m.x > c.tramo.b + 1) return;
    const xx = Math.max(M, Math.min(M + W, X(m.x)));
    doc.setDrawColor(...TEXTO); doc.line(xx, y - 1.5, xx, y + 8.5);
    doc.text(T(`${m.id} ${fmtPK(m.x)}`), xx, y - 2.2, { align: 'center' });
  });
  doc.setFont('helvetica', 'normal'); doc.setTextColor(...GRIS);
  doc.text(T(fmtPK(c.tramo.a)), M, y + 11); doc.text(T(fmtPK(c.tramo.b)), M + W, y + 11, { align: 'right' });
  let lx = M + 30;
  c.equipos.forEach((e) => { doc.setFillColor(...col({ color: c.color(e) })); doc.rect(lx, y + 9, 4, 2.5, 'F'); doc.setTextColor(...TEXTO); doc.text(T(e), lx + 5, y + 11); lx += doc.getTextWidth(T(e)) + 10; });
  doc.setFillColor(...LV_FILL[2]); doc.setDrawColor(192, 57, 43); doc.rect(lx, y + 9, 4, 2.5, 'FD'); doc.text('Sin inspeccionar', lx + 5, y + 11);
  k.y = y + 15;
  if (c.huecos.length) k.nota('Sin inspeccionar: ' + c.huecos.map(([p, q]) => `${fmtPK(p)} a ${fmtPK(q)} (${fmt(q - p, 0)} m)`).join(' · '));

  /* 2. Informes */
  k.h4('2. INFORMES INCLUIDOS');
  k.table([{ t: 'Equipo', w: 20 }, { t: 'N°', w: 22 }, { t: 'Entrada', w: 15 }, { t: 'Sentido', w: 22 }, { t: 'Abscisas', w: 28 }, { t: 'Long.', w: 14, align: 'center' }, { t: 'Reg.', w: 10, align: 'center' }, { t: 'Dentro del tubo', w: 23 }, { t: 'Fecha', w: 18 }, { t: 'Mín', w: 14, align: 'center' }],
    c.inc.map((x) => [
      { t: x.d.equipo || '—', color: col(x), bold: true }, x.d.numero || '—', x.d.mh, `Hacia ${x.d.hacia}`, `${fmtPK(x.a)} – ${fmtPK(x.b)}`,
      x.st.pkFin !== null ? `${fmt(x.st.pkFin, 0)} m` : '—', String(x.st.n), x.d.entrada ? `${x.d.entrada} – ${x.d.salida || '…'}` : '—', fechaVE(x.d.fecha), lvCell(x.st.min, s, 1, true)
    ]), { fs: 6.9 });

  /* 3. Perfil */
  k.h4('3. PERFIL DE ESPESOR MÍNIMO EN LA LÍNEA', 54);
  perfil(k, c.inc.map((x) => ({ color: col(x), pts: x.st.regs.map((r) => { const st = regStats(r, x.d, s); return { x: x.ab(num(r.pk)), y: st.min, lv: st.lv }; }) })),
    { xMin: c.tramo.a, xMax: c.tramo.b, yMax: c.nominal, nom: c.nominal, am: c.am, ro: c.ro, h: 52, marks: c.manholes.map((m) => ({ x: m.x, label: m.id })), leyenda: 'mm · abscisa de la línea' });

  /* 4. Resumen */
  k.h4('4. RESUMEN', 22);
  k.kv([
    ['Cobertura', `${fmt(c.cubierto, 0)} de ${fmt(largo, 0)} m`], ['Registros', String(c.regs.length)], ['Boquillas', String(c.boqs.length)],
    ['Espesor mín.', c.min ? `${fmt(c.min.st.min, 2)} mm · ${fmtPK(c.min.abs)} (${c.min.x.d.mh}, ${fmt(c.min.pk, 1)} m hacia ${c.min.x.d.hacia})` : '—'],
    ['Bajo umbral', c.am !== null || c.ro !== null ? `amarillo ${c.nAm} · rojo ${c.nRo}` : 'sin umbrales en Ajustes'], ['Defectos', String(c.defs.length)]
  ], 3, { lw: 20 });

  /* 5. Registros críticos */
  const crit = c.regs.filter((g) => g.st.min !== null).sort((a, b) => a.st.min - b.st.min);
  const lista = c.am !== null ? crit.filter((g) => g.st.lv >= 1) : crit.slice(0, 15);
  k.h4(c.am !== null ? `5. REGISTROS BAJO EL UMBRAL AMARILLO (${fmt(c.am, 1)} mm)` : '5. LOS 15 REGISTROS CON MENOR ESPESOR');
  k.table([{ t: 'Abscisa', w: 20 }, { t: 'Informe', w: 58 }, { t: 'PK local', w: 18 }, { t: 'Ángulo', w: 16, align: 'center' }, { t: 'Mín (mm)', w: 18, align: 'center' }, { t: '% nom.', w: 16, align: 'center' }, { t: 'Hora', w: 14 }, { t: 'Def.', w: 26 }],
    lista.length ? lista.map((g) => [fmtPK(g.abs), `${g.x.d.equipo || '—'} · ${g.x.d.mh} hacia ${g.x.d.hacia}`, fmtPK(g.pk), g.st.minAng !== null ? g.st.minAng + '°' : '', lvCell(g.st.min, s, 2, true), g.st.pct !== null ? `${fmt(g.st.pct, 0)} %` : '', g.r.hora || '', (g.r.defectos || []).map((y) => 'D-' + y.n).join(', ') || '—']) : [['Ninguno']]);

  /* 6. Defectos */
  if (c.defs.length) {
    k.h4('6. DEFECTOS');
    k.table([{ t: 'Abscisa', w: 18 }, { t: 'Informe', w: 46 }, { t: 'N°', w: 10 }, { t: 'Tipo', w: 38 }, { t: 'Posición', w: 20, align: 'center' }, { t: 'L × A', w: 20, align: 'center' }, { t: 'Esp. mín', w: 15, align: 'center' }, { t: 'Severidad', w: 19 }],
      c.defs.sort((a, b) => a.abs - b.abs).map((g) => [fmtPK(g.abs), `${g.x.d.equipo || '—'} · ${g.x.d.mh} hacia ${g.x.d.hacia} · PK ${fmtPK(g.pk)}`, 'D-' + g.df.n, g.df.tipo || '—', posTxt(g.df) || '—', medidaDef(g.df) || '—', num(g.df.espMin) !== null ? lvCell(num(g.df.espMin), s, 2) : '—', { t: g.df.sev || '—', color: g.df.sev === 'Severo' ? LV_TXT[2] : TEXTO, bold: g.df.sev === 'Severo' }]), { wrap: [3] });
  }

  /* 7. Boquillas */
  if (c.boqs.length) {
    k.h4(`${c.defs.length ? '7' : '6'}. BOQUILLAS`);
    k.table([{ t: 'Abscisa', w: 18 }, { t: 'Informe', w: 56 }, { t: 'N°', w: 10 }, { t: 'Posición', w: 16, align: 'center' }, { t: 'Ø', w: 12, align: 'center' }, { t: 'Tipo', w: 40 }, { t: 'Estado', w: 34 }],
      c.boqs.sort((a, b) => a.abs - b.abs).map((g) => [fmtPK(g.abs), `${g.x.d.equipo || '—'} · ${g.x.d.mh} hacia ${g.x.d.hacia} · PK ${fmtPK(g.pk)}`, 'B-' + g.bq.n, g.bq.pos !== '' && g.bq.pos !== undefined ? g.bq.pos + '°' : '—', g.bq.diam || '—', g.bq.tipo || '—', g.bq.estado || '—']));
  }
  k.nota('Abscisa = abscisa del manhole de entrada ± progresiva local según el sentido (manholes y abscisas de Ajustes, valores aproximados).');
  void hm;
  return k.finish();
}
