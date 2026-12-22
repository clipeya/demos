// app.js · scroll → escena. Nada de suavizado del scroll: la página va con el dedo; solo la cámara amortigua 70 ms.
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const raiz = document.documentElement, cv = $('#escena'), piezas = $$('.pieza'), nivel = $$('.nivel path');
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches || new URLSearchParams(location.search).has('quieto');
const WA = '34623581270';

// --- formulario: compone el mensaje y lo abre; no guarda ni envía nada por su cuenta
$('#form').addEventListener('submit', e => {
  e.preventDefault(); const q = $('#que'), v = q.value.trim(), er = $('#error');
  if (v.length < 3) { er.textContent = 'Escribe qué vendes, con dos palabras basta.'; q.setAttribute('aria-invalid', 'true'); q.focus(); return; }
  er.textContent = ''; q.removeAttribute('aria-invalid');
  const url = `https://wa.me/${WA}?text=${encodeURIComponent(`Hola Gerard, te cuento mi negocio.\nVendo: ${v}\nDónde se me va la gente: ${$('input[name=donde]:checked').value}`)}`;
  window.__enlace = url; window.open(url, '_blank', 'noopener');
});
$('#que').addEventListener('input', () => { $('#error').textContent = ''; $('#que').removeAttribute('aria-invalid'); });

// --- vídeos: se cargan y suenan solo a la vista
// corre solo el que más se ve
const ve = new Map(), ahorro = navigator.connection?.saveData;
const ov = new IntersectionObserver(l => { l.forEach(e => ve.set(e.target, e.intersectionRatio));
  const mejor = [...ve].filter(x => x[1] > .5).sort((a, b) => b[1] - a[1])[0]?.[0];
  ve.forEach((_, v) => { if (v === mejor) { if (!v.src) { v.muted = true; v.src = v.dataset.src; } if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); });
}, { threshold: [0, .3, .5, .7, .9, 1] });
// los pósters esperan a estar cerca: no compiten con la primera pantalla
const po = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { $$('video', e.target).forEach(v => { v.poster = v.dataset.poster; }); po.disconnect(); } }), { rootMargin: '900px 0px' });
po.observe($('.tira'));
if (!quieto && !ahorro) $$('video').forEach(v => { ov.observe(v); v.addEventListener('mouseenter', () => { $$('video').forEach(o => o !== v && o.pause()); if (!v.src) { v.muted = true; v.src = v.dataset.src; } v.play().catch(() => {}); }); });

// --- medidas en caché: en cada cuadro solo se lee scrollY
let vw, vh, movil, T = {}, R1, R2;
const caja = el => { const r = el.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height]; };
function medir() {
  vw = innerWidth; vh = innerHeight; movil = vw <= 860;
  for (const id of ['fuga', 'embudo', 'trabajos', 'contacto']) { const c = caja($('#' + id)); T[id] = { y: c[1], h: c[3] }; }
  R1 = caja($('#retrato')); R2 = caja($('#retrato2'));
}
let carta = -1;
function cartas(y) {
  const E = T.embudo, pos = Math.min(5.999, Math.max(0, (y - E.y) / (E.h - vh) * 6)), n = y < E.y - vh * .45 ? -1 : Math.floor(pos);
  if (n !== carta) { carta = n; piezas.forEach((p, i) => { p.classList.toggle('ya', i === n); p.classList.toggle('pasada', i < n); p.inert = i !== n; }); nivel.forEach((p, i) => p.classList.toggle('si', i <= n)); }
  return (y - E.y) / (E.h - vh) * 6;
}
if (quieto) raiz.classList.add('quieto'); else { medir(); cartas(scrollY); }
window.__listo = true; raiz.classList.add('listo');

async function arrancar() {
  let S, esc;
  try { S = await import('./escena.js'); esc = await S.crear(cv, 'datos/retrato.bin', innerWidth <= 860); }
  catch (e) { console.info('Escena fija:', e.message); raiz.classList.add('quieto'); return; }
  const { clamp, suave, mez } = S;
  // cámara: [distancia, elevación, giro, altura] por momento; el móvil se aleja más y sube la escena
  const CAM = [[17, .3, -.5, .3], [15.5, .36, -.2, 0], [10.5, .62, .25, 1.7], [9.2, .52, .95, 1.05], [8, .44, 1.65, .1], [7.2, .36, 2.35, -.85], [6.8, .28, 3.05, -1.75], [14.5, .27, 3.75, -.55]];
  const est = { t: 0, forma: 0, rect: [0, 0, 1, 1], piezas: [0, 0, 0, 0, 0], anillos: 0, oro: 0, alfa: 1, cam: {} };
  let y = scrollY, ya = y, u = 0, vivo = true, pedido = 0, rx = 0, px = 0, lentos = 0, vistos = 0, pausa = 0;
  function momento(y) { // 0 inicio · 1 fuga · 2-6 piezas · 7 completo
    if (y < T.fuga.y) return y / T.fuga.y;
    if (y < T.embudo.y) return 1 + .55 * (y - T.fuga.y) / (T.embudo.y - T.fuga.y);
    const q = (y - T.embudo.y) / (T.embudo.h - vh) * 6; return q < .45 ? 1.55 + q : Math.min(7, 2 + (q - .45) * 1.05 + Math.max(0, q - 4.6) * .3);
  }
  function cuadro(ms) {
    pedido = 0; if (!vivo) return;
    const dt = Math.min(100, ms - (u || ms)); u = ms; y = scrollY;
    const tapado = y >= T.trabajos.y && y + vh <= T.contacto.y;
    cartas(y);
    if (tapado) { ya = y; sigue(); return; }
    ya += (y - ya) * (Math.abs(y - ya) > vh * 1.5 ? 1 : 1 - Math.exp(-dt / 70)); est.t += dt / 1000;
    const fin = y + vh > T.contacto.y, pos = (ya - T.embudo.y) / (T.embudo.h - vh) * 6;
    if (fin) { const k = suave((ya + vh - T.contacto.y) / (vh * .72)); est.forma = 1 - k; est.oro = 1; est.anillos = 0; est.rect = [R2[0], R2[1] - y, R2[2], R2[3]]; for (let i = 0; i < 5; i++) est.piezas[i] = 1; }
    else { est.forma = clamp((ya / T.fuga.y - .04) / .9); est.oro = 0; est.anillos = suave((ya / T.fuga.y - .4) / .5); est.rect = [R1[0], R1[1] - ya * .3, R1[2], R1[3]]; for (let i = 0; i < 5; i++) est.piezas[i] = suave((pos - i + .05) / .62); }
    const m = fin ? 7 : clamp(momento(ya), 0, 7), i = Math.min(6, Math.floor(m)), k = suave(m - i), A = CAM[i], B = CAM[i + 1], c = est.cam, el = i => mez(A[i], B[i], k);
    rx += (px - rx) * .06; const ang = vw / vh;
    c.d = el(0) * (movil ? Math.max(1.25, .8 / ang) : Math.max(1, 1.5 / ang)); c.el = el(1); c.az = el(2) + rx * .16; c.y = el(3);
    c.ox = movil ? 0 : .38; c.oy = movil ? mez(.34, .5, clamp(m - 1)) - (m > 6 ? (m - 6) * .12 : 0) : 0;
    esc.pinta(est);
    if (dt > 0 && ++vistos > 20) { lentos = lentos * .93 + (dt > 21 ? 1 : 0) * .07; if (lentos > .45 && ms > pausa) { esc.bajar(); pausa = ms + 1500; lentos = 0; } }
    sigue();
  }
  const sigue = () => { if (!pedido && vivo) pedido = requestAnimationFrame(cuadro); };
  window.__esc = { dpr: esc.dpr, est };
  const redo = () => { medir(); esc.talla(); };
  let ancho = innerWidth, alto = innerHeight, ret = 0;
  addEventListener('resize', () => { if (innerWidth === ancho && Math.abs(innerHeight - alto) < 130 && movil) return; ancho = innerWidth; alto = innerHeight; clearTimeout(ret); ret = setTimeout(redo, 120); });
  new ResizeObserver(() => medir()).observe($('main'));
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { px = e.clientX / vw - .5; }, { passive: true });
  document.addEventListener('visibilitychange', () => { vivo = !document.hidden; u = 0; sigue(); });
  cv.addEventListener('webglcontextlost', () => { vivo = false; raiz.classList.remove('gl'); raiz.classList.add('quieto'); });
  medir(); raiz.classList.add('gl'); sigue();
}
if (!quieto) { const ir = () => setTimeout(arrancar, 30); document.readyState === 'complete' ? ir() : addEventListener('load', ir, { once: true }); }

/* 22-dic: barra opaca en cuanto se baja un poco */
(()=>{const b=document.querySelector('.barra');if(!b)return;const f=()=>b.classList.toggle('bajada',scrollY>40);addEventListener('scroll',f,{passive:true});f()})();
