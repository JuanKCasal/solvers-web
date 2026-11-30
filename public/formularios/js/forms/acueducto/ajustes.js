// Inspección Acueducto · ajustes del formulario (declarativos; los dibuja js/ajustes.js).
// Pantalla: #/f/acueducto/ajustes (botón ⚙ en la lista de inspecciones). Se guardan en fs:settings → forms.acueducto.
// Los valores de la línea (manholes, abscisas, tramo, reparto) son aproximados (confirmados así por Juan
// el 29-11-2026) y se cambian aquí.
import { fmt, parsePK } from '../../util.js';

const defaults = {
  amarillo: '',
  rojo: '',
  nominal: '9,525',
  paso: '15',
  meta: '250',
  minReg: '10',
  vel: '10',
  decimales: '1',
  linea: 'Acueducto 72"',
  cliente: 'HIDROVEN',
  manholes: [
    { id: 'MH-A', abs: '0' },
    { id: 'MH-B', abs: '480' },
    { id: 'MH-C', abs: '980' },
    { id: 'MH-D', abs: '1480' }
  ],
  tramoDesde: '450',
  tramoHasta: '1130',
  reparto: [
    { equipo: 'Equipo 1', entrada: 'MH-B', hacia: 'MH-C', metros: '250' },
    { equipo: 'Equipo 2', entrada: 'MH-C', hacia: 'MH-B', metros: '250' },
    { equipo: 'Equipo 3', entrada: 'MH-B', hacia: 'MH-A', metros: '30' },
    { equipo: 'Equipo 3', entrada: 'MH-C', hacia: 'MH-D', metros: '150' }
  ],
  excluir: [] // informes que no entran al consolidado (lo maneja la pantalla del consolidado)
};

// Los espesores van siempre en mm (el medidor UT mide en mm): fixed = no siguen la unidad principal.
export const settingsAcueducto = {
  defaults,
  lists: { linea: { label: 'Líneas', defaults: ['Acueducto 72"'] } },
  sections: [
    {
      title: 'Semáforo de espesores',
      help: 'Lecturas menores que estos valores se pintan de amarillo o rojo. Vacíos = sin semáforo.',
      fields: [
        { key: 'amarillo', label: 'Amarillo bajo', type: 'number', unit: 'mm', fixed: true, half: true },
        { key: 'rojo', label: 'Rojo bajo', type: 'number', unit: 'mm', fixed: true, half: true }
      ]
    },
    {
      title: 'Valores por defecto',
      help: 'Tiempo por registro y velocidad son supuestos para el estimado; dentro del tubo manda el ritmo real.',
      fields: [
        { key: 'nominal', label: 'Espesor nominal', type: 'number', unit: 'mm', fixed: true, required: true, half: true },
        { key: 'paso', label: 'Paso entre registros', type: 'number', unit: 'm', required: true, half: true },
        { key: 'meta', label: 'Meta por equipo', type: 'number', unit: 'm', required: true, half: true },
        { key: 'minReg', label: 'Tiempo por registro', type: 'number', unit: 'min', required: true, half: true },
        { key: 'vel', label: 'Velocidad de marcha', type: 'number', unit: 'm/min', required: true, half: true },
        { key: 'decimales', label: 'Decimales del medidor UT', type: 'seg', half: true, options: [{ v: '1', label: '1 (8,9)' }, { v: '2', label: '2 (8,92)' }] }
      ]
    },
    {
      title: 'Línea',
      help: (A) => `Valores aproximados (D-089), editables. Tramo actual: ${fmt((parsePK(A.tramoHasta) ?? 0) - (parsePK(A.tramoDesde) ?? 0), 0)} m. Con las abscisas, cada progresiva se ubica en la línea para el consolidado.`,
      fields: [
        { key: 'linea', label: 'Nombre de la línea', type: 'text', half: true },
        { key: 'cliente', label: 'Cliente', type: 'text', half: true },
        {
          key: 'manholes', label: 'Manholes y su abscisa en la línea', type: 'table', addLabel: 'Agregar manhole',
          columns: [{ key: 'id', label: 'Manhole', placeholder: 'MH-…' }, { key: 'abs', label: 'Abscisa', type: 'pk', placeholder: '0+000' }]
        },
        { key: 'tramoDesde', label: 'Tramo a inspeccionar: desde', type: 'pk', placeholder: '0+450', half: true },
        { key: 'tramoHasta', label: 'hasta', type: 'pk', placeholder: '1+130', half: true }
      ]
    },
    {
      title: 'Reparto de los equipos',
      help: 'Se ofrece como sugerencia en el paso «Manhole» de cada inspección.',
      fields: [
        {
          key: 'reparto', type: 'table', addLabel: 'Agregar fila',
          columns: [
            { key: 'equipo', label: 'Equipo', placeholder: 'Equipo 1', w: 1.1 },
            { key: 'entrada', label: 'Entra por', placeholder: 'MH-B', w: 0.9 },
            { key: 'hacia', label: 'Hacia', placeholder: 'MH-C', w: 0.9 },
            { key: 'metros', label: 'm', type: 'number', placeholder: '250', w: 0.7 }
          ]
        }
      ]
    }
  ]
};
