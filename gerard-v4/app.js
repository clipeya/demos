// app.js · Landing V5 3D (sobre la V4) (marca Burdeos Oro) de Gerard León · calco del reel DgSvGphgqiP: 12 agentes con cursor montan cada sección al entrar en pantalla.
// Qué hace: carga con anillo de agentes y contador; fondo burdeos con luz; cursores que vagan y, al entrar una sección, cogen sus bloques
// (.b) de uno en uno: vuelan a la esquina, abren la caja de selección con etiqueta «Agente · acción» y medidas, y el bloque aparece.
// Barra: Parar/Seguir, 1x/2x, Tour (recorre las secciones), Volver a montar. Sin JS: todo visible y quieto.
// V4: el montaje con los 12 punteros se ve SIEMPRE, también con movimiento reducido (Gerard tiene las animaciones de Windows apagadas
// y no veía nada). Con movimiento reducido solo se quitan el parallax de la luz y los movimientos grandes de fondo y de scroll.
// V5 (29-nov): fuera carrusel, regalos y enlaces a proyectos; 3D con three.js local (galeria.js) y túnel con los pasos.
const H = document.documentElement;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movil = matchMedia('(max-width: 820px)').matches;
const AG = [['Claude', '#B42F60'], ['Copy', '#A23C62'], ['Diseño', '#7E5C1C'], ['Móvil', '#6E2D45'], ['Motion', '#7B3A5E'], ['Revisor', '#A8303F']];
const ACC = {'Claude': 'montando', 'Copy': 'escribiendo', 'Diseño': 'colocando', 'Móvil': 'ajustando', 'Motion': 'animando', 'Revisor': 'revisando'};
const curva = t => 1 - Math.pow(1 - t, 3);
let vel = 1, parado = false;


/* ---------- Carga ---------- */
const chips = document.querySelector('.carga-chips'), anillo = document.querySelector('.anillo');
AG.forEach(([n, c], i) => {
  const li = document.createElement('li'); li.style.color = c; li.innerHTML = `<i></i><span style="color:var(--tx)">${n}</span>`; chips.appendChild(li);
  const d = document.createElement('i'); const a = i / 6 * Math.PI * 2;
  d.style.cssText = `color:${c};left:${75 + Math.cos(a) * 62 - 5.5}px;top:${75 + Math.sin(a) * 62 - 5.5}px`; anillo.appendChild(d);
});
function carga() {
  return new Promise(fin => {
    const pct = document.getElementById('pct'), pag = document.getElementById('pct-ag'), barra = document.getElementById('barra');
    const lis = [...chips.children]; const dur = 620; const t0 = performance.now();
    let listo = document.readyState === 'complete';
    addEventListener('load', () => { listo = true; }, { once: true });
    (function paso(t) {
      let p = dur ? Math.min(1, (t - t0) / dur) : 1;
      if (!listo && !document.fonts) p = Math.min(p, .83);
      const v = Math.round(curva(p) * 100); pct.textContent = v; barra.style.transform = `scaleX(${v / 100})`;
      const k = Math.round(v / 100 * 6); pag.textContent = String(k).padStart(2, '0'); lis.forEach((l, i) => l.classList.toggle('on', i < k));
      anillo.style.transform = `rotate(${(t - t0) * .06}deg)`;
      if (p < 1) requestAnimationFrame(paso); else setTimeout(() => { H.classList.add('cargado'); fin(); }, 260);
    })(t0);
  });
}

/* ---------- Cursores (V5 vuelta 2) ----------
   Gerard 29-nov: «demasiados punteros construyendo, se vuelve todo loco… que sea un poquito más suave todo, más perfecto».
   - 12 agentes en línea, pero montan como mucho 4 a la vez (3 en móvil) y se turnan (el que más rato lleva descansando).
   - Nunca encima de un título, un texto, un botón, su foto ni una pantalla: zona prohibida con el rectángulo de cada uno;
     el puntero se pone en el sitio libre más cercano y su etiqueta va hacia el margen.
   - Al acabar cada bloque, su caja se apaga y el puntero se retira a los bordes. Movimientos de 0,9-1,2 s con curva suave. */
const capaCur = document.querySelector('.cursores'), capaSel = document.querySelector('.cajas-sel');
const FLECHA = '<svg class="cur-ico" viewBox="0 0 16 20"><path d="M1 1v15.5l4.2-3.9 2.7 6.2 2.6-1.1-2.7-6.1H14z"/></svg>';
const MAX_A_LA_VEZ = movil ? 1 : 2;
const cursores = AG.map(([n, c], i) => {
  const el = document.createElement('div'); el.className = 'cur'; el.style.setProperty('--c', c);
  el.innerHTML = FLECHA + `<span class="cur-tag">${n}</span>`; capaCur.appendChild(el);
  const x = i % 2 ? innerWidth - 24 : 8, y = 90 + (i * 61) % Math.max(120, innerHeight - 200);
  return { n, c, el, x, y, tx: x, ty: y, fx: x, fy: y, t0: 0, dur: 1, libre: true, usado: i, prox: 0, tagW: 0, lado: 'der', tag: true };
});
const suaveIO = p => -(Math.cos(Math.PI * p) - 1) / 2;
function ir(o, x, y, dur) { o.fx = o.x; o.fy = o.y; o.tx = x; o.ty = y; o.t0 = performance.now(); o.dur = dur / vel; }
const PROHIBIDO = '.hf-lienzo,h1,h2,h3,p,li,.pie,.btn,.cab,.cab-cta,.con-wa,.lnk,.obra-pantalla,.retrato img,.barra,.paso,.movil-3d,.demo-rapidos,.demo-panel,.flota';
// V6: un puntero tampoco se posa encima de otro (antes 8 se amontonaban en el borde derecho del contacto, con las etiquetas pisándose)
function conOtros(o, z) { return z.concat(cursores.filter(c => c !== o && c.tx != null).map(c => { const b = huella(c, c.tx, c.ty, c.lado, c.tag); return [b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6]; })); }
function zonas(sin) {
  const z = [];
  for (const e of document.querySelectorAll(PROHIBIDO)) {
    if (e === sin) continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue;
    z.push([r.left - 8, r.top - 8, r.right + 8, r.bottom + 8]);
  }
  return z;
}
function huella(o, x, y, lado, tag) {
  const w = tag ? (o.tagW || (o.tagW = o.el.querySelector('.cur-tag').offsetWidth || 90)) : 0;
  return lado === 'izq' ? [x - w - 6, y - 2, x + 16, y + 36] : [x - 2, y - 2, x + 18 + w, y + (tag ? 36 : 22)];
}
const choca = (b, z) => z.some(r => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]);
// el sitio libre más cercano a (px, py): anillos de 22 px hacia fuera; primero con etiqueta, si no cabe, solo la flecha
function sitio(o, px, py, z, radio = 360) {
  const W = document.documentElement.clientWidth, Hh = innerHeight;
  for (const tag of [true, false]) for (let rad = 0; rad <= radio; rad += 22) {
    const n = rad ? Math.max(8, Math.round(rad / 9)) : 1;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, x = px + Math.cos(a) * rad, y = py + Math.sin(a) * rad;
      for (const lado of x > W / 2 ? ['izq', 'der'] : ['der', 'izq']) {
        const b = huella(o, x, y, lado, tag);
        if (b[0] < 4 || b[2] > W - 4 || b[1] < 64 || b[3] > Hh - 72) continue;
        if (!choca(b, z)) return { x, y, lado, tag };
      }
    }
  }
  return null;
}
function pon(o, s) { o.el.classList.remove('fuera'); o.lado = s.lado; o.tag = s.tag; o.el.classList.toggle('izq', s.lado === 'izq'); o.el.classList.toggle('calla', !s.tag); }
// a descansar: a un margen (izquierdo o derecho, el que tenga más sitio) y sin tapar nada
function retirar(o, z = zonas()) {
  if (scrollY > innerHeight * .4) { o.prox = performance.now() + 3000; o.el.classList.add('fuera'); return; }
  const W = document.documentElement.clientWidth, caja = document.querySelector('.caja').getBoundingClientRect();
  const izq = (o.usado + o.n.length) % 2 === 0, mx = izq ? Math.max(8, caja.left / 2 - 50) : Math.min(W - 24, caja.right + (W - caja.right) / 2 - 20);
  const py = 90 + Math.random() * Math.max(40, innerHeight - 220);
  const s = sitio(o, mx, py, conOtros(o, z), 260) || sitio(o, izq ? W - mx : mx, py, conOtros(o, z), 360);
  o.prox = performance.now() + 5000 + Math.random() * 4000;
  if (!s) { o.el.classList.add('fuera'); return; }  // sin sitio libre: se desvanece en vez de amontonarse
  pon(o, s); ir(o, s.x, s.y, 1200);
}
function bucle(ahora) {
  for (const o of cursores) {
    // descansando: se mece un poco en su sitio (si sigue libre)
    if (o.libre && !parado && ahora > o.prox && scrollY < innerHeight * .4) {
      const s = sitio(o, o.x + (Math.random() - .5) * 50, o.y + (Math.random() - .5) * 50, conOtros(o, zonas()), 44);
      if (s) { pon(o, s); ir(o, s.x, s.y, 2400); }
      o.prox = ahora + 5000 + Math.random() * 4000;
    }
    const p = Math.min(1, (ahora - o.t0) / o.dur), e = suaveIO(p);
    o.x = o.fx + (o.tx - o.fx) * e; o.y = o.fy + (o.ty - o.fy) * e;
    o.el.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0)`;
  }
  requestAnimationFrame(bucle);
}
// al hacer scroll, el texto pasa por debajo de los punteros quietos: los que queden encima se apartan
let tScroll = 0;
addEventListener('scroll', () => { clearTimeout(tScroll); tScroll = setTimeout(() => {
  const z = zonas(), lejos = scrollY > innerHeight * .4; for (const o of cursores) if (o.libre && (lejos || o.el.classList.contains('fuera') || choca(huella(o, o.tx, o.ty, o.lado, o.tag), z))) retirar(o, z);
}, 140); }, { passive: true });

/* ---------- Montaje de bloques ---------- */
const cola = []; const espera = ms => new Promise(r => setTimeout(r, ms / vel));
function sel(b, o) {
  const r = b.getBoundingClientRect(), y = r.top + scrollY, x = r.left + scrollX;
  const s = document.createElement('div'); s.className = 'sel';
  // la caja nunca sale del ancho de la pantalla (si sale, el móvil ensancha la vista y se descoloca todo)
  const vw = document.documentElement.clientWidth, l = Math.max(2, x - 6), wd = Math.max(0, Math.min(vw - 2, x + r.width + 6) - l);
  s.style.cssText = `left:${l}px;top:${y - 6}px;width:${wd}px;height:${r.height + 12}px`;
  if (r.left >= vw - 4) s.style.display = 'none';
  s.innerHTML = `<span class="sel-tag">${o.n} · ${ACC[o.n] || 'colocando'}</span><span class="sel-med">${Math.round(r.width)} × ${Math.round(r.height)}</span>`;
  capaSel.appendChild(s); return { s, r };
}
async function montar(b, o, soloRevisa = false) {
  o.libre = false; o.usado = performance.now();
  const r0 = b.getBoundingClientRect(), z = zonas();
  const s0 = sitio(o, r0.left - 10, r0.top - 6, z, 320) || { x: Math.max(6, r0.left - 24), y: Math.max(66, r0.top - 28), lado: 'izq', tag: false };
  pon(o, s0); ir(o, s0.x, s0.y, 1100); await espera(1000);
  let s;
  if (b._sel) { s = b._sel; b._sel = null; s.querySelector('.sel-tag').textContent = `${o.n} · ${ACC[o.n] || 'colocando'}`; }
  else { ({ s } = sel(b, o)); if (soloRevisa) s.querySelector('.sel-tag').textContent = `${o.n} · revisando`; requestAnimationFrame(() => s.classList.add('abre')); }
  await espera(650);
  if (!soloRevisa) { b.classList.add('hecho'); contar(b); }
  await espera(900);
  s.classList.add('va'); setTimeout(() => s.remove(), 900);   // la caja se apaga al acabar el bloque: no se queda nada en pantalla
  retirar(o); await espera(300);
  o.libre = true;
}
function repartir() {
  if (parado) return;
  while (cola.length) {
    if (cursores.filter(o => !o.libre).length >= MAX_A_LA_VEZ) return;
    const libres = cursores.filter(o => o.libre); if (!libres.length) return;
    const t = cola.shift(), b = t.b || t, revisa = !!t.b;
    if (!revisa && b.classList.contains('hecho')) continue;
    libres.sort((a, c) => a.usado - c.usado);   // se turnan
    const o = libres.slice(0, 5).find(x => x.n === b.dataset.ag) || libres[0];
    montar(b, o, revisa).then(repartir);
  }
}
// Sección ya montada por tiempo: dos agentes pasan a revisar el título y el primer texto, sin ocultar nada.
function repasar(sec) { [...sec.querySelectorAll('.b')].slice(0, 2).forEach(b => cola.push({ b })); repartir(); }
function todoHecho(raiz = document) {
  raiz.querySelectorAll('.b:not(.hecho)').forEach(b => { b.classList.add('hecho'); contar(b); });
  cola.length = 0;
}
function contar(b) {
  b.querySelectorAll('[data-cuenta]').forEach(el => {
    const fin = +el.dataset.cuenta; if (parado) { el.textContent = fin; return; }
    const t0 = performance.now(), d = 1100 / vel;
    (function f(t) { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(curva(p) * fin); if (p < 1) requestAnimationFrame(f); })(t0);
  });
}
function guias(sec) {
  if (movil) return;
  const r = sec.getBoundingClientRect(); const caja = sec.querySelector('.caja').getBoundingClientRect();
  [caja.left - 1, caja.right].forEach(x => {
    const g = document.createElement('i'); g.className = 'guia';
    g.style.cssText = `left:${x + scrollX}px;top:${r.top + scrollY}px;height:${Math.min(r.height, innerHeight * 1.2)}px`;
    capaSel.appendChild(g); requestAnimationFrame(() => g.classList.add('ve'));
    setTimeout(() => { g.classList.remove('ve'); setTimeout(() => g.remove(), 900); }, 2400 / vel);
  });
}
const vistas = new WeakSet();
const io = new IntersectionObserver(es => {
  for (const e of es) {
    if (!e.isIntersecting || vistas.has(e.target)) continue;
    vistas.add(e.target);
    if (parado) { todoHecho(e.target); continue; }
    guias(e.target);
    const pend = [...e.target.querySelectorAll('.b:not(.hecho)')];
    // Revisor 29-nov: bajando rápido, un titular tardaba 5 s en salir (cola de toda la página). Lo que se ve va primero y nunca espera más de 1,3 s.
    if (pend.length) {
      cola.unshift(...pend); repartir();
      const sec = e.target; setTimeout(() => sec.querySelectorAll('.b:not(.hecho)').forEach(b => { b.classList.add('hecho'); contar(b); }), 1300);
    }
    else repasar(e.target);
  }
}, { threshold: .18, rootMargin: '0px 0px -8% 0px' });

/* ---------- 3D (V5): galería circular con cámara por scroll y túnel, calco de Clipeya v4 ----------
   Sin 3D (movimiento reducido, móvil flojo, ahorro de datos, sin WebGL o < 20 fps): imágenes fijas. El montaje de punteros va SIEMPRE. */
const q3d = new URLSearchParams(location.search).get('3d');
const flojo = matchMedia('(pointer: coarse)').matches && ((navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4);
const ahorro = !!(navigator.connection && navigator.connection.saveData);
// Gerard 29-nov: el 3D va SIEMPRE (también con animaciones de Windows apagadas o equipo flojo); solo ?3d=0 o sin WebGL lo quitan.
const usar3D = q3d !== '0';
H.classList.add(usar3D ? 'con3d' : 'sin3d');
function arrancar3D() {
  if (!usar3D) return;
  import('./galeria.js?v=39').then(m => m.iniciar()).catch(() => { H.classList.remove('con3d'); H.classList.add('sin3d'); });
}

/* ---------- Túnel: los 3 pasos se encienden con el scroll ---------- */
const tunel = document.getElementById('como'), pasos = [...tunel.querySelectorAll('.paso')];
let pendPasos = false;
function pasosScroll() {
  pendPasos = false;
  const r = tunel.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .35 - r.top) / Math.max(1, r.height - innerHeight * .6)));
  const k = Math.floor(p * pasos.length * .999);
  pasos.forEach((li, i) => li.classList.toggle('on', i <= k));
}
addEventListener('scroll', () => { if (!pendPasos) { pendPasos = true; requestAnimationFrame(pasosScroll); } }, { passive: true });
pasosScroll();

/* ---------- Menú activo ---------- */
const enlaces = [...document.querySelectorAll('.menu a')];
const ioM = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) enlaces.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main .sec').forEach(s => ioM.observe(s));

/* ---------- Pantalla completa ---------- */
const pc = document.querySelector('.pcompleta');
if (!document.fullscreenEnabled) pc.hidden = true;
pc.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : H.requestFullscreen().catch(() => {}));

/* ---------- Barra de abajo ---------- */
const bParar = document.getElementById('b-parar'), bVel = document.getElementById('b-vel'), bTour = document.getElementById('b-tour'), bOtra = document.getElementById('b-otra');
bParar.addEventListener('click', () => {
  parado = !parado; bParar.textContent = parado ? 'Seguir' : 'Parar'; bParar.setAttribute('aria-pressed', parado);
  capaCur.style.opacity = parado ? '0' : '1';
  if (parado) todoHecho(); else repartir();
});
bVel.addEventListener('click', () => { vel = vel === 1 ? 2 : 1; bVel.textContent = vel + 'x'; H.style.setProperty('--vel', vel); });
let tourT = 0;
function pararTour() { clearInterval(tourT); tourT = 0; bTour.setAttribute('aria-pressed', 'false'); }
bTour.addEventListener('click', () => {
  if (tourT) return pararTour();
  bTour.setAttribute('aria-pressed', 'true');
  const secs = [...document.querySelectorAll('main .sec')];
  let i = secs.findIndex(s => s.getBoundingClientRect().bottom > innerHeight * .5);
  const sig = () => { i = (i + 1) % secs.length; secs[i].scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' }); };
  sig(); tourT = setInterval(sig, 4200 / vel);
});
['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, ev => { if (tourT && !(t === 'keydown' && ev.target === bTour)) pararTour(); }, { passive: true }));
bOtra.addEventListener('click', () => {
  if (parado) return;
  const sec = [...document.querySelectorAll('main .sec')].find(s => { const r = s.getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > innerHeight * .4; }) || document.querySelector('main .sec');
  sec.querySelectorAll('.b').forEach(b => { b.classList.remove('hecho'); });
  guias(sec); cola.unshift(...sec.querySelectorAll('.b')); repartir();
});

/* ---------- Luz: la luz del retrato y de las tarjetas sigue al ratón (solo escritorio y sin movimiento reducido) ---------- */
if (!reducido && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const ret = document.querySelector('.retrato');
  let rx = 0, ry = 0, pend = false;
  addEventListener('pointermove', ev => {
    rx = ev.clientX / innerWidth - .5; ry = ev.clientY / innerHeight - .5;
    if (pend) return; pend = true;
    requestAnimationFrame(() => { pend = false; if (ret) { ret.style.setProperty('--px', (rx * 14).toFixed(1) + 'px'); ret.style.setProperty('--py', (ry * 10).toFixed(1) + 'px'); } });
  }, { passive: true });
}
document.querySelectorAll('.con-wa').forEach(c => c.addEventListener('pointermove', ev => {
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); c.style.setProperty('--my', (ev.clientY - r.top) + 'px');
}, { passive: true }));

/* V6: la barra fija lleva fondo con desenfoque en cuanto hay scroll (los enlaces se leían mal encima del contenido) */
const marcaScroll = () => H.classList.toggle('con-scroll', scrollY > 24);
addEventListener('scroll', marcaScroll, { passive: true }); marcaScroll();

/* ---------- Arranque ---------- */
if (!H.classList.contains('monta')) {
  H.classList.add('cargado'); capaCur.remove(); arrancar3D();
  document.querySelectorAll('[data-cuenta]').forEach(el => el.textContent = el.dataset.cuenta);
} else {
  requestAnimationFrame(bucle);
  // Calco de la pareja 02 del reel: primero las cajas vacías del inicio (y el titular ya pintado), luego los agentes las llenan.
  const ini = document.getElementById('inicio');
  carga().then(async () => {
    // V6 (LCP): la foto del inicio (el elemento LCP) se revela nada más acabar la carga, sin esperar a su puntero,
    // y el 3D arranca dos fotogramas después para no competir con ese primer pintado.
    const ret = ini.querySelector('.retrato.b');
    if (ret) { ret.classList.add('hecho'); contar(ret); }
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(arrancar3D, 60)));
    cursores.forEach(o => retirar(o));
    vistas.add(ini); guias(ini);
    const bs = [...ini.querySelectorAll('.b:not(.hecho)')];
    bs.forEach((b, i) => { const ag = AG[i % 6][0]; const { s } = sel(b, { n: ag }); s.querySelector('.sel-tag').textContent = `${ag} · colocando`; b._sel = s;
      setTimeout(() => s.classList.add('abre'), i * 90); });
    await espera(900);
    cola.push(...bs); repartir();
    document.querySelectorAll('main .sec').forEach(s => io.observe(s));
    setTimeout(() => document.querySelectorAll('main .sec').forEach(s => {
      if (vistas.has(s)) return;
      s.querySelectorAll('.b:not(.hecho)').forEach(b => { b.classList.add('hecho', 'ya'); contar(b); });
    }), Math.max(0, 4000 - performance.now()));
  });
}

/* Bugs 29-nov: la barra de agentes solo en el inicio (tapaba botones y textos al bajar, sobre todo en el móvil). */
{
  const ini = document.getElementById('inicio');
  const ver = () => { const r = ini ? ini.getBoundingClientRect() : { bottom: 0 }; H.classList.toggle('barra-fuera', r.bottom < innerHeight * 0.55); };
  addEventListener('scroll', ver, { passive: true }); addEventListener('resize', ver); ver();
}

/* Bugs 29-nov (2): una etiqueta de agente nunca se queda encima de un título o texto.
   Cada 0,4 s: si la etiqueta pisa texto, se calla (se ve solo la flecha); si el agente está descansando, además se aparta. */
setInterval(() => {
  if (document.hidden) return;
  const z = zonas();
  for (const o of cursores) {
    if (o.el.classList.contains('fuera')) continue;
    const pisa = choca(huella(o, o.x, o.y, o.lado, true), z);
    if (pisa) { o.el.classList.add('calla'); if (o.libre && performance.now() - o.t0 > o.dur) retirar(o, z); }
    else if (o.tag) o.el.classList.remove('calla');
  }
}, 400);

/* V7 · Inicio con capucha: al bajar, la máscara de neón se apaga con glitch y aparece la cara (foto B). */
{
  const hf = document.querySelector('.hero-foto');
  if (hf) {
    const ini = document.getElementById('inicio');
    const lim = (v, a, b) => Math.min(b, Math.max(a, v));
    const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    let pend = false;
    const vD = hf.querySelector('.hf-d .hf-v'), vM = hf.querySelector('.hf-m .hf-v');
    const cargaV = () => { const v = innerWidth <= 820 ? vM : vD; if (v && !v.dataset.pide) { v.dataset.pide = '1'; v.addEventListener('loadeddata', () => pinta(), { once: true }); fetch(v.dataset.src).then(r => r.blob()).then(bl => { v.src = URL.createObjectURL(bl); v.load(); }).catch(() => { v.src = v.dataset.src; }); } };
    let fuera = false, tGlitch = 0, tGesto = 0, tVuelta = 0;
    const pinta = () => {
      pend = false;
      const movilHF = innerWidth <= 820;
      // en el móvil la foto va arriba y el texto sube por encima: la cara se destapa en el primer tramo, mientras se ve
      const p = lim(scrollY / Math.max(1, movilHF ? innerHeight * 0.4 : ini.offsetHeight * 0.7), 0, 1);
      // 1-dic (Gerard: «el cambio es muy brusco, no parece real el movimiento»): el gesto ya no va atado al scroll.
      // Al empezar a bajar, el neón se apaga con un glitch corto y el vídeo se reproduce SOLO, a velocidad de gesto real, hasta el final.
      // Al volver arriba del todo, el vídeo se funde y vuelve la capucha con el neón.
      const v = movilHF ? vM : vD;
      const listo = v && v.readyState >= 2 && v.duration;
      if (listo) {
        if (p > 0.05 && !fuera) {
          fuera = true; clearTimeout(tVuelta);
          H.classList.add('hf-glitch'); let n = 0;
          clearInterval(tGlitch); tGlitch = setInterval(() => {
            n++;
            hf.style.setProperty('--hf-m', (Math.random() < 0.4 ? 0.1 : Math.max(0, 1 - n / 7)).toFixed(2));
            hf.style.setProperty('--hf-gx', ((Math.random() - .5) * 16).toFixed(1) + 'px');
            hf.style.setProperty('--hf-h', (Math.random() * 40 - 20).toFixed(0) + 'deg');
            if (n >= 7) { clearInterval(tGlitch); H.classList.remove('hf-glitch'); hf.style.setProperty('--hf-m', '0'); hf.style.setProperty('--hf-gx', '0px'); hf.style.setProperty('--hf-h', '0deg'); }
          }, 60);
          try { v.currentTime = 0; } catch (e) {}
          hf.style.setProperty('--hf-v', '1');
          tGesto = setTimeout(() => { v.playbackRate = 0.85; const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.currentTime = v.duration - 0.05; }); }, 380);
        } else if (p < 0.015 && fuera) {
          fuera = false; clearTimeout(tGesto); clearInterval(tGlitch); H.classList.remove('hf-glitch');
          v.pause(); hf.style.setProperty('--hf-v', '0'); hf.style.setProperty('--hf-m', '1'); hf.style.setProperty('--hf-gx', '0px'); hf.style.setProperty('--hf-h', '0deg');
          tVuelta = setTimeout(() => { try { v.currentTime = 0; } catch (e) {} }, 500);
        }
        hf.style.setProperty('--hf-b', '0');
      } else {
        // sin vídeo (aún cargando o no se puede): fundido de la foto con capucha a la foto con cara, como antes
        const m = 1 - suave(0.03, 0.16, p), g = p > 0.02 && p < 0.2;
        hf.style.setProperty('--hf-v', '0');
        H.classList.toggle('hf-glitch', g);
        hf.style.setProperty('--hf-m', g ? (Math.random() < 0.35 ? 0.15 : m).toFixed(2) : m.toFixed(2));
        hf.style.setProperty('--hf-gx', g ? ((Math.random() - .5) * 18).toFixed(1) + 'px' : '0px');
        hf.style.setProperty('--hf-h', g ? (Math.random() * 40 - 20).toFixed(0) + 'deg' : '0deg');
        hf.style.setProperty('--hf-b', suave(0.22, 0.62, p).toFixed(3));
      }
      hf.style.setProperty('--hf-s', (1 + p * 0.06).toFixed(4));
      // la foto queda fija mientras se destapa la cara y luego se funde al entrar la siguiente sección
      const q = scrollY / Math.max(1, ini.offsetHeight);
      const o = movilHF ? 1 - suave(0.42, 0.8, scrollY / innerHeight) : 1 - suave(0.5, 0.85, q);
      hf.style.opacity = o.toFixed(3); hf.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    };
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(pinta); } }, { passive: true });
    addEventListener('resize', () => { cargaV(); pinta(); }); cargaV(); pinta();
  }
}
