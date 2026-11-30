// Funciones compartidas por la app y los formularios: alta de informes, respaldo,
// y hojas para personas e instrumentos (listas guardadas en Ajustes).
import { getRecord, saveRecord, getSettings, saveSettings, nextNumber, saveImported, migrateSettings } from './storage.js';
import { putFoto, dataURLToBlob } from './photos.js';
import { icon, toast, confirmBox, openSheet } from './ui.js';
import { uid, esc, grupoMiles, parseCedula, fmtCedula } from './util.js';

export function newRecord(form, base = {}) {
  const s = getSettings();
  const rec = {
    id: uid(),
    form: form.id,
    v: 1,
    created: Date.now(),
    status: 'borrador',
    section: 0,
    data: { ...form.newData(s), numero: nextNumber(form.prefix || 'F'), ...base }
  };
  saveRecord(rec);
  return rec;
}

export const ROLES = ['Supervisor', 'Inspector UT', 'Odómetro', 'Fotos / video', 'Vigía en manhole', 'Ayudante'];

/** Restaura un respaldo completo o un informe individual (con fotos). */
export async function restoreBackup(data) {
  let n = 0;
  let nf = 0;
  for (const [id, f] of Object.entries(data.fotos || {})) {
    try { await putFoto({ id, rec: f.rec, w: f.w, h: f.h, blob: await dataURLToBlob(f.data), created: Date.now() }); nf++; } catch (e) { console.warn('foto', e); }
  }
  for (const r of data.records || []) {
    const ex = getRecord(r.id);
    if (!ex || (r.updated || 0) > (ex.updated || 0)) { saveRecord(r, true); n++; }
  }
  for (const r of data.imported || []) saveImported(r);
  if (data.settings) {
    const cur = getSettings();
    for (const [k, arr] of Object.entries(data.settings.listas || {})) {
      cur.listas[k] = [...new Set([...(cur.listas[k] || []), ...arr])].sort((a, b) => a.localeCompare(b, 'es'));
    }
    const merge = (a, b, key) => { const out = [...a]; for (const x of b || []) if (!out.some((y) => y.id === x.id || (key(y) && key(y) === key(x)))) out.push(x); return out; };
    cur.personas = merge(cur.personas, data.settings.personas, (p) => (p.cedula || p.nombre || '').toLowerCase());
    cur.instrumentos = merge(cur.instrumentos, data.settings.instrumentos, (x) => (x.serie ? x.tipo + x.serie : '').toLowerCase());
    // Ajustes de cada formulario y unidad principal: se toman del respaldo si en este teléfono nunca se guardaron
    // o si los del respaldo son más recientes. Los respaldos viejos (app ≤ 1.1.0) se migran antes.
    const bk = JSON.parse(JSON.stringify(data.settings));
    migrateSettings(bk);
    const gana = (k) => cur.edited[k] === undefined || (bk.edited?.[k] || 0) > cur.edited[k];
    for (const [id, vals] of Object.entries(bk.forms || {})) {
      if (vals && typeof vals === 'object' && gana(id)) {
        cur.forms[id] = { ...(cur.forms[id] || {}), ...vals };
        if (bk.edited?.[id]) cur.edited[id] = bk.edited[id];
      }
    }
    if (bk.unidades && gana('general')) {
      cur.unidades = { ...cur.unidades, ...bk.unidades };
      if (bk.edited?.general) cur.edited.general = bk.edited.general;
    }
    // Contadores: el mayor de los dos, para no repetir números de informe
    for (const [k, n] of Object.entries(bk.contador || {})) cur.contador[k] = Math.max(cur.contador[k] || 0, n || 0);
    saveSettings(cur);
  }
  return { n, nf };
}

/* ---------------------------- Personas e instrumentos (compartidos) ---------------------------- */

export function initials(n) {
  return String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase() || '?';
}

/** Hoja para crear/editar una persona. onSave(persona) */
export function personaSheet(p, s, onSave, { allowDelete = true, roles = ROLES } = {}) {
  const isNew = !p;
  const x = p ? { ...p } : { id: uid(), nombre: '', cedula: '', rol: '' };
  const ced = parseCedula(x.cedula);
  const { el, close } = openSheet({
    title: isNew ? 'Persona nueva' : 'Editar persona',
    body: `
      <div class="grid">
        <div class="fld"><label class="lbl" for="pn">Nombre y apellido</label><input id="pn" type="text" value="${esc(x.nombre)}" autocomplete="off"></div>
        <div class="fld"><label class="lbl" for="pc">Cédula</label>
          <div class="ced"><div class="seg" id="pcl" role="group" aria-label="Nacionalidad">${['V', 'E'].map((l) => `<button type="button" data-v="${l}" class="${ced.pref === l ? 'on' : ''}" aria-pressed="${ced.pref === l}">${l}</button>`).join('')}</div>
          <input id="pc" type="text" inputmode="numeric" value="${esc(grupoMiles(ced.dig))}" placeholder="12.345.678" autocomplete="off" aria-describedby="pch"></div>
          <small class="help" id="pch">Solo los números; los puntos se ponen solos.</small></div>
        <div class="fld"><span class="lbl">Rol habitual</span><div class="chips" id="pr">${[...new Set([...roles, x.rol].filter(Boolean))].map((r) => `<button type="button" class="chip sm${x.rol === r ? ' on' : ''}" data-v="${esc(r)}">${esc(r)}</button>`).join('')}</div></div>
      </div>`,
    foot: `${!isNew && allowDelete ? `<button type="button" class="btn ghost danger-t" data-pdel>${icon.trash}</button>` : ''}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>`
  });
  el.querySelector('#pr').onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    x.rol = x.rol === b.dataset.v ? '' : b.dataset.v;
    el.querySelectorAll('#pr .chip').forEach((c) => c.classList.toggle('on', c.dataset.v === x.rol));
  };
  // cédula: V/E aparte y solo números; los puntos se ponen mientras se escribe
  const pc = el.querySelector('#pc');
  const paintPref = () => el.querySelectorAll('#pcl [data-v]').forEach((b) => { b.classList.toggle('on', b.dataset.v === ced.pref); b.setAttribute('aria-pressed', String(b.dataset.v === ced.pref)); });
  el.querySelector('#pcl').onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (b) { ced.pref = b.dataset.v; paintPref(); }
  };
  pc.addEventListener('input', () => {
    const m = pc.value.toUpperCase().match(/[VE]/); // por si pegan «V-17.823.176»
    if (m) { ced.pref = m[0]; paintPref(); }
    const pos = pc.selectionStart ?? pc.value.length;
    const antes = pc.value.slice(0, pos).replace(/\D/g, '').length;
    const out = grupoMiles(pc.value.replace(/\D/g, '').slice(0, 10));
    pc.value = out;
    let i = 0;
    for (let n = 0; i < out.length && n < antes; i++) if (/\d/.test(out[i])) n++;
    pc.setSelectionRange(i, i);
  });
  el.querySelector('[data-ok]').onclick = () => {
    x.nombre = el.querySelector('#pn').value.trim();
    x.cedula = fmtCedula(pc.value, ced.pref);
    if (!x.nombre) { toast('Escribe el nombre'); return; }
    const i = s.personas.findIndex((q) => q.id === x.id);
    if (i >= 0) s.personas[i] = x; else s.personas.push(x);
    s.personas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    close('ok');
    onSave(x);
  };
  const del = el.querySelector('[data-pdel]');
  if (del) del.onclick = async () => {
    if (!(await confirmBox({ title: '¿Quitar esta persona de la lista?', text: 'Los informes ya hechos la conservan.', ok: 'Quitar', danger: true }))) return;
    s.personas = s.personas.filter((q) => q.id !== x.id);
    close('del');
    onSave(null);
  };
  setTimeout(() => el.querySelector('#pn').focus(), 60);
}

export const TIPOS_INSTR = ['Medidor de espesores UT', 'Odómetro de rueda', 'Cámara de video', 'Detector de gases', 'Cámara fotográfica', 'Linterna / iluminación'];

/** Hoja para crear/editar un instrumento. onSave(instrumento) */
export function instrumentoSheet(x0, s, onSave, { tipos = TIPOS_INSTR } = {}) {
  const isNew = !x0;
  const x = x0 ? { ...x0 } : { id: uid(), tipo: '', modelo: '', serie: '', calibracion: '' };
  const { el, close } = openSheet({
    title: isNew ? 'Instrumento nuevo' : 'Editar instrumento',
    body: `
      <div class="grid">
        <div class="fld"><span class="lbl">Tipo</span><div class="chips" id="it">${tipos.map((t) => `<button type="button" class="chip sm${x.tipo === t ? ' on' : ''}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <input id="itx" type="text" value="${esc(tipos.includes(x.tipo) ? '' : x.tipo)}" placeholder="u otro tipo…"></div>
        <div class="fld half"><label class="lbl" for="im">Marca / modelo</label><input id="im" type="text" value="${esc(x.modelo)}"></div>
        <div class="fld half"><label class="lbl" for="is">Serie</label><input id="is" type="text" value="${esc(x.serie)}"></div>
        <div class="fld"><label class="lbl" for="ic">Fecha de calibración <small>(opcional)</small></label><input id="ic" type="date" value="${esc(x.calibracion)}"></div>
      </div>`,
    foot: `${!isNew ? `<button type="button" class="btn ghost danger-t" data-idel>${icon.trash}</button>` : ''}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>`
  });
  el.querySelector('#it').onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    x.tipo = b.dataset.v;
    el.querySelector('#itx').value = '';
    el.querySelectorAll('#it .chip').forEach((c) => c.classList.toggle('on', c.dataset.v === x.tipo));
  };
  el.querySelector('#itx').oninput = (e) => {
    if (e.target.value.trim()) { x.tipo = e.target.value.trim(); el.querySelectorAll('#it .chip').forEach((c) => c.classList.remove('on')); }
  };
  el.querySelector('[data-ok]').onclick = () => {
    x.modelo = el.querySelector('#im').value.trim();
    x.serie = el.querySelector('#is').value.trim();
    x.calibracion = el.querySelector('#ic').value;
    if (!x.tipo) { toast('Elige el tipo de instrumento'); return; }
    const i = s.instrumentos.findIndex((q) => q.id === x.id);
    if (i >= 0) s.instrumentos[i] = x; else s.instrumentos.push(x);
    close('ok');
    onSave(x);
  };
  const del = el.querySelector('[data-idel]');
  if (del) del.onclick = async () => {
    if (!(await confirmBox({ title: '¿Quitar este instrumento de la lista?', text: 'Los informes ya hechos lo conservan.', ok: 'Quitar', danger: true }))) return;
    s.instrumentos = s.instrumentos.filter((q) => q.id !== x.id);
    close('del');
    onSave(null);
  };
}

