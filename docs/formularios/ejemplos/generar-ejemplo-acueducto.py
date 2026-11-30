"""Uso: python generar-ejemplo-acueducto.py <salida.json> public/formularios/js/config.js
Genera informe-ejemplo-acueducto.json: un respaldo de Formularios SOLVERS con UNA inspección
de Acueducto completamente llena (datos inventados) y sus fotos de ejemplo. No trae «settings»,
así que al restaurarlo no cambia ajustes, personas, instrumentos, listas ni contadores del teléfono."""
import base64, io, json, math, random, sys
from PIL import Image, ImageDraw, ImageFont

random.seed(7)
OUT = sys.argv[1]
REC_ID = 'ejemplo-ia-0001'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
fotos = {}


def foto(fid, titulo, sub, w=1280, h=720, tipo='tubo'):
    """Imagen de relleno claramente marcada como ejemplo (no es una foto real)."""
    im = Image.new('RGB', (w, h), (40, 44, 48))
    dr = ImageDraw.Draw(im)
    cx, cy = w // 2, h // 2
    if tipo == 'tubo':
        R = int(min(w, h) * 0.62)
        for i in range(28, 0, -1):
            r = R * i / 28
            g = int(30 + 110 * (i / 28) ** 1.6)
            dr.ellipse([cx - r, cy - r * 0.92, cx + r, cy + r * 0.92], fill=(g, int(g * 0.82), int(g * 0.62)))
        for _ in range(60):  # manchas de óxido
            a = random.uniform(0, 2 * math.pi); rr = random.uniform(0.55, 0.95) * R
            x, y = cx + rr * math.cos(a), cy + rr * 0.92 * math.sin(a); s = random.randint(4, 16)
            dr.ellipse([x - s, y - s, x + s, y + s], fill=(150, 80, 40))
    elif tipo == 'mapa':
        im.paste((232, 236, 228), [0, 0, w, h])
        for i in range(0, w, 90): dr.line([i, 0, i + 200, h], fill=(255, 255, 255), width=10)
        dr.line([0, cy, w, cy - 60], fill=(70, 120, 200), width=14)
        dr.ellipse([cx - 22, cy - 52, cx + 22, cy - 8], fill=(220, 50, 40))
    else:  # manhole visto desde arriba
        im.paste((110, 110, 105), [0, 0, w, h])
        r = int(min(w, h) * 0.33)
        dr.ellipse([cx - r - 30, cy - r - 30, cx + r + 30, cy + r + 30], fill=(80, 80, 78))
        dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(20, 20, 22))
    f1 = ImageFont.truetype(FONT, max(28, w // 22)); f2 = ImageFont.truetype(FONT, max(20, w // 40))
    dr.rectangle([0, 0, w, int(h * 0.2)], fill=(0, 27, 80))
    dr.rectangle([0, int(h * 0.2), w, int(h * 0.2) + 8], fill=(254, 54, 0))
    dr.text((30, 20), 'FOTO DE EJEMPLO', font=f1, fill='white')
    dr.text((30, 20 + f1.size + 10), titulo, font=f2, fill='white')
    dr.text((30, h - f2.size - 24), sub, font=f2, fill='white', stroke_width=2, stroke_fill='black')
    b = io.BytesIO(); im.save(b, 'JPEG', quality=62, optimize=True)
    fotos[fid] = {'rec': REC_ID, 'w': w, 'h': h, 'data': 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()}
    return {'id': fid, 'w': w, 'h': h}


def mm(v):
    return f'{v:.1f}'.replace('.', ',')


# ---------- Registros ----------
ANG = [0, 45, 90, 135, 180, 225, 270, 315]


def lecturas(pk):
    out = {}
    for a in ANG:
        base = 9.25 - (0.35 if a in (135, 180, 225) else 0)  # el fondo se gasta más
        if 85 <= pk <= 105 and a in (135, 180, 225): base = 7.3 - (0.5 if a == 180 else 0)
        if 180 <= pk <= 195: base -= 0.4
        out[str(a)] = mm(base + random.uniform(-0.15, 0.15))
    return out


regs = []
hora = 8 * 60 + 45
pks = [p * 15 for p in range(17)] + [97.5, 186]
nf = 0


def nfoto(t, s, **k):
    global nf
    nf += 1
    return foto(f'ej-f{nf:02d}', t, s, **k)


for pk in sorted(pks):
    hall = pk in (97.5, 186)
    r = {'id': f'ej-r{len(regs) + 1:02d}', 'pk': pk, 'hora': f'{hora // 60:02d}:{hora % 60:02d}',
         'motivo': 'hallazgo' if hall else 'rutina', 'esp': lecturas(pk), 'sl': {}, 'fotos': [],
         'boquillas': [], 'defectos': [], 'video': f'GX0100{23 + len(regs)}', 'obs': ''}
    hora += 11 if not hall else 8
    pkt = f'PK 0+{int(pk):03d}' + (',5' if pk % 1 else '')
    # Fotos de rutina cada 30 m: axial y hacia atrás
    if pk % 30 == 0 and not hall:
        r['fotos'].append({**nfoto('Vista axial (hacia adelante)', pkt), 'pos': 'axial', 'nota': '', 'ref': ''})
    if pk in (0, 120, 240):
        r['fotos'].append({**nfoto('Vista hacia atrás', pkt), 'pos': 'atras', 'nota': '', 'ref': ''})
    if pk == 0:
        del r['esp']['180']; r['sl']['180'] = 'Agua'
        r['obs'] = 'Unos 5 cm de agua en el fondo al entrar.'
    if pk == 135:
        for a in ('180', '225'): del r['esp'][a]; r['sl'][a] = 'Lodo'
        r['obs'] = 'Lodo en el fondo entre 130 y 140 m; no se pudo limpiar para medir.'
    if pk == 60:
        r['boquillas'].append({'id': 'ej-b1', 'n': 1, 'pos': 90, 'diam': '2"', 'tipo': 'Toma de servicio', 'estado': 'Activa'})
        r['fotos'].append({**nfoto('Boquilla B-1 · 2" toma de servicio', pkt + ' · 90°'), 'pos': 90, 'nota': 'Toma activa, sin fuga', 'ref': 'B-1'})
    if pk == 165:
        r['boquillas'].append({'id': 'ej-b2', 'n': 2, 'pos': 0, 'diam': '4"', 'tipo': 'Ventosa', 'estado': 'Tapada / soldada'})
        r['fotos'].append({**nfoto('Boquilla B-2 · 4" ventosa soldada', pkt + ' · 0°'), 'pos': 0, 'nota': '', 'ref': 'B-2'})
    if pk == 97.5:
        r['esp']['180'] = '6,8'
        r['defectos'].append({'id': 'ej-d1', 'n': 1, 'tipo': 'Picadura', 'pos': [135, 180], 'toda': False,
                              'largo': '25', 'ancho': '12,5', 'espMin': '6,8', 'sev': 'Severo'})
        r['fotos'].append({**nfoto('Defecto D-1 · picaduras en el fondo', pkt + ' · 180°', w=720, h=1280), 'pos': 180, 'nota': 'Picaduras agrupadas, prof. aprox. 2,5 mm', 'ref': 'D-1'})
        r['fotos'].append({**nfoto('Defecto D-1 · detalle con regla', pkt), 'pos': 'detalle', 'nota': 'Regla de 30 cm como escala', 'ref': 'D-1'})
        r['obs'] = 'Zona de picaduras en el fondo entre 88 y 104 m; se agregó este registro por hallazgo.'
    if pk == 150:
        r['defectos'].append({'id': 'ej-d2', 'n': 2, 'tipo': 'Reparación / parche', 'pos': [0, 45], 'toda': False,
                              'largo': '40', 'ancho': '30', 'espMin': '', 'sev': 'Leve'})
        r['fotos'].append({**nfoto('Defecto D-2 · parche soldado', pkt + ' · 0°'), 'pos': 0, 'nota': 'Parche antiguo, soldadura sana', 'ref': 'D-2'})
    if pk == 186:
        r['defectos'].append({'id': 'ej-d3', 'n': 3, 'tipo': 'Tubérculos / incrustación', 'pos': [], 'toda': True,
                              'largo': '120', 'ancho': '', 'espMin': '', 'sev': 'Moderado'})
        r['fotos'].append({**nfoto('Defecto D-3 · tubérculos en toda la circunferencia', pkt), 'pos': 'axial', 'nota': '', 'ref': 'D-3'})
    if pk == 210:
        r['defectos'].append({'id': 'ej-d4', 'n': 4, 'tipo': 'Revestimiento dañado', 'pos': [270], 'toda': False,
                              'largo': '15', 'ancho': '8', 'espMin': '', 'sev': 'Leve'})
        r['fotos'].append({**nfoto('Defecto D-4 · revestimiento desprendido', pkt + ' · 270°'), 'pos': 270, 'nota': '', 'ref': 'D-4'})
    regs.append(r)

entrada = '08:40'
salida_min = hora + 25  # caminar de vuelta
salida = f'{salida_min // 60:02d}:{salida_min % 60:02d}'

data = {
    'DATA_V': 2,
    'numero': 'IA-EJEMPLO-001', 'fecha': '2026-11-30', 'cliente': 'HIDROVEN', 'linea': 'Acueducto 72"',
    'horaInicio': '07:30', 'horaFin': f'{(salida_min + 20) // 60:02d}:{(salida_min + 20) % 60:02d}',
    'diametro': '72"', 'espesorNominal': '9,525', 'material': 'Acero al carbono', 'estadoEntrada': 'Agua en el fondo',
    'equipo': 'Equipo 1',
    'participantes': [
        {'pid': 'ej-p1', 'nombre': 'Ana Ejemplo', 'cedula': 'V-1.000.001', 'rol': 'Supervisor'},
        {'pid': 'ej-p2', 'nombre': 'Luis Ejemplo', 'cedula': 'V-1.000.002', 'rol': 'Inspector UT'},
        {'pid': 'ej-p3', 'nombre': 'Carla Ejemplo', 'cedula': 'V-1.000.003', 'rol': 'Odómetro'},
        {'pid': 'ej-p4', 'nombre': 'José Ejemplo', 'cedula': 'V-1.000.004', 'rol': 'Fotos / video'},
        {'pid': 'ej-p5', 'nombre': 'María Ejemplo', 'cedula': 'E-1.000.005', 'rol': 'Vigía en manhole'},
        {'pid': 'ej-p6', 'nombre': 'Pedro Ejemplo', 'cedula': 'V-1.000.006', 'rol': 'Ayudante'},
    ],
    'instrumentos': [
        {'iid': 'ej-i1', 'tipo': 'Medidor de espesores UT', 'modelo': 'Modelo de ejemplo UT-100', 'serie': 'EJ-0001', 'calibracion': '2026-10-15', 'verificado': True},
        {'iid': 'ej-i2', 'tipo': 'Odómetro de rueda', 'modelo': 'Rueda de ejemplo', 'serie': 'EJ-0002', 'calibracion': '', 'verificado': True},
        {'iid': 'ej-i3', 'tipo': 'Detector de gases', 'modelo': 'Detector 4 gases de ejemplo', 'serie': 'EJ-0003', 'calibracion': '2026-11-02', 'verificado': True},
        {'iid': 'ej-i4', 'tipo': 'Cámara de video', 'modelo': 'Cámara de ejemplo', 'serie': 'EJ-0004', 'calibracion': '', 'verificado': False},
    ],
    'mh': 'MH-B', 'ubicacion': 'Dato de ejemplo: av. principal, frente a la estación de bombeo',
    'gps': {'lat': 10.18234, 'lon': -68.00517, 'acc': 6, 'alt': 452, 'hora': '08:05'},
    'bocaDiam': '24"',
    'fotosMh': [{**foto('ej-m1', 'Manhole MH-B (tapa abierta)', 'MH-B', tipo='manhole'), 'tipo': 'manhole'},
                {**foto('ej-m2', 'Captura de Maps', 'MH-B', tipo='mapa'), 'tipo': 'mapa'}],
    'hacia': 'MH-C', 'flujo': 'Aguas abajo', 'rumbo': 'E',
    'gases': {'o2': '20,9', 'lel': '0', 'h2s': '0', 'co': '2'},
    'meta': '250', 'paso': '15', 'horaLimite': '13:00',
    'entrada': entrada, 'salida': salida,
    'registros': regs,
    'pkFinal': '250', 'motivoFin': 'Fin del alcance / meta', 'salidaPor': 'Mismo manhole', 'salidaMh': '',
    'obs': 'INFORME DE EJEMPLO con datos inventados para probar la app (no corresponde a una inspección real). '
           'Zona de picaduras en el fondo entre 88 y 104 m con mínimo de 6,8 mm; recomendable reinspeccionar con barrido UT.',
}

rec = {'id': REC_ID, 'form': 'acueducto', 'v': 1, 'created': 1796036400000, 'updated': 1796050800000,
       'status': 'borrador', 'section': 0, 'data': data}
out = {'app': None, 'tipo': 'respaldo', 'version': None, 'exported': '2026-11-30T16:00:00.000Z',
       'records': [rec], 'imported': [], 'fotos': fotos}
cfg = open(sys.argv[2]).read()
import re
out['app'] = re.search(r"APP_ID\s*=\s*'([^']+)'", cfg).group(1)
out['version'] = re.search(r"APP_VERSION\s*=\s*'([^']+)'", cfg).group(1)
open(OUT, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))
print(len(regs), 'registros', len(fotos), 'fotos', out['app'], out['version'])
