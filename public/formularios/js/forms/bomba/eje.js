// Mantenimiento de bombas · Levantamiento del eje (propuesta §3.5): estaciones del acople al impulsor,
// dibujo a escala con cotas (SVG, también en el PDF), tabla y gráfico de descentramiento encontrado/dejado.
import { getSettings } from '../../storage.js';
import { pickFotos, delFoto, paintThumbs, viewFoto } from '../../photos.js';
import { icon, toast, confirmBox, openSheet } from '../../ui.js';
import { esc, num, fmt, uid } from '../../util.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen, fmtLen } from '../../unidades.js';
import { FUNCIONES, funcionDe, ESTADO_SUP, AJ_EJE, ejeStats, estStats, letra, mmTxt, critTxt } from './calc.js';

/** Geometría del dibujo (unidades libres): un rectángulo por estación, ancho ∝ longitud y alto ∝ Ø. */
export function ejeGeom(rows) {
  const Ls = rows.map((r) => num(r.e.L) || 0);
  const tot = Ls.reduce((a, b) => a + b, 0);
  const diam = (r) => num(r.e.nom) ?? r.st.dmin ?? null;
  const dMax = Math.max(1, ...rows.map((r) => diam(r) || 0));
  let x = 0;
  const segs = rows.map((r, k) => {
    const w = tot ? Ls[k] / tot : 1 / Math.max(1, rows.length);
    const dd = diam(r);
    const s = { x0: x, x1: x + w, h: dd ? Math.max(0.12, dd / dMax) : 0.3, r, d: dd, fill: funcionDe(r.e.funcion).fill, out: r.st.out };
    x += w;
    return s;
  });
  return { segs, tot };
}

/** SVG del eje para la pantalla. */
export function ejeSVG(rows) {
  if (!rows.length) return '';
  const W = 350; const X0 = 14; const X1 = 336; const CY = 62; const HM = 34;
  const { segs, tot } = ejeGeom(rows);
  const X = (u) => X0 + u * (X1 - X0);
  let out = `<svg class="eje-svg" width="100%" viewBox="0 0 ${W} 124" font-family="system-ui,sans-serif" font-size="9.5" role="img" aria-label="Dibujo del eje a escala por estaciones">
    <defs><marker id="ar" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 6 3 0 6z" fill="#5d6878"/></marker></defs>
    <line x1="6" x2="344" y1="${CY}" y2="${CY}" stroke="#9aa3ae" stroke-dasharray="8 3 2 3" stroke-width=".7"/>`;
  segs.forEach((g, k) => {
    const x = X(g.x0); const w = X(g.x1) - x; const h = g.h * HM;
    const col = g.out ? '#c0392b' : '#001B50';
    out += `<rect x="${x.toFixed(1)}" y="${(CY - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${g.out ? '#fde2df' : g.fill}" stroke="${col}" stroke-width="1.1"/>`;
    if (g.r.e.funcion === 'rosca') for (let q = x + 3; q < x + w - 1; q += 3) out += `<line x1="${q.toFixed(1)}" x2="${(q - 2).toFixed(1)}" y1="${(CY - h / 2 + 1).toFixed(1)}" y2="${(CY + h / 2 - 1).toFixed(1)}" stroke="#5d6878" stroke-width=".6"/>`;
    const cx = x + w / 2;
    const alto = k % 2 === 0;
    const ty = alto ? 14 : 28;
    out += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${ty + 3}" y2="${(CY - h / 2 - 2).toFixed(1)}" stroke="#b7c0cc" stroke-width=".6"/>`;
    out += `<text x="${cx.toFixed(1)}" y="${ty}" text-anchor="middle" fill="${col}" font-weight="700">${g.r.L}${g.d ? ` <tspan font-weight="400">Ø${esc(fmt(g.d, g.d < 100 ? 2 : 1))}</tspan>` : ''}</text>`;
    // cota del tramo
    if (num(g.r.e.L)) {
      out += `<line x1="${x.toFixed(1)}" x2="${(x + w).toFixed(1)}" y1="90" y2="90" stroke="#5d6878" stroke-width=".6" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
      out += `<text x="${cx.toFixed(1)}" y="${alto ? 87.5 : 99}" text-anchor="middle" fill="#5d6878" font-size="8.5">${esc(fmt(num(g.r.e.L), 1))}</text>`;
    }
    out += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${(CY + h / 2).toFixed(1)}" y2="93" stroke="#b7c0cc" stroke-width=".6"/>`;
  });
  out += `<line x1="${X1}" x2="${X1}" y1="${CY}" y2="108" stroke="#b7c0cc" stroke-width=".6"/><line x1="${X0}" x2="${X0}" y1="93" y2="108" stroke="#b7c0cc" stroke-width=".6"/>`;
  if (tot) out += `<line x1="${X0}" x2="${X1}" y1="105" y2="105" stroke="#001B50" stroke-width=".7" marker-start="url(#ar)" marker-end="url(#ar)"/><rect x="129" y="99" width="92" height="11" fill="#fff"/><text x="175" y="108" text-anchor="middle" fill="#001B50" font-weight="700">Longitud ${esc(fmt(tot, 1))} mm</text>`;
  out += `<text x="${X0}" y="121" fill="#5d6878" font-size="8.5">← extremo del acople</text><text x="${X1}" y="121" text-anchor="end" fill="#5d6878" font-size="8.5">extremo del impulsor →</text></svg>`;
  return out;
}

/** Gráfico de descentramiento (TIR) encontrado y dejado por estación. */
export function tirSVG(rows) {
  const pts = rows.filter((r) => r.st.tir !== null || r.st.tirDej !== null);
  if (!pts.length) return '';
  const W = 350; const H = 120; const L = 34; const R = 10; const T = 10; const B = 22;
  const vMax = Math.max(0.05, ...rows.flatMap((r) => [r.st.tir || 0, r.st.tirDej || 0, (r.st.crit && r.st.crit.max) || 0])) * 1.15;
  const n = rows.length;
  const X = (i) => L + (n === 1 ? 0.5 : i / (n - 1)) * (W - L - R);
  const Y = (v) => T + (1 - v / vMax) * (H - T - B);
  let s = `<svg class="tir-svg" width="100%" viewBox="0 0 ${W} ${H}" font-family="system-ui,sans-serif" font-size="9" role="img" aria-label="Descentramiento del eje por estación">`;
  [0, vMax / 2, vMax].forEach((v) => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#e1e6ee"/><text x="${L - 4}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" fill="#5d6878">${fmt(v, 3)}</text>`; });
  rows.forEach((r, i) => {
    s += `<text x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="${r.st.out ? '#c0392b' : '#001B50'}" font-weight="700">${r.L}</text>`;
    if (r.st.crit && r.st.crit.max !== undefined) s += `<line x1="${(X(i) - 7).toFixed(1)}" x2="${(X(i) + 7).toFixed(1)}" y1="${Y(r.st.crit.max).toFixed(1)}" y2="${Y(r.st.crit.max).toFixed(1)}" stroke="#c0392b" stroke-dasharray="2 2"/>`;
  });
  const serie = (k, col, dash) => {
    const p = rows.map((r, i) => (r.st[k] !== null ? [X(i), Y(r.st[k])] : null)).filter(Boolean);
    if (!p.length) return '';
    return `<polyline points="${p.map((q) => q.map((z) => z.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="1.6"${dash ? ' stroke-dasharray="4 3"' : ''}/>${p.map((q) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.6" fill="${col}"/>`).join('')}`;
  };
  s += serie('tir', '#D42E00', false) + serie('tirDej', '#2e8b3e', true);
  return s + '</svg>';
}

/* ---------------------------- Slot del paso «Eje» ---------------------------- */

export function slotEje(el, ctx) {
  const d = ctx.d;
  if (!d.eje || typeof d.eje !== 'object') d.eje = {};
  const E = d.eje;
  if (!Array.isArray(E.est)) E.est = [];
  if (!Array.isArray(E.fotos)) E.fotos = [];

  async function render() {
    const s = getSettings();
    const st = ejeStats(d, s);
    const L = num(E.longitud);
    const dif = L !== null && st.suma ? L - st.suma : null;
    el.innerHTML = `
      ${st.rows.length ? `<div class="card tight eje-card">${ejeSVG(st.rows)}
        <div class="lg"><span><i style="background:#cfdcf2"></i>Rodamiento</span><span><i style="background:#fde9cf"></i>Sello / camisa</span><span><i style="background:#fde2df;border-color:#c0392b"></i>Fuera de criterio</span><span>mm · a escala</span></div></div>`
        : '<p class="help">Mide el eje por estaciones desde el extremo del acople hasta el del impulsor: la app dibuja el eje a escala con sus cotas.</p>'}
      <h3 class="sub">Estaciones ${st.rows.length ? `<span class="pill ${st.out ? 'r' : 'ok'}">${st.out ? `${st.out} fuera` : 'todas dentro'}</span>` : ''}</h3>
      ${st.rows.length ? `<div class="card tight"><table class="tb">
        <thead><tr><th scope="col"><span class="sr">Estación</span></th><th scope="col">Función</th><th scope="col" class="r">Ø mín.</th><th scope="col" class="r">Oval.</th><th scope="col" class="r">TIR</th><th scope="col" class="r">L</th></tr></thead>
        <tbody>${st.rows.map((r) => `<tr class="${r.st.out ? 'x' : ''}" data-est="${r.i}" tabindex="0" role="button" aria-label="Editar estación ${r.L}">
          <td class="k">${r.L}</td><td>${esc(r.e.desc || funcionDe(r.e.funcion).l)}</td><td class="r">${r.st.dmin !== null ? mmTxt(r.st.dmin) : '—'}</td>
          <td class="r">${r.st.oval !== null ? mmTxt(r.st.oval) : '—'}</td><td class="r ${r.st.out && r.st.motivos.includes('TIR') ? 'xv' : ''}">${r.st.tir !== null ? fmt(r.st.tir, 3) : '—'}</td><td class="r">${num(r.e.L) !== null ? fmt(num(r.e.L), 1) : '—'}</td></tr>`).join('')}</tbody></table>
        <p class="help">Medidas en mm. Toca una fila para editarla.</p></div>` : ''}
      <div class="row2">
        <button type="button" class="btn ghost sm" data-estadd>${icon.plus} Estación</button>
        <button type="button" class="btn ghost sm" data-fadd>${icon.camera} Foto del croquis / eje</button>
      </div>
      ${E.fotos.length ? `<div class="phs">${E.fotos.map((f) => `<div class="thw"><button type="button" class="th" data-thumb="${esc(f.id)}" data-fview="${esc(f.id)}" aria-label="Ver foto"></button><button type="button" class="icon-btn danger th-del" data-fdel="${esc(f.id)}" aria-label="Quitar foto">${icon.trash}</button></div>`).join('')}</div>` : ''}
      ${st.rows.some((r) => r.st.tir !== null || r.st.tirDej !== null) ? `<h3 class="sub">Rectitud · descentramiento (TIR)</h3><div class="card tight">${tirSVG(st.rows)}
        <div class="lg"><span><i style="background:#D42E00"></i>Encontrado</span><span><i style="background:#2e8b3e"></i>Dejado</span><span><i style="background:#fff;border:1px dashed #c0392b"></i>Criterio</span></div></div>` : ''}
      <div class="grid">
        <div class="fld half"><label class="lbl" for="ejeMat">Material</label><input id="ejeMat" type="text" data-ek="material" value="${esc(E.material || '')}" placeholder="AISI 4140"></div>
        <div class="fld half"><label class="lbl" for="ejeLon">Longitud total</label><div class="inp-unit"><input id="ejeLon" type="text" inputmode="decimal" data-ek="longitud" value="${esc(E.longitud || '')}"><span class="unit">mm</span></div>
          <small class="help">${L !== null ? esc(fmtLen(L, s, { big: true, decMm: 1 })) : ''}${st.suma ? ` · suma de estaciones ${fmt(st.suma, 1)} mm ${dif !== null ? (Math.abs(dif) < 0.5 ? '✔' : `(dif. ${fmt(dif, 1)})`) : ''}` : ''}</small></div>
        <div class="fld"><span class="lbl">Apoyo para medir el TIR</span><div class="seg" role="group">${['Bloques en V', 'Entre puntos', 'En el torno'].map((o) => `<button type="button" data-ek="apoyo" data-v="${o}" class="${E.apoyo === o ? 'on' : ''}">${o}</button>`).join('')}</div></div>
        <div class="fld"><label class="lbl" for="ejeRosca">Rosca de la tuerca del impulsor</label><input id="ejeRosca" type="text" data-ek="rosca" value="${esc(E.rosca || '')}" placeholder="M30×2 izquierda"></div>
      </div>`;
    await paintThumbs(el);
  }

  el.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.dataset.ek) return;
    E[t.dataset.ek] = t.dataset.ek === 'longitud' ? (num(t.value) !== null ? String(t.value).replace('.', ',') : '') : t.value;
    ctx.changed('eje');
    if (t.dataset.ek === 'longitud') {
      const h = t.closest('.fld').querySelector('.help');
      const s = getSettings();
      const st = ejeStats(d, s);
      const L = num(E.longitud);
      if (h) h.textContent = `${L !== null ? fmtLen(L, s, { big: true, decMm: 1 }) : ''}${st.suma ? ` · suma de estaciones ${fmt(st.suma, 1)} mm` : ''}`;
    }
  });
  el.addEventListener('click', async (e) => {
    const sb = e.target.closest('[data-ek][data-v]');
    if (sb) { E[sb.dataset.ek] = E[sb.dataset.ek] === sb.dataset.v ? '' : sb.dataset.v; ctx.changed('eje'); render(); return; }
    const row = e.target.closest('[data-est]');
    if (row) { hojaEstacion(+row.dataset.est); return; }
    if (e.target.closest('[data-estadd]')) { hojaEstacion(-1); return; }
    if (e.target.closest('[data-fadd]')) {
      const fotos = await pickFotos(ctx.rec.id, { camera: true });
      fotos.forEach((f) => E.fotos.push({ ...f, cap: 'Levantamiento del eje' }));
      if (fotos.length) { ctx.changed('eje'); render(); }
      return;
    }
    const v = e.target.closest('[data-fview]');
    if (v) { viewFoto(v.dataset.fview); return; }
    const del = e.target.closest('[data-fdel]');
    if (del && await confirmBox({ title: '¿Quitar esta foto?', ok: 'Quitar', danger: true })) {
      E.fotos = E.fotos.filter((f) => f.id !== del.dataset.fdel);
      await delFoto(del.dataset.fdel).catch(() => null);
      ctx.changed('eje');
      render();
    }
  });
  el.addEventListener('keydown', (e) => {
    const row = e.target.closest('[data-est]');
    if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hojaEstacion(+row.dataset.est); }
  });

  /** Hoja para crear/editar una estación (Ø a 0° y 90° en 1 o 2 puntos, TIR encontrado y dejado). */
  function hojaEstacion(i) {
    const s = getSettings();
    const u = unidadCaptura(s);
    const nuevo = i < 0;
    const e0 = nuevo ? { id: uid(), funcion: 'tramo', desc: '', nom: '', L: '', p: [{ a0: '', a90: '' }], tir: '', tirDej: '', estado: '', ajuste: '', obs: '' } : JSON.parse(JSON.stringify(E.est[i]));
    if (!Array.isArray(e0.p) || !e0.p.length) e0.p = [{ a0: '', a90: '' }];
    const L = nuevo ? letra(E.est.length) : letra(i);
    const uD = unidadCaptura(s, true); // diámetros: en pulgadas con decimales (no milésimas)
    const lenIn = (id, mm, lab, big = false) => `<div class="inp-unit"><input id="${id}" type="text" inputmode="decimal" value="${esc(editarLen(mm, s, big))}" aria-label="${esc(lab)}"><span class="unit">${esc(ETIQUETA[big ? uD : u])}</span></div>`;
    const puntos = () => e0.p.map((p, k) => `<div class="trow pt-row"><span>${e0.p.length > 1 ? `Punto ${k + 1}` : 'Ø'}</span>${lenIn(`pa0-${k}`, p.a0, `Ø a 0°, punto ${k + 1}`, true)}${lenIn(`pa90-${k}`, p.a90, `Ø a 90°, punto ${k + 1}`, true)}</div>`).join('');
    const { el: sh, close } = openSheet({
      title: `Estación ${L}`,
      body: `<div class="grid">
        <div class="fld"><span class="lbl">Función</span><div class="chips" id="esF">${FUNCIONES.map((f) => `<button type="button" class="chip sm${e0.funcion === f.v ? ' on' : ''}" data-v="${f.v}">${esc(f.l)}</button>`).join('')}</div></div>
        <div class="fld"><label class="lbl" for="esD">Descripción <small>(opcional)</small></label><input id="esD" type="text" value="${esc(e0.desc || '')}" placeholder="p. ej. Rodamiento LA (par 7310)"></div>
        <div class="fld half"><label class="lbl" for="esN">Ø nominal / plano</label><div class="inp-unit"><input id="esN" type="text" inputmode="decimal" value="${esc(e0.nom || '')}"><span class="unit">mm</span></div></div>
        <div class="fld half"><label class="lbl" for="esL">Longitud del tramo</label><div class="inp-unit"><input id="esL" type="text" inputmode="decimal" value="${esc(e0.L || '')}"><span class="unit">mm</span></div></div>
        <div class="fld" id="esAjW" ${e0.funcion === 'rodamiento' ? '' : 'hidden'}><span class="lbl">Ajuste del asiento</span><div class="seg" id="esAj" role="group">${AJ_EJE.map((a) => `<button type="button" data-v="${a}" class="${(e0.ajuste || 'k5') === a ? 'on' : ''}">${a}</button>`).join('')}</div></div>
        <div class="fld"><span class="lbl">Ø medido (${esc(ETIQUETA[uD])})</span>
          <div class="trow pt-row hd" aria-hidden="true"><span></span><span>a 0°</span><span>a 90°</span></div>
          <div id="esP">${puntos()}</div>
          <button type="button" class="link-btn" id="esP2">${e0.p.length > 1 ? 'Quitar el segundo punto' : '+ Segundo punto (tramo largo: conicidad)'}</button>
          <p class="help" id="esCalc"></p></div>
        <div class="fld half"><label class="lbl" for="esT">TIR encontrado</label>${lenIn('esT', e0.tir, 'TIR encontrado')}</div>
        <div class="fld half"><label class="lbl" for="esTD">TIR dejado</label>${lenIn('esTD', e0.tirDej, 'TIR dejado')}</div>
        <p class="help" id="esCrit"></p>
        <div class="fld"><span class="lbl">Estado superficial</span><div class="chips" id="esE">${ESTADO_SUP.map((x) => `<button type="button" class="chip sm${e0.estado === x ? ' on' : ''}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
        <div class="fld"><label class="lbl" for="esO">Observación <small>(opcional)</small></label><input id="esO" type="text" value="${esc(e0.obs || '')}"></div>
      </div>`,
      foot: `${!nuevo ? `<button type="button" class="btn ghost danger-t" data-edel aria-label="Eliminar estación">${icon.trash}</button>` : ''}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar estación</button>`
    });
    const q = (id) => sh.querySelector('#' + id);
    const leer = () => {
      e0.desc = q('esD').value.trim();
      e0.nom = num(q('esN').value) !== null ? q('esN').value.trim().replace('.', ',') : '';
      e0.L = num(q('esL').value) !== null ? q('esL').value.trim().replace('.', ',') : '';
      e0.p = e0.p.map((p, k) => ({ a0: leerLen(q(`pa0-${k}`).value, s, true), a90: leerLen(q(`pa90-${k}`).value, s, true) }));
      e0.tir = leerLen(q('esT').value, s);
      e0.tirDej = leerLen(q('esTD').value, s);
      e0.obs = q('esO').value.trim();
    };
    const calc = () => {
      leer();
      const x = estStats(e0, d, s);
      q('esCalc').textContent = [
        x.oval !== null && `Ovalidad ${mmTxt(x.oval)}`, x.conic !== null && `conicidad ${mmTxt(x.conic)}`,
        x.desg !== null && `desgaste respecto al nominal ${mmTxt(x.desg)}`, x.ajuste && `${x.ajuste.aj}: ${mmTxt(x.ajuste.min)}–${mmTxt(x.ajuste.max)}`
      ].filter(Boolean).join(' · ') + (x.dmin !== null ? ' mm (la app los calcula).' : '');
      q('esCrit').innerHTML = x.crit ? `Criterio de TIR: <b>${esc(critTxt(x.crit, null, s))}</b> (${esc(x.crit.fuente)})${x.out ? ` · <span class="warn-t">✖ fuera: ${esc(x.motivos.join(', '))}</span>` : x.tir !== null ? ' · <span class="ok-t">✔</span>' : ''}` : 'Sin criterio de TIR para esta función.';
    };
    const chipGrp = (id, key, toggle = false) => {
      q(id).onclick = (ev) => {
        const b = ev.target.closest('[data-v]');
        if (!b) return;
        e0[key] = toggle && e0[key] === b.dataset.v ? '' : b.dataset.v;
        q(id).querySelectorAll('[data-v]').forEach((c) => c.classList.toggle('on', c.dataset.v === e0[key]));
        if (key === 'funcion') q('esAjW').hidden = e0.funcion !== 'rodamiento';
        calc();
      };
    };
    chipGrp('esF', 'funcion');
    chipGrp('esE', 'estado', true);
    chipGrp('esAj', 'ajuste');
    q('esP2').onclick = () => {
      leer();
      if (e0.p.length > 1) e0.p = [e0.p[0]]; else e0.p.push({ a0: '', a90: '' });
      q('esP').innerHTML = puntos();
      q('esP2').textContent = e0.p.length > 1 ? 'Quitar el segundo punto' : '+ Segundo punto (tramo largo: conicidad)';
      calc();
    };
    sh.addEventListener('input', calc);
    calc();
    sh.querySelector('[data-ok]').onclick = () => {
      leer();
      if (nuevo) E.est.push(e0); else E.est[i] = e0;
      close('ok');
      ctx.changed('eje');
      render();
      toast(`Estación ${L} guardada`);
    };
    const del = sh.querySelector('[data-edel]');
    if (del) del.onclick = async () => {
      if (!(await confirmBox({ title: `¿Eliminar la estación ${L}?`, text: 'Las estaciones siguientes cambian de letra.', ok: 'Eliminar', danger: true }))) return;
      E.est.splice(i, 1);
      close('del');
      ctx.changed('eje');
      render();
    };
    if (nuevo) setTimeout(() => q('esN').focus(), 60);
  }

  render();
  return { refresh: () => {} };
}
