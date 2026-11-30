// Formulario «Inspección Acueducto»: inspección interna de una tubería recorriéndola a pie.
// Un informe = un manhole de entrada y un sentido. Ver docs/formularios/inspeccion-acueducto.md.
import { getSettings } from '../../storage.js';
import { fotosDeInforme, blobToDataURL } from '../../photos.js';
import { toast, confirmBox } from '../../ui.js';
import { APP_ID, APP_VERSION } from '../../config.js';
import { num, fmt, fmtPK, todayISO, nowHM, fechaVE, safeName, shareOrDownload, download } from '../../util.js';
import { informeStats, lvCls, nextPk, MOTIVO_FIN, DATA_V, migrarDatos } from './calc.js';
import { slotEquipo, slotGps, slotFotosMh, slotReparto, slotPlan, slotRegistros, slotResumen, entrar } from './slots.js';
import { screenRegistro, abrirRegistro } from './registro.js';
import { screenConsolidado, consolidadoCard } from './consolidado.js';
import { settingsAcueducto } from './ajustes.js';
import { generarPdfInforme } from './pdf.js';
import { ROLES, TIPOS_INSTR } from '../../shared.js';

// Alarmas habituales de los detectores de gases (espacios confinados). Solo avisan en pantalla.
export const GAS_LIM = { o2: [19.5, 23.5], lel: 10, h2s: 10, co: 25 };
export function gasAlarma(g = {}) {
  const o2 = num(g.o2);
  const out = [];
  if (o2 !== null && (o2 < GAS_LIM.o2[0] || o2 > GAS_LIM.o2[1])) out.push('O₂');
  if ((num(g.lel) ?? 0) >= GAS_LIM.lel) out.push('LEL');
  if ((num(g.h2s) ?? 0) >= GAS_LIM.h2s) out.push('H₂S');
  if ((num(g.co) ?? 0) >= GAS_LIM.co) out.push('CO');
  return out;
}

function buildSections(s) {
  const mhs = (s.forms.acueducto.manholes || []).map((m) => m.id).filter(Boolean);
  return [
    {
      id: 'general', title: 'General', heading: 'Datos generales',
      items: [
        { type: 'text', k: 'numero', label: 'N° de inspección', half: true },
        { type: 'date', k: 'fecha', label: 'Fecha', half: true },
        { type: 'text', k: 'cliente', label: 'Cliente', list: 'cliente', half: true },
        { type: 'text', k: 'linea', label: 'Línea', list: 'linea', half: true },
        { type: 'time', k: 'horaInicio', label: 'Hora de inicio', half: true, now: true },
        { type: 'time', k: 'horaFin', label: 'Hora de fin', half: true, now: true },
        { type: 'heading', label: 'Tubería' },
        { type: 'chips', k: 'diametro', label: 'Diámetro nominal', options: ['36"', '48"', '60"', '72"'], otro: true, otroPh: 'p. ej. 54"' },
        { type: 'number', k: 'espesorNominal', label: 'Espesor nominal', unit: 'mm', half: true, help: '9,525 mm = 0,375". Base del %.' },
        { type: 'text', k: 'material', label: 'Material', list: 'material', half: true },
        { type: 'chips', k: 'estadoEntrada', label: 'Estado al entrar', options: ['Seca', 'Agua en el fondo', 'Lodo', 'Agua y lodo'], otro: true }
      ]
    },
    {
      id: 'equipo', title: 'Equipo',
      items: [
        { type: 'chips', k: 'equipo', label: 'Nombre del equipo', options: ['Equipo 1', 'Equipo 2', 'Equipo 3', 'Equipo 4'], otro: true },
        { type: 'slot', id: 'equipo' }
      ]
    },
    {
      id: 'manhole', title: 'Manhole', heading: 'Manhole de entrada',
      items: [
        { type: 'slot', id: 'reparto' },
        { type: 'chips', k: 'mh', label: 'Identificación', options: mhs, otro: true, otroPh: 'Nombre del manhole' },
        { type: 'text', k: 'ubicacion', label: 'Ubicación (calle, avenida, referencia)' },
        { type: 'slot', id: 'gps' },
        { type: 'chips', k: 'bocaDiam', label: 'Diámetro de la boca', options: ['20"', '24"', '30"', '36"'], otro: true },
        { type: 'slot', id: 'fotosMh' },
        { type: 'heading', label: 'Punto de partida', help: `Progresiva 0+000 en el eje del manhole.` },
        { type: 'chips', k: 'hacia', label: 'El equipo avanza hacia', options: mhs, otro: true, otroPh: 'Manhole o referencia' },
        { type: 'seg', k: 'flujo', label: 'Respecto al flujo', options: ['Aguas arriba', 'Aguas abajo', 'No se sabe'] },
        { type: 'chips', k: 'rumbo', label: 'Rumbo aproximado', options: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], sm: true, help: 'O con la brújula del teléfono.' },
        { type: 'heading', label: 'Gases antes de entrar' },
        { type: 'number', k: 'gases.o2', label: 'O₂', unit: '%', half: true },
        { type: 'number', k: 'gases.lel', label: 'LEL', unit: '%', half: true },
        { type: 'number', k: 'gases.h2s', label: 'H₂S', unit: 'ppm', half: true },
        { type: 'number', k: 'gases.co', label: 'CO', unit: 'ppm', half: true },
        { type: 'auto', id: 'gases', label: 'Lectura' },
        { type: 'heading', label: 'Meta del recorrido' },
        { type: 'chips', k: 'meta', label: 'Hasta qué progresiva llega este equipo (m)', options: [{ v: '30', l: '30 m' }, { v: '150', l: '150 m' }, { v: '250', l: '250 m' }], otro: true, otroPh: 'Metros' },
        { type: 'number', k: 'paso', label: 'Paso entre registros', unit: 'm', half: true },
        { type: 'time', k: 'horaLimite', label: 'Hora límite de salida (opc.)', half: true },
        { type: 'slot', id: 'plan' }
      ]
    },
    {
      id: 'registros', title: 'Registros',
      items: [{ type: 'slot', id: 'registros' }]
    },
    {
      id: 'cierre', title: 'Cierre',
      items: [
        { type: 'number', k: 'pkFinal', label: 'Progresiva final', unit: 'm', half: true, help: 'Vacío = último registro.' },
        { type: 'auto', id: 'metaAvance', label: 'Meta', half: true },
        { type: 'time', k: 'entrada', label: 'Entrada al tubo', half: true, now: true },
        { type: 'time', k: 'salida', label: 'Salida del tubo', half: true, now: true },
        { type: 'chips', k: 'motivoFin', label: 'Motivo de fin', options: MOTIVO_FIN, otro: true, sm: true },
        { type: 'seg', k: 'salidaPor', label: 'Salida por', options: ['Mismo manhole', 'Otro manhole'] },
        { type: 'chips', k: 'salidaMh', label: 'Si salió por otro manhole, ¿cuál?', options: mhs, otro: true, sm: true },
        { type: 'textarea', k: 'obs', label: 'Observaciones generales', placeholder: 'Opcional…' },
        { type: 'heading', label: 'Resumen' },
        { type: 'slot', id: 'resumen' }
      ]
    }
  ];
}

const form = {
  id: 'acueducto',
  prefix: 'IA',
  icon: 'pipe',
  title: 'Inspección Acueducto',
  shortTitle: 'Acueducto',
  description: 'Recorrido interno: espesores, fotos, boquillas y defectos por progresiva.',
  newLabel: 'Nueva inspección',
  dupHelp: 'El ícono de copiar crea otra inspección con el mismo equipo y manhole (por ejemplo, para el otro sentido).',
  dupToast: 'Nueva inspección: mismo equipo y manhole',
  dupLabel: 'Duplicar: nueva inspección con el mismo equipo y manhole',
  emptyName: 'inspecciones',
  roles: ROLES,
  tiposInstr: TIPOS_INSTR,

  get sections() { return buildSections(getSettings()); },

  newData(s) {
    const A = s.forms.acueducto;
    return {
      DATA_V,
      numero: '', fecha: todayISO(), cliente: A.cliente, linea: A.linea, horaInicio: nowHM(), horaFin: '',
      diametro: /72/.test(A.linea) ? '72"' : '', espesorNominal: A.nominal, material: (s.listas.material || [])[0] || '', estadoEntrada: '',
      equipo: '', participantes: [], instrumentos: [],
      mh: '', ubicacion: '', gps: null, bocaDiam: '', fotosMh: [], hacia: '', flujo: '', rumbo: '',
      gases: { o2: '', lel: '', h2s: '', co: '' },
      meta: A.meta, paso: A.paso, horaLimite: '', entrada: '', salida: '',
      registros: [], pkFinal: '', motivoFin: '', salidaPor: '', salidaMh: '', obs: ''
    };
  },

  /** Adapta informes guardados con versiones anteriores. Devuelve true si cambió algo. */
  migrate(d) {
    return migrarDatos(d);
  },

  recordTitle(d) {
    return d.mh ? `${d.mh} → hacia ${d.hacia || '…'}` : d.numero || 'Inspección nueva';
  },
  recordSubtitle(d) {
    return [d.linea, fechaVE(d.fecha), d.equipo, d.numero].filter(Boolean).join(' · ');
  },
  recordMeta(d, s) {
    const st = informeStats(d, s);
    if (!st.n) return 'Sin registros aún';
    return `${st.n} registro${st.n > 1 ? 's' : ''} · PK ${fmtPK(st.lastPk)}${st.min !== null ? ` · mín <span class="pill ${lvCls(st.lv) || 'gr'}">${fmt(st.min, 2)} mm</span>` : ''}`;
  },

  /** Datos de partida al duplicar: mismo equipo y manhole, para el otro sentido. */
  duplicate(d) {
    const keep = ['cliente', 'linea', 'diametro', 'espesorNominal', 'material', 'estadoEntrada', 'equipo', 'participantes', 'instrumentos', 'mh', 'ubicacion', 'gps', 'bocaDiam', 'paso'];
    const base = { fecha: todayISO(), horaInicio: nowHM() };
    keep.forEach((k) => { if (d[k] !== undefined) base[k] = JSON.parse(JSON.stringify(d[k])); });
    return base;
  },

  compute(d, s) {
    const st = informeStats(d, s);
    const meta = num(d.meta);
    const gas = gasAlarma(d.gases);
    const anyGas = ['o2', 'lel', 'h2s', 'co'].some((k) => (d.gases?.[k] ?? '') !== '');
    const strip = [
      { l: 'Avance', v: st.lastPk !== null ? fmtPK(st.lastPk) : '–' },
      { l: 'Registros', v: st.n },
      { l: 'Mín', v: st.min !== null ? fmt(st.min, 2) : '–', cls: lvCls(st.lv) },
      { l: 'Defectos', v: st.def }
    ];
    const autos = {
      metaAvance: meta ? `${fmtPK(meta)}${st.pkFin !== null ? ` · ${fmt(Math.min(100, (st.pkFin / meta) * 100), 0)} %` : ''}` : '',
      gases: !anyGas ? 'Sin lecturas' : gas.length ? `<span class="warn-t">⚠ Fuera del rango habitual de alarma: ${gas.join(', ')}</span>` : '<span class="ok-t">✓ Dentro del rango habitual (O₂ 19,5–23,5 %, LEL &lt; 10 %, H₂S &lt; 10 ppm, CO &lt; 25 ppm)</span>'
    };
    const warnSecs = new Set();
    if (gas.length) warnSecs.add('manhole');
    if (st.nRo) warnSecs.add('registros');
    const doneSecs = new Set();
    if (d.numero && d.fecha && d.linea) doneSecs.add('general');
    if ((d.participantes || []).length) doneSecs.add('equipo');
    if (d.mh && d.hacia) doneSecs.add('manhole');
    if (st.n) doneSecs.add('registros');
    if (d.salida) doneSecs.add('cierre');
    return { strip, autos, warnSecs, doneSecs };
  },

  dockAction(secId, d, s) {
    if (secId !== 'registros') return '';
    if (!d.entrada) return `<button type="button" class="btn primary big full" data-act="entrar">Entrar al tubo · marcar ${nowHM()}</button>`;
    return `<button type="button" class="btn primary big full" data-act="nuevoReg">+ Nuevo registro en ${fmtPK(nextPk(d, s))}</button>`;
  },

  onAction(act, ctx) {
    if (act === 'entrar') entrar(ctx);
    if (act === 'nuevoReg') { ctx.flush(); abrirRegistro(form, ctx.rec, nextPk(ctx.d, getSettings())); }
  },

  mountSlot(id, el, ctx) {
    switch (id) {
      case 'equipo': return slotEquipo(el, ctx);
      case 'gps': return slotGps(el, ctx);
      case 'fotosMh': return slotFotosMh(el, ctx);
      case 'reparto': return slotReparto(el, ctx);
      case 'plan': return slotPlan(el, ctx);
      case 'registros': return slotRegistros(el, ctx);
      case 'resumen': return slotResumen(el, ctx, (act, btn) => acciones(act, btn, ctx));
      default: return null;
    }
  },

  subroute(parts, c) {
    if (parts[0] === 'r' && parts[1]) return screenRegistro(c, parts[1]);
    location.hash = `#/f/${form.id}/${encodeURIComponent(c.rec.id)}`;
  },

  /** Herramientas del formulario: tarjetas debajo de «Nueva inspección». */
  tools(s) { return [consolidadoCard(s)]; },
  screens: { consolidado: (c) => screenConsolidado(form, c) },
  settings: settingsAcueducto
};

/* ---------------------------- Salidas del informe ---------------------------- */

const baseName = (d) => safeName([d.numero, d.mh, d.hacia && 'hacia_' + d.hacia].filter(Boolean).join('_')) || 'inspeccion_acueducto';

/** Antes del PDF: si faltan la salida del tubo o la hora de fin, ofrece marcarlas con la hora actual. */
async function completarHoras(ctx) {
  const { d } = ctx;
  const sinSalida = !!d.entrada && !d.salida;
  const sinFin = !d.horaFin;
  if (!sinSalida && !sinFin) return false;
  const h = nowHM();
  const que = [sinSalida && 'la salida del tubo', sinFin && 'la hora de fin'].filter(Boolean).join(' y ');
  const ok = await confirmBox({
    title: `¿Marcar ${que} a las ${h}?`,
    text: `Sin ${sinSalida ? 'la salida' : 'la hora de fin'} el PDF no muestra ${sinSalida ? 'el tiempo dentro del tubo' : 'el horario completo'}. Si no es la hora correcta, ${sinSalida && sinFin ? 'corrígelas' : 'corrígela'} después en el formulario y vuelve a generar el PDF.`,
    ok: `Marcar ${h}`,
    cancel: 'Seguir sin hora'
  });
  if (!ok) return false;
  if (sinSalida) d.salida = h;
  if (sinFin) d.horaFin = h;
  ctx.changed(sinSalida ? 'salida' : 'horaFin');
  return true;
}

async function acciones(act, btn, ctx) {
  const { d, rec } = ctx;
  ctx.flush();
  const old = btn.innerHTML;
  btn.disabled = true;
  let recargar = false;
  try {
    if (act === 'pdf' || act === 'sharepdf') {
      if (!window.jspdf) { toast('El generador de PDF no se cargó. Revisa la conexión y recarga.'); return; }
      recargar = await completarHoras(ctx);
      ctx.flush();
      btn.innerHTML = 'Generando…';
      const blob = await generarPdfInforme(d, getSettings(), rec);
      const fn = `${baseName(d)}.pdf`;
      rec.status = 'finalizado';
      ctx.flush();
      if (act === 'sharepdf') await shareOrDownload(blob, fn, 'application/pdf', toast);
      else { download(blob, fn); toast('PDF descargado'); }
    } else if (act === 'consol') {
      const data = { app: APP_ID, tipo: 'consolidado', version: APP_VERSION, exported: new Date().toISOString(), records: [rec] };
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      await shareOrDownload(blob, `consolidado_${baseName(d)}.json`, 'application/json', toast);
    } else if (act === 'json') {
      btn.innerHTML = 'Preparando…';
      const fotos = {};
      for (const f of await fotosDeInforme(rec.id)) fotos[f.id] = { rec: f.rec, w: f.w, h: f.h, data: await blobToDataURL(f.blob) };
      const data = { app: APP_ID, tipo: 'informe', version: APP_VERSION, exported: new Date().toISOString(), records: [rec], fotos };
      download(new Blob([JSON.stringify(data)], { type: 'application/json' }), `respaldo_${baseName(d)}.json`);
      toast('Respaldo descargado (se restaura en Ajustes)', 3000);
    }
  } catch (err) {
    console.error(err);
    toast('No se pudo completar: ' + (err.message || err), 3500);
  } finally {
    btn.disabled = false;
    btn.innerHTML = old;
    if (recargar) ctx.reload(); // muestra las horas recién marcadas en los campos
  }
}

export default form;
