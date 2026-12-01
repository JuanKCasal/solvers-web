# Genera docs/formularios/ejemplos/informe-ejemplo-bomba.json: un informe de ejemplo de «Mantenimiento de bombas»
# (MB-EJEMPLO-001, bomba OH2 P-2101A con eje doblado, anillo delantero gastado, rodamiento LA dañado, desalineada y con
# tensión en la brida de descarga; datos inventados
# como los de la maqueta). Se restaura en el teléfono con «Ajustes y respaldo → Restaurar respaldo»: SUMA el informe
# y sus fotos; no trae «settings», así que no toca ajustes, personas, instrumentos, listas ni contadores.
# Uso: python generar-ejemplo-bomba.py  (requiere Pillow). Gemelo de generar-ejemplo-acueducto.py.
import base64, io, json, os, time
from PIL import Image, ImageDraw, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
REC_ID = 'ejemplo-bomba-001'
AHORA = int(time.time() * 1000)


def fuente(t):
    for f in ('DejaVuSans-Bold.ttf', 'arialbd.ttf', 'Arial Bold.ttf'):
        try:
            return ImageFont.truetype(f, t)
        except OSError:
            pass
    return ImageFont.load_default()


def foto(texto, w=1600, h=900, color=(0, 27, 80)):
    im = Image.new('RGB', (w, h), (233, 238, 247))
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, w, 90], fill=color)
    dr.rectangle([0, 90, w, 104], fill=(254, 54, 0))
    dr.text((40, 22), 'FOTO DE EJEMPLO', font=fuente(48), fill=(255, 255, 255))
    # eje escalonado esquemático
    x = 120
    for ancho, alto in ((180, 150), (110, 200), (30, 230), (330, 215), (70, 200), (150, 190), (260, 175), (170, 150), (70, 110)):
        dr.rectangle([x, 520 - alto // 2, x + ancho, 520 + alto // 2], outline=(0, 27, 80), width=5, fill=(207, 220, 242))
        x += ancho
    dr.line([60, 520, w - 60, 520], fill=(93, 104, 120), width=2)
    dr.text((120, 720), texto, font=fuente(44), fill=(20, 32, 46))
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=72)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode(), w, h


def est(funcion, nom, L, p, tir='', tirDej='', desc='', estado='Bueno', obs='', ajuste=''):
    return {'id': 'est-' + desc.lower().replace(' ', '-')[:20] + str(L), 'funcion': funcion, 'desc': desc, 'nom': nom, 'L': L,
            'p': [{'a0': a, 'a90': b} for a, b in p] or [{'a0': '', 'a90': ''}], 'tir': tir, 'tirDej': tirDej,
            'estado': estado, 'ajuste': ajuste, 'obs': obs}


fotos = {}
fotos_eje = []
for i, cap in enumerate(['Croquis del eje hecho a mano', 'Eje en bloques en V con comparador']):
    data, w, h = foto(cap)
    fid = f'ejemplo-bomba-foto-{i + 1}'
    fotos[fid] = {'rec': REC_ID, 'w': w, 'h': h, 'data': data}
    fotos_eje.append({'id': fid, 'w': w, 'h': h, 'cap': cap})
fotos_sitio = []
for i, cap in enumerate(['Conjunto antes de desmontar']):
    data, w, h = foto(cap, color=(212, 46, 0))
    fid = f'ejemplo-bomba-sitio-{i + 1}'
    fotos[fid] = {'rec': REC_ID, 'w': w, 'h': h, 'data': data}
    fotos_sitio.append({'id': fid, 'w': w, 'h': h, 'cap': cap})

data = {
    'DATA_V': 1,
    'numero': 'MB-EJEMPLO-001', 'orden': 'OT-EJEMPLO', 'fechaInicio': '2026-11-10', 'fechaFin': '2026-11-27',
    'cliente': 'Cliente de ejemplo', 'planta': 'Refinería (ejemplo)', 'area': 'Destilación atmosférica',
    'contacto': 'Ing. de mantenimiento (ejemplo)', 'tipoTrabajo': 'Correctivo',
    'tag': 'P-2101A', 'perfil': 'api',
    'alcance': {'desmonta': True, 'monta': True, 'alineacion': True, 'end': True, 'pruebas': True},
    'participantes': [
        {'pid': 'ej-p1', 'nombre': 'Supervisor Ejemplo', 'cedula': 'V-1.111.111', 'rol': 'Supervisor'},
        {'pid': 'ej-p2', 'nombre': 'Mecánico Ejemplo', 'cedula': 'V-2.222.222', 'rol': 'Mecánico'},
        {'pid': 'ej-p3', 'nombre': 'Ayudante Ejemplo', 'cedula': 'V-3.333.333', 'rol': 'Ayudante'},
        {'pid': 'ej-p4', 'nombre': 'Inspector Ejemplo', 'cedula': 'V-4.444.444', 'rol': 'Inspector END'}
    ],
    'instrumentos': [
        {'iid': 'ej-i1', 'tipo': 'Micrómetro de exteriores', 'modelo': '125–150 mm (Ejemplo)', 'serie': '0000', 'calibracion': '2026-06-10', 'verificado': False},
        {'iid': 'ej-i2', 'tipo': 'Micrómetro de interiores / alexómetro', 'modelo': '100–160 mm (Ejemplo)', 'serie': '0001', 'calibracion': '2026-06-10', 'verificado': False},
        {'iid': 'ej-i3', 'tipo': 'Comparador de carátula', 'modelo': '0,01 mm (Ejemplo)', 'serie': '0002', 'calibracion': '2025-10-02', 'verificado': False},
        {'iid': 'ej-i4', 'tipo': 'Alineador láser', 'modelo': 'Ejemplo', 'serie': '0003', 'calibracion': '2026-03-15', 'verificado': False}
    ],
    'bomba': {
        'tipo': 'ch', 'api': 'OH2', 'servicio': 'Reflujo de tope', 'fluido': 'Nafta',
        'fabricante': 'Fabricante A (ejemplo)', 'modelo': '3×4-10', 'serie': '00-0000', 'etapas': '1',
        'caudal': '120', 'altura': '85', 'rpm': '1780', 'horas': '14000', 'impInst': '254', 'impMax': '267',
        'giro': 'Horario',
        'acc': {'tipo': 'Motor eléctrico', 'fabricante': 'Ejemplo', 'potencia': '30', 'tension': '480', 'corriente': '45'},
        'sello': 'Cartucho', 'plan': '11', 'dbse': '127', 'acople': 'Láminas / disco',
        'rodLA': '7310 BECBM (par)', 'rodLOA': '6310-C3', 'lubricacion': 'Aceite ISO VG 68 · anillo',
        'sintomas': ['Fuga de sello', 'Vibración'], 'ultimaRep': '03-2025 · fuga de sello'
    },
    'sitio': {
        'fecha': '2026-11-10', 'resp': 'Supervisor Ejemplo',
        'op': {'no': False, 'pSuc': '1,2', 'pDes': '9,6', 'caudal': '', 'iR': '43', 'iS': '44', 'iT': '43', 'tLA': '71', 'tLOA': '58',
               'obs': ['Fuga de sello', 'Ruido'], 'nota': 'Goteo continuo por el sello; ruido en el lado acople (ejemplo).'},
        'pc': {'b': ['0,02', '0,01', '0,03', '0,02'], 'm': ['0,02', '0,04', '0,12', '0,03']},
        'ten': {'suc': '0,03', 'des': '0,08'},
        'alin': {'metodo': 'Láser', 'vp': '0,21', 'va': '0,6', 'hp': '-0,15', 'ha': '0,9'},
        'base': 'Buena', 'lechada': 'Hueca / despegada', 'pernos': 'Buenos',
        'obs': 'Calza de 0,10 mm suelta bajo la pata P3 del motor (ejemplo).',
        'fotos': fotos_sitio
    },
    'eje': {
        'material': 'AISI 4140', 'longitud': '584', 'apoyo': 'Bloques en V', 'rosca': 'M30×2 izquierda',
        'fotos': fotos_eje,
        'est': [
            est('acople', '38,1', '80', [('38,09', '38,092')], '0,02', '0,01', 'Asiento de acople'),
            est('rodamiento', '50', '45', [('50,01', '50,007')], '0,01', '0,01', 'Rodamiento LA (par 7310)', ajuste='k5'),
            est('hombro', '58', '12', [('57,98', '57,98')], '', '', 'Hombro'),
            est('tramo', '55', '150', [('54,97', '54,96')], '0,02', '0,01', 'Tramo central'),
            est('rodamiento', '50', '27', [('50,008', '50,005')], '0,01', '0,01', 'Rodamiento LOA (6310-C3)', ajuste='k5'),
            est('tramo', '48', '60', [('47,98', '47,97')], '0,03', '0,01', 'Tramo a la caja de sello'),
            est('sello', '45', '110', [('44,992', '44,986'), ('44,99', '44,984')], '0,06', '0,01', 'Zona de camisa / sello', 'Rayado', 'Eje doblado; se fabricó eje nuevo'),
            est('impulsor', '38,1', '70', [('38,094', '38,091')], '0,05', '0,01', 'Asiento del impulsor'),
            est('rosca', '', '30', [], '', '', 'Rosca de la tuerca')
        ]
    },
    'med': {
        'anilloDel': {'enc': {'c': ['140,62', '140,65', '140,63'], 'i': ['139,71', '139,7', '139,72']},
                      'dej': {'c': ['140,15', '140,16', '140,15'], 'i': ['139,71', '139,7', '139,72']}, 'obs': 'Anillo de carcasa nuevo mecanizado'},
        'anilloTras': {'enc': {'c': ['130,36', '130,35', '130,36'], 'i': ['129,65', '129,66', '129,65']},
                       'dej': {'c': ['130,1', '130,1', '130,11'], 'i': ['129,65', '129,66', '129,65']}},
        'juegoAxial': {'enc': {'v': '0,22'}, 'dej': {'v': '0,05'}},
        'radial': {'enc': {'v': '0,06'}, 'dej': {'v': '0,02'}},
        'perpCaja': {'enc': {'v': '0,04'}, 'dej': {'v': '0,03'}, 'dAloj': '90'},
        'concCaja': {'enc': {'v': '0,05'}, 'dej': {'v': '0,05'}},
        'asLA': {'enc': {'a0': '50,01', 'a90': '50,007'}, 'dej': {'a0': '50,009', 'a90': '50,008'}, 'nom': '50', 'ajuste': 'k5'},
        'asLOA': {'enc': {'a0': '50,008', 'a90': '50,005'}, 'dej': {'a0': '50,008', 'a90': '50,007'}, 'nom': '50', 'ajuste': 'k5'},
        'alLA': {'enc': {'a0': '110,012', 'a90': '110,026'}, 'dej': {'a0': '110,01', 'a90': '110,012'}, 'nom': '110', 'ajuste': 'H6', 'obs': 'Alojamiento ovalado: se encamisó'},
        'impDiam': {'enc': {'v': '254'}, 'dej': {'v': '254'}}
    },
    'causas': ['Desalineación', 'Tensión de tuberías'],
    'causaObs': 'Alineación encontrada fuera de tolerancia y tensión en la brida de descarga (ejemplo).',
    'recomendaciones': 'Corregir soportes de la tubería de descarga. Tener en almacén un juego de anillos y rodamientos (ejemplo).',
    'estadoFinal': 'Apto con observaciones',
    'obs': 'INFORME DE EJEMPLO: datos inventados para probar la app.'
}

rec = {'id': REC_ID, 'form': 'bomba', 'v': 1, 'created': AHORA, 'updated': AHORA, 'status': 'borrador', 'section': 0, 'data': data}
out = {'app': 'formularios-solvers', 'tipo': 'informe', 'version': '1.4.0', 'exported': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
       'records': [rec], 'fotos': fotos}
dest = os.path.join(AQUI, 'informe-ejemplo-bomba.json')
with open(dest, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False)
print(dest, os.path.getsize(dest), 'bytes')
