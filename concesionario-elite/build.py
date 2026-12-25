#!/usr/bin/env python3
"""Nocturna · build estático de la demo (Clipeya, 22-dic-2026).
Lee datos.json y genera: index.html, stock/<id>/index.html (una URL por coche), legal/*/index.html y datos.js.
Uso: python3 build.py   (sin dependencias)."""
import json, os, html, math, datetime
from urllib.parse import quote

BASE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(BASE, 'datos.json'), encoding='utf-8'))
N, STOCK = D['negocio'], D['stock']
V = '37'  # versión de caché de css/js
SITE = 'https://clipeya.github.io/demos/concesionario-elite/'
e = lambda s: html.escape(str(s), quote=True)

def eur(v, dec=0):
    s = f'{v:,.{dec}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return s + ' €'

def num(v):
    return f'{v:,}'.replace(',', '.')

def pct(v):
    return f'{v:.2f}'.replace('.', ',') + ' %'

def wa(msg):
    return f'https://wa.me/{N["whatsapp"]}?text={quote(msg)}'

# ---------- financiación (mismo cálculo que comun.js) ----------
def financia(precio, entrada=None, meses=None, f=N['financiacion']):
    # la comisión de apertura se financia: va dentro de la cuota, así cuota × meses = total adeudado
    entrada = round(precio * f['entrada_pct'] / 100 / 500) * 500 if entrada is None else entrada
    meses = meses or f['meses']
    cap = max(0, precio - entrada)                      # lo que pagas del coche a plazos
    com = round(cap * f['comision_apertura'] / 100, 2)  # comisión de apertura
    fin = cap + com                                     # importe financiado
    r = f['tin'] / 100 / 12
    cuota = round(fin * r / (1 - (1 + r) ** -meses), 2) if cap else 0
    # TAE: tipo mensual i tal que lo que recibes (cap) = valor actual de las cuotas
    lo, hi = 0.0, 0.05
    for _ in range(200):
        mid = (lo + hi) / 2
        va = cuota * (1 - (1 + mid) ** -meses) / mid if mid else cuota * meses
        lo, hi = (mid, hi) if va > cap else (lo, mid)
    tae = ((1 + lo) ** 12 - 1) * 100 if cap else 0
    total_adeudado = round(cuota * meses, 2)
    return dict(precio=precio, entrada=entrada, meses=meses, capital=cap, financiado=fin, cuota=cuota, comision=com, tae=tae,
                total_adeudado=total_adeudado, coste_credito=total_adeudado - cap, precio_plazos=entrada + total_adeudado)

ESTADO = {'disponible': 'Disponible', 'reservado': 'Reservado', 'vendido': 'Vendido'}
def nombre(c): return f'{c["marca"]} {c["modelo"]}'

# ---------- piezas comunes ----------
def head(titulo, desc, raiz, img=None, url=SITE, extra=''):
    og = f'<meta property="og:image" content="{SITE}{img}">' if img else ''
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0b0b0c">
<meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:type" content="website">{og}
<link rel="canonical" href="{url}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230b0b0c'/%3E%3Cpath d='M18 46V18l28 28V18' fill='none' stroke='%23ece7de' stroke-width='5'/%3E%3Ccircle cx='46' cy='18' r='4' fill='%23c8102e'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Manrope:wght@400;500;600;700&family=Michroma&display=swap" rel="stylesheet">
{extra}<link rel="stylesheet" href="{raiz}estilo.css?v={V}">
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>'''

def cabecera(raiz, inicio=False):
    h = '' if inicio else f'{raiz}'
    enl = [('Stock', '#stock'), ('Cómo compramos', '#proceso'), ('Financiación', '#financiacion'), ('Tasación', '#tasacion'), ('Visítanos', '#visitanos')]
    nav = ''.join(f'<a href="{h}{a}">{t}</a>' for t, a in enl)
    navm = ''.join(f'<a href="{h}{a}">{t}</a>' for t, a in enl + [('Prueba privada', '#prueba'), ('Opiniones', '#opiniones')])
    return f'''<header id="cab">
  <a class="marca" href="{raiz or './'}" aria-label="{e(N["nombre"])}, inicio"><span class="m">{e(N["nombre"]).upper()}</span><span class="s"><i class="demo">Demo</i>{e(N["lema"])}</span></a>
  <nav class="nav-d" aria-label="Secciones">{nav}</nav>
  <div class="cab-acc">
    <a class="cta" href="{h}#prueba">Prueba privada</a>
    <button class="menu-b" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú"><span></span><span></span></button>
  </div>
</header>
<div id="menu" class="menu" hidden>
  <nav aria-label="Menú">{navm}</nav>
  <div class="menu-acc">
    <a class="boton" href="{wa("Hola, os escribo desde la web de " + N["nombre"] + ".")}" target="_blank" rel="noopener">WhatsApp</a>
  </div>
  <p class="menu-h">Tel. {e(N["telefono_visible"])} · {e(N["email"])}</p>
  <p class="menu-h">{e(N["horario"][0][0])}: {e(N["horario"][0][1])}</p>
</div>'''

def pie(raiz):
    hor = ''.join(f'<li><span>{e(x)}</span><b>{e(y)}</b></li>' for x, y in N['horario'])
    h = raiz
    return f'''<footer>
  <div class="pie-in">
    <div class="pie-c pie-marca"><p class="pie-m"><span class="m">{e(N["nombre"]).upper()}</span><span>{e(N["lema"])}</span></p><p>{e(N["direccion"])}</p></div>
    <div class="pie-c"><h3>Contacto</h3><p class="pie-t">Tel. {e(N["telefono_visible"])}</p><p class="pie-t">{e(N["email"])}</p><a class="pie-a" href="{wa("Hola, os escribo desde la web de " + N["nombre"] + ".")}" target="_blank" rel="noopener">WhatsApp</a><a class="pie-a" href="{h}#visitanos">Cómo llegar</a></div>
    <div class="pie-c"><h3>Horario</h3><ul class="pie-h">{hor}</ul></div>
    <div class="pie-c"><h3>Comprar</h3><a class="pie-a" href="{h}#stock">Stock</a><a class="pie-a" href="{h}#financiacion">Financiación</a><a class="pie-a" href="{h}#tasacion">Tasación</a><a class="pie-a" href="{h}#alerta">Búsqueda por encargo</a></div>
    <nav class="pie-l" aria-label="Legal"><a href="{raiz}legal/aviso-legal/">Aviso legal</a><a href="{raiz}legal/privacidad/">Privacidad</a><a href="{raiz}legal/cookies/">Cookies</a><span>© {datetime.date.today().year} {e(N["nombre"])}</span></nav>
    <p class="aviso pie-demo"><b>Esto es una demo de Clipeya.</b> Concesionario, unidades, precios, reseñas, cifras, equipo, teléfono, email, dirección y datos legales son de ejemplo; las fotos y el 3D son generados.</p>
  </div>
</footer>'''

def scripts(raiz, *mas):
    s = f'<script src="{raiz}datos.js?v={V}"></script>\n<script src="{raiz}comun.js?v={V}"></script>\n'
    return s + ''.join(f'<script src="{raiz}{m}?v={V}"></script>\n' for m in mas) + '</body>\n</html>\n'

def opciones_coches(sel=None):
    o = ['<option value="">Elige un coche</option>']
    for c in STOCK:
        if c['estado'] != 'disponible': continue
        s = ' selected' if sel == c['id'] else ''
        o.append(f'<option value="{e(nombre(c))}"{s}>{e(nombre(c))} · {c["anio"]} · {eur(c["precio"])}</option>')
    o.append('<option value="Otro modelo">Otro modelo</option>')
    return ''.join(o)

HORAS = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00']

def form_prueba(sel=None, titulo='Prueba privada', ide='prueba'):
    horas = ''.join(f'<option>{h}</option>' for h in HORAS)
    return f'''<form class="form" data-form="prueba" novalidate>
  <h2 id="{ide}-t">{titulo}</h2>
  <p class="form-sub">Eliges coche, día y hora. Te lo dejamos preparado y te confirmamos la cita por WhatsApp.</p>
  <label>Coche<select name="coche" required>{opciones_coches(sel)}</select></label>
  <div class="dos"><label>Día<input name="dia" type="date" required></label><label>Hora<select name="hora" required><option value="">Hora</option>{horas}</select></label></div>
  <div class="dos"><label>Nombre<input name="nombre" autocomplete="given-name" required></label><label>Teléfono o email<input name="contacto" autocomplete="email" inputmode="email" required placeholder="Para avisarte"></label></div>
  <label>Algo que debamos saber <span class="opc">(opcional)</span><textarea name="nota" rows="2" placeholder="Por ejemplo: vengo con mi coche para tasarlo"></textarea></label>
  <button class="boton" type="submit">Solicitar la prueba</button>
  <p class="form-ok" role="status" hidden></p>
</form>'''

def bloque_fin(precio=None):
    disp = sorted((c for c in STOCK if c['estado'] == 'disponible'), key=lambda c: c['precio'])
    f = financia(precio or disp[0]['precio'])
    fijo = f' data-precio="{precio}"' if precio else ''
    ops = ''.join(f'<option value="{c["precio"]}"{" selected" if k == 0 else ""}>{e(nombre(c))}</option>' for k, c in enumerate(disp))
    pre = '' if precio else f'<label>Coche del stock <output data-o="precio">{eur(f["precio"])}</output><select data-i="precio">{ops}</select></label>'
    return f'''<div class="fin" data-fin{fijo}>
  {pre}
  <label>Entrada <output data-o="entrada">{eur(f["entrada"])}</output><input data-i="entrada" type="range" min="0" max="{int((precio or 300000) * .6)}" step="500" value="{f["entrada"]}"></label>
  <label>Plazo <output data-o="meses">{f["meses"]} meses</output><input data-i="meses" type="range" min="12" max="96" step="12" value="{f["meses"]}"></label>
  <p class="cuota"><span data-o="cuota">{eur(f["cuota"], 2)}</span><small>/mes · <span data-o="n">{f["meses"]}</span> cuotas</small></p>
  <p class="fin-tipo">TIN <b>{pct(N["financiacion"]["tin"])}</b> · TAE <b data-o="tae">{pct(f["tae"])}</b></p>
  <dl class="fin-d">
    <div><dt>Precio del coche menos la entrada</dt><dd data-o="capital">{eur(f["capital"])}</dd></div>
    <div><dt>Comisión de apertura ({pct(N["financiacion"]["comision_apertura"])}), incluida en la cuota</dt><dd data-o="comision">{eur(f["comision"], 2)}</dd></div>
    <div><dt>Importe financiado</dt><dd data-o="financiado">{eur(f["financiado"], 2)}</dd></div>
    <div><dt>Importe total adeudado (cuota × plazo)</dt><dd data-o="total">{eur(f["total_adeudado"], 2)}</dd></div>
    <div><dt>Coste total del crédito</dt><dd data-o="coste">{eur(f["coste_credito"], 2)}</dd></div>
    <div><dt>Precio total a plazos (entrada + total adeudado)</dt><dd data-o="plazos">{eur(f["precio_plazos"], 2)}</dd></div>
  </dl>
  <p class="aviso">{e(N["financiacion"]["nota"])}</p>
</div>'''

def tarjeta(c, raiz=''):
    f = financia(c['precio'])
    est = c['estado']
    ficha = c.get('ficha')
    abre = f'<a href="{raiz}stock/{c["id"]}/" aria-label="Ver ficha del {e(nombre(c))} {c["anio"]}">' if ficha else '<div class="t-simple">'
    cierra = '</a>' if ficha else '</div>'
    msg = 'Hola, me interesa el ' + nombre(c) + ' ' + str(c['anio']) + ' (' + eur(c['precio']) + '). ¿Me pasáis fotos y datos? Ref. ' + c['ref']
    mas = 'Ficha completa y vuelta de 360°' if c.get('visor') else f'Ficha completa con {len(c["fotos"])} fotos'
    pie = (f'<p class="t-mas"><span>{mas}</span></p>' if ficha else
           ('' if est == 'vendido' else f'<a class="t-wa" href="{wa(msg)}" target="_blank" rel="noopener">Pedir fotos y datos por WhatsApp</a>'))
    return f'''<article id="u-{c["id"]}" class="tarjeta est-{est}{' con-ficha' if ficha else ''}" data-marca="{e(c["marca"])}" data-tipo="{e(c["tipo"])}" data-precio="{c["precio"]}" data-anio="{c["anio"]}" data-km="{c["km"]}" data-estado="{est}" data-comb="{e(c["combustible"].split(" ")[0])}" data-caja="{e(c["caja"])}" data-texto="{e((nombre(c) + " " + c["version"] + " " + c["color"] + " " + c["tipo"]).lower())}">
  {abre}
    <figure><img src="{raiz}{c["fotos"][0][0]}" width="1280" height="720" alt="{e(nombre(c))} {e(c["color"].lower())}, {e(c["fotos"][0][1].lower())}" loading="lazy"><span class="estado e-{est}">{ESTADO[est]}</span></figure>
    <div class="t-in">
      <p class="t-marca">{e(c["marca"])}</p>
      <h3>{e(c["modelo"])}</h3>
      <p class="t-ver">{e(c["version"])} · {e(c["color"])}</p>
      <ul class="t-datos"><li>{c["anio"]}</li><li>{num(c["km"])} km</li><li>{c["cv"]} CV</li><li>{e(c["caja"])}</li><li>{e(c["combustible"].split(" ")[0])}</li></ul>
      <div class="t-precio"><b>{eur(c["precio"])}</b>{f'<span>o {eur(f["cuota"], 2)}/mes con {eur(f["entrada"])} de entrada · {f["meses"]} meses</span>' if est == 'disponible' else ''}</div>
    </div>
  {cierra}
  {pie}
</article>'''

def grupo(clave, titulo, opciones):
    chips = ''.join(f'<button type="button" class="chip" data-v="{e(v)}" aria-pressed="{str(i == 0).lower()}">{e(t)}</button>' for i, (v, t) in enumerate(opciones))
    return f'<div class="f-grupo" data-f="{clave}" role="group" aria-label="{e(titulo)}"><p class="f-t">{e(titulo)}</p><div class="chips">{chips}</div></div>'

IMPORTMAP = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>\n'

# ---------- portada ----------
def portada():
    marcas = sorted({c['marca'] for c in STOCK}); tipos = sorted({c['tipo'] for c in STOCK})
    disp = sum(c['estado'] == 'disponible' for c in STOCK)
    combs = sorted({c['combustible'].split(' ')[0] for c in STOCK}); cajas = sorted({c['caja'] for c in STOCK})
    venta = [c for c in STOCK if c['estado'] != 'vendido']
    desde = min(c['precio'] for c in STOCK if c['estado'] == 'disponible')
    llegadas = [c for c in STOCK if c['estado'] == 'disponible'][:5]
    porid = {c['id']: c for c in STOCK}
    enlace = lambda c: (f'href="stock/{c["id"]}/"' if c.get('ficha') else f'href="{wa("Hola, me interesa el " + nombre(c) + " " + str(c["anio"]) + ". ¿Me pasáis fotos y datos? Ref. " + c["ref"])}" target="_blank" rel="noopener"')
    est_txt = lambda c: eur(c['precio']) if c['estado'] == 'disponible' else ESTADO[c['estado']]
    # vídeo de fondo: pistas de cada coche (posición en el vídeo, sacada con seguimiento óptico) -> rótulo con nombre y precio
    pistas = json.load(open(os.path.join(BASE, 'video', 'pistas.json'), encoding='utf-8'))
    for v in pistas['versiones'].values():
        for k in v['coches']:
            c = porid[k['id']]; k['n'] = nombre(c); k['c'] = ' '.join(c['modelo'].split()[:2]); k['p'] = est_txt(c); k['h'] = f'stock/{c["id"]}/' if c.get('ficha') else f'#u-{c["id"]}'
    carrusel = ''.join(f'''<a class="lleg" {enlace(c)}><span class="lleg-f"><img src="{c["fotos"][0][0]}" width="1600" height="900" alt="{e(nombre(c))} {e(c["color"].lower())}" loading="lazy"></span><span class="lleg-t"><b>{e(c["marca"])} {e(c["modelo"])}</b><span>{c["anio"]} · {num(c["km"])} km · {eur(c["precio"])}</span></span></a>''' for c in llegadas)
    F = N['fundador']
    cifras = ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in N['cifras'])
    rev = ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in N['revision'])
    proc = ''.join(f'<li><span class="n">{i+1:02d}</span><div><b>{e(a)}</b><p>{e(b)}</p></div></li>' for i, (a, b) in enumerate(N['proceso']))
    res = ''.join(f'<figure class="resena"><div class="estrellas" aria-label="5 de 5">★★★★★</div><blockquote>«{e(r["texto"])}»</blockquote><figcaption><b>{e(r["nombre"])}</b><span>{e(r["coche"])}</span></figcaption></figure>' for r in N['resenas'])
    eq = ''.join(f'<li><span class="ini" aria-hidden="true">{e(p["ini"])}</span><b>{e(p["nombre"])}</b><span>{e(p["cargo"])}</span></li>' for p in N['equipo'])
    hor = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in N['horario'])
    tarjetas = ''.join(tarjeta(c) for c in STOCK)
    gt3 = STOCK[0]
    return head(f'{N["nombre"]} · Deportivos y alta gama en {N["ciudad"]}',
                f'Deportivos y coches de alta gama revisados, con historial verificado y garantía por escrito en {N["ciudad"]}. Prueba privada con cita.',
                '', 'img/showroom.webp', extra='<link rel="preload" as="image" href="img/showroom.webp" media="(min-width: 700px)">\n<link rel="preload" as="image" href="img/showroom_v.webp" media="(max-width: 699px)">\n') + f'''
<div id="grano" aria-hidden="true"></div>
{cabecera('', True)}
<main id="contenido">
<section id="hero" class="hv" aria-labelledby="inicio-t" data-frames='{e(json.dumps({k: {"ruta": f"video/{k}/{{n}}.webp", "n": v["n"], "fps": 15} for k, v in pistas["versiones"].items()}))}'>
  <div class="hv-pegado">
    <div class="hv-fondo" aria-hidden="true">
      <picture><source media="(max-width: 699px)" srcset="img/showroom_v.webp" width="720" height="1280"><img class="hv-poster" src="img/showroom.webp" width="1280" height="720" alt="" fetchpriority="high"></picture>
      <img class="hv-f hv-fa" alt="" width="1280" height="720" decoding="sync"><img class="hv-f hv-fb" alt="" width="1280" height="720" decoding="sync">
      <div class="hv-velo"></div>
    </div>
    <div class="hv-etis" data-pistas='{e(json.dumps(pistas, ensure_ascii=False))}'></div>
    <div class="hv-txt" id="inicio">
      <p class="hv-demo">Demo de Clipeya</p>
      <p class="kick">Concesionario de alta gama · {e(N["ciudad"])}</p>
      <h1 id="inicio-t">Deportivos y alta gama, revisados y con garantía.</h1>
      <p class="rec-dato"><b>{disp} unidades disponibles</b> · desde {eur(desde)} · entrega en 7 días</p>
      <div class="rec-ctas"><a class="boton" href="#stock">Ver las {disp} disponibles</a><a class="boton alt" href="#prueba">Pedir prueba privada</a></div>
      <p class="h-con"><a href="{wa("Hola, os escribo desde la web de " + N["nombre"] + ".")}" target="_blank" rel="noopener">WhatsApp</a><span>Tel. <b>{e(N["telefono_visible"])}</b></span></p>
    </div>
    <p class="hv-pista" aria-hidden="true">Desliza para recorrer el showroom</p>
  </div>
</section>

<section id="cifras" aria-label="{e(N["nombre"])} en cifras">
  <ul class="cifras">{cifras}</ul>
</section>

<section id="stock" class="sec" aria-labelledby="stock-t">
  <div class="sec-cab"><p class="kick">Stock</p><h2 id="stock-t">Unidades en el showroom</h2><p class="sec-sub"><span id="cuenta">{len(STOCK)} unidades · {disp} disponibles</span>, con historial y garantía por escrito.</p></div>
  <div class="carrusel-c"><div class="car-cab"><h3>Últimas llegadas</h3><div class="car-nav"><button type="button" class="car-b" data-d="-1" aria-label="Anteriores">‹</button><button type="button" class="car-b" data-d="1" aria-label="Siguientes">›</button></div></div>
    <div class="carrusel" id="carrusel" tabindex="0" aria-label="Últimas llegadas">{carrusel}</div></div>
  <div class="filtros-c">
    <div class="f-barra">
      <label class="f-busca"><span class="sr">Buscar</span><input type="search" id="f-q" placeholder="Marca, modelo o color" autocomplete="off"></label>
      <button type="button" class="f-abrir" aria-expanded="false" aria-controls="filtros">Filtrar<span class="f-n" id="f-n" hidden></span></button>
    </div>
    <div class="filtros" id="filtros" role="group" aria-label="Filtros del stock">
      {grupo('marca', 'Marca', [('', 'Todas')] + [(m, m) for m in marcas])}
      {grupo('tipo', 'Tipo', [('', 'Todos')] + [(t, t) for t in tipos])}
      {grupo('comb', 'Combustible', [('', 'Todos')] + [(t, t) for t in combs])}
      {grupo('caja', 'Caja', [('', 'Todas')] + [(t, t) for t in cajas])}
      {grupo('pres', 'Presupuesto', [('', 'Cualquiera'), ('0-100000', 'Hasta 100.000 €'), ('100000-200000', '100.000-200.000 €'), ('200000-1e9', 'Más de 200.000 €')])}
      {grupo('orden', 'Ordenar', [('', 'Destacados'), ('precio-asc', 'Precio ↑'), ('precio-desc', 'Precio ↓'), ('anio-desc', 'Más recientes'), ('km-asc', 'Menos km')])}
      <button type="button" class="f-sw" role="switch" aria-checked="true" id="f-vend"><span class="f-sw-t" aria-hidden="true"></span>Mostrar vendidos</button>
      <div class="f-pie"><button type="button" class="boton alt" id="f-limpiar">Limpiar</button><button type="button" class="boton" id="f-ver">Ver resultados</button></div>
    </div>
  </div>
  <div class="rejilla" id="rejilla">{tarjetas}
    <article class="tarjeta pedido" id="bajo-pedido">
      <div class="t-in"><p class="t-marca">Stock bajo pedido</p><h3>¿No está el que buscas?</h3><p>Lo buscamos por ti en España y Europa, lo revisamos con el mismo informe y te lo entregamos matriculado.</p><a class="boton alt" href="#alerta">Avísame si entra</a></div>
    </article>
  </div>
  <p class="sin" id="sin" hidden>No hay unidades con esos filtros. <a href="#alerta">Te avisamos cuando entre una.</a></p>
</section>

<section id="revision" class="sec" aria-labelledby="rev-t">
  <div class="rev-foto"><img src="img/stock/rs6/05.webp" width="1600" height="900" alt="Puesto de conducción del Audi RS 6 Avant del stock" loading="lazy"></div>
  <div class="rev-txt"><p class="kick">Antes de publicar una ficha</p><h2 id="rev-t">Revisado por dentro y por fuera.</h2><ol class="puntos">{rev}</ol></div>
</section>

<section id="proceso" class="sec" aria-labelledby="proc-t">
  <div class="sec-cab"><p class="kick">Cómo compramos contigo</p><h2 id="proc-t">De la ficha a tus llaves, en cinco pasos.</h2></div>
  <ol class="proceso">{proc}</ol>
</section>

<section id="financiacion" class="sec dosc" aria-labelledby="fin-t">
  <div class="sec-cab"><p class="kick">Financiación</p><h2 id="fin-t">Tu cuota, con TAE y coste total.</h2><p class="sec-sub">Elige un coche del stock y mueve entrada y plazo. Te la confirmamos por escrito con la entidad.</p></div>
  {bloque_fin()}
</section>

<section id="tasacion" class="sec dosc" aria-labelledby="tas-t">
  <div class="sec-cab"><p class="kick">Tu coche como parte del pago</p><h2 id="tas-t">Tasación en el día.</h2><p class="sec-sub">Cuatro datos y te damos una horquilla de precio en el día; la cifra final, al verlo en el showroom.</p></div>
  <form class="form" data-form="tasacion" novalidate>
    <label>Tu coche<input name="coche" required placeholder="Audi RS 3 Sportback"></label>
    <div class="dos"><label>Año<input name="anio" inputmode="numeric" required placeholder="2020" maxlength="4"></label><label>Kilómetros<input name="km" inputmode="numeric" required placeholder="45000"></label></div>
    <div class="dos"><label>Nombre<input name="nombre" autocomplete="given-name" required></label><label>Teléfono o email<input name="contacto" autocomplete="email" inputmode="email" required placeholder="Para avisarte"></label></div>
    <button class="boton" type="submit">Pedir tasación</button>
    <p class="form-nota">Te mandamos la horquilla de precio por WhatsApp en el día. El resto de datos, si hace falta, te los pedimos luego.</p>
    <p class="form-ok" role="status" hidden></p>
  </form>
</section>

<section id="prueba-s" class="sec prueba" aria-labelledby="prueba-t">
  <div id="prueba" class="ancla" aria-hidden="true"></div>
  <img class="prueba-bg" src="img/fachada_noche.webp" width="1920" height="1080" alt="" loading="lazy">
  {form_prueba(ide='prueba')}
</section>

<section id="opiniones" class="sec" aria-labelledby="op-t">
  <div class="sec-cab"><p class="kick">Opiniones</p><h2 id="op-t">Lo que dicen quienes ya tienen las llaves.</h2></div>
  <div class="resenas">{res}</div>
  <div class="fundador"><img src="{F["foto"]}" width="895" height="1120" alt="{e(F["nombre"])}, {e(F["cargo"].lower())}" loading="lazy"><div><p class="kick">{e(F["cargo"])}</p><blockquote>«{e(F["texto"])}»</blockquote><b>{e(F["nombre"])}</b></div></div>
  <div class="equipo-c"><h3>Quién te atiende</h3><ul class="equipo">{eq}</ul></div>
</section>

<section id="alerta-s" class="sec dosc" aria-labelledby="al-t">
  <div id="alerta" class="ancla" aria-hidden="true"></div>
  <div class="sec-cab"><p class="kick">Alerta de stock</p><h2 id="al-t">Avísame si entra un…</h2><p class="sec-sub">Nos dices qué buscas y te escribimos antes de publicarlo.</p></div>
  <form class="form" data-form="alerta" novalidate>
    <label>Coche que buscas<input name="busca" required placeholder="Porsche 911 Carrera 4S, gris"></label>
    <div class="dos"><label>Presupuesto máximo<select name="pres" required><option value="">Elige</option><option>Hasta 100.000 €</option><option>Hasta 150.000 €</option><option>Hasta 200.000 €</option><option>Hasta 260.000 €</option><option>Más de 260.000 €</option></select></label><label>Año mínimo<input name="anio" inputmode="numeric" maxlength="4" placeholder="2020"></label></div>
    <div class="dos"><label>Nombre<input name="nombre" autocomplete="given-name" required></label><label>Teléfono o email<input name="contacto" autocomplete="email" inputmode="email" required placeholder="Para avisarte"></label></div>
    <button class="boton" type="submit">Crear alerta</button>
    <p class="form-ok" role="status" hidden></p>
  </form>
</section>

<section id="visitanos" class="sec dosc" aria-labelledby="vis-t">
  <div class="vis-txt">
    <p class="kick">Visítanos</p><h2 id="vis-t">Showroom en Sabadell</h2><p class="vis-dir">{e(N["direccion"])}</p>
    <p class="vis-con"><span>Tel. <b>{e(N["telefono_visible"])}</b></span><span>Email <b>{e(N["email"])}</b></span></p>
    <dl class="horario">{hor}</dl>
    <div class="vis-acc"><a class="boton" href="{wa("Hola, quiero venir al showroom. ¿Qué día os va bien?")}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>
  </div>
  <div class="mapa"><iframe title="Mapa del showroom en {e(N["ciudad"])}" src="https://www.google.com/maps?q={quote(N["mapa_q"])}&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
</section>
</main>
{pie('')}
''' + scripts('', 'inicio.js')

# ---------- visor 3D (misma plantilla para cualquier coche) ----------
def visor_html(c, raiz):
    v = c.get('visor')
    if not v: return ''
    cfg = dict(v); cfg['nombre'] = nombre(c)
    for k in ('modelo', 'sombra', 'poster'):
        if cfg.get(k): cfg[k] = raiz + cfg[k]
    if cfg.get('ruta'): cfg['ruta'] = raiz + cfg['ruta']
    cfg['puntos'] = [dict(p, foto=raiz + p['foto']) for p in v['puntos']]
    tipo = 'Modelo 3D' if v['tipo'] == 'glb' else 'Vuelta de 360°'
    pista = 'Gira el coche con el dedo o el ratón, amplía y toca los puntos para ver cada detalle.'
    puntos = ''.join(f'<li><button type="button" class="v3d-chip" data-punto="{i}">{e(p["titulo"])}</button></li>' for i, p in enumerate(v['puntos']))
    cred = f'<p class="v3d-cred">{e(v["credito"])}</p>' if v.get('credito') else ''
    return f'''<section class="v3d" data-visor='{e(json.dumps(cfg, ensure_ascii=False))}' aria-labelledby="v3d-t">
    <div class="v3d-cab"><p class="kick">{tipo}</p><h2 id="v3d-t">Mírala por todos lados</h2><p>{pista}</p></div>
    <button type="button" class="v3d-abrir"><img src="{raiz}{v["poster"]}" width="1600" height="900" alt="{e(nombre(c))}: vista para abrir el visor 3D" loading="lazy"><span class="v3d-boton">Abrir el visor 3D</span></button>
    <ul class="v3d-chips" aria-label="Detalles destacados">{puntos}</ul>{cred}
  </section>'''

# ---------- miniaturas de la galería (se generan una vez) ----------
def miniatura(p):
    dest = 'img/min/' + p[len('img/'):].replace('/', '_').rsplit('.', 1)[0] + '.webp'
    full = os.path.join(BASE, dest)
    if not os.path.exists(full):
        from PIL import Image
        os.makedirs(os.path.dirname(full), exist_ok=True)
        im = Image.open(os.path.join(BASE, p)).convert('RGB'); im.thumbnail((360, 360 * im.height // im.width)); im.save(full, 'WEBP', quality=74, method=6)
    return dest

# ---------- unidades retiradas: su URL antigua lleva a una página con marca y salida clara ----------
RETIRADAS = {'ferrari-458-spider-2013': 'Ferrari 458 Spider'}
def sin_ficha(c):
    raiz = '../../'; n = nombre(c); dest = f'{raiz}#u-{c["id"]}'
    return head(f'{n} · {N["nombre"]}', f'{n} en el stock de {N["nombre"]}.', raiz, url=SITE,
                extra=f'<meta http-equiv="refresh" content="2;url={dest}">\n') + f'''
{cabecera(raiz)}
<main id="contenido" class="pag-legal pag-retirada">
  <p class="kick">Stock</p>
  <h1>El {e(n)} está en el stock.</h1>
  <p>Esta unidad no tiene ficha propia: te llevamos a su tarjeta, con precio, datos y contacto por WhatsApp.</p>
  <div class="fi-acc"><a class="boton" href="{dest}">Ver su tarjeta en el stock</a><a class="boton alt" href="{raiz}">Volver al inicio</a></div>
</main>
{pie(raiz)}
''' + scripts(raiz)
def retirada(cid, nom):
    raiz = '../../'
    return head(f'{nom} · ya no está en el stock · {N["nombre"]}', f'El {nom} ya no está en el stock de {N["nombre"]}.', raiz, url=SITE,
                extra=f'<meta http-equiv="refresh" content="8;url={raiz}#stock">\n') + f'''
{cabecera(raiz)}
<main id="contenido" class="pag-legal pag-retirada">
  <p class="kick">Unidad retirada</p>
  <h1>El {e(nom)} ya no está en el stock.</h1>
  <p>Esta unidad se ha retirado de la venta. Te llevamos al stock disponible en unos segundos.</p>
  <div class="fi-acc"><a class="boton" href="{raiz}#stock">Ver el stock disponible</a><a class="boton alt" href="{raiz}">Volver al inicio</a></div>
  <p class="aviso">Si buscas un coche así, <a href="{raiz}#alerta">te avisamos cuando entre uno</a>.</p>
</main>
{pie(raiz)}
''' + scripts(raiz)

# ---------- ficha de cada coche ----------
def ficha(c):
    raiz = '../../'
    f = financia(c['precio'])
    n = nombre(c); est = c['estado']
    fotos = c['fotos']
    baja = ' fetchpriority="low"'
    gal = ''.join(f'<button type="button" class="g-m" data-i="{i}" aria-label="Ver foto {i+1}: {e(t)}"><img src="{raiz}{miniatura(p)}" width="360" height="203" alt="" decoding="async"{baja if i > 5 else ""}></button>' for i, (p, t) in enumerate(fotos))
    lista = lambda xs: ''.join(f'<li>{e(x)}</li>' for x in xs)
    msg = f'Hola, me interesa el {n} {c["anio"]} ({num(c["km"])} km, {eur(c["precio"])}). ¿Sigue disponible? Ref. {c["id"]}'
    cta = {'disponible': ('Consultar esta unidad por WhatsApp', msg),
           'reservado': ('Avisadme si se libera', f'Hola, el {n} {c["anio"]} está reservado. Avisadme si se libera, por favor. Ref. {c["id"]}'),
           'vendido': ('Buscadme uno igual', f'Hola, he visto que el {n} {c["anio"]} está vendido. ¿Me buscáis uno igual? Ref. {c["id"]}')}[est]
    datos = [('Año', c['anio']), ('Kilómetros', num(c['km']) + ' km'), ('Potencia', f'{c["cv"]} CV'), ('0-100 km/h', c['acel'] + ' s'),
             ('Cambio', c['cambio']), ('Combustible', c['combustible']), ('Color', c['color']), ('Propietarios', c['propietarios'])]
    dd = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in datos)
    gjson = json.dumps([[raiz + p, t] for p, t in fotos], ensure_ascii=False)
    url = f'{SITE}stock/{c["id"]}/'
    return head(f'{n} {c["anio"]} · {eur(c["precio"])} · {N["nombre"]}', f'{n} {c["version"]}, {c["anio"]}, {num(c["km"])} km, {c["cv"]} CV. {c["garantia"]["meses"]} meses de garantía. {ESTADO[est]}.',
                raiz, fotos[0][0], url, extra=IMPORTMAP if c.get('visor') else '') + f'''
{cabecera(raiz)}
<main id="contenido" class="pag-ficha">
  <nav class="migas" aria-label="Estás en"><a href="{raiz}#stock">Stock</a><span aria-hidden="true">/</span><span>{e(n)}</span></nav>
  <div class="fi-top">
    <div class="galeria" data-fotos='{e(gjson)}'>
      <button type="button" class="g-p" data-i="0" aria-label="Ampliar la foto"><img src="{raiz}{fotos[0][0]}" width="1280" height="720" alt="{e(n)} {e(c["color"].lower())}: {e(fotos[0][1].lower())}" fetchpriority="high"><span class="estado e-{est}">{ESTADO[est]}</span><span class="g-n">{len(fotos)} fotos</span></button>
    </div>
    <div class="fi-res">
      <p class="t-marca">{e(c["marca"])}</p>
      <h1>{e(c["modelo"])}</h1>
      <p class="t-ver">{e(c["version"])} · {e(c["tipo"])} · Ref. {e(c["ref"])}</p>
      <p class="fi-desc">{e(c["descripcion"])}</p>
      <p class="fi-precio"><b>{eur(c["precio"])}</b>{f'<span>o {eur(f["cuota"], 2)}/mes con {eur(f["entrada"])} de entrada · {f["meses"]} meses · TIN {pct(N["financiacion"]["tin"])} · TAE {pct(f["tae"])}</span>' if est == 'disponible' else ''}</p>
      <p class="fi-disp e-{est}t">{e(c["disponibilidad"])}</p>
      <div class="fi-acc"><a class="boton" href="{wa(cta[1])}" target="_blank" rel="noopener">{cta[0]}</a>{'' if est == 'vendido' else '<a class="boton alt" href="#prueba">Pedir prueba privada</a>'}</div>
      <dl class="fi-datos">{dd}</dl>
    </div>
    <div class="g-mins" aria-label="Todas las fotos">{gal}</div>
  </div>
  {visor_html(c, raiz)}
  <div class="fi-cuerpo">
    <section class="fi-b" aria-labelledby="eq-t"><h2 id="eq-t">Equipamiento destacado</h2><ul class="lista">{lista(c["equipamiento"])}</ul></section>
    <section class="fi-b" aria-labelledby="hi-t"><h2 id="hi-t">Historial y propietarios</h2><ul class="lista">{lista(c["historial"] + [f'{c["propietarios"]} propietario{"s" if c["propietarios"] > 1 else ""} anterior{"es" if c["propietarios"] > 1 else ""}'])}</ul></section>
    <section class="fi-b" aria-labelledby="ga-t"><h2 id="ga-t">Garantía de {c["garantia"]["meses"]} meses</h2><p>{e(c["garantia"]["cubre"])}</p><p class="aviso">La garantía se entrega por escrito con el contrato.</p></section>
    {'' if est != 'disponible' else f'<section class="fi-b fi-fin" aria-labelledby="fi-fin-t"><h2 id="fi-fin-t">Financiación de esta unidad</h2>{bloque_fin(c["precio"])}</section>'}
    {'' if est != 'disponible' else f'<section class="fi-b fi-prueba" id="prueba" aria-labelledby="fp-t">{form_prueba(c["id"], "Prueba privada de esta unidad", "fp")}</section>'}
  </div>
</main>
<div class="visor" id="visor" hidden role="dialog" aria-modal="true" aria-label="Fotos del {e(n)}">
  <button type="button" class="v-cerrar" aria-label="Cerrar">×</button>
  <figure><img alt="" width="1280" height="720" draggable="false"></figure>
  <div class="v-barra"><button type="button" class="v-ant" aria-label="Foto anterior">‹</button><button type="button" class="v-zoom">Ampliar</button><button type="button" class="v-sig" aria-label="Foto siguiente">›</button></div>
  <p class="v-pie"><span class="v-txt"></span><span class="v-ayuda">Pellizca o toca dos veces para ampliar</span></p>
</div>
{pie(raiz)}
''' + scripts(raiz, 'ficha.js').replace('</body>', f'<script type="module" src="{raiz}visor.js?v={V}"></script>\n</body>' if c.get('visor') else '</body>')

# ---------- legales ----------
LEGAL = {
  'aviso-legal': ('Aviso legal', [
     ('Titular', f'Este sitio web pertenece a {N["razon_social"]}, con CIF {N["cif"]} y domicilio en {N["domicilio_fiscal"]}. Contacto: {N["email"]}.'),
     ('Objeto', 'La web informa sobre los vehículos que el concesionario tiene a la venta y permite pedir información, tasaciones y pruebas. Los precios y características pueden cambiar; la información vinculante es la del contrato de compraventa.'),
     ('Propiedad intelectual', 'Los textos, fotografías y diseño de la web pertenecen al titular o se usan con licencia. No se pueden copiar sin autorización.'),
     ('Responsabilidad', 'El titular revisa la información de cada ficha, pero no responde de errores tipográficos. Ante cualquier discrepancia, prevalece lo que figure en el contrato.')]),
  'privacidad': ('Política de privacidad', [
     ('Responsable', f'{N["razon_social"]} ({N["cif"]}), {N["domicilio_fiscal"]}. Contacto: {N["email"]}.'),
     ('Qué datos tratamos', 'Los que nos envías al pedir una prueba, una tasación o una alerta de stock: nombre, coche de interés y los datos del vehículo que quieras tasar. Los formularios no guardan nada en esta web: preparan un mensaje que tú envías por WhatsApp.'),
     ('Para qué', 'Para contestarte, agendar la prueba, darte la tasación y avisarte de unidades que encajen con lo que buscas.'),
     ('Base legal', 'Tu consentimiento al enviarnos el mensaje y, si compras, la ejecución del contrato.'),
     ('Cuánto tiempo', 'Mientras dure la conversación y, si hay compraventa, el plazo que marca la ley.'),
     ('Tus derechos', f'Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a {N["email"]}. También puedes reclamar ante la Agencia Española de Protección de Datos.')]),
  'cookies': ('Política de cookies', [
     ('Qué usamos', 'Esta web no usa cookies propias de publicidad ni de análisis.'),
     ('Terceros', 'El mapa de la sección «Visítanos» lo sirve Google Maps, que puede usar sus propias cookies al cargarlo. Las fuentes tipográficas se cargan desde Google Fonts.'),
     ('Cómo desactivarlas', 'Puedes bloquear o borrar las cookies desde los ajustes de tu navegador.')])}

def legal(slug, titulo, partes):
    raiz = '../../'
    cuerpo = ''.join(f'<h2>{e(a)}</h2><p>{e(b)}</p>' for a, b in partes)
    return head(f'{titulo} · {N["nombre"]}', f'{titulo} de {N["nombre"]}.', raiz, url=f'{SITE}legal/{slug}/') + f'''
{cabecera(raiz)}
<main id="contenido" class="pag-legal">
  <nav class="migas" aria-label="Estás en"><a href="{raiz}">Inicio</a><span aria-hidden="true">/</span><span>{e(titulo)}</span></nav>
  <h1>{e(titulo)}</h1>
  {cuerpo}
  <p class="act">Última actualización: {datetime.date.today().strftime("%d/%m/%Y")}</p>
</main>
{pie(raiz)}
''' + scripts(raiz)

def escribe(ruta, txt):
    p = os.path.join(BASE, ruta); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(txt)

def main():
    publico = {'negocio': {k: N[k] for k in ('nombre', 'whatsapp', 'telefono', 'financiacion')},
               'stock': [{k: c[k] for k in ('id', 'marca', 'modelo', 'anio', 'precio', 'estado')} for c in STOCK]}
    escribe('datos.js', '/* generado por build.py desde datos.json: no editar a mano */\nwindow.NOCTURNA = ' + json.dumps(publico, ensure_ascii=False) + ';\n')
    escribe('index.html', portada())
    import shutil
    for c in STOCK:
        if c.get('ficha'): escribe(f'stock/{c["id"]}/index.html', ficha(c))
        else: escribe(f'stock/{c["id"]}/index.html', sin_ficha(c))  # su antigua URL de ficha lleva a su tarjeta (nunca al 404 de GitHub)
    for cid, nom in RETIRADAS.items(): escribe(f'stock/{cid}/index.html', retirada(cid, nom))
    for slug, (t, partes) in LEGAL.items(): escribe(f'legal/{slug}/index.html', legal(slug, t, partes))
    print(f'ok: portada, {sum(1 for c in STOCK if c.get("ficha"))} fichas, {len(LEGAL)} legales')

if __name__ == '__main__':
    main()
