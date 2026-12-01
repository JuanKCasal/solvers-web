// Mantenimiento de bombas · ajustes del formulario (declarativos; los dibuja js/ajustes.js).
// Pantalla: #/f/bomba/ajustes (botón ⚙). Se guardan en fs:settings → forms.bomba.
// Los criterios por perfil normativo son un campo «custom» (una tabla por perfil con valor y fuente).
// Valores de la propuesta §5: los marcados «verificar» esperan la confirmación del papá de Juan.
import { esc, num } from '../../util.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen } from '../../unidades.js';
import { PERFILES, CRITERIOS_FABRICA, CRIT_FILAS, CRIT_V, TOL_ALIN, FUENTE_ALIN, FOTOS_RECEP, COMPONENTES } from './calc.js';

// Holguras diametrales mínimas de anillos de desgaste según el Ø del elemento giratorio (API 610; manual Goulds 3620).
const HOLGURAS = [
  [0, '0,25'], [50, '0,28'], [65, '0,30'], [80, '0,33'], [90, '0,36'], [100, '0,38'], [115, '0,41'], [125, '0,43'],
  [150, '0,46'], [175, '0,48'], [200, '0,51'], [225, '0,53'], [250, '0,56'], [275, '0,58'], [300, '0,61'], [325, '0,63'],
  [350, '0,66'], [375, '0,68'], [400, '0,71'], [425, '0,73'], [450, '0,76'], [475, '0,78'], [500, '0,81'], [525, '0,83'],
  [550, '0,86'], [575, '0,88'], [600, '0,91'], [625, '0,93']
].map(([desde, holgura]) => ({ desde: String(desde), holgura }));

const defaults = {
  perfil: 'api',
  prefijo: 'MB',
  alineacion: true,
  calMeses: '12',
  criterios: JSON.parse(JSON.stringify(CRITERIOS_FABRICA)),
  holguras: HOLGURAS,
  tolAlin: JSON.parse(JSON.stringify(TOL_ALIN)),
  fuenteAlin: FUENTE_ALIN,
  fotosRecep: [...FOTOS_RECEP],
  compCh: [...COMPONENTES.ch],
  compVt: [...COMPONENTES.vt],
  compSum: [...COMPONENTES.sum]
};

/* ---------------------------- Editor de criterios (custom) ---------------------------- */

function filaCrit(pf, f, c, s) {
  const u = ETIQUETA[unidadCaptura(s)];
  const id = (k) => `cr-${pf}-${f.key}-${k}`;
  const inp = (k, val, unit, orig) => `<div class="inp-unit"><input id="${id(k)}" type="text" inputmode="decimal" data-cr="${k}" value="${esc(val ?? '')}"${orig !== undefined ? ` data-orig="${esc(orig)}"` : ''} aria-label="${esc(f.l)}"><span class="unit">${esc(unit)}</span></div>`;
  let val = '';
  if (f.t === 'max' || f.t === 'min') {
    if (f.unit) val = inp(f.t, c[f.t], f.unit);
    else { const t = editarLen(c[f.t], s); val = inp(f.t, t, `${f.t === 'max' ? '≤' : '≥'} ${u}`, t); }
  } else if (f.t === 'porMm') val = inp('porMm', c.porMm, 'por mm');
  else if (f.t === 'tabla') val = inp('factor', c.factor, '× mín.');
  else if (f.t === 'ajuste') val = `<select id="${id('ajuste')}" data-cr="ajuste" aria-label="${esc(f.l)}"><option value="">—</option>${f.opts.map((o) => `<option ${c.ajuste === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  return `<div class="crit-row" data-crk="${f.key}" data-crt="${f.t}">
    <span class="crit-l">${esc(f.l)}</span>
    <div class="crit-v">${val}<input type="text" data-cr="fuente" value="${esc(c.fuente || '')}" placeholder="Fuente" aria-label="Fuente: ${esc(f.l)}"></div>
  </div>`;
}

const criteriosField = {
  key: 'criterios',
  type: 'custom',
  render(vals, s) {
    const C = vals.criterios || {};
    const act = vals.perfil || 'api';
    return `<span class="lbl" id="crit-l">Criterios por perfil</span>
      <div class="seg" role="group" aria-labelledby="crit-l" data-crtab>${PERFILES.map((p) => `<button type="button" data-v="${p.v}" class="${p.v === act ? 'on' : ''}" aria-pressed="${p.v === act}">${esc(p.l.replace(' (petróleo)', ''))}</button>`).join('')}</div>
      ${PERFILES.map((p) => `<div class="crit-pf" data-pf="${p.v}" ${p.v === act ? '' : 'hidden'}>
        <p class="help">${esc(p.normas)}.${p.v === 'oem' ? ' Cargar los valores del manual de cada bomba.' : ''} Vacío = sin criterio.</p>
        ${CRIT_FILAS.map((f) => filaCrit(p.v, f, (C[p.v] || {})[f.key] || {}, s)).join('')}
      </div>`).join('')}`;
  },
  mount(el) {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-crtab] button');
      if (!b) return;
      el.querySelectorAll('[data-crtab] button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      el.querySelectorAll('[data-pf]').forEach((x) => { x.hidden = x.dataset.pf !== b.dataset.v; });
    });
  },
  read(el, vals, s) {
    const out = {};
    el.querySelectorAll('[data-pf]').forEach((pane) => {
      const pf = pane.dataset.pf;
      const prev = (vals.criterios || {})[pf] || {};
      const o = {};
      pane.querySelectorAll('[data-crk]').forEach((row) => {
        const k = row.dataset.crk;
        const t = row.dataset.crt;
        const f = CRIT_FILAS.find((x) => x.key === k);
        const g = (n) => { const i = row.querySelector(`[data-cr="${n}"]`); return i ? i.value.trim() : ''; };
        const c = { fuente: g('fuente') };
        if (t === 'max' || t === 'min') {
          const i = row.querySelector(`[data-cr="${t}"]`);
          if (f.unit) c[t] = g(t);
          else c[t] = i.value.trim() === i.dataset.orig ? ((prev[k] || {})[t] ?? '') : leerLen(i.value, s);
        } else if (t === 'porMm') c.porMm = g('porMm');
        else if (t === 'tabla') { c.tabla = true; c.factor = g('factor'); }
        else if (t === 'ajuste') c.ajuste = g('ajuste');
        const vacio = t === 'tabla' ? false : !(num(c[t]) !== null || (t === 'ajuste' && c.ajuste));
        if (!vacio) o[k] = c;
      });
      o._v = CRIT_V;
      out[pf] = o;
    });
    vals.criterios = out;
  }
};

export const settingsBomba = {
  defaults,
  lists: {
    planta: { label: 'Plantas / instalaciones' },
    fluido: { label: 'Fluidos' },
    fabricante: { label: 'Fabricantes de bombas' }
  },
  sections: [
    {
      title: 'Perfil normativo',
      help: 'Cada informe puede elegir otro en «General». El valor del manual del fabricante siempre manda: en cada medición se puede reemplazar el criterio y el PDF dice «Fabricante».',
      fields: [
        { key: 'perfil', label: 'Perfil por defecto', type: 'seg', options: PERFILES.map((p) => ({ v: p.v, label: p.l.replace(' (petróleo)', '') })) },
        criteriosField
      ]
    },
    {
      title: 'Holguras mínimas de anillos · API 610',
      help: 'Ø del elemento giratorio (cuello del impulsor) desde el que aplica cada holgura, en mm. Sumar 0,13 mm sobre 260 °C o con materiales propensos al gripado (criterio del fabricante en el informe).',
      fields: [
        {
          key: 'holguras', type: 'table', addLabel: 'Agregar fila',
          columns: [{ key: 'desde', label: 'Ø desde (mm)', type: 'number', placeholder: '125' }, { key: 'holgura', label: 'Holgura mín. (mm)', type: 'number', placeholder: '0,43' }]
        }
      ]
    },
    {
      title: 'Tolerancias de alineación',
      help: 'Desalineación máxima aceptable según las rpm del equipo: se usa la fila con las menores rpm que igualen o superen las de la bomba. Paralela en mm; angular en mm por metro (igual a milésimas por pulgada). Si el fabricante del acople da otros valores, cárgalos aquí.',
      fields: [
        {
          key: 'tolAlin', type: 'table', addLabel: 'Agregar fila',
          columns: [{ key: 'rpm', label: 'Hasta rpm', type: 'number', placeholder: '1800' }, { key: 'par', label: 'Paralela (mm)', type: 'number', placeholder: '0,038' }, { key: 'ang', label: 'Angular (mm/m)', type: 'number', placeholder: '0,5' }]
        },
        { key: 'fuenteAlin', label: 'Fuente de las tolerancias', type: 'text' }
      ]
    },
    {
      title: 'Recepción y desarme',
      help: 'Un valor por línea. Los cambios valen para los informes nuevos y para «Cargar componentes» en los que aún no tienen la lista.',
      fields: [
        { key: 'fotosRecep', label: 'Fotos obligatorias de recepción', type: 'list', rows: 8 },
        { key: 'compCh', label: 'Componentes · centrífuga horizontal', type: 'list', rows: 10, help: 'Los que contienen «rodamiento» piden marca y designación y modo de daño.' },
        { key: 'compVt', label: 'Componentes · vertical tipo turbina', type: 'list', rows: 8 },
        { key: 'compSum', label: 'Componentes · sumergible', type: 'list', rows: 8 }
      ]
    },
    {
      title: 'Valores por defecto',
      fields: [
        { key: 'prefijo', label: 'Prefijo del N° de informe', type: 'text', required: true, half: true },
        { key: 'calMeses', label: 'Validez de la calibración', type: 'number', unit: 'meses', required: true, half: true, help: 'Pasado ese tiempo se avisa (no se bloquea).' },
        { key: 'alineacion', label: 'Alineación y arranque encendidos en cada informe nuevo (garantía)', type: 'check' }
      ]
    }
  ]
};
