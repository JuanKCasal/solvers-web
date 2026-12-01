// Mantenimiento de bombas · paso «Sitio y desmontaje» (propuesta §3.2): verificaciones con la bomba parada y bloqueada,
// encontradas antes de desmontar: pata coja por pata (bomba y motor), tensión de tuberías y alineación.
// Las lecturas con la bomba operando, la base y las fotos son campos del esquema (schema.js).
import { getSettings } from '../../storage.js';
import { esc, num, fmt, getPath, setPath } from '../../util.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen, fmtLen } from '../../unidades.js';
import { sitioStats, PATAS, ALIN_FILAS, METODOS_ALIN, critTxt, resTxt, resCls } from './calc.js';

/** Unidad de la desalineación angular: mm/m es igual a milésimas por pulgada (mismo número). */
export const angUnidad = (s) => (unidadCaptura(s) === 'mm' ? 'mm/m' : 'mils/pulg');
const pill = (r, extra = '') => (r === null ? '' : `<span class="pill ${resCls(r)}">${extra}${resTxt(r)}</span>`);

export function slotSitio(el, ctx) {
  const d = ctx.d;
  if (!d.sitio || typeof d.sitio !== 'object') d.sitio = {};
  const S = d.sitio;
  if (!S.pc || typeof S.pc !== 'object') S.pc = {};
  ['b', 'm'].forEach((g) => { if (!Array.isArray(S.pc[g])) S.pc[g] = ['', '', '', '']; });
  if (!S.ten || typeof S.ten !== 'object') S.ten = {};
  if (!S.alin || typeof S.alin !== 'object') S.alin = {};

  function render() {
    const s = getSettings();
    const u = ETIQUETA[unidadCaptura(s)];
    const st = sitioStats(d, s);
    const inp = (p, lab, ang = false) => `<input type="text" inputmode="decimal" data-sp="${p}" ${ang ? 'data-ang="1"' : 'data-len="1"'} value="${esc(ang ? getPath(S, p) || '' : editarLen(getPath(S, p), s))}" aria-label="${esc(lab)}">`;
    const pata = (g, i, nom) => `<label class="ft" data-r="pc.${g}.${i}"><span>${PATAS[i]}</span>${inp(`pc.${g}.${i}`, `Pata coja ${nom} ${PATAS[i]}`)}</label>`;
    const tension = (k, lab) => `<div class="fld half"><label class="lbl" for="sp-ten-${k}">${lab}</label><div class="inp-unit">${inp(`ten.${k}`, lab).replace('<input ', `<input id="sp-ten-${k}" `)}<span class="unit">${esc(u)}</span></div><small class="help" data-rt="ten.${k}"></small></div>`;
    const A = S.alin;
    el.innerHTML = `
      <h3 class="sub">Pata coja <span data-pill="pc">${pill(st.rPC)}</span></h3>
      <p class="help">Holgura bajo cada pata al aflojar su perno (${esc(u)}). Criterio ${esc(critTxt(st.cPC, null, s))}${st.cPC && st.cPC.fuente ? ` · ${esc(st.cPC.fuente)}` : ''}.</p>
      <div class="feet">
        <div class="foot-g"><span class="lbl">Bomba</span><div class="foot4">${PATAS.map((_, i) => pata('b', i, 'bomba')).join('')}</div></div>
        <div class="foot-g"><span class="lbl">Motor</span><div class="foot4">${PATAS.map((_, i) => pata('m', i, 'motor')).join('')}</div></div>
      </div>
      <h3 class="sub">Tensión de tuberías <span data-pill="ten">${pill(st.rTen)}</span></h3>
      <p class="help">Movimiento del eje (comparador en el acople) al soltar los pernos de cada brida. Criterio ${esc(critTxt(st.cTen, null, s))}${st.cTen && st.cTen.fuente ? ` · ${esc(st.cTen.fuente)}` : ''}.</p>
      <div class="grid">${tension('suc', 'Brida de succión')}${tension('des', 'Brida de descarga')}</div>
      <h3 class="sub">Alineación encontrada <span data-pill="alin">${pill(st.rAlin)}</span></h3>
      <div class="grid">
        <div class="fld"><span class="lbl" id="sp-met">Método</span><div class="seg" role="group" aria-labelledby="sp-met">${METODOS_ALIN.map((m) => `<button type="button" data-spm="${esc(m)}" class="${A.metodo === m ? 'on' : ''}" aria-pressed="${A.metodo === m}">${esc(m)}</button>`).join('')}</div></div>
      </div>
      <div class="card alin">${ALIN_FILAS.map((f) => `<div class="alr" data-r="alin.${f.k}">
          <label class="alr-l" for="sp-alin-${f.k}">${esc(f.l)}</label>
          <div class="inp-unit">${inp(`alin.${f.k}`, f.l, f.tipo === 'ang').replace('<input ', `<input id="sp-alin-${f.k}" `)}<span class="unit">${esc(f.tipo === 'ang' ? angUnidad(s) : u)}</span></div>
          <span class="alr-t" data-tol="${f.tipo}"></span><span class="alr-r" data-res="alin.${f.k}"></span></div>`).join('')}
        <p class="help" data-tolhelp></p></div>`;
    paint();
  }

  /** Actualiza resultados y colores sin redibujar los campos (no se pierde el foco). */
  function paint() {
    const s = getSettings();
    const st = sitioStats(d, s);
    ['b', 'm'].forEach((g) => st.pc[g].forEach((x, i) => {
      const c = el.querySelector(`[data-r="pc.${g}.${i}"]`);
      if (c) { c.classList.toggle('x', x.r === false); c.classList.toggle('ok', x.r === true); }
    }));
    ['suc', 'des'].forEach((k) => {
      const h = el.querySelector(`[data-rt="ten.${k}"]`);
      const x = st.ten[k];
      if (h) { h.textContent = x.v !== null ? `${fmtLen(x.v, s)}${x.r !== null ? ' ' + resTxt(x.r) : ''}` : ''; h.className = `help ${x.r === false ? 'warn-t' : ''}`; }
    });
    const tol = st.tol;
    el.querySelectorAll('[data-tol]').forEach((td) => {
      const t = td.dataset.tol;
      td.textContent = tol && !tol.pend ? (t === 'par' ? `≤ ${fmtLen(tol.par, s, { ambas: false })}` : `≤ ${fmt(tol.ang, 2)} ${angUnidad(s)}`) : '—';
    });
    ALIN_FILAS.forEach((f) => {
      const x = st.alin[f.k];
      const tr = el.querySelector(`[data-r="alin.${f.k}"]`);
      if (tr) tr.classList.toggle('x', x.r === false);
      const r = el.querySelector(`[data-res="alin.${f.k}"]`);
      if (r) r.innerHTML = pill(x.r);
    });
    const th = el.querySelector('[data-tolhelp]');
    if (th) {
      th.textContent = !tol ? 'Sin tabla de tolerancias en ⚙.'
        : tol.pend ? `${tol.pend}: con ellas se elige la tolerancia.`
          : `Tolerancia para ${fmt(tol.rpm, 0)} rpm (fila «hasta ${fmt(tol.fila, 0)} rpm»${tol.mayor ? ', las rpm superan la tabla' : ''}) · ${tol.fuente}. Se compara el valor absoluto; el signo indica el sentido.`;
    }
    const pills = { pc: st.rPC, ten: st.rTen, alin: st.rAlin };
    el.querySelectorAll('[data-pill]').forEach((p) => { p.innerHTML = pill(pills[p.dataset.pill]); });
  }

  el.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.dataset.sp) return;
    const s = getSettings();
    setPath(S, t.dataset.sp, t.dataset.ang ? (num(t.value) !== null ? fmt(num(t.value), 3) : '') : leerLen(t.value, s));
    ctx.changed('sitio');
    paint();
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-spm]');
    if (!b) return;
    S.alin.metodo = S.alin.metodo === b.dataset.spm ? '' : b.dataset.spm;
    el.querySelectorAll('[data-spm]').forEach((x) => { const on = x.dataset.spm === S.alin.metodo; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    ctx.changed('sitio');
  });

  render();
  return {
    refresh(k) {
      if (k === 'sitio' || k === 'fotos') return;
      if (k === 'perfil') render();
      else if (k === undefined || k === 'bomba.rpm') paint();
    }
  };
}
