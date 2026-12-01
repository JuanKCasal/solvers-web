// Motor de formularios: dibuja campos simples a partir del esquema de cada sección
// y los enlaza con los datos del informe. Las partes especiales de cada formulario
// (listas, teclados, cálculos) van en «slots» que monta el propio formulario.
//
// Tipos de campo: text, date, time, number, len, chips, multi, seg, check, textarea, heading, note, auto, slot.
// len = longitud que se escribe en la unidad principal y se guarda en mm (big: medida grande, pulgadas con decimales).
// multi = botones de opción múltiple (guarda un arreglo). check = casilla (guarda true/false).
// Las claves admiten puntos («gases.o2»).
// number con unitK: la unidad mostrada es el valor de otro campo (unit es la de respaldo).
// when (cualquier campo): (d) => boolean; si da false el campo se oculta (app.js llama applyWhen en cada cambio).

import { esc, getPath, setPath, nowHM } from './util.js';
import { getSettings } from './storage.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen, fmtLen } from './unidades.js';

const val = (d, k) => esc(getPath(d, k) ?? '');
const fid = (k) => 'f-' + String(k).replace(/\./g, '-');

function wrap(f, inner) {
  const cls = ['fld', f.half ? 'half' : '', f.third ? 'third' : ''].join(' ');
  const lab = f.label ? `<label class="lbl" for="${fid(f.k)}">${esc(f.label)}${f.opt ? ' <small>(opcional)</small>' : ''}</label>` : '';
  return `<div class="${cls}">${lab}${inner}${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
}

const optV = (o) => (typeof o === 'object' ? o.v : o);
const optL = (o) => (typeof o === 'object' ? o.l : o);

const R = {
  text(f, d) {
    const list = f.list ? ` list="dl-${esc(f.list)}" data-remember="${esc(f.list)}" autocomplete="off"` : '';
    return wrap(f, `<input id="${fid(f.k)}" type="text" data-k="${esc(f.k)}" value="${val(d, f.k)}" placeholder="${esc(f.placeholder || '')}"${list} enterkeyhint="next">`);
  },
  date(f, d) {
    return wrap(f, `<input id="${fid(f.k)}" type="date" data-k="${esc(f.k)}" value="${val(d, f.k)}">`);
  },
  time(f, d) {
    const now = f.now ? `<button type="button" class="link-btn" data-now="${esc(f.k)}">Ahora</button>` : '';
    const cls = ['fld', f.half ? 'half' : '', f.third ? 'third' : ''].join(' ');
    return `<div class="${cls}"><div class="lbl-row"><label class="lbl" for="${fid(f.k)}">${esc(f.label)}</label>${now}</div><input id="${fid(f.k)}" type="time" data-k="${esc(f.k)}" value="${val(d, f.k)}">${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
  },
  number(f, d) {
    const mode = f.int ? 'numeric' : 'decimal';
    const unit = f.unitK ? `<span class="unit" data-unitk="${esc(f.unitK)}">${esc(getPath(d, f.unitK) || f.unit || '')}</span>`
      : f.unit ? `<span class="unit">${esc(f.unit)}</span>` : '';
    return wrap(f, `<div class="inp-unit"><input id="${fid(f.k)}" type="text" inputmode="${mode}" data-k="${esc(f.k)}" data-num="1" value="${val(d, f.k)}" placeholder="${esc(f.placeholder || '')}" enterkeyhint="next">${unit}</div>`);
  },
  len(f, d) {
    const s = getSettings();
    const mm = getPath(d, f.k);
    const unit = `<span class="unit">${esc(ETIQUETA[unidadCaptura(s, f.big)])}</span>`;
    const alt = `<small class="help" data-lenalt="${esc(f.k)}">${esc(fmtLen(mm, s, { big: f.big, decMm: f.big ? 1 : 3 }))}</small>`;
    return wrap({ ...f, help: '' }, `<div class="inp-unit"><input id="${fid(f.k)}" type="text" inputmode="decimal" data-k="${esc(f.k)}" data-len="${f.big ? 'big' : '1'}" value="${esc(editarLen(mm, s, f.big))}" placeholder="${esc(f.placeholder || '')}" enterkeyhint="next">${unit}</div>${alt}${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}`);
  },
  check(f, d) {
    return `<div class="fld ${f.half ? 'half' : ''}"><label class="chk"><input type="checkbox" data-k="${esc(f.k)}" data-check="1" ${getPath(d, f.k) ? 'checked' : ''}> ${esc(f.label)}</label>${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
  },
  multi(f, d) {
    const cur = getPath(d, f.k);
    const arr = Array.isArray(cur) ? cur : [];
    const btns = f.options.map((o) => `<button type="button" class="chip${f.sm ? ' sm' : ''}${arr.includes(optV(o)) ? ' on' : ''}" aria-pressed="${arr.includes(optV(o))}" data-multi="${esc(f.k)}" data-v="${esc(optV(o))}">${esc(optL(o))}</button>`).join('');
    return `<div class="fld ${f.half ? 'half' : ''}"><span class="lbl">${esc(f.label)}</span><div class="chips" role="group">${btns}</div>${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
  },
  textarea(f, d) {
    return wrap(f, `<textarea id="${fid(f.k)}" data-k="${esc(f.k)}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${val(d, f.k)}</textarea>`);
  },
  chips(f, d) {
    const cur = getPath(d, f.k) ?? '';
    const known = f.options.some((o) => optV(o) === cur);
    const isOtro = f.otro && cur !== '' && !known;
    const btns = f.options.map((o) => `<button type="button" class="chip${f.sm ? ' sm' : ''}${optV(o) === cur ? ' on' : ''}" data-chip="${esc(f.k)}" data-v="${esc(optV(o))}">${esc(optL(o))}</button>`).join('');
    const otro = f.otro ? `<button type="button" class="chip${f.sm ? ' sm' : ''}${isOtro ? ' on' : ''}" data-chipotro="${esc(f.k)}">Otro…</button>` : '';
    const inp = f.otro ? `<input type="text" class="chip-otro" data-k="${esc(f.k)}" data-otro="1" value="${isOtro ? esc(cur) : ''}" placeholder="${esc(f.otroPh || 'Especificar')}" ${isOtro ? '' : 'hidden'}>` : '';
    return `<div class="fld ${f.half ? 'half' : ''}"><span class="lbl">${esc(f.label)}</span><div class="chips" role="group">${btns}${otro}</div>${inp}${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
  },
  seg(f, d) {
    const cur = getPath(d, f.k) ?? '';
    const btns = f.options.map((o) => `<button type="button" class="${optV(o) === cur ? 'on' : ''}" data-chip="${esc(f.k)}" data-v="${esc(optV(o))}">${esc(optL(o))}</button>`).join('');
    return `<div class="fld ${f.half ? 'half' : ''}"><span class="lbl">${esc(f.label)}</span><div class="seg" role="group">${btns}</div>${f.help ? `<small class="help">${esc(f.help)}</small>` : ''}</div>`;
  },
  heading(f) {
    return `<h3 class="sub">${esc(f.label)}${f.tag ? ` <span class="tag">${esc(f.tag)}</span>` : ''}</h3>${f.help ? `<p class="help">${esc(f.help)}</p>` : ''}`;
  },
  note(f) {
    return `<p class="note">${f.html}</p>`;
  },
  auto(f) {
    return `<div class="fld ${f.half ? 'half' : ''}"><span class="lbl">${esc(f.label)}</span><div class="inp auto" data-auto="${esc(f.id)}">–</div></div>`;
  },
  slot(f) {
    return `<div class="slot" data-slot="${esc(f.id)}"></div>`;
  }
};

const WHEN = new Map();
let wSeq = 0;

export function renderItems(items, d) {
  return items.map((f) => {
    const h = R[f.type] ? R[f.type](f, d) : '';
    if (!f.when || !h) return h;
    const id = 'w' + (++wSeq);
    WHEN.set(id, f.when);
    return `<div class="cw" data-cw="${id}"${f.when(d) ? '' : ' hidden'}>${h}</div>`;
  }).join('');
}

/** Muestra u oculta los campos con «when» dentro de root según los datos actuales. */
export function applyWhen(root, d) {
  root.querySelectorAll('[data-cw]').forEach((el) => {
    const fn = WHEN.get(el.dataset.cw);
    if (fn) el.hidden = !fn(d);
  });
  // Unidad que depende de otro campo (number con unitK, p. ej. bar / psi)
  root.querySelectorAll('[data-unitk]').forEach((el) => {
    const u = getPath(d, el.dataset.unitk);
    if (u && el.textContent !== u) el.textContent = u;
  });
}

export function datalists(form) {
  const s = getSettings();
  const lists = new Set();
  form.sections.forEach((sec) => sec.items.forEach((f) => f.list && lists.add(f.list)));
  return [...lists].map((l) => {
    const vals = new Set([...(s.listas[l] || [])]);
    const opts = [...vals].sort((a, b) => a.localeCompare(b, 'es')).map((v) => `<option value="${esc(v)}">`).join('');
    return `<datalist id="dl-${esc(l)}">${opts}</datalist>`;
  }).join('');
}

/**
 * Enlaza los campos simples dentro de root con d. onChange(k) se llama en cada cambio.
 * Devuelve una función para quitar los oyentes.
 */
export function bindFields(root, d, onChange) {
  const onInput = (e) => {
    const t = e.target;
    if (!t.dataset.k || t.closest('[data-own]')) return;
    if (t.dataset.check) setPath(d, t.dataset.k, t.checked);
    else if (t.dataset.len) {
      const s = getSettings();
      const big = t.dataset.len === 'big';
      setPath(d, t.dataset.k, leerLen(t.value, s, big));
      const alt = t.closest('.fld').querySelector('[data-lenalt]');
      if (alt) alt.textContent = fmtLen(getPath(d, t.dataset.k), s, { big, decMm: big ? 1 : 3 });
    } else setPath(d, t.dataset.k, t.value);
    if (t.dataset.otro) {
      t.parentElement.querySelectorAll(`[data-chip="${CSS.escape(t.dataset.k)}"]`).forEach((b) => b.classList.remove('on'));
    }
    onChange(t.dataset.k);
  };
  const onClick = (e) => {
    if (e.target.closest('[data-own]')) return;
    const mu = e.target.closest('[data-multi]');
    if (mu) {
      const k = mu.dataset.multi;
      const cur = getPath(d, k);
      const arr = Array.isArray(cur) ? [...cur] : [];
      const i = arr.indexOf(mu.dataset.v);
      if (i >= 0) arr.splice(i, 1); else arr.push(mu.dataset.v);
      setPath(d, k, arr);
      mu.classList.toggle('on', i < 0);
      mu.setAttribute('aria-pressed', String(i < 0));
      onChange(k);
      return;
    }
    const c = e.target.closest('[data-chip]');
    if (c) {
      const k = c.dataset.chip;
      const cur = getPath(d, k);
      const v = c.dataset.v;
      const nv = c.dataset.toggle !== undefined && cur === v ? '' : v;
      setPath(d, k, nv);
      const grp = c.parentElement;
      grp.querySelectorAll(`[data-chip="${CSS.escape(k)}"]`).forEach((b) => b.classList.toggle('on', b.dataset.v === nv));
      const otroB = grp.querySelector('[data-chipotro]');
      if (otroB) {
        otroB.classList.remove('on');
        const inp = grp.parentElement.querySelector('.chip-otro');
        if (inp) { inp.hidden = true; inp.value = ''; }
      }
      onChange(k);
      return;
    }
    const o = e.target.closest('[data-chipotro]');
    if (o) {
      const k = o.dataset.chipotro;
      const grp = o.parentElement;
      grp.querySelectorAll(`[data-chip="${CSS.escape(k)}"]`).forEach((b) => b.classList.remove('on'));
      o.classList.add('on');
      const inp = grp.parentElement.querySelector('.chip-otro');
      inp.hidden = false;
      inp.focus();
      setPath(d, k, inp.value);
      onChange(k);
      return;
    }
    const n = e.target.closest('[data-now]');
    if (n) {
      const k = n.dataset.now;
      setPath(d, k, nowHM());
      const inp = root.querySelector(`input[data-k="${CSS.escape(k)}"]`);
      if (inp) inp.value = getPath(d, k);
      onChange(k);
    }
  };
  root.addEventListener('input', onInput);
  root.addEventListener('click', onClick);
  return () => {
    root.removeEventListener('input', onInput);
    root.removeEventListener('click', onClick);
  };
}
