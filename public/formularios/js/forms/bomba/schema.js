// Formulario «Mantenimiento de bombas»: un informe = una bomba (TAG) = una orden de trabajo, de la recepción a la
// puesta en marcha. Ver docs/formularios/mantenimiento-bombas-propuesta.md y maqueta-mantenimiento-bombas.html.
// v1.3.0 (sesión 14): General, Equipo, Bomba, Levantamiento del eje, Mediciones (encontrado/dejado) y Cierre con PDF.
// Pendiente: Sitio y desmontaje, Recepción, Desarme, END, Diagnóstico, Reparación/balanceo, Pruebas, Montaje,
// Puesta en marcha e Historial por TAG (ver HANDOFF.md).
import { getSettings } from '../../storage.js';
import { fotosDeInforme, blobToDataURL } from '../../photos.js';
import { toast } from '../../ui.js';
import { APP_ID, APP_VERSION } from '../../config.js';
import { slotEquipo as slotEquipoComun } from '../../equipo.js';
import { esc, num, todayISO, fechaVE, safeName, shareOrDownload, download } from '../../util.js';
import { icon } from '../../ui.js';
import {
  DATA_V, TIPOS, PERFILES, perfilDe, perfilInforme, SINTOMAS, TRABAJOS, CAUSAS, ESTADO_FINAL, ROLES_BOMBA, TIPOS_INSTR_BOMBA,
  ejeStats, medStats
} from './calc.js';
import { settingsBomba } from './ajustes.js';
import { slotEje } from './eje.js';
import { slotMediciones } from './mediciones.js';
import { generarPdfInforme } from './pdf.js';

const sections = [
  {
    id: 'general', title: 'General', heading: 'Datos generales',
    items: [
      { type: 'text', k: 'numero', label: 'N° de informe', half: true },
      { type: 'text', k: 'orden', label: 'Orden / contrato', half: true },
      { type: 'date', k: 'fechaInicio', label: 'Inicio', half: true },
      { type: 'date', k: 'fechaFin', label: 'Fin', half: true, help: 'Se llena al cerrar.' },
      { type: 'text', k: 'cliente', label: 'Cliente', list: 'cliente', half: true },
      { type: 'text', k: 'planta', label: 'Planta / instalación', list: 'planta', half: true },
      { type: 'text', k: 'area', label: 'Área / unidad', half: true },
      { type: 'text', k: 'contacto', label: 'Contacto del cliente', half: true },
      { type: 'chips', k: 'tipoTrabajo', label: 'Tipo de trabajo', options: TRABAJOS, sm: true },
      { type: 'heading', label: 'TAG de la bomba' },
      { type: 'text', k: 'tag', label: 'TAG', placeholder: 'P-2101A', help: 'El Historial por TAG (precarga de la ficha y columna «anterior») llega en la próxima versión.' },
      { type: 'heading', label: 'Perfil normativo' },
      { type: 'seg', k: 'perfil', label: 'Criterios de aceptación', options: PERFILES.map((p) => ({ v: p.v, l: p.l.replace(' (petróleo)', '') })) },
      { type: 'auto', id: 'perfilNormas', label: 'Normas del perfil' },
      { type: 'heading', label: 'Alcance', help: 'Encienden las fases del informe. Las de sitio, recepción, desarme, END, reparación, pruebas, montaje y arranque se programan en las próximas versiones.' },
      { type: 'check', k: 'alcance.desmonta', label: 'Solvers desmonta en sitio' },
      { type: 'check', k: 'alcance.monta', label: 'Solvers monta en sitio' },
      { type: 'check', k: 'alcance.alineacion', label: 'Alineación y arranque (garantía)' },
      { type: 'check', k: 'alcance.end', label: 'Ensayos no destructivos' },
      { type: 'check', k: 'alcance.pruebas', label: 'Pruebas en taller (hidrostática / giro)' }
    ]
  },
  {
    id: 'equipo', title: 'Equipo',
    items: [{ type: 'slot', id: 'equipo' }]
  },
  {
    id: 'bomba', title: 'Bomba', heading: 'Bomba y servicio',
    items: [
      { type: 'seg', k: 'bomba.tipo', label: 'Tipo de bomba', options: TIPOS, help: 'Define qué filas aparecen en «Mediciones».' },
      { type: 'chips', k: 'bomba.api', label: 'Tipo API 610', options: ['OH1', 'OH2', 'OH3', 'BB1', 'BB2', 'BB3', 'VS1', 'VS4', 'No API'], otro: true, otroPh: 'OH6, BB5, VS6…', sm: true },
      { type: 'text', k: 'bomba.servicio', label: 'Servicio', half: true },
      { type: 'text', k: 'bomba.fluido', label: 'Fluido', list: 'fluido', half: true },
      { type: 'heading', label: 'Placa de la bomba' },
      { type: 'text', k: 'bomba.fabricante', label: 'Fabricante', list: 'fabricante', half: true },
      { type: 'text', k: 'bomba.modelo', label: 'Modelo / tamaño', half: true, placeholder: '3×4-10' },
      { type: 'text', k: 'bomba.serie', label: 'N° de serie', half: true },
      { type: 'number', k: 'bomba.etapas', label: 'Etapas', int: true, half: true },
      { type: 'number', k: 'bomba.caudal', label: 'Caudal', unit: 'm³/h', half: true },
      { type: 'number', k: 'bomba.altura', label: 'Altura', unit: 'm', half: true },
      { type: 'number', k: 'bomba.rpm', label: 'rpm', int: true, half: true },
      { type: 'number', k: 'bomba.horas', label: 'Horas de operación', unit: 'h', half: true },
      { type: 'len', k: 'bomba.impInst', label: 'Ø impulsor instalado', big: true, half: true },
      { type: 'len', k: 'bomba.impMax', label: 'Ø impulsor máximo', big: true, half: true },
      { type: 'seg', k: 'bomba.giro', label: 'Giro (visto desde el acople)', options: ['Horario', 'Antihorario'] },
      { type: 'heading', label: 'Accionador' },
      { type: 'seg', k: 'bomba.acc.tipo', label: 'Tipo', options: ['Motor eléctrico', 'Turbina', 'Motor diésel'] },
      { type: 'text', k: 'bomba.acc.fabricante', label: 'Fabricante', half: true },
      { type: 'number', k: 'bomba.acc.potencia', label: 'Potencia', unit: 'kW', half: true },
      { type: 'number', k: 'bomba.acc.tension', label: 'Tensión', unit: 'V', half: true },
      { type: 'number', k: 'bomba.acc.corriente', label: 'Corriente', unit: 'A', half: true },
      { type: 'heading', label: 'Sello, acople y cojinetes' },
      { type: 'seg', k: 'bomba.sello', label: 'Sellado', options: ['Empaquetadura', 'Sencillo', 'Doble', 'Cartucho'] },
      { type: 'text', k: 'bomba.plan', label: 'Plan API 682', half: true, placeholder: '11, 23, 52…' },
      { type: 'number', k: 'bomba.dbse', label: 'DBSE (separación de ejes)', unit: 'mm', half: true },
      { type: 'chips', k: 'bomba.acople', label: 'Acople', options: ['Rejilla', 'Engranajes', 'Elastomérico', 'Láminas / disco', 'Rígido'], otro: true, sm: true },
      { type: 'text', k: 'bomba.rodLA', label: 'Rodamiento LA', half: true, placeholder: '7310 BECBM (par)' },
      { type: 'text', k: 'bomba.rodLOA', label: 'Rodamiento LOA', half: true, placeholder: '6310-C3' },
      { type: 'text', k: 'bomba.lubricacion', label: 'Lubricación', placeholder: 'Aceite ISO VG 68 · anillo' },
      { type: 'heading', label: 'Síntoma e historial' },
      { type: 'multi', k: 'bomba.sintomas', label: 'Síntoma reportado', options: SINTOMAS, sm: true },
      { type: 'text', k: 'bomba.ultimaRep', label: 'Última reparación (fecha y motivo)', opt: true }
    ]
  },
  {
    id: 'eje', title: 'Eje', heading: 'Levantamiento del eje',
    items: [{ type: 'slot', id: 'eje' }]
  },
  {
    id: 'mediciones', title: 'Mediciones', heading: 'Mediciones · encontrado y dejado',
    items: [{ type: 'slot', id: 'mediciones' }]
  },
  {
    id: 'cierre', title: 'Cierre',
    items: [
      { type: 'multi', k: 'causas', label: 'Causa probable de la falla', options: CAUSAS, sm: true },
      { type: 'textarea', k: 'causaObs', label: 'Justificación', placeholder: 'Por qué se llegó a esa causa…', rows: 2 },
      { type: 'textarea', k: 'recomendaciones', label: 'Recomendaciones', placeholder: 'Operación, repuestos, próxima inspección, mejoras…', rows: 2 },
      { type: 'seg', k: 'estadoFinal', label: 'Estado final del equipo', options: ESTADO_FINAL },
      { type: 'textarea', k: 'obs', label: 'Observaciones generales', placeholder: 'Opcional…' },
      { type: 'heading', label: 'Resumen' },
      { type: 'slot', id: 'resumen' }
    ]
  }
];

const corto = (p) => perfilDe(p).l.replace(' (petróleo)', '');

const form = {
  id: 'bomba',
  icon: 'pump',
  title: 'Mantenimiento de bombas',
  shortTitle: 'Bombas',
  description: 'De la recepción a la puesta en marcha: mediciones encontrado/dejado, eje, reparaciones y arranque.',
  newLabel: 'Nuevo mantenimiento',
  dupHelp: 'El ícono de copiar crea otro informe de la misma bomba (otra reparación), con la ficha, el cliente y el equipo.',
  dupToast: 'Nuevo mantenimiento de la misma bomba',
  dupLabel: 'Duplicar: otro mantenimiento de la misma bomba',
  emptyName: 'mantenimientos',
  roles: ROLES_BOMBA,
  tiposInstr: TIPOS_INSTR_BOMBA,
  sections,

  get prefix() { return String((getSettings().forms.bomba || {}).prefijo || 'MB').trim().toUpperCase() || 'MB'; },

  newData(s) {
    const B = s.forms.bomba || {};
    return {
      DATA_V,
      numero: '', orden: '', fechaInicio: todayISO(), fechaFin: '', cliente: '', planta: '', area: '', contacto: '', tipoTrabajo: '',
      tag: '', perfil: B.perfil || 'api',
      alcance: { desmonta: false, monta: false, alineacion: B.alineacion !== false, end: false, pruebas: false },
      participantes: [], instrumentos: [],
      bomba: { tipo: 'ch', sintomas: [], acc: {} },
      eje: { est: [], fotos: [] },
      med: {},
      causas: [], causaObs: '', recomendaciones: '', estadoFinal: '', obs: ''
    };
  },

  /** Adapta informes guardados con versiones anteriores. Devuelve true si cambió algo. */
  migrate(d) {
    let ch = false;
    if (!d.DATA_V) { d.DATA_V = DATA_V; ch = true; }
    if (!d.bomba || typeof d.bomba !== 'object') { d.bomba = { tipo: 'ch', sintomas: [], acc: {} }; ch = true; }
    if (!d.eje || typeof d.eje !== 'object') { d.eje = { est: [], fotos: [] }; ch = true; }
    if (!d.med || typeof d.med !== 'object') { d.med = {}; ch = true; }
    return ch;
  },

  recordTitle(d) {
    return d.tag ? `${d.tag}${d.bomba && d.bomba.servicio ? ' · ' + d.bomba.servicio : ''}` : d.numero || 'Mantenimiento nuevo';
  },
  recordSubtitle(d) {
    return [d.numero, d.cliente, d.fechaInicio && 'desde ' + fechaVE(d.fechaInicio)].filter(Boolean).join(' · ');
  },
  recordMeta(d, s) {
    const e = ejeStats(d, s);
    const m = medStats(d, s);
    const fuera = e.out + m.out;
    const partes = [`Perfil ${corto(perfilInforme(d, s))}`, e.n && `${e.n} estaciones`, m.n && `${m.n} mediciones`].filter(Boolean).join(' · ');
    return `${esc(partes)}${fuera ? ` <span class="pill lv2">${fuera} fuera de criterio</span>` : ''}`;
  },

  /** Otra reparación de la misma bomba: ficha, cliente, perfil, alcance y equipo (no mediciones ni eje). */
  duplicate(d) {
    const keep = ['cliente', 'planta', 'area', 'contacto', 'tag', 'perfil', 'alcance', 'participantes', 'instrumentos'];
    const base = { fechaInicio: todayISO() };
    keep.forEach((k) => { if (d[k] !== undefined) base[k] = JSON.parse(JSON.stringify(d[k])); });
    if (d.bomba) {
      base.bomba = JSON.parse(JSON.stringify(d.bomba));
      base.bomba.sintomas = [];
      base.bomba.ultimaRep = [fechaVE(d.fechaFin || d.fechaInicio), d.numero].filter(Boolean).join(' · ');
    }
    return base;
  },

  compute(d, s) {
    const e = ejeStats(d, s);
    const m = medStats(d, s);
    const p = perfilDe(perfilInforme(d, s));
    const strip = [
      { l: 'Perfil', v: corto(p.v) },
      { l: 'Eje', v: e.n ? `${e.n} est.` : '–', cls: e.out ? 'lv2' : '' },
      { l: 'Medic.', v: m.n || '–' },
      { l: 'Fuera', v: e.out + m.out, cls: e.out + m.out ? 'lv2' : e.n || m.n ? 'lv0' : '' }
    ];
    const autos = { perfilNormas: `${esc(p.normas)}. Precarga los criterios; el manual del fabricante siempre manda.` };
    const warnSecs = new Set();
    if (e.out) warnSecs.add('eje');
    if (m.out || m.outDej) warnSecs.add('mediciones');
    const doneSecs = new Set();
    if (d.numero && d.cliente && d.tag) doneSecs.add('general');
    if ((d.participantes || []).length) doneSecs.add('equipo');
    if (d.bomba && d.bomba.tipo && (d.bomba.servicio || d.bomba.fabricante)) doneSecs.add('bomba');
    if (e.n) doneSecs.add('eje');
    if (m.n) doneSecs.add('mediciones');
    if (d.estadoFinal) doneSecs.add('cierre');
    return { strip, autos, warnSecs, doneSecs };
  },

  mountSlot(id, el, ctx) {
    switch (id) {
      case 'equipo': return slotEquipoComun(el, ctx, {
        roles: ROLES_BOMBA, tipos: TIPOS_INSTR_BOMBA, titPer: 'Personas',
        calMeses: () => num((getSettings().forms.bomba || {}).calMeses) || 0,
        ayudaPer: 'Supervisor, mecánicos, ayudantes, inspector END…',
        ayudaIns: 'Micrómetros, comparador, alineador láser, termómetro, torquímetro… con serie y fecha de calibración.'
      });
      case 'eje': return slotEje(el, ctx);
      case 'mediciones': return slotMediciones(el, ctx);
      case 'resumen': return slotResumen(el, ctx);
      default: return null;
    }
  },

  settings: settingsBomba
};

/* ---------------------------- Resumen y salidas ---------------------------- */

const baseName = (d) => safeName(['mantenimiento', d.numero, d.tag].filter(Boolean).join('_')) || 'mantenimiento_bomba';

function slotResumen(el, ctx) {
  const d = ctx.d;
  function render() {
    const s = getSettings();
    const e = ejeStats(d, s);
    const m = medStats(d, s);
    el.innerHTML = `
      <div class="kpis">
        <div class="kpi"><span>Estaciones del eje</span><strong>${e.n}</strong></div>
        <div class="kpi ${e.out ? 'lv2' : e.n ? 'lv0' : ''}"><span>Eje fuera</span><strong>${e.out}</strong></div>
        <div class="kpi"><span>Mediciones</span><strong>${m.n}</strong></div>
        <div class="kpi ${m.out ? 'lv2' : m.n ? 'lv0' : ''}"><span>Fuera (encontrado)</span><strong>${m.out}</strong></div>
        <div class="kpi"><span>Con dejado</span><strong>${m.nDej}</strong></div>
        <div class="kpi ${m.outDej ? 'lv2' : m.nDej ? 'lv0' : ''}"><span>Fuera (dejado)</span><strong>${m.outDej}</strong></div>
      </div>
      <div class="actions col">
        <button type="button" class="btn primary big" data-out="pdf">${icon.pdf} Generar PDF</button>
        <div class="row2">
          <button type="button" class="btn secondary" data-out="sharepdf">${icon.share} Compartir PDF</button>
          <button type="button" class="btn ghost" data-out="json">${icon.download} Respaldo</button>
        </div>
      </div>
      <p class="help">El respaldo (JSON con fotos) se restaura en otro teléfono desde «Ajustes y respaldo».</p>`;
  }
  el.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-out]');
    if (!btn) return;
    const act = btn.dataset.out;
    const { rec } = ctx;
    ctx.flush();
    const old = btn.innerHTML;
    btn.disabled = true;
    try {
      if (act === 'pdf' || act === 'sharepdf') {
        if (!window.jspdf) { toast('El generador de PDF no se cargó. Revisa la conexión y recarga.'); return; }
        btn.innerHTML = 'Generando…';
        const blob = await generarPdfInforme(d, getSettings(), rec);
        const fn = `${baseName(d)}.pdf`;
        rec.status = 'finalizado';
        ctx.flush();
        if (act === 'sharepdf') await shareOrDownload(blob, fn, 'application/pdf', toast);
        else { download(blob, fn); toast('PDF descargado'); }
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
    }
  });
  render();
  return { refresh: () => render() };
}

export default form;
