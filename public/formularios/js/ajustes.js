// Motor de ajustes declarativos: cada formulario declara sus ajustes como datos (schema.settings) y aquí se
// dibujan, se leen y se guardan siempre igual. Ver docs/formularios/estandar-formularios.md §2.
//
// settings: {
//   defaults: { clave: valor, … },                 // valores de fábrica (también claves internas sin campo)
//   lists: { linea: { label: 'Líneas', defaults: ['…'] } },   // listas recordadas propias del formulario
//   sections: [ { title, help, fields: [ campo, … ] } ]
// }
// Campo: { key, label, type, half, help, … } con type:
//   text · number (unit; unit 'mm' sigue la unidad principal salvo fixed:true; required = vacío conserva el valor)
//   pk (abscisa «0+480») · seg (options: [{ v, label }]) · check · list (un valor por línea → array)
//   table (columns: [{ key, label, type: text|number|pk, w, placeholder }], addLabel, minCols)
//   custom ({ render(vals, s), mount(el, vals, s), read(el, vals, s) }) solo para casos que no encajen.
import { esc, num, fmtPK, parsePK } from './util.js';
import { icon } from './ui.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen } from './unidades.js';

const fid = (k) => `st-${k}`;
const convierte = (f) => f.unit === 'mm' && !f.fixed;
const pkTxt = (v) => { const n = parsePK(v); return n === null ? '' : fmtPK(n); };
const helpTxt = (h, vals) => (typeof h === 'function' ? h(vals) : h) || '';

function unitInput(id, val, unit, ph, orig) {
  return `<div class="inp-unit${unit && unit.length > 5 ? ' long' : ''}"><input id="${id}" type="text" inputmode="decimal" value="${esc(val ?? '')}" placeholder="${esc(ph || '')}"${orig !== undefined ? ` data-orig="${esc(orig)}"` : ''}>${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</div>`;
}

function colsStyle(cols) {
  return `grid-template-columns:${cols.map((c) => `${c.w || 1}fr`).join(' ')} 42px`;
}

function tableRow(f, row = {}) {
  const cells = f.columns.map((c) => {
    const v = c.type === 'pk' ? pkTxt(row[c.key]) : row[c.key] ?? '';
    const im = c.type === 'pk' || c.type === 'number' ? ' inputmode="decimal"' : '';
    return `<input type="text"${im} data-col="${esc(c.key)}" value="${esc(v)}" placeholder="${esc(c.placeholder || '')}" aria-label="${esc(c.label)}">`;
  }).join('');
  return `<div class="trow st-row" style="${colsStyle(f.columns)}">${cells}<button type="button" class="icon-btn danger" data-rowdel aria-label="Quitar fila">${icon.x}</button></div>`;
}

function renderField(f, vals, s) {
  const id = fid(f.key);
  const v = vals[f.key];
  const wrap = (inner, labelFor = true) => `<div class="fld${f.half ? ' half' : ''}" data-fkey="${esc(f.key)}">${f.label ? (labelFor ? `<label class="lbl" for="${id}">${esc(f.label)}</label>` : `<span class="lbl" id="${id}-l">${esc(f.label)}</span>`) : ''}${inner}${f.help ? `<p class="help">${esc(helpTxt(f.help, vals))}</p>` : ''}</div>`;
  switch (f.type) {
    case 'number': {
      if (convierte(f)) {
        const shown = editarLen(v, s);
        return wrap(unitInput(id, shown, ETIQUETA[unidadCaptura(s)], f.placeholder, shown));
      }
      return wrap(unitInput(id, v, f.unit, f.placeholder));
    }
    case 'pk':
      return wrap(`<input id="${id}" type="text" inputmode="decimal" value="${esc(pkTxt(v))}" placeholder="${esc(f.placeholder || '0+000')}">`);
    case 'seg':
      return wrap(`<div class="seg" role="group" aria-labelledby="${id}-l" data-seg="${esc(f.key)}">${f.options.map((o) => `<button type="button" data-v="${esc(o.v)}" aria-pressed="${String(v) === String(o.v)}" class="${String(v) === String(o.v) ? 'on' : ''}">${esc(o.label)}</button>`).join('')}</div>`, false);
    case 'check':
      return `<div class="fld${f.half ? ' half' : ''}" data-fkey="${esc(f.key)}"><label class="chk"><input id="${id}" type="checkbox" ${v ? 'checked' : ''}> ${esc(f.label)}</label>${f.help ? `<p class="help">${esc(helpTxt(f.help, vals))}</p>` : ''}</div>`;
    case 'list':
      return wrap(`<textarea id="${id}" rows="${f.rows || 3}">${esc((Array.isArray(v) ? v : []).join('\n'))}</textarea>`);
    case 'table':
      return `<div class="fld" data-fkey="${esc(f.key)}" data-table="${esc(f.key)}">${f.label ? `<span class="lbl">${esc(f.label)}</span>` : ''}
        <div class="trow hd" style="${colsStyle(f.columns)}" aria-hidden="true">${f.columns.map((c) => `<span>${esc(c.label)}</span>`).join('')}<span></span></div>
        <div class="st-rows">${(Array.isArray(v) ? v : []).map((r) => tableRow(f, r)).join('')}</div>
        <button type="button" class="btn dash sm" data-rowadd="${esc(f.key)}">${icon.plus} ${esc(f.addLabel || 'Agregar fila')}</button>
        ${f.help ? `<p class="help">${esc(helpTxt(f.help, vals))}</p>` : ''}</div>`;
    case 'custom':
      return `<div class="fld" data-fkey="${esc(f.key)}" data-custom="${esc(f.key)}">${f.render(vals, s)}</div>`;
    default:
      return wrap(`<input id="${id}" type="text" value="${esc(v ?? '')}" placeholder="${esc(f.placeholder || '')}">`);
  }
}

/** HTML de las tarjetas de ajustes de un formulario. */
export function renderSettings(def, vals, s) {
  return (def.sections || []).map((sec) => `
    <section class="card">
      <h2>${esc(sec.title)}</h2>
      <div class="grid">${sec.fields.map((f) => renderField(f, vals, s)).join('')}</div>
      ${sec.help ? `<p class="help">${esc(helpTxt(sec.help, vals))}</p>` : ''}
    </section>`).join('');
}

const allFields = (def) => (def.sections || []).flatMap((sec) => sec.fields);

/** Eventos de la pantalla (filas de tablas, botones de opción, campos propios). */
export function mountSettings(root, def, vals, s) {
  root.addEventListener('click', (e) => {
    const add = e.target.closest('[data-rowadd]');
    if (add) {
      const f = allFields(def).find((x) => x.key === add.dataset.rowadd);
      const box = add.closest('[data-table]').querySelector('.st-rows');
      box.insertAdjacentHTML('beforeend', tableRow(f, {}));
      box.lastElementChild.querySelector('input').focus();
    }
    const del = e.target.closest('[data-rowdel]');
    if (del && del.closest('[data-table]')) del.closest('.trow').remove();
    const sb = e.target.closest('[data-seg] button');
    if (sb) sb.parentElement.querySelectorAll('button').forEach((b) => { const on = b === sb; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  });
  allFields(def).filter((f) => f.type === 'custom' && f.mount).forEach((f) => f.mount(root.querySelector(`[data-custom="${f.key}"]`), vals, s));
}

/** Lee la pantalla y escribe en vals (las claves sin campo, p. ej. internas, se conservan). */
export function readSettings(root, def, vals, s) {
  for (const f of allFields(def)) {
    const box = root.querySelector(`[data-fkey="${f.key}"]`);
    if (!box) continue;
    const el = box.querySelector('#' + fid(f.key));
    switch (f.type) {
      case 'number': {
        const t = el.value.trim();
        if (!t && f.required) break;
        if (convierte(f)) { if (t !== el.dataset.orig) vals[f.key] = leerLen(t, s); }
        else vals[f.key] = t;
        break;
      }
      case 'pk': vals[f.key] = String(parsePK(el.value) ?? ''); break;
      case 'seg': { const on = box.querySelector('[data-seg] .on'); vals[f.key] = on ? on.dataset.v : (f.options[0] || {}).v; break; }
      case 'check': vals[f.key] = el.checked; break;
      case 'list': vals[f.key] = [...new Set(el.value.split('\n').map((x) => x.trim()).filter(Boolean))]; break;
      case 'table': {
        const req = f.columns.find((c) => c.required) || f.columns[0];
        vals[f.key] = [...box.querySelectorAll('.st-row')].map((r) => {
          const o = {};
          f.columns.forEach((c) => {
            const t = r.querySelector(`[data-col="${c.key}"]`).value.trim();
            o[c.key] = c.type === 'pk' ? String(parsePK(t) ?? '') : c.type === 'number' ? String(num(t) ?? '') : t;
          });
          return o;
        }).filter((o) => o[req.key] !== '');
        break;
      }
      case 'custom': if (f.read) f.read(box, vals, s); break;
      default: {
        const t = el.value.trim();
        if (!t && f.required) break;
        vals[f.key] = t;
      }
    }
  }
  return vals;
}

/** Claves con campo en pantalla (las que «Restaurar valores de fábrica» devuelve a su valor inicial). */
export const settingKeys = (def) => allFields(def).map((f) => f.key);
