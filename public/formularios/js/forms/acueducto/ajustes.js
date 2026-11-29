// Inspección Acueducto · tarjetas de Ajustes: semáforo, valores por defecto, línea (manholes y abscisas) y reparto.
import { esc, num, fmt, fmtPK, parsePK } from '../../util.js';
import { icon } from '../../ui.js';

const inp = (id, v, unit = '', ph = '') => `<div class="inp-unit"><input id="${id}" type="text" inputmode="decimal" value="${esc(v ?? '')}" placeholder="${esc(ph)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div>`;
const pkTxt = (v) => { const n = parsePK(v); return n === null ? '' : fmtPK(n); };

function mhRow(m) {
  return `<div class="trow mh-row"><input type="text" data-mhid value="${esc(m.id)}" placeholder="MH-…" aria-label="Manhole"><input type="text" inputmode="decimal" data-mhabs value="${esc(pkTxt(m.abs))}" placeholder="0+000" aria-label="Abscisa"><button type="button" class="icon-btn danger" data-rowdel aria-label="Quitar">${icon.x}</button></div>`;
}
function repRow(x) {
  return `<div class="trow rep-row"><input type="text" data-req value="${esc(x.equipo)}" placeholder="Equipo 1" aria-label="Equipo"><input type="text" data-ren value="${esc(x.entrada)}" placeholder="MH-B" aria-label="Entra por"><input type="text" data-rha value="${esc(x.hacia)}" placeholder="MH-C" aria-label="Hacia"><input type="text" inputmode="decimal" data-rme value="${esc(x.metros)}" placeholder="250" aria-label="Metros"><button type="button" class="icon-btn danger" data-rowdel aria-label="Quitar">${icon.x}</button></div>`;
}

export const settingsAcueducto = {
  render(s) {
    const A = s.acueducto;
    const largo = (parsePK(A.tramoHasta) ?? 0) - (parsePK(A.tramoDesde) ?? 0);
    return `
      <h2 class="list-t">Inspección Acueducto</h2>
      <section class="card">
        <h2>Semáforo de espesores</h2>
        <div class="grid">
          <div class="fld half"><label class="lbl" for="aAm">Amarillo bajo</label>${inp('aAm', A.amarillo, 'mm')}</div>
          <div class="fld half"><label class="lbl" for="aRo">Rojo bajo</label>${inp('aRo', A.rojo, 'mm')}</div>
        </div>
        <p class="help">Lecturas menores que estos valores se pintan de amarillo o rojo. Vacíos = sin semáforo.</p>
      </section>
      <section class="card">
        <h2>Valores por defecto</h2>
        <div class="grid">
          <div class="fld half"><label class="lbl" for="aNom">Espesor nominal</label>${inp('aNom', A.nominal, 'mm')}</div>
          <div class="fld half"><label class="lbl" for="aPaso">Paso entre registros</label>${inp('aPaso', A.paso, 'm')}</div>
          <div class="fld half"><label class="lbl" for="aMeta">Meta por equipo</label>${inp('aMeta', A.meta, 'm')}</div>
          <div class="fld half"><label class="lbl" for="aMin">Tiempo por registro</label>${inp('aMin', A.minReg, 'min')}</div>
          <div class="fld half"><label class="lbl" for="aVel">Velocidad de marcha</label>${inp('aVel', A.vel, 'm/min')}</div>
          <div class="fld half"><span class="lbl">Decimales del medidor UT</span><div class="seg" id="aDec"><button type="button" data-dec="1" class="${A.decimales !== '2' ? 'on' : ''}">1 (8,9)</button><button type="button" data-dec="2" class="${A.decimales === '2' ? 'on' : ''}">2 (8,92)</button></div></div>
        </div>
        <p class="help">Tiempo por registro y velocidad son supuestos para el estimado; dentro del tubo manda el ritmo real.</p>
      </section>
      <section class="card">
        <h2>Línea</h2>
        <div class="grid">
          <div class="fld half"><label class="lbl" for="aLin">Nombre de la línea</label><input id="aLin" type="text" value="${esc(A.linea)}"></div>
          <div class="fld half"><label class="lbl" for="aCli">Cliente</label><input id="aCli" type="text" value="${esc(A.cliente)}"></div>
        </div>
        <span class="lbl">Manholes y su abscisa en la línea</span>
        <div class="trow hd"><span>Manhole</span><span>Abscisa</span><span></span></div>
        <div id="aMhs">${(A.manholes || []).map(mhRow).join('')}</div>
        <button type="button" class="btn dash sm" id="aMhAdd">${icon.plus} Agregar manhole</button>
        <div class="grid">
          <div class="fld half"><label class="lbl" for="aDes">Tramo a inspeccionar: desde</label><input id="aDes" type="text" inputmode="decimal" value="${esc(pkTxt(A.tramoDesde))}" placeholder="0+450"></div>
          <div class="fld half"><label class="lbl" for="aHas">hasta</label><input id="aHas" type="text" inputmode="decimal" value="${esc(pkTxt(A.tramoHasta))}" placeholder="1+130"></div>
        </div>
        <p class="help">Valores aproximados (D-089), editables. Tramo actual: ${esc(fmt(largo, 0))} m. Con las abscisas, cada progresiva se ubica en la línea para el consolidado.</p>
      </section>
      <section class="card">
        <h2>Reparto de los equipos</h2>
        <div class="trow rep-row hd"><span>Equipo</span><span>Entra por</span><span>Hacia</span><span>m</span><span></span></div>
        <div id="aReps">${(A.reparto || []).map(repRow).join('')}</div>
        <button type="button" class="btn dash sm" id="aRepAdd">${icon.plus} Agregar fila</button>
        <p class="help">Se ofrece como sugerencia en el paso «Manhole» de cada inspección.</p>
      </section>`;
  },

  mount(root) {
    root.addEventListener('click', (e) => {
      if (e.target.closest('#aMhAdd')) root.querySelector('#aMhs').insertAdjacentHTML('beforeend', mhRow({ id: '', abs: '' }));
      if (e.target.closest('#aRepAdd')) root.querySelector('#aReps').insertAdjacentHTML('beforeend', repRow({ equipo: '', entrada: '', hacia: '', metros: '' }));
      const del = e.target.closest('[data-rowdel]');
      if (del) del.closest('.trow').remove();
      const dec = e.target.closest('[data-dec]');
      if (dec) root.querySelectorAll('[data-dec]').forEach((b) => b.classList.toggle('on', b === dec));
    });
  },

  read(root, s) {
    const A = s.acueducto;
    const v = (id) => root.querySelector('#' + id).value.trim();
    A.amarillo = v('aAm');
    A.rojo = v('aRo');
    A.nominal = v('aNom') || A.nominal;
    A.paso = v('aPaso') || A.paso;
    A.meta = v('aMeta') || A.meta;
    A.minReg = v('aMin') || A.minReg;
    A.vel = v('aVel') || A.vel;
    A.decimales = root.querySelector('[data-dec].on')?.dataset.dec || '1';
    A.linea = v('aLin');
    A.cliente = v('aCli');
    A.manholes = [...root.querySelectorAll('.mh-row')].map((r) => ({
      id: r.querySelector('[data-mhid]').value.trim(),
      abs: String(parsePK(r.querySelector('[data-mhabs]').value) ?? '')
    })).filter((m) => m.id);
    A.tramoDesde = String(parsePK(v('aDes')) ?? '');
    A.tramoHasta = String(parsePK(v('aHas')) ?? '');
    A.reparto = [...root.querySelectorAll('#aReps .rep-row')].map((r) => ({
      equipo: r.querySelector('[data-req]').value.trim(),
      entrada: r.querySelector('[data-ren]').value.trim(),
      hacia: r.querySelector('[data-rha]').value.trim(),
      metros: String(num(r.querySelector('[data-rme]').value) ?? '')
    })).filter((x) => x.equipo);
  }
};
