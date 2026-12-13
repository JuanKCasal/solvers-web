// Levantamiento izaje cono-riser · PDF de registro de campo (A4; estándar §4).
import { fotoParaPdf } from '../../photos.js';
import { num, fechaVE } from '../../util.js';
import { TEXTO, GRIS, LV_FILL, LV_TXT, M, W, crear, fotoBox } from '../../pdfkit.js';
import { calVencida } from '../../equipo.js';
import {
  PLANO, GRUPOS, anguloPunto, cotaPunto, cotaRelPunto, radioSup, radioEsMedido, dif180, inclinacion, descensoD39,
  descentramiento, generatriz, fmtAng, fmtMm, fmtSig
} from './calc.js';
import { resultados, PARES } from './schema.js';

const v = (x, suf = '') => (x === null || x === undefined || x === '' ? '—' : `${x}${suf}`);
const n0 = (x, suf = ' mm') => (num(x) === null ? '—' : `${num(x).toLocaleString('es-VE')}${suf}`);
const okCell = (ok, t) => (ok === null ? { t } : { t, color: LV_TXT[ok ? 0 : 2], fill: LV_FILL[ok ? 0 : 2], bold: !ok });
const METODO = { directo: 'directo', arco: 'arco', cuerda: 'cuerda' };
const METZ = { directo: 'EL', nivel: 'nivel', punto: 'punto' };

/** Lista de imágenes del anexo en orden de secciones, con la leyenda armada. */
function imagenes(d) {
  const out = [];
  const F = d.fotos || {};
  const add = (a, fase, sub = '') => (Array.isArray(a) ? a : []).forEach((f) => out.push({ f, fase, sub }));
  add(F.ref, 'Referencias');
  add(F.plenum, 'Plenum');
  (d.puntos || []).filter((p) => p.grupo === 'plenum').forEach((p) => add(p.fotos, 'Plenum', p.nombre));
  add(F.casco, 'Casco');
  (d.puntos || []).filter((p) => p.grupo === 'casco').forEach((p) => add(p.fotos, 'Casco', p.nombre));
  add(F.riserPts, 'Riser');
  (d.puntos || []).filter((p) => !['plenum', 'casco'].includes(p.grupo)).forEach((p) => add(p.fotos, 'Riser', p.nombre));
  add(F.riserPos, 'Posición del riser');
  add(F.cono, 'Cono');
  add(F.marco, 'Bocas y marco');
  add(F.otros, 'Otras');
  return out.map((x, i) => {
    let cap = String(x.f.cap || '').trim();
    if (x.sub && cap.startsWith(x.sub)) cap = cap.slice(x.sub.length).replace(/^[\s·:,-]+/, '');
    const tipo = x.f.tipo === 'croquis' ? 'croquis' : x.f.tipo === 'anotada' ? 'anotada' : '';
    return { f: x.f, n: i + 1, cap: [x.fase, x.sub, cap || tipo || (x.sub ? '' : 'Sin leyenda')].filter(Boolean).join(' · ') };
  });
}
function refs(arr, nums) {
  const ns = (arr || []).map((f) => nums.get(f.id)).filter(Boolean).sort((a, b) => a - b);
  return ns.map((x) => `F-${x}`).join(', ');
}

export async function generarPdfInforme(d, s, rec) {
  const r = resultados(d);
  const ref = d.ref || {};
  const fotos = imagenes(d);
  const nums = new Map(fotos.map((x) => [x.f.id, x.n]));
  const k = await crear({
    titulo: 'LEVANTAMIENTO EN CAMPO · IZAJE DEL CONO-RISER',
    sub: [d.tag, d.planta, d.cliente].filter(Boolean).join(' · '),
    derecha: [`N° ${d.numero || '—'}`, `Fecha ${fechaVE(d.fecha) || '—'}`, d.proyecto || ''],
    pie: 'Registro interno de campo'
  });

  /* 1. Datos generales */
  k.h4('1. DATOS GENERALES');
  k.kv([
    ['Cliente', v(d.cliente)], ['Planta', v(d.planta)], ['Equipo', v(d.tag)],
    ['N°', v(d.numero)], ['Fecha', v(fechaVE(d.fecha))], ['Horario', [d.horaInicio, d.horaFin].filter(Boolean).join(' a ') || '—']
  ], 3, { lw: 18 });
  k.kv([['Proyecto', v(d.proyecto)], ['Condición', v(d.condicion)]], 1, { lw: 18, wrap: [1] });

  /* 2. Equipo */
  k.h4('2. EQUIPO DE TRABAJO E INSTRUMENTOS');
  const yEq = k.y;
  const per = (d.participantes || []).map((p) => [p.nombre, p.cedula || '—', p.rol || '—']);
  k.table([{ t: 'Nombre', w: 40 }, { t: 'Cédula', w: 24 }, { t: 'Rol', w: 24 }], per.length ? per : [['—', '', '']], { x: M });
  const yA = k.y;
  k.y = yEq;
  const ins = (d.instrumentos || []).map((x) => [x.tipo + (x.modelo ? ` (${x.modelo})` : ''), x.serie || '—', { t: x.calibracion ? fechaVE(x.calibracion) + (calVencida(x, 0) ? ' (vencida)' : '') : '—' }]);
  k.table([{ t: 'Instrumento', w: 48 }, { t: 'Serie', w: 21 }, { t: 'Calibración', w: 26 }], ins.length ? ins : [['—', '', '']], { x: M + 91 });
  k.y = Math.max(k.y, yA);

  /* 3. Referencias */
  k.h4('3. REFERENCIAS DE MEDICIÓN');
  k.kv([
    ['Marca angular', v(ref.marca)], ['Ángulo marca', num(ref.ang0) === null ? '—' : `${num(ref.ang0)}°`], ['Sentido', v(ref.sentido) + ' (desde arriba)'],
    ['Boca: piso', v(ref.piso)], ['Boca: EL eje', n0(ref.bocaEl)], ['Nivel: EL', n0(ref.nivelEl)]
  ], 3, { lw: 22 });
  k.kv([['Nivel de ref.', v(ref.nivelDesc)], ['Circunferencias', v(ref.circDonde)]], 1, { lw: 22, wrap: [1] });
  k.table([{ t: 'Superficie', w: 50 }, { t: 'Circunferencia medida', w: 45, align: 'right' }, { t: 'Radio usado', w: 45, align: 'right' }, { t: 'Origen', w: 46 }],
    [['plenum', 'Plenum (exterior)'], ['casco', 'Casco (interior)'], ['riser', 'Riser (exterior)'], ['c104', 'Cono 104']].map(([kk, l]) => {
      const R = radioSup(d, kk);
      return [l, n0((ref.circ || {})[kk]), R ? fmtMm(R) : '—', R ? (radioEsMedido(d, kk) ? 'medido' : `plano (Ø ${PLANO.plenumD})`) : '—'];
    }));
  k.nota('Ángulo por arco: s / R (rad); por cuerda: 2·asin(c / 2R); se suman a la base (marca o punto) en el sentido indicado. Cota «nivel»: EL del nivel + distancia vertical. Valores «plano» solo para comparar (planos y supuestos del proyecto SOL-IZJ).');

  /* 4. Puntos */
  let sec = 4;
  for (const g of GRUPOS) {
    const L = (d.puntos || []).filter((p) => p.grupo === g.v);
    if (!L.length) continue;
    k.h4(`${sec}. ${g.l.toUpperCase()}`);
    sec++;
    k.table([
      { t: 'Punto', w: 18 }, { t: 'Existe', w: 13 }, { t: 'Ángulo', w: 18, align: 'right' }, { t: 'Método', w: 26 }, { t: 'Plano', w: 13, align: 'right' }, { t: 'Dif.', w: 14, align: 'right' },
      { t: 'Cota', w: 25, align: 'right' }, { t: 'Plomo', w: 13, align: 'right' }, { t: 'Estado', w: 22 }, { t: 'Imágenes', w: 24 }
    ], L.map((p) => {
      const a = anguloPunto(d, p);
      const pa = p.plano && p.plano.ang !== undefined ? p.plano.ang : null;
      const z = cotaPunto(d, p);
      const zr = z === null ? cotaRelPunto(d, p) : null;
      const base = (p.desde && p.desde !== 'ref') ? ((d.puntos || []).find((q) => q.id === p.desde) || {}).nombre || '?' : 'marca';
      const met = (p.angM || 'directo') === 'directo' ? 'directo' : `${METODO[p.angM]} ${p.lado || '+'}${num(p.angM === 'arco' ? p.arco : p.cuerda) ?? '—'} desde ${base}`;
      const inc = inclinacion(p.plDx, p.plH);
      const mal = p.existe === 'No' || (p.estado && p.estado !== 'Bueno');
      return [
        { t: p.nombre, bold: true }, p.existe || '—', fmtAng(a) || '—', met, pa !== null ? `${pa}°` : '—', a !== null && pa !== null ? fmtSig(dif180(a - pa), 1, '°') : '—',
        z !== null ? fmtMm(z) : zr !== null ? `${fmtSig(zr)} niv.` : '—', inc !== null ? fmtAng(Math.abs(inc), 2) : '—',
        mal ? { t: p.estado || 'No existe', color: LV_TXT[2], fill: LV_FILL[2], bold: true } : (p.estado || '—'), refs(p.fotos, nums)
      ];
    }), { fs: 6.8, wrap: [3, 9] });
    // dimensiones
    const plen = g.v === 'plenum';
    k.table([
      { t: 'Punto', w: 18 }, { t: 'Placa', w: 18 }, { t: 'e', w: 12, align: 'right' }, { t: 'Ancho', w: 14, align: 'right' }, { t: 'Alto', w: 14, align: 'right' }, { t: 'Ø ag.', w: 13, align: 'right' },
      { t: 'Ojo-borde', w: 15, align: 'right' }, { t: 'Refz.', w: 12, align: 'right' }, { t: 'Sep. pared', w: 15, align: 'right' },
      ...(plen ? [{ t: 'V9', w: 14, align: 'right' }, { t: 'Dorso', w: 12 }, { t: 'Libre', w: 29, align: 'right' }] : [{ t: 'Soldaduras / refuerzos', w: 55 }])
    ], L.map((p) => {
      const tr = num(p.traslape); const lim = p.dorso === 'Sí' ? PLANO.traslapeDorso : PLANO.traslape[1];
      const lb = num(p.libre);
      return [
        { t: p.nombre, bold: true }, p.orient || '—', n0(p.esp, ''), n0(p.ancho, ''), n0(p.alto, ''), n0(p.agujero, ''), n0(p.bordeOjo, ''), n0(p.refEsp, ''), n0(p.rad, ''),
        ...(plen ? [okCell(tr === null ? null : tr >= PLANO.traslape[0] && tr <= lim, n0(p.traslape, '')), p.dorso || '—', okCell(lb === null ? null : lb >= PLANO.libreDetras, n0(p.libre, ''))]
          : [[p.soldadura, p.refuerzos].filter(Boolean).join(' · ') || '—'])
      ];
    }), { fs: 6.8, wrap: plen ? [] : [9] });
    if (plen) k.nota(`Medidas en mm. V9 válido ${PLANO.traslape[0]}–${PLANO.traslape[1]} mm (${PLANO.traslapeDorso} con filete por el dorso); espacio libre detrás mínimo ${PLANO.libreDetras} mm.`);
    const extra = L.filter((p) => (plen && (p.soldadura || p.refuerzos)) || p.obs);
    if (extra.length) k.table([{ t: 'Punto', w: 18 }, { t: 'Soldaduras, refuerzos y observaciones', w: W - 18 }], extra.map((p) => [{ t: p.nombre, bold: true }, [plen && p.soldadura, plen && p.refuerzos, p.obs].filter(Boolean).join(' · ')]), { fs: 7, wrap: [1] });

    if (g.v === 'plenum') {
      const P = d.pares || {}; const Fd = d.falda || {};
      k.table([{ t: 'Par', w: 30 }, { t: 'Separación ojos', w: 30, align: 'right' }, { t: 'Mismo plano', w: 22 }, { t: 'Pieza central', w: W - 82 }],
        PARES.map(([p, a, o]) => { const x = P[p] || {}; const sp = num(x.sep); return [`${p} (≈ ${a}°, ${o})`, okCell(sp === null ? null : sp >= PLANO.sepPar[0] && sp <= PLANO.sepPar[1], n0(x.sep)), x.plano || '—', x.central || '—']; }), { fs: 7, wrap: [3] });
      k.kv([['Soldadas a', v(Fd.tipo)], ['Alto faldón', n0(Fd.alto)], ['Unión → ojos', n0(Fd.hOjos)], ['Aislamiento', n0(Fd.aisl)]], 2, { lw: 24 });
      if (Fd.nota) k.kv([['Borde faldón', Fd.nota]], 1, { lw: 24, wrap: [1] });
    }
    if (g.v === 'casco') {
      const C = d.casco || {};
      k.kv([['Cota 1,5 m', v(C.cota15)], ['Cota «63»', v(C.cota63)], ['Ø cuello', n0(C.cuello)], ['Boca a 180°', v(C.boq180)]], 2, { lw: 22, wrap: [1, 3] });
    }
    if (g.v === 'riserA') {
      const RP = d.riserPts || {};
      k.kv([['Placa horiz. A', v(RP.placa16)], ['C en junta 4/5', v(RP.cJunta)]], 2, { lw: 24 });
      if (RP.deformadas) k.kv([['Dobladas', RP.deformadas]], 1, { lw: 24, wrap: [1] });
      if (r.st.nGiroA) k.nota(`Giro aparente según ${r.st.nGiroA} orejeta(s) A: ${fmtSig(r.st.giroA, 1, '°')} respecto a los ángulos de plano.`);
    }
  }

  /* Posición del riser */
  const R = d.riser || {};
  k.h4(`${sec}. DESCENSO, GIRO Y CENTRADO DEL RISER`);
  sec++;
  const d39 = descensoD39(R.d39);
  k.kv([['D39 instalado', v(R.d39existe)], ['Tolerancia', v(R.d39tol)], ['Descenso prom.', d39 ? `${fmtSig(d39.prom, 1)} (${d39.n} lect.)` : '—']], 3, { lw: 22 });
  if ((R.d39 || []).length) k.table([{ t: 'Dirección', w: 30, align: 'right' }, { t: 'Desnivel D39 bajo E39', w: 50, align: 'right' }], R.d39.map((x) => [num(x.ang) === null ? '—' : `${num(x.ang)}°`, n0(x.dz)]), { fs: 7 });
  const G = R.giro || {};
  k.kv([['Marca riser', v(G.marcaRiser)], ['Marca fija', v(G.marcaFija)], ['Arco / radio', `${n0(G.arco)} / ${n0(G.radio)}`], ['Giro', r.giro !== null ? `${fmtSig(r.giro, 2, '°')} (${G.sentido || '—'})` : '—']], 2, { lw: 22 });
  const desc = descentramiento(R.gaps, ref.sentido);
  if ((R.gaps || []).length) {
    k.table([{ t: 'Dirección', w: 30, align: 'right' }, { t: 'Separación', w: 40, align: 'right' }], R.gaps.map((x) => [num(x.ang) === null ? '—' : `${num(x.ang)}°`, n0(x.g)]), { fs: 7 });
    k.texto(`Referencia: ${R.gapRef || '—'}. ${desc ? `Descentramiento ${fmtMm(desc.e, 1)} hacia ${fmtAng(desc.dir, 0)}; separación media ${fmtMm(desc.g0, 1)}; residuo máximo ${fmtMm(desc.resMax, 1)} (ajuste por mínimos cuadrados).` : 'Menos de 3 direcciones: sin cálculo.'}`, 7.5);
  }
  const pl = R.plomo || {};
  if (num(pl.h) !== null || num(pl.dx) !== null) k.kv([['Plomo: h / dx', `${n0(pl.h)} / ${n0(pl.dx)}`], ['Inclinación', r.plomo !== null ? `${fmtAng(Math.abs(r.plomo), 2)}${num(pl.dir) !== null ? ` hacia ${num(pl.dir)}°` : ''}` : '—']], 2, { lw: 22 });
  if (R.historia) k.kv([['Corrección anterior', R.historia]], 1, { lw: 30, wrap: [1] });

  /* Cono */
  const C = d.cono || {};
  k.h4(`${sec}. CONO, JUNTAS Y DEFORMACIÓN`);
  sec++;
  if ((C.gen || []).length) {
    k.table([
      { t: 'Gen.', w: 12, align: 'right' }, { t: 'W.L.', w: 17, align: 'right' }, { t: '4/5', w: 17, align: 'right' }, { t: '5/6', w: 17, align: 'right' }, { t: '6/7', w: 17, align: 'right' },
      { t: 'Desc.', w: 15, align: 'right' }, { t: 'L104', w: 14, align: 'right' }, { t: 'L105', w: 14, align: 'right' }, { t: 'L106', w: 14, align: 'right' },
      { t: 'Def. sup.', w: 17, align: 'right' }, { t: 'Def. inf.', w: 17, align: 'right' }, { t: 'Flecha', w: 15, align: 'right' }
    ], C.gen.map((g) => {
      const x = generatriz(d, g);
      return [num(g.ang) === null ? '—' : `${num(g.ang)}°`, n0(g.wl, ''), n0(g.j45, ''), n0(g.j56, ''), n0(g.j67, ''), x.delta !== null ? fmtSig(x.delta).replace(' mm', '') : '—',
        n0(g.l104, ''), n0(g.l105, ''), n0(g.l106, ''), n0(g.defSup, ''), n0(g.defInf, ''), n0(g.flecha, '')];
    }), { fs: 6.8 });
    k.nota(`Cotas en mm (${C.genModo === 'nivel' ? 'distancia sobre el nivel de referencia' : 'EL absolutas'}). Diseño: W.L. ${PLANO.cotas.wl.toLocaleString('es-VE')}, 104/105 ${PLANO.cotas.j45.toLocaleString('es-VE')}, 105/106 ${PLANO.cotas.j56.toLocaleString('es-VE')}, 106/107 ${PLANO.cotas.j67.toLocaleString('es-VE')}; largos sobre superficie ${PLANO.largos.l104} / ${PLANO.largos.l105} / ${PLANO.largos.l106}. Desc. = W.L. de diseño − medida (positivo = bajó).`);
    const difs = C.gen.map((g) => { const x = generatriz(d, g); return [num(g.ang) === null ? '—' : `${num(g.ang)}°`, ...x.sep.map((y) => (y ? fmtSig(y.dif).replace(' mm', '') : '—')), ...x.largos.map((y) => (y ? fmtSig(y.dif).replace(' mm', '') : '—'))]; });
    k.table([{ t: 'Gen.', w: 16, align: 'right' }, { t: 'Dif. altura WL–4/5', w: 30, align: 'right' }, { t: 'Dif. 4/5–5/6', w: 28, align: 'right' }, { t: 'Dif. 5/6–6/7', w: 28, align: 'right' }, { t: 'Dif. L104', w: 28, align: 'right' }, { t: 'Dif. L105', w: 28, align: 'right' }, { t: 'Dif. L106', w: 28, align: 'right' }], difs, { fs: 6.8 });
  }
  const ci = C.circ || {};
  k.kv([['Circ. W.L.', n0(ci.wl)], ['Circ. 104/105', n0(ci.j45)], ['Circ. 105/106', n0(ci.j56)], ['Circ. 106/107', n0(ci.j67)], ['Circ. fondo 107', n0(ci.f107)], ['', '']], 3, { lw: 24 });
  const dd = (o) => ['0', '45', '90', '135'].map((a) => n0((o || {})['d' + a], '')).join(' / ');
  k.kv([['104 sup. (0/45/90/135)', dd(C.d104s)], ['104 inf. (0/45/90/135)', dd(C.d104i)], ['DI rigidizador', dd(C.rig)]], 1, { lw: 40 });
  k.kv([['Longitudinales 104', v(C.longit104)], ['Recibe a la 107', v(C.pieza107)], ['Refractario / malla', v(C.refract)], ['Estado 104', v(C.estado104)]], 1, { lw: 30, wrap: [1] });

  /* Bocas y marco */
  const MA = d.marco || {};
  k.h4(`${sec}. BOCAS DE VISITA, ACCESOS Y COTA DEL MARCO`);
  sec++;
  if ((d.bocas || []).length) k.table([{ t: 'Boca', w: 30 }, { t: 'Piso', w: 24 }, { t: 'EL eje', w: 20, align: 'right' }, { t: 'Ángulo', w: 16, align: 'right' }, { t: 'Ø libre', w: 18, align: 'right' }, { t: 'Obstáculos / pieza máx.', w: W - 108 }],
    d.bocas.map((b) => [b.nombre || '—', b.piso || '—', n0(b.el, ''), num(b.ang) === null ? '—' : `${num(b.ang)}°`, n0(b.diam, ''), b.obst || '—']), { fs: 7, wrap: [5] });
  k.kv([['Corona cabezal', n0(MA.corona)], ['Oreja boca E', n0(MA.bocaE)], ['Arriostr. eje', n0(MA.arrEl)], ['Arriostr. Ø', n0(MA.arrD)],
    ...PARES.map(([p]) => [`Holgura ${p}`, n0((MA.holg || {})[p])])], 2, { lw: 24 });
  if (MA.ciclones || MA.recorrido) k.kv([['Ciclones', v(MA.ciclones)], ['Recorrido', v(MA.recorrido)]], 1, { lw: 24, wrap: [1] });

  /* Otras */
  if ((d.otras || []).length) {
    k.h4(`${sec}. OTRAS MEDIDAS`);
    sec++;
    k.table([{ t: 'Qué', w: 70 }, { t: 'Valor', w: 40 }, { t: 'Desde dónde / con qué', w: W - 110 }], d.otras.map((o) => [o.que || '—', o.valor || '—', o.como || '—']), { fs: 7, wrap: [0, 2] });
  }

  /* Cierre */
  k.h4(`${sec}. OBSERVACIONES Y PENDIENTES`);
  k.kv([['Observaciones', v(d.obs)], ['No se pudo medir', v(d.pendientes)]], 1, { lw: 30, wrap: [1] });

  /* Anexo */
  if (fotos.length) {
    const bw = (W - 4) / 2;
    const imgs = [];
    for (const x of fotos) imgs.push(await fotoParaPdf(x.f.id));
    const alto = (img) => (img && img.w > 0 ? Math.min(110, ((bw - 2) * img.h) / img.w) + 2 : 40);
    const filaH = (i) => Math.max(alto(imgs[i]), i + 1 < imgs.length ? alto(imgs[i + 1]) : 0) + 6;
    k.h4(`ANEXO FOTOGRÁFICO Y CROQUIS (${fotos.length})`, filaH(0));
    for (let i = 0; i < fotos.length; i += 2) {
      const rh = filaH(i);
      if (k.ensure(rh)) k.h4('ANEXO FOTOGRÁFICO Y CROQUIS (cont.)', rh);
      for (let j = 0; j < 2 && i + j < fotos.length; j++) fotoBox(k, imgs[i + j], M + j * (bw + 4), k.y, bw, rh, `F-${fotos[i + j].n} · ${fotos[i + j].cap}`);
      k.y += rh + 4;
    }
  }
  void rec; void s; void TEXTO; void GRIS;
  return k.finish();
}
