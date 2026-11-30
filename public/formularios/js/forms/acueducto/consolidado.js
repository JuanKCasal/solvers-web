// Inspección Acueducto · consolidado de la línea: junta los informes de varios teléfonos
// (los de este teléfono + los importados con «Compartir › Para consolidado») en un perfil de toda la línea.
import { getSettings, saveSettings, listRecords, listImported, saveImported, deleteImported, getRecord } from '../../storage.js';
import { icon, toast, confirmBox } from '../../ui.js';
import { APP_ID } from '../../config.js';
import { esc, num, fmt, fmtPK, parsePK, safeName, todayISO, download, shareOrDownload } from '../../util.js';
import { informeStats, regStats, abscisaFn, mhAbs, umbrales, lvCls, nominal, migrarDatos } from './calc.js';
import { perfilSVG, coberturaSVG, SERIE_COLORES } from './svg.js';
import { generarPdfConsolidado } from './pdf.js';

/** Arma el consolidado de una línea con los ajustes actuales. */
export function buildConsolidado(s, linea) {
  const A = s.forms.acueducto;
  const own = listRecords('acueducto').map((r) => ({ rec: r, own: true }));
  const ownIds = new Set(own.map((x) => x.rec.id));
  const imp = listImported('acueducto').filter((r) => !ownIds.has(r.id)).map((r) => ({ rec: r, own: false }));
  [...own, ...imp].forEach((x) => migrarDatos(x.rec.data)); // informes guardados o importados con versiones anteriores
  const lineas = [...new Set([...own, ...imp].map((x) => x.rec.data.linea || '').filter(Boolean))];
  const L = linea || (lineas.includes(A.linea) ? A.linea : lineas[0] || A.linea);
  const excl = new Set(A.excluir || []);
  const all = [...own, ...imp].filter((x) => (x.rec.data.linea || '') === L && (x.rec.data.registros || []).length);
  const equipos = [...new Set(all.map((x) => x.rec.data.equipo || 'Sin equipo'))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  // colores estables: equipos del reparto + los de los informes
  const paleta = [...new Set([...(A.reparto || []).map((x) => x.equipo), ...equipos])].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  const color = (eq) => SERIE_COLORES[Math.max(0, paleta.indexOf(eq || 'Sin equipo')) % SERIE_COLORES.length];

  const items = all.map((x) => {
    const d = x.rec.data;
    const st = informeStats(d, s);
    const ab = abscisaFn(d, s);
    const a = ab ? ab(0) : null;
    const b = ab && st.pkFin !== null ? ab(st.pkFin) : null;
    return { ...x, d, st, ab, a, b, color: color(d.equipo), incluido: !excl.has(x.rec.id), sinAbs: !ab };
  }).sort((p, q) => (p.a ?? 1e9) - (q.a ?? 1e9) || String(p.d.equipo).localeCompare(String(q.d.equipo)));

  const tA = parsePK(A.tramoDesde);
  const tB = parsePK(A.tramoHasta);
  const inc = items.filter((x) => x.incluido && !x.sinAbs);
  // tramo de referencia: el de Ajustes o, si falta, el que cubren los informes
  const xs = inc.flatMap((x) => [x.a, x.b]).filter((v) => v !== null);
  const tramo = { a: tA ?? (xs.length ? Math.min(...xs) : 0), b: tB ?? (xs.length ? Math.max(...xs) : 100) };
  // unión de los tramos cubiertos (recortada al tramo)
  const segs = inc.map((x) => [Math.max(tramo.a, Math.min(x.a, x.b)), Math.min(tramo.b, Math.max(x.a, x.b))]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0]);
  const union = [];
  for (const sg of segs) {
    const last = union[union.length - 1];
    if (last && sg[0] <= last[1] + 0.5) last[1] = Math.max(last[1], sg[1]);
    else union.push([...sg]);
  }
  const cubierto = union.reduce((t, [p, q]) => t + (q - p), 0);
  const huecos = [];
  let c = tramo.a;
  for (const [p, q] of union) { if (p - c > 0.5) huecos.push([c, p]); c = Math.max(c, q); }
  if (tramo.b - c > 0.5) huecos.push([c, tramo.b]);

  // registros, defectos y boquillas ubicados en la línea
  const regs = [];
  const defs = [];
  const boqs = [];
  for (const x of inc) {
    for (const r of x.st.regs) {
      const pk = num(r.pk);
      const rs = regStats(r, x.d, s);
      const abs = x.ab(pk);
      regs.push({ x, r, pk, abs, st: rs });
      (r.defectos || []).forEach((df) => defs.push({ x, pk, abs, df }));
      (r.boquillas || []).forEach((bq) => boqs.push({ x, pk, abs, bq }));
    }
  }
  const conMin = regs.filter((g) => g.st.min !== null);
  const min = conMin.reduce((m, g) => (m === null || g.st.min < m.st.min ? g : m), null);
  const { am, ro } = umbrales(s);
  return {
    linea: L, lineas, items, inc, tramo, union, cubierto, huecos, regs, defs, boqs, min, am, ro, equipos, color,
    nAm: conMin.filter((g) => g.st.lv === 1).length,
    nRo: conMin.filter((g) => g.st.lv === 2).length,
    nominal: inc.length ? nominal(inc[0].d, s) : num(A.nominal),
    manholes: (A.manholes || []).map((m) => ({ id: m.id, x: num(m.abs) })).filter((m) => m.x !== null)
  };
}

/** Texto «MH-C, 45 m hacia MH-B» de un registro. */
export const ubicTxt = (g) => `${g.x.d.mh}, ${fmt(g.pk, 1)} m hacia ${g.x.d.hacia}`;
export const infTxt = (x) => `${x.d.equipo || 'Sin equipo'} · ${x.d.mh} → ${x.d.hacia}`;

export function consolidadoCard(s) {
  let meta = '';
  try {
    const c = buildConsolidado(s);
    meta = c.items.length ? `${c.inc.length} informe${c.inc.length === 1 ? '' : 's'} · ${fmt(c.cubierto, 0)} de ${fmt(c.tramo.b - c.tramo.a, 0)} m` : 'Sin informes todavía';
  } catch (e) { console.warn(e); }
  return { href: '#/f/acueducto/x/consolidado', icon: 'layers', title: 'Consolidado de la línea', description: 'Junta los informes de varios teléfonos en un perfil de toda la línea.', meta };
}

/** Importa archivos de otros teléfonos («Para consolidado», respaldo de informe o respaldo completo). */
async function importar(files) {
  let n = 0;
  let mal = 0;
  for (const file of files) {
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== APP_ID || !Array.isArray(data.records)) throw new Error('formato');
      for (const r of data.records) {
        if (r.form !== 'acueducto' || !r.data) continue;
        if (getRecord(r.id)) continue; // ya está como informe propio de este teléfono
        migrarDatos(r.data);
        saveImported(r);
        n++;
      }
    } catch (e) { console.warn(e); mal++; }
  }
  return { n, mal };
}

export function screenConsolidado(form, { app, setCleanup }) {
  let linea = null;

  function render() {
    const s = getSettings();
    const c = buildConsolidado(s, linea);
    linea = c.linea;
    const largo = c.tramo.b - c.tramo.a;
    const marks = c.manholes.map((m) => ({ x: m.x, label: m.id }));
    const series = c.inc.map((x) => ({ color: x.color, pts: x.st.regs.map((r) => { const st = regStats(r, x.d, s); return { x: x.ab(num(r.pk)), y: st.min, lv: st.lv }; }) }));
    const leyenda = c.equipos.map((e) => `<span><i style="background:${c.color(e)}"></i>${esc(e)}</span>`).join('') + '<span><i class="hueco"></i>Sin inspeccionar</span>';
    const lista = c.items.map((x) => `
      <div class="tm ${x.incluido ? '' : 'off'}">
        <i style="background:${x.color}"></i>
        <span class="tx"><b>${esc(x.d.mh || '?')} → hacia ${esc(x.d.hacia || '?')}</b>
          <small>${esc(x.d.equipo || 'Sin equipo')} · ${x.sinAbs ? '<span class="warn-t">sin abscisa: revisa los manholes en los ajustes del formulario</span>' : `${fmtPK(x.a)} a ${fmtPK(x.b)}`} · ${x.st.n} reg.${x.d.entrada ? ` · ${esc(x.d.entrada)}–${esc(x.d.salida || '…')}` : ''}${x.own ? '' : ' · importado'}</small></span>
        ${x.st.min !== null ? `<span class="pill ${lvCls(x.st.lv) || 'gr'}">${fmt(x.st.min, 1)}</span>` : ''}
        <label class="sw" title="Incluir en el consolidado"><input type="checkbox" data-inc="${esc(x.rec.id)}" ${x.incluido ? 'checked' : ''} aria-label="Incluir"></label>
        ${x.own ? '' : `<button type="button" class="icon-btn danger" data-imdel="${esc(x.rec.id)}" aria-label="Quitar informe importado">${icon.trash}</button>`}
      </div>`).join('');
    const huecos = c.huecos.length ? `<p class="help warn-t">Sin inspeccionar: ${c.huecos.map(([p, q]) => `${fmtPK(p)} a ${fmtPK(q)} (${fmt(q - p, 0)} m)`).join(' · ')}</p>` : '';
    const rep = (s.forms.acueducto.reparto || []).map((x) => {
      const a = mhAbs(s, x.entrada);
      const b = mhAbs(s, x.hacia);
      const fin = a !== null && b !== null ? a + Math.sign(b - a) * (num(x.metros) || 0) : null;
      return `<div class="tm"><i style="background:${c.color(x.equipo)}"></i><span class="tx"><b>${esc(x.equipo)} · entra por ${esc(x.entrada)}</b><small>Hacia ${esc(x.hacia)}, ${esc(x.metros)} m${fin !== null ? ` (hasta ${fmtPK(fin)})` : ''}</small></span></div>`;
    }).join('');

    app.innerHTML = `
      <header class="bar">
        <a class="icon-btn" href="#/f/acueducto" aria-label="Volver a Inspección Acueducto">${icon.back}</a>
        <div class="bar-t"><h1>Consolidado · ${esc(c.linea)}</h1></div>
      </header>
      <main class="wrap">
        ${c.lineas.length > 1 ? `<div class="chips">${c.lineas.map((l) => `<button type="button" class="chip${l === c.linea ? ' on' : ''}" data-linea="${esc(l)}">${esc(l)}</button>`).join('')}</div>` : ''}
        <section class="card">
          <h2>Cobertura · ${fmt(c.cubierto, 0)} de ${fmt(largo, 0)} m</h2>
          ${coberturaSVG(c.inc.map((x) => ({ a: x.a, b: x.b, color: x.color })), c.tramo.a, c.tramo.b, marks)}
          <div class="lg">${leyenda}</div>
          ${huecos}
        </section>
        <h3 class="sub">Informes <span class="pill az">${c.items.length}</span></h3>
        <div class="card tight">${lista || '<p class="help">Aún no hay informes con registros para esta línea.</p>'}</div>
        <label class="btn dash full" for="imFile">${icon.upload} Importar informe de otro teléfono</label>
        <input type="file" id="imFile" accept="application/json,.json" multiple hidden>
        <p class="help">Cada equipo toca <b>Compartir › Para consolidado</b> en el cierre de su informe (sin fotos, pocos KB) y lo manda por WhatsApp o correo; aquí se importa el archivo. Los informes de este teléfono se suman solos.</p>

        <h3 class="sub">Perfil de la línea</h3>
        <div class="prof"><div class="h">Espesor mínimo a lo largo de la línea <small>mm · abscisa</small></div>
          ${perfilSVG(series, { xMin: c.tramo.a, xMax: c.tramo.b, yMax: c.nominal, nom: c.nominal, am: c.am, ro: c.ro, marks })}</div>

        <h3 class="sub">Resumen</h3>
        <div class="kpis">
          <div class="kpi main"><span>Cobertura</span><strong>${fmt(c.cubierto, 0)} m</strong></div>
          <div class="kpi"><span>Registros</span><strong>${c.regs.length}</strong></div>
          <div class="kpi w ${lvCls(c.min?.st.lv)}"><span>Espesor mínimo</span><strong class="sm">${c.min ? `${fmt(c.min.st.min, 2)} mm · ${fmtPK(c.min.abs)} (${esc(ubicTxt(c.min))})` : '–'}</strong></div>
          <div class="kpi"><span>Bajo amarillo${c.am !== null ? ` (${fmt(c.am, 1)})` : ''}</span><strong>${c.am !== null ? c.nAm + c.nRo + ' reg.' : '–'}</strong></div>
          <div class="kpi"><span>Bajo rojo${c.ro !== null ? ` (${fmt(c.ro, 1)})` : ''}</span><strong>${c.ro !== null ? c.nRo + ' reg.' : '–'}</strong></div>
          <div class="kpi"><span>Boquillas</span><strong>${c.boqs.length}</strong></div>
          <div class="kpi"><span>Defectos</span><strong>${c.defs.length}</strong></div>
        </div>

        <h3 class="sub">Reparto de los equipos</h3>
        <div class="card tight">${rep || '<p class="help">Sin reparto en Ajustes.</p>'}</div>

        <div class="actions col">
          <button type="button" class="btn primary big full" data-cpdf="dl" ${c.inc.length ? '' : 'disabled'}>${icon.pdf} PDF consolidado</button>
          <button type="button" class="btn ghost full" data-cpdf="share" ${c.inc.length ? '' : 'disabled'}>${icon.share} Compartir PDF consolidado</button>
        </div>
      </main>`;
    app._c = c;
  }

  app.onclick = async (e) => {
    const l = e.target.closest('[data-linea]');
    if (l) { linea = l.dataset.linea; render(); return; }
    const del = e.target.closest('[data-imdel]');
    if (del) {
      if (!(await confirmBox({ title: '¿Quitar este informe importado?', text: 'Solo se borra la copia de este teléfono.', ok: 'Quitar', danger: true }))) return;
      deleteImported(del.dataset.imdel);
      render();
      return;
    }
    const p = e.target.closest('[data-cpdf]');
    if (p) {
      if (!window.jspdf) { toast('El generador de PDF no se cargó. Revisa la conexión y recarga.'); return; }
      p.disabled = true;
      const old = p.innerHTML;
      p.innerHTML = 'Generando…';
      try {
        const blob = await generarPdfConsolidado(app._c, getSettings());
        const fn = `consolidado_${safeName(app._c.linea)}_${todayISO()}.pdf`;
        if (p.dataset.cpdf === 'share') await shareOrDownload(blob, fn, 'application/pdf', toast);
        else { download(blob, fn); toast('PDF descargado'); }
      } catch (err) {
        console.error(err);
        toast('Error al generar el PDF');
      } finally {
        p.disabled = false;
        p.innerHTML = old;
      }
    }
  };
  app.onchange = async (e) => {
    const t = e.target;
    if (t.dataset.inc) {
      const s = getSettings();
      const set = new Set(s.forms.acueducto.excluir || []);
      if (t.checked) set.delete(t.dataset.inc); else set.add(t.dataset.inc);
      s.forms.acueducto.excluir = [...set];
      saveSettings(s);
      render();
    } else if (t.id === 'imFile') {
      const files = [...t.files];
      t.value = '';
      if (!files.length) return;
      const r = await importar(files);
      toast(r.n ? `${r.n} informe(s) importado(s)${r.mal ? ` · ${r.mal} archivo(s) no válido(s)` : ''}` : r.mal ? 'El archivo no es un informe de Formularios SOLVERS' : 'Esos informes ya estaban en este teléfono', 3500);
      render();
    }
  };
  render();
  setCleanup(() => { app.onclick = null; app.onchange = null; app._c = null; });
}

