// App principal: rutas y pantallas comunes (inicio, lista de informes, editor por secciones, ajustes y respaldo).
// Cada formulario (js/forms/<id>/) aporta sus secciones, sus «slots» y sus pantallas propias.
import { APP_VERSION, APP_ID } from './config.js';
import { FORMS, getForm } from './forms/registry.js';
import {
  listRecords, getRecord, saveRecord, deleteRecord, getSettings, saveSettings, rememberValue, requestPersist, listImported
} from './storage.js';
import { newRecord, restoreBackup, personaSheet, instrumentoSheet, initials } from './shared.js';
import { renderItems, datalists, bindFields } from './engine.js';
import { delFotosDeInforme, allFotos, blobToDataURL, releaseThumbs } from './photos.js';
import { icon, toast, confirmBox } from './ui.js';
import { esc, debounce, fechaHoraVE, todayISO, download } from './util.js';

const app = document.getElementById('app');
let cleanup = null;
let installEvt = null;

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const setCleanup = (fn) => { cleanup = fn; };

/* ---------------------------- Rutas ---------------------------- */

function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  document.getElementById('modal-root').innerHTML = '';
  document.body.classList.remove('noscroll');
  releaseThumbs();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  window.scrollTo(0, 0);
  if (parts[0] === 'ajustes') return screenAjustes();
  if (parts[0] === 'f') {
    const form = getForm(parts[1]);
    if (form) {
      if (!parts[2]) return screenList(form);
      if (parts[2] === 'x' && form.screens && form.screens[parts[3]]) {
        return form.screens[parts[3]]({ app, setCleanup, parts: parts.slice(4) });
      }
      const rec = getRecord(parts[2]);
      if (!rec) {
        toast('No se encontró el informe');
        location.hash = `#/f/${form.id}`;
        return;
      }
      if (form.migrate && form.migrate(rec.data)) saveRecord(rec);
      if (parts[3] && form.subroute) return form.subroute(parts.slice(3), { app, rec, form, setCleanup });
      return screenEditor(form, rec);
    }
  }
  return screenHome();
}

/* ---------------------------- Inicio ---------------------------- */

function screenHome() {
  const s = getSettings();
  const cards = FORMS.map((f) => {
    const recs = listRecords(f.id);
    const bor = recs.filter((r) => r.status !== 'finalizado').length;
    const fin = recs.length - bor;
    const main = `
      <a class="form-card" href="#/f/${f.id}">
        <span class="fc-ic">${icon[f.icon] || icon.doc}</span>
        <span class="fc-tx">
          <strong>${esc(f.title)}</strong>
          <small>${esc(f.description)}</small>
          <span class="fc-meta">${bor} ${bor === 1 ? 'borrador' : 'borradores'} · ${fin} con PDF</span>
        </span>
        <span class="fc-go">${icon.next}</span>
      </a>`;
    const extra = (f.homeCards ? f.homeCards(s) : []).map((c) => `
      <a class="form-card" href="${c.href}">
        <span class="fc-ic alt">${icon[c.icon] || icon.layers}</span>
        <span class="fc-tx"><strong>${esc(c.title)}</strong><small>${esc(c.description)}</small>${c.meta ? `<span class="fc-meta">${esc(c.meta)}</span>` : ''}</span>
        <span class="fc-go">${icon.next}</span>
      </a>`).join('');
    return main + extra;
  }).join('');

  app.innerHTML = `
    <header class="home-h">
      <img src="img/logo-solvers-blanco.svg" alt="SOLVERS Industriales" class="home-logo" width="260" height="94">
      <p>Formularios de campo</p>
    </header>
    <main class="wrap">
      <h2 class="list-t">Formularios</h2>
      ${cards}
      <div class="form-card soon">
        <span class="fc-ic">${icon.plus}</span>
        <span class="fc-tx"><strong>Próximos formularios</strong><small>Se agregan aquí sin cambiar la app.</small></span>
      </div>
      <div id="install"></div>
      <h2 class="list-t">Este teléfono</h2>
      <a class="form-card" href="#/ajustes">
        <span class="fc-ic">${icon.gear}</span>
        <span class="fc-tx"><strong>Ajustes y respaldo</strong><small>Personas, instrumentos, manholes, umbrales y respaldo</small></span>
        <span class="fc-go">${icon.next}</span>
      </a>
    </main>
    <footer class="foot">Versión ${APP_VERSION} · Los datos se guardan solo en este teléfono</footer>`;
  renderInstall();
}

function renderInstall() {
  const el = document.getElementById('install');
  if (!el || isStandalone()) return;
  if (installEvt) {
    el.innerHTML = `<div class="tip"><p><strong>Instala la app</strong> para usarla sin señal y que los borradores no se pierdan.</p><button class="btn primary" id="btnInstall">Instalar</button></div>`;
    document.getElementById('btnInstall').onclick = async () => {
      installEvt.prompt();
      await installEvt.userChoice.catch(() => null);
      installEvt = null;
      el.innerHTML = '';
    };
  } else {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    el.innerHTML = `<div class="tip"><p><strong>Consejo:</strong> agrega esta página a la pantalla de inicio para usarla sin señal${ios ? ' (botón Compartir → «Agregar a inicio»)' : ' (menú del navegador → «Instalar app» o «Agregar a pantalla de inicio»)'}.</p></div>`;
  }
}

/* ---------------------------- Lista de informes ---------------------------- */


function screenList(form) {
  const s = getSettings();
  const recs = listRecords(form.id);
  const item = (r) => `
    <article class="item">
      <a class="item-main" href="#/f/${form.id}/${encodeURIComponent(r.id)}">
        <strong>${esc(form.recordTitle(r.data))}</strong>
        <span class="item-sub">${esc(form.recordSubtitle(r.data)) || '&nbsp;'}</span>
        <span class="item-meta"><span class="pill ${r.status === 'finalizado' ? 'ok' : 'az'}">${r.status === 'finalizado' ? 'PDF generado' : 'Borrador'}</span> ${form.recordMeta ? form.recordMeta(r.data, s) : ''}</span>
        <span class="item-ed">Editado ${fechaHoraVE(r.updated)}</span>
      </a>
      <div class="item-acts">
        <button class="icon-btn" data-dup="${esc(r.id)}" aria-label="Duplicar: nuevo informe con el mismo equipo y manhole" title="Duplicar (mismo equipo y manhole)">${icon.copy}</button>
        <button class="icon-btn danger" data-del="${esc(r.id)}" aria-label="Eliminar informe" title="Eliminar">${icon.trash}</button>
      </div>
    </article>`;
  const bor = recs.filter((r) => r.status !== 'finalizado');
  const fin = recs.filter((r) => r.status === 'finalizado');

  app.innerHTML = `
    <header class="bar">
      <a class="icon-btn" href="#/" aria-label="Volver al inicio">${icon.back}</a>
      <div class="bar-t"><h1>${esc(form.title)}</h1></div>
    </header>
    <main class="wrap">
      <button class="btn primary big full" id="btnNew">${icon.plus} ${esc(form.newLabel || 'Nuevo informe')}</button>
      ${bor.length ? `<h2 class="list-t">Borradores</h2>${bor.map(item).join('')}` : ''}
      ${fin.length ? `<h2 class="list-t">Con PDF</h2>${fin.map(item).join('')}` : ''}
      ${recs.length ? `<p class="help">${esc(form.dupHelp || 'El ícono de copiar crea otro informe con los mismos datos de partida.')}</p>` : '<p class="empty">Aún no hay inspecciones en este teléfono. Toca el botón de arriba para empezar.</p>'}
    </main>`;

  document.getElementById('btnNew').onclick = () => {
    const rec = newRecord(form);
    location.hash = `#/f/${form.id}/${encodeURIComponent(rec.id)}`;
  };

  app.querySelector('main').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del]');
    const dup = e.target.closest('[data-dup]');
    if (del) {
      const r = getRecord(del.dataset.del);
      const ok = await confirmBox({
        title: '¿Eliminar este informe?',
        text: `${esc(form.recordTitle(r?.data || {}))} — se borrará de este teléfono con sus fotos y no se puede recuperar.`,
        ok: 'Eliminar', danger: true
      });
      if (ok) { deleteRecord(del.dataset.del); await delFotosDeInforme(del.dataset.del); toast('Informe eliminado'); screenList(form); }
    } else if (dup) {
      const r = getRecord(dup.dataset.dup);
      if (!r) return;
      const rec = newRecord(form, form.duplicate ? form.duplicate(r.data) : {});
      toast(form.dupToast || 'Nuevo informe con los mismos datos de partida');
      location.hash = `#/f/${form.id}/${encodeURIComponent(rec.id)}`;
    }
  });
}

/* ---------------------------- Editor por secciones ---------------------------- */

function screenEditor(form, rec) {
  const d = rec.data;
  const secs = form.sections;
  let cur = Math.min(Math.max(0, rec.section || 0), secs.length - 1);
  const slots = [];

  app.innerHTML = `
    <header class="bar">
      <a class="icon-btn" href="#/f/${form.id}" aria-label="Volver a la lista">${icon.back}</a>
      <div class="bar-t">
        <h1 id="edTitle">${esc(form.recordTitle(d))}</h1>
        <span class="save-st" id="saveSt">${icon.check} Guardado</span>
      </div>
    </header>
    <nav class="steps" id="steps" aria-label="Secciones">
      ${secs.map((s, i) => `<button type="button" data-step="${i}"><span class="n">${i + 1}</span>${esc(s.title)}<i class="dot"></i></button>`).join('')}
    </nav>
    <main class="editor" id="ed">
      ${datalists(form)}
      ${secs.map((s, i) => `<section class="sec" data-sec="${i}" id="sec-${s.id}" hidden><h2>${esc(s.heading || s.title)}</h2><div class="grid">${renderItems(s.items, d)}</div></section>`).join('')}
    </main>
    <footer class="dock">
      <div class="strip" id="strip"></div>
      <div id="dockAct"></div>
      <div class="nav">
        <button type="button" class="btn ghost" id="prev">${icon.back} Anterior</button>
        <span class="pos" id="pos"></span>
        <button type="button" class="btn az" id="next">Siguiente ${icon.next}</button>
      </div>
    </footer>`;

  const ed = document.getElementById('ed');
  const saveSt = document.getElementById('saveSt');
  const stepsEl = document.getElementById('steps');
  const dockAct = document.getElementById('dockAct');

  const setSt = (html, cls = '') => { saveSt.innerHTML = html; saveSt.className = 'save-st ' + cls; };
  const persist = debounce(() => {
    rec.section = cur;
    const ok = saveRecord(rec);
    if (ok) setSt(`${icon.check} Guardado`);
    else setSt(`${icon.warn} No se pudo guardar`, 'err');
  }, 400);

  const ctx = {
    rec, d, form, app,
    changed: (k) => changed(k),
    go: (id) => { const i = secs.findIndex((s) => s.id === id); if (i >= 0) go(i); },
    flush: () => persist.flush(),
    refresh: () => recalc(),
    reload: () => { const y = window.scrollY; rec.section = cur; persist.flush(); route(); window.scrollTo(0, y); }
  };

  function changed(k) {
    setSt('Guardando…', 'busy');
    persist();
    recalc(k);
  }

  function recalc(k) {
    const s = getSettings();
    const out = form.compute(d, s);
    document.getElementById('strip').innerHTML = (out.strip || [])
      .map((x) => `<div class="${x.cls || ''}"><span>${x.l}</span><b>${x.v}</b></div>`).join('');
    ed.querySelectorAll('[data-auto]').forEach((el) => {
      const v = out.autos && out.autos[el.dataset.auto];
      el.innerHTML = v === undefined || v === '' ? '–' : v;
    });
    stepsEl.querySelectorAll('[data-step]').forEach((b) => {
      const id = secs[+b.dataset.step].id;
      b.classList.toggle('has-warn', !!(out.warnSecs && out.warnSecs.has(id)));
      b.classList.toggle('done', !!(out.doneSecs && out.doneSecs.has(id)) && +b.dataset.step !== cur);
    });
    document.getElementById('edTitle').textContent = form.recordTitle(d);
    slots.forEach((x) => { if (x.refresh) x.refresh(k, s); });
    dockAct.innerHTML = form.dockAction ? form.dockAction(secs[cur].id, d, s) : '';
  }

  function go(i, focusTop = true) {
    cur = Math.min(Math.max(0, i), secs.length - 1);
    ed.querySelectorAll('.sec').forEach((s) => { s.hidden = +s.dataset.sec !== cur; });
    stepsEl.querySelectorAll('[data-step]').forEach((b) => b.classList.toggle('on', +b.dataset.step === cur));
    const active = stepsEl.querySelector('.on');
    if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    document.getElementById('pos').textContent = `${cur + 1} de ${secs.length}`;
    document.getElementById('prev').disabled = cur === 0;
    const next = document.getElementById('next');
    next.disabled = cur === secs.length - 1;
    if (focusTop) window.scrollTo({ top: 0 });
    recalc();
    persist();
  }

  // Campos simples
  const unbind = bindFields(ed, d, (k) => changed(k));
  ed.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.remember) rememberValue(t.dataset.remember, t.value);
  });
  // Enter = pasar al siguiente campo
  ed.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    const fields = [...ed.querySelectorAll(`[data-sec="${cur}"] input:not([type=hidden])`)].filter((x) => x.offsetParent !== null);
    const i = fields.indexOf(e.target);
    if (i >= 0 && fields[i + 1]) fields[i + 1].focus();
    else e.target.blur();
  });

  // Slots del formulario
  ed.querySelectorAll('[data-slot]').forEach((el) => {
    el.setAttribute('data-own', '');
    const x = form.mountSlot ? form.mountSlot(el.dataset.slot, el, ctx) : null;
    if (x) slots.push(x);
  });

  dockAct.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && form.onAction) form.onAction(b.dataset.act, ctx, b);
  });
  stepsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (b) go(+b.dataset.step);
  });
  document.getElementById('prev').onclick = () => go(cur - 1);
  document.getElementById('next').onclick = () => go(cur + 1);

  const onHide = () => { if (document.visibilityState === 'hidden') persist.flush(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', persist.flush);

  setCleanup(() => {
    persist.flush();
    unbind();
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', persist.flush);
    slots.forEach((x) => { if (x.destroy) x.destroy(); });
  });

  go(cur);
}

/* ---------------------------- Ajustes ---------------------------- */


function screenAjustes() {
  const s = getSettings();
  const listNames = { linea: 'Líneas', cliente: 'Clientes', material: 'Materiales' };
  const keys = [...new Set([...Object.keys(listNames), ...Object.keys(s.listas)])];

  const personas = () => s.personas.length
    ? s.personas.map((p) => `
      <div class="per">
        <span class="av">${esc(initials(p.nombre))}</span>
        <span class="tx"><b>${esc(p.nombre)}</b><small>${esc(p.cedula || 'Sin cédula')}${p.rol ? ' · ' + esc(p.rol) : ''}</small></span>
        <button type="button" class="icon-btn" data-pedit="${esc(p.id)}" aria-label="Editar ${esc(p.nombre)}">${icon.edit}</button>
      </div>`).join('')
    : '<p class="help">Aún no hay personas guardadas. También se agregan desde cada inspección.</p>';

  const instrumentos = () => s.instrumentos.length
    ? s.instrumentos.map((x) => `
      <div class="per">
        <span class="av">${icon.gauge}</span>
        <span class="tx"><b>${esc(x.tipo)}</b><small>${esc([x.modelo, x.serie && 'Serie ' + x.serie, x.calibracion && 'Calibr. ' + x.calibracion].filter(Boolean).join(' · ') || '—')}</small></span>
        <button type="button" class="icon-btn" data-iedit="${esc(x.id)}" aria-label="Editar ${esc(x.tipo)}">${icon.edit}</button>
      </div>`).join('')
    : '<p class="help">Aún no hay instrumentos guardados.</p>';

  const formSecs = FORMS.filter((f) => f.settings).map((f) => `<div data-fset="${f.id}">${f.settings.render(s)}</div>`).join('');

  app.innerHTML = `
    <header class="bar">
      <a class="icon-btn" href="#/" aria-label="Volver">${icon.back}</a>
      <div class="bar-t"><h1>Ajustes y respaldo</h1></div>
    </header>
    <main class="wrap" id="aj">
      ${formSecs}
      <section class="card">
        <h2>Personas <span class="pill az">${s.personas.length}</span></h2>
        <div id="ajPer">${personas()}</div>
        <button type="button" class="btn dash sm" id="ajPerAdd">${icon.plus} Persona nueva</button>
      </section>
      <section class="card">
        <h2>Instrumentos <span class="pill az">${s.instrumentos.length}</span></h2>
        <div id="ajIns">${instrumentos()}</div>
        <button type="button" class="btn dash sm" id="ajInsAdd">${icon.plus} Instrumento nuevo</button>
      </section>
      <section class="card">
        <h2>Listas recordadas</h2>
        <p class="help">Un valor por línea. Se agregan solas cuando escribes uno nuevo en un informe.</p>
        ${keys.map((k) => `
          <div class="fld"><label class="lbl" for="aj-l-${esc(k)}">${esc(listNames[k] || k)}</label>
          <textarea id="aj-l-${esc(k)}" data-list="${esc(k)}" rows="3">${esc((s.listas[k] || []).join('\n'))}</textarea></div>`).join('')}
      </section>
      <button class="btn primary big full" id="ajSave">${icon.save} Guardar ajustes</button>

      <section class="card" style="margin-top:14px">
        <h2>Respaldo</h2>
        <p class="help">Los informes viven solo en este teléfono. Descarga un respaldo de vez en cuando o para pasarlos a otro equipo. Incluye fotos, ajustes e informes importados al consolidado.</p>
        <p class="help" id="uso"></p>
        <div class="actions">
          <button class="btn secondary" id="bkDown">${icon.download} Descargar respaldo</button>
          <label class="btn ghost" for="bkFile">${icon.upload} Restaurar respaldo</label>
          <input type="file" id="bkFile" accept="application/json,.json" hidden>
        </div>
      </section>
      <p class="foot">Versión ${APP_VERSION} · <span id="persist"></span></p>
    </main>`;

  const root = document.getElementById('aj');
  FORMS.filter((f) => f.settings && f.settings.mount).forEach((f) => f.settings.mount(root.querySelector(`[data-fset="${f.id}"]`), s));

  function readAll() {
    FORMS.filter((f) => f.settings).forEach((f) => f.settings.read(root.querySelector(`[data-fset="${f.id}"]`), s));
    app.querySelectorAll('[data-list]').forEach((ta) => {
      s.listas[ta.dataset.list] = [...new Set(ta.value.split('\n').map((x) => x.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    });
  }

  document.getElementById('ajSave').onclick = () => {
    readAll();
    saveSettings(s);
    toast('Ajustes guardados');
  };

  const redrawLists = () => {
    document.getElementById('ajPer').innerHTML = personas();
    document.getElementById('ajIns').innerHTML = instrumentos();
    app.querySelector('#ajPer').closest('.card').querySelector('.pill').textContent = s.personas.length;
    app.querySelector('#ajIns').closest('.card').querySelector('.pill').textContent = s.instrumentos.length;
  };
  const savePeople = () => {
    // guarda personas/instrumentos sin perder lo que se haya escrito en el resto de la pantalla
    const fresh = getSettings();
    fresh.personas = s.personas;
    fresh.instrumentos = s.instrumentos;
    saveSettings(fresh);
    redrawLists();
  };
  document.getElementById('ajPerAdd').onclick = () => personaSheet(null, s, savePeople);
  document.getElementById('ajInsAdd').onclick = () => instrumentoSheet(null, s, savePeople);
  root.addEventListener('click', (e) => {
    const pe = e.target.closest('[data-pedit]');
    if (pe) personaSheet(s.personas.find((p) => p.id === pe.dataset.pedit), s, savePeople);
    const ie = e.target.closest('[data-iedit]');
    if (ie) instrumentoSheet(s.instrumentos.find((x) => x.id === ie.dataset.iedit), s, savePeople);
  });

  document.getElementById('bkDown').onclick = async () => {
    const fotos = {};
    try {
      for (const f of await allFotos()) fotos[f.id] = { rec: f.rec, w: f.w, h: f.h, data: await blobToDataURL(f.blob) };
    } catch (e) { console.warn('fotos', e); }
    const data = { app: APP_ID, tipo: 'respaldo', version: APP_VERSION, exported: new Date().toISOString(), settings: getSettings(), records: listRecords(), imported: listImported(), fotos };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    download(blob, `respaldo_formularios_solvers_${todayISO()}.json`);
  };

  document.getElementById('bkFile').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== APP_ID || !Array.isArray(data.records)) throw new Error('formato');
      const r = await restoreBackup(data);
      toast(`Respaldo restaurado: ${r.n} informe(s)${r.nf ? `, ${r.nf} foto(s)` : ''}`, 3500);
      screenAjustes();
    } catch (err) {
      console.error(err);
      toast('El archivo no es un respaldo válido de Formularios SOLVERS', 3500);
    }
  };

  if (navigator.storage && navigator.storage.estimate) {
    navigator.storage.estimate().then((x) => {
      const el = document.getElementById('uso');
      if (el && x.usage) el.textContent = `Fotos y datos usan ${(x.usage / 1048576).toFixed(1).replace('.', ',')} MB en este teléfono.`;
    }).catch(() => null);
  }
  if (navigator.storage && navigator.storage.persisted) {
    navigator.storage.persisted().then((p) => {
      const el = document.getElementById('persist');
      if (el) el.textContent = p ? 'Almacenamiento protegido' : 'Almacenamiento no protegido (instala la app)';
    });
  }
}

/* ---------------------------- Arranque ---------------------------- */

window.addEventListener('hashchange', route);
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  renderInstall();
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
  });
  let refreshing = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    toast('App actualizada. Recargando…', 1500);
    setTimeout(() => location.reload(), 1200);
  });
}

requestPersist();
route();
