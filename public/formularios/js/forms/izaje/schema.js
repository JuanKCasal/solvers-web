// Formulario «Levantamiento izaje cono-riser»: mediciones de campo para la estrategia de izaje del cono-riser del
// regenerador D-6103/04 (FCC, Refinería El Palito) del proyecto SOLVERS solvers-izaje (SOL-IZJ).
// Toma lo que pide el memorándum SOL-IZJ-MEM-001 Rev. C y las tablas de verificación de los planos (PL-104, PL-105,
// PL-301/302, PL-202): orejas de la plenum y del casco, puntos del riser y de la 104, descenso, giro y centrado del
// riser, juntas y deformación del cono, bocas de visita y cota del marco. v1.11.0 (13-12-2026).
// Mide con cinta, láser, plomada y cámara: cada ángulo o cota se puede tomar de forma indirecta (calc.js) y cualquier
// medida distinta va en «Otras medidas» o en un croquis a mano (lápiz).
import { getSettings } from '../../storage.js';
import { fotosDeInforme, blobToDataURL } from '../../photos.js';
import { toast, icon } from '../../ui.js';
import { APP_ID, APP_VERSION } from '../../config.js';
import { slotEquipo as slotEquipoComun } from '../../equipo.js';
import { esc, num, todayISO, nowHM, fechaVE, nombreInforme, shareOrDownload, download } from '../../util.js';
import {
  DATA_V, PLANO, radioSup, radioEsMedido, puntosStats, descensoD39, giroArco, descentramiento, inclinacion, generatriz,
  fmtAng, fmtMm, fmtSig, norm360
} from './calc.js';
import { slotPuntos } from './puntos.js';
import { slotMedios } from './medios.js';
import { slotTabla } from './tablas.js';
import { generarPdfInforme } from './pdf.js';

export const ROLES_LEV = ['Responsable del levantamiento', 'Ayudante de medición', 'Fotos', 'Vigía de espacio confinado', 'Representante del Consorcio', 'Representante de PDVSA'];
export const TIPOS_INSTR_LEV = ['Cinta métrica', 'Medidor láser de distancia', 'Plomada', 'Nivel láser', 'Nivel de burbuja', 'Escuadra / transportador', 'Cámara fotográfica', 'Pirómetro', 'Detector de gases'];
export const PARES = [['D', 17, 'P-1 / P-2'], ['A', 90, 'P-3 / P-4'], ['B', 162, 'P-5 / P-6'], ['C', 270, 'P-7 / P-8']];

const fotos = (d, path) => {
  const ps = path.split('.');
  let o = d;
  for (const p of ps.slice(0, -1)) { if (!o[p] || typeof o[p] !== 'object') o[p] = {}; o = o[p]; }
  const k = ps[ps.length - 1];
  if (!Array.isArray(o[k])) o[k] = [];
  return o[k];
};
const arr = (d, a, b) => { if (!d[a] || typeof d[a] !== 'object') d[a] = {}; if (!Array.isArray(d[a][b])) d[a][b] = []; return d[a][b]; };
const medios = (k, titulo, ayuda) => ({ type: 'slot', id: 'm:' + k, titulo, ayuda });

const sections = [
  {
    id: 'general', title: 'General', heading: 'Datos generales',
    items: [
      { type: 'text', k: 'numero', label: 'N° de levantamiento', half: true },
      { type: 'date', k: 'fecha', label: 'Fecha', half: true },
      { type: 'text', k: 'cliente', label: 'Cliente', list: 'cliente', half: true },
      { type: 'text', k: 'planta', label: 'Planta', half: true },
      { type: 'text', k: 'tag', label: 'Equipo', half: true },
      { type: 'text', k: 'proyecto', label: 'Proyecto', half: true },
      { type: 'time', k: 'horaInicio', label: 'Hora de inicio', half: true, now: true },
      { type: 'time', k: 'horaFin', label: 'Hora de fin', half: true, now: true },
      { type: 'text', k: 'condicion', label: 'Condición del equipo', placeholder: 'Abierto, ventilado, catalizador retirado, andamios hasta…' },
      { type: 'note', html: 'Orden sugerido: <b>Referencias</b> primero (marca angular, nivel y circunferencias), porque los ángulos por arco o cuerda y las cotas relativas salen de ahí. Lo que no quepa en el formulario va en <b>Otras medidas</b> o en un <b>croquis a mano</b> (botón en cada ficha y sección).' }
    ]
  },
  { id: 'equipo', title: 'Equipo', items: [{ type: 'slot', id: 'equipo' }] },
  {
    id: 'ref', title: 'Referencias', heading: 'Referencias de medición',
    items: [
      { type: 'heading', label: 'Marca angular de referencia (ítem 8)', help: 'Un punto que se pueda ver desde dentro: el eje de una boca de visita, una costura o una marca que hagas. Los ángulos por arco o cuerda se miden desde aquí.' },
      { type: 'text', k: 'ref.marca', label: 'Qué es la marca', placeholder: 'Eje de la boca de visita del piso …' },
      { type: 'number', k: 'ref.ang0', label: 'Ángulo de planta de la marca', unit: '°', half: true, help: '0° = norte de planta, como los planos.' },
      { type: 'seg', k: 'ref.sentido', label: 'Ángulos crecen (visto desde arriba)', options: ['Horario', 'Antihorario'], half: true },
      { type: 'text', k: 'ref.piso', label: 'Piso / plataforma de la boca', half: true },
      { type: 'number', k: 'ref.bocaEl', label: 'EL del eje de la boca', unit: 'mm', half: true },
      { type: 'heading', label: 'Nivel de referencia', help: 'Una referencia horizontal fija (línea del nivel láser, borde de una plataforma, costura del casco). Las cotas se pueden tomar como distancia vertical desde aquí.' },
      { type: 'text', k: 'ref.nivelDesc', label: 'Qué es el nivel', placeholder: 'Línea del nivel láser a la altura de…' },
      { type: 'number', k: 'ref.nivelEl', label: 'EL del nivel (si se conoce)', unit: 'mm', half: true, help: 'Vacío = las cotas quedan relativas.' },
      { type: 'heading', label: 'Circunferencias (radio de cada superficie)', help: 'Cinta alrededor; el radio sale de C / 2π. Se usa para pasar arco o cuerda a ángulo.' },
      { type: 'number', k: 'ref.circ.plenum', label: 'Plenum, exterior', unit: 'mm', half: true },
      { type: 'number', k: 'ref.circ.casco', label: 'Casco, interior (zona de las orejas)', unit: 'mm', half: true },
      { type: 'number', k: 'ref.circ.riser', label: 'Riser, exterior (tope)', unit: 'mm', half: true },
      { type: 'number', k: 'ref.circ.c104', label: 'Cono 104 (a la altura de sus orejas)', unit: 'mm', half: true },
      { type: 'auto', id: 'radios', label: 'Radios' },
      { type: 'text', k: 'ref.circDonde', label: 'Dónde se midió cada circunferencia', placeholder: 'Plenum a 300 mm bajo el cabezal…' },
      medios('ref', 'Referencias', 'Foto de la marca de referencia y del nivel.')
    ]
  },
  {
    id: 'plenum', title: 'Plenum', heading: 'Orejas de la cámara plenum (ítems 1–5)',
    items: [
      { type: 'slot', id: 'p:plenum' },
      { type: 'heading', label: 'Pares (ítem 4)', help: `Separación entre centros de los ojos de cada par. Placa igualadora calculada para ${PLANO.sepPar[0]}–${PLANO.sepPar[1]} mm.` },
      ...PARES.flatMap(([p, a, o]) => [
        { type: 'number', k: `pares.${p}.sep`, label: `Par ${p} (≈ ${a}°, ${o}) · separación`, unit: 'mm', half: true },
        { type: 'seg', k: `pares.${p}.plano`, label: 'Ojos en el mismo plano', options: ['Sí', 'No'], half: true },
        { type: 'text', k: `pares.${p}.central`, label: `Par ${p} · pieza central (medidas, material, unión, ¿desmontable?)`, placeholder: 'No tiene / PL 3/4" × 150 × 300 soldada…' }
      ]),
      { type: 'auto', id: 'pares', label: 'Pares' },
      { type: 'heading', label: 'Faldón y altura de las orejas (ítem 5 · crítico antes de cargar)' },
      { type: 'chips', k: 'falda.tipo', label: 'Las orejas están soldadas a', options: ['Cilindro de la plenum (sigue al nudillo)', 'Faldón corto con borde libre', 'No se puede ver'], otro: true },
      { type: 'number', k: 'falda.alto', label: 'Alto del faldón / cilindro hasta el nudillo', unit: 'mm', half: true },
      { type: 'number', k: 'falda.hOjos', label: 'Unión faldón–cabezal → centro de los ojos', unit: 'mm', half: true, help: 'Distancia vertical.' },
      { type: 'number', k: 'falda.aisl', label: 'Aislamiento o revestimiento exterior del fondo', unit: 'mm', half: true },
      { type: 'text', k: 'falda.nota', label: 'Cómo se ve el borde del faldón', placeholder: 'Libre / soldado al nudillo / no se ve' },
      medios('plenum', 'Plenum', 'Faldón, borde inferior, pares de frente con cinta, pieza central, espacio detrás de los ojos.')
    ]
  },
  {
    id: 'casco', title: 'Casco', heading: 'Orejas del casco (ítems 1–3, 6, 10)',
    items: [
      { type: 'slot', id: 'p:casco' },
      { type: 'text', k: 'casco.cota15', label: 'Qué mide la cota de 1,5 m de la foto de la oreja (ítem 6)' },
      { type: 'text', k: 'casco.cota63', label: 'A qué está referida la cota «63» del plano (ítem 2)' },
      { type: 'number', k: 'casco.cuello', label: 'Ø del cuello bajo el cono de transición (ítem 10)', unit: 'mm', half: true },
      { type: 'text', k: 'casco.boq180', label: 'Boquilla o boca rectangular a 180°', half: true },
      medios('casco', 'Casco', 'Cada oreja con cinta, placa base y su filete, zona del casco alrededor.')
    ]
  },
  {
    id: 'riserPts', title: 'Puntos riser', heading: 'Orejetas del riser y orejas de la 104 (ítem 17)',
    items: [
      { type: 'slot', id: 'p:riser' },
      { type: 'seg', k: 'riserPts.placa16', label: 'Placa horizontal de unión orejeta A–cabezal', options: ['Existe', 'No existe', 'No se ve'] },
      { type: 'seg', k: 'riserPts.cJunta', label: '¿Las orejas C o su placa base llegan a la junta 104/105?', options: ['Sí', 'No', 'No se ve'] },
      { type: 'textarea', k: 'riserPts.deformadas', label: 'Orejetas dobladas o inclinadas hacia la plenum', rows: 2, placeholder: 'Cuál y cuánto (plomada en la ficha)' },
      medios('riserPts', 'Riser', 'Vista general del tope del riser con las 4 orejetas, brazos y cabezal.')
    ]
  },
  {
    id: 'riserPos', title: 'Posición riser', heading: 'Descenso, giro y centrado del riser (ítem 18)',
    items: [
      { type: 'heading', label: 'Descenso Δ con los anillos D39 (riser) y E39 (casco)', help: `Los dos anillos están a la misma EL de diseño (200'-0" = ${PLANO.d39.toLocaleString('es-VE')} mm). Mide el desnivel en varias direcciones: + si el D39 (riser) está más abajo que el E39.` },
      { type: 'seg', k: 'riser.d39existe', label: 'Anillo D39 instalado en el riser', options: ['Sí', 'No', 'No se ve'], half: true },
      { type: 'text', k: 'riser.d39tol', label: 'Tolerancia de montaje (si se sabe)', half: true },
      { type: 'slot', id: 't:d39' },
      { type: 'heading', label: 'Giro del riser', help: 'Arco entre una marca del riser (orejeta, brazo, costura) y la marca fija con la que debería estar alineada según el plano. También sale de los ángulos de las orejetas A (Puntos riser).' },
      { type: 'text', k: 'riser.giro.marcaRiser', label: 'Marca del riser', half: true, placeholder: 'Brazo de 89°, orejeta A-1…' },
      { type: 'text', k: 'riser.giro.marcaFija', label: 'Marca fija', half: true, placeholder: 'Eje de la boca, ciclón 3…' },
      { type: 'number', k: 'riser.giro.arco', label: 'Arco entre las dos', unit: 'mm', half: true },
      { type: 'number', k: 'riser.giro.radio', label: 'Radio donde se midió el arco', unit: 'mm', half: true },
      { type: 'seg', k: 'riser.giro.sentido', label: 'El riser giró (visto desde arriba)', options: ['Horario', 'Antihorario'] },
      { type: 'auto', id: 'giro', label: 'Giro' },
      { type: 'heading', label: 'Centrado: separación riser–casco en planta', help: 'Distancia horizontal entre el riser y una superficie fija concéntrica (casco, anillo E39) en 4 u 8 direcciones a la misma altura. Con 3 o más lecturas se calcula cuánto y hacia dónde está corrido el riser.' },
      { type: 'text', k: 'riser.gapRef', label: 'Contra qué superficie y a qué altura', placeholder: 'Casco, a la altura del E39…' },
      { type: 'slot', id: 't:gaps' },
      { type: 'heading', label: 'Plomo del riser', help: 'Plomada desde el riser: desplazamiento horizontal en una altura conocida.' },
      { type: 'number', k: 'riser.plomo.h', label: 'Altura entre lecturas', unit: 'mm', half: true },
      { type: 'number', k: 'riser.plomo.dx', label: 'Desplazamiento horizontal', unit: 'mm', half: true },
      { type: 'number', k: 'riser.plomo.dir', label: 'Hacia qué ángulo se inclina (parte de arriba)', unit: '°', half: true },
      { type: 'auto', id: 'plomo', label: 'Inclinación', half: true },
      { type: 'textarea', k: 'riser.historia', label: 'Corrección anterior de su posición (cómo se hizo, quién lo dice)', rows: 2 },
      medios('riserPos', 'Posición del riser', 'D39 y E39 con la cinta, marcas del giro, plomada.')
    ]
  },
  {
    id: 'cono', title: 'Cono', heading: 'Cono, juntas y deformación (ítems 11–15, 22, 26)',
    items: [
      { type: 'heading', label: 'Generatrices (ítems 13, 18 y 26)', help: `Por cada dirección: cota de la W.L. riser–104 y de las juntas 104/105, 105/106 y 106/107; largo de las secciones medido sobre la superficie; borde superior e inferior de la zona deformada y su flecha. Diseño: alturas ${PLANO.sep.wl_j45} / ${PLANO.sep.j45_j56} / ${PLANO.sep.j56_j67} mm; largos ${PLANO.largos.l104} / ${PLANO.largos.l105} / ${PLANO.largos.l106} mm.` },
      { type: 'seg', k: 'cono.genModo', label: 'Las cotas de la tabla son', options: [{ v: 'abs', l: 'EL absolutas' }, { v: 'nivel', l: 'Distancia sobre el nivel de ref. (+ arriba)' }] },
      { type: 'slot', id: 't:gen' },
      { type: 'heading', label: 'Circunferencias del cono (ítem 13)' },
      { type: 'number', k: 'cono.circ.wl', label: 'W.L. riser–104', unit: 'mm', half: true },
      { type: 'number', k: 'cono.circ.j45', label: 'Junta 104/105', unit: 'mm', half: true },
      { type: 'number', k: 'cono.circ.j56', label: 'Junta 105/106', unit: 'mm', half: true },
      { type: 'number', k: 'cono.circ.j67', label: 'Junta 106/107', unit: 'mm', half: true },
      { type: 'number', k: 'cono.circ.f107', label: 'Fondo de la 107', unit: 'mm', half: true },
      { type: 'heading', label: 'Sección 104: diámetros a 90° (ítem 26 b)', help: 'Boca superior y boca inferior; 0–180°, 45–225°, 90–270°, 135–315°.' },
      ...[['s', 'superior'], ['i', 'inferior']].flatMap(([b, n]) => ['0', '45', '90', '135'].map((a) => ({ type: 'number', k: `cono.d104${b}.d${a}`, label: `${n} ${a}–${+a + 180}°`, unit: 'mm', half: true }))),
      { type: 'heading', label: 'Rigidizador: DI a C-S + 300 en la 104 (ítem 22)', help: 'Diseño ≈ 3.541 mm. Ubicar también las costuras longitudinales de la 104 (ángulo).' },
      ...['0', '45', '90', '135'].map((a) => ({ type: 'number', k: `cono.rig.d${a}`, label: `DI ${a}–${+a + 180}°`, unit: 'mm', half: true })),
      { type: 'auto', id: 'ovalidad', label: 'Ovalidad' },
      { type: 'text', k: 'cono.longit104', label: 'Ángulos de las costuras longitudinales de la 104' },
      { type: 'text', k: 'cono.pieza107', label: 'Qué recibe la 107 (108 o aro soporte), tipo de junta y EL (ítem 12)' },
      { type: 'text', k: 'cono.refract', label: 'Espesor del refractario y malla (riser y cono), catalizador (ítem 14)' },
      { type: 'textarea', k: 'cono.estado104', label: 'Estado de la 104, su nudillo y la soldadura riser–104 (ítems 11, 26 c)', rows: 2 },
      medios('cono', 'Cono', 'Zona deformada con persona o cinta de escala, juntas, 104, shroud, anillo soporte.')
    ]
  },
  {
    id: 'marco', title: 'Bocas y marco', heading: 'Bocas de visita, accesos y cota del marco (ítems 9, 29)',
    items: [
      { type: 'slot', id: 't:bocas' },
      { type: 'heading', label: 'Cabezal del riser y arriostramiento «A» de los ciclones (EL 228\'-0")' },
      { type: 'number', k: 'marco.corona', label: 'EL (o cota) de la corona del cabezal del riser', unit: 'mm', half: true },
      { type: 'number', k: 'marco.bocaE', label: 'Oreja de la tapa de la boca E sobre la corona', unit: 'mm', half: true },
      { type: 'number', k: 'marco.arrEl', label: 'EL (o cota) del eje del arriostramiento', unit: 'mm', half: true },
      { type: 'number', k: 'marco.arrD', label: 'Ø exterior con refractario', unit: 'mm', half: true },
      ...PARES.map(([p, a]) => ({ type: 'number', k: `marco.holg.${p}`, label: `Holgura arriostr.–corona, rayo ${p} (≈ ${a}°)`, unit: 'mm', half: true })),
      { type: 'textarea', k: 'marco.ciclones', label: 'Ciclones de 2.ª etapa respecto a los rayos de los pares (holgura libre)', rows: 2 },
      { type: 'textarea', k: 'marco.recorrido', label: 'Recorrido de las piezas del marco hasta el cabezal (obstáculos)', rows: 2 },
      medios('marco', 'Bocas y marco', 'Bocas por dentro y por fuera, recorrido, arriostramiento y corona del cabezal.')
    ]
  },
  {
    id: 'otros', title: 'Otras', heading: 'Otras medidas y croquis',
    items: [
      { type: 'note', html: 'Para todo lo que el formulario no tiene: escribe la medida con su referencia (desde dónde, con qué instrumento) o dibújala en un croquis.' },
      { type: 'slot', id: 't:otras' },
      medios('otros', 'Otras', 'Croquis generales, vistas de conjunto, lo que no tenga sección.')
    ]
  },
  {
    id: 'cierre', title: 'Cierre',
    items: [
      { type: 'textarea', k: 'obs', label: 'Observaciones generales', rows: 3 },
      { type: 'textarea', k: 'pendientes', label: 'Lo que no se pudo medir y por qué', rows: 3 },
      { type: 'heading', label: 'Resumen' },
      { type: 'slot', id: 'resumen' }
    ]
  }
];

/* ------------------------------ Cálculos para la pantalla ------------------------------ */

export function resultados(d) {
  const R = d.riser || {};
  const C = d.cono || {};
  const st = puntosStats(d);
  const d39 = descensoD39(R.d39);
  const giro = giroArco(R.giro);
  const desc = descentramiento(R.gaps, (d.ref || {}).sentido);
  const plomo = inclinacion((R.plomo || {}).dx, (R.plomo || {}).h);
  const gens = (C.gen || []).map((g) => generatriz(d, g));
  const deltas = gens.map((g) => g.delta).filter((x) => x !== null);
  const ovalidad = ['d104s', 'd104i', 'rig'].map((k) => {
    const v = ['0', '45', '90', '135'].map((a) => num(((C[k] || {})['d' + a]))).filter((x) => x !== null);
    return v.length >= 2 ? { k, max: Math.max(...v), min: Math.min(...v), dif: Math.max(...v) - Math.min(...v), n: v.length } : null;
  });
  const pares = PARES.map(([p]) => { const s = num(((d.pares || {})[p] || {}).sep); return { p, s, ok: s === null ? null : s >= PLANO.sepPar[0] && s <= PLANO.sepPar[1] }; });
  return { st, d39, giro, desc, plomo, gens, deltas, ovalidad, pares };
}

const okWarn = (ok, t) => `<span class="${ok ? 'ok-t' : 'warn-t'}">${t}</span>`;

const form = {
  id: 'izaje',
  prefix: 'LV',
  icon: 'layers',
  title: 'Levantamiento izaje cono-riser',
  shortTitle: 'Levantamiento izaje',
  description: 'Regenerador D-6103/04: orejas, puntos del riser, descenso y giro, juntas, bocas. Medidas indirectas, fotos y croquis a mano.',
  newLabel: 'Nuevo levantamiento',
  dupHelp: 'El ícono de copiar crea otro levantamiento con las mismas referencias, equipo y puntos (sin medidas ni fotos), para otra visita.',
  dupToast: 'Nuevo levantamiento con las mismas referencias',
  dupLabel: 'Duplicar: otra visita con las mismas referencias',
  emptyName: 'levantamientos',
  roles: ROLES_LEV,
  tiposInstr: TIPOS_INSTR_LEV,
  sections,

  newData() {
    return {
      DATA_V,
      numero: '', fecha: todayISO(), cliente: 'CONSORCIO ENERGY OIL', planta: 'Refinería El Palito (PDVSA)', tag: 'Regenerador D-6103/04 (FCC)',
      proyecto: 'Estrategia de izaje del cono-riser (SOL-IZJ)', horaInicio: nowHM(), horaFin: '', condicion: '',
      participantes: [], instrumentos: [],
      ref: { sentido: 'Horario', circ: {}, fotos: [] },
      puntos: [], pares: {}, falda: { fotos: [] }, casco: {}, riserPts: {},
      riser: { d39: [], gaps: [], giro: {}, plomo: {} },
      cono: { genModo: 'abs', gen: [], circ: {}, d104s: {}, d104i: {}, rig: {} },
      bocas: [], marco: { holg: {} }, otras: [],
      fotos: {}, obs: '', pendientes: ''
    };
  },

  migrate(d) {
    let ch = false;
    if (!d.DATA_V) { d.DATA_V = DATA_V; ch = true; }
    ['ref', 'riser', 'cono', 'marco', 'pares', 'falda', 'casco', 'riserPts', 'fotos'].forEach((k) => { if (!d[k] || typeof d[k] !== 'object') { d[k] = {}; ch = true; } });
    ['puntos', 'bocas', 'otras'].forEach((k) => { if (!Array.isArray(d[k])) { d[k] = []; ch = true; } });
    return ch;
  },

  recordTitle(d) { return d.numero ? `${d.numero} · ${d.tag || 'Levantamiento'}` : d.tag || 'Levantamiento nuevo'; },
  recordSubtitle(d) { return [d.cliente, fechaVE(d.fecha)].filter(Boolean).join(' · '); },
  recordMeta(d) {
    const st = puntosStats(d);
    return `${st.ubic} de ${st.n} puntos ubicados · ${totalImagenes(d)} imágenes`;
  },

  duplicate(d) {
    const base = { fecha: todayISO(), horaInicio: nowHM() };
    ['cliente', 'planta', 'tag', 'proyecto', 'participantes', 'instrumentos'].forEach((k) => { if (d[k] !== undefined) base[k] = JSON.parse(JSON.stringify(d[k])); });
    const r = d.ref || {};
    base.ref = { marca: r.marca, ang0: r.ang0, sentido: r.sentido, piso: r.piso, bocaEl: r.bocaEl, nivelDesc: r.nivelDesc, nivelEl: r.nivelEl, circ: { ...(r.circ || {}) }, circDonde: r.circDonde, fotos: [] };
    base.puntos = (d.puntos || []).map((p) => ({ id: p.id, grupo: p.grupo, nombre: p.nombre, plano: p.plano, sup: p.sup, angM: 'directo', desde: 'ref', lado: '+', elM: 'directo', fotos: [] }));
    return base;
  },

  compute(d) {
    const r = resultados(d);
    const s = getSettings();
    void s;
    const strip = [
      { l: 'Puntos', v: r.st.n ? `${r.st.ubic}/${r.st.n}` : '–' },
      { l: 'Δ riser', v: r.d39 ? fmtSig(r.d39.prom).replace(' mm', '') : r.deltas.length ? fmtSig(r.deltas.reduce((a, b) => a + b, 0) / r.deltas.length).replace(' mm', '') : '–' },
      { l: 'Giro', v: r.giro !== null ? fmtSig(r.giro, 1, '°') : r.st.nGiroA ? fmtSig(r.st.giroA, 1, '°') : '–' },
      { l: 'Excentr.', v: r.desc ? Math.round(r.desc.e) : '–' },
      { l: 'Imág.', v: totalImagenes(d) }
    ];
    const ref = d.ref || {};
    const radios = ['plenum', 'casco', 'riser', 'c104'].map((k) => {
      const R = radioSup(d, k);
      return R ? `${k === 'c104' ? '104' : k[0].toUpperCase() + k.slice(1)} R ${fmtMm(R)}${radioEsMedido(d, k) ? '' : ' (plano)'}` : '';
    }).filter(Boolean).join(' · ');
    const autos = {
      radios: radios ? `<span class="auto-txt">${radios}${num(ref.ang0) === null ? '<small class="warn-t">Falta el ángulo de la marca: sin él no salen los ángulos por arco o cuerda.</small>' : ''}</span>` : '',
      pares: r.pares.some((x) => x.s !== null) ? r.pares.filter((x) => x.s !== null).map((x) => okWarn(x.ok, `${x.p} ${fmtMm(x.s)}`)).join(' · ') + (r.pares.some((x) => x.ok === false) ? '<small class="warn-t"> Fuera de 300–420: la placa igualadora de ese par se recalcula.</small>' : '') : '',
      giro: r.giro !== null ? `<b>${fmtSig(r.giro, 2, '°')}</b> ${r.giro >= 0 ? 'horario' : 'antihorario'}${r.st.nGiroA ? ` · orejetas A: ${fmtSig(r.st.giroA, 1, '°')}` : ''}` : r.st.nGiroA ? `Orejetas A: ${fmtSig(r.st.giroA, 1, '°')}` : '',
      plomo: r.plomo !== null ? `${fmtAng(Math.abs(r.plomo), 2)}${num((d.riser || {}).plomo && d.riser.plomo.dir) !== null ? ` hacia ${norm360(num(d.riser.plomo.dir))}°` : ''}` : '',
      ovalidad: r.ovalidad.filter(Boolean).map((o) => `${o.k === 'rig' ? 'Rigidizador' : o.k === 'd104s' ? '104 sup.' : '104 inf.'}: ${fmtMm(o.dif)} (${o.n} diám.)`).join(' · ')
    };
    const warnSecs = new Set();
    if (r.pares.some((x) => x.ok === false)) warnSecs.add('plenum');
    if ((d.puntos || []).some((p) => p.existe === 'No' || (p.estado && p.estado !== 'Bueno'))) {
      (d.puntos || []).forEach((p) => { if (p.existe === 'No' || (p.estado && p.estado !== 'Bueno')) warnSecs.add(p.grupo === 'plenum' ? 'plenum' : p.grupo === 'casco' ? 'casco' : 'riserPts'); });
    }
    const done = new Set();
    if (d.numero && d.fecha) done.add('general');
    if ((d.participantes || []).length) done.add('equipo');
    if (num(ref.ang0) !== null && (ref.circ && Object.values(ref.circ).some((v) => num(v) !== null))) done.add('ref');
    const ubicGrupo = (gs) => { const L = (d.puntos || []).filter((p) => gs.includes(p.grupo)); return L.length && L.every((p) => p.existe === 'No' || p.existe === 'No se ve' || (p.angM && (p.ang || p.arco || p.cuerda))); };
    if (ubicGrupo(['plenum']) && (d.falda || {}).tipo) done.add('plenum');
    if (ubicGrupo(['casco'])) done.add('casco');
    if (ubicGrupo(['riserA', 'riserB', 'c104'])) done.add('riserPts');
    if (r.d39 || r.giro !== null || r.desc) done.add('riserPos');
    if (r.gens.length) done.add('cono');
    if ((d.bocas || []).length || num((d.marco || {}).arrEl) !== null) done.add('marco');
    if ((d.otras || []).length || (((d.fotos || {}).otros) || []).length) done.add('otros');
    if (d.horaFin) done.add('cierre');
    return { strip, autos, warnSecs, doneSecs: done };
  },

  mountSlot(id, el, ctx) {
    const d = ctx.d;
    if (id === 'equipo') {
      return slotEquipoComun(el, ctx, {
        roles: ROLES_LEV, tipos: TIPOS_INSTR_LEV, titPer: 'Personas', calMeses: () => 0,
        ayudaPer: 'Quien mide, quien anota, vigía, representantes del Consorcio y de PDVSA.',
        ayudaIns: 'Cintas, láser de distancia, nivel láser, plomada, cámara… con serie y calibración si la tienen.'
      });
    }
    if (id.startsWith('m:')) {
      const k = id.slice(2);
      const sec = sections.flatMap((s) => s.items).find((it) => it.id === id) || {};
      return slotMedios(el, ctx, { lista: () => fotos(d, 'fotos.' + k), cap: sec.titulo || '', ayuda: sec.ayuda, boton: 'Foto' });
    }
    if (id === 'p:plenum') return slotPuntos(el, ctx, { grupos: ['plenum'] });
    if (id === 'p:casco') return slotPuntos(el, ctx, { grupos: ['casco'] });
    if (id === 'p:riser') return slotPuntos(el, ctx, { grupos: ['riserA', 'riserB', 'c104', 'otro'], giro: true });
    const ang8 = (k) => () => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({ ang: String(a), ...k }));
    if (id === 't:d39') {
      return slotTabla(el, ctx, {
        lista: () => arr(d, 'riser', 'd39'),
        cols: [{ k: 'ang', l: 'Dirección', u: '°' }, { k: 'dz', l: 'Desnivel D39 bajo E39', u: 'mm', ph: '+ si el riser bajó' }],
        titulo: (r) => `Lectura a ${r.ang || '…'}°`, nueva: () => ({ ang: '', dz: '' }), add: 'Agregar lectura',
        preset: { label: 'Cargar 4 direcciones (0°, 90°, 180°, 270°)', filas: () => [0, 90, 180, 270].map((a) => ({ ang: String(a), dz: '' })) },
        total: () => { const x = descensoD39(arr(d, 'riser', 'd39')); return x ? `<b>Δ promedio ${fmtSig(x.prom, 1)}</b> (${x.n} lecturas, ${fmtMm(x.min)} a ${fmtMm(x.max)}; si varían mucho, el riser además está inclinado)` : ''; }
      });
    }
    if (id === 't:gaps') {
      return slotTabla(el, ctx, {
        lista: () => arr(d, 'riser', 'gaps'),
        cols: [{ k: 'ang', l: 'Dirección', u: '°' }, { k: 'g', l: 'Separación riser–superficie', u: 'mm' }],
        titulo: (r) => `A ${r.ang || '…'}°`, nueva: () => ({ ang: '', g: '' }), add: 'Agregar dirección',
        preset: { label: 'Cargar 8 direcciones (cada 45°)', filas: ang8({ g: '' }) },
        total: () => {
          const x = descentramiento(arr(d, 'riser', 'gaps'), (d.ref || {}).sentido);
          return x ? `<b>Riser corrido ${fmtMm(x.e, 1)} hacia ${fmtAng(x.dir, 0)}</b> · separación media ${fmtMm(x.g0, 1)} · residuo máx. ${fmtMm(x.resMax, 1)}${x.resMax > 10 ? ' <span class="warn-t">(lecturas poco coherentes: revisar o el riser/casco no es redondo)</span>' : ''}` : 'Con 3 o más direcciones se calcula el descentramiento.';
        }
      });
    }
    if (id === 't:gen') {
      return slotTabla(el, ctx, {
        lista: () => arr(d, 'cono', 'gen'),
        cols: [
          { k: 'ang', l: 'Dirección', u: '°', w: 'third' }, { k: 'wl', l: 'W.L. riser–104', u: 'mm', w: 'third' }, { k: 'j45', l: 'Junta 104/105', u: 'mm', w: 'third' },
          { k: 'j56', l: 'Junta 105/106', u: 'mm', w: 'third' }, { k: 'j67', l: 'Junta 106/107', u: 'mm', w: 'third' }, { k: 'l104', l: 'Largo 104 (sup.)', u: 'mm', w: 'third' },
          { k: 'l105', l: 'Largo 105 (sup.)', u: 'mm', w: 'third' }, { k: 'l106', l: 'Largo 106 (sup.)', u: 'mm', w: 'third' }, { k: 'flecha', l: 'Flecha máx.', u: 'mm', w: 'third' },
          { k: 'defSup', l: 'Deformación: borde sup.', u: 'mm', w: 'half' }, { k: 'defInf', l: 'Deformación: borde inf.', u: 'mm', w: 'half' }
        ],
        titulo: (r) => `Generatriz a ${r.ang || '…'}°`, nueva: () => ({ ang: '' }), add: 'Agregar generatriz',
        preset: { label: 'Cargar 8 generatrices (cada 45°)', filas: ang8({}) },
        res: (r) => {
          const g = generatriz(d, r);
          const partes = [];
          if (g.delta !== null) partes.push(`Δ W.L. ${fmtSig(g.delta)}`);
          ['WL–4/5', '4/5–5/6', '5/6–6/7'].forEach((n, i) => { if (g.sep[i]) partes.push(`${n} ${fmtMm(g.sep[i].s)} (${fmtSig(g.sep[i].dif)})`); });
          ['104', '105', '106'].forEach((n, i) => { if (g.largos[i]) partes.push(`L${n} ${fmtSig(g.largos[i].dif)}`); });
          return partes.length ? `<small class="help">${partes.join(' · ')} respecto al diseño</small>` : '';
        }
      });
    }
    if (id === 't:bocas') {
      return slotTabla(el, ctx, {
        lista: () => { if (!Array.isArray(d.bocas)) d.bocas = []; return d.bocas; },
        cols: [
          { k: 'nombre', l: 'Boca', txt: true, w: 'half' }, { k: 'piso', l: 'Piso', txt: true, w: 'half' }, { k: 'el', l: 'EL eje', u: 'mm', w: 'third' },
          { k: 'ang', l: 'Ángulo', u: '°', w: 'third' }, { k: 'diam', l: 'Ø libre', u: 'mm', w: 'third' }, { k: 'obst', l: 'Obstáculos / pieza máx. que pasa', txt: true, w: '' }
        ],
        titulo: (r, i) => r.nombre || `Boca ${i + 1}`, nueva: () => ({}), add: 'Agregar boca'
      });
    }
    if (id === 't:otras') {
      return slotTabla(el, ctx, {
        lista: () => { if (!Array.isArray(d.otras)) d.otras = []; return d.otras; },
        cols: [{ k: 'que', l: 'Qué se midió', txt: true, w: '' }, { k: 'valor', l: 'Valor', txt: true, w: 'half' }, { k: 'como', l: 'Desde dónde / con qué', txt: true, w: 'half' }],
        titulo: (r, i) => r.que || `Medida ${i + 1}`, nueva: () => ({}), add: 'Agregar medida'
      });
    }
    if (id === 'resumen') return slotResumen(el, ctx);
    return null;
  }
};

export function totalImagenes(d) {
  let n = 0;
  Object.values(d.fotos || {}).forEach((a) => { if (Array.isArray(a)) n += a.length; });
  (d.puntos || []).forEach((p) => { n += (p.fotos || []).length; });
  return n;
}

/* ---------------------------- Resumen y salidas ---------------------------- */

const baseName = (d) => nombreInforme(d.numero, ['levantamiento_izaje'], 'levantamiento_izaje');

function slotResumen(el, ctx) {
  const d = ctx.d;
  function render() {
    const r = resultados(d);
    el.innerHTML = `
      <div class="kpis">
        <div class="kpi"><span>Puntos ubicados</span><strong>${r.st.ubic} / ${r.st.n}</strong></div>
        <div class="kpi ${r.st.no ? 'lv2' : ''}"><span>No existen</span><strong>${r.st.no}</strong></div>
        <div class="kpi"><span>Δ riser (D39)</span><strong>${r.d39 ? fmtSig(r.d39.prom, 0) : '–'}</strong></div>
        <div class="kpi"><span>Giro</span><strong>${r.giro !== null ? fmtSig(r.giro, 1, '°') : '–'}</strong></div>
        <div class="kpi"><span>Excentricidad</span><strong>${r.desc ? fmtMm(r.desc.e) : '–'}</strong></div>
        <div class="kpi"><span>Imágenes</span><strong>${totalImagenes(d)}</strong></div>
      </div>
      <div class="actions col">
        <button type="button" class="btn primary big" data-out="pdf">${icon.pdf} Generar PDF</button>
        <div class="row2">
          <button type="button" class="btn secondary" data-out="sharepdf">${icon.share} Compartir PDF</button>
          <button type="button" class="btn ghost" data-out="json">${icon.download} Respaldo</button>
        </div>
      </div>
      <p class="help">Haz un respaldo (JSON con fotos) al salir de la refinería: se restaura en otro teléfono desde «Ajustes y respaldo».</p>`;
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
        const fs = {};
        for (const f of await fotosDeInforme(rec.id)) fs[f.id] = { rec: f.rec, w: f.w, h: f.h, data: await blobToDataURL(f.blob) };
        const data = { app: APP_ID, tipo: 'informe', version: APP_VERSION, exported: new Date().toISOString(), records: [rec], fotos: fs };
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
void esc;
