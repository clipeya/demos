/* Nocturna · demo de Clipeya (21-dic-2026). Escena 3D atada al scroll + secciones animadas con GSAP. */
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

/* cabecera sólida al salir del cine */
const cine = $('#cine');
addEventListener('scroll', () => $('header').classList.toggle('solido', scrollY > cine.offsetHeight - innerHeight * .6), {passive: true});

/* sin movimiento: todo quieto y visible */
if (quieto || !window.gsap){ raiz.classList.add('quieto'); $$('.panel, .rec-txt').forEach(p => p.classList.add('on')); }
else { arrancar(); recorrido(); }

/* recorrido: fotogramas del vídeo (frente → lateral → puerta → interior) pintados en un canvas según el scroll */
function recorrido(){
  const sec = $('#recorrido'), lz = $('#rec-lienzo'), cx = lz.getContext('2d'), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const ahorro = navigator.connection?.saveData;
  const dir = movil ? 'm' : 'd', total = movil ? 64 : 117;
  const fr = new Array(total), listo = new Array(total).fill(false);
  const carga = i => { if (fr[i]) return; const im = new Image(); im.decoding = 'async'; im.onload = () => { listo[i] = true; if (i === actual) pinta(i); }; im.src = `rec/${dir}/${String(i).padStart(3, '0')}.webp`; fr[i] = im; };
  const idle = window.requestIdleCallback ?? (f => setTimeout(f, 200));
  if (ahorro){ for (let i = 0; i < total; i += 4) carga(i); }
  else {
    for (let i = 0; i < Math.min(20, total); i++) carga(i);
    let k = 20; const resto = () => { for (let n = 0; n < 8 && k < total; n++) carga(k++); if (k < total) idle(resto); };
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting){ o.disconnect(); idle(resto); } }, {rootMargin: '150% 0px'}).observe(sec);
  }
  let W = 0, H = 0, actual = 0, pObj = 0, pVis = 0;
  function medida(){
    const r = Math.min(devicePixelRatio || 1, 2); W = lz.clientWidth; H = lz.clientHeight;
    lz.width = Math.round(W * r); lz.height = Math.round(H * r); cx.setTransform(r, 0, 0, r, 0, 0); pinta(actual);
  }
  function cercano(i){ for (let d = 0; d < total; d++){ if (listo[i - d]) return i - d; if (listo[i + d]) return i + d; } return -1; }
  function pinta(i){
    const j = cercano(i); if (j < 0) return; const im = fr[j];
    // escritorio: llena la pantalla; móvil: el coche a 170 % del ancho para no recortarlo de más
    let s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    if (movil) s = Math.min(s, 1.7 * W / im.naturalWidth);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    cx.fillStyle = '#050506'; cx.fillRect(0, 0, W, H);
    const y = movil ? (H - h) * .4 : (H - h) / 2;
    cx.drawImage(im, (W - w) / 2, y, w, h);
    if (y > 0){ // móvil: funde los bordes de arriba y abajo de la imagen con el fondo
      const f = h * .28;
      let g = cx.createLinearGradient(0, y, 0, y + f); g.addColorStop(0, '#050506'); g.addColorStop(1, 'rgba(5,5,6,0)'); cx.fillStyle = g; cx.fillRect(0, y - 1, W, f + 1);
      g = cx.createLinearGradient(0, y + h - f, 0, y + h); g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(1, '#050506'); cx.fillStyle = g; cx.fillRect(0, y + h - f, W, f + 1);
    }
  }
  const avance = () => clamp((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
  let visible = false;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  function bucle(){
    requestAnimationFrame(bucle);
    if (!visible) return;
    pObj = avance(); if (!Number.isFinite(pObj)) return; if (!Number.isFinite(pVis)) pVis = pObj;
    pVis += (pObj - pVis) * .16; if (Math.abs(pObj - pVis) < 1e-4) pVis = pObj;
    const i = Math.round(pVis * (total - 1));
    if (i !== actual){ actual = i; carga(i); pinta(i); }
    prog.style.transform = `scaleX(${pVis.toFixed(4)})`;
    txts.forEach(x => x.el.classList.toggle('on', pVis >= x.a && pVis < x.b));
  }
  addEventListener('resize', medida); medida(); requestAnimationFrame(bucle);
  window.__rec = {salta(p){ scrollTo(0, sec.offsetTop + p * (sec.offsetHeight - innerHeight)); }};
}

function arrancar(){
  gsap.registerPlugin(ScrollTrigger);
  const paneles = $$('.panel').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  let pObj = 0, pVis = 0;
  const progreso = () => clamp(scrollY / (cine.offsetHeight - innerHeight));
  function paneles_(p){
    paneles.forEach(x => x.el.classList.toggle('on', p >= x.a && p < x.b));
    raiz.classList.toggle('lado-der', paneles.some(x => x.el.classList.contains('der') && p >= x.a && p < x.b));
    raiz.classList.toggle('fin-cine', p >= .999);
    $('#iris').style.opacity = clamp((p - .9) / .1);
  }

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

  /* cine con fotos: cada plano entra con un acercamiento lento atado al scroll y se funde con el siguiente */
  const planos = $$('.plano').map(el => ({el, i: +el.dataset.p, e: el.dataset.e === undefined ? -1 : +el.dataset.e, w: (el.dataset.e === undefined || el.dataset.e === '0') ? 1 : 0}));
  const TRAMOS = [[0, .25], [.25, .5], [.5, .76], [.76, 1]], F = .05;
  let estilo = 0, activo = 0;
  const bar = $('#barrido');
  const barre = () => { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; };
  $$('.colores button').forEach(b => b.addEventListener('click', () => {
    $$('.colores button').forEach(x => x.setAttribute('aria-checked', x === b)); estilo = +b.dataset.e; barre();
  }));
  const suave = t => t * t * (3 - 2 * t);
  function pintaCine(p, seg){
    const intro = suave(clamp(seg / 2.4));
    planos.forEach(x => {
      const [a, b] = TRAMOS[x.i];
      let o = clamp((p - (a - F)) / (2 * F)) * clamp((b + F - p) / (2 * F));
      if (x.i === 0) o = clamp((b + F - p) / (2 * F));
      if (x.i === 3) o = clamp((p - (a - F)) / (2 * F));
      if (x.e >= 0){ x.w += ((x.e === estilo ? 1 : 0) - x.w) * .12; o *= x.w; }
      const t = clamp((p - a) / (b - a));
      let k = x.i === 1 ? 1.28 - .22 * suave(t) : 1.02 + .1 * t;
      if (x.i === 0) k = 1.1 - .08 * intro + .1 * t;
      const dx = x.i === 2 ? -2 + 4 * t : 0;
      x.el.style.opacity = o.toFixed(3);
      x.el.style.transform = `translate3d(${dx}%,0,0) scale(${k.toFixed(4)})`;
    });
    const ahora = TRAMOS.findIndex(([a, b]) => p >= a && p < b);
    if (ahora >= 0 && ahora !== activo){ activo = ahora; barre(); }
  }
  window.__noct = {salta(p){ scrollTo(0, p * (cine.offsetHeight - innerHeight)); pObj = pVis = p; paneles_(p); pintaCine(p, 9); }};

  const t0 = performance.now();
  function bucle(t){
    requestAnimationFrame(bucle);
    pObj = progreso(); pVis += (pObj - pVis) * .1; if (Math.abs(pObj - pVis) < 1e-4) pVis = pObj;
    paneles_(pVis);
    if (pVis < .999) pintaCine(pVis, (t - t0) / 1000);
  }
  requestAnimationFrame(bucle);
}

