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
if (quieto || !window.gsap){ raiz.classList.add('quieto'); $$('.rec-txt').forEach(p => p.classList.add('on')); }
else { arrancar(); recorrido(); }

/* recorrido: fotogramas del vídeo (vuelta entera → maletero → puertas → interior) pintados en un canvas según el scroll.
   Entre dos fotogramas se pinta un fundido proporcional al scroll, así el movimiento no va a saltos. */
function recorrido(){
  const sec = $('#recorrido'), lz = $('#rec-lienzo'), cx = lz.getContext('2d', {alpha: false}), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const ahorro = navigator.connection?.saveData;
  const dir = movil ? 'm' : 'd', total = +(movil ? sec.dataset.m : sec.dataset.d);
  const fr = new Array(total), listo = new Array(total).fill(false);
  let W = 0, H = 0, fObj = 0, fVis = 0, fPint = -1;
  const carga = i => {
    if (i < 0 || i >= total || fr[i]) return;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { listo[i] = true; if (Math.abs(i - fVis) < 2) pinta(fVis, true); };
    im.src = `rec/${dir}/${String(i).padStart(3, '0')}.webp`; fr[i] = im;
  };
  // primero los del principio; después, en segundo plano, todos (los de cerca de donde está el usuario van antes)
  const idle = window.requestIdleCallback ?? (f => setTimeout(f, 120));
  for (let i = 0; i < Math.min(24, total); i++) carga(i);
  const paso = ahorro ? 3 : 1;
  const resto = () => {
    const c = Math.round(fVis); let n = 0;
    for (let d = 0; d < total && n < 10; d++){
      for (const i of [c + d, c - d]){ if (i >= 0 && i < total && i % paso === 0 && !fr[i]){ carga(i); n++; } }
    }
    if (fr.filter(Boolean).length < Math.ceil(total / paso)) idle(resto);
  };
  idle(resto);

  function medida(){
    const r = Math.min(devicePixelRatio || 1, 2); W = lz.clientWidth; H = lz.clientHeight;
    lz.width = Math.round(W * r); lz.height = Math.round(H * r);
    cx.setTransform(r, 0, 0, r, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    pinta(fVis, true);
  }
  const antes = i => { for (let k = i; k >= 0; k--) if (listo[k]) return k; return -1; };
  const despues = i => { for (let k = i; k < total; k++) if (listo[k]) return k; return -1; };
  let caja = null;
  function encaje(im){
    // escritorio: llena la pantalla; móvil: el coche a 170 % del ancho para no recortarlo de más
    let s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    if (movil) s = Math.min(s, 1.7 * W / im.naturalWidth);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    return {x: (W - w) / 2, y: movil ? (H - h) * .4 : (H - h) / 2, w, h};
  }
  function pinta(f, forzar){
    if (!forzar && Math.abs(f - fPint) < .002) return;
    const a = antes(Math.floor(f)), b = despues(Math.ceil(f));
    if (a < 0 && b < 0) return;
    const ia = a < 0 ? b : a, ib = b < 0 ? ia : b;
    const t = ib === ia ? 0 : clamp((f - ia) / (ib - ia));
    caja = encaje(fr[ia]);
    cx.globalAlpha = 1; cx.fillStyle = '#050506'; cx.fillRect(0, 0, W, H);
    cx.drawImage(fr[ia], caja.x, caja.y, caja.w, caja.h);
    if (t > .01){ cx.globalAlpha = t; cx.drawImage(fr[ib], caja.x, caja.y, caja.w, caja.h); cx.globalAlpha = 1; }
    if (caja.y > 0){ // móvil: funde los bordes de arriba y abajo de la imagen con el fondo
      const {y, h} = caja, k = h * .28;
      let g = cx.createLinearGradient(0, y, 0, y + k); g.addColorStop(0, '#050506'); g.addColorStop(1, 'rgba(5,5,6,0)'); cx.fillStyle = g; cx.fillRect(0, y - 1, W, k + 1);
      g = cx.createLinearGradient(0, y + h - k, 0, y + h); g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(1, '#050506'); cx.fillStyle = g; cx.fillRect(0, y + h - k, W, k + 1);
    }
    fPint = f;
  }
  const avance = () => clamp((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  function bucle(){
    requestAnimationFrame(bucle);
    if (!visible) return;
    const p = avance(); if (!Number.isFinite(p)) return;
    fObj = p * (total - 1);
    fVis += (fObj - fVis) * .22; if (Math.abs(fObj - fVis) < .01) fVis = fObj;
    carga(Math.floor(fVis)); carga(Math.ceil(fVis));
    pinta(fVis);
    const pv = fVis / (total - 1);
    prog.style.transform = `scaleX(${pv.toFixed(4)})`;
    txts.forEach(x => x.el.classList.toggle('on', pv >= x.a && pv < x.b));
  }
  addEventListener('resize', medida); medida(); requestAnimationFrame(bucle);
  window.__rec = {salta(p){ scrollTo(0, sec.offsetTop + p * (sec.offsetHeight - innerHeight)); fVis = p * (total - 1); }, listos: () => listo.filter(Boolean).length + '/' + total};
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
