// Formulario «Mantenimiento de bombas»: un informe = una bomba (TAG) = una orden de trabajo, de la recepción a la
// puesta en marcha. Ver docs/formularios/mantenimiento-bombas-propuesta.md y maqueta-mantenimiento-bombas.html.
// v1.3.0 (sesión 14): General, Equipo, Bomba, Levantamiento del eje, Mediciones (encontrado/dejado) y Cierre con PDF.
// v1.4.0 (sesión 15): Sitio y desmontaje (si Solvers desmonta: lecturas operando, pata coja, tensión de tuberías,
// alineación encontrada, base y fotos). Las fases condicionales usan sec.when / sec.na (app.js).
// v1.5.0 (sesión 16): Recepción en taller (estado tal como llega, juego axial, aceite, fotos obligatorias) y Desarme
// (marcas de posición y una ficha por componente: estado, daño, ubicación, fotos).
// v1.6.0 (sesión 17): Ensayos no destructivos (si alcance.end: una ficha por ensayo) y Diagnóstico interno (lista armada
// sola con lo fuera de criterio y las fichas dañadas; trabajo por componente).
// v1.7.0 (sesión 18): Reparación y ensamble (trabajos del Diagnóstico con lo hecho, repuestos, balanceo con el desbalance
// admisible ISO 21940-11, medidas «dejado», rodamientos montados, torques, sello o empaquetadura, lubricación, giro final).
// v1.8.0 (sesión 19): Pruebas en taller (si alcance.pruebas): hidrostática con el criterio de API 610 (1,5 × presión
// máxima de trabajo, 30 min, sin fugas) y lecturas cada 5 min; giro o banco con temperaturas en el tiempo.
// v1.9.0 (sesión 20): Montaje y alineación (si alcance.monta o alcance.alineacion): base, lechada y nivel (si monta), pata
// coja y tensión de tuberías «dejado», alineación encontrada / objetivo / dejada con la tolerancia por rpm, torques,
// acople, sentido de giro del motor desacoplado, guarda y verificaciones de Jet A-1.
// v1.10.0 (sesión 21): Puesta en marcha (si alcance.alineacion): lista previa al arranque (guarda y giro del paso Montaje),
// lecturas en el tiempo (proceso, corriente por fase y tensión, temperaturas de cojinetes, sello y ruido) con criterios,
// vibración como reporte de terceros, resultado y representante del cliente.
// Pendiente: Historial por TAG (ver HANDOFF.md).
import { getSettings } from '../../storage.js';
import { fotosDeInforme, blobToDataURL } from '../../photos.js';
import { toast } from '../../ui.js';
import { APP_ID, APP_VERSION } from '../../config.js';
import { slotEquipo as slotEquipoComun } from '../../equipo.js';
import { esc, num, fmt, todayISO, fechaVE, nombreInforme, shareOrDownload, download } from '../../util.js';
import { icon } from '../../ui.js';
import {
  DATA_V, TIPOS, PERFILES, perfilDe, perfilInforme, SINTOMAS, TRABAJOS, CAUSAS, ESTADO_FINAL, ROLES_BOMBA, TIPOS_INSTR_BOMBA,
  ejeStats, medStats, sitioStats, recepStats, desStats, endStats, diagStats, repStats, prueStats, montaStats, montaBase, fotosRecepReq, critTxt, resTxt,
  OBS_OPERANDO, CONJUNTOS, ESTADO_LLEGADA, GIRO_LIBRE, ACEITE,
  GRADOS_BAL, PIEZAS_BAL, PLANOS_BAL, METODOS_ROD, UNID_TORQUE, LUBRICANTE, VG, GIRO_FINAL, PRESERVACION, FUENTE_BAL,
  UNID_PRES, FLUIDOS_HID, RES_HID, TIPOS_GIRO, FUGA_SELLO, OBS_GIRO, RES_GIRO, HID_FACTOR, HID_MIN, FUENTE_HID,
  BASE_MONTA, LECHADA_MONTA, VACIOS, ACOPLE_MONTA, GIRO_MOTOR, NIV_MAX, FUENTE_NIV, arrStats, arrBase, RES_ARR, esElectrico
} from './calc.js';
import { settingsBomba } from './ajustes.js';
import { slotEje } from './eje.js';
import { slotMediciones } from './mediciones.js';
import { slotSitio } from './sitio.js';
import { slotFotos, slotFotosReq } from './fotos.js';
import { slotDesarme } from './desarme.js';
import { slotEnd } from './end.js';
import { slotDiag } from './diag.js';
import { slotRep, slotRptos, slotTorq, slotRepDej, repBase } from './rep.js';
import { slotHidLect, slotTemps, prueBase } from './pruebas.js';
import { slotMontaVerif, slotMontaAlin } from './montaje.js';
import { slotArrPre, slotArrLect } from './arranque.js';
import { fmtLen } from '../../unidades.js';
import { generarPdfInforme } from './pdf.js';

/** Mismo «when» para varios campos seguidos. */
const si = (when, items) => items.map((f) => ({ ...f, when }));
const R = (d) => d.rep || {};
const balOn = (d) => !!(R(d).bal && R(d).bal.si);
const empaq = (d) => (d.bomba || {}).sello === 'Empaquetadura';
const lub = (d, t) => (R(d).lub || {}).tipo === t;
const PR = (d) => d.prue || {};
const hidOn = (d) => !!(PR(d).hid && PR(d).hid.si);
const giroOn = (d) => { const t = (PR(d).giro || {}).tipo; return !!t && t !== TIPOS_GIRO[0]; };
const bancoOn = (d) => (PR(d).giro || {}).tipo === 'Banco';
const PU = { unitK: 'prue.presU', unit: 'bar' };
const montaOn = (d) => !!(d.alcance && d.alcance.monta);
const MU = { unitK: 'monta.torqU', unit: 'N·m' };
const conTemp = (k) => (d) => { const m = (R(d)[k] || {}).metodo; return m === 'Calentador de inducción' || m === 'Baño de aceite'; };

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
      { type: 'heading', label: 'Alcance', help: 'Encienden las fases del informe. «Solvers desmonta» enciende el paso Sitio; «Ensayos no destructivos», el paso END; «Pruebas en taller», el paso Pruebas; «Solvers monta» o «Alineación y arranque», el paso Montaje; «Alineación y arranque», además, la Puesta en marcha. Recepción, desarme, diagnóstico y reparación van siempre.' },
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
    id: 'sitio', title: 'Sitio', heading: 'Sitio y desmontaje',
    when: (d) => !!(d.alcance && d.alcance.desmonta),
    na: { text: 'Este paso aplica solo si Solvers desmonta la bomba en sitio (se marca en «General», Alcance).', k: 'alcance.desmonta', label: 'Solvers desmonta en sitio' },
    items: [
      { type: 'date', k: 'sitio.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'sitio.resp', label: 'Responsable', half: true },
      { type: 'heading', label: 'Con la bomba operando', help: 'Antes de parar, si se puede operar.' },
      { type: 'check', k: 'sitio.op.no', label: 'No se pudo operar antes de parar' },
      { type: 'number', k: 'sitio.op.pSuc', label: 'P. succión', unit: 'bar', third: true },
      { type: 'number', k: 'sitio.op.pDes', label: 'P. descarga', unit: 'bar', third: true },
      { type: 'number', k: 'sitio.op.caudal', label: 'Caudal', unit: 'm³/h', third: true, opt: true },
      { type: 'number', k: 'sitio.op.iR', label: 'Corriente R', unit: 'A', third: true },
      { type: 'number', k: 'sitio.op.iS', label: 'Corriente S', unit: 'A', third: true },
      { type: 'number', k: 'sitio.op.iT', label: 'Corriente T', unit: 'A', third: true },
      { type: 'number', k: 'sitio.op.tLA', label: 'T. cojinete LA', unit: '°C', half: true },
      { type: 'number', k: 'sitio.op.tLOA', label: 'T. cojinete LOA', unit: '°C', half: true },
      { type: 'multi', k: 'sitio.op.obs', label: 'Observado', options: OBS_OPERANDO, sm: true },
      { type: 'textarea', k: 'sitio.op.nota', label: 'Nota de operación', rows: 2, opt: true, placeholder: 'Estado del sistema de sello y lubricación, ruido, fugas…' },
      { type: 'heading', label: 'Parada y bloqueada · encontrado' },
      { type: 'slot', id: 'sitio' },
      { type: 'heading', label: 'Base y anclaje' },
      { type: 'chips', k: 'sitio.base', label: 'Base', options: ['Buena', 'Fisurada', 'Corroída', 'Desnivelada'], otro: true, sm: true },
      { type: 'chips', k: 'sitio.lechada', label: 'Lechada (grout)', options: ['Buena', 'Hueca / despegada', 'Fisurada', 'Sin lechada'], otro: true, sm: true },
      { type: 'chips', k: 'sitio.pernos', label: 'Pernos de anclaje', options: ['Buenos', 'Flojos', 'Corroídos', 'Faltan'], otro: true, sm: true },
      { type: 'textarea', k: 'sitio.obs', label: 'Observaciones del desmontaje', rows: 2, opt: true, placeholder: 'Calzas encontradas, estado del acople, dificultades…' },
      { type: 'heading', label: 'Fotos antes de desmontar' },
      { type: 'slot', id: 'sitioFotos' }
    ]
  },
  {
    id: 'recepcion', title: 'Recepción', heading: 'Recepción en taller',
    items: [
      { type: 'note', html: 'Estado <b>tal como llega</b> al taller, antes de abrir la bomba.' },
      { type: 'date', k: 'recep.fecha', label: 'Fecha', half: true },
      { type: 'time', k: 'recep.hora', label: 'Hora', half: true, now: true },
      { type: 'text', k: 'recep.entrego', label: 'Entregó', half: true, placeholder: 'Chofer del cliente…' },
      { type: 'text', k: 'recep.transporte', label: 'Transporte', half: true, opt: true, placeholder: 'Camión, gandola…' },
      { type: 'seg', k: 'recep.conjunto', label: 'Conjunto recibido', options: CONJUNTOS },
      { type: 'multi', k: 'recep.estado', label: 'Estado', options: ESTADO_LLEGADA, sm: true },
      { type: 'text', k: 'recep.faltantes', label: 'Faltantes, piezas sueltas o daños', opt: true },
      { type: 'seg', k: 'recep.gira', label: '¿Gira libre a mano?', options: GIRO_LIBRE },
      { type: 'check', k: 'recep.ruido', label: 'Ruido al girar' },
      { type: 'heading', label: 'Tal como llega', help: 'Con comparador, antes de desarmar.' },
      { type: 'len', k: 'recep.axial', label: 'Juego axial del eje', half: true },
      { type: 'len', k: 'recep.radial', label: 'Movimiento radial del eje', half: true },
      { type: 'auto', id: 'recepAxial', label: 'Criterio del juego axial' },
      { type: 'heading', label: 'Aceite' },
      { type: 'multi', k: 'recep.aceite', label: 'Aceite', options: ACEITE, sm: true },
      { type: 'check', k: 'recep.muestra', label: 'Muestra de aceite tomada' },
      { type: 'textarea', k: 'recep.obs', label: 'Observaciones de recepción', rows: 2, opt: true },
      { type: 'heading', label: 'Fotos' },
      { type: 'slot', id: 'recepFotos' }
    ]
  },
  {
    id: 'desarme', title: 'Desarme', heading: 'Desarme e inspección',
    items: [
      { type: 'date', k: 'desarme.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'desarme.resp', label: 'Responsable', half: true },
      { type: 'check', k: 'desarme.marcas', label: 'Marcas de posición hechas antes de separar', help: 'Con foto abajo.' },
      { type: 'heading', label: 'Componentes' },
      { type: 'slot', id: 'desarme' },
      { type: 'textarea', k: 'desarme.obs', label: 'Observaciones del desarme', rows: 2, opt: true, placeholder: 'Dificultades, piezas trabadas, extractores usados…' },
      { type: 'heading', label: 'Fotos del desarme' },
      { type: 'slot', id: 'desFotos' }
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
    id: 'end', title: 'END', heading: 'Ensayos no destructivos',
    when: (d) => !!(d.alcance && d.alcance.end),
    na: { text: 'Este paso aplica solo si se hacen ensayos no destructivos (se marca en «General», Alcance).', k: 'alcance.end', label: 'Ensayos no destructivos' },
    items: [
      { type: 'date', k: 'end.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'end.resp', label: 'Responsable', half: true },
      { type: 'heading', label: 'Ensayos', help: 'Un ensayo «Rechazable» pasa solo al Diagnóstico.' },
      { type: 'slot', id: 'end' },
      { type: 'textarea', k: 'end.obs', label: 'Observaciones', rows: 2, opt: true, placeholder: 'Piezas que no se ensayan y por qué, preparación de superficie…' }
    ]
  },
  {
    id: 'diag', title: 'Diagnóstico', heading: 'Diagnóstico interno',
    items: [
      { type: 'note', html: 'La lista se arma sola con lo <b>fuera de criterio</b> y los componentes <b>dañados o para reemplazar</b>. Sin aprobación intermedia del cliente: queda como registro de lo decidido.' },
      { type: 'date', k: 'diag.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'diag.resp', label: 'Decidió', half: true },
      { type: 'heading', label: 'Trabajo por componente' },
      { type: 'slot', id: 'diag' },
      { type: 'textarea', k: 'diag.just', label: 'Justificación', rows: 3, opt: true, placeholder: 'Por qué se decidió así; qué revisar al montar…' }
    ]
  },
  {
    id: 'rep', title: 'Reparación', heading: 'Reparación y ensamble',
    items: [
      { type: 'note', html: 'Los trabajos vienen del <b>Diagnóstico</b>. Las medidas «dejado» se anotan en Mediciones y en Eje.' },
      { type: 'date', k: 'rep.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'rep.resp', label: 'Responsable', half: true },
      { type: 'heading', label: 'Reparaciones por componente' },
      { type: 'slot', id: 'rep' },
      { type: 'heading', label: 'Repuestos' },
      { type: 'slot', id: 'rptos' },
      { type: 'heading', label: 'Balanceo', help: 'En taller externo. Grado de calidad según ISO 21940-11 (antes ISO 1940-1).' },
      { type: 'check', k: 'rep.bal.si', label: 'Se balanceó' },
      ...si(balOn, [
        { type: 'text', k: 'rep.bal.taller', label: 'Taller', half: true },
        { type: 'date', k: 'rep.bal.fecha', label: 'Fecha', half: true },
        { type: 'text', k: 'rep.bal.reporte', label: 'N° de reporte', half: true },
        { type: 'number', k: 'rep.bal.masa', label: 'Masa balanceada', unit: 'kg', half: true },
        { type: 'seg', k: 'rep.bal.pieza', label: 'Pieza', options: PIEZAS_BAL },
        { type: 'seg', k: 'rep.bal.planos', label: 'Planos', options: PLANOS_BAL },
        { type: 'seg', k: 'rep.bal.grado', label: 'Grado pedido', options: GRADOS_BAL, help: 'G2.5 es el habitual en bombas de proceso; G6.3 en bombas de servicio general.' },
        { type: 'auto', id: 'balAdm', label: 'Desbalance residual admisible' },
        { type: 'number', k: 'rep.bal.i1', label: 'Residual inicial · plano 1', unit: 'g·mm', half: true, opt: true },
        { type: 'number', k: 'rep.bal.f1', label: 'Residual final · plano 1', unit: 'g·mm', half: true }
      ]),
      ...si((d) => balOn(d) && R(d).bal.planos === 'Dos planos', [
        { type: 'number', k: 'rep.bal.i2', label: 'Residual inicial · plano 2', unit: 'g·mm', half: true, opt: true },
        { type: 'number', k: 'rep.bal.f2', label: 'Residual final · plano 2', unit: 'g·mm', half: true }
      ]),
      ...si(balOn, [{ type: 'slot', id: 'balFotos' }]),
      { type: 'heading', label: 'Ensamble · medidas «dejado»' },
      { type: 'slot', id: 'repDej' },
      ...si((d) => (d.bomba || {}).tipo !== 'vt', [
        { type: 'heading', label: 'Rodamientos montados' },
        { type: 'text', k: 'rep.rodLA.desig', label: 'LA (superior) · designación', half: true, placeholder: '7310 BECBM' },
        { type: 'text', k: 'rep.rodLA.marca', label: 'Marca', half: true, list: 'marcaRod' },
        { type: 'seg', k: 'rep.rodLA.metodo', label: 'Montaje LA', options: METODOS_ROD }
      ]),
      ...si((d) => (d.bomba || {}).tipo !== 'vt' && conTemp('rodLA')(d), [
        { type: 'number', k: 'rep.rodLA.temp', label: 'Temperatura de montaje LA', unit: '°C' }
      ]),
      ...si((d) => (d.bomba || {}).tipo !== 'vt', [
        { type: 'text', k: 'rep.rodLOA.desig', label: 'LOA (inferior) · designación', half: true, placeholder: '6310-C3' },
        { type: 'text', k: 'rep.rodLOA.marca', label: 'Marca', half: true, list: 'marcaRod' },
        { type: 'seg', k: 'rep.rodLOA.metodo', label: 'Montaje LOA', options: METODOS_ROD }
      ]),
      ...si((d) => (d.bomba || {}).tipo !== 'vt' && conTemp('rodLOA')(d), [
        { type: 'number', k: 'rep.rodLOA.temp', label: 'Temperatura de montaje LOA', unit: '°C' }
      ]),
      { type: 'heading', label: 'Torques de pernos críticos', help: 'Valor del manual del fabricante y patrón de apriete.' },
      { type: 'seg', k: 'rep.torqU', label: 'Unidad', options: UNID_TORQUE },
      { type: 'slot', id: 'torq' },
      ...si((d) => !empaq(d), [
        { type: 'heading', label: 'Sello mecánico instalado' },
        { type: 'text', k: 'rep.sello.fab', label: 'Fabricante', half: true, list: 'fabSello' },
        { type: 'text', k: 'rep.sello.modelo', label: 'Modelo', half: true },
        { type: 'text', k: 'rep.sello.serie', label: 'N° de serie', half: true },
        { type: 'len', k: 'rep.sello.cota', label: 'Cota de ajuste / compresión', half: true, opt: true },
        { type: 'check', k: 'rep.sello.centrado', label: 'Cartucho centrado y separadores retirados' },
        { type: 'check', k: 'rep.sello.plan', label: 'Plan de lavado conectado' }
      ]),
      ...si(empaq, [
        { type: 'heading', label: 'Empaquetadura instalada' },
        { type: 'number', k: 'rep.emp.n', label: 'N° de anillos', int: true, half: true },
        { type: 'text', k: 'rep.emp.material', label: 'Material', half: true, placeholder: 'Grafito, PTFE…' },
        { type: 'text', k: 'rep.emp.linterna', label: 'Posición del anillo linterna', placeholder: '2 anillos + linterna + 3 anillos' }
      ]),
      { type: 'heading', label: 'Lubricación' },
      { type: 'seg', k: 'rep.lub.tipo', label: 'Lubricante', options: LUBRICANTE },
      ...si((d) => lub(d, 'Aceite'), [
        { type: 'text', k: 'rep.lub.marca', label: 'Aceite (marca y tipo)', list: 'aceite' },
        { type: 'chips', k: 'rep.lub.vg', label: 'Grado ISO VG', options: VG, otro: true, sm: true },
        { type: 'number', k: 'rep.lub.vol', label: 'Volumen', unit: 'L', half: true },
        { type: 'check', k: 'rep.lub.nivel', label: 'Nivel correcto en la mirilla', half: true },
        { type: 'check', k: 'rep.lub.aceitera', label: 'Aceitera de nivel constante ajustada' }
      ]),
      ...si((d) => lub(d, 'Grasa'), [
        { type: 'text', k: 'rep.lub.grasa', label: 'Grasa (marca y tipo)', half: true },
        { type: 'number', k: 'rep.lub.gramos', label: 'Cantidad', unit: 'g', half: true }
      ]),
      { type: 'heading', label: 'Cierre del ensamble' },
      { type: 'seg', k: 'rep.giro', label: 'Giro final a mano', options: GIRO_FINAL },
      { type: 'multi', k: 'rep.pres', label: 'Pintura y preservación', options: PRESERVACION, sm: true },
      { type: 'textarea', k: 'rep.obs', label: 'Observaciones', rows: 2, opt: true, placeholder: 'Ajustes hechos al armar, piezas pendientes…' },
      { type: 'heading', label: 'Fotos del ensamble' },
      { type: 'slot', id: 'repFotos' }
    ]
  },
  {
    id: 'pruebas', title: 'Pruebas', heading: 'Pruebas en taller',
    when: (d) => !!(d.alcance && d.alcance.pruebas),
    na: { text: 'Este paso aplica solo si se hacen pruebas en taller (se marca en «General», Alcance).', k: 'alcance.pruebas', label: 'Pruebas en taller' },
    items: [
      { type: 'date', k: 'prue.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'prue.resp', label: 'Responsable', half: true },
      { type: 'seg', k: 'prue.presU', label: 'Unidad de presión', options: UNID_PRES, help: 'Solo cambia la etiqueta: escribe las presiones en la unidad elegida.' },
      { type: 'heading', label: 'Prueba hidrostática', help: 'Se hace si se soldó una pieza que contiene presión (carcasa, voluta, tazones, columna…).' },
      { type: 'auto', id: 'hidSold', label: 'Soldaduras en piezas a presión' },
      { type: 'check', k: 'prue.hid.si', label: 'Se hizo la prueba hidrostática' },
      ...si(hidOn, [
        { type: 'number', k: 'prue.hid.mawp', label: 'Presión máx. de trabajo', ...PU, half: true },
        { type: 'number', k: 'prue.hid.prueba', label: 'Presión de prueba', ...PU, half: true },
        { type: 'number', k: 'prue.hid.dur', label: 'Duración', unit: 'min', int: true, half: true },
        { type: 'number', k: 'prue.hid.temp', label: 'Temperatura del fluido', unit: '°C', half: true, opt: true },
        { type: 'auto', id: 'hidCrit', label: `Criterio (${HID_FACTOR.toLocaleString('es')} × presión máx. · ${HID_MIN} min)` },
        { type: 'chips', k: 'prue.hid.fluido', label: 'Fluido', options: FLUIDOS_HID, otro: true, sm: true },
        { type: 'slot', id: 'hidLect' },
        { type: 'seg', k: 'prue.hid.res', label: 'Resultado', options: RES_HID }
      ]),
      ...si((d) => hidOn(d) && PR(d).hid.res === RES_HID[1], [
        { type: 'text', k: 'prue.hid.fuga', label: 'Dónde fugó y qué se hizo', placeholder: 'Junta de la tapa; se cambió y se repitió la prueba…' }
      ]),
      ...si((d) => hidOn(d) && d.perfil === 'jet', [
        { type: 'check', k: 'prue.hid.secado', label: 'Secado completo después de la prueba (Jet A-1)' },
        { type: 'text', k: 'prue.hid.secadoComo', label: 'Cómo se secó', placeholder: 'Aire seco, horno…' }
      ]),
      { type: 'heading', label: 'Prueba de giro o de banco', help: 'Giro: la bomba girando sin carga hidráulica. Banco: con agua, presión y caudal. Hasta que se estabilicen las temperaturas.' },
      { type: 'seg', k: 'prue.giro.tipo', label: 'Prueba', options: [{ v: 'No se hizo', l: 'No se hizo (sin banco)' }, 'Giro', 'Banco'] },
      ...si(giroOn, [
        { type: 'number', k: 'prue.giro.rpm', label: 'rpm', int: true, third: true },
        { type: 'number', k: 'prue.giro.dur', label: 'Duración', unit: 'min', int: true, third: true },
        { type: 'number', k: 'prue.giro.amb', label: 'T. ambiente', unit: '°C', third: true }
      ]),
      ...si(bancoOn, [
        { type: 'number', k: 'prue.giro.pSuc', label: 'P. succión', ...PU, half: true },
        { type: 'number', k: 'prue.giro.pDes', label: 'P. descarga', ...PU, half: true },
        { type: 'number', k: 'prue.giro.caudal', label: 'Caudal', unit: 'm³/h', half: true, opt: true },
        { type: 'number', k: 'prue.giro.corr', label: 'Corriente', unit: 'A', half: true, opt: true }
      ]),
      ...si(giroOn, [
        { type: 'slot', id: 'temps' },
        { type: 'seg', k: 'prue.giro.fuga', label: 'Sello / empaquetadura', options: FUGA_SELLO, help: 'Con empaquetadura, un goteo es normal.' },
        { type: 'multi', k: 'prue.giro.obs', label: 'Observado', options: OBS_GIRO, sm: true },
        { type: 'seg', k: 'prue.giro.res', label: 'Resultado', options: RES_GIRO }
      ]),
      { type: 'textarea', k: 'prue.obs', label: 'Observaciones', rows: 2, opt: true, placeholder: 'Banco usado, motor del taller, ajustes hechos durante la prueba…' },
      { type: 'heading', label: 'Fotos de las pruebas' },
      { type: 'slot', id: 'prueFotos' }
    ]
  },
  {
    id: 'monta', title: 'Montaje', heading: 'Montaje y alineación',
    when: (d) => !!(d.alcance && (d.alcance.monta || d.alcance.alineacion)),
    na: { text: 'Este paso aplica si Solvers monta la bomba en sitio o hace la alineación de garantía (se marca en «General», Alcance).', k: 'alcance.alineacion', label: 'Alineación y arranque (garantía)' },
    items: [
      { type: 'date', k: 'monta.fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'monta.resp', label: 'Responsable', half: true },
      { type: 'auto', id: 'montaSitio', label: 'Encontrado al desmontar', when: (d) => !!(d.alcance && d.alcance.desmonta) },
      ...si(montaOn, [
        { type: 'heading', label: 'Base, lechada y nivel', help: 'Solo si Solvers monta la bomba en sitio.' },
        { type: 'chips', k: 'monta.base.estado', label: 'Base', options: BASE_MONTA, otro: true, sm: true },
        { type: 'chips', k: 'monta.base.lechada', label: 'Lechada (grout)', options: LECHADA_MONTA, otro: true, sm: true },
        { type: 'seg', k: 'monta.base.vacios', label: 'Vacíos bajo la base', options: VACIOS, help: 'Prueba de golpeteo (sonido hueco) sobre la base ya con lechada.' },
        { type: 'number', k: 'monta.base.nivL', label: 'Nivel longitudinal', unit: 'mm/m', half: true },
        { type: 'number', k: 'monta.base.nivT', label: 'Nivel transversal', unit: 'mm/m', half: true },
        { type: 'auto', id: 'montaNivel', label: `Criterio (≤ ${NIV_MAX.toLocaleString('es')} mm/m)` }
      ]),
      { type: 'heading', label: 'Ya montada · dejado' },
      { type: 'slot', id: 'montaVerif' },
      { type: 'heading', label: 'Torques' },
      { type: 'seg', k: 'monta.torqU', label: 'Unidad de torque', options: ['N·m', 'lb·ft'] },
      ...si(montaOn, [{ type: 'number', k: 'monta.torqAnc', label: 'Pernos de anclaje (base)', ...MU, half: true }]),
      { type: 'number', k: 'monta.torqPatas', label: 'Pernos de las patas', ...MU, half: true, help: 'Bomba y motor a la base, después de alinear.' },
      { type: 'heading', label: 'Alineación del acople', help: 'Con la bomba y el motor fríos, después de la pata coja y la tensión de tuberías.' },
      { type: 'auto', id: 'montaRpm', label: 'Datos del paso «Bomba»' },
      { type: 'slot', id: 'montaAlin' },
      { type: 'text', k: 'monta.alin.calzas', label: 'Calzas bajo el motor', opt: true, placeholder: 'Acero inoxidable; cuántas por pata…' },
      { type: 'heading', label: 'Acople, giro y guarda' },
      { type: 'multi', k: 'monta.acople', label: 'Acople', options: ACOPLE_MONTA, sm: true },
      { type: 'auto', id: 'montaGiro', label: 'Giro de la bomba' },
      { type: 'seg', k: 'monta.giroMotor', label: 'Sentido de giro del motor desacoplado', options: GIRO_MOTOR, help: 'Con el acople suelto, antes de acoplar. «Corregido»: giraba al revés y se cambió la conexión.' },
      { type: 'check', k: 'monta.guarda', label: 'Guarda del acople instalada' },
      ...si((d) => d.perfil === 'jet', [
        { type: 'heading', label: 'Jet A-1', help: 'Verificaciones del perfil de combustible de aviación (confirmar la especificación del cliente).' },
        { type: 'check', k: 'monta.jet.guardaNC', label: 'Guarda del acople de material no chispeante' },
        { type: 'check', k: 'monta.jet.motorEx', label: 'Motor a prueba de explosión: marcado, envolvente, prensaestopas y sellos de conduit en buen estado' },
        { type: 'check', k: 'monta.jet.tierra', label: 'Continuidad de puesta a tierra y equipotencialidad de bomba, motor y base (práctica recomendada)' }
      ]),
      { type: 'textarea', k: 'monta.obs', label: 'Observaciones', rows: 2, opt: true, placeholder: 'Correcciones hechas, tuberías reajustadas, pendientes del cliente…' },
      { type: 'heading', label: 'Fotos del montaje' },
      { type: 'slot', id: 'montaFotos' }
    ]
  },
  {
    id: 'arranque', title: 'Arranque', heading: 'Puesta en marcha',
    when: (d) => !!(d.alcance && d.alcance.alineacion),
    na: { text: 'Este paso aplica si Solvers hace la alineación y el arranque de garantía (se marca en «General», Alcance).', k: 'alcance.alineacion', label: 'Alineación y arranque (garantía)' },
    items: [
      { type: 'date', k: 'arr.fecha', label: 'Fecha', half: true },
      { type: 'time', k: 'arr.hora', label: 'Hora de arranque', half: true, now: true },
      { type: 'text', k: 'arr.resp', label: 'Responsable', half: true },
      { type: 'number', k: 'arr.amb', label: 'Temperatura ambiente', unit: '°C', half: true, help: 'Con ella se evalúa la elevación de temperatura de los cojinetes.' },
      { type: 'heading', label: 'Lista previa al arranque', help: 'Todo marcado antes de arrancar. Guarda y sentido de giro salen del paso «Montaje»; se pueden desmarcar.' },
      { type: 'slot', id: 'arrPre' },
      { type: 'heading', label: 'Lecturas de arranque' },
      { type: 'auto', id: 'arrPlaca', label: 'Datos de placa (paso «Bomba»)' },
      { type: 'seg', k: 'arr.presU', label: 'Unidad de presión', options: UNID_PRES, help: 'Solo cambia la etiqueta: escribe las presiones en la unidad elegida.' },
      { type: 'slot', id: 'arrLect' },
      { type: 'heading', label: 'Vibración', help: 'Solvers no mide vibración. Si el cliente o un tercero la mide, anexa su reporte.' },
      { type: 'check', k: 'arr.vib.si', label: 'El cliente o un tercero midió la vibración' },
      ...si((d) => !!((d.arr || {}).vib || {}).si, [
        { type: 'text', k: 'arr.vib.quien', label: 'Quién la midió y qué resultó', placeholder: 'Predictivo del cliente; resultado según su reporte…' },
        { type: 'slot', id: 'arrVibFotos' }
      ]),
      { type: 'heading', label: 'Resultado' },
      { type: 'seg', k: 'arr.res', label: 'Operación', options: RES_ARR },
      { type: 'text', k: 'arr.repCli', label: 'Representante del cliente', placeholder: 'Nombre y cargo' },
      { type: 'textarea', k: 'arr.obs', label: 'Observaciones', rows: 2, opt: true, placeholder: 'Ajustes hechos al arrancar, punto de operación, pendientes del cliente…' },
      { type: 'heading', label: 'Fotos del arranque' },
      { type: 'slot', id: 'arrFotos' }
    ]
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

/** Texto del desbalance admisible (ISO 21940-11) y el resultado de los residuales finales. */
function balTxt(d, rp) {
  const b = rp.bal;
  if (!b.aplica) return '';
  const B = R(d).bal || {};
  const rpm = num((d.bomba || {}).rpm);
  if (b.adm === null) {
    const falta = [!B.grado && 'el grado', !num(B.masa) && 'la masa', !rpm && 'las rpm (paso «Bomba»)'].filter(Boolean).join(', ');
    return `<span class="auto-txt">Falta ${esc(falta)}<small>${esc(FUENTE_BAL)}</small></span>`;
  }
  const g = (x) => fmt(x, x < 100 ? 1 : 0);
  const res = b.r.map((r, i) => (r === null ? '' : ` · plano ${i + 1} <span class="${r ? 'ok-t' : 'warn-t'}">${r ? '✔' : '✖'}</span>`)).join('');
  return `<span class="auto-txt">${b.planos === 2 ? `${g(b.admPl)} g·mm por plano (total ${g(b.adm)})` : `${g(b.adm)} g·mm`}${res}<small>${esc(FUENTE_BAL)}, a ${esc(fmt(rpm, 0))} rpm.${b.planos === 2 ? ' Reparto en partes iguales (rotor simétrico); el reporte del taller manda.' : ''}</small></span>`;
}

/** Texto del criterio de la hidrostática: presión mínima de prueba y duración, con ✔/✖. */
function hidTxt(pr) {
  const h = pr.hid;
  if (!h.si) return '';
  const u = esc(pr.u);
  const ok = (r) => (r === null ? '' : ` <span class="${r ? 'ok-t' : 'warn-t'}">${r ? '✔' : '✖'}</span>`);
  const pres = h.req === null ? 'Anota la presión máx. de trabajo' : `Prueba ≥ ${esc(fmt(h.req, 1))} ${u}${ok(h.rP)}`;
  const dur = `${h.dur === null ? `Mínimo ${HID_MIN} min` : `${esc(fmt(h.dur, 0))} min`}${ok(h.rDur)}`;
  return `<span class="auto-txt">${pres} · ${dur}<small>${esc(FUENTE_HID)}.</small></span>`;
}

/** Textos automáticos del paso «Montaje»: lo encontrado al desmontar, el nivel de la base, rpm/DBSE y el giro. */
function montaAutos(d, s, mo, si) {
  const ok = (r) => (r === null ? '' : ` <span class="${r ? 'ok-t' : 'warn-t'}">${r ? '✔' : '✖'}</span>`);
  const B = d.bomba || {};
  const enc = [['Pata coja', si.rPC], ['Tensión de tuberías', si.rTen], ['Alineación', si.rAlin]].filter((x) => x[1] !== null);
  const bs = (d.monta || {}).base || {};
  const nivs = [['Long.', mo.niv.L], ['Transv.', mo.niv.T]].filter((x) => x[1].v !== null);
  const rpm = num(B.rpm);
  return {
    montaSitio: enc.length
      ? `<span class="auto-txt">${enc.map(([l, r]) => `${esc(l)}${ok(r)}`).join(' · ')}<small>Paso «Sitio»${si.out ? ': lo marcado ✖ se corrige ahora' : ''}.</small></span>`
      : '<span class="auto-txt">Sin verificaciones en el paso «Sitio»</span>',
    montaNivel: nivs.length
      ? `<span class="auto-txt">${nivs.map(([l, x]) => `${l} ${esc(fmt(Math.abs(x.v), 3))} mm/m${ok(x.r)}`).join(' · ')}<small>${esc(FUENTE_NIV)}.</small></span>`
      : `<span class="auto-txt">${bs.estado || bs.lechada ? 'Anota el nivel' : 'Nivel de precisión'} sobre las superficies de montaje<small>${esc(FUENTE_NIV)}. En pulgadas: mm/m = milésimas por pulgada.</small></span>`,
    montaRpm: `<span class="auto-txt">${rpm === null ? '<span class="warn-t">Faltan las rpm</span>' : `${esc(fmt(rpm, 0))} rpm`}${num(B.dbse) !== null ? ` · DBSE ${esc(fmt(num(B.dbse), 1))} mm` : ''}${B.acople ? ` · acople ${esc(B.acople)}` : ''}<small>Las rpm eligen la tolerancia de alineación (⚙).</small></span>`,
    montaGiro: B.giro
      ? `<span class="auto-txt">${esc(B.giro)}, visto desde el acople<small>Paso «Bomba». El motor debe girar igual.</small></span>`
      : '<span class="auto-txt warn-t">Sin dato: anótalo en «Bomba»</span>'
  };
}

/** Texto automático del paso «Puesta en marcha»: datos de placa con los que se evalúan las lecturas. */
function arrPlaca(d, ar) {
  const B = d.bomba || {};
  const ac = B.acc || {};
  const rpm = num(B.rpm);
  if (!esElectrico(d)) return `<span class="auto-txt">${esc(ac.tipo)}${rpm !== null ? ` · ${esc(fmt(rpm, 0))} rpm` : ''}<small>Sin lecturas eléctricas: el accionador no es un motor eléctrico.</small></span>`;
  const falta = [ar.iPlaca === null && 'corriente', ar.vPlaca === null && 'tensión'].filter(Boolean);
  const partes = [ar.iPlaca !== null && `${fmt(ar.iPlaca, 1)} A`, ar.vPlaca !== null && `${fmt(ar.vPlaca, 0)} V`, rpm !== null && `${fmt(rpm, 0)} rpm`, num(B.caudal) !== null && `${fmt(num(B.caudal), 0)} m³/h`, num(B.altura) !== null && `${fmt(num(B.altura), 0)} m`].filter(Boolean);
  return `<span class="auto-txt">${partes.length ? esc(partes.join(' · ')) : 'Sin datos de placa'}${falta.length ? ` <span class="warn-t">· falta ${esc(falta.join(' y '))} del motor</span>` : ''}<small>Corriente y tensión del motor evalúan las lecturas eléctricas.</small></span>`;
}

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
      sitio: { op: { obs: [] }, pc: { b: ['', '', '', ''], m: ['', '', '', ''] }, ten: {}, alin: {}, fotos: [] },
      recep: { estado: [], aceite: [], fotos: [] },
      desarme: { comp: [], fotos: [] },
      end: { ens: [] },
      diag: { trab: {}, extra: [] },
      rep: { trab: {}, rptos: [], bal: { fotos: [] }, torq: [], torqU: 'N·m', pres: [], fotos: [] },
      prue: { presU: 'bar', hid: { lect: [] }, giro: { obs: [], temps: [] }, fotos: [] },
      arr: { presU: 'bar', pre: {}, lect: [], vib: { fotos: [] }, fotos: [] },
      monta: { base: {}, torqU: 'N·m', pc: { b: ['', '', '', ''], m: ['', '', '', ''] }, ten: {}, alin: { enc: {}, obj: {}, dej: {} }, acople: [], jet: {}, fotos: [] },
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
    if (!d.sitio || typeof d.sitio !== 'object') { d.sitio = { op: { obs: [] }, pc: { b: ['', '', '', ''], m: ['', '', '', ''] }, ten: {}, alin: {}, fotos: [] }; ch = true; }
    if (!d.recep || typeof d.recep !== 'object') { d.recep = { estado: [], aceite: [], fotos: [] }; ch = true; }
    if (!d.desarme || typeof d.desarme !== 'object') { d.desarme = { comp: [], fotos: [] }; ch = true; }
    if (!d.end || typeof d.end !== 'object') { d.end = { ens: [] }; ch = true; }
    if (!d.diag || typeof d.diag !== 'object') { d.diag = { trab: {}, extra: [] }; ch = true; }
    if (!d.rep || typeof d.rep !== 'object') { d.rep = { trab: {}, rptos: [], bal: { fotos: [] }, torq: [], torqU: 'N·m', pres: [], fotos: [] }; ch = true; }
    if (!d.prue || typeof d.prue !== 'object') { prueBase(d); ch = true; }
    if (!d.monta || typeof d.monta !== 'object') { montaBase(d); ch = true; }
    if (!d.arr || typeof d.arr !== 'object') { arrBase(d); ch = true; }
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
    const si = sitioStats(d, s);
    const rc = recepStats(d, s);
    const ds = desStats(d);
    const en = endStats(d);
    const mo = montaStats(d, s);
    const ar = arrStats(d, s);
    const fuera = e.out + m.out + rc.out + (si.aplica ? si.out : 0) + (en.aplica ? en.rech : 0) + (mo.aplica ? mo.out : 0) + (ar.aplica ? ar.nFuera : 0);
    const partes = [`Perfil ${corto(perfilInforme(d, s))}`, ds.n && `${ds.n} componentes`, e.n && `${e.n} estaciones`, m.n && `${m.n} mediciones`].filter(Boolean).join(' · ');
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
    const si = sitioStats(d, s);
    const rc = recepStats(d, s);
    const ds = desStats(d);
    const en = endStats(d);
    const dg = diagStats(d, s);
    const rp = repStats(d, s);
    const pr = prueStats(d, s);
    const mo = montaStats(d, s);
    const ar = arrStats(d, s);
    const p = perfilDe(perfilInforme(d, s));
    const fuera = e.out + m.out + rc.out + (si.aplica ? si.out : 0) + (en.aplica ? en.rech : 0) + (mo.aplica ? mo.out : 0) + (ar.aplica ? ar.nFuera : 0);
    const strip = [
      { l: 'Perfil', v: corto(p.v) },
      { l: 'Reempl.', v: ds.n ? ds.reemplazar : '–', cls: ds.reemplazar ? 'lv2' : '' },
      { l: 'Eje', v: e.n ? `${e.n} est.` : '–', cls: e.out ? 'lv2' : '' },
      { l: 'Medic.', v: m.n || '–' },
      { l: 'Fuera', v: fuera, cls: fuera ? 'lv2' : e.n || m.n || rc.ax !== null || (si.aplica && si.n) || (en.aplica && en.conRes) || (mo.aplica && mo.n) || (ar.aplica && ar.nLect) ? 'lv0' : '' }
    ];
    const axTxt = rc.ax === null
      ? (rc.cAx ? `${esc(critTxt(rc.cAx, null, s))}${rc.cAx.fuente ? ` · ${esc(rc.cAx.fuente)}` : ''}` : 'Sin criterio en este perfil')
      : `<span class="${rc.rAx === false ? 'warn-t' : rc.rAx ? 'ok-t' : ''}">${esc(fmtLen(rc.ax, s))} ${resTxt(rc.rAx)}</span> · ${rc.cAx ? `${esc(critTxt(rc.cAx, null, s))}${rc.cAx.fuente ? ` (${esc(rc.cAx.fuente)})` : ''}` : 'sin criterio'}`;
    const autos = {
      perfilNormas: `${esc(p.normas)}. Precarga los criterios; el manual del fabricante siempre manda.`,
      recepAxial: `<span class="auto-txt">${axTxt}<small>Mismo criterio que «Juego axial del rotor» en Mediciones.</small></span>`,
      balAdm: balTxt(d, rp),
      hidSold: pr.sold.length
        ? `<span class="auto-txt warn-t">${esc(pr.sold.join(', '))} con soldadura<small>Reparación: API 610 pide la prueba hidrostática.</small></span>`
        : '<span class="auto-txt">Ninguna en la Reparación<small>Igual se puede hacer si el cliente la pide.</small></span>',
      hidCrit: hidTxt(pr),
      ...montaAutos(d, s, mo, si),
      arrPlaca: arrPlaca(d, ar)
    };
    const warnSecs = new Set();
    if (e.out) warnSecs.add('eje');
    if (rc.out) warnSecs.add('recepcion');
    if (ds.reemplazar || ds.danado) warnSecs.add('desarme');
    if (si.aplica && si.out) warnSecs.add('sitio');
    if (m.out || m.outDej) warnSecs.add('mediciones');
    if (en.aplica && en.rech) warnSecs.add('end');
    if (rp.bal.out || rp.giroMal) warnSecs.add('rep');
    if (pr.out || (pr.aplica && pr.sold.length && !pr.hid.si)) warnSecs.add('pruebas');
    if (mo.aplica && (mo.out || mo.giroMal)) warnSecs.add('monta');
    if (ar.out) warnSecs.add('arranque');
    const doneSecs = new Set();
    if (d.numero && d.cliente && d.tag) doneSecs.add('general');
    if ((d.participantes || []).length) doneSecs.add('equipo');
    if (d.bomba && d.bomba.tipo && (d.bomba.servicio || d.bomba.fabricante)) doneSecs.add('bomba');
    if (si.aplica && si.n) doneSecs.add('sitio');
    if (d.recep && d.recep.conjunto && d.recep.gira && rc.okReq === rc.nReq) doneSecs.add('recepcion');
    if (ds.n && ds.insp === ds.n) doneSecs.add('desarme');
    if (e.n) doneSecs.add('eje');
    if (m.n) doneSecs.add('mediciones');
    if (en.aplica && en.n && en.conRes === en.n) doneSecs.add('end');
    if (dg.n ? dg.pend === 0 : !!(d.diag && (d.diag.just || d.diag.fecha))) doneSecs.add('diag');
    if (rp.pend === 0 && rp.giro) doneSecs.add('rep');
    if (pr.listo) doneSecs.add('pruebas');
    if (mo.listo) doneSecs.add('monta');
    if (ar.listo) doneSecs.add('arranque');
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
      case 'sitio': return slotSitio(el, ctx);
      case 'sitioFotos': return slotFotos(el, ctx, {
        lista: () => { const S = ctx.d.sitio || (ctx.d.sitio = {}); if (!Array.isArray(S.fotos)) S.fotos = []; return S.fotos; },
        cap: 'Antes de desmontar', boton: 'Foto del conjunto', ayuda: 'Conjunto, acople, bridas, base y placa. Escribe la leyenda bajo cada foto.'
      });
      case 'recepFotos': return slotFotosReq(el, ctx, {
        lista: () => { const R = ctx.d.recep || (ctx.d.recep = {}); if (!Array.isArray(R.fotos)) R.fotos = []; return R.fotos; },
        req: () => fotosRecepReq(getSettings()),
        ayuda: 'Toca cada cuadro para tomar la foto pedida. La lista se cambia en ⚙.'
      });
      case 'desarme': return slotDesarme(el, ctx);
      case 'desFotos': return slotFotos(el, ctx, {
        lista: () => { const D = ctx.d.desarme || (ctx.d.desarme = {}); if (!Array.isArray(D.fotos)) D.fotos = []; return D.fotos; },
        cap: 'Marcas de posición', boton: 'Foto de las marcas / del desarme', ayuda: 'Marcas de posición (match marks) y vistas generales. Las fotos de cada componente van en su ficha.'
      });
      case 'end': return slotEnd(el, ctx);
      case 'diag': return slotDiag(el, ctx);
      case 'rep': return slotRep(el, ctx);
      case 'rptos': return slotRptos(el, ctx);
      case 'torq': return slotTorq(el, ctx);
      case 'repDej': return slotRepDej(el, ctx);
      case 'balFotos': return slotFotos(el, ctx, {
        lista: () => repBase(ctx.d).bal.fotos,
        cap: 'Reporte de balanceo', boton: 'Foto del reporte de balanceo', ayuda: 'Foto de cada hoja del reporte del taller (desbalance inicial y final por plano).'
      });
      case 'repFotos': return slotFotos(el, ctx, {
        lista: () => repBase(ctx.d).fotos,
        cap: 'Ensamble', boton: 'Foto del ensamble', ayuda: 'Reparaciones hechas, rotor armado, sello instalado, bomba terminada y pintada.'
      });
      case 'hidLect': return slotHidLect(el, ctx);
      case 'temps': return slotTemps(el, ctx);
      case 'prueFotos': return slotFotos(el, ctx, {
        lista: () => prueBase(ctx.d).fotos,
        cap: 'Pruebas', boton: 'Foto de la prueba', ayuda: 'Manómetro al inicio y al final de la hidrostática, bomba en el banco, termómetro, reporte.'
      });
      case 'montaVerif': return slotMontaVerif(el, ctx);
      case 'montaAlin': return slotMontaAlin(el, ctx);
      case 'montaFotos': return slotFotos(el, ctx, {
        lista: () => montaBase(ctx.d).fotos,
        cap: 'Montaje', boton: 'Foto del montaje', ayuda: 'Base y lechada, calzas, lectura final del alineador, guarda instalada, bomba montada.'
      });
      case 'arrPre': return slotArrPre(el, ctx);
      case 'arrLect': return slotArrLect(el, ctx);
      case 'arrVibFotos': return slotFotos(el, ctx, {
        lista: () => arrBase(ctx.d).vib.fotos,
        cap: 'Reporte de vibración', boton: 'Foto del reporte de vibración', ayuda: 'Foto de cada hoja del reporte del cliente o del tercero que midió.'
      });
      case 'arrFotos': return slotFotos(el, ctx, {
        lista: () => arrBase(ctx.d).fotos,
        cap: 'Arranque', boton: 'Foto del arranque', ayuda: 'Manómetros y amperímetro en operación, sello sin fuga, bomba operando.'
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

const baseName = (d) => nombreInforme(d.numero, [d.tag], 'mantenimiento_bomba');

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
