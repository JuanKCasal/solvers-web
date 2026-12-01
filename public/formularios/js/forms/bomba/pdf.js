// Mantenimiento de bombas · PDF (A4; estándar §4 y propuesta §4).
// Esta versión cubre General, Equipo, Bomba, Sitio y desmontaje, Recepción, Desarme, Levantamiento del eje, Mediciones,
// END, Diagnóstico, Reparación y ensamble, Pruebas en taller, Montaje y alineación, Puesta en marcha y Cierre.
import { fotoParaPdf } from '../../photos.js';
import { num, fmt, fechaVE } from '../../util.js';
import { desdeMm } from '../../unidades.js';
import { AZUL, TEXTO, GRIS, LINEA, CAB, LV_FILL, LV_TXT, M, W, T, crear, fotoBox } from '../../pdfkit.js';
import { rptoTxt } from './rep.js';
import { calVencida } from '../../equipo.js';
import { ejeGeom } from './eje.js';
import { fotosInforme } from './fotos.js';
import {
  ejeStats, medStats, sitioStats, recepStats, desStats, endStats, diagStats, repStats, prueStats, montaStats, accionCls, FUENTE_BAL, perfilDe, perfilInforme, tipoTxt, funcionDe, critTxt, mmTxt, critTirEst,
  PATAS, ALIN_FILAS, esRodamiento, COLS_T, RES_HID, RES_GIRO, FUGA_SELLO, FUENTE_HID, FUENTE_TEMP, HID_MIN, GIRO_MOTOR,
  arrStats, RES_ARR, SELLO_ARR, RUIDO_ARR, FUENTE_CORR, FUENTE_TENS
} from './calc.js';

const v = (x, suf = '') => (x === null || x === undefined || x === '' ? '—' : `${x}${suf}`);
const estCell = (e) => {
  const i = e === 'Bueno' ? 0 : e === 'Dañado' ? 1 : e === 'Reemplazar' ? 2 : -1;
  return i < 0 ? { t: e || 'Pendiente', color: e ? TEXTO : GRIS } : { t: e, color: LV_TXT[i], fill: LV_FILL[i], bold: i > 0 };
};
/** «F-3, F-4» o «F-3 a F-7» con los números del anexo. */
function refsTxt(arr, nums) {
  const ns = (arr || []).map((f) => nums.get(f.id)).filter(Boolean).sort((a, b) => a - b);
  if (!ns.length) return '';
  const seguidos = ns.every((x, i) => i === 0 || x === ns[i - 1] + 1);
  return ns.length > 2 && seguidos ? `F-${ns[0]} a F-${ns[ns.length - 1]}` : ns.map((x) => `F-${x}`).join(', ');
}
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
  const sit = sitioStats(d, s);
  const rc = recepStats(d, s);
  const ds = desStats(d);
  const en = endStats(d);
  const dg = diagStats(d, s);
  const A0 = d.alcance || {};
  const mo = montaStats(d, s);
  const ar = arrStats(d, s);
  // Fotos del anexo (numeradas F-1…) antes de las tablas, para citarlas
  const fotos = fotosInforme(d).filter((x) => (x.fase !== 'Sitio' || A0.desmonta) && (x.fase !== 'END' || A0.end) && (x.fase !== 'Pruebas' || A0.pruebas) && (x.fase !== 'Montaje' || mo.aplica) && (x.fase !== 'Arranque' || ar.aplica))
    .map((x, i) => {
      let cap = String(x.f.cap || '').trim();
      if (x.sub && cap.startsWith(x.sub)) cap = cap.slice(x.sub.length).replace(/^[\s·:,-]+/, '');
      return { f: x.f, n: i + 1, cap: [x.fase, x.sub, cap || (x.sub ? '' : x.fase === 'Eje' ? 'Levantamiento del eje' : 'Sin leyenda')].filter(Boolean).join(' · ') };
    });
  const nums = new Map(fotos.map((x) => [x.f.id, x.n]));
  const k = await crear({
    titulo: 'MANTENIMIENTO DE BOMBA',
    sub: [d.tag, B.servicio, d.cliente].filter(Boolean).join(' · '),
    derecha: [`N° ${d.numero || '—'}`, `Fecha ${fechaVE(d.fechaInicio) || '—'}${d.fechaFin ? ' al ' + fechaVE(d.fechaFin) : ''}`, `Perfil ${perfil.l}`],
    pie: 'Informe de mantenimiento'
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

  let n = 4;

  /* Sitio y desmontaje */
  const S = d.sitio || {};
  if (A.desmonta) {
    k.h4(`${n++}. INSPECCIÓN EN SITIO Y DESMONTAJE${sit.out ? ` · ${sit.out} fuera de criterio` : ''}`, 40);
    const op = S.op || {};
    const corr = [op.iR, op.iS, op.iT].map((x) => (num(x) !== null ? fmt(num(x), 1) : '—'));
    k.kv([
      ['Fecha', v(fechaVE(S.fecha) || '')], ['Responsable', v(S.resp)], ['Base', v(S.base)],
      ['Lechada', v(S.lechada)], ['Pernos', v(S.pernos)], ['Alineación', v((S.alin || {}).metodo && 'método ' + S.alin.metodo)]
    ], 3, { lw: 21 });
    if (op.no) k.texto('Con la bomba operando: no se pudo operar antes de parar.');
    else {
      k.kv([
        ['P. succión', v(op.pSuc, ' bar')], ['P. descarga', v(op.pDes, ' bar')], ['Caudal', v(op.caudal, ' m3/h')],
        ['Corriente', corr.some((x) => x !== '—') ? corr.join(' / ') + ' A' : '—'], ['T. coj. LA', v(op.tLA, ' °C')], ['T. coj. LOA', v(op.tLOA, ' °C')]
      ], 3, { lw: 21 });
      k.kv([['Observado', (op.obs || []).join(', ') || '—'], ['Nota', v(op.nota)]], 1, { lw: 21, wrap: [1] });
    }
    const filasS = [];
    const pcTxt = (arr) => arr.map((x, i) => (x.v !== null ? `${PATAS[i]} ${mmTxt(x.v)}` : null)).filter(Boolean).join(' · ');
    [['b', 'Pata coja · bomba'], ['m', 'Pata coja · motor']].forEach(([g, l]) => {
      const arr = sit.pc[g];
      if (!arr.some((x) => x.v !== null)) return;
      const r = arr.some((x) => x.r === false) ? false : arr.some((x) => x.r === true) ? true : null;
      filasS.push([l, { t: pcTxt(arr), align: 'right' }, resCell(r), critTxt(sit.cPC, null, s, { mm: true }), (sit.cPC && sit.cPC.fuente) || '—']);
    });
    [['suc', 'Tensión de tuberías · succión'], ['des', 'Tensión de tuberías · descarga']].forEach(([kk, l]) => {
      const x = sit.ten[kk];
      if (x.v === null) return;
      filasS.push([l, { t: dos(x.v, s), align: 'right' }, resCell(x.r), critTxt(sit.cTen, null, s, { mm: true }), (sit.cTen && sit.cTen.fuente) || '—']);
    });
    const tol = sit.tol;
    ALIN_FILAS.forEach((f) => {
      const x = sit.alin[f.k];
      if (x.v === null) return;
      const val = f.tipo === 'ang' ? `${fmt(x.v, 2)} mm/m` : dos(x.v, s);
      const crit = tol && !tol.pend ? `≤ ${f.tipo === 'ang' ? fmt(tol.ang, 2) + ' mm/m' : mmTxt(tol.par)} (${fmt(tol.rpm, 0)} rpm)` : (tol && tol.pend) || 'Sin criterio';
      filasS.push([`Alineación · ${f.l.toLowerCase()}`, { t: val, align: 'right' }, resCell(x.r), crit, (tol && tol.fuente) || '—']);
    });
    if (filasS.length) {
      k.table([{ t: 'Verificación (parada y bloqueada)', w: 46 }, { t: 'Encontrado', w: 44, align: 'right' }, { t: '', w: 7 }, { t: 'Criterio (mm)', w: 33 }, { t: 'Fuente', w: 56 }], filasS, { fs: 6.8, wrap: [1, 3, 4] });
      k.nota('Pata coja en mm por pata. Tensión de tuberías: movimiento del eje al soltar los pernos de cada brida. Alineación: se compara el valor absoluto; angular en mm/m (= milésimas por pulgada).');
    } else k.texto('Sin verificaciones cargadas con la bomba parada.');
    if (S.obs) k.kv([['Observaciones', S.obs]], 1, { lw: 26, wrap: [1] });
  }

  /* Recepción en taller */
  const R = d.recep || {};
  const hayRecep = rc.n || R.obs || (R.estado || []).length || (R.aceite || []).length;
  k.h4(`${n++}. RECEPCIÓN EN TALLER${rc.out ? ' · juego axial fuera de criterio' : ''}`, 30);
  if (hayRecep) {
    k.kv([
      ['Fecha', [fechaVE(R.fecha), R.hora].filter(Boolean).join(' ') || '—'], ['Entregó', v(R.entrego)], ['Transporte', v(R.transporte)],
      ['Conjunto', v(R.conjunto)], ['Gira libre', [R.gira, R.ruido && 'con ruido'].filter(Boolean).join(', ') || '—'], ['Muestra aceite', R.muestra ? 'Tomada' : 'No']
    ], 3, { lw: 21 });
    const fr = refsTxt(R.fotos, nums);
    k.kv([
      ['Estado', [(R.estado || []).join(', '), R.faltantes].filter(Boolean).join('. ') || '—'],
      ['Aceite', (R.aceite || []).join(', ') || '—'],
      ['Fotos', fr ? `${fr} (${rc.okReq} de ${rc.nReq} obligatorias${rc.okReq < rc.nReq ? '; faltan ' + rc.req.filter((x) => !x.ok).map((x) => x.l.toLowerCase()).join(', ') : ''})` : `Sin fotos (0 de ${rc.nReq} obligatorias)`]
    ], 1, { lw: 21, wrap: [1] });
    const filasR = [];
    if (rc.ax !== null) filasR.push(['Juego axial del eje', { t: dos(rc.ax, s), align: 'right' }, resCell(rc.rAx), rc.cAx ? critTxt(rc.cAx, null, s, { mm: true }) : 'Sin criterio', (rc.cAx && rc.cAx.fuente) || '—']);
    if (rc.rad !== null) filasR.push(['Movimiento radial del eje', { t: dos(rc.rad, s), align: 'right' }, resCell(null), 'Referencia', 'Comparar con el dejado']);
    if (filasR.length) k.table([{ t: 'Tal como llega', w: 46 }, { t: 'Encontrado', w: 44, align: 'right' }, { t: '', w: 7 }, { t: 'Criterio (mm)', w: 33 }, { t: 'Fuente', w: 56 }], filasR, { fs: 6.8, wrap: [3, 4] });
    if (R.obs) k.kv([['Observaciones', R.obs]], 1, { lw: 26, wrap: [1] });
  } else k.texto('Sin datos de recepción.');

  /* Desarme e inspección visual */
  const Dz = d.desarme || {};
  k.h4(`${n++}. DESARME E INSPECCIÓN VISUAL${ds.reemplazar ? ` · ${ds.reemplazar} para reemplazar` : ''}`, 30);
  const fm = refsTxt(Dz.fotos, nums);
  if (ds.n || Dz.fecha || Dz.resp || Dz.marcas || fm) {
    k.kv([['Fecha', v(fechaVE(Dz.fecha) || '')], ['Responsable', v(Dz.resp)], ['Marcas de posición', `${Dz.marcas ? 'Sí' : 'No'}${fm ? ' · ' + fm : ''}`]], 3, { lw: 24 });
  }
  if (ds.n) {
    k.table([{ t: 'Componente', w: 40 }, { t: 'Estado', w: 22 }, { t: 'Daño / ubicación', w: 54 }, { t: 'Observación', w: 52 }, { t: 'Fotos', w: 18 }],
      ds.comp.map((c) => [
        { t: c.nombre || '—', bold: c.estado === 'Reemplazar' },
        estCell(c.estado),
        [(c.danos || []).join(', '), esRodamiento(c.nombre) && c.marca ? `encontrado ${c.marca}` : '', c.ubic].filter(Boolean).join(' · ') || '—',
        c.obs || '',
        refsTxt(c.fotos, nums)
      ]), { fs: 6.8, wrap: [0, 2, 3, 4] });
    k.nota(`${ds.n} componentes: ${ds.bueno} bueno(s), ${ds.normal} con desgaste normal, ${ds.danado} dañado(s), ${ds.reemplazar} para reemplazar${ds.n - ds.insp ? `, ${ds.n - ds.insp} sin revisar` : ''}. Rodamientos: modo de daño y designación encontrada.`);
  } else k.texto('Sin fichas de componentes.');
  if (Dz.obs) k.kv([['Observaciones', Dz.obs]], 1, { lw: 26, wrap: [1] });

  /* Eje */
  if (eje.n) {
    k.h4(`${n++}. LEVANTAMIENTO DEL EJE${eje.out ? ` · ${eje.out} estación(es) fuera de criterio` : ''}`, 60);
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
  k.h4(`${n++}. MEDICIONES · ENCONTRADO Y DEJADO${med.out ? ` · ${med.out} fuera de criterio` : ''}`, 30);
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

  /* Ensayos no destructivos */
  const En = d.end || {};
  if (A.end) {
    k.h4(`${n++}. ENSAYOS NO DESTRUCTIVOS${en.rech ? ` · ${en.rech} rechazable(s)` : ''}`, 30);
    if (En.fecha || En.resp) k.kv([['Fecha', v(fechaVE(En.fecha) || '')], ['Responsable', v(En.resp)]], 2, { lw: 21 });
    if (en.n) {
      const resC = (r) => {
        const i = r === 'Sin indicaciones' ? 0 : r === 'Aceptable' ? 1 : r === 'Rechazable' ? 2 : -1;
        return i < 0 ? { t: 'Pendiente', color: GRIS } : { t: r, color: LV_TXT[i], fill: LV_FILL[i], bold: i === 2 };
      };
      k.table([
        { t: 'Pieza', w: 30 }, { t: 'Método', w: 14 }, { t: 'Zona', w: 32 }, { t: 'Resultado', w: 24 }, { t: 'Indicaciones / valor', w: 34 },
        { t: 'Reporte', w: 20 }, { t: 'Inspector', w: 22 }, { t: 'Fotos', w: 10 }
      ], en.ens.map((e) => [
        { t: e.pieza || '—', bold: e.res === 'Rechazable' }, e.metodo || '—', e.zona || '—', resC(e.res),
        [e.det, e.obs].filter(Boolean).join('. ') || '—', e.reporte || '—', [e.insp, e.nivel && 'nivel ' + e.nivel].filter(Boolean).join(' · ') || '—', refsTxt(e.fotos, nums)
      ]), { fs: 6.8, wrap: [0, 2, 4, 5, 6, 7] });
      k.nota('VT visual · PT líquidos penetrantes · MT partículas magnéticas · UT ultrasonido. Los ensayos rechazables pasan al diagnóstico.');
    } else k.texto('Sin ensayos cargados.');
    if (En.obs) k.kv([['Observaciones', En.obs]], 1, { lw: 26, wrap: [1] });
  }

  /* Diagnóstico interno */
  const Dg = d.diag || {};
  k.h4(`${n++}. DIAGNÓSTICO INTERNO${dg.n ? ` · ${dg.n} componente(s)` : ''}`, 30);
  if (Dg.fecha || Dg.resp) k.kv([['Fecha', v(fechaVE(Dg.fecha) || '')], ['Decidió', v(Dg.resp)]], 2, { lw: 21 });
  if (dg.n) {
    const accC = (a) => {
      const c = accionCls(a);
      const i = c === 'lv0' ? 0 : c === 'lv1' ? 1 : c === 'lv2' ? 2 : -1;
      return i < 0 ? { t: 'Sin decidir', color: GRIS } : { t: a, color: LV_TXT[i], fill: LV_FILL[i], bold: true };
    };
    k.table([{ t: 'Componente', w: 36 }, { t: 'Hallazgos', w: 78 }, { t: 'Trabajo', w: 24 }, { t: 'Detalle', w: 48 }],
      dg.items.map((it) => [{ t: it.nombre, bold: true }, it.hall.join('; ') || 'Agregado sin hallazgo', accC(it.acc), it.det || '']),
      { fs: 6.8, wrap: [0, 1, 3] });
    const res = ['Reparar', 'Reemplazar', 'Reacondicionar', 'Dejar igual'].filter((a) => dg.cuenta[a]).map((a) => `${dg.cuenta[a]} ${a.toLowerCase()}`);
    k.nota(`Lista armada con las mediciones y el eje fuera de criterio, el juego axial de recepción, los ensayos rechazables y las fichas del desarme dañadas o para reemplazar.${res.length ? ' Decidido: ' + res.join(', ') + '.' : ''}${dg.pend ? ` ${dg.pend} sin decidir.` : ''}`);
  } else k.texto('Sin hallazgos fuera de criterio ni trabajos agregados.');
  if (dg.inst.length) k.kv([['Instalación (se corrige en el montaje)', dg.inst.join('; ')]], 1, { lw: 40, wrap: [1] });
  if (Dg.just) k.kv([['Justificación', Dg.just]], 1, { lw: 26, wrap: [1] });

  /* Reparación y ensamble */
  const Rp = d.rep || {};
  const rp = repStats(d, s);
  k.h4(`${n++}. REPARACIÓN Y ENSAMBLE${rp.n ? ` · ${rp.hechos} de ${rp.n} trabajo(s) hecho(s)` : ''}`, 30);
  if (Rp.fecha || Rp.resp) k.kv([['Fecha', v(fechaVE(Rp.fecha) || '')], ['Responsable', v(Rp.resp)]], 2, { lw: 21 });
  const lvC = (i, t, bold = true) => ({ t, color: LV_TXT[i], fill: LV_FILL[i], bold });
  if (rp.n) {
    const accC = (a) => { const c = accionCls(a); return lvC(c === 'lv0' ? 0 : c === 'lv1' ? 1 : 2, a); };
    k.table([{ t: 'Componente', w: 34 }, { t: 'Trabajo', w: 22 }, { t: 'Proceso / repuesto', w: 56 }, { t: 'Qué se hizo', w: 56 }, { t: 'Estado', w: 18 }],
      rp.items.map((it) => [
        { t: it.nombre, bold: true }, accC(it.acc),
        it.acc === 'Reemplazar' ? it.rptos.map(rptoTxt).join('; ') || 'Sin repuesto cargado' : [it.proc.join(', '), it.endz && it.aprob && 'enderezado aprobado por ' + it.aprob].filter(Boolean).join(' · ') || '—',
        it.rdet || '',
        it.hecho ? lvC(0, it.acc === 'Reemplazar' ? 'Instalado' : 'Hecho') : { t: 'Pendiente', color: GRIS }
      ]), { fs: 6.8, wrap: [0, 2, 3] });
    if (rp.items.some((it) => it.ejeSold)) k.nota('Eje reparado con soldadura: IOGP S-615 (bombas API 610) no lo admite salvo aprobación escrita del cliente.');
  } else k.texto('Sin trabajos de reparación, reemplazo o reacondicionamiento en el diagnóstico.');
  if (rp.nRpt) {
    const nomT = new Map(rp.items.map((it) => [it.key, it.nombre]));
    k.table([{ t: 'Repuesto', w: 50 }, { t: 'Código / N° de parte', w: 34 }, { t: 'Cant.', w: 12, align: 'right' }, { t: 'Origen', w: 30 }, { t: 'Proveedor', w: 30 }, { t: 'Para', w: 30 }],
      rp.rptos.map((r) => [r.desc || '—', r.parte || '—', r.cant || '', r.origen || '—', r.prov || '—', nomT.get(r.key) || '—']), { fs: 6.8, wrap: [0, 1, 4, 5] });
  }
  const Bl = Rp.bal || {};
  if (rp.bal.aplica) {
    k.kv([
      ['Balanceo', v(Bl.taller)], ['Fecha', v(fechaVE(Bl.fecha) || '')], ['Reporte', v(Bl.reporte)],
      ['Pieza', v(Bl.pieza)], ['Planos', v(Bl.planos)], ['Grado', v(Bl.grado)],
      ['Masa', v(num(Bl.masa) === null ? '' : fmt(num(Bl.masa), 1), ' kg')], ['rpm', v(num(B.rpm) === null ? '' : fmt(num(B.rpm), 0))],
      ['Admisible', rp.bal.adm === null ? '—' : `${fmt(rp.bal.admPl, 1)} g·mm${rp.bal.planos === 2 ? ' por plano' : ''}`]
    ], 3, { lw: 21 });
    const g = (x) => (num(x) === null ? '—' : fmt(num(x), 1));
    k.table([{ t: 'Plano', w: 30 }, { t: 'Residual inicial (g·mm)', w: 44, align: 'right' }, { t: 'Residual final (g·mm)', w: 44, align: 'right' }, { t: 'Admisible (g·mm)', w: 44, align: 'right' }, { t: '', w: 24 }],
      rp.bal.r.map((r, i) => [`Plano ${i + 1}`, g(Bl['i' + (i + 1)]), g(Bl['f' + (i + 1)]), rp.bal.admPl === null ? '—' : fmt(rp.bal.admPl, 1), resCell(r)]), { fs: 6.8 });
    k.nota(`${FUENTE_BAL}${rp.bal.planos === 2 ? '; reparto en partes iguales entre los dos planos (rotor simétrico)' : ''}. El reporte del taller manda.${Bl.fotos && Bl.fotos.length ? ' Reporte: ' + refsTxt(Bl.fotos, nums) + '.' : ''}`);
  }
  k.kv([['Medidas «dejado»', `${med.nDej} medición(es) con dejado${med.outDej ? `, ${med.outDej} fuera de criterio` : ''}; ${eje.rows.filter((r) => r.st.tirDej !== null).length} estación(es) del eje con TIR dejado. Ver la tabla de mediciones y el levantamiento del eje.`]], 1, { lw: 30, wrap: [1] });
  const rodF = (x = {}) => [x.desig, x.marca, x.metodo && x.metodo.toLowerCase() + (num(x.temp) !== null && x.metodo !== 'Prensa' ? ` a ${fmt(num(x.temp), 0)} °C` : '')].filter(Boolean).join(' · ');
  if (B.tipo !== 'vt' && (rodF(Rp.rodLA) || rodF(Rp.rodLOA))) k.kv([['Rodamiento LA', rodF(Rp.rodLA) || '—'], ['Rodamiento LOA', rodF(Rp.rodLOA) || '—']], 2, { lw: 24, wrap: [1, 3] });
  if (rp.torq.length) {
    const u = Rp.torqU || 'N·m';
    k.table([{ t: 'Perno', w: 80 }, { t: `Torque (${u})`, w: 40, align: 'right' }, { t: 'Patrón', w: 66 }],
      rp.torq.map((t) => [t.perno || '—', num(t.valor) === null ? '—' : fmt(num(t.valor), 1), t.patron || '—']), { fs: 6.8 });
  }
  if (B.sello === 'Empaquetadura') {
    const E = Rp.emp || {};
    if (E.n || E.material || E.linterna) k.kv([['Empaquetadura', [E.n && `${E.n} anillos`, E.material, E.linterna && 'linterna: ' + E.linterna].filter(Boolean).join(' · ')]], 1, { lw: 26, wrap: [1] });
  } else {
    const Sl = Rp.sello || {};
    const txt = [Sl.fab, Sl.modelo, Sl.serie && 'serie ' + Sl.serie, num(Sl.cota) !== null && 'cota ' + dos(num(Sl.cota), s), Sl.centrado && 'cartucho centrado, separadores retirados', Sl.plan && 'plan de lavado conectado'].filter(Boolean).join(' · ');
    if (txt) k.kv([['Sello instalado', txt]], 1, { lw: 26, wrap: [1] });
  }
  const L = Rp.lub || {};
  const lubT = L.tipo === 'Aceite' ? [L.marca, L.vg && 'ISO VG ' + L.vg, num(L.vol) !== null && fmt(num(L.vol), 1) + ' L', L.nivel && 'nivel correcto', L.aceitera && 'aceitera ajustada'].filter(Boolean).join(' · ')
    : L.tipo === 'Grasa' ? [L.grasa, num(L.gramos) !== null && fmt(num(L.gramos), 0) + ' g'].filter(Boolean).join(' · ') : '';
  const giroC = Rp.giro ? lvC(Rp.giro === 'Libre y uniforme' ? 0 : 2, Rp.giro, Rp.giro !== 'Libre y uniforme') : { t: '—' };
  k.table([{ t: '', w: 26 }, { t: '', w: 67 }, { t: '', w: 26 }, { t: '', w: 67 }], [[
    { t: 'Lubricación', fill: CAB, color: AZUL, bold: true }, (L.tipo ? L.tipo + (lubT ? ': ' + lubT : '') : '—'),
    { t: 'Giro final', fill: CAB, color: AZUL, bold: true }, giroC
  ]], { head: false, fs: 7.4, rh: 5.4, wrap: [1] });
  const extra = [['Preservación', (Rp.pres || []).join(', ')], ['Observaciones', Rp.obs]].filter((x) => x[1]);
  if (extra.length) k.kv(extra, 1, { lw: 26, wrap: [1] });

  /* Pruebas en taller */
  const pr = prueStats(d, s);
  if (A.pruebas) {
    const Pr = d.prue || {};
    const H = Pr.hid || {};
    const G = Pr.giro || {};
    const u = pr.u;
    const f1 = (x) => (x === null || x === undefined ? '—' : fmt(x, 1));
    k.h4(`${n++}. PRUEBAS EN TALLER`, 30);
    if (Pr.fecha || Pr.resp) k.kv([['Fecha', v(fechaVE(Pr.fecha) || '')], ['Responsable', v(Pr.resp)]], 2, { lw: 21 });
    const h = pr.hid;
    if (h.si) {
      const resH = h.res ? lvC(h.rRes ? 0 : 2, h.res) : { t: 'Pendiente', color: GRIS };
      k.table([{ t: 'Prueba hidrostática', w: 52 }, { t: 'Valor', w: 50 }, { t: 'Criterio', w: 64 }, { t: '', w: 20 }], [
        ['Presión máx. de trabajo', h.mawp === null ? '—' : `${f1(h.mawp)} ${u}`, '', ''],
        ['Presión de prueba', h.prueba === null ? '—' : `${f1(h.prueba)} ${u}`, h.req === null ? '1,5 × presión máx. de trabajo' : `≥ ${f1(h.req)} ${u} (1,5 ×)`, resCell(h.rP)],
        ['Duración', h.dur === null ? '—' : `${fmt(h.dur, 0)} min`, `≥ ${HID_MIN} min`, resCell(h.rDur)],
        ['Fluido', [H.fluido, num(H.temp) !== null && `${fmt(num(H.temp), 0)} °C`].filter(Boolean).join(' a ') || '—', '', ''],
        ['Resultado', resH, RES_HID[0], resCell(h.rRes)]
      ], { fs: 6.8, wrap: [1, 2] });
      const lect = h.lect.filter((x) => x.v !== null);
      if (lect.length) {
        const POR = 13;
        const cw = (W - 22) / POR;
        for (let i = 0; i < h.lect.length; i += POR) {
          const tr = h.lect.slice(i, i + POR);
          k.table([{ t: 'min', w: 22 }, ...tr.map((x) => ({ t: String(x.min), w: cw, align: 'right' }))],
            [[{ t: u, bold: true }, ...tr.map((x) => (x.v === null ? '—' : f1(x.v)))]], { fs: 6.8 });
        }
      }
      const notasH = [
        h.nLect >= 2 && `Caída de presión ${f1(h.caida)} ${u} (primera − última lectura)`,
        h.rRes === false && H.fuga && `Fuga: ${H.fuga}`,
        d.perfil === 'jet' && (H.secado ? `Secado completo${H.secadoComo ? ' (' + H.secadoComo + ')' : ''}` : 'Secado después de la prueba: no registrado')
      ].filter(Boolean);
      k.nota(`${FUENTE_HID}.${notasH.length ? ' ' + notasH.join('. ') + '.' : ''}`);
    } else k.texto(`Prueba hidrostática: no se hizo.${pr.sold.length ? ` Atención: se soldó ${pr.sold.join(', ')}; API 610 pide la prueba hidrostática.` : ''}`);
    const g = pr.giro;
    if (g.hecho) {
      const ops = [['Prueba', g.tipo], ['rpm', num(G.rpm) === null ? '—' : fmt(num(G.rpm), 0)], ['Duración', num(G.dur) === null ? '—' : `${fmt(num(G.dur), 0)} min`],
        ['T. ambiente', g.amb === null ? '—' : `${f1(g.amb)} °C`]];
      if (g.banco) ops.push(['P. succión', num(G.pSuc) === null ? '—' : `${f1(num(G.pSuc))} ${u}`], ['P. descarga', num(G.pDes) === null ? '—' : `${f1(num(G.pDes))} ${u}`],
        ['Caudal', num(G.caudal) === null ? '—' : `${f1(num(G.caudal))} m3/h`], ['Corriente', num(G.corr) === null ? '—' : `${f1(num(G.corr))} A`]);
      k.kv(ops, ops.length > 4 ? 4 : 2, { lw: 21 });
      if (g.temps.length) {
        const tc = (t, c) => {
          const x = t.v[c.k];
          if (x === null) return { t: '—', align: 'right' };
          const r = t.res[c.k];
          return r === false ? { t: f1(x), color: LV_TXT[2], fill: LV_FILL[2], bold: true, align: 'right' } : { t: f1(x), align: 'right' };
        };
        k.table([{ t: 'min', w: 22, align: 'right' }, ...COLS_T.map((c) => ({ t: `${c.l === 'Aceite' ? 'Aceite' : 'Cojinete ' + c.l} (°C)`, w: 46, align: 'right' })), { t: '', w: 26 }],
          g.temps.map((t) => [t.min === null ? '—' : fmt(t.min, 0), ...COLS_T.map((c) => tc(t, c)),
            resCell(COLS_T.some((c) => t.res[c.k] === false) ? false : COLS_T.some((c) => t.res[c.k] === true) ? true : null)]), { fs: 6.8 });
        k.nota(`${FUENTE_TEMP} (se aplica a todas las lecturas).${g.estab ? ` Últimas dos lecturas: variación ${f1(g.estab.dT)} °C en ${fmt(g.estab.dt, 0)} min.` : ''}`);
      }
      const fugaC = g.fuga ? lvC(g.fuga === FUGA_SELLO[0] ? 0 : g.fuga === FUGA_SELLO[1] ? 1 : 2, g.fuga, g.fuga !== FUGA_SELLO[0]) : { t: '—' };
      const resC = g.res ? lvC(g.res === RES_GIRO[0] ? 0 : g.res === RES_GIRO[1] ? 1 : 2, g.res) : { t: 'Pendiente', color: GRIS };
      k.table([{ t: '', w: 26 }, { t: '', w: 67 }, { t: '', w: 26 }, { t: '', w: 67 }], [[
        { t: 'Sello', fill: CAB, color: AZUL, bold: true }, fugaC, { t: 'Resultado', fill: CAB, color: AZUL, bold: true }, resC
      ]], { head: false, fs: 7.4, rh: 5.4 });
      if ((G.obs || []).length) k.kv([['Observado', G.obs.join(', ')]], 1, { lw: 26, wrap: [1] });
    } else k.texto(`Prueba de giro o de banco: ${g.tipo ? 'no se hizo (sin banco).' : 'sin registrar.'}`);
    const fp = refsTxt(Pr.fotos, nums);
    const extraP = [['Observaciones', Pr.obs], ['Fotos', fp]].filter((x) => x[1]);
    if (extraP.length) k.kv(extraP, 1, { lw: 26, wrap: [1] });
  }

  /* Montaje y alineación */
  if (mo.aplica) {
    const Mo = d.monta || {};
    const Bs = Mo.base || {};
    const Al = Mo.alin || {};
    const tu = Mo.torqU || 'N·m';
    const tq = (x) => (num(x) === null ? '—' : `${fmt(num(x), 0)} ${tu}`);
    k.h4(`${n++}. ${mo.monta ? 'MONTAJE Y ALINEACIÓN' : 'ALINEACIÓN'}${mo.out ? ` · ${mo.out} fuera de criterio` : ''}`, 40);
    k.kv([
      ['Fecha', v(fechaVE(Mo.fecha) || '')], ['Responsable', v(Mo.resp)], ['Alcance', mo.monta ? 'montaje y alineación' : 'alineación (garantía)'],
      ['Método', v(Al.metodo)], ['rpm', v(B.rpm)], ['DBSE', num(B.dbse) !== null ? `${fmt(num(B.dbse), 1)} mm` : '—']
    ], 3, { lw: 21 });
    if (mo.monta) {
      k.kv([['Base', v(Bs.estado)], ['Lechada', v(Bs.lechada)], ['Vacíos', v(Bs.vacios)]], 3, { lw: 21 });
    }
    const filasM = [];
    const grupo = (arr) => (arr.some((x) => x.r === false) ? false : arr.some((x) => x.r === true) ? true : null);
    const pcTxt = (arr) => arr.map((x, i) => (x.v !== null ? `${PATAS[i]} ${mmTxt(x.v)}` : null)).filter(Boolean).join(' · ');
    [['b', 'Pata coja · bomba'], ['m', 'Pata coja · motor']].forEach(([g, l]) => {
      const arr = mo.pc[g];
      if (!arr.some((x) => x.v !== null)) return;
      filasM.push([l, { t: pcTxt(arr), align: 'right' }, resCell(grupo(arr)), critTxt(mo.cPC, null, s, { mm: true }), (mo.cPC && mo.cPC.fuente) || '—']);
    });
    [['suc', 'Tensión de tuberías · succión'], ['des', 'Tensión de tuberías · descarga']].forEach(([kk, l]) => {
      const x = mo.ten[kk];
      if (x.v === null) return;
      filasM.push([l, { t: dos(x.v, s), align: 'right' }, resCell(x.r), critTxt(mo.cTen, null, s, { mm: true }), (mo.cTen && mo.cTen.fuente) || '—']);
    });
    [['L', 'Nivel de la base · longitudinal'], ['T', 'Nivel de la base · transversal']].forEach(([kk, l]) => {
      const x = mo.niv[kk];
      if (x.v === null) return;
      filasM.push([l, { t: `${fmt(Math.abs(x.v), 3)} mm/m`, align: 'right' }, resCell(x.r), `≤ ${fmt(mo.cNiv.max, 3)} mm/m`, 'API RP 686, cap. 5']);
    });
    if (filasM.length) {
      k.table([{ t: 'Verificación (montada)', w: 46 }, { t: 'Dejado', w: 44, align: 'right' }, { t: '', w: 7 }, { t: 'Criterio', w: 33 }, { t: 'Fuente', w: 56 }], filasM, { fs: 6.8, wrap: [1, 3, 4] });
      k.nota('Pata coja en mm por pata, ya corregida. Tensión de tuberías: movimiento del eje al apretar los pernos de cada brida. Nivel sobre las superficies de montaje.');
    }
    const tol = mo.tol;
    const alinF = ALIN_FILAS.filter((f) => { const x = mo.alin[f.k]; return x.enc !== null || x.obj !== null || x.dej !== null; });
    if (alinF.length) {
      const av = (x, f) => (x === null ? '—' : f.tipo === 'ang' ? `${fmt(x, 2)} mm/m` : dos(x, s));
      k.table([{ t: 'Alineación', w: 34 }, { t: 'Encontrada', w: 33, align: 'right' }, { t: 'Objetivo', w: 30, align: 'right' }, { t: 'Dejada', w: 33, align: 'right' }, { t: '', w: 7 }, { t: 'Tolerancia', w: 49 }],
        alinF.map((f) => {
          const x = mo.alin[f.k];
          const crit = tol && !tol.pend ? `≤ ${f.tipo === 'ang' ? fmt(tol.ang, 2) + ' mm/m' : mmTxt(tol.par) + ' mm'} (${fmt(tol.rpm, 0)} rpm)` : (tol && tol.pend) || 'Sin criterio';
          return [f.l, { t: av(x.enc, f), align: 'right' }, { t: x.obj === null ? '0' : av(x.obj, f), align: 'right' }, { t: av(x.dej, f), align: 'right' }, resCell(x.r), crit];
        }), { fs: 6.8, wrap: [5] });
      k.nota(`Se evalúa la dejada: |dejada − objetivo| contra la tolerancia${tol && tol.fuente ? ` (${tol.fuente})` : ''}. Objetivo: lectura en frío por crecimiento térmico del fabricante (vacío = 0). Angular en mm/m (= milésimas por pulgada).`);
    } else k.texto('Alineación: sin lecturas cargadas.');
    const giroI = Mo.giroMotor ? GIRO_MOTOR.indexOf(Mo.giroMotor) : -1;
    const giroC = Mo.giroMotor ? lvC(giroI === 0 ? 0 : giroI === 1 ? 1 : 2, Mo.giroMotor, giroI !== 0) : { t: 'Pendiente', color: GRIS };
    const guardaC = Mo.guarda ? lvC(0, 'Instalada', false) : { t: 'Sin registrar', color: GRIS };
    k.table([{ t: '', w: 26 }, { t: '', w: 67 }, { t: '', w: 26 }, { t: '', w: 67 }], [[
      { t: 'Giro del motor', fill: CAB, color: AZUL, bold: true }, giroC, { t: 'Guarda', fill: CAB, color: AZUL, bold: true }, guardaC
    ]], { head: false, fs: 7.4, rh: 5.4 });
    const J = Mo.jet || {};
    const jet = d.perfil === 'jet' ? [J.guardaNC && 'guarda no chispeante', J.motorEx && 'motor a prueba de explosión verificado', J.tierra && 'puesta a tierra y equipotencialidad verificadas'].filter(Boolean) : [];
    const fm = refsTxt(Mo.fotos, nums);
    const extraM = [
      ['Torques', [mo.monta && num(Mo.torqAnc) !== null && `anclaje ${tq(Mo.torqAnc)}`, num(Mo.torqPatas) !== null && `patas ${tq(Mo.torqPatas)}`].filter(Boolean).join(' · ')],
      ['Calzas', Al.calzas], ['Acople', (Mo.acople || []).join(', ')], ['Giro de la bomba', B.giro && `${B.giro}, visto desde el acople`],
      ['Jet A-1', d.perfil === 'jet' ? (jet.length ? jet.join('; ') : 'verificaciones sin registrar') : ''],
      ['Observaciones', Mo.obs], ['Fotos', fm]
    ].filter((x) => x[1]);
    if (extraM.length) k.kv(extraM, 1, { lw: 26, wrap: [1] });
  }

  /* Puesta en marcha */
  if (ar.aplica) {
    const Ar = d.arr || {};
    const Vb = Ar.vib || {};
    const u = ar.u;
    const f1 = (x) => (x === null || x === undefined ? '—' : fmt(x, 1));
    k.h4(`${n++}. PUESTA EN MARCHA${ar.nFuera ? ` · ${ar.nFuera} lectura${ar.nFuera > 1 ? 's' : ''} fuera de criterio` : ''}`, 40);
    k.kv([
      ['Fecha', v(fechaVE(Ar.fecha) || '')], ['Hora', v(Ar.hora)], ['Responsable', v(Ar.resp)],
      ['T. ambiente', ar.amb === null ? '—' : `${f1(ar.amb)} °C`], ['Duración', ar.dur === null ? '—' : `${fmt(ar.dur, 0)} min`],
      ['Placa', ar.elec ? [ar.iPlaca !== null && `${f1(ar.iPlaca)} A`, ar.vPlaca !== null && `${fmt(ar.vPlaca, 0)} V`, num(B.rpm) !== null && `${fmt(num(B.rpm), 0)} rpm`].filter(Boolean).join(' · ') || '—' : v((B.acc || {}).tipo)]
    ], 3, { lw: 21 });
    const preRows = [];
    for (let i = 0; i < ar.pre.length; i += 2) {
      const c = (x) => (x ? [x.l, x.on ? { t: 'Sí', color: LV_TXT[0], fill: LV_FILL[0], bold: true, align: 'center' } : { t: '—', color: GRIS, align: 'center' }] : ['', '']);
      preRows.push([...c(ar.pre[i]), ...c(ar.pre[i + 1])]);
    }
    k.table([{ t: `Lista previa al arranque (${ar.preN} de ${ar.pre.length})`, w: 81 }, { t: '', w: 12 }, { t: '', w: 81 }, { t: '', w: 12 }], preRows, { fs: 6.6, wrap: [0, 2] });
    if (ar.lect.length) {
      const rojo = (t) => ({ t, color: LV_TXT[2], fill: LV_FILL[2], bold: true, align: 'right' });
      const num1 = (x) => (x === null ? '—' : f1(x));
      const celda = (x, k2) => (x.v[k2] === null ? { t: '—', align: 'right' } : x.res[k2] === false ? rojo(num1(x.v[k2])) : { t: num1(x.v[k2]), align: 'right' });
      let cols = [{ t: 'min', w: 10, align: 'right' }, { t: `P. succ. (${u})`, w: 14, align: 'right' }, { t: `P. desc. (${u})`, w: 14, align: 'right' }, { t: 'Caudal m3/h', w: 16, align: 'right' }, { t: 'rpm', w: 12, align: 'right' }];
      if (ar.elec) cols.push({ t: 'I R / S / T (A)', w: 22, align: 'right' }, { t: 'Tensión (V)', w: 12, align: 'right' });
      const accL = (B.acc || {}).tipo === 'Turbina' ? 'Turbina' : 'Motor';
      cols.push({ t: 'Bomba LA', w: 13, align: 'right' }, { t: 'Bomba LOA', w: 13, align: 'right' }, { t: `${accL} LA`, w: 13, align: 'right' }, { t: `${accL} LOA`, w: 13, align: 'right' }, { t: 'Sello', w: 17 }, { t: 'Ruido', w: 16 });
      const tot = cols.reduce((a, c) => a + c.w, 0);
      cols = cols.map((c) => ({ ...c, w: (c.w * W) / tot }));
      const emp = B.sello === 'Empaquetadura';
      const rows = ar.lect.map((x) => {
        const r = [x.min === null ? '—' : fmt(x.min, 0), num1(x.v.pSuc), num1(x.v.pDes), num1(x.v.caudal), x.v.rpm === null ? '—' : fmt(x.v.rpm, 0)].map((t) => (typeof t === 'string' ? { t, align: 'right' } : t));
        if (ar.elec) {
          const fs = ['iR', 'iS', 'iT'].map((k2) => x.v[k2]);
          const it = fs.some((y) => y !== null) ? fs.map((y) => (y === null ? '—' : f1(y))).join(' / ') : '—';
          r.push(['iR', 'iS', 'iT'].some((k2) => x.res[k2] === false) ? rojo(it) : { t: it, align: 'right' }, celda(x, 'v'));
        }
        r.push(celda(x, 'bLA'), celda(x, 'bLOA'), celda(x, 'mLA'), celda(x, 'mLOA'));
        const se = x.r.sello;
        r.push(!se ? '—' : se === SELLO_ARR[2] ? lvC(2, se) : se === SELLO_ARR[1] && !emp ? lvC(1, se) : lvC(0, se, false));
        const ru = x.r.ruido;
        r.push(!ru ? '—' : ru === RUIDO_ARR[0] ? lvC(0, ru, false) : lvC(2, ru));
        return r;
      });
      k.table(cols, rows, { fs: 6.4, wrap: [cols.length - 2, cols.length - 1] });
      const notas = [`Temperaturas en °C. Cojinetes de la bomba: ${FUENTE_TEMP}; los del accionador solo se informan`];
      if (ar.elec) notas.push(FUENTE_CORR, FUENTE_TENS);
      if (ar.estab) notas.push(`Últimas dos lecturas: variación ${f1(ar.estab.dT)} °C en ${fmt(ar.estab.dt, 0)} min`);
      if (emp) notas.push('Con empaquetadura, un goteo es normal');
      k.nota(notas.join('. ') + '.');
    } else k.texto('Lecturas de arranque: sin registrar.');
    const fv = refsTxt(Vb.fotos, nums);
    k.kv([['Vibración', Vb.si ? `${Vb.quien || 'Medida por el cliente o un tercero'}${fv ? ` (reporte ${fv})` : ''}` : 'Solvers no la mide; no se anexó reporte de terceros.']], 1, { lw: 26, wrap: [1] });
    const resI = ar.res ? RES_ARR.indexOf(ar.res) : -1;
    const resC = ar.res ? lvC(resI === 0 ? 0 : resI === 1 ? 1 : 2, ar.res) : { t: 'Pendiente', color: GRIS };
    k.table([{ t: '', w: 26 }, { t: '', w: 67 }, { t: '', w: 26 }, { t: '', w: 67 }], [[
      { t: 'Operación', fill: CAB, color: AZUL, bold: true }, resC, { t: 'Rep. del cliente', fill: CAB, color: AZUL, bold: true }, v(Ar.repCli)
    ]], { head: false, fs: 7.4, rh: 5.4 });
    if (ar.preIncompleta) k.texto(`Atención: se arrancó con la lista previa incompleta (${ar.preN} de ${ar.pre.length}).`);
    const fa = refsTxt(Ar.fotos, nums);
    const extraA = [['Observaciones', Ar.obs], ['Fotos', fa]].filter((x) => x[1]);
    if (extraA.length) k.kv(extraA, 1, { lw: 26, wrap: [1] });
  }

  /* Cierre */
  k.h4(`${n++}. CIERRE`);
  k.kv([['Causa probable', (d.causas || []).join(', ') || '—'], ['Estado final', v(d.estadoFinal)], ['Justificación', v(d.causaObs)], ['Recomendaciones', v(d.recomendaciones)], ['Observaciones', v(d.obs)]], 1, { lw: 26, wrap: [1] });

  /* Normas y criterios */
  k.h4(`${n++}. NORMAS Y CRITERIOS USADOS`);
  const fSitio = A.desmonta ? [sit.rPC !== null && sit.cPC && sit.cPC.fuente, sit.rTen !== null && sit.cTen && sit.cTen.fuente, sit.rAlin !== null && sit.tol && sit.tol.fuente] : [];
  if (rc.rAx !== null && rc.cAx && rc.cAx.fuente) fSitio.push(rc.cAx.fuente);
  if (A.pruebas && pr.hid.si) fSitio.push(FUENTE_HID);
  if (A.pruebas && pr.giro.hecho && pr.giro.n) fSitio.push(FUENTE_TEMP);
  if (mo.aplica) {
    if (mo.rPC !== null && mo.cPC) fSitio.push(mo.cPC.fuente);
    if (mo.rTen !== null && mo.cTen) fSitio.push(mo.cTen.fuente);
    if (mo.rNiv !== null) fSitio.push(mo.cNiv.fuente);
    if (mo.rAlin !== null && mo.tol) fSitio.push(mo.tol.fuente);
  }
  if (ar.aplica) {
    if (ar.rT !== null) fSitio.push(FUENTE_TEMP);
    if (ar.lect.some((x) => x.rI !== null || x.rDesb !== null)) fSitio.push(FUENTE_CORR);
    if (ar.lect.some((x) => x.res.v !== null)) fSitio.push(FUENTE_TENS);
  }
  const fuentes = [...new Set([...fSitio.filter(Boolean), ...med.rows.filter((r) => r.c && r.c.fuente && (r.enc.v !== null || r.dej.v !== null)).map((r) => r.c.fuente), ...eje.rows.map((r) => r.st.crit && r.st.crit.fuente).filter(Boolean)])];
  k.texto(`Perfil ${perfil.l}: ${perfil.normas}. El valor del manual del fabricante manda cuando existe (filas marcadas «Fabricante»).`);
  if (fuentes.length) k.texto('Fuentes de los criterios aplicados: ' + fuentes.join('; ') + '.');

  /* Anexo fotográfico */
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
