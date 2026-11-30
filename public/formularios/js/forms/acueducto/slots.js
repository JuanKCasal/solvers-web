// Inspección Acueducto · partes especiales del editor: equipo, GPS, fotos del manhole,
// reparto de equipos, plan del recorrido, lista de registros y resumen de cierre.
import { getSettings, saveSettings } from '../../storage.js';
import { pickFotos, delFoto, paintThumbs, viewFoto } from '../../photos.js';
import { icon, toast, confirmBox, openSheet } from '../../ui.js';
import { personaSheet, instrumentoSheet, initials, ROLES } from '../../shared.js';
import { esc, num, fmt, fmtPK, nowHM, durTxt } from '../../util.js';
import { planEstimado, progreso, informeStats, regStats, lvCls, sortedRegs, nextPk, nominal, umbrales, hm, abscisaFn } from './calc.js';
import { perfilSVG } from './svg.js';
import { abrirRegistro } from './registro.js';

/* ---------------------------- Equipo: personas e instrumentos ---------------------------- */

export function slotEquipo(el, ctx) {
  const d = ctx.d;
  if (!Array.isArray(d.participantes)) d.participantes = [];
  if (!Array.isArray(d.instrumentos)) d.instrumentos = [];

  function render() {
    const per = d.participantes.map((p, i) => `
      <div class="per">
        <span class="av">${esc(initials(p.nombre))}</span>
        <span class="tx"><b>${esc(p.nombre)}</b><small>${esc(p.cedula || 'Sin cédula')}</small></span>
        <select data-prol="${i}" aria-label="Rol de ${esc(p.nombre)}">
          <option value="">Rol…</option>
          ${[...new Set([...ROLES, p.rol].filter(Boolean))].map((r) => `<option ${p.rol === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
        </select>
        <button type="button" class="icon-btn" data-pquitar="${i}" aria-label="Quitar a ${esc(p.nombre)} del equipo">${icon.x}</button>
      </div>`).join('');
    const ins = d.instrumentos.map((x, i) => `
      <div class="inst">
        <span class="fic sm">${icon.gauge}</span>
        <span class="tx"><b>${esc(x.tipo)}</b><small>${esc([x.modelo, x.serie && 'Serie ' + x.serie, x.calibracion && 'Calibr. ' + x.calibracion.split('-').reverse().join('-')].filter(Boolean).join(' · ') || '—')}</small>
          ${/UT|espesor/i.test(x.tipo) ? `<label class="chk"><input type="checkbox" data-iver="${i}" ${x.verificado ? 'checked' : ''}> Verificado con bloque patrón al iniciar</label>` : ''}</span>
        <button type="button" class="icon-btn" data-iquitar="${i}" aria-label="Quitar ${esc(x.tipo)}">${icon.x}</button>
      </div>`).join('');
    el.innerHTML = `
      <h3 class="sub">Participantes <span class="pill az">${d.participantes.length}</span></h3>
      ${per || '<p class="help">Agrega a las personas que entran al tubo y a las que quedan afuera.</p>'}
      <div class="row2">
        <button type="button" class="btn ghost sm" data-pagregar>${icon.users} De la lista</button>
        <button type="button" class="btn dash sm" data-pnueva>${icon.plus} Persona nueva</button>
      </div>
      <h3 class="sub">Instrumentos <span class="pill az">${d.instrumentos.length}</span></h3>
      ${ins || '<p class="help">Medidor UT (serie y calibración), odómetro, cámara…</p>'}
      <div class="row2">
        <button type="button" class="btn ghost sm" data-iagregar>${icon.tool} De la lista</button>
        <button type="button" class="btn dash sm" data-inuevo>${icon.plus} Instrumento nuevo</button>
      </div>`;
  }

  function elegir({ title, items, label, sub, onPick, empty }) {
    if (!items.length) { toast(empty, 3000); return; }
    const sel = new Set();
    const { el: sh, close } = openSheet({
      title,
      body: `<div class="pick">${items.map((x, i) => `<label class="pick-i"><input type="checkbox" value="${i}"><span><b>${esc(label(x))}</b><small>${esc(sub(x))}</small></span></label>`).join('')}</div>`,
      foot: '<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Agregar</button>'
    });
    sh.addEventListener('change', (e) => { if (e.target.checked) sel.add(+e.target.value); else sel.delete(+e.target.value); });
    sh.querySelector('[data-ok]').onclick = () => { onPick([...sel].map((i) => items[i])); close('ok'); };
  }

  el.addEventListener('click', (e) => {
    const t = e.target;
    const s = getSettings();
    if (t.closest('[data-pagregar]')) {
      const ya = new Set(d.participantes.map((p) => p.pid));
      elegir({
        title: 'Agregar participantes', items: s.personas.filter((p) => !ya.has(p.id)),
        label: (p) => p.nombre, sub: (p) => [p.cedula, p.rol].filter(Boolean).join(' · '),
        empty: 'No hay más personas guardadas. Usa «Persona nueva».',
        onPick: (arr) => { arr.forEach((p) => d.participantes.push({ pid: p.id, nombre: p.nombre, cedula: p.cedula, rol: p.rol })); render(); ctx.changed('participantes'); }
      });
    } else if (t.closest('[data-pnueva]')) {
      personaSheet(null, s, (p) => { saveSettings(s); d.participantes.push({ pid: p.id, nombre: p.nombre, cedula: p.cedula, rol: p.rol }); render(); ctx.changed('participantes'); }, { allowDelete: false });
    } else if (t.closest('[data-pquitar]')) {
      d.participantes.splice(+t.closest('[data-pquitar]').dataset.pquitar, 1); render(); ctx.changed('participantes');
    } else if (t.closest('[data-iagregar]')) {
      const ya = new Set(d.instrumentos.map((x) => x.iid));
      elegir({
        title: 'Agregar instrumentos', items: s.instrumentos.filter((x) => !ya.has(x.id)),
        label: (x) => x.tipo, sub: (x) => [x.modelo, x.serie && 'Serie ' + x.serie].filter(Boolean).join(' · '),
        empty: 'No hay más instrumentos guardados. Usa «Instrumento nuevo».',
        onPick: (arr) => { arr.forEach((x) => d.instrumentos.push({ iid: x.id, tipo: x.tipo, modelo: x.modelo, serie: x.serie, calibracion: x.calibracion, verificado: false })); render(); ctx.changed('instrumentos'); }
      });
    } else if (t.closest('[data-inuevo]')) {
      instrumentoSheet(null, s, (x) => { saveSettings(s); d.instrumentos.push({ iid: x.id, tipo: x.tipo, modelo: x.modelo, serie: x.serie, calibracion: x.calibracion, verificado: false }); render(); ctx.changed('instrumentos'); });
    } else if (t.closest('[data-iquitar]')) {
      d.instrumentos.splice(+t.closest('[data-iquitar]').dataset.iquitar, 1); render(); ctx.changed('instrumentos');
    }
  });
  el.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.prol !== undefined) { d.participantes[+t.dataset.prol].rol = t.value; ctx.changed('participantes'); }
    if (t.dataset.iver !== undefined) { d.instrumentos[+t.dataset.iver].verificado = t.checked; ctx.changed('instrumentos'); }
  });
  render();
  return {};
}

/* ---------------------------- GPS ---------------------------- */

export function slotGps(el, ctx) {
  const d = ctx.d;
  let busy = false;
  function render() {
    const g = d.gps;
    el.innerHTML = `
      <div class="fld"><span class="lbl">Coordenadas</span>
        <div class="gps">
          ${g ? `<div class="coord"><b>${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}</b><small>Precisión ±${Math.round(g.acc)} m · ${esc(g.hora)}${g.alt !== null && g.alt !== undefined ? ` · altitud ${Math.round(g.alt)} m` : ''}</small></div>` : '<div class="coord"><small>Sin coordenadas. Tómalas arriba, con señal, antes de bajar.</small></div>'}
          <div class="row2">
            <button type="button" class="btn ${g ? 'ghost' : 'primary'} sm" data-gps>${icon.gps} ${busy ? 'Buscando…' : g ? 'Volver a tomar' : 'Tomar GPS'}</button>
            ${g ? `<a class="btn ghost sm" href="https://www.google.com/maps/search/?api=1&query=${g.lat},${g.lon}" target="_blank" rel="noopener">${icon.map} Ver en Maps</a>` : ''}
          </div>
        </div>
      </div>`;
  }
  el.addEventListener('click', (e) => {
    if (!e.target.closest('[data-gps]') || busy) return;
    if (!navigator.geolocation) { toast('Este teléfono no permite leer el GPS'); return; }
    busy = true;
    render();
    navigator.geolocation.getCurrentPosition((p) => {
      busy = false;
      d.gps = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, hora: nowHM() };
      render();
      ctx.changed('gps');
      toast(`GPS tomado (±${Math.round(p.coords.accuracy)} m)`);
    }, (err) => {
      busy = false;
      render();
      toast(err.code === 1 ? 'Permiso de ubicación negado' : 'No se pudo leer el GPS; intenta al aire libre', 3500);
    }, { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 });
  });
  render();
  return {};
}

/* ---------------------------- Fotos del manhole ---------------------------- */

export function slotFotosMh(el, ctx) {
  const d = ctx.d;
  if (!Array.isArray(d.fotosMh)) d.fotosMh = [];
  const TIPO = { manhole: 'Manhole', mapa: 'Captura de Maps' };
  async function render() {
    el.innerHTML = `
      <div class="fld"><span class="lbl">Fotos</span>
        <div class="phs">${d.fotosMh.map((f) => `<div class="thw"><button type="button" class="th" data-thumb="${esc(f.id)}" data-fview="${esc(f.id)}"><em>${esc(TIPO[f.tipo] || 'Foto')}</em></button><button type="button" class="icon-btn danger th-del" data-fdel="${esc(f.id)}" aria-label="Quitar foto">${icon.trash}</button></div>`).join('') || '<p class="help">Foto del manhole con la cámara y captura de Google Maps desde la galería.</p>'}</div>
        <div class="row2">
          <button type="button" class="btn ghost sm" data-fadd="manhole">${icon.camera} Foto del manhole</button>
          <button type="button" class="btn ghost sm" data-fadd="mapa">${icon.map} Captura de Maps</button>
        </div>
      </div>`;
    await paintThumbs(el);
  }
  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-fadd]');
    if (a) {
      const tipo = a.dataset.fadd;
      const fotos = await pickFotos(ctx.rec.id, { camera: tipo === 'manhole' });
      fotos.forEach((f) => d.fotosMh.push({ ...f, tipo }));
      if (fotos.length) { ctx.changed('fotosMh'); render(); }
      return;
    }
    const v = e.target.closest('[data-fview]');
    if (v) { viewFoto(v.dataset.fview); return; }
    const del = e.target.closest('[data-fdel]');
    if (del && await confirmBox({ title: '¿Quitar esta foto?', ok: 'Quitar', danger: true })) {
      d.fotosMh = d.fotosMh.filter((f) => f.id !== del.dataset.fdel);
      await delFoto(del.dataset.fdel).catch(() => null);
      ctx.changed('fotosMh');
      render();
    }
  });
  render();
  return {};
}

/* ---------------------------- Reparto (sugerencia) ---------------------------- */

export function slotReparto(el, ctx) {
  const d = ctx.d;
  function render(s = getSettings()) {
    const rep = (s.forms.acueducto.reparto || []).filter((x) => x.equipo && x.equipo === d.equipo);
    if (!rep.length) { el.innerHTML = ''; return; }
    const ya = (x) => d.mh === x.entrada && d.hacia === x.hacia && num(d.meta) === num(x.metros);
    el.innerHTML = `<div class="tip az"><p><strong>Reparto de ${esc(d.equipo)}:</strong></p>${rep.map((x, i) => `
      <div class="rep"><span>Entra por <b>${esc(x.entrada)}</b> hacia <b>${esc(x.hacia)}</b>, ${esc(x.metros)} m</span>
      ${ya(x) ? `<span class="pill ok">${icon.check} Aplicado</span>` : `<button type="button" class="btn ghost sm" data-rep="${i}">Aplicar</button>`}</div>`).join('')}
      <p class="help">Valores aproximados de Ajustes; se pueden cambiar abajo.</p></div>`;
    el._rep = rep;
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rep]');
    if (!b) return;
    const x = el._rep[+b.dataset.rep];
    d.mh = x.entrada;
    d.hacia = x.hacia;
    d.meta = String(num(x.metros) ?? x.metros);
    ctx.changed('reparto');
    ctx.reload();
  });
  render();
  return { refresh: (k, s) => { if (!k || ['equipo', 'mh', 'hacia', 'meta'].includes(k)) render(s); } };
}

/* ---------------------------- Plan del recorrido (antes de entrar) ---------------------------- */

export function slotPlan(el, ctx) {
  const d = ctx.d;
  function render(s = getSettings()) {
    const p = planEstimado(d, s);
    const plan = p ? `
      <div class="plan">
        <div class="ph1">Estimado para ${esc(fmt(p.meta, 1))} m</div>
        <div class="pr"><span>Registros previstos</span><b>${p.n}</b></div>
        <div class="pr sm"><span>${esc(p.rango)}</span></div>
        <div class="pr"><span>En registros (${p.n} × ${esc(fmt(p.minReg, 1))} min)</span><b>${durTxt(p.tReg)}</b></div>
        <div class="pr"><span>Caminar ida y vuelta (${esc(fmt(2 * p.meta, 0))} m a ${esc(fmt(p.vel, 1))} m/min)</span><b>${durTxt(p.walk)}</b></div>
        <div class="pr tot"><span>Total dentro del tubo</span><b>≈ ${durTxt(p.total)}</b></div>
        <div class="pr ${p.okLimite === false ? 'bad' : 'ok'}"><span>${p.entradaReal ? 'Entrada' : 'Si entran ahora'} ${hm(p.entrada)} → salida estimada</span><b>${hm(p.salida)}${p.okLimite === true ? ' ✓' : p.okLimite === false ? ' ⚠' : ''}</b></div>
        ${p.okLimite === false ? `<div class="pr bad sm"><span>Pasa la hora límite (${hm(p.limite)}). Considera subir el paso o bajar la meta.</span></div>` : ''}
      </div>
      <p class="help">${esc(fmt(p.minReg, 1))} min por registro y ${esc(fmt(p.vel, 1))} m/min son supuestos de Ajustes. Dentro del tubo se recalcula con el ritmo real.</p>`
      : '<p class="help">Indica la meta y el paso para ver el estimado.</p>';
    const btn = d.entrada
      ? `<div class="tip ok"><p>${icon.enter} Dentro del tubo desde las <b>${esc(d.entrada)}</b>.</p><button type="button" class="btn primary sm" data-goreg>Ir a registros</button></div>`
      : `<button type="button" class="btn primary big full" data-entrar>${icon.enter} Entrar al tubo · marcar ${nowHM()}</button><p class="help center">Guarda la hora de entrada y abre el primer registro en ${fmtPK(0)}.</p>`;
    el.innerHTML = plan + btn;
  }
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-entrar]')) entrar(ctx);
    if (e.target.closest('[data-goreg]')) ctx.go('registros');
  });
  render();
  let tick = setInterval(() => { if (!d.entrada) render(); }, 30000);
  return {
    refresh: (k, s) => { if (!k || ['meta', 'paso', 'horaLimite', 'entrada'].includes(k)) render(s); },
    destroy: () => clearInterval(tick)
  };
}

export function entrar(ctx) {
  const d = ctx.d;
  if (!d.entrada) d.entrada = nowHM();
  if (!d.mh || !d.hacia) toast('Ojo: falta indicar el manhole o hacia dónde avanza', 3000);
  ctx.flush();
  abrirRegistro(ctx.form, ctx.rec, (d.registros || []).length ? nextPk(d, getSettings()) : 0);
}

/* ---------------------------- Registros (dentro del tubo) ---------------------------- */

export function slotRegistros(el, ctx) {
  const d = ctx.d;
  function render(s = getSettings()) {
    const regs = sortedRegs(d);
    const pr = progreso(d, s);
    const { am, ro } = umbrales(s);
    const meta = num(d.meta);
    let prog = '';
    if (pr) {
      const bad = pr.limite !== null && pr.limite !== undefined && pr.salidaEst > pr.limite;
      prog = `
        <div class="prog">
          <div class="pg-h"><span>Avance <b>${fmtPK(pr.last)}</b>${meta ? ` de ${fmtPK(meta)}` : ''}</span><b>${pr.pct !== null ? fmt(pr.pct, 0) + ' %' : ''}</b></div>
          <div class="pg-bar"><i style="width:${pr.pct ?? 0}%"></i></div>
          <div class="pg-g">
            <div>Registros<b>${pr.k}${pr.previstos ? ` de ${pr.previstos}` : ''}</b></div>
            <div>Ritmo${pr.ritmoReal ? ' real' : ' (supuesto)'}<b>${fmt(pr.ritmo, 0)} min/reg.</b></div>
            <div>Salida estimada<b class="${bad ? 'r' : ''}">${pr.salidaEst !== undefined ? hm(pr.salidaEst) : '–'}</b></div>
          </div>
          ${bad ? `<div class="pg-w">${icon.warn} Pasa la hora límite (${hm(pr.limite)}). A este ritmo llegan hasta ≈ ${fmtPK(pr.alcance)}.${pr.pasoSugerido ? ` Opción: subir el paso a ${pr.pasoSugerido} m.` : ''}</div>` : ''}
        </div>`;
    } else if (!d.entrada) {
      prog = `<div class="tip"><p>Aún no se marca la entrada al tubo.</p><button type="button" class="btn primary sm" data-entrar>${icon.enter} Entrar al tubo</button></div>`;
    }
    const pts = regs.map((r) => { const st = regStats(r, d, s); return { x: num(r.pk), y: st.min, lv: st.lv }; });
    const xMax = Math.max(meta || 0, ...pts.map((p) => p.x || 0), 10);
    const perfil = regs.length ? `<div class="prof"><div class="h">Espesor mínimo por progresiva <small>mm${meta ? ' · meta ' + fmtPK(meta) : ''}</small></div>${perfilSVG([{ pts }], { xMin: 0, xMax, paso: num(d.paso), yMax: nominal(d, s), nom: nominal(d, s), am, ro })}</div>` : '';
    const nom = nominal(d, s);
    const list = [...regs].reverse().map((r) => {
      const st = regStats(r, d, s);
      const ic = [
        st.fotos && `📷 ${st.fotos}`,
        st.def && `⚠ ${st.def} defecto${st.def > 1 ? 's' : ''}`,
        st.boq && `◎ ${st.boq} boquilla${st.boq > 1 ? 's' : ''}`,
        st.sl && `${st.sl} sin lect.`,
        r.video && `🎥 ${r.video}`
      ].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('');
      return `<a class="reg ${lvCls(st.lv)}" href="#/f/${ctx.form.id}/${encodeURIComponent(ctx.rec.id)}/r/${encodeURIComponent(r.id)}">
        <span class="bar-l"></span>
        <span class="m"><span class="pk">${fmtPK(num(r.pk))}<small>${esc(r.hora || '')} · ${r.motivo === 'hallazgo' ? 'Hallazgo' : 'Rutina'}</small></span>
        <span class="mn">${st.min !== null ? `Mín <b>${fmt(st.min, 2)} mm</b>${nom ? ` (${fmt(st.pct, 0)} %)` : ''}${st.minAng !== null ? ` a ${st.minAng}°` : ''}` : `<i>Sin lecturas (${st.n}/8)</i>`}</span>
        ${ic ? `<span class="ic">${ic}</span>` : ''}</span>
        <span class="go">${icon.next}</span></a>`;
    }).join('');
    el.innerHTML = `${prog}${perfil}
      <h3 class="sub">${regs.length} registro${regs.length === 1 ? '' : 's'} ${regs.length ? '<span class="help inl">más reciente arriba</span>' : ''}</h3>
      ${list || '<p class="empty">Sin registros todavía.</p>'}`;
  }
  el.addEventListener('click', (e) => { if (e.target.closest('[data-entrar]')) entrar(ctx); });
  render();
  const tick = setInterval(() => render(), 60000);
  return { refresh: (k, s) => render(s), destroy: () => clearInterval(tick) };
}

/* ---------------------------- Cierre: resumen y salidas ---------------------------- */

export function slotResumen(el, ctx, acciones) {
  const d = ctx.d;
  function render(s = getSettings()) {
    const st = informeStats(d, s);
    const ab = abscisaFn(d, s);
    const tipos = Object.entries(st.defTipos).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(' · ');
    el.innerHTML = `
      <div class="kpis">
        <div class="kpi main"><span>Longitud inspeccionada</span><strong>${st.longitud !== null ? fmt(st.longitud, 1) + ' m' : '–'}</strong></div>
        <div class="kpi"><span>Tiempo dentro</span><strong>${st.dentro !== null ? durTxt(st.dentro) : '–'}</strong></div>
        <div class="kpi"><span>Registros</span><strong>${st.n}</strong></div>
        <div class="kpi"><span>Ritmo</span><strong>${st.ritmo !== null ? fmt(st.ritmo, st.ritmo < 10 ? 1 : 0) + ' min/reg.' + (st.ritmoEntreReg ? ' <small>(entre registros)</small>' : '') : '–'}</strong></div>
        <div class="kpi w ${lvCls(st.lv)}"><span>Espesor mínimo</span><strong>${st.min !== null ? `${fmt(st.min, 2)} mm${st.pct !== null ? ` (${fmt(st.pct, 0)} %)` : ''} · PK ${fmtPK(num(st.minReg.r.pk))}${st.minReg.st.minAng !== null ? ` a ${st.minReg.st.minAng}°` : ''}${ab ? ` · abscisa ${fmtPK(ab(num(st.minReg.r.pk)))}` : ''}` : '–'}</strong></div>
        <div class="kpi"><span>Boquillas</span><strong>${st.boq}</strong></div>
        <div class="kpi"><span>Fotos</span><strong>${st.fotos}</strong></div>
        <div class="kpi w"><span>Defectos</span><strong class="sm">${st.def}${tipos ? ' · ' + esc(tipos) : ''}</strong></div>
      </div>
      <div class="actions col">
        <button type="button" class="btn primary big full" data-act="pdf">${icon.pdf} Generar PDF</button>
        <button type="button" class="btn ghost full" data-act="sharepdf">${icon.share} Compartir PDF</button>
        <button type="button" class="btn ghost full" data-act="consol">${icon.layers} Compartir › Para consolidado <small>(sin fotos)</small></button>
        <button type="button" class="btn ghost sm" data-act="json">${icon.download} Respaldo de este informe (con fotos)</button>
      </div>`;
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) acciones(b.dataset.act, b);
  });
  render();
  return { refresh: (k, s) => render(s) };
}

