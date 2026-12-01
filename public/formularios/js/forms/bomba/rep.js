// Mantenimiento de bombas · paso «Reparación y ensamble» (propuesta §3.10). Partes especiales del paso:
// - slotRep: un trabajo por componente decidido en el Diagnóstico (reparar / reemplazar / reacondicionar): procesos
//   hechos, detalle, aprobación del cliente si se endereza un eje, repuestos de los reemplazos y casilla «Hecho».
// - slotRptos: lista de repuestos (descripción, N° de parte, cantidad, nuevo u original reacondicionado, proveedor).
// - slotTorq: torques de pernos críticos (valor y patrón). - slotRepDej: resumen de las medidas «dejado».
// Balanceo, rodamientos, sello, lubricación y giro final son campos del esquema (schema.js, con «when»).
import { getSettings } from '../../storage.js';
import { openSheet, confirmBox, toast, icon } from '../../ui.js';
import { esc, uid, num } from '../../util.js';
import { repStats, medStats, ejeStats, accionCls, PROCESOS, ORIGEN_RPTO, PERNOS_TORQUE, PATRONES, valTxt } from './calc.js';

/** Asegura la forma de d.rep (informes viejos o recién migrados). */
export function repBase(d) {
  if (!d.rep || typeof d.rep !== 'object') d.rep = {};
  const R = d.rep;
  if (!R.trab || typeof R.trab !== 'object') R.trab = {};
  if (!Array.isArray(R.rptos)) R.rptos = [];
  if (!Array.isArray(R.torq)) R.torq = [];
  if (!R.bal || typeof R.bal !== 'object') R.bal = {};
  if (!Array.isArray(R.bal.fotos)) R.bal.fotos = [];
  if (!Array.isArray(R.fotos)) R.fotos = [];
  return R;
}

/** Texto de un repuesto: «Rodamiento 6310-C3 · ×2 · nuevo». */
export const rptoTxt = (r) => [r.desc, r.parte, num(r.cant) !== null && num(r.cant) !== 1 ? `×${r.cant}` : '', r.origen && r.origen.toLowerCase(), r.prov].filter(Boolean).join(' · ');

/** Hoja de un repuesto (i = null: nuevo con valores o0). onSave() redibuja quien la abrió. */
export function hojaRpto(ctx, i, o0 = {}, onSave = () => {}) {
  const R = repBase(ctx.d);
  const st = repStats(ctx.d, getSettings());
  const orig = i === null ? { id: uid(), desc: '', parte: '', cant: '1', origen: 'Nuevo', prov: '', key: '', ...o0 } : R.rptos[i];
  const x = { ...orig };
  const { el: sh, close } = openSheet({
    title: i === null ? 'Repuesto nuevo' : esc(x.desc || 'Repuesto'),
    body: `<div class="grid">
      <div class="fld"><label class="lbl" for="rDesc">Descripción</label><input id="rDesc" type="text" value="${esc(x.desc)}" placeholder="Rodamiento, sello mecánico, anillo…"></div>
      <div class="fld half"><label class="lbl" for="rParte">Código / N° de parte</label><input id="rParte" type="text" value="${esc(x.parte)}" placeholder="6310-C3"></div>
      <div class="fld half"><label class="lbl" for="rCant">Cantidad</label><input id="rCant" type="text" inputmode="decimal" value="${esc(x.cant)}"></div>
      <div class="fld"><span class="lbl" id="rOrigL">Origen</span><div class="seg" role="group" aria-labelledby="rOrigL" data-rorig>${ORIGEN_RPTO.map((o) => `<button type="button" data-v="${esc(o)}" class="${x.origen === o ? 'on' : ''}" aria-pressed="${x.origen === o}">${esc(o)}</button>`).join('')}</div></div>
      <div class="fld"><label class="lbl" for="rProv">Proveedor <small>(opcional)</small></label><input id="rProv" type="text" value="${esc(x.prov)}"></div>
      <div class="fld"><label class="lbl" for="rKey">Trabajo al que corresponde <small>(opcional)</small></label><select id="rKey">
        <option value="">— Ninguno —</option>${st.items.map((it) => `<option value="${esc(it.key)}"${x.key === it.key ? ' selected' : ''}>${esc(it.nombre)} · ${esc(it.acc.toLowerCase())}</option>`).join('')}</select></div>
    </div>`,
    foot: `${i === null ? '' : `<button type="button" class="btn ghost danger-t" data-rdel>${icon.trash} Quitar</button>`}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>`
  });
  sh.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rorig] button');
    if (b) {
      x.origen = b.dataset.v;
      sh.querySelectorAll('[data-rorig] button').forEach((q) => { q.className = q.dataset.v === x.origen ? 'on' : ''; q.setAttribute('aria-pressed', String(q.dataset.v === x.origen)); });
      return;
    }
    if (e.target.closest('[data-rdel]')) {
      if (!(await confirmBox({ title: '¿Quitar este repuesto?', ok: 'Quitar', danger: true }))) return;
      R.rptos.splice(i, 1);
      close('ok');
      ctx.changed('rep.rptos');
      onSave();
      toast('Repuesto quitado');
    }
  });
  sh.querySelector('[data-ok]').onclick = () => {
    const val = (id) => sh.querySelector(id).value.trim();
    x.desc = val('#rDesc');
    if (!x.desc) { toast('Escribe la descripción del repuesto'); sh.querySelector('#rDesc').focus(); return; }
    x.parte = val('#rParte'); x.cant = val('#rCant'); x.prov = val('#rProv'); x.key = sh.querySelector('#rKey').value;
    if (i === null) R.rptos.push(x); else R.rptos[i] = x;
    close('ok');
    ctx.changed('rep.rptos');
    onSave();
    toast('Repuesto guardado');
  };
}

/** N° de parte sugerido para el repuesto de un rodamiento (el de la placa en «Bomba»). */
function parteSugerida(d, nombre) {
  const B = d.bomba || {};
  if (/rodamiento\s+la\b/i.test(nombre)) return B.rodLA || '';
  if (/rodamiento\s+loa\b/i.test(nombre)) return B.rodLOA || '';
  return '';
}

export function slotRep(el, ctx) {
  const d = ctx.d;
  const R = repBase(d);
  let st = null;
  const T = (key) => R.trab[key] || (R.trab[key] = { proc: [], det: '', hecho: false, aprob: '' });

  function card(it, i) {
    const reemp = it.acc === 'Reemplazar';
    return `<div class="dg${it.hecho ? ' ok' : ' pend'}">
      <div class="dg-h"><b>${esc(it.nombre)}</b><span class="pill ${accionCls(it.acc)}">${esc(it.acc)}</span></div>
      ${it.det ? `<p class="help">Diagnóstico: ${esc(it.det)}</p>` : ''}
      ${reemp
        ? `${it.rptos.length ? `<ul class="rp-r">${it.rptos.map((r) => `<li>${esc(rptoTxt(r))}</li>`).join('')}</ul>` : '<p class="help">Sin repuesto cargado.</p>'}
          <button type="button" class="btn ghost sm" data-rrpt="${i}">${icon.plus} Repuesto</button>`
        : `<div class="chips rp" role="group" aria-label="Procesos: ${esc(it.nombre)}">${PROCESOS.map((p) => `<button type="button" class="chip sm${it.proc.includes(p) ? ' on' : ''}" aria-pressed="${it.proc.includes(p)}" data-rproc="${i}" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>
          ${it.endz ? `<input type="text" class="dg-det" data-raprob="${i}" value="${esc(it.aprob)}" placeholder="Aprobó el enderezado (cliente)" aria-label="Quién del cliente aprobó el enderezado: ${esc(it.nombre)}"><small class="help">El enderezado solo se hace con aprobación del cliente.</small>` : ''}
          ${it.ejeSold ? `<p class="warn-t">IOGP S-615 (bombas API 610) no admite reparar ejes con soldadura: solo con aprobación escrita del cliente.</p>` : ''}`}
      <input type="text" class="dg-det" data-rdet="${i}" value="${esc(it.rdet)}" placeholder="${esc(reemp ? 'Detalle (opcional): marca, ajuste…' : 'Qué se hizo: Ø final, material, taller…')}" aria-label="Qué se hizo: ${esc(it.nombre)}">
      <label class="chk"><input type="checkbox" data-rhecho="${i}" ${it.hecho ? 'checked' : ''}> ${reemp ? 'Instalado' : 'Hecho'}</label>
    </div>`;
  }

  function render() {
    st = repStats(d, getSettings());
    if (!st.n) {
      el.innerHTML = `<p class="help">El Diagnóstico no tiene trabajos de reparar, reemplazar o reacondicionar. Si hay hallazgos, decide primero allí qué se hace con cada componente.</p>
        <button type="button" class="btn ghost sm" data-rgo="diag">Ir al Diagnóstico</button>`;
      return;
    }
    el.innerHTML = `<p class="req-n">${st.n} trabajo${st.n > 1 ? 's' : ''} · ${st.hechos} hecho${st.hechos === 1 ? '' : 's'}${st.sinRpto ? ` · <span class="pill lv1">${st.sinRpto} reemplazo${st.sinRpto > 1 ? 's' : ''} sin repuesto</span>` : ''}</p>
      <div class="dgs">${st.items.map(card).join('')}</div>`;
  }

  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-rdet],[data-raprob]');
    if (!t) return;
    const it = st.items[+(t.dataset.rdet ?? t.dataset.raprob)];
    if (!it) return;
    T(it.key)[t.dataset.rdet !== undefined ? 'det' : 'aprob'] = t.value;
    ctx.changed('rep.trab');
  });
  el.addEventListener('change', (e) => {
    const t = e.target.closest('[data-rhecho]');
    if (!t) return;
    const it = st.items[+t.dataset.rhecho];
    T(it.key).hecho = t.checked;
    ctx.changed('rep.trab');
    render();
    const q = el.querySelector(`[data-rhecho="${t.dataset.rhecho}"]`);
    if (q) q.focus();
  });
  el.addEventListener('click', (e) => {
    const g = e.target.closest('[data-rgo]');
    if (g) { ctx.go(g.dataset.rgo); return; }
    const p = e.target.closest('[data-rproc]');
    if (p) {
      const it = st.items[+p.dataset.rproc];
      const t = T(it.key);
      if (!Array.isArray(t.proc)) t.proc = [];
      const j = t.proc.indexOf(p.dataset.v);
      if (j >= 0) t.proc.splice(j, 1); else t.proc.push(p.dataset.v);
      ctx.changed('rep.trab');
      render();
      const b = el.querySelector(`[data-rproc="${p.dataset.rproc}"][data-v="${CSS.escape(p.dataset.v)}"]`);
      if (b) b.focus();
      return;
    }
    const r = e.target.closest('[data-rrpt]');
    if (r) {
      const it = st.items[+r.dataset.rrpt];
      hojaRpto(ctx, null, { desc: it.nombre, parte: parteSugerida(d, it.nombre), key: it.key }, render);
    }
  });

  render();
  return { refresh: (k) => { if (k !== 'rep.trab') render(); } };
}

export function slotRptos(el, ctx) {
  const d = ctx.d;
  const R = repBase(d);
  function render() {
    const st = repStats(d, getSettings());
    const nom = new Map(st.items.map((it) => [it.key, it.nombre]));
    el.innerHTML = `
      ${R.rptos.length ? `<div class="comps">${R.rptos.map((r, i) => `<button type="button" class="li comp" data-rp="${i}">
        <span class="tx"><b>${esc(r.desc || 'Repuesto')}${num(r.cant) !== null ? ` ×${esc(r.cant)}` : ''}</b>${esc([r.parte, r.prov, nom.get(r.key) && 'para ' + nom.get(r.key)].filter(Boolean).join(' · ') || 'Sin N° de parte')}</span>
        <span class="pill ${r.origen === 'Nuevo' ? 'lv0' : r.origen ? 'lv1' : ''}">${esc(r.origen || '—')}</span></button>`).join('')}</div>`
        : '<p class="help">Repuestos usados: descripción, código o N° de parte, cantidad, nuevo u original reacondicionado y proveedor. Los de un reemplazo también se cargan desde su tarjeta.</p>'}
      <button type="button" class="btn ghost sm" data-radd>${icon.plus} Agregar repuesto</button>`;
  }
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-radd]')) { hojaRpto(ctx, null, {}, render); return; }
    const b = e.target.closest('[data-rp]');
    if (b) hojaRpto(ctx, +b.dataset.rp, {}, render);
  });
  render();
  return { refresh: (k) => { if (k !== 'rep.trab' && k !== 'rep.torq') render(); } };
}

export function slotTorq(el, ctx) {
  const d = ctx.d;
  const R = repBase(d);
  function render() {
    const u = R.torqU || 'N·m';
    const usados = new Set(R.torq.map((t) => String(t.perno || '').trim().toLowerCase()));
    el.innerHTML = `
      ${R.torq.length ? `<div class="tq">${R.torq.map((t, i) => `<div class="tq-r">
        <input type="text" data-tq="${i}" data-f="perno" value="${esc(t.perno || '')}" placeholder="Perno" aria-label="Perno ${i + 1}">
        <button type="button" class="icon-btn danger" data-tqdel="${i}" aria-label="Quitar el torque de ${esc(t.perno || 'perno ' + (i + 1))}">${icon.trash}</button>
        <div class="inp-unit"><input type="text" inputmode="decimal" data-tq="${i}" data-f="valor" value="${esc(t.valor || '')}" aria-label="Torque: ${esc(t.perno || 'perno ' + (i + 1))}"><span class="unit">${esc(u)}</span></div>
        <div class="seg" role="group" aria-label="Patrón de apriete: ${esc(t.perno || 'perno ' + (i + 1))}">${PATRONES.map((p) => `<button type="button" data-tqp="${i}" data-v="${esc(p)}" class="${t.patron === p ? 'on' : ''}" aria-pressed="${t.patron === p}">${esc(p)}</button>`).join('')}</div>
      </div>`).join('')}</div>` : ''}
      <div class="chips" role="group" aria-label="Agregar torque">${PERNOS_TORQUE.filter((p) => !usados.has(p.toLowerCase())).map((p) => `<button type="button" class="chip sm" data-tqadd="${esc(p)}">${icon.plus} ${esc(p)}</button>`).join('')}
        <button type="button" class="chip sm" data-tqadd="">${icon.plus} Otro perno</button></div>`;
  }
  el.addEventListener('input', (e) => {
    const t = e.target.closest('[data-tq]');
    if (!t) return;
    R.torq[+t.dataset.tq][t.dataset.f] = t.value;
    ctx.changed('rep.torq');
  });
  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-tqadd]');
    if (a) {
      R.torq.push({ id: uid(), perno: a.dataset.tqadd, valor: '', patron: a.dataset.tqadd === 'Tuerca del impulsor' ? '' : 'Cruz' });
      ctx.changed('rep.torq');
      render();
      const inp = el.querySelector(`[data-tq="${R.torq.length - 1}"][data-f="${a.dataset.tqadd ? 'valor' : 'perno'}"]`);
      if (inp) inp.focus();
      return;
    }
    const p = e.target.closest('[data-tqp]');
    if (p) {
      const t = R.torq[+p.dataset.tqp];
      t.patron = t.patron === p.dataset.v ? '' : p.dataset.v;
      ctx.changed('rep.torq');
      render();
      const b = el.querySelector(`[data-tqp="${p.dataset.tqp}"][data-v="${CSS.escape(p.dataset.v)}"]`);
      if (b) b.focus();
      return;
    }
    const x = e.target.closest('[data-tqdel]');
    if (x) {
      const t = R.torq[+x.dataset.tqdel];
      if ((t.perno || t.valor) && !(await confirmBox({ title: '¿Quitar este torque?', ok: 'Quitar', danger: true }))) return;
      R.torq.splice(+x.dataset.tqdel, 1);
      ctx.changed('rep.torq');
      render();
    }
  });
  render();
  return { refresh: (k) => { if (k === 'rep.torqU') render(); } };
}

/** Resumen de las medidas «dejado» (se anotan en Mediciones y en Eje): cuántas hay, cuáles faltan y cuáles quedan fuera. */
export function slotRepDej(el, ctx) {
  const d = ctx.d;
  function render() {
    const s = getSettings();
    const m = medStats(d, s);
    const e = ejeStats(d, s);
    const falta = m.rows.filter((r) => r.enc.v !== null && r.dej.v === null);
    const fuera = m.rows.filter((r) => r.rDej === false);
    const eDej = e.rows.filter((r) => r.st.tirDej !== null).length;
    const eOut = e.rows.filter((r) => r.st.outDej).length;
    el.innerHTML = `
      <p class="req-n">Mediciones: ${m.nDej} con dejado${fuera.length ? ` <span class="pill lv2">${fuera.length} fuera de criterio</span>` : m.nDej ? ' <span class="pill lv0">todas dentro</span>' : ''}</p>
      <p class="req-n">Eje: ${eDej} de ${e.n} estación${e.n === 1 ? '' : 'es'} con TIR dejado${eOut ? ` <span class="pill lv2">${eOut} fuera</span>` : ''}</p>
      ${fuera.length ? `<ul class="rd-l">${fuera.map((r) => `<li><b>${esc(r.m.label)}</b> dejado ${esc(valTxt(r.dej.v, r.m, s, { ambas: false }))}</li>`).join('')}</ul>` : ''}
      ${falta.length ? `<p class="help">Medidas encontradas sin «dejado»: ${esc(falta.map((r) => r.m.label).join(', '))}.</p>` : ''}
      <p class="help">Holguras de anillos y bujes, juego axial final, TIR en sello y acople, holgura frontal y ajustes de rodamientos se anotan en la columna «Dejado».</p>
      <div class="rd-b"><button type="button" class="btn ghost sm" data-rgo="mediciones">Ir a Mediciones</button><button type="button" class="btn ghost sm" data-rgo="eje">Ir a Eje</button></div>`;
  }
  el.addEventListener('click', (e) => {
    const g = e.target.closest('[data-rgo]');
    if (g) ctx.go(g.dataset.rgo);
  });
  render();
  return { refresh: () => render() };
}
