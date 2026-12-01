# Genera docs/formularios/ejemplos/informe-ejemplo-bomba.json: un informe de ejemplo de «Mantenimiento de bombas»
# (MB-EJEMPLO-001, bomba OH2 P-2101A con eje doblado, anillo delantero gastado, rodamiento LA dañado, desalineada y con
# tensión en la brida de descarga; con recepción (6 de 8 fotos), desarme con 22 fichas, 3 ensayos END (MT del eje
# rechazable), diagnóstico con un trabajo por componente (uno sin decidir) y reparación y ensamble (7 de 8 trabajos hechos,
# un reemplazo sin repuesto, balanceo en dos planos con reporte, torques, sello y lubricación) y pruebas en taller
# (hidrostática 30 bar sin fugas por la voluta soldada y banco de 60 min con temperaturas) y montaje y alineación
# (lechada epóxica nueva, pata coja y tuberías corregidas, alineación encontrada → dejada con objetivo térmico) y puesta en
# marcha (lista previa completa, 5 lecturas hasta 90 min, reporte de vibración del cliente, aceptada); datos inventados
# como los de la maqueta). Se restaura en el teléfono con «Ajustes y respaldo → Restaurar respaldo»: SUMA el informe
# y sus fotos; no trae «settings», así que no toca ajustes, personas, instrumentos, listas ni contadores.
# Uso: python generar-ejemplo-bomba.py  (requiere Pillow). Gemelo de generar-ejemplo-acueducto.py.
# Fotos reales: si existe fotos-bomba/<id de la foto>.jpg (o .jpeg/.png/.webp), se usa en vez del cuadro «FOTO DE EJEMPLO»
# (se reduce a 1600 px de ancho). Los id están en este archivo (ejemplo-bomba-recep-1, ejemplo-bomba-monta-laser…).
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
    cy = int(h * 0.58)
    for ancho, alto in ((180, 150), (110, 200), (30, 230), (330, 215), (70, 200), (150, 190), (260, 175), (170, 150), (70, 110)):
        dr.rectangle([x, cy - alto // 2, x + ancho, cy + alto // 2], outline=(0, 27, 80), width=5, fill=(207, 220, 242))
        x += ancho
    dr.line([60, cy, w - 60, cy], fill=(93, 104, 120), width=2)
    dr.text((120, int(h * 0.8)), texto, font=fuente(44), fill=(20, 32, 46))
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

fotos_recep = []
for i, req in enumerate(['Frente', 'Atrás', 'Lado izquierdo', 'Lado derecho', 'Placa', 'Bridas']):
    d, w, h = foto(f'Recepción · {req}', w=1200, h=675, color=(46, 139, 62))
    fid = f'ejemplo-bomba-recep-{i + 1}'
    fotos[fid] = {'rec': REC_ID, 'w': w, 'h': h, 'data': d}
    fotos_recep.append({'id': fid, 'w': w, 'h': h, 'cap': req, 'req': req})


def foto_comp(clave, cap):
    d, w, h = foto(cap, w=1200, h=675, color=(123, 63, 160))
    fid = f'ejemplo-bomba-des-{clave}'
    fotos[fid] = {'rec': REC_ID, 'w': w, 'h': h, 'data': d}
    return {'id': fid, 'w': w, 'h': h, 'cap': cap}


fotos_des = [foto_comp('marcas', 'Marcas de posición')]
ESTADOS = {
    'Carcasa / voluta': ('Dañado', ['Erosión'], 'Lengüeta de la voluta', 'Se repara con soldadura y esmerilado (ejemplo).', []),
    'Impulsor': ('Desgaste normal', ['Erosión'], 'Entrada de álabes', '', [('imp', 'Impulsor · entrada de álabes')]),
    'Anillo de carcasa delantero': ('Reemplazar', ['Rozamiento'], '360°', 'Rozamiento por eje doblado (ejemplo).', []),
    'Anillo de carcasa trasero': ('Reemplazar', ['Desgaste'], 'Parejo', '', []),
    'Eje': ('Reemplazar', ['Deformación'], 'Zona de sello', 'Ver levantamiento del eje.', []),
    'Sello mecánico / empaquetadura': ('Dañado', ['Fisura'], 'Cara de carbón', 'Cara de carbón astillada (ejemplo).', []),
    'Rodamiento LA': ('Reemplazar', ['Desconchado', 'Contaminación'], 'Pista exterior, zona de carga', 'Aceite con partículas (ejemplo).',
                      [('rodla1', 'Rodamiento LA · pista exterior'), ('rodla2', 'Rodamiento LA · jaula')]),
}
COMP = ['Carcasa / voluta', 'Tapa de la carcasa', 'Impulsor', 'Anillo de carcasa delantero', 'Anillo de carcasa trasero',
        'Anillo del impulsor delantero', 'Anillo del impulsor trasero', 'Eje', 'Camisa del eje', 'Tuerca del impulsor', 'Chavetas',
        'Sello mecánico / empaquetadura', 'Buje de garganta', 'Rodamiento LA', 'Rodamiento LOA', 'Caja de rodamientos',
        'Sellos de aceite / laberintos', 'Deflectores', 'Anillo de aceite', 'Acople', 'Juntas', 'Pernos y espárragos']
comp = []
for i, n in enumerate(COMP):
    e, danos, ubic, obs, fs = ESTADOS.get(n, ('Bueno', [], '', '', []))
    comp.append({'id': f'ej-comp-{i + 1}', 'nombre': n, 'estado': e, 'danos': danos,
                 'marca': '7310 BECBM · marca de ejemplo' if n == 'Rodamiento LA' else ('6310-C3 · marca de ejemplo' if n == 'Rodamiento LOA' else ''),
                 'ubic': ubic, 'obs': obs, 'fotos': [foto_comp(c, cap) for c, cap in fs]})

foto_mt = foto_comp('end-eje', 'Eje · MT · indicación en el chavetero')
# Diagnóstico: claves «c:<id de la ficha>» (ej-comp-N = posición N en COMP, desde 1)
TRAB = {
    'c:ej-comp-1': ('Reparar', 'Soldadura y mecanizado de la lengüeta; PT después'),
    'c:ej-comp-4': ('Reemplazar', 'Anillo nuevo mecanizado a holgura API'),
    'c:ej-comp-5': ('Reemplazar', 'Anillo nuevo mecanizado a holgura API'),
    'c:ej-comp-6': ('Dejar igual', 'Cuello del impulsor dentro de medida'),
    'c:ej-comp-8': ('Reemplazar', 'Eje nuevo AISI 4140 según levantamiento'),
    'c:ej-comp-12': ('Reacondicionar', 'Por el fabricante del sello'),
    'c:ej-comp-14': ('Reemplazar', '7310 BECBM (par)'),
    'c:ej-comp-16': ('Reparar', 'Encamisar el alojamiento LA'),
    'c:ej-comp-21': ('Reemplazar', 'Juego completo de juntas (preventivo)'),
}

def foto_rep(clave, cap, color=(10, 124, 134), fase='rep'):
    d, w, h = foto(cap, w=1200, h=675, color=color)
    fid = f'ejemplo-bomba-{fase}-{clave}'
    fotos[fid] = {'rec': REC_ID, 'w': w, 'h': h, 'data': d}
    return {'id': fid, 'w': w, 'h': h, 'cap': cap}


def lect(i, mi, ps, pd, q, rpm, ir, is_, it, v, bla, bloa, mla, mloa):
    return {'id': f'ej-al-{i + 1}', 'min': mi, 'pSuc': ps, 'pDes': pd, 'caudal': q, 'rpm': rpm, 'iR': ir, 'iS': is_, 'iT': it, 'v': v,
            'bLA': bla, 'bLOA': bloa, 'mLA': mla, 'mLOA': mloa, 'sello': 'Sin fuga visible', 'ruido': 'Normal'}


# Reparación y ensamble: mismas claves que el diagnóstico (proc, det, hecho)
REP = {
    'c:ej-comp-1': (['Soldadura y mecanizado'], 'Lengüeta reconstruida y esmerilada; PT aceptable (ejemplo)', True),
    'c:ej-comp-4': ([], 'Mecanizado al Ø para holgura de 0,45 mm (ejemplo)', True),
    'c:ej-comp-5': ([], 'Mecanizado al Ø para holgura de 0,45 mm (ejemplo)', True),
    'c:ej-comp-8': ([], 'Eje nuevo AISI 4140 fabricado en taller (ejemplo)', True),
    'c:ej-comp-12': (['Pulido'], 'Caras lapeadas y o-rings nuevos por el fabricante del sello (ejemplo)', True),
    'c:ej-comp-14': ([], '', True),
    'c:ej-comp-16': (['Encamisado', 'Mecanizado / rectificado'], 'Camisa de acero; falta mecanizar a 110 H6 (ejemplo)', False),
    'c:ej-comp-21': ([], 'Juntas cortadas en taller (ejemplo)', True),
}
RPTOS = [
    ('ej-rp-1', 'Anillo de carcasa delantero', 'Plano del fabricante (ejemplo)', '1', 'Nuevo', 'Taller de ejemplo', 'c:ej-comp-4'),
    ('ej-rp-2', 'Anillo de carcasa trasero', 'Plano del fabricante (ejemplo)', '1', 'Nuevo', 'Taller de ejemplo', 'c:ej-comp-5'),
    ('ej-rp-3', 'Eje de la bomba', 'AISI 4140 (ejemplo)', '1', 'Nuevo', 'Taller de ejemplo', 'c:ej-comp-8'),
    ('ej-rp-4', 'Rodamiento de contacto angular', '7310 BECBM', '2', 'Nuevo', 'Distribuidor de ejemplo', 'c:ej-comp-14'),
    ('ej-rp-5', 'Rodamiento rígido de bolas', '6310-C3', '1', 'Nuevo', 'Distribuidor de ejemplo', ''),
]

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
    'recep': {
        'fecha': '2026-11-11', 'hora': '08:10', 'entrego': 'Chofer del cliente (ejemplo)', 'transporte': 'Camión 350',
        'conjunto': 'Bomba sola', 'estado': ['Bridas tapadas', 'Placa presente'], 'faltantes': '',
        'gira': 'Con dificultad', 'ruido': True, 'axial': '0,22', 'radial': '0,06',
        'aceite': ['Oscuro', 'Partículas metálicas'], 'muestra': True,
        'obs': 'Llegó con el acople montado (ejemplo).', 'fotos': fotos_recep
    },
    'desarme': {
        'fecha': '2026-11-11', 'resp': 'Mecánico Ejemplo', 'marcas': True, 'comp': comp,
        'obs': 'Tuerca del impulsor trabada; se usó calor localizado (ejemplo).', 'fotos': fotos_des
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
    'end': {
        'fecha': '2026-11-13', 'resp': 'Inspector Ejemplo',
        'ens': [
            {'id': 'ej-end-1', 'pieza': 'Eje', 'metodo': 'MT', 'zona': 'Chavetero del acople', 'res': 'Rechazable',
             'det': 'Indicación lineal de 4 mm (ejemplo)', 'reporte': 'END-EJ-117', 'insp': 'Inspector Ejemplo', 'nivel': 'II',
             'obs': '', 'fotos': [foto_mt]},
            {'id': 'ej-end-2', 'pieza': 'Impulsor', 'metodo': 'PT', 'zona': 'Álabes y cubo', 'res': 'Sin indicaciones',
             'det': '', 'reporte': 'END-EJ-118', 'insp': 'Inspector Ejemplo', 'nivel': 'II', 'obs': '', 'fotos': []},
            {'id': 'ej-end-3', 'pieza': 'Carcasa / voluta', 'metodo': 'PT', 'zona': 'Reparación por soldadura', 'res': 'Aceptable',
             'det': 'Poro redondeado de 1 mm (ejemplo)', 'reporte': 'END-EJ-119', 'insp': 'Inspector Ejemplo', 'nivel': 'II',
             'obs': 'Después de mecanizar la lengüeta.', 'fotos': []}
        ],
        'obs': 'Superficies limpiadas con solvente antes del ensayo (ejemplo).'
    },
    'diag': {
        'fecha': '2026-11-13', 'resp': 'Supervisor Ejemplo',
        'trab': {k: {'acc': a, 'det': t} for k, (a, t) in TRAB.items()},
        'extra': [{'id': 'ej-dx-1', 'nombre': '', 'comp': 'ej-comp-21'}],
        'just': 'Eje doblado hacia el voladizo; anillos y rodamientos dañados por la vibración. Revisar alineación y tuberías al montar (ejemplo).'
    },
    'rep': {
        'fecha': '2026-11-20', 'resp': 'Supervisor Ejemplo',
        'trab': {k: {'proc': p, 'det': t, 'hecho': h, 'aprob': ''} for k, (p, t, h) in REP.items()},
        'rptos': [{'id': i, 'desc': de, 'parte': pa, 'cant': c, 'origen': o, 'prov': pr, 'key': k} for i, de, pa, c, o, pr, k in RPTOS],
        'bal': {'si': True, 'taller': 'Taller de balanceo (ejemplo)', 'fecha': '2026-11-18', 'reporte': 'BAL-EJEMPLO-07',
                'pieza': 'Rotor completo', 'planos': 'Dos planos', 'grado': 'G2.5', 'masa': '38', 'i1': '420', 'f1': '95', 'i2': '310', 'f2': '160',
                'fotos': [foto_rep('bal', 'Reporte de balanceo · hoja 1', (138, 90, 0))]},
        'rodLA': {'desig': '7310 BECBM (par)', 'marca': 'Marca de ejemplo', 'metodo': 'Calentador de inducción', 'temp': '110'},
        'rodLOA': {'desig': '6310-C3', 'marca': 'Marca de ejemplo', 'metodo': 'Calentador de inducción', 'temp': '110'},
        'torqU': 'N·m',
        'torq': [{'id': 'ej-tq-1', 'perno': 'Carcasa', 'valor': '160', 'patron': 'Cruz'},
                 {'id': 'ej-tq-2', 'perno': 'Tapa de la carcasa', 'valor': '95', 'patron': 'Cruz'},
                 {'id': 'ej-tq-3', 'perno': 'Caja de rodamientos', 'valor': '45', 'patron': 'Cruz'},
                 {'id': 'ej-tq-4', 'perno': 'Tuerca del impulsor', 'valor': '135', 'patron': ''}],
        'sello': {'fab': 'Fabricante de ejemplo', 'modelo': 'Cartucho sencillo (ejemplo)', 'serie': 'S-0000', 'centrado': True, 'plan': True},
        'lub': {'tipo': 'Aceite', 'marca': 'Aceite de turbina (ejemplo)', 'vg': '68', 'vol': '1,2', 'nivel': True, 'aceitera': True},
        'giro': 'Libre y uniforme', 'pres': ['Pintura', 'Tapas en bridas', 'Etiqueta'],
        'obs': 'Falta mecanizar la camisa del alojamiento LA antes de cerrar la caja de rodamientos (ejemplo).',
        'fotos': [foto_rep('rotor', 'Rotor armado'), foto_rep('fin', 'Bomba terminada y pintada')]
    },
    'prue': {
        'fecha': '2026-11-24', 'resp': 'Supervisor Ejemplo', 'presU': 'bar',
        'hid': {'si': True, 'mawp': '20', 'prueba': '30', 'dur': '30', 'temp': '28', 'fluido': 'Agua',
                'lect': ['30,0', '30,0', '30,0', '29,9', '29,9', '29,9', '29,9'], 'res': 'Sin fugas'},
        'giro': {'tipo': 'Banco', 'rpm': '1780', 'dur': '60', 'amb': '31', 'pSuc': '0,5', 'pDes': '8,9', 'caudal': '115', 'corr': '41',
                 'fuga': 'Sin fuga visible', 'obs': [],
                 'temps': [{'id': 'ej-tt-1', 'min': '0', 'la': '31', 'loa': '31', 'ac': '31'},
                           {'id': 'ej-tt-2', 'min': '15', 'la': '48', 'loa': '44', 'ac': '45'},
                           {'id': 'ej-tt-3', 'min': '30', 'la': '56', 'loa': '51', 'ac': '53'},
                           {'id': 'ej-tt-4', 'min': '45', 'la': '59', 'loa': '53', 'ac': '56'},
                           {'id': 'ej-tt-5', 'min': '60', 'la': '60', 'loa': '53', 'ac': '57'}],
                 'res': 'Aceptada'},
        'obs': 'Banco del taller con motor de 30 kW; válvula de descarga estrangulada al 95 % del caudal nominal (ejemplo).',
        'fotos': [foto_rep('man0', 'Manómetro a los 0 min · 30,0 bar', (80, 80, 80)), foto_rep('man30', 'Manómetro a los 30 min · 29,9 bar', (80, 80, 80))]
    },
    'monta': {
        'fecha': '2026-11-26', 'resp': 'Supervisor Ejemplo',
        'base': {'estado': 'Reparada', 'lechada': 'Epóxica nueva', 'vacios': 'Sin vacíos (golpeteo)', 'nivL': '0,08', 'nivT': '0,12'},
        'torqU': 'N·m', 'torqAnc': '270', 'torqPatas': '110',
        'pc': {'b': ['0,01', '0,02', '0,01', '0,02'], 'm': ['0,02', '0,01', '0,03', '0,02']},
        'ten': {'suc': '0,02', 'des': '0,04'},
        'alin': {'metodo': 'Láser',
                 'enc': {'vp': '0,35', 'va': '0,8', 'hp': '-0,22', 'ha': '0,6'},
                 'obj': {'vp': '-0,05', 'va': '', 'hp': '', 'ha': ''},
                 'dej': {'vp': '-0,04', 'va': '0,1', 'hp': '0,01', 'ha': '0,05'},
                 'calzas': 'Acero inoxidable; 2 por pata del motor (ejemplo)'},
        'acople': ['Elemento nuevo', 'Pernos del acople con torque', 'Separación de cubos verificada'],
        'giroMotor': 'Correcto', 'guarda': True, 'jet': {},
        'obs': 'Se agregó un soporte en la tubería de descarga antes de alinear (ejemplo).',
        'fotos': [foto_rep('calzas', 'Calzas bajo la pata del motor', (0, 27, 80), 'monta'), foto_rep('laser', 'Lectura final del alineador láser', (0, 27, 80), 'monta'),
                  foto_rep('guarda', 'Guarda del acople instalada', (0, 27, 80), 'monta')]
    },
    'arr': {
        'fecha': '2026-11-27', 'hora': '09:30', 'resp': 'Supervisor Ejemplo', 'presU': 'bar', 'amb': '31',
        'pre': {'lub': True, 'sello': True, 'cebada': True, 'vSuc': True, 'vDes': True, 'instr': True, 'permisos': True},
        'lect': [lect(i, *x) for i, x in enumerate([
            ('0', '1,3', '9,8', '118', '1782', '42', '43', '42', '478', '31', '31', '32', '31'),
            ('15', '1,3', '9,7', '119', '1781', '41', '42', '41', '477', '44', '40', '41', '38'),
            ('30', '1,2', '9,7', '120', '1781', '41', '42', '41', '478', '52', '47', '47', '43'),
            ('60', '1,2', '9,6', '120', '1780', '41', '42', '41', '478', '57', '50', '51', '46'),
            ('90', '1,2', '9,6', '120', '1780', '41', '42', '41', '479', '58', '51', '52', '47')])],
        'vib': {'si': True, 'quien': 'Predictivo del cliente: vibración dentro de lo aceptable según su reporte (ejemplo)',
                'fotos': [foto_rep('vib', 'Reporte de vibración del cliente', (80, 80, 80), 'arr')]},
        'res': 'Aceptada', 'repCli': 'Ing. de operaciones (ejemplo)',
        'obs': 'Arranque con la descarga a medio abrir; se abrió por completo a los 5 min. Punto de operación cerca del nominal (ejemplo).',
        'fotos': [foto_rep('man', 'Manómetros de succión y descarga en operación', (0, 27, 80), 'arr'),
                  foto_rep('pinza', 'Corriente de la fase S con la pinza amperimétrica', (0, 27, 80), 'arr')]
    },
    'causas': ['Desalineación', 'Tensión de tuberías'],
    'causaObs': 'Alineación encontrada fuera de tolerancia y tensión en la brida de descarga (ejemplo).',
    'recomendaciones': 'Corregir soportes de la tubería de descarga. Tener en almacén un juego de anillos y rodamientos (ejemplo).',
    'estadoFinal': 'Apto con observaciones',
    'obs': 'INFORME DE EJEMPLO: datos inventados para probar la app.'
}

# Fotos reales en fotos-bomba/ (mismo id que la foto de ejemplo): reemplazan el cuadro y actualizan w/h en el informe
REALES = os.path.join(AQUI, 'fotos-bomba')


def real(fid):
    for ext in ('.jpg', '.jpeg', '.png', '.webp'):
        ruta = os.path.join(REALES, fid + ext)
        if os.path.exists(ruta):
            im = Image.open(ruta).convert('RGB')
            if im.width > 1600:
                im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, 'JPEG', quality=80)
            return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode(), im.width, im.height
    return None


def tamano(x, fid, w, h):
    if isinstance(x, dict):
        if x.get('id') == fid and 'w' in x:
            x['w'], x['h'] = w, h
        for v in x.values():
            tamano(v, fid, w, h)
    elif isinstance(x, list):
        for v in x:
            tamano(v, fid, w, h)


n_reales = 0
for fid in list(fotos):
    r = real(fid)
    if r:
        fotos[fid].update({'data': r[0], 'w': r[1], 'h': r[2]})
        tamano(data, fid, r[1], r[2])
        n_reales += 1

rec = {'id': REC_ID, 'form': 'bomba', 'v': 1, 'created': AHORA, 'updated': AHORA, 'status': 'borrador', 'section': 0, 'data': data}
out = {'app': 'formularios-solvers', 'tipo': 'informe', 'version': '1.10.0', 'exported': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
       'records': [rec], 'fotos': fotos}
dest = os.path.join(AQUI, 'informe-ejemplo-bomba.json')
with open(dest, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False)
print(dest, os.path.getsize(dest), 'bytes ·', len(fotos), 'fotos ·', n_reales, 'reales')
