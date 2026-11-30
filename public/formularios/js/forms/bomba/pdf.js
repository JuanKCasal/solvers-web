// Mantenimiento de bombas · PDF (registro interno, A4; estándar §4 y propuesta §4).
// Esta versión cubre General, Equipo, Bomba, Levantamiento del eje, Mediciones y Cierre;
// las demás fases (sitio, recepción, desarme, END, reparación, pruebas, montaje, arranque) se suman al programarlas.
import { fotoParaPdf } from '../../photos.js';
import { num, fmt, fechaVE } from '../../util.js';
import { desdeMm } from '../../unidades.js';
import { AZUL, TEXTO, GRIS, LINEA, LV_FILL, LV_TXT, M, W, T, crear, fotoBox } from '../../pdfkit.js';
import { calVencida } from '../../equipo.js';
import { ejeGeom } from './eje.js';
import {
  ejeStats, medStats, perfilDe, perfilInforme, tipoTxt, funcionDe, critTxt, mmTxt, critTirEst
} from './calc.js';

const v = (x, suf = '') => (x === null || x === undefined || x === '' ? '—' : `${x}${suf}`);
const resCell = (r) => (r === true ? { t: 'OK', color: LV_TXT[0], fill: LV_FILL[0], bold: true, align: 'center' } : r === false ? { t: 'X', color: LV_TXT[2], fill: LV_FILL[2], bold: true, align: 'center' } : { t: '', align: 'center' });

/** Longitud en mm y en pulgadas (milésimas o decimales, según Ajustes). */
function dos(mm, s, big = false) {
  if (mm === null || mm === undefined) return '';
  const dec = big || s.unidades.pulgadas === 'dec';
  const pulg = dec ? `${fmt(desdeMm(mm, 'in'), 4)}"` : `${fmt(desdeMm(mm, 'mils'), 1)} mils`;
  return `${mmTxt(mm, big)} (${pulg})`;
}
function valPdf(val, m, s) {
  if (val.v === null) return '—';
  if (m.kind === 'num' || m.kind === 'fases') return `${fmt(val.v, 1)} ${m.unit}`;
  return dos(val.v, s, !!m.big || m.kind === 'asiento');
}

/** Dibujo del eje con jsPDF (mismas proporciones que la pantalla). */
function dibujoEje(k, rows) {
  const { doc } = k;
  const H = 40;
  k.ensure(H + 4);
  const y0 = k.y;
  const cy = y0 + 17;
  const hm = 15;
  const x0 = M + 4;
  const ww = W - 8;
  const { segs, tot } = ejeGeom(rows);
  doc.setDrawColor(154, 163, 174); doc.setLineDashPattern([2, 1, 0.5, 1], 0); doc.line(M, cy, M + W, cy); doc.setLineDashPattern([], 0);
  segs.forEach((g, i) => {
    const x = x0 + g.x0 * ww;
    const w = (g.x1 - g.x0) * ww;
    const h = g.h * hm;
    const hex = g.out ? '#fde2df' : g.fill;
    doc.setFillColor(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
    if (g.out) doc.setDrawColor(192, 57, 43); else doc.setDrawColor(...AZUL);
    doc.setLineWidth(0.3); doc.rect(x, cy - h / 2, w, h, 'FD'); doc.setLineWidth(0.2);
    const cx = x + w / 2;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(6.6);
    doc.setTextColor(...(g.out ? LV_TXT[2] : AZUL));
    doc.text(T(`${g.r.L}${g.d ? ' Ø' + fmt(g.d, g.d < 100 ? 2 : 1) : ''}`), cx, y0 + (i % 2 ? 6.5 : 3), { align: 'center' });
    if (num(g.r.e.L)) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6); doc.setTextColor(...GRIS);
      doc.text(T(fmt(num(g.r.e.L), 1)), cx, cy + hm / 2 + (i % 2 ? 6.5 : 3.5), { align: 'center' });
    }
  });
  if (tot) {
    doc.setDrawColor(...AZUL); doc.line(x0, y0 + H - 6, x0 + ww, y0 + H - 6);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(...AZUL);
    doc.text(T(`Longitud ${fmt(tot, 1)} mm`), x0 + ww / 2, y0 + H - 7, { align: 'center' });
  }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6.2); doc.setTextColor(...GRIS);
  doc.text(T('< extremo del acople'), x0, y0 + H - 2);
  doc.text(T('extremo del impulsor >'), x0 + ww, y0 + H - 2, { align: 'right' });
  k.y = y0 + H + 2;
}

export async function generarPdfInforme(d, s, rec) {
  const B = d.bomba || {};
  const perfil = perfilDe(perfilInforme(d, s));
  const eje = ejeStats(d, s);
  const med = medStats(d, s);
  const k = await crear({
    titulo: 'REGISTRO INTERNO — MANTENIMIENTO DE BOMBA',
    sub: [d.tag, B.servicio, d.cliente].filter(Boolean).join(' · '),
    derecha: [`N° ${d.numero || '—'}`, `Fecha ${fechaVE(d.fechaInicio) || '—'}${d.fechaFin ? ' al ' + fechaVE(d.fechaFin) : ''}`, `Perfil ${perfil.l}`],
    pie: 'Registro interno de mantenimiento'
  });
  const A = d.alcance || {};
  const alcance = [A.desmonta && 'desmontaje en sitio', 'reparación en taller', A.end && 'END', A.pruebas && 'pruebas en taller', A.monta && 'montaje', A.alineacion && 'alineación y puesta en marcha'].filter(Boolean).join(' · ');

  /* 1. Datos generales */
  k.h4('1. DATOS GENERALES');
  k.kv([
    ['Cliente', v(d.cliente)], ['Planta', v(d.planta)], ['Área / unidad', v(d.area)],
    ['Orden', v(d.orden)], ['Tipo de trabajo', v(d.tipoTrabajo)], ['Contacto', v(d.contacto)],
    ['TAG', v(d.tag)], ['Perfil', perfil.l], ['N° informe', v(d.numero)]
  ], 3, { lw: 21 });
  k.kv([['Alcance', alcance], ['Síntoma', (B.sintomas || []).join(', ') || '—']], 1, { lw: 21, wrap: [1] });

  /* 2. Equipo */
  k.h4('2. EQUIPO DE TRABAJO E INSTRUMENTOS');
  const yEq = k.y;
  const per = (d.participantes || []).map((p) => [p.nombre, p.cedula || '—', p.rol || '—']);
  k.table([{ t: 'Nombre', w: 40 }, { t: 'Cédula', w: 24 }, { t: 'Rol', w: 24 }], per.length ? per : [['—', '', '']], { x: M });
  const yA = k.y;
  k.y = yEq;
  const cm = num((s.forms.bomba || {}).calMeses) || 0;
  const ins = (d.instrumentos || []).map((x) => {
    const venc = calVencida(x, cm);
    return [x.tipo + (x.modelo ? ` (${x.modelo})` : ''), x.serie || '—', { t: x.calibracion ? fechaVE(x.calibracion) + (venc ? ' (vencida)' : '') : '—', color: venc ? LV_TXT[2] : TEXTO, bold: venc }];
  });
  k.table([{ t: 'Instrumento', w: 48 }, { t: 'Serie', w: 21 }, { t: 'Calibración', w: 26 }], ins.length ? ins : [['—', '', '']], { x: M + 91 });
  k.y = Math.max(k.y, yA);

  /* 3. Bomba */
  k.h4('3. BOMBA, ACCIONADOR Y SERVICIO');
  const ac = B.acc || {};
  k.kv([
    ['Tipo', [tipoTxt(B.tipo), B.api].filter(Boolean).join(' · ') || '—'], ['Servicio', v(B.servicio)], ['Fluido', v(B.fluido)],
    ['Fabricante', [B.fabricante, B.modelo].filter(Boolean).join(' · ') || '—'], ['N° de serie', v(B.serie)], ['Etapas', v(B.etapas)],
    ['Caudal', v(B.caudal, ' m3/h')], ['Altura', v(B.altura, ' m')], ['rpm', v(B.rpm)],
    ['Ø impulsor', num(B.impInst) !== null ? `${dos(num(B.impInst), s, true)}${num(B.impMax) !== null ? ' · máx. ' + mmTxt(num(B.impMax), true) : ''}` : '—'], ['Giro', v(B.giro)], ['Horas', v(B.horas, ' h')],
    ['Accionador', [ac.tipo, ac.fabricante].filter(Boolean).join(' · ') || '—'], ['Potencia', v(ac.potencia, ' kW')], ['Tensión / corr.', [ac.tension && ac.tension + ' V', ac.corriente && ac.corriente + ' A'].filter(Boolean).join(' · ') || '—'],
    ['Sellado', [B.sello, B.plan && 'plan ' + B.plan].filter(Boolean).join(' · ') || '—'], ['Acople', [B.acople, num(B.dbse) !== null && `DBSE ${fmt(num(B.dbse), 1)} mm`].filter(Boolean).join(' · ') || '—'], ['Lubricación', v(B.lubricacion)],
    ['Rod. LA', v(B.rodLA)], ['Rod. LOA', v(B.rodLOA)], ['Últ. reparación', v(B.ultimaRep)]
  ], 3, { lw: 21 });

  /* 4. Eje */
  if (eje.n) {
    k.h4(`4. LEVANTAMIENTO DEL EJE${eje.out ? ` · ${eje.out} estación(es) fuera de criterio` : ''}`, 60);
    dibujoEje(k, eje.rows);
    const E = d.eje || {};
    k.kv([['Material', v(E.material)], ['Longitud', num(E.longitud) !== null ? `${fmt(num(E.longitud), 1)} mm (suma de estaciones ${fmt(eje.suma, 1)})` : `${fmt(eje.suma, 1)} mm (suma de estaciones)`], ['Apoyo', v(E.apoyo)], ['Rosca tuerca', v(E.rosca)]], 2, { lw: 21 });
    const p = (e, n, a) => mmTxt(num(((e.p || [])[n] || {})[a]));
    k.table([
      { t: 'Est.', w: 9, align: 'center' }, { t: 'Función', w: 31 }, { t: 'Ø nom.', w: 14, align: 'right' }, { t: 'Ø 0° / 90°', w: 27, align: 'center' }, { t: 'Ø 0° / 90° (2)', w: 27, align: 'center' },
      { t: 'Oval.', w: 11, align: 'right' }, { t: 'Conic.', w: 11, align: 'right' }, { t: 'TIR enc.', w: 13, align: 'right' }, { t: 'TIR dej.', w: 13, align: 'right' }, { t: 'L', w: 10, align: 'right' }, { t: 'Criterio TIR', w: 20 }
    ], eje.rows.map((r) => {
      const c = critTirEst(r.e, d, s);
      return [
        { t: r.L, bold: true, align: 'center', color: r.st.out ? LV_TXT[2] : AZUL },
        r.e.desc || funcionDe(r.e.funcion).l,
        num(r.e.nom) !== null ? fmt(num(r.e.nom), 3) : '—',
        [p(r.e, 0, 'a0'), p(r.e, 0, 'a90')].filter(Boolean).join(' / ') || '—',
        [p(r.e, 1, 'a0'), p(r.e, 1, 'a90')].filter(Boolean).join(' / ') || '—',
        r.st.oval !== null ? mmTxt(r.st.oval) : '—', r.st.conic !== null ? mmTxt(r.st.conic) : '—',
        r.st.tir !== null ? { t: fmt(r.st.tir, 3), color: r.st.out && r.st.motivos.includes('TIR') ? LV_TXT[2] : TEXTO, bold: r.st.out && r.st.motivos.includes('TIR'), fill: r.st.out && r.st.motivos.includes('TIR') ? LV_FILL[2] : null, align: 'right' } : '—',
        r.st.tirDej !== null ? { t: fmt(r.st.tirDej, 3), color: r.st.outDej ? LV_TXT[2] : TEXTO, align: 'right' } : '—',
        num(r.e.L) !== null ? fmt(num(r.e.L), 1) : '—',
        c ? critTxt(c, null, s, { mm: true }) : '—'
      ];
    }), { fs: 6.8 });
    const notas = eje.rows.filter((r) => r.st.motivos.length || (r.e.estado && r.e.estado !== 'Bueno') || r.e.obs).map((r) => `${r.L}: ${[r.st.motivos.length && 'fuera (' + r.st.motivos.join(', ') + ')', r.e.estado !== 'Bueno' && r.e.estado, r.e.obs].filter(Boolean).join(' · ')}`);
    k.nota(`Medidas en mm. Ø mínimo, ovalidad y conicidad calculados por la app.${notas.length ? ' ' + notas.join('; ') + '.' : ''}`);
  }

  /* 5. Mediciones */
  const filas = med.rows.filter((r) => r.enc.v !== null || r.dej.v !== null);
  k.h4(`${eje.n ? '5' : '4'}. MEDICIONES · ENCONTRADO Y DEJADO${med.out ? ` · ${med.out} fuera de criterio` : ''}`, 30);
  if (filas.length) {
    let g = '';
    const rows = [];
    filas.forEach((r) => {
      if (r.m.grupo !== g) { g = r.m.grupo; rows.push([{ t: g, bold: true, color: AZUL }, '', '', '', '', '', '']); }
      rows.push([
        r.m.label + (r.enc.deEje ? ` (eje ${r.enc.deEje})` : ''),
        valPdf(r.enc, r.m, s), resCell(r.rEnc), valPdf(r.dej, r.m, s), resCell(r.rDej),
        r.c ? critTxt(r.c, r.m, s, { mm: true }) : 'Sin criterio',
        r.c ? (r.c.fab ? `Fabricante${r.c.fuente && r.c.fuente !== 'Fabricante' ? ' · ' + r.c.fuente : ''}` : r.c.fuente || '—') : '—'
      ]);
    });
    k.table([
      { t: 'Medición', w: 46 }, { t: 'Encontrado', w: 28, align: 'right' }, { t: '', w: 7 }, { t: 'Dejado', w: 28, align: 'right' }, { t: '', w: 7 },
      { t: 'Criterio (mm)', w: 34 }, { t: 'Fuente', w: 36 }
    ], rows, { fs: 6.8, wrap: [0, 5, 6] });
    const obs = filas.filter((r) => r.x.obs).map((r) => `${r.m.label}: ${r.x.obs}`);
    k.nota(`Holguras y diámetros en mm; entre paréntesis en pulgadas. Anillos: holgura = Ø carcasa (mayor) - Ø impulsor (menor).${obs.length ? ' ' + obs.join('; ') + '.' : ''}`);
  } else k.texto('Sin mediciones cargadas.');

  /* Cierre */
  let n = eje.n ? 6 : 5;
  k.h4(`${n++}. CIERRE`);
  k.kv([['Causa probable', (d.causas || []).join(', ') || '—'], ['Estado final', v(d.estadoFinal)], ['Justificación', v(d.causaObs)], ['Recomendaciones', v(d.recomendaciones)], ['Observaciones', v(d.obs)]], 1, { lw: 26, wrap: [1] });

  /* Normas y criterios */
  k.h4(`${n++}. NORMAS Y CRITERIOS USADOS`);
  const fuentes = [...new Set([...med.rows.filter((r) => r.c && r.c.fuente && (r.enc.v !== null || r.dej.v !== null)).map((r) => r.c.fuente), ...eje.rows.map((r) => r.st.crit && r.st.crit.fuente).filter(Boolean)])];
  k.texto(`Perfil ${perfil.l}: ${perfil.normas}. El valor del manual del fabricante manda cuando existe (filas marcadas «Fabricante»).`);
  if (fuentes.length) k.texto('Fuentes de los criterios aplicados: ' + fuentes.join('; ') + '.');

  /* Anexo fotográfico */
  const fotos = ((d.eje && d.eje.fotos) || []).map((f, i) => ({ f, n: i + 1, cap: f.cap || 'Levantamiento del eje' }));
  if (fotos.length) {
    const bw = (W - 4) / 2;
    const imgs = [];
    for (const x of fotos) imgs.push(await fotoParaPdf(x.f.id));
    const alto = (img) => (img && img.w > 0 ? Math.min(100, ((bw - 2) * img.h) / img.w) + 2 : 40);
    const filaH = (i) => Math.max(alto(imgs[i]), i + 1 < imgs.length ? alto(imgs[i + 1]) : 0) + 6;
    k.h4(`ANEXO FOTOGRÁFICO (${fotos.length} foto${fotos.length > 1 ? 's' : ''})`, filaH(0));
    for (let i = 0; i < fotos.length; i += 2) {
      const rh = filaH(i);
      if (k.ensure(rh)) k.h4('ANEXO FOTOGRÁFICO (cont.)', rh);
      for (let j = 0; j < 2 && i + j < fotos.length; j++) fotoBox(k, imgs[i + j], M + j * (bw + 4), k.y, bw, rh, `F-${fotos[i + j].n} · ${fotos[i + j].cap}`);
      k.y += rh + 4;
    }
  }
  void rec; void LINEA;
  return k.finish();
}
