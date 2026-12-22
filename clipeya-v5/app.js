(() => {
  const C = window.CONFIG || {}, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const WA = (C.WA || '34600235411').replace(/\D/g, ''), wa = t => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
  const HOLA = 'Hola, quiero agendar el Meet de 15 minutos con Clipeya.';
  $$('[data-meet]').forEach(a => { a.href = C.MEET || wa(HOLA); });
  const f = $('#qform');
  f.addEventListener('submit', e => { e.preventDefault(); window.open(C.MEET || wa(HOLA + ' Negocio: ' + f.q1.value + '. Anuncios: ' + f.q2.value + '.'), '_blank', 'noopener'); });
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, movil = matchMedia('(max-width:899px)');

  // ¿Qué tienes? -> el formulario ya sabe la respuesta
  $$('.fila').forEach(b => b.addEventListener('click', () => { f.q1.value = b.dataset.neg; $('#agendar').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); f.q2.focus({ preventScroll: true }); }));

  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('in')));
  $$('.hero h1 .ln>span').forEach((s, i) => { s.style.transitionDelay = i * .08 + 's'; });

  // Vídeos: se cargan y corren solo cuando se ven. Con movimiento reducido o ahorro de datos, se queda la imagen
  const ahorro = navigator.connection && navigator.connection.saveData;
  $$('.obra video').forEach(v => { v.muted = true; if (v.dataset.m && matchMedia('(max-width:560px)').matches) { v.poster = 'img/' + v.dataset.m + '.webp'; v.dataset.src = 'vid/' + v.dataset.m + '.mp4'; } });
  // 22-dic: las fotos se piden al cargar la página, para que ningún hueco salga vacío al bajar
  addEventListener('load', () => $$('.obra video').forEach(v => { new Image().src = v.poster; }));
  if (!quieto && !ahorro) {
    // Corre solo el que más se ve: la página va suelta y la vista sabe adónde ir
    const ve = new Map(), tope = 1;
    const io = new IntersectionObserver(es => { es.forEach(e => ve.set(e.target, e.intersectionRatio));
      const orden = [...ve].filter(x => x[1] > .45).sort((a, b) => b[1] - a[1]).slice(0, tope).map(x => x[0]);
      ve.forEach((_, v) => { if (orden.includes(v)) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); });
    }, { threshold: [0, .25, .45, .7, .95] });
    $$('.obra video').forEach(v => io.observe(v));
  }

  // El sistema: bajar enciende cada pieza (ordenador) o deslizar llena el hilo (móvil)
  const sys = $('.sys'), pzs = $$('.pz'), carril = $('#pzs'), hilo = $('#hilo'); let activa = -1, pend = false;
  const poner = (i, p) => { hilo.style.setProperty('--p', p.toFixed(3)); if (i === activa) return; activa = i; pzs.forEach((e, k) => { e.classList.toggle('on', k <= i); e.classList.toggle('ya', k === i); }); };
  const mirar = () => { pend = false;
    if (movil.matches) { const m = carril.scrollWidth - carril.clientWidth, p = m > 0 ? carril.scrollLeft / m : 0; poner(Math.round(p * 5), .12 + .88 * p); return; }
    const r = sys.getBoundingClientRect(), m = r.height - innerHeight; if (quieto || m < 200) return;
    const p = Math.min(1, Math.max(0, -r.top / m)); poner(Math.min(5, Math.floor(p * 6)), Math.min(1, p * 1.08)); };
  const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(mirar); } };
  addEventListener('scroll', pedir, { passive: true }); carril.addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir);
  mirar();

  // Panel del hero
  const cols = $$('#board .col'), src = ['Anuncio', 'Reel', 'Web', 'Instagram']; let n = 0;
  const ficha = () => { const d = document.createElement('div'); d.className = 'card'; const s = src[n++ % 4];
    d.innerHTML = '<div class="who"><span class="av"></span><span class="bar' + (n % 2 ? '' : ' s') + '"></span></div><div class="meta"><span class="chip' + (s === 'Reel' ? ' l' : '') + '">' + s + '</span></div>'; return d; };
  [2, 2, 1].forEach((c, i) => { while (c--) cols[i].appendChild(ficha()); });
  const cuenta = () => cols.forEach(c => { c.querySelector('h4 span').textContent = c.querySelectorAll('.card').length; });
  const etapas = $$('#route .stage'), ruta = $('#route'), kp = $$('.kpi strong'), curva = 'cubic-bezier(.22,1,.36,1)';
  const sube = i => { kp[i].textContent = +kp[i].textContent + 1; kp[i].classList.remove('bump'); void kp[i].offsetWidth; kp[i].classList.add('bump'); };
  const etapa = s => { etapas.forEach((e, i) => { e.classList.toggle('on', i <= s); e.classList.toggle('now', i === s); }); ruta.style.setProperty('--p', s / 4); };
  const mueve = (c, a) => { const x = c.getBoundingClientRect(); a.insertBefore(c, a.querySelector('.card')); const y = c.getBoundingClientRect(); c.animate([{ transform: `translate(${x.left - y.left}px,${x.top - y.top}px)` }, { transform: 'none' }], { duration: 900, easing: curva }); };
  const ult = c => { const l = c.querySelectorAll('.card'); return l[l.length - 1]; };
  let paso = 0, anda = !quieto, visto = true, t;
  const tic = () => { const k = paso++ % 4;
    if (k === 0) { const c = ficha(); cols[0].insertBefore(c, cols[0].querySelector('.card')); c.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: curva }); sube(0); etapa(1); }
    if (k === 1) { mueve(ult(cols[0]), cols[1]); sube(1); etapa(2); }
    if (k === 2) { mueve(ult(cols[1]), cols[2]); sube(2); etapa(3); }
    if (k === 3) { const x = ult(cols[2]); x.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 500 }).onfinish = () => { x.remove(); cuenta(); }; if (paso % 8 === 0) sube(3); etapa(4); }
    cuenta(); };
  etapa(quieto ? 4 : 0); cuenta();
  const corre = () => { clearInterval(t); if (anda && visto && !document.hidden) t = setInterval(tic, 1900); };
  new IntersectionObserver(e => { visto = e[0].isIntersecting; corre(); }).observe($('#app')); document.addEventListener('visibilitychange', corre);
  const pb = $('#pause'); if (quieto) pb.hidden = true;
  pb.addEventListener('click', () => { anda = !anda; pb.setAttribute('aria-pressed', String(!anda)); pb.setAttribute('aria-label', anda ? 'Pausar la animación del panel' : 'Reanudar la animación del panel'); corre(); });
})();
