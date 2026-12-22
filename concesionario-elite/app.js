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

/* stock: filtro por precio y ficha de cada coche con sus fotos */
const precioNum = c => +c.p.replace(/\D/g, '');
let filtro = {min: 0, max: 1e9};
function pintaStock(){
  const lista = N.stock.map((c, i) => ({c, i})).filter(({c}) => precioNum(c) >= filtro.min && precioNum(c) < filtro.max);
  $('#carril').innerHTML = lista.length ? lista.map(({c, i}) => `
  <article class="ficha" data-i="${i}" tabindex="0" role="button" aria-label="Ver la ficha del ${c.n}">
    <figure><img src="${c.f}" width="1920" height="1080" alt="${c.n}" loading="lazy"></figure>
    <div class="ficha-in">
      <h3>${c.n}</h3>
      <dl class="datos"><div><dt>Año</dt><dd>${c.a}</dd></div><div><dt>Km</dt><dd>${c.km}</dd></div><div><dt>CV</dt><dd>${c.cv}</dd></div><div><dt>0-100</dt><dd>${c.s}</dd></div></dl>
      <div class="precio"><b>${c.p}</b><span class="ver">Ver ficha${(c.g || []).length > 1 ? ' y fotos' : ''}</span></div>
    </div>
  </article>`).join('') : '<p class="sin-coches">Ahora mismo no hay coches en ese precio. Escríbenos y te avisamos.</p>';
  if (window.ScrollTrigger){ gsap.set('#carril', {x: 0}); ScrollTrigger.refresh(); }
}
pintaStock();
$$('.filtro button').forEach(b => b.addEventListener('click', () => {
  $$('.filtro button').forEach(x => x.setAttribute('aria-pressed', x === b));
  filtro = {min: +b.dataset.min, max: +b.dataset.max}; pintaStock();
}));
const dlg = $('#ficha');
function abreFicha(i){
  const c = N.stock[i], fotos = c.g && c.g.length ? c.g : [c.f];
  $('#fi-n').textContent = c.n; $('#fi-p').textContent = c.p;
  $('#fi-datos').innerHTML = `<div><dt>Año</dt><dd>${c.a}</dd></div><div><dt>Km</dt><dd>${c.km}</dd></div><div><dt>CV</dt><dd>${c.cv}</dd></div><div><dt>0-100</dt><dd>${c.s}</dd></div>`;
  $('#fi-wa').href = wa(`Hola, quiero probar el ${c.n} de ${c.p} (lo he visto en la demo de Clipeya).`);
  const ver = j => { $('#fi-img').src = fotos[j]; $('#fi-img').alt = `${c.n}, foto ${j + 1} de ${fotos.length}`; $$('#fi-min button').forEach((b, k) => b.setAttribute('aria-current', k === j)); };
  $('#fi-min').innerHTML = fotos.length > 1 ? fotos.map((f, j) => `<button type="button" aria-label="Foto ${j + 1}"><img src="${f}" alt="" width="1280" height="720" loading="lazy"></button>`).join('') : '';
  $$('#fi-min button').forEach((b, j) => b.addEventListener('click', () => ver(j)));
  ver(0); dlg.showModal();
}
$('#carril').addEventListener('click', e => { const f = e.target.closest('.ficha'); if (f) abreFicha(+f.dataset.i); });
$('#carril').addEventListener('keydown', e => { const f = e.target.closest('.ficha'); if (f && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); abreFicha(+f.dataset.i); } });
$('.cerrar', dlg).addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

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
  const caja = $('#chat'), est = $('#estado'); let t = 0;
  const pon = (fn, ms) => { t += ms; setTimeout(fn, t); };
  N.chat.slice(2).forEach(m => {
    if (m.q === 'yo') pon(() => { est.textContent = 'escribiendo…'; const e = document.createElement('div'); e.className = 'escribe vis'; e.innerHTML = '<i></i><i></i><i></i>'; caja.append(e); }, 650);
    pon(() => {
      $('.escribe', caja)?.remove(); est.textContent = 'en línea';
      const d = document.createElement('div'); d.className = 'msg ' + m.q;
      d.innerHTML = msgHTML(m);
      caja.append(d); requestAnimationFrame(() => d.classList.add('vis')); caja.scrollTop = caja.scrollHeight;
    }, m.q === 'yo' ? 900 : 1100);
  });
  pon(() => { $$('.horas [data-si]').forEach(s => s.classList.add('si')); }, 200);
  pon(() => { const tj = $('#tarj'), h = $('#hueco'); tj.classList.add('movida'); tj.querySelector('small').textContent = 'Mustang GT · Sáb 10:00'; h.append(tj); }, 600);
}
function msgHTML(m){
  return (m.img ? `<img src="${m.img}" alt="" width="1920" height="1080">` : '') + m.t + (m.horas ? `<div class="horas">${m.horas.map((h, i) => `<span${i === 2 ? ' data-si' : ''}>${h}</span>`).join('')}</div>` : '');
}
// los dos primeros mensajes ya están puestos al llegar
$('#chat').innerHTML = N.chat.slice(0, 2).map(m => `<div class="msg ${m.q} vis">${msgHTML(m)}</div>`).join('');
const visto = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ visto.unobserve(e.target); chat(); } }), {threshold: .15});
visto.observe($('#respuesta'));

/* cabecera sólida al salir del recorrido */
const recSec = $('#recorrido');
addEventListener('scroll', () => $('header').classList.toggle('solido', scrollY > recSec.offsetTop + recSec.offsetHeight - innerHeight * 1.1), {passive: true});

/* sin movimiento: todo quieto y visible */
// el recorrido lo mueve el propio usuario con el dedo: va siempre (también con «reducir movimiento»)
recorrido();
if (quieto || !window.gsap) raiz.classList.add('quieto');
else arrancar();

/* móvil: el recorrido como secuencia de imágenes pintadas en un canvas (no depende de que Safari deje saltar un vídeo
   ni del ahorro de batería). Carga primero 1 de cada 8 fotogramas y después el resto; entre dos fotogramas, fundido. */
function recorridoLienzo(){
  const sec = $('#recorrido'), lz = $('#rec-lienzo'), cx = lz.getContext('2d', {alpha: false}), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const total = +sec.dataset.m;
  const fr = new Array(total), listo = new Array(total).fill(false);
  let W = 0, H = 0, fVis = 0, fPint = -1;
  const carga = i => {
    if (i < 0 || i >= total || fr[i]) return;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { listo[i] = true; if (Math.abs(i - fVis) < 9) pinta(fVis, true); };
    im.src = `rec/m/${String(i).padStart(3, '0')}.webp?v=6`; fr[i] = im;
  };
  // orden de carga: el 0, luego 1 de cada 8, luego 1 de cada 4, de cada 2 y el resto
  const orden = [];
  for (const paso of [8, 4, 2, 1]) for (let i = 0; i < total; i += paso) if (!orden.includes(i)) orden.push(i);
  let k = 0;
  const tanda = () => { for (let n = 0; n < 12 && k < orden.length; n++) carga(orden[k++]); if (k < orden.length) setTimeout(tanda, 40); };
  tanda();

  function medida(){
    const r = Math.min(devicePixelRatio || 1, 2); W = lz.clientWidth; H = lz.clientHeight;
    lz.width = Math.round(W * r); lz.height = Math.round(H * r);
    cx.setTransform(r, 0, 0, r, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    pinta(fVis, true);
  }
  const antes = i => { for (let j = i; j >= 0; j--) if (listo[j]) return j; return -1; };
  const despues = i => { for (let j = i; j < total; j++) if (listo[j]) return j; return -1; };
  function pinta(f, forzar){
    if (!forzar && Math.abs(f - fPint) < .002) return;
    const a = antes(Math.floor(f)), b = despues(Math.ceil(f));
    if (a < 0 && b < 0) return;
    const ia = a < 0 ? b : a, ib = b < 0 ? ia : b;
    const t = ib === ia ? 0 : clamp((f - ia) / (ib - ia));
    const im = fr[ia];
    // el coche a 170 % del ancho y en la parte de arriba: el texto queda debajo, sin taparlo
    const s = 1.7 * W / im.naturalWidth, w = im.naturalWidth * s, h = im.naturalHeight * s;
    const x = (W - w) / 2, y = Math.max(0, H * .3 - h / 2);
    cx.globalAlpha = 1; cx.fillStyle = '#050506'; cx.fillRect(0, 0, W, H);
    cx.drawImage(im, x, y, w, h);
    if (t > .01){ cx.globalAlpha = t; cx.drawImage(fr[ib], x, y, w, h); cx.globalAlpha = 1; }
    const kf = h * .22; // funde arriba y abajo de la imagen con el fondo
    let g = cx.createLinearGradient(0, y, 0, y + kf); g.addColorStop(0, '#050506'); g.addColorStop(1, 'rgba(5,5,6,0)'); cx.fillStyle = g; cx.fillRect(0, y - 1, W, kf + 1);
    g = cx.createLinearGradient(0, y + h - kf, 0, y + h); g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(1, '#050506'); cx.fillStyle = g; cx.fillRect(0, y + h - kf, W, kf + 1);
    fPint = f;
  }
  const avance = () => clamp((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  function bucle(){
    requestAnimationFrame(bucle);
    if (!visible) return;
    const p = avance(); if (!Number.isFinite(p)) return;
    const obj = p * (total - 1);
    fVis += (obj - fVis) * .25; if (Math.abs(obj - fVis) < .01) fVis = obj;
    pinta(fVis);
    const pv = fVis / (total - 1);
    prog.style.transform = `scaleX(${pv.toFixed(4)})`;
    txts.forEach(x => x.el.classList.toggle('on', pv >= x.a && pv < x.b));
  }
  addEventListener('resize', medida); medida(); requestAnimationFrame(bucle);
  window.__rec = {salta(p){ scrollTo(0, sec.offsetTop + p * (sec.offsetHeight - innerHeight)); fVis = p * (total - 1); }, listos: () => 'lienzo ' + listo.filter(Boolean).length + '/' + total};
}

/* recorrido: vídeo de 24 fps (vuelta entera → maletero → puertas → interior) que avanza y retrocede con el scroll.
   El vídeo se baja entero a memoria (blob) para que saltar de un punto a otro sea instantáneo; la gráfica lo decodifica. */
function recorrido(){
  if (movil) return recorridoLienzo();
  const sec = $('#recorrido'), v = $('#rec-video'), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const src = `rec/${movil ? 'm' : 'd'}.mp4?v=6`;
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
  gsap.to(carril, {x: () => Math.min(0, -(carril.scrollWidth - innerWidth)), ease: 'none', scrollTrigger: {trigger: '#stock', start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true}});

  /* revisado: parallax suave de las fotos y entrada de los puntos */
  $$('.rev-foto img, .rev-faro img').forEach(img => gsap.fromTo(img, {yPercent: -9}, {yPercent: 0, ease: 'none', scrollTrigger: {trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true}}));
  gsap.from('.puntos li', {y: 26, opacity: 0, duration: .8, ease: 'power3.out', stagger: .14, scrollTrigger: {trigger: '.puntos', start: 'top 80%'}});
  gsap.from(['.resp-txt > *', '.fin', '.tas'], {y: 30, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: {trigger: '#respuesta', start: 'top 75%'}});
  gsap.from('.cierre-txt > *', {y: 34, opacity: 0, duration: 1, ease: 'power3.out', stagger: .12, scrollTrigger: {trigger: '#cierre', start: 'top 60%'}});
}
