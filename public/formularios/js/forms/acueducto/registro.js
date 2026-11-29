// Inspección Acueducto · pantalla de un registro (una progresiva): espesores con teclado propio,
// fotos con posición, boquillas, defectos, video y observación.
import { getSettings, saveRecord } from '../../storage.js';
import { pickFotos, delFoto, paintThumbs, thumbURL, viewFoto } from '../../photos.js';
import { icon, toast, confirmBox, openSheet, askNumber } from '../../ui.js';
import { esc, num, fmt, fmtPK, debounce, nowHM, uid } from '../../util.js';
import {
  ANG, ANG_LBL, GRID, SL_MOTIVOS, FOTO_POS, fotoPosTxt, BOQ_DIAM, BOQ_TIPO, BOQ_EST, DEF_TIPO, DEF_SEV,
  regStats, nivel, lvCls, nominal, nextPk, sortedRegs, posTxt, abscisaFn
} from './calc.js';
import { dialHTML } from './svg.js';

export function newRegistro(pk) {
  return { id: uid(), pk, hora: nowHM(), motivo: 'rutina', esp: {}, sl: {}, fotos: [], boquillas: [], defectos: [], video: '', obs: '' };
}

/** Abre (o crea) el registro en la progresiva pk y navega a él. */
export function abrirRegistro(form, rec, pk) {
  const d = rec.data;
  if (!Array.isArray(d.registros)) d.registros = [];
  let r = d.registros.find((x) => num(x.pk) === pk);
  if (!r) { r = newRegistro(pk); d.registros.push(r); }
  rec.section = form.sections.findIndex((s) => s.id === 'registros');
  saveRecord(rec);
  location.hash = `#/f/${form.id}/${encodeURIComponent(rec.id)}/r/${encodeURIComponent(r.id)}`;
}

const nextN = (d, k) => Math.max(0, ...(d.registros || []).flatMap((r) => (r[k] || []).map((x) => x.n || 0))) + 1;

export function screenRegistro({ app, rec, form, setCleanup }, rid) {
  const d = rec.data;
  const r = (d.registros || []).find((x) => x.id === rid);
  const back = `#/f/${form.id}/${encodeURIComponent(rec.id)}`;
  if (!r) { toast('No se encontró el registro'); location.hash = back; return; }
  r.esp = r.esp || {};
  r.sl = r.sl || {};
  ['fotos', 'boquillas', 'defectos'].forEach((k) => { if (!Array.isArray(r[k])) r[k] = []; });
  let s = getSettings();
  const dec = Math.max(1, Math.min(2, num(s.acueducto.decimales) || 1));
  let act = ANG.find((a) => (r.esp[a] ?? '') === '' && !r.sl[a]) ?? 0;
  let fresh = true;
  const hacia = d.hacia || 'el avance';

  app.innerHTML = `
    <header class="bar">
      <a class="icon-btn" href="${back}" aria-label="Volver a los registros">${icon.back}</a>
      <div class="bar-t">
        <h1 id="rgTitle"></h1>
        <span class="save-st" id="saveSt">${icon.check} Guardado</span>
      </div>
      <button type="button" class="icon-btn" id="rgDel" aria-label="Eliminar este registro" title="Eliminar registro">${icon.trash}</button>
    </header>
    <main class="editor reg-ed" id="rg">
      <div class="fld">
        <span class="lbl">Progresiva (odómetro)</span>
        <div class="pkbox">
          <button type="button" class="rb" data-pk="-1" aria-label="Restar 1 m">${icon.minus}</button>
          <button type="button" class="big" data-pkw aria-label="Escribir la progresiva"><b id="pkTxt"></b><small id="pkSub"></small></button>
          <button type="button" class="rb" data-pk="1" aria-label="Sumar 1 m">${icon.plus}</button>
        </div>
        <div class="chips center">
          <button type="button" class="chip sm" data-pk="-5">−5</button>
          <button type="button" class="chip sm" data-pk="5">+5</button>
          <button type="button" class="chip sm" data-pkw>Escribir</button>
        </div>
        <p class="help center" id="pkHelp"></p>
      </div>
      <div class="grid mt">
        <div class="fld half"><label class="lbl" for="rgHora">Hora del registro</label><input id="rgHora" type="time" value="${esc(r.hora || '')}"></div>
        <div class="fld half"><span class="lbl">Motivo</span><div class="seg" id="rgMot">
          <button type="button" data-mot="rutina">Rutina</button><button type="button" data-mot="hallazgo">Hallazgo</button></div></div>
      </div>

      <h3 class="sub">Espesores (mm) <span class="help inl">nominal ${esc(fmt(nominal(d, s), 3))}</span></h3>
      <div class="card ut-card">
        <div class="ut" id="ut"></div>
        <div class="dirn"><span>◄ izquierda</span><span>Mirando hacia ${esc(hacia)}</span><span>derecha ►</span></div>
        <div class="kp" id="kp">
          <button type="button" data-kd="7">7</button><button type="button" data-kd="8">8</button><button type="button" data-kd="9">9</button><button type="button" class="f" data-kx="del" aria-label="Borrar">⌫</button>
          <button type="button" data-kd="4">4</button><button type="button" data-kd="5">5</button><button type="button" data-kd="6">6</button><button type="button" class="f sm" data-kx="sl">Sin lect.</button>
          <button type="button" data-kd="1">1</button><button type="button" data-kd="2">2</button><button type="button" data-kd="3">3</button><button type="button" class="f" data-kx="coma" aria-label="Coma decimal">,</button>
          <button type="button" class="f" data-kx="prev" aria-label="Posición anterior">◄</button><button type="button" data-kd="0">0</button><button type="button" class="f" data-kx="next" aria-label="Posición siguiente">►</button><button type="button" class="o" data-kx="next">Sig. ›</button>
        </div>
        <p class="help">Al escribir ${dec === 1 ? 'un decimal' : 'dos decimales'} pasa solo a la siguiente posición (0° → 45° → 90° …).</p>
      </div>

      <h3 class="sub">Fotos <span class="pill az" id="nFotos"></span></h3>
      <div class="phs" id="phs"></div>
      <div class="row2">
        <button type="button" class="btn primary" data-foto="cam">${icon.camera} Tomar foto</button>
        <button type="button" class="btn ghost" data-foto="gal">${icon.image} Galería</button>
      </div>

      <h3 class="sub">Boquillas <span class="pill az" id="nBoq"></span></h3>
      <div id="boqs"></div>
      <button type="button" class="btn dash full sm" id="addBoq">${icon.plus} Agregar boquilla</button>

      <h3 class="sub">Defectos <span class="pill az" id="nDef"></span></h3>
      <div id="defs"></div>
      <button type="button" class="btn dash full sm" id="addDef">${icon.plus} Agregar defecto</button>

      <h3 class="sub">Video y nota</h3>
      <div class="grid">
        <div class="fld"><label class="lbl" for="rgVid">Video de la cámara <small>(nombre o número del archivo)</small></label><input id="rgVid" type="text" value="${esc(r.video || '')}" placeholder="p. ej. GX010023" autocomplete="off"></div>
        <div class="fld"><label class="lbl" for="rgObs">Observación <small>(opcional; se puede dictar)</small></label><textarea id="rgObs" rows="3" placeholder="Escribe o usa el micrófono del teclado…">${esc(r.obs || '')}</textarea></div>
      </div>
    </main>
    <footer class="dock">
      <div class="row2">
        <a class="btn ghost" href="${back}">Listo</a>
        <button type="button" class="btn primary grow" id="rgNext"></button>
      </div>
    </footer>`;

  const $ = (id) => document.getElementById(id);
  const root = $('rg');
  const saveSt = $('saveSt');
  const setSt = (html, cls = '') => { saveSt.innerHTML = html; saveSt.className = 'save-st ' + cls; };
  const persist = debounce(() => {
    const ok = saveRecord(rec);
    if (ok) setSt(`${icon.check} Guardado`);
    else setSt(`${icon.warn} No se pudo guardar`, 'err');
  }, 300);
  const changed = () => { setSt('Guardando…', 'busy'); persist(); };

  /* ---------- progresiva ---------- */
  function renderPk() {
    const pk = num(r.pk) ?? 0;
    $('rgTitle').textContent = `Registro PK ${fmtPK(pk)}`;
    $('pkTxt').textContent = fmtPK(pk);
    const ab = abscisaFn(d, s);
    $('pkSub').textContent = `${fmt(pk, 1)} m desde ${d.mh || 'el manhole'}${ab ? ` · abscisa ${fmtPK(ab(pk))}` : ''}`;
    const regs = sortedRegs(d).filter((x) => x.id !== r.id && (num(x.pk) ?? 0) < pk);
    const prev = regs.length ? regs[regs.length - 1] : null;
    const paso = num(d.paso) ?? num(s.acueducto.paso) ?? 15;
    const np = nextPk(d, s);
    $('pkHelp').textContent = prev
      ? `Registro anterior: ${fmtPK(num(prev.pk))} (${fmt(pk - num(prev.pk), 1)} m antes). Siguiente sugerido: ${fmtPK(np)} (último registro + paso ${fmt(paso, 1)} m).`
      : `Siguiente sugerido: ${fmtPK(np)} (último registro + paso ${fmt(paso, 1)} m).`;
    const dup = (d.registros || []).some((x) => x.id !== r.id && num(x.pk) === pk);
    $('pkHelp').classList.toggle('warn-t', dup);
    if (dup) $('pkHelp').textContent = `Ya hay otro registro en ${fmtPK(pk)}.`;
    $('rgNext').innerHTML = `Siguiente: ${fmtPK(np)} ${icon.next}`;
  }
  function setPk(v) {
    const n = Math.max(0, Math.round(v * 10) / 10);
    r.pk = n;
    renderPk();
    changed();
  }

  /* ---------- espesores ---------- */
  function renderGrid() {
    const st = regStats(r, d, s);
    const nom = nominal(d, s);
    $('ut').innerHTML = GRID.map((a) => {
      if (a === 'ctr') {
        return `<div class="uc ctr ${lvCls(st.lv)}"><span class="a">Mínimo</span><b>${st.min !== null ? esc(fmt(st.min, 2)) : '–'}</b><small>${st.prom !== null ? 'prom. ' + esc(fmt(st.prom, 2)) : ''}</small></div>`;
      }
      const raw = r.esp[a] ?? '';
      const v = num(raw);
      const sl = r.sl[a];
      const cls = ['uc', sl ? 'sl' : lvCls(nivel(v, s)), a === act ? 'act' : ''].join(' ');
      const big = sl ? 'Sin lectura' : raw !== '' ? esc(raw) : '—';
      const small = sl ? esc(String(sl).toLowerCase()) : v !== null && nom ? `${fmt((v / nom) * 100, 0)} %` : '';
      return `<button type="button" class="${cls}" data-ang="${a}" aria-label="${esc(ANG_LBL[a])}: ${sl ? 'sin lectura' : raw || 'vacío'}"><span class="a">${esc(ANG_LBL[a])}</span><b>${big}</b><small>${small}</small></button>`;
    }).join('');
  }
  const idx = (a) => ANG.indexOf(a);
  function move(step) {
    const i = idx(act) + step;
    if (i >= 0 && i < ANG.length) act = ANG[i];
    fresh = true;
    renderGrid();
  }
  function setVal(v) {
    if (v === '') delete r.esp[act]; else r.esp[act] = v;
    if (v !== '') delete r.sl[act];
    renderGrid();
    changed();
  }
  function key(kd, kx) {
    let cur = r.esp[act] ?? '';
    if (kd !== undefined) {
      cur = fresh ? kd : cur + kd;
      fresh = false;
      if (cur.length > 6) return;
      setVal(cur);
      const m = /,(\d+)$/.exec(cur);
      if (m && m[1].length >= dec) setTimeout(() => move(1), 120);
      return;
    }
    if (kx === 'coma') {
      if (fresh) { cur = '0,'; fresh = false; } else if (!cur.includes(',')) cur = (cur || '0') + ',';
      setVal(cur);
    } else if (kx === 'del') {
      if (r.sl[act]) { delete r.sl[act]; renderGrid(); changed(); return; }
      fresh = false;
      setVal(cur.slice(0, -1));
    } else if (kx === 'next') move(1);
    else if (kx === 'prev') move(-1);
    else if (kx === 'sl') sinLectura();
  }
  function sinLectura() {
    const a = act;
    const { el, close } = openSheet({
      title: `Sin lectura en ${ANG_LBL[a]}`,
      body: `<div class="chips">${SL_MOTIVOS.map((m) => `<button type="button" class="chip" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>
        <input type="text" id="slOtro" placeholder="Motivo (si es otro)" hidden>`,
      foot: '<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok hidden>Guardar</button>'
    });
    const done = (m) => {
      r.sl[a] = m;
      delete r.esp[a];
      close('ok');
      act = a;
      changed();
      move(1);
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      if (b.dataset.m === 'Otro') {
        el.querySelector('#slOtro').hidden = false;
        el.querySelector('[data-ok]').hidden = false;
        el.querySelector('#slOtro').focus();
      } else done(b.dataset.m);
    });
    el.querySelector('[data-ok]').onclick = () => done(el.querySelector('#slOtro').value.trim() || 'Otro');
  }

  /* ---------- fotos ---------- */
  const fotoLbl = (f) => [fotoPosTxt(f.pos), f.ref].filter(Boolean).join(' · ') || 'Sin posición';
  async function renderFotos() {
    $('nFotos').textContent = r.fotos.length;
    $('phs').innerHTML = r.fotos.length
      ? r.fotos.map((f, i) => `<button type="button" class="th" data-thumb="${esc(f.id)}" data-fedit="${esc(f.id)}" aria-label="Foto ${i + 1}: ${esc(fotoLbl(f))}"><em>${esc(fotoLbl(f))}</em></button>`).join('')
      : '<p class="help">Sin fotos en este registro.</p>';
    await paintThumbs($('phs'));
  }
  async function addFotos(camera, extra = {}) {
    const nuevas = await pickFotos(rec.id, { camera, multiple: !camera });
    for (const f of nuevas) {
      const x = { ...f, pos: extra.pos ?? '', nota: '', ref: extra.ref || '' };
      r.fotos.push(x);
      changed();
      if (!extra.ref) await fotoSheet(x, true);
    }
    renderFotos();
    return nuevas.length;
  }
  function fotoSheet(f, nueva = false) {
    return new Promise(async (resolve) => {
      const n = r.fotos.indexOf(f) + 1;
      const u = await thumbURL(f.id);
      let pos = f.pos;
      const { el, close } = openSheet({
        title: nueva ? `Foto ${n} · ¿hacia dónde apunta?` : `Foto ${n}${f.ref ? ' · ' + esc(f.ref) : ''}`,
        body: `
          <button type="button" class="th prev" data-view style="background-image:url('${u}')" aria-label="Ver la foto en grande"></button>
          ${dialHTML(typeof pos === 'number' || /^\d+$/.test(pos) ? [pos] : [], 'Mirando hacia ' + hacia, { name: 'fang' })}
          <div class="chips center">${Object.entries(FOTO_POS).map(([k, l]) => `<button type="button" class="chip sm${pos === k ? ' on' : ''}" data-fpos="${k}">${esc(l)}</button>`).join('')}</div>
          <div class="fld"><label class="lbl" for="fNota">Comentario <small>(opcional)</small></label><input id="fNota" type="text" value="${esc(f.nota || '')}" placeholder="p. ej. zona de picaduras"></div>`,
        foot: `<button type="button" class="btn ghost danger-t" data-fdel>${icon.trash} ${nueva ? 'Descartar' : 'Quitar'}</button><button type="button" class="btn primary grow" data-ok>Guardar foto</button>`,
        onClose: () => resolve()
      });
      const paint = () => {
        el.querySelectorAll('[data-fang]').forEach((b) => b.classList.toggle('on', String(pos) === b.dataset.fang));
        el.querySelectorAll('[data-fpos]').forEach((b) => b.classList.toggle('on', pos === b.dataset.fpos));
      };
      el.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-fang]');
        if (a) { pos = String(pos) === a.dataset.fang ? '' : +a.dataset.fang; paint(); return; }
        const p = e.target.closest('[data-fpos]');
        if (p) { pos = pos === p.dataset.fpos ? '' : p.dataset.fpos; paint(); return; }
        if (e.target.closest('[data-view]')) { viewFoto(f.id, fotoLbl({ ...f, pos })); return; }
        if (e.target.closest('[data-ok]')) {
          f.pos = pos;
          f.nota = el.querySelector('#fNota').value.trim();
          changed();
          close('ok');
          renderFotos();
          return;
        }
        if (e.target.closest('[data-fdel]')) {
          if (!nueva && !(await confirmBox({ title: '¿Quitar esta foto?', ok: 'Quitar', danger: true }))) return;
          r.fotos = r.fotos.filter((x) => x.id !== f.id);
          await delFoto(f.id).catch(() => null);
          changed();
          close('del');
          renderFotos();
        }
      });
    });
  }

  /* ---------- boquillas y defectos ---------- */
  const fotosDe = (ref) => r.fotos.filter((f) => f.ref === ref).length;
  function renderListas() {
    $('nBoq').textContent = r.boquillas.length;
    $('nDef').textContent = r.defectos.length;
    $('boqs').innerHTML = r.boquillas.map((b) => `
      <button type="button" class="li" data-bedit="${esc(b.id)}"><span class="ang">${b.pos !== '' && b.pos !== undefined ? esc(b.pos) + '°' : '–'}</span>
      <span class="tx"><b>B-${b.n} · Ø ${esc(b.diam || '?')} · ${esc(b.tipo || 'Sin tipo')}</b>${esc([b.estado, fotosDe('B-' + b.n) && `${fotosDe('B-' + b.n)} foto(s)`].filter(Boolean).join(' · '))}</span></button>`).join('');
    $('defs').innerHTML = r.defectos.map((x) => `
      <button type="button" class="li" data-dedit="${esc(x.id)}"><span class="ang">${icon.warn}</span>
      <span class="tx"><b>D-${x.n} · ${esc(x.tipo || 'Sin tipo')} ${x.sev ? `<span class="sev s${DEF_SEV.indexOf(x.sev) + 1}">${esc(x.sev)}</span>` : ''}</b>${esc([posTxt(x), (x.largo || x.ancho) && `${x.largo || '?'} × ${x.ancho || '?'} m`, x.espMin && `mín ${x.espMin} mm`, fotosDe('D-' + x.n) && `${fotosDe('D-' + x.n)} foto(s)`].filter(Boolean).join(' · '))}</span></button>`).join('');
  }

  function chipsHTML(id, opts, cur, otro = false) {
    const known = opts.includes(cur);
    return `<div class="chips" data-grp="${id}">${opts.map((o) => `<button type="button" class="chip sm${cur === o ? ' on' : ''}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}${otro ? `<button type="button" class="chip sm${cur && !known ? ' on' : ''}" data-v="__otro">Otro…</button>` : ''}</div>
      ${otro ? `<input type="text" data-otro="${id}" value="${cur && !known ? esc(cur) : ''}" placeholder="Especificar" ${cur && !known ? '' : 'hidden'}>` : ''}`;
  }
  /** Maneja los grupos de chips de una hoja: devuelve leer(id) */
  function chipGroups(el, state) {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-grp] [data-v]');
      if (!b) return;
      const g = b.parentElement.dataset.grp;
      const inp = el.querySelector(`[data-otro="${g}"]`);
      if (b.dataset.v === '__otro') {
        state[g] = inp ? inp.value : '';
        if (inp) { inp.hidden = false; inp.focus(); }
      } else {
        state[g] = state[g] === b.dataset.v ? '' : b.dataset.v;
        if (inp) { inp.hidden = true; inp.value = ''; }
      }
      b.parentElement.querySelectorAll('[data-v]').forEach((c) => c.classList.toggle('on', c === b && (state[g] !== '' || b.dataset.v === '__otro')));
    });
    el.addEventListener('input', (e) => { const g = e.target.dataset.otro; if (g) state[g] = e.target.value; });
  }

  function boquillaSheet(b0) {
    const isNew = !b0;
    const b = b0 ? { ...b0 } : { id: uid(), n: nextN(d, 'boquillas'), pos: '', diam: '', tipo: '', estado: '' };
    const ref = 'B-' + b.n;
    const { el, close } = openSheet({
      title: `Boquilla ${ref} · PK ${fmtPK(num(r.pk))}`,
      body: `
        <span class="lbl">Posición</span>
        ${dialHTML(b.pos !== '' ? [b.pos] : [], 'Mirando hacia ' + hacia, { name: 'bang' })}
        <div class="fld"><span class="lbl">Diámetro</span>${chipsHTML('diam', BOQ_DIAM, b.diam, true)}</div>
        <div class="fld"><span class="lbl">Tipo</span>${chipsHTML('tipo', BOQ_TIPO, b.tipo, true)}</div>
        <div class="fld"><span class="lbl">Estado</span>${chipsHTML('estado', BOQ_EST, b.estado)}</div>
        <p class="help" id="bFotos"></p>`,
      foot: `${!isNew ? `<button type="button" class="btn ghost danger-t" data-del aria-label="Quitar boquilla">${icon.trash}</button>` : ''}<button type="button" class="btn ghost" data-foto>${icon.camera} Foto</button><button type="button" class="btn primary grow" data-ok>Guardar boquilla</button>`
    });
    const st = b;
    chipGroups(el, st);
    const pf = () => { el.querySelector('#bFotos').textContent = fotosDe(ref) ? `${fotosDe(ref)} foto(s) de esta boquilla` : ''; };
    pf();
    el.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-bang]');
      if (a) { b.pos = String(b.pos) === a.dataset.bang ? '' : +a.dataset.bang; el.querySelectorAll('[data-bang]').forEach((x) => x.classList.toggle('on', String(b.pos) === x.dataset.bang)); return; }
      if (e.target.closest('[data-foto]')) { await addFotos(true, { ref, pos: b.pos }); pf(); return; }
      if (e.target.closest('[data-ok]')) {
        const i = r.boquillas.findIndex((x) => x.id === b.id);
        if (i >= 0) r.boquillas[i] = b; else r.boquillas.push(b);
        r.fotos.filter((f) => f.ref === ref && f.pos === '').forEach((f) => { f.pos = b.pos; });
        changed(); close('ok'); renderListas(); renderFotos();
        return;
      }
      if (e.target.closest('[data-del]')) {
        if (!(await confirmBox({ title: `¿Quitar la boquilla ${ref}?`, text: 'Sus fotos quedan en el registro.', ok: 'Quitar', danger: true }))) return;
        r.boquillas = r.boquillas.filter((x) => x.id !== b.id);
        r.fotos.filter((f) => f.ref === ref).forEach((f) => { f.ref = ''; });
        changed(); close('del'); renderListas(); renderFotos();
      }
    });
  }

  function defectoSheet(x0) {
    const isNew = !x0;
    const x = x0 ? { ...x0, pos: [...(x0.pos || [])] } : { id: uid(), n: nextN(d, 'defectos'), tipo: '', pos: [], toda: false, largo: '', ancho: '', espMin: '', sev: '' };
    const ref = 'D-' + x.n;
    const { el, close } = openSheet({
      title: `Defecto ${ref} · PK ${fmtPK(num(r.pk))}`,
      body: `
        <div class="fld"><span class="lbl">Tipo</span>${chipsHTML('tipo', DEF_TIPO, x.tipo, true)}</div>
        <div class="fld"><span class="lbl">Posición <small>(toca una o varias)</small></span>
          ${dialHTML(x.pos, 'Mirando hacia ' + hacia, { name: 'dang' })}
          <div class="chips center"><button type="button" class="chip sm${x.toda ? ' on' : ''}" data-toda>Toda la circunferencia</button></div></div>
        <div class="grid">
          <div class="fld third"><label class="lbl" for="dl">Largo</label><div class="inp-unit"><input id="dl" type="text" inputmode="decimal" value="${esc(x.largo)}"><span class="unit">m</span></div></div>
          <div class="fld third"><label class="lbl" for="da">Ancho</label><div class="inp-unit"><input id="da" type="text" inputmode="decimal" value="${esc(x.ancho)}"><span class="unit">m</span></div></div>
          <div class="fld third"><label class="lbl" for="de">Esp. mín.</label><div class="inp-unit"><input id="de" type="text" inputmode="decimal" value="${esc(x.espMin)}" placeholder="opc."><span class="unit">mm</span></div></div>
        </div>
        <p class="help">Largo: a lo largo del tubo · Ancho: alrededor de la circunferencia.</p>
        <div class="fld"><span class="lbl">Severidad</span><div class="seg" data-grp="sev">${DEF_SEV.map((v, i) => `<button type="button" class="${x.sev === v ? 'on s' + (i + 1) : ''}" data-v="${v}">${v}</button>`).join('')}</div></div>
        <p class="help" id="dFotos"></p>`,
      foot: `${!isNew ? `<button type="button" class="btn ghost danger-t" data-del aria-label="Quitar defecto">${icon.trash}</button>` : ''}<button type="button" class="btn ghost" data-foto>${icon.camera} Foto</button><button type="button" class="btn primary grow" data-ok>Guardar defecto</button>`
    });
    chipGroups(el, x);
    const pf = () => { el.querySelector('#dFotos').textContent = fotosDe(ref) ? `${fotosDe(ref)} foto(s) de este defecto` : ''; };
    pf();
    const paintSev = () => el.querySelectorAll('[data-grp="sev"] [data-v]').forEach((b, i) => { b.className = x.sev === b.dataset.v ? `on s${i + 1}` : ''; });
    const read = () => { x.largo = el.querySelector('#dl').value.trim(); x.ancho = el.querySelector('#da').value.trim(); x.espMin = el.querySelector('#de').value.trim(); };
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-grp="sev"]')) { setTimeout(paintSev); }
      const a = e.target.closest('[data-dang]');
      if (a) {
        const v = +a.dataset.dang;
        x.pos = x.pos.includes(v) ? x.pos.filter((p) => p !== v) : [...x.pos, v];
        x.toda = false;
        el.querySelector('[data-toda]').classList.remove('on');
        a.classList.toggle('on', x.pos.includes(v));
        return;
      }
      if (e.target.closest('[data-toda]')) {
        x.toda = !x.toda;
        if (x.toda) x.pos = [];
        el.querySelector('[data-toda]').classList.toggle('on', x.toda);
        el.querySelectorAll('[data-dang]').forEach((b) => b.classList.toggle('on', x.toda));
        return;
      }
      if (e.target.closest('[data-foto]')) { read(); await addFotos(true, { ref, pos: x.pos.length === 1 ? x.pos[0] : '' }); pf(); return; }
      if (e.target.closest('[data-ok]')) {
        read();
        const i = r.defectos.findIndex((y) => y.id === x.id);
        if (i >= 0) r.defectos[i] = x; else r.defectos.push(x);
        if (x.sev && r.motivo !== 'hallazgo') { r.motivo = 'hallazgo'; paintMot(); }
        changed(); close('ok'); renderListas(); renderFotos();
        return;
      }
      if (e.target.closest('[data-del]')) {
        if (!(await confirmBox({ title: `¿Quitar el defecto ${ref}?`, text: 'Sus fotos quedan en el registro.', ok: 'Quitar', danger: true }))) return;
        r.defectos = r.defectos.filter((y) => y.id !== x.id);
        r.fotos.filter((f) => f.ref === ref).forEach((f) => { f.ref = ''; });
        changed(); close('del'); renderListas(); renderFotos();
      }
    });
  }

  /* ---------- motivo ---------- */
  function paintMot() {
    root.querySelectorAll('[data-mot]').forEach((b) => b.classList.toggle('on', r.motivo === b.dataset.mot));
  }

  /* ---------- eventos ---------- */
  root.addEventListener('click', async (e) => {
    const t = e.target;
    const pkb = t.closest('[data-pk]');
    if (pkb) { setPk((num(r.pk) ?? 0) + +pkb.dataset.pk); return; }
    if (t.closest('[data-pkw]')) {
      const v = await askNumber({ title: 'Progresiva (m desde el manhole)', value: fmt(num(r.pk) ?? 0, 1), unit: 'm', help: 'Lectura del odómetro, en metros. Ej.: 43 o 43,5' });
      if (v !== null && num(v) !== null) setPk(num(v));
      return;
    }
    const mot = t.closest('[data-mot]');
    if (mot) { r.motivo = mot.dataset.mot; paintMot(); changed(); return; }
    const cell = t.closest('[data-ang]');
    if (cell) { act = +cell.dataset.ang; fresh = true; renderGrid(); return; }
    const k = t.closest('[data-kd],[data-kx]');
    if (k) { key(k.dataset.kd, k.dataset.kx); return; }
    const fb = t.closest('[data-foto]');
    if (fb) { addFotos(fb.dataset.foto === 'cam'); return; }
    const fe = t.closest('[data-fedit]');
    if (fe) { const f = r.fotos.find((x) => x.id === fe.dataset.fedit); if (f) fotoSheet(f); return; }
    if (t.closest('#addBoq')) { boquillaSheet(null); return; }
    if (t.closest('#addDef')) { defectoSheet(null); return; }
    const be = t.closest('[data-bedit]');
    if (be) { boquillaSheet(r.boquillas.find((x) => x.id === be.dataset.bedit)); return; }
    const de = t.closest('[data-dedit]');
    if (de) { defectoSheet(r.defectos.find((x) => x.id === de.dataset.dedit)); }
  });
  $('rgHora').addEventListener('input', (e) => { r.hora = e.target.value; changed(); });
  $('rgVid').addEventListener('input', (e) => { r.video = e.target.value; changed(); });
  $('rgObs').addEventListener('input', (e) => { r.obs = e.target.value; changed(); });

  $('rgNext').onclick = () => {
    persist.flush();
    s = getSettings();
    abrirRegistro(form, rec, nextPk(d, s));
  };
  $('rgDel').onclick = async () => {
    const ok = await confirmBox({ title: `¿Eliminar el registro ${fmtPK(num(r.pk))}?`, text: 'Se borran sus lecturas, fotos, boquillas y defectos.', ok: 'Eliminar', danger: true });
    if (!ok) return;
    for (const f of r.fotos) await delFoto(f.id).catch(() => null);
    d.registros = d.registros.filter((x) => x.id !== r.id);
    saveRecord(rec);
    toast('Registro eliminado');
    location.hash = back;
  };

  const onHide = () => { if (document.visibilityState === 'hidden') persist.flush(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', persist.flush);
  setCleanup(() => {
    persist.flush();
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', persist.flush);
  });

  renderPk();
  paintMot();
  renderGrid();
  renderFotos();
  renderListas();
}
