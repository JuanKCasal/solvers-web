// Paso «Equipo» común a todos los formularios (estándar §3): personas e instrumentos de los catálogos de
// Ajustes generales. Cada formulario pasa sus roles, tipos de instrumento y opciones:
//   verificar: RegExp del tipo de instrumento que lleva «Verificado con bloque patrón» (Acueducto: medidor UT)
//   calMeses: meses de validez de la calibración; si pasó, se AVISA (no se bloquea) — pregunta abierta en Bombas.
import { getSettings, saveSettings } from './storage.js';
import { icon, toast, openSheet } from './ui.js';
import { personaSheet, instrumentoSheet, initials, ROLES, TIPOS_INSTR } from './shared.js';
import { esc, fechaVE } from './util.js';

/** Meses desde la calibración (null si no hay fecha). */
export function mesesDesde(iso, hoy = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return null;
  return (hoy.getFullYear() - +m[1]) * 12 + (hoy.getMonth() + 1 - +m[2]) + (hoy.getDate() - +m[3]) / 31;
}
/** true si la calibración venció (más de calMeses meses). */
export const calVencida = (x, calMeses) => !!calMeses && (mesesDesde(x.calibracion) ?? 0) > calMeses;

/** Fecha de vencimiento «10-06-2027» de una calibración. */
export function venceTxt(iso, calMeses) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m || !calMeses) return '';
  const d = new Date(+m[1], +m[2] - 1 + calMeses, +m[3]);
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

export function slotEquipo(el, ctx, opts = {}) {
  const roles = opts.roles || ROLES;
  const tipos = opts.tipos || TIPOS_INSTR;
  const d = ctx.d;
  if (!Array.isArray(d.participantes)) d.participantes = [];
  if (!Array.isArray(d.instrumentos)) d.instrumentos = [];
  const calMeses = () => (typeof opts.calMeses === 'function' ? opts.calMeses() : opts.calMeses) || 0;

  function render() {
    const cm = calMeses();
    const per = d.participantes.map((p, i) => `
      <div class="per">
        <span class="av">${esc(initials(p.nombre))}</span>
        <span class="tx"><b>${esc(p.nombre)}</b><small>${esc(p.cedula || 'Sin cédula')}</small></span>
        <select data-prol="${i}" aria-label="Rol de ${esc(p.nombre)}">
          <option value="">Rol…</option>
          ${[...new Set([...roles, p.rol].filter(Boolean))].map((r) => `<option ${p.rol === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
        </select>
        <button type="button" class="icon-btn" data-pquitar="${i}" aria-label="Quitar a ${esc(p.nombre)} del equipo">${icon.x}</button>
      </div>`).join('');
    const ins = d.instrumentos.map((x, i) => {
      const venc = calVencida(x, cm);
      const vence = venceTxt(x.calibracion, cm);
      return `
      <div class="inst">
        <span class="fic sm">${icon.gauge}</span>
        <span class="tx"><b>${esc(x.tipo)}</b><small>${esc([x.modelo, x.serie && 'Serie ' + x.serie, x.calibracion && 'Calibr. ' + fechaVE(x.calibracion), vence && !venc && 'vence ' + vence].filter(Boolean).join(' · ') || '—')}</small>
          ${venc ? `<small class="warn-t">${icon.warn} Calibración vencida (${esc(vence)}): se avisa, no se bloquea</small>` : ''}
          ${opts.verificar && opts.verificar.test(x.tipo) ? `<label class="chk"><input type="checkbox" data-iver="${i}" ${x.verificado ? 'checked' : ''}> Verificado con bloque patrón al iniciar</label>` : ''}</span>
        <button type="button" class="icon-btn" data-iquitar="${i}" aria-label="Quitar ${esc(x.tipo)}">${icon.x}</button>
      </div>`;
    }).join('');
    el.innerHTML = `
      <h3 class="sub">${esc(opts.titPer || 'Participantes')} <span class="pill az">${d.participantes.length}</span></h3>
      ${per || `<p class="help">${esc(opts.ayudaPer || 'Agrega a las personas del equipo.')}</p>`}
      <div class="row2">
        <button type="button" class="btn ghost sm" data-pagregar>${icon.users} De la lista</button>
        <button type="button" class="btn dash sm" data-pnueva>${icon.plus} Persona nueva</button>
      </div>
      <h3 class="sub">Instrumentos <span class="pill az">${d.instrumentos.length}</span></h3>
      ${ins || `<p class="help">${esc(opts.ayudaIns || 'Instrumentos con serie y calibración.')}</p>`}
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
  const addIns = (x) => d.instrumentos.push({ iid: x.id, tipo: x.tipo, modelo: x.modelo, serie: x.serie, calibracion: x.calibracion, verificado: false });

  el.addEventListener('click', (e) => {
    const t = e.target;
    const s = getSettings();
    if (t.closest('[data-pagregar]')) {
      const ya = new Set(d.participantes.map((p) => p.pid));
      elegir({
        title: 'Agregar personas', items: s.personas.filter((p) => !ya.has(p.id)),
        label: (p) => p.nombre, sub: (p) => [p.cedula, p.rol].filter(Boolean).join(' · '),
        empty: 'No hay más personas guardadas. Usa «Persona nueva».',
        onPick: (arr) => { arr.forEach((p) => d.participantes.push({ pid: p.id, nombre: p.nombre, cedula: p.cedula, rol: p.rol })); render(); ctx.changed('participantes'); }
      });
    } else if (t.closest('[data-pnueva]')) {
      personaSheet(null, s, (p) => { saveSettings(s); d.participantes.push({ pid: p.id, nombre: p.nombre, cedula: p.cedula, rol: p.rol }); render(); ctx.changed('participantes'); }, { allowDelete: false, roles });
    } else if (t.closest('[data-pquitar]')) {
      d.participantes.splice(+t.closest('[data-pquitar]').dataset.pquitar, 1); render(); ctx.changed('participantes');
    } else if (t.closest('[data-iagregar]')) {
      const ya = new Set(d.instrumentos.map((x) => x.iid));
      elegir({
        title: 'Agregar instrumentos', items: s.instrumentos.filter((x) => !ya.has(x.id)),
        label: (x) => x.tipo, sub: (x) => [x.modelo, x.serie && 'Serie ' + x.serie, calVencida(x, calMeses()) && 'calibración vencida'].filter(Boolean).join(' · '),
        empty: 'No hay más instrumentos guardados. Usa «Instrumento nuevo».',
        onPick: (arr) => { arr.forEach(addIns); render(); ctx.changed('instrumentos'); }
      });
    } else if (t.closest('[data-inuevo]')) {
      instrumentoSheet(null, s, (x) => { saveSettings(s); addIns(x); render(); ctx.changed('instrumentos'); }, { tipos });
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
