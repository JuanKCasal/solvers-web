// Mantenimiento de bombas · paso «Montaje y alineación» (propuesta §3.12). Partes especiales del paso:
// - slotMontaVerif: pata coja por pata (bomba y motor) y tensión de tuberías «dejado», con los mismos criterios del paso Sitio.
// - slotMontaAlin: método y alineación en tres columnas (encontrada al montar, objetivo en frío por crecimiento térmico y
//   dejada); la desviación (dejada − objetivo) se compara con la tolerancia por rpm de ⚙ (la misma del paso Sitio).
// Base, lechada, nivel, torques, acople, giro del motor, guarda y fotos son campos del esquema (schema.js).
import { getSettings } from '../../storage.js';
import { esc, num, fmt, getPath, setPath } from '../../util.js';
import { unidadCaptura, ETIQUETA, editarLen, leerLen, fmtLen } from '../../unidades.js';
import { montaStats, montaBase, PATAS, ALIN_FILAS, METODOS_ALIN, critTxt, resTxt, resCls } from './calc.js';
import { angUnidad } from './sitio.js';

const pill = (r) => (r === null || r === undefined ? '' : `<span class="pill ${resCls(r)}">${resTxt(r)}</span>`);
const COLS = [{ k: 'enc', l: 'Encontrada' }, { k: 'obj', l: 'Objetivo' }, { k: 'dej', l: 'Dejada' }];
const CORTO = { vp: ['Vertical', 'paralela'], va: ['Vertical', 'angular'], hp: ['Horizontal', 'paralela'], ha: ['Horizontal', 'angular'] };

/** Escribe en d.monta el valor de un campo propio (longitud en mm o angular en mm/m). */
function leer(M, t, s) {
  setPath(M, t.dataset.mp, t.dataset.ang ? (num(t.value) !== null ? fmt(num(t.value), 3) : '') : leerLen(t.value, s));
}
const inp = (M, p, lab, s, ang = false, id = '') => `<input type="text" inputmode="decimal"${id ? ` id="${id}"` : ''} data-mp="${p}" ${ang ? 'data-ang="1"' : 'data-len="1"'} value="${esc(ang ? getPath(M, p) || '' : editarLen(getPath(M, p), s))}" aria-label="${esc(lab)}">`;

export function slotMontaVerif(el, ctx) {
  const d = ctx.d;
  const M = montaBase(d);

  function render() {
    const s = getSettings();
    const u = ETIQUETA[unidadCaptura(s)];
    const st = montaStats(d, s);
    const pata = (g, i, nom) => `<label class="ft" data-r="pc.${g}.${i}"><span>${PATAS[i]}</span>${inp(M, `pc.${g}.${i}`, `Pata coja ${nom} ${PATAS[i]} (dejado)`, s)}</label>`;
    const tension = (k, lab) => `<div class="fld half"><label class="lbl" for="mp-ten-${k}">${lab}</label><div class="inp-unit">${inp(M, `ten.${k}`, lab, s, false, `mp-ten-${k}`)}<span class="unit">${esc(u)}</span></div><small class="help" data-rt="ten.${k}"></small></div>`;
    el.innerHTML = `
      <h3 class="sub">Pata coja <span data-pill="pc">${pill(st.rPC)}</span></h3>
      <p class="help">Holgura bajo cada pata al aflojar su perno, ya corregida con calzas (${esc(u)}). Criterio ${esc(critTxt(st.cPC, null, s))}${st.cPC && st.cPC.fuente ? ` · ${esc(st.cPC.fuente)}` : ''}.</p>
      <div class="feet">
        <div class="foot-g"><span class="lbl">Bomba</span><div class="foot4">${PATAS.map((_, i) => pata('b', i, 'bomba')).join('')}</div></div>
        <div class="foot-g"><span class="lbl">Motor</span><div class="foot4">${PATAS.map((_, i) => pata('m', i, 'motor')).join('')}</div></div>
      </div>
      <h3 class="sub">Tensión de tuberías <span data-pill="ten">${pill(st.rTen)}</span></h3>
      <p class="help">Movimiento del eje (comparador en el acople) al apretar los pernos de cada brida. Criterio ${esc(critTxt(st.cTen, null, s))}${st.cTen && st.cTen.fuente ? ` · ${esc(st.cTen.fuente)}` : ''}.</p>
      <div class="grid">${tension('suc', 'Brida de succión')}${tension('des', 'Brida de descarga')}</div>`;
    paint();
  }

  /** Actualiza resultados y colores sin redibujar los campos (no se pierde el foco). */
  function paint() {
    const s = getSettings();
    const st = montaStats(d, s);
    ['b', 'm'].forEach((g) => st.pc[g].forEach((x, i) => {
      const c = el.querySelector(`[data-r="pc.${g}.${i}"]`);
      if (c) { c.classList.toggle('x', x.r === false); c.classList.toggle('ok', x.r === true); }
    }));
    ['suc', 'des'].forEach((k) => {
      const h = el.querySelector(`[data-rt="ten.${k}"]`);
      const x = st.ten[k];
      if (h) { h.textContent = x.v !== null ? `${fmtLen(x.v, s)}${x.r !== null ? ' ' + resTxt(x.r) : ''}` : ''; h.className = `help ${x.r === false ? 'warn-t' : ''}`; }
    });
    const pills = { pc: st.rPC, ten: st.rTen };
    el.querySelectorAll('[data-pill]').forEach((p) => { p.innerHTML = pill(pills[p.dataset.pill]); });
  }

  el.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.dataset.mp) return;
    leer(M, t, getSettings());
    ctx.changed('monta');
    paint();
  });

  render();
  return {
    refresh(k) {
      if (k === 'monta' || k === 'fotos') return;
      if (k === undefined || k === 'perfil') render();
    }
  };
}

export function slotMontaAlin(el, ctx) {
  const d = ctx.d;
  const M = montaBase(d);

  function render() {
    const s = getSettings();
    const u = ETIQUETA[unidadCaptura(s)];
    const A = M.alin;
    el.innerHTML = `
      <div class="grid">
        <div class="fld"><span class="lbl" id="mp-met">Método</span><div class="seg" role="group" aria-labelledby="mp-met">${METODOS_ALIN.map((m) => `<button type="button" data-mpm="${esc(m)}" class="${A.metodo === m ? 'on' : ''}" aria-pressed="${A.metodo === m}">${esc(m)}</button>`).join('')}</div></div>
      </div>
      <h3 class="sub">Alineación <span data-pill="alin"></span></h3>
      <p class="help">Paralela en ${esc(u)}, angular en ${esc(angUnidad(s))}, con su signo. <b>Objetivo</b>: lectura en frío que pide el fabricante por crecimiento térmico (vacío = 0).</p>
      <div class="tt at"><div class="tt-h" aria-hidden="true"><span></span>${COLS.map((c) => `<span>${c.l}</span>`).join('')}<span></span></div>
        ${ALIN_FILAS.map((f) => `<div class="tt-r" data-r="${f.k}">
          <span class="at-l">${CORTO[f.k][0]}<br>${CORTO[f.k][1]}<small>${esc(f.tipo === 'ang' ? angUnidad(s) : u)}</small></span>
          ${COLS.map((c) => inp(M, `alin.${c.k}.${f.k}`, `${f.l} · ${c.l.toLowerCase()} (${f.tipo === 'ang' ? angUnidad(s) : u})`, s, f.tipo === 'ang')).join('')}
          <span class="at-r" data-res="${f.k}"></span></div>`).join('')}</div>
      <p class="help" data-tolhelp></p>`;
    paint();
  }

  function paint() {
    const s = getSettings();
    const st = montaStats(d, s);
    const tol = st.tol;
    ALIN_FILAS.forEach((f) => {
      const x = st.alin[f.k];
      const dej = el.querySelector(`[data-mp="alin.dej.${f.k}"]`);
      if (dej) dej.classList.toggle('x', x.r === false);
      const r = el.querySelector(`[data-res="${f.k}"]`);
      if (r) r.innerHTML = pill(x.r);
    });
    const p = el.querySelector('[data-pill="alin"]');
    if (p) p.innerHTML = pill(st.rAlin);
    const th = el.querySelector('[data-tolhelp]');
    if (!th) return;
    if (!tol) { th.textContent = 'Sin tabla de tolerancias en ⚙.'; return; }
    if (tol.pend) { th.textContent = `${tol.pend}: con ellas se elige la tolerancia.`; return; }
    const fuera = Object.values(st.alin).filter((x) => x.rEnc === false).length;
    th.textContent = `Tolerancia para ${fmt(tol.rpm, 0)} rpm: paralela ≤ ${fmtLen(tol.par, s, { ambas: false })}, angular ≤ ${fmt(tol.ang, 2)} ${angUnidad(s)} (fila «hasta ${fmt(tol.fila, 0)} rpm»${tol.mayor ? ', las rpm superan la tabla' : ''}) · ${tol.fuente}. Se evalúa la dejada: |dejada − objetivo|.${fuera ? ` Encontrada: ${fuera} fuera de tolerancia (normal antes de corregir).` : ''}`;
  }

  el.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.dataset.mp) return;
    leer(M, t, getSettings());
    ctx.changed('monta');
    paint();
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mpm]');
    if (!b) return;
    M.alin.metodo = M.alin.metodo === b.dataset.mpm ? '' : b.dataset.mpm;
    el.querySelectorAll('[data-mpm]').forEach((x) => { const on = x.dataset.mpm === M.alin.metodo; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    ctx.changed('monta');
  });

  render();
  return {
    refresh(k) {
      if (k === 'monta' || k === 'fotos') return;
      if (k === undefined || k === 'perfil') render();
      else if (k === 'bomba.rpm') paint();
    }
  };
}
