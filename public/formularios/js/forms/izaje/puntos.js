// Levantamiento izaje · fichas de puntos (orejas, orejetas, muñones, otros): ubicación por método directo o indirecto,
// dimensiones, estado y fotos/croquis. Lista agrupada; la ficha se abre en una hoja y se guarda con «Guardar».
import { openSheet, confirmBox, toast, icon } from '../../ui.js';
import { delFoto } from '../../photos.js';
import { esc, uid, num } from '../../util.js';
import { slotMedios } from './medios.js';
import {
  GRUPOS, SUPERFICIES, PLANO, catalogo, anguloPunto, cotaPunto, cotaRelPunto, radioSup, radioEsMedido, supGrupo,
  dif180, inclinacion, fmtAng, fmtMm, fmtSig, puntosStats
} from './calc.js';

export const ESTADOS = ['Bueno', 'Deformada', 'Corrosión', 'Fisura', 'No accesible'];
const nuevo = (base = {}) => ({ id: uid(), grupo: 'otro', nombre: '', existe: '', angM: 'directo', desde: 'ref', lado: '+', elM: 'directo', fotos: [], ...base });

export function resumenPunto(d, p) {
  const a = anguloPunto(d, p);
  const z = cotaPunto(d, p);
  const zr = z === null ? cotaRelPunto(d, p) : null;
  const pa = p.plano && p.plano.ang !== undefined ? p.plano.ang : null;
  return [
    a !== null ? `${fmtAng(a)}${pa !== null ? ` (plano ${pa}°, ${fmtSig(dif180(a - pa), 1, '°')})` : ''}` : pa !== null ? `plano ≈ ${pa}°` : '',
    z !== null ? `EL ${fmtMm(z)}` : zr !== null ? `${fmtSig(zr)} s/ nivel` : '',
    (p.fotos || []).length ? `${p.fotos.length} img.` : ''
  ].filter(Boolean).join(' · ');
}
const pillPunto = (p) => (p.existe === 'No' ? ['lv2', 'No existe'] : p.estado && p.estado !== 'Bueno' ? ['lv1', p.estado] : p.existe === 'Sí' ? ['lv0', p.estado || 'Existe'] : p.existe === 'No se ve' ? ['az', 'No se ve'] : ['', 'Pendiente']);

/** Lista de puntos de los grupos indicados (o = { grupos: [...] }). */
export function slotPuntos(el, ctx, o = {}) {
  const d = ctx.d;
  if (!Array.isArray(d.puntos)) d.puntos = [];
  const grupos = GRUPOS.filter((g) => !o.grupos || o.grupos.includes(g.v));
  function render() {
    const cat = catalogo().filter((c) => grupos.some((g) => g.v === c.grupo));
    const faltan = cat.filter((c) => !d.puntos.some((p) => p.nombre === c.nombre));
    const st = puntosStats(d);
    el.innerHTML = `
      ${grupos.map((g) => {
        const L = d.puntos.map((p, i) => ({ p, i })).filter(({ p }) => p.grupo === g.v);
        if (!L.length) return '';
        return `<h4 class="sub-s">${esc(g.l)}</h4><div class="comps">${L.map(({ p, i }) => {
          const [cls, txt] = pillPunto(p);
          return `<button type="button" class="li comp" data-pt="${i}"><span class="tx"><b>${esc(p.nombre || 'Sin nombre')}</b>${esc(resumenPunto(d, p) || 'Sin medir')}</span><span class="pill ${cls}">${esc(txt)}</span></button>`;
        }).join('')}</div>`;
      }).join('')}
      ${faltan.length ? `<button type="button" class="btn secondary" data-pcargar>${icon.plus} Cargar ${faltan.length} punto${faltan.length > 1 ? 's' : ''} de los planos</button>` : ''}
      <div class="row2"><button type="button" class="btn ghost sm" data-padd>${icon.plus} Agregar punto no previsto</button></div>
      ${o.giro && st.nGiroA ? `<p class="help">Giro aparente del riser según ${st.nGiroA} orejeta${st.nGiroA > 1 ? 's' : ''} A medida${st.nGiroA > 1 ? 's' : ''}: <b>${fmtSig(st.giroA, 1, '°')}</b> respecto a los planos (solo válido si los ángulos de plano son confiables).</p>` : ''}`;
  }
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-pcargar]')) {
      catalogo().filter((c) => grupos.some((g) => g.v === c.grupo) && !d.puntos.some((p) => p.nombre === c.nombre))
        .forEach((c) => d.puntos.push(nuevo({ ...c, sup: supGrupo(c.grupo) })));
      ctx.changed('puntos');
      render();
      return;
    }
    if (e.target.closest('[data-padd]')) { ficha(ctx, null, grupos[0].v, render); return; }
    const b = e.target.closest('[data-pt]');
    if (b) ficha(ctx, +b.dataset.pt, null, render);
  });
  render();
  return { refresh: () => render() };
}

/* ------------------------------ Ficha ------------------------------ */

const inp = (k, label, x, o = {}) => `<div class="fld ${o.half ? 'half' : ''} ${o.third ? 'third' : ''}" ${o.wk ? `data-when="${o.wk}"` : ''}><label class="lbl" for="x-${k}">${esc(label)}</label><div class="inp-unit"><input id="x-${k}" type="text" ${o.txt ? '' : 'inputmode="decimal"'} data-x="${k}" value="${esc(x[k] ?? '')}" placeholder="${esc(o.ph || '')}">${o.u ? `<span class="unit">${esc(o.u)}</span>` : ''}</div>${o.help ? `<small class="help">${esc(o.help)}</small>` : ''}</div>`;
const seg = (k, label, opts, x, o = {}) => `<div class="fld ${o.half ? 'half' : ''}" ${o.wk ? `data-when="${o.wk}"` : ''}><span class="lbl">${esc(label)}</span><div class="seg wrap" role="group" data-xs="${k}">${opts.map((op) => { const v = typeof op === 'object' ? op.v : op; const l = typeof op === 'object' ? op.l : op; return `<button type="button" data-v="${esc(v)}" class="${x[k] === v ? 'on' : ''}" aria-pressed="${x[k] === v}">${esc(l)}</button>`; }).join('')}</div>${o.help ? `<small class="help">${esc(o.help)}</small>` : ''}</div>`;
const sel = (k, label, opts, x, o = {}) => `<div class="fld ${o.half ? 'half' : ''}" ${o.wk ? `data-when="${o.wk}"` : ''}><label class="lbl" for="x-${k}">${esc(label)}</label><select id="x-${k}" data-x="${k}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(x[k] ?? '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;

function ficha(ctx, i, grupo0, onDone) {
  const d = ctx.d;
  const orig = i === null ? nuevo({ grupo: grupo0, sup: supGrupo(grupo0) }) : d.puntos[i];
  const x = JSON.parse(JSON.stringify(orig));
  if (!Array.isArray(x.fotos)) x.fotos = [];
  if (!x.sup) x.sup = supGrupo(x.grupo);
  const fotos0 = new Set((orig.fotos || []).map((f) => f.id));
  const otros = d.puntos.filter((p) => p.id !== x.id);
  const optsDesde = [['ref', 'Marca de referencia (0)'], ...otros.map((p) => [p.id, p.nombre || 'Sin nombre'])];
  const plenum = () => x.grupo === 'plenum';

  const body = `<div class="grid">
    ${inp('nombre', 'Punto', x, { txt: true, ph: 'P-3, A-1, cartela…', half: true })}
    ${sel('grupo', 'Grupo', GRUPOS.map((g) => [g.v, g.l]), x, { half: true })}
    ${x.plano && x.plano.txt ? `<p class="note">Plano: ${esc(x.plano.txt)}</p>` : ''}
    ${seg('existe', '¿Existe?', ['Sí', 'No', 'No se ve'], x)}
    <h3 class="sub">Ubicación en planta</h3>
    ${seg('angM', 'Cómo se mide el ángulo', [{ v: 'directo', l: 'Ángulo' }, { v: 'arco', l: 'Arco (cinta)' }, { v: 'cuerda', l: 'Cuerda (recta)' }], x, { help: 'Arco: cinta sobre la superficie desde la base. Cuerda: distancia recta (láser o cinta) desde la base.' })}
    ${inp('ang', 'Ángulo de planta', x, { u: '°', wk: 'directo' })}
    ${inp('arco', 'Arco medido sobre la superficie', x, { u: 'mm', wk: 'arco', half: true })}
    ${inp('cuerda', 'Cuerda medida', x, { u: 'mm', wk: 'cuerda', half: true })}
    ${sel('sup', 'Superficie / radio', SUPERFICIES.map((s) => [s.v, s.l]), x, { wk: 'ind', half: true })}
    ${inp('rOtro', 'Radio', x, { u: 'mm', wk: 'rotro', half: true })}
    ${sel('desde', 'Medido desde', optsDesde, x, { wk: 'ind', half: true })}
    ${seg('lado', 'Hacia', [{ v: '+', l: '+ (sentido de los ángulos)' }, { v: '−', l: '− (contrario)' }], x, { wk: 'ind', half: true })}
    ${inp('rad', 'Separación de la pared al centro del ojo', x, { u: 'mm', half: true, help: 'Opcional: radial, desde la cara exterior de la superficie.' })}
    <div class="fld"><div class="inp auto" id="x-angRes">–</div></div>
    <h3 class="sub">Cota del centro del ojo</h3>
    ${seg('elM', 'Cómo se mide la cota', [{ v: 'directo', l: 'EL directa' }, { v: 'nivel', l: 'Desde el nivel de ref.' }, { v: 'punto', l: 'Desde otro punto' }], x)}
    ${inp('el', 'EL', x, { u: 'mm', wk: 'eldir', half: true })}
    ${inp('dz', 'Distancia vertical (+ arriba, − abajo)', x, { u: 'mm', wk: 'eldz', half: true })}
    ${sel('desdeZ', 'Desde el punto', otros.map((p) => [p.id, p.nombre || 'Sin nombre']).concat([['', '—']]), x, { wk: 'elpt', half: true })}
    <div class="fld"><div class="inp auto" id="x-elRes">–</div></div>
    <h3 class="sub">Dimensiones</h3>
    ${seg('orient', 'Plano de la placa', ['Tangencial', 'Radial', 'Otra'], x, { help: 'Tangencial: paralela a la pared (agujero de eje radial).' })}
    ${inp('esp', 'Espesor placa', x, { u: 'mm', third: true })}${inp('ancho', 'Ancho', x, { u: 'mm', third: true })}${inp('alto', 'Alto', x, { u: 'mm', third: true })}
    ${inp('agujero', 'Ø agujero', x, { u: 'mm', third: true })}${inp('bordeOjo', 'Ojo a borde', x, { u: 'mm', third: true, help: 'Centro del agujero al borde de la placa' })}${inp('refEsp', 'Refuerzos del ojo', x, { u: 'mm', third: true, ph: 'esp. c/u', help: 'Espesor de cada refuerzo' })}
    ${inp('refuerzos', 'Refuerzos y placa base (descripción)', x, { txt: true, ph: '2 × 1/2" Ø150; placa base 400×400×20…' })}
    ${inp('soldadura', 'Soldaduras (tamaño del filete, dónde corre)', x, { txt: true, ph: 'filete 5/8" todo alrededor…' })}
    ${inp('traslape', 'Traslape oreja–faldón (V9)', x, { u: 'mm', half: true, wk: 'plenum', help: `Válido ${PLANO.traslape[0]}–${PLANO.traslape[1]} mm (${PLANO.traslapeDorso} si hay filete por el dorso).` })}
    ${seg('dorso', 'Filete por el dorso, en el borde del faldón', ['Sí', 'No', 'No se ve'], x, { half: true, wk: 'plenum' })}
    ${inp('libre', 'Espacio libre detrás de la oreja', x, { u: 'mm', half: true, wk: 'plenum', help: `Bajo el borde del faldón. Mínimo ${PLANO.libreDetras} mm.` })}
    <div class="fld" data-when="plenum"><div class="inp auto" id="x-plRes">–</div></div>
    <h3 class="sub">Plomo con plomada</h3>
    ${inp('plH', 'Altura entre lecturas', x, { u: 'mm', half: true })}${inp('plDx', 'Desplazamiento horizontal', x, { u: 'mm', half: true, help: 'Diferencia entre la lectura de arriba y la de abajo.' })}
    <div class="fld"><div class="inp auto" id="x-plomo">–</div></div>
    <h3 class="sub">Estado</h3>
    ${seg('estado', 'Estado visual', ESTADOS, x)}
    <div class="fld"><label class="lbl" for="x-obs">Observación / otras medidas</label><textarea id="x-obs" data-x="obs" rows="3" placeholder="Cualquier medida que no esté en el formulario: descríbela aquí o haz un croquis.">${esc(x.obs || '')}</textarea></div>
    <div class="fld"><span class="lbl">Fotos y croquis</span><div id="x-fotos"></div></div>
  </div>`;

  const { el: sh, close } = openSheet({
    title: i === null ? 'Punto nuevo' : esc(x.nombre || 'Punto'),
    body,
    cls: 'tall',
    foot: `${i === null ? '' : `<button type="button" class="btn ghost danger-t" data-pdel>${icon.trash} Quitar</button>`}<button type="button" class="btn ghost" data-sclose>Cancelar</button><button type="button" class="btn primary" data-ok>Guardar</button>`,
    onClose: (why) => { if (why !== 'ok') x.fotos.filter((f) => !fotos0.has(f.id)).forEach((f) => delFoto(f.id).catch(() => null)); }
  });
  slotMedios(sh.querySelector('#x-fotos'), { rec: ctx.rec, changed: () => {} }, { lista: () => x.fotos, cap: x.nombre, boton: 'Foto con escala', diferir: true, ayuda: 'Pon la cinta o una regla en la foto. Usa el croquis para cualquier medida distinta.' });

  function actualizar() {
    const ind = x.angM !== 'directo';
    const W = { directo: x.angM === 'directo', arco: x.angM === 'arco', cuerda: x.angM === 'cuerda', ind, rotro: ind && x.sup === 'otro', eldir: (x.elM || 'directo') === 'directo', eldz: x.elM === 'nivel' || x.elM === 'punto', elpt: x.elM === 'punto', plenum: plenum() };
    sh.querySelectorAll('[data-when]').forEach((f) => { f.hidden = !W[f.dataset.when]; });
    const tmp = { ...d, puntos: [...otros, x] };
    const a = anguloPunto(tmp, x);
    const pa = x.plano && x.plano.ang !== undefined ? x.plano.ang : null;
    const r = ind ? radioSup(d, x.sup, x.rOtro) : null;
    sh.querySelector('#x-angRes').innerHTML = a === null
      ? (ind && !r ? '<span class="warn-t">Falta el radio: mide la circunferencia en Referencias o escribe el radio.</span>' : ind && num((d.ref || {}).ang0) === null && x.desde === 'ref' ? '<span class="warn-t">Falta el ángulo de la marca de referencia (Referencias).</span>' : 'Ángulo: –')
      : `<span class="auto-txt"><b>θ = ${fmtAng(a)}</b>${pa !== null ? ` · plano ${pa}° · dif. ${fmtSig(dif180(a - pa), 1, '°')}` : ''}${ind ? `<small>R = ${fmtMm(r)}${radioEsMedido(d, x.sup) ? ' (medido)' : ' (de plano)'}</small>` : ''}</span>`;
    const z = cotaPunto(tmp, x);
    const zr = z === null ? cotaRelPunto(tmp, x) : null;
    sh.querySelector('#x-elRes').innerHTML = z !== null ? `<b>EL ${fmtMm(z)}</b>` : zr !== null ? `<span class="auto-txt"><b>${fmtSig(zr)} sobre el nivel de referencia</b><small>Escribe la EL del nivel en Referencias para tener la absoluta.</small></span>` : 'Cota: –';
    const tr = num(x.traslape); const lb = num(x.libre);
    const lim = x.dorso === 'Sí' ? PLANO.traslapeDorso : PLANO.traslape[1];
    const okT = tr === null ? null : tr >= PLANO.traslape[0] && tr <= lim;
    const okL = lb === null ? null : lb >= PLANO.libreDetras;
    sh.querySelector('#x-plRes').innerHTML = tr === null && lb === null ? 'V9 y espacio libre: –'
      : `${tr !== null ? `<span class="${okT ? 'ok-t' : 'warn-t'}">V9 ${fmtMm(tr)} ${okT ? 'dentro' : 'fuera'} de ${PLANO.traslape[0]}–${lim}</span>` : ''}${tr !== null && lb !== null ? ' · ' : ''}${lb !== null ? `<span class="${okL ? 'ok-t' : 'warn-t'}">libre ${fmtMm(lb)} ${okL ? '≥' : '<'} ${PLANO.libreDetras}</span>` : ''}`;
    const inc = inclinacion(x.plDx, x.plH);
    sh.querySelector('#x-plomo').innerHTML = inc === null ? 'Inclinación: –' : `<b>Inclinación ${fmtAng(Math.abs(inc), 2)}</b>`;
  }
  sh.addEventListener('input', (e) => {
    const t = e.target.closest('[data-x]');
    if (!t) return;
    x[t.dataset.x] = t.value;
    if (t.dataset.x === 'grupo' && !orig.sup) x.sup = supGrupo(x.grupo);
    actualizar();
  });
  sh.addEventListener('change', (e) => { const t = e.target.closest('select[data-x]'); if (t) { x[t.dataset.x] = t.value; actualizar(); } });
  sh.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-xs] button');
    if (b) {
      const k = b.parentElement.dataset.xs;
      x[k] = x[k] === b.dataset.v && !['angM', 'elM', 'lado'].includes(k) ? '' : b.dataset.v;
      b.parentElement.querySelectorAll('button').forEach((q) => { const on = q.dataset.v === x[k]; q.classList.toggle('on', on); q.setAttribute('aria-pressed', String(on)); });
      actualizar();
      return;
    }
    if (e.target.closest('[data-pdel]')) {
      if (!(await confirmBox({ title: `¿Quitar «${x.nombre || 'este punto'}»?`, text: 'Se borran su ficha y sus imágenes.', ok: 'Quitar', danger: true }))) return;
      [...(orig.fotos || []), ...x.fotos].forEach((f) => delFoto(f.id).catch(() => null));
      d.puntos.splice(i, 1);
      close('ok');
      ctx.changed('puntos');
      onDone();
      toast('Punto quitado');
    }
  });
  sh.querySelector('[data-ok]').onclick = () => {
    x.nombre = String(x.nombre || '').trim();
    if (!x.nombre) { toast('Escribe el nombre del punto'); sh.querySelector('#x-nombre').focus(); return; }
    (orig.fotos || []).filter((f) => !x.fotos.some((g) => g.id === f.id)).forEach((f) => delFoto(f.id).catch(() => null));
    if (i === null) d.puntos.push(x); else d.puntos[i] = x;
    close('ok');
    ctx.changed('puntos');
    onDone();
  };
  actualizar();
}
