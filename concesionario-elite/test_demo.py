#!/usr/bin/env python3
"""Pruebas de la demo Nocturna. Uso: python3 build.py && python3 test_demo.py  (sale con 1 si algo falla)."""
import os, re, json, sys, subprocess, unicodedata
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
import build  # noqa: E402

fallos = []
def mal(m): fallos.append(m)

class P(HTMLParser):
    VACIOS = {'meta', 'link', 'img', 'input', 'br', 'source', 'hr', 'wbr'}
    def __init__(s):
        super().__init__(); s.pila = []; s.refs = []; s.imgs = []; s.ids = set(); s.texto = []; s.err = []; s.oculto = 0; s.tags = []
    def handle_starttag(s, t, a):
        a = dict(a); s.tags.append((t, a))
        if 'id' in a:
            if a['id'] in s.ids: s.err.append(f'id repetido {a["id"]}')
            s.ids.add(a['id'])
        if t in ('a', 'link') and a.get('href'): s.refs.append(a['href'])
        if t in ('script', 'img', 'iframe') and a.get('src'): s.refs.append(a['src'])
        if t == 'img': s.imgs.append(a)
        if t in ('script', 'style'): s.oculto += 1
        if t not in s.VACIOS: s.pila.append(t)
    def handle_endtag(s, t):
        if t in ('script', 'style'): s.oculto -= 1
        if t in s.VACIOS: return
        if not s.pila or s.pila[-1] != t: s.err.append(f'cierre </{t}> inesperado (abierto: {s.pila[-1] if s.pila else "nada"})'); return
        s.pila.pop()
    def handle_data(s, d):
        if not s.oculto: s.texto.append(d)

def es_emoji(ch):
    return unicodedata.category(ch) == 'So' and ch not in '★©®°' or 0x1F000 <= ord(ch) <= 0x1FAFF

FICHAS = [c for c in build.STOCK if c.get('ficha')]
paginas = ['index.html'] + [f'stock/{c["id"]}/index.html' for c in FICHAS] + [f'legal/{s}/index.html' for s in build.LEGAL]
PROHIBIDO = ['lo quiero ver', 'lorem', 'pon aquí', 'panel del concesionario', 'crm', 'automatiza']
for pg in paginas:
    ruta = os.path.join(BASE, pg)
    if not os.path.exists(ruta): mal(f'{pg}: no existe'); continue
    src = open(ruta, encoding='utf-8').read(); p = P(); p.feed(src)
    if p.err: mal(f'{pg}: HTML mal formado: {p.err[:3]}')
    if p.pila: mal(f'{pg}: etiquetas sin cerrar {p.pila}')
    texto = ' '.join(p.texto); bajo = texto.lower()
    # enlaces y recursos locales
    for r in p.refs:
        u = urlparse(r)
        if u.scheme or r.startswith(('#', 'data:', 'mailto:', 'tel:', '//')):
            if r.startswith('#') and len(r) > 1 and r[1:] not in p.ids: mal(f'{pg}: ancla rota {r}')
            continue
        destino = os.path.normpath(os.path.join(os.path.dirname(ruta), unquote(u.path)))
        if u.path.endswith('/') or os.path.isdir(destino): destino = os.path.join(destino, 'index.html')
        if not os.path.exists(destino): mal(f'{pg}: enlace/recurso roto {r}')
        if u.fragment and destino.endswith('index.html') and os.path.exists(destino):
            q = P(); q.feed(open(destino, encoding='utf-8').read())
            if u.fragment not in q.ids: mal(f'{pg}: ancla rota en otra página {r}')
    for im in p.imgs:
        if 'alt' not in im: mal(f'{pg}: imagen sin alt {im.get("src")}')
        if not im.get('width') or not im.get('height'): mal(f'{pg}: imagen sin width/height {im.get("src")}')
    for t, a in p.tags:
        if t in ('input', 'select', 'textarea') and a.get('type') not in ('hidden', 'checkbox'):
            pass  # todos van dentro de <label> por construcción; se mira abajo
    if re.search(r'<(input|select|textarea)(?![^>]*type="(hidden|range)")', src) and src.count('<label') < src.count('<select') : mal(f'{pg}: hay campos sin label')
    # contenido
    for ch in texto:
        if es_emoji(ch): mal(f'{pg}: emoji en el texto visible {ch!r}'); break
    for w in PROHIBIDO:
        if re.search(r'\b' + re.escape(w) + r'\b', bajo): mal(f'{pg}: texto prohibido «{w}»')
    _sin = texto.replace(build.N['telefono_visible'], '')
    if re.search(r'(\+?34[\s.]?)?[6789]\d{2}[\s.]?\d{3}[\s.]?\d{3}', _sin): mal(f'{pg}: hay un número de teléfono visible que no es el de ejemplo')
    if build.N['telefono_visible'] not in texto or build.N['email'] not in texto: mal(f'{pg}: falta el teléfono o el email visibles')
    if 'lang="es"' not in src: mal(f'{pg}: sin lang="es"')
    if '<h1' not in src: mal(f'{pg}: sin h1')
    if 'href="tel:' in src: mal(f'{pg}: enlace de llamada a un número que no se ve')
    for leg in ('legal/aviso-legal/', 'legal/privacidad/', 'legal/cookies/'):
        if leg not in src: mal(f'{pg}: falta enlace a {leg}')

# fichas: todo lo que pide el encargo
for c in FICHAS:
    pg = f'stock/{c["id"]}/index.html'; src = open(os.path.join(BASE, pg), encoding='utf-8').read()
    for clave in ('Equipamiento', 'Historial y propietarios', 'Garantía de', c['disponibilidad'][:20], 'og:image', 'wa.me/'):
        if clave not in src: mal(f'{pg}: falta «{clave}»')
    if c['estado'] != 'vendido':
        for clave in ('TAE', 'Coste total del crédito', 'Precio total a plazos', 'data-form="prueba"'):
            if clave not in src: mal(f'{pg}: falta «{clave}»')
    if c['modelo'].split()[0] not in unquote(src): mal(f'{pg}: el WhatsApp no nombra el coche')
    if len(c['fotos']) < (2 if c['estado'] == 'vendido' else 14): mal(f'{pg}: solo {len(c["fotos"])} fotos')
    for f, _ in c['fotos']:
        if not os.path.exists(os.path.join(BASE, f)): mal(f'{pg}: falta la foto {f}')

# financiación: caso calculado a mano (100.000 €, 20.000 € de entrada, 60 meses, TIN 7,49 %, comisión 2,5 % financiada en la cuota)
f = build.financia(100000, 20000, 60)
_r = 7.49 / 1200; _esp = round(82000 * _r / (1 - (1 + _r) ** -60), 2)
if abs(f['cuota'] - _esp) > 0.005 or abs(_esp - 1642.72) > 0.01: mal(f'cuota mal: {f["cuota"]:.2f}')
if abs(f['total_adeudado'] - f['cuota'] * 60) > 0.005: mal('cuota × plazo no da el total adeudado')
if not 8.5 < f['tae'] < 9.5: mal(f'TAE fuera de rango: {f["tae"]:.3f}')
if abs(f['precio_plazos'] - (20000 + f['total_adeudado'])) > 0.01: mal('precio total a plazos mal')
for c in build.STOCK:
    if c['estado'] == 'disponible':
        g = build.financia(c['precio'])
        if f'{build.eur(g["cuota"], 2)}/mes con {build.eur(g["entrada"])} de entrada' not in open(os.path.join(BASE, 'index.html'), encoding='utf-8').read(): mal(f'index.html: la cuota de la tarjeta del {c["id"]} no es la de la calculadora')
if build.eur(1602.594, 2) != '1.602,59 €' or build.eur(219900) != '219.900 €': mal('formato de euros mal')

# JS: sintaxis y mismo cálculo que Python
for js in ('comun.js', 'inicio.js', 'ficha.js', 'datos.js'):  # visor.js es módulo: se mira aparte
    r = subprocess.run(['node', '-e', f"new Function(require('fs').readFileSync({json.dumps(os.path.join(BASE, js))},'utf8'))"], capture_output=True, text=True)
    if r.returncode: mal(f'{js}: error de sintaxis {r.stderr[:200]}')
fn = re.search(r'function financia\(precio, entrada, meses\)\{.*?\n\}', open(os.path.join(BASE, 'comun.js'), encoding='utf-8').read(), re.S).group(0)
r = subprocess.run(['node', '-e', 'const N={financiacion:' + json.dumps(build.N['financiacion']) + '};' + fn + ';const f=financia(100000,20000,60);console.log(JSON.stringify(f))'], capture_output=True, text=True)
fj = json.loads(r.stdout)
if abs(fj['cuota'] - f['cuota']) > 0.005 or abs(fj['tae'] - f['tae']) > 0.001: mal(f'JS y Python no calculan igual: {fj} vs {f}')

for c in FICHAS:
    src = open(os.path.join(BASE, f'stock/{c["id"]}/index.html'), encoding='utf-8').read()
    for clave in (c['ref'], c['descripcion'][:40]):
        if clave not in src: mal(f'{c["id"]}: falta texto propio o referencia')
_ix = open(os.path.join(BASE, 'index.html'), encoding='utf-8').read()
for clave in ('data-f="comb"', 'data-f="caja"', 'id="carrusel"', 'rec-dato', 'img/equipo/fundador.webp', 'f-abrir', 'class="hv-poster"', 'class="hv-f hv-fa"', 'data-frames=', 'data-pistas=', 'fetchpriority="high"', 'Esto es una demo de Clipeya'):
    if clave not in _ix: mal(f'index.html: falta {clave}')
import re as _re
_fil = _ix[_ix.index('class="filtros-c"'):_ix.index('id="rejilla"')]
if '<select' in _fil or 'type="checkbox"' in _fil: mal('index.html: los filtros usan controles del sistema')
if _ix.count('name="contacto"') != 3: mal('index.html: faltan teléfono/email en los formularios')
_disp = [c for c in build.STOCK if c['estado'] == 'disponible']
if f'desde {build.eur(min(c["precio"] for c in _disp))}' not in _ix or f'Ver las {len(_disp)} disponibles' not in _ix: mal('index.html: precio de entrada o CTA del hero no cuadran con el stock')
for _pg in paginas:
    _src = open(os.path.join(BASE, _pg), encoding='utf-8').read()
    _vis = _re.sub(r'<script.*?</script>|<style.*?</style>|<[^>]+>', ' ', _src, flags=_re.S)
    if _vis.lower().count('de ejemplo') != 1: mal(f'{_pg}: el aviso «de ejemplo» aparece {_vis.lower().count("de ejemplo")} veces (debe ser 1)')
    if '[Razón social' in _src[_src.find('<footer'):]: mal(f'{_pg}: placeholder de razón social en el pie')
# solo las unidades con ficha enlazan a su página; ninguna otra ficha queda suelta
for c in build.STOCK:
    hay = os.path.exists(os.path.join(BASE, f'stock/{c["id"]}/index.html'))
    if not hay: mal(f'{c["id"]}: su URL /stock/{c["id"]}/ no tiene página (caería en el 404 de GitHub)')
    if not c.get('ficha') and hay and 'http-equiv="refresh"' not in open(os.path.join(BASE, f'stock/{c["id"]}/index.html'), encoding='utf-8').read(): mal(f'{c["id"]}: su URL antigua no lleva a la tarjeta')
    if not c.get('ficha') and f'stock/{c["id"]}/' in _ix: mal(f'index.html: enlaza a la ficha retirada de {c["id"]}')
# visor 3D en cada ficha, con póster que existe y fotos de sus puntos
for c in FICHAS:
    v = c.get('visor'); src = open(os.path.join(BASE, f'stock/{c["id"]}/index.html'), encoding='utf-8').read()
    if not v:
        if 'visor 3D' in src or 'data-visor=' in src: mal(f'{c["id"]}: promete 3D sin visor')
        continue
    if 'data-visor=' not in src or 'visor.js' not in src: mal(f'{c["id"]}: sin visor 3D'); continue
    for f in [v['poster']] + [p['foto'] for p in v['puntos']] + ([v['modelo']] if v['tipo'] == 'glb' else [v['ruta'].replace('{n}', '%02d' % (v['fotogramas'] - 1))]):
        if not os.path.exists(os.path.join(BASE, f)): mal(f'{c["id"]}: falta {f} del visor')
    _top = src[src.index('class="fi-top"'):]
    if _top.index('class="fi-precio"') > _top.index('class="g-mins"'): mal(f'{c["id"]}: las miniaturas van antes que el precio')
# sin cuota en reservados ni en el selector de prueba
for _pg in paginas:
    _src = open(os.path.join(BASE, _pg), encoding='utf-8').read()
    for c in build.STOCK:
        if c['estado'] == 'reservado' and f'{c["anio"]} · {build.eur(c["precio"])}</option>' in _src: mal(f'{_pg}: el reservado {c["id"]} sale en el selector de prueba')
    if re.search(r'<option[^>]*>[^<]*/mes', _src): mal(f'{_pg}: cuota en el selector de prueba')
for c in build.STOCK:
    if c['estado'] == 'reservado':
        _t = _ix[_ix.index(f'data-texto="{build.e((build.nombre(c) + " " + c["version"] + " " + c["color"] + " " + c["tipo"]).lower())}"'):]
        if '/mes' in _t[:_t.index('</article>')]: mal(f'index.html: cuota en el reservado {c["id"]}')
_tas = _ix[_ix.index('data-form="tasacion"'):]; _tas = _tas[:_tas.index('</form>')]
if _tas.count('<input') + _tas.count('<select') > 5: mal('index.html: la tasación pide más de 5 datos')
r = subprocess.run(['node', '--input-type=module', '-e', f"await import('node:fs').then(fs => {{ const s = fs.readFileSync({json.dumps(os.path.join(BASE, 'visor.js'))}, 'utf8'); new Function('return async () => {{' + s.replace(/^\\s*export /gm, '').replace(/import\\(/g, '(x=>x)(') + '}}'); }})"], capture_output=True, text=True)
if r.returncode: mal(f'visor.js: error de sintaxis {r.stderr[:300]}')
print(f'{len(paginas)} páginas revisadas')
if fallos:
    print(f'FALLAN {len(fallos)}:'); [print(' -', x) for x in fallos]; sys.exit(1)
print('TODO EN VERDE')

_pv = json.load(open(os.path.join(BASE, 'video/pistas.json')))['versiones']  # último fotograma de cada versión, según sus pistas
for _f in ('video/h/000.webp', f"video/h/{_pv['h']['n'] - 1:03d}.webp", 'video/v/000.webp', f"video/v/{_pv['v']['n'] - 1:03d}.webp", 'video/pistas.json', 'stock/ferrari-458-spider-2013/index.html', 'img/showroom.webp', 'img/showroom_v.webp'):
    if not os.path.exists(os.path.join(BASE, _f)): print('FALTA', _f); sys.exit(1)
