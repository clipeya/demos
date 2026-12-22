/* Nocturna · demo de Clipeya (22-dic-2026). Recorrido 3D en vídeo atado al scroll + secciones animadas con GSAP. */
const N = window.NOCTURNA;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const movil = matchMedia('(max-width: 899px)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wa = msg => `https://wa.me/${N.tel}?text=${encodeURIComponent(msg)}`;

/* WhatsApp de la demo */
$$('.js-wa').forEach(a => { a.href = wa(a.dataset.msg + ' (lo he visto en la demo de Clipeya)'); a.target = '_blank'; a.rel = 'noopener'; });

/* stock */
$('#carril').innerHTML = N.stock.map(c => `
  <article class="ficha">
    <figure><img src="${c.f}" width="1920" height="1080" alt="${c.n}" loading="lazy"></figure>
    <div class="ficha-in">
      <h3>${c.n}</h3>
      <dl class="datos"><div><dt>Año</dt><dd>${c.a}</dd></div><div><dt>Km</dt><dd>${c.km}</dd></div><div><dt>CV</dt><dd>${c.cv}</dd></div><div><dt>0-100</dt><dd>${c.s}</dd></div></dl>
      <div class="precio"><b>${c.p}</b><a class="boton" href="${wa(`Hola, quiero ver el ${c.n} (lo he visto en la demo de Clipeya).`)}" target="_blank" rel="noopener">Lo quiero ver</a></div>
    </div>
  </article>`).join('');

/* calculadora de cuota (TIN de ejemplo) */
const eur = v => Math.round(v).toLocaleString('es-ES') + ' €';
function cuota(){
  const pre = +$('#pre').value, ent = Math.min(+$('#ent').value, pre), n = +$('#mes').value, r = .0699 / 12;
  const cap = Math.max(0, pre - ent), c = cap ? cap * r / (1 - Math.pow(1 + r, -n)) : 0;
  $('#o-pre').textContent = eur(pre); $('#o-ent').textContent = eur(ent); $('#o-mes').textContent = n;
  $('#cuota').textContent = eur(c);
  $$('input[type=range]').forEach(i => i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'));
}
$$('#financia input[type=range]').forEach(i => i.addEventListener('input', cuota)); cuota();
$('#tas').addEventListener('submit', e => {
  e.preventDefault(); const d = new FormData(e.target);
  open(wa(`Hola, quiero tasar mi coche: ${d.get('modelo')}, ${d.get('anio')}, ${d.get('km')} km (lo he visto en la demo de Clipeya).`), '_blank', 'noopener');
});

/* chat de ejemplo: se reproduce al llegar a la sección */
function chat(){
  const caja = $('#chat'), est = $('#estado'); let t = 0; caja.innerHTML = '';
  const pon = (fn, ms) => { t += ms; setTimeout(fn, t); };
  N.chat.forEach(m => {
    if (m.q === 'yo') pon(() => { est.textContent = 'escribiendo…'; const e = document.createElement('div'); e.className = 'escribe vis'; e.innerHTML = '<i></i><i></i><i></i>'; caja.append(e); }, 650);
    pon(() => {
      $('.escribe', caja)?.remove(); est.textContent = 'en línea';
      const d = document.createElement('div'); d.className = 'msg ' + m.q;
      d.innerHTML = (m.img ? `<img src="${m.img}" alt="" width="1920" height="1080">` : '') + m.t + (m.horas ? `<div class="horas">${m.horas.map((h, i) => `<span${i === 2 ? ' data-si' : ''}>${h}</span>`).join('')}</div>` : '');
      caja.append(d); requestAnimationFrame(() => d.classList.add('vis')); caja.scrollTop = caja.scrollHeight;
    }, m.q === 'yo' ? 900 : 1100);
  });
  pon(() => { $$('.horas [data-si]').forEach(s => s.classList.add('si')); }, 200);
  pon(() => { const tj = $('#tarj'), h = $('#hueco'); tj.classList.add('movida'); tj.querySelector('small').textContent = 'Mustang GT · Sáb 10:00'; h.append(tj); }, 600);
}
const visto = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ visto.unobserve(e.target); chat(); } }), {threshold: .35});
visto.observe($('#respuesta'));

/* cabecera sólida al salir del recorrido */
const recSec = $('#recorrido');
addEventListener('scroll', () => $('header').classList.toggle('solido', scrollY > recSec.offsetTop + recSec.offsetHeight - innerHeight * 1.1), {passive: true});

/* sin movimiento: todo quieto y visible */
// el recorrido lo mueve el propio usuario con el dedo: va siempre (también con «reducir movimiento»)
recorrido();
if (quieto || !window.gsap) raiz.classList.add('quieto');
else arrancar();

/* recorrido: vídeo de 24 fps (vuelta entera → maletero → puertas → interior) que avanza y retrocede con el scroll.
   El vídeo se baja entero a memoria (blob) para que saltar de un punto a otro sea instantáneo; la gráfica lo decodifica. */
function recorrido(){
  const sec = $('#recorrido'), v = $('#rec-video'), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const src = `rec/${movil ? 'm' : 'd'}.mp4?v=5`;
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  let listo = false, tVis = 0, dur = 55.25;
  const arranca = () => {
    dur = v.duration || dur; listo = true;
    // Safari en iPhone a veces no pinta un vídeo parado hasta que ha sonado un instante: play + pausa, sin sonido
    const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.currentTime = tVis; }).catch(() => {});
  };
  v.addEventListener('loadeddata', arranca, {once: true});
  v.addEventListener('loadedmetadata', () => { dur = v.duration || dur; listo = true; }, {once: true});
  fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); })
    .then(b => { v.src = URL.createObjectURL(b); v.load(); })
    .catch(() => { v.src = src; v.load(); });
  // iPhone en ahorro de batería no carga el vídeo hasta que se toca la pantalla: al primer toque, lo despierta
  const despierta = () => {
    if (!v.src) return;
    if (v.readyState < 2) v.load();
    const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.currentTime = tVis; }).catch(() => {});
  };
  ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(ev => addEventListener(ev, despierta, {passive: true, once: true}));
  // si en 8 s no ha cargado desde memoria, se pide directo a la red
  setTimeout(() => { if (!listo && v.src.startsWith('blob')){ v.src = src; v.load(); } }, 8000);

  const avance = () => clamp((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  function bucle(){
    requestAnimationFrame(bucle);
    if (!visible) return;
    const p = avance(); if (!Number.isFinite(p)) return;
    const objetivo = p * dur;
    tVis += (objetivo - tVis) * .2; if (Math.abs(objetivo - tVis) < .005) tVis = objetivo;
    if (listo && !v.seeking && Math.abs(v.currentTime - tVis) > .015) v.currentTime = Math.min(tVis, dur - .05);
    const pv = tVis / dur;
    prog.style.transform = `scaleX(${pv.toFixed(4)})`;
    txts.forEach(x => x.el.classList.toggle('on', pv >= x.a && pv < x.b));
  }
  requestAnimationFrame(bucle);
  window.__rec = {salta(p){ scrollTo(0, sec.offsetTop + p * (sec.offsetHeight - innerHeight)); tVis = p * dur; }, listos: () => (listo ? 'video listo ' : 'cargando ') + v.readyState + ' ' + (v.currentSrc.startsWith('blob') ? 'blob' : 'red')};
}

function arrancar(){
  gsap.registerPlugin(ScrollTrigger);
  /* profundidad: el titular va más lento que el coche */
  gsap.fromTo('.gigante', {yPercent: 14, scale: .92}, {yPercent: -10, scale: 1.04, ease: 'none', scrollTrigger: {trigger: '#fondo', start: 'top bottom', end: 'bottom top', scrub: true}});
  gsap.fromTo('.coche', {xPercent: -16, scale: .9}, {xPercent: 8, scale: 1.04, ease: 'none', scrollTrigger: {trigger: '#fondo', start: 'top bottom', end: 'bottom top', scrub: true}});
  gsap.from('.ficha-d > *', {y: 30, opacity: 0, duration: .9, ease: 'power3.out', stagger: .1, scrollTrigger: {trigger: '.ficha-d', start: 'top 85%'}});

  /* stock en horizontal mientras la sección está fija */
  const carril = $('#carril');
  gsap.to(carril, {x: () => -(carril.scrollWidth - innerWidth), ease: 'none', scrollTrigger: {trigger: '#stock', start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true}});

  /* revisado: parallax suave de las fotos y entrada de los puntos */
  $$('.rev-foto img, .rev-faro img').forEach(img => gsap.fromTo(img, {yPercent: -9}, {yPercent: 0, ease: 'none', scrollTrigger: {trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true}}));
  gsap.from('.puntos li', {y: 26, opacity: 0, duration: .8, ease: 'power3.out', stagger: .14, scrollTrigger: {trigger: '.puntos', start: 'top 80%'}});
  gsap.from(['.resp-txt > *', '.fin', '.tas'], {y: 30, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: {trigger: '#respuesta', start: 'top 75%'}});
  gsap.from('.cierre-txt > *', {y: 34, opacity: 0, duration: 1, ease: 'power3.out', stagger: .12, scrollTrigger: {trigger: '#cierre', start: 'top 60%'}});
}
