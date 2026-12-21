/* Muestra de concesionario premium · Clipeya. Todo lo que va a WhatsApp sale con el texto ya escrito. */
(() => {
  'use strict';
  // EJEMPLO: número de WhatsApp del concesionario. Vacío = WhatsApp pregunta a quién enviarlo.
  const WA = '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TIN = 0.0799; // EJEMPLO: TIN de muestra
  const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const eur = (n) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';
  const num = (n) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(n));
  const cuota = (p, n) => { const r = TIN / 12; return p * r / (1 - Math.pow(1 + r, -n)); };
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // EJEMPLO: stock de muestra con precios de mercado español de ocasión (orientativos). Fotos de banco libre.
  const STOCK = [
    { id: 'p911', f: 'porsche', marca: 'Porsche', modelo: '911 Turbo', ver: 'Coupé PDK · generación 997.2', anio: 2010, km: 78400, cv: 500, cambio: 'PDK', precio: 96900, img: 'img/c1.webp', alt: 'Porsche 911 Turbo blanco de noche' },
    { id: 'm4', f: 'de', marca: 'BMW', modelo: 'M4 Competition', ver: 'Coupé · generación G82', anio: 2021, km: 33900, cv: 510, cambio: 'Auto', precio: 76900, img: 'img/c5.webp', alt: 'BMW M4 blanco de noche' },
    { id: 'rs6', f: 'de', marca: 'Audi', modelo: 'RS 6 Avant', ver: 'quattro · tiptronic · generación C8', anio: 2020, km: 68400, cv: 600, cambio: 'Auto', precio: 94900, img: 'img/c6.webp', alt: 'Audi RS 6 Avant negro' },
    { id: 'must', f: 'usa', marca: 'Ford', modelo: 'Mustang GT 5.0 V8', ver: 'Fastback · manual 6 velocidades', anio: 2017, km: 48200, cv: 421, cambio: 'Manual', precio: 36900, img: 'img/c3.webp', alt: 'Ford Mustang negro visto desde atrás' },
    { id: 'cama', f: 'usa', marca: 'Chevrolet', modelo: 'Camaro SS 6.2 V8', ver: 'Coupé · automático 8 velocidades', anio: 2018, km: 52300, cv: 453, cambio: 'Auto', precio: 44500, img: 'img/c4.webp', alt: 'Chevrolet Camaro azul al atardecer' },
    { id: 'cay', f: 'porsche', marca: 'Porsche', modelo: 'Cayman S', ver: 'PDK · generación 987.2', anio: 2011, km: 89600, cv: 320, cambio: 'PDK', precio: 34900, img: 'img/c2.webp', alt: 'Porsche Cayman negro a contraluz' },
  ];
  const nombre = (c) => `${c.marca} ${c.modelo}`;

  // Tarjetas
  const rej = $('#rejilla');
  rej.innerHTML = STOCK.map((c, i) => {
    const desde = cuota(c.precio * 0.8, 84);
    return `<article class="coche" data-f="${c.f}" id="c-${c.id}">
      <div class="coche-img"><img src="${c.img}" width="900" height="600" alt="${c.alt} de ejemplo" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async"><span class="etq">${c.anio}</span></div>
      <div class="coche-cuerpo">
        <h3>${nombre(c)}<small>${c.ver}</small></h3>
        <dl class="specs"><div><dt>Año</dt><dd>${c.anio}</dd></div><div><dt>Km</dt><dd>${num(c.km)}</dd></div><div><dt>Potencia</dt><dd>${c.cv} CV</dd></div><div><dt>Cambio</dt><dd>${c.cambio}</dd></div></dl>
        <div class="precio-fila"><span class="precio">${eur(c.precio)}</span><span class="desde">o desde<br><b>${eur(desde)}/mes</b></span></div>
        <div class="coche-btns">
          <a class="btn btn-ghost" href="${wa(`Hola, quiero ver el ${nombre(c)} de ${c.anio} (${num(c.km)} km, ${eur(c.precio)}). ¿Cuándo puedo pasar?`)}" target="_blank" rel="noopener">Lo quiero ver</a>
          <a class="btn btn-acc" href="#prueba" data-coche="${c.id}">Reservar prueba</a>
        </div>
      </div></article>`;
  }).join('');

  // Filtros
  $$('.filtros .chip').forEach((b) => b.addEventListener('click', () => {
    $$('.filtros .chip').forEach((x) => { x.classList.toggle('is', x === b); x.setAttribute('aria-pressed', x === b); });
    const f = b.dataset.f;
    const vis = [];
    $$('.coche').forEach((el) => { const ok = f === 'todos' || el.dataset.f === f; el.hidden = !ok; if (ok) vis.push(el); });
    if (window.gsap && !reduce) gsap.fromTo(vis, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, stagger: .06, ease: 'power3.out' });
  }));

  // Enlaces de WhatsApp con mensaje
  $$('.js-wa[data-msg]').forEach((a) => { a.href = wa(a.dataset.msg); });

  // Calculadora
  const cP = $('#c-precio'), cE = $('#c-entrada');
  let meses = 84, mostrado = 0;
  const oC = $('#o-cuota');
  const pinta = (v) => { oC.textContent = num(v); };
  const calc = (anim = true) => {
    const p = +cP.value, e = +cE.value, fin = p * (1 - e / 100), q = cuota(fin, meses);
    $('#o-precio').textContent = eur(p);
    $('#o-entrada').textContent = `${e} % · ${eur(p * e / 100)}`;
    $('#o-fin').textContent = eur(fin);
    $('#o-meses').textContent = meses;
    cP.style.setProperty('--p', ((p - cP.min) / (cP.max - cP.min) * 100) + '%');
    cE.style.setProperty('--p', (e / cE.max * 100) + '%');
    $('#calc-wa').href = wa(`Hola, me interesa financiar un coche de ${eur(p)} con ${e} % de entrada a ${meses} meses. En vuestra web me sale unos ${eur(q)}/mes. ¿Me lo estudiáis?`);
    if (window.gsap && anim && !reduce) { const o = { v: mostrado }; gsap.to(o, { v: q, duration: .5, ease: 'power2.out', onUpdate: () => pinta(o.v) }); }
    else pinta(q);
    mostrado = q;
  };
  cP.addEventListener('input', () => calc());
  cE.addEventListener('input', () => calc());
  $$('#plazos .chip').forEach((b) => b.addEventListener('click', () => { meses = +b.dataset.m; $$('#plazos .chip').forEach((x) => x.classList.toggle('is', x === b)); calc(); }));

  // Reserva de prueba
  const sel = $('#cita-coche');
  sel.innerHTML = STOCK.map((c) => `<option value="${c.id}">${nombre(c)} · ${c.anio}</option>`).join('') + '<option value="otro">Otro coche / aún no lo sé</option>';
  const dia = $('#cita-dia');
  const hoy = new Date(); hoy.setDate(hoy.getDate() + 1);
  dia.min = hoy.toISOString().slice(0, 10); dia.value = dia.min;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-coche]');
    if (!a) return;
    sel.value = a.dataset.coche;
    const c = STOCK.find((x) => x.id === a.dataset.coche);
    if (c) { cP.value = c.precio; calc(false); }
  });

  const valida = (cont) => {
    let ok = true;
    $$('input,select', cont).forEach((i) => {
      if (i.type === 'radio') return;
      const v = i.checkValidity();
      (i.closest('.campo') || i.closest('.check'))?.classList.toggle('err', !v);
      if (!v && ok) { i.focus(); ok = false; }
    });
    const radios = $$('input[type=radio]', cont);
    if (radios.length && !radios.some((r) => r.checked)) { radios[0].closest('.campo').classList.add('err'); if (ok) radios[0].focus(); ok = false; }
    else if (radios.length) radios[0].closest('.campo').classList.remove('err');
    return ok;
  };
  const abre = (url) => { const w = window.open(url, '_blank', 'noopener'); return w; };

  $('#cita').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target; if (!valida(f)) return;
    const c = STOCK.find((x) => x.id === f.coche.value);
    const d = new Date(f.dia.value + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    abre(wa(`Hola, soy ${f.nombre.value}. Quiero reservar una prueba del ${c ? nombre(c) + ' (' + c.anio + ')' : 'coche que me aconsejéis'} el ${d} por la ${f.franja.value.toLowerCase()}. Mi teléfono: ${f.tel.value}.`));
    $('#cita-ok').hidden = false;
  });

  // Tasación en 3 pasos
  const T = $('#tasa');
  let paso = 1;
  const ir = (n) => {
    paso = n;
    $$('.paso', T).forEach((p) => p.classList.toggle('is', +p.dataset.p === n));
    $$('.pasos-barra li', T).forEach((l, i) => { l.classList.toggle('is', i + 1 === n); l.classList.toggle('ok', i + 1 < n); });
    const act = $(`.paso[data-p="${n}"]`, T);
    if (window.gsap && !reduce) gsap.fromTo(act, { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: .55, ease: 'power3.out' });
    $('input', act)?.focus({ preventScroll: true });
  };
  $$('.js-sig', T).forEach((b) => b.addEventListener('click', () => { if (valida(b.closest('.paso'))) ir(paso + 1); }));
  $$('.js-ant', T).forEach((b) => b.addEventListener('click', () => ir(paso - 1)));
  T.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!valida($('.paso[data-p="3"]', T))) return;
    const f = T.elements;
    const txt = `Hola, soy ${f.nombre.value}. Quiero tasar mi coche: ${f.modelo.value} de ${f.anio.value}${f.matricula.value ? ' (matrícula ' + f.matricula.value + ')' : ''}, ${num(+f.km.value.replace(/\D/g, ''))} km, estado ${f.estado.value.toLowerCase()}${f.libro.checked ? ', libro de mantenimiento al día' : ''}. Mi teléfono: ${f.tel.value}.`;
    $('.js-wa-tasa').href = wa(txt);
    abre(wa(txt));
    ir(4);
  });

  // Panel para el concesionario
  const dlg = $('#panel-dealer');
  $('#muestra-chip').addEventListener('click', () => dlg.showModal());
  $('#panel-cerrar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // Nav sólida y barra móvil
  const nav = $('#nav'), barra = $('.barra-movil'), chip = $('#muestra-chip');
  const alScroll = () => { const y = scrollY; nav.classList.toggle('solid', y > 40); barra.classList.toggle('on', y > innerHeight * .7); chip.classList.toggle('on', y > innerHeight * .7); };
  addEventListener('scroll', alScroll, { passive: true }); alScroll();

  // Vídeo del hero: se carga después de pintar el póster; sin vídeo si el usuario pide menos movimiento o ahorro de datos
  const v = $('.hero-video');
  const ahorro = navigator.connection && navigator.connection.saveData;
  if (!reduce && !ahorro) {
    const movil = matchMedia('(max-width: 760px)').matches;
    const arranca = () => {
      v.muted = true; v.poster = movil ? 'img/poster_movil.webp' : 'img/poster.webp';
      v.src = movil ? v.dataset.srcMovil : v.dataset.src; v.preload = 'auto';
      v.addEventListener('playing', () => v.classList.add('on'), { once: true });
      v.play().catch(() => {});
    };
    if (document.readyState === 'complete') setTimeout(arranca, 300); else addEventListener('load', () => setTimeout(arranca, 300));
  }

  calc(false);

  // Movimiento (GSAP). Con «reducir movimiento» no se anima nada y todo se ve.
  const anima = () => {
    if (!window.gsap || reduce) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from('.hero-poster', { scale: 1.08, duration: 2.4, ease: 'power2.out' }, 0)
        .from('.hero .kicker', { opacity: 0, y: 14, duration: .9 }, .15)
        .from('h1 .ln > span', { yPercent: 110, duration: 1.15, stagger: .09 }, .25)
        .from('.hero-sub', { opacity: 0, y: 18, duration: .9 }, .7)
        .from('.hero .hero-cta', { opacity: 0, y: 18, duration: .9 }, .82)
        .from('.hero-datos li', { opacity: 0, y: 12, duration: .8, stagger: .07 }, .95);

      gsap.utils.toArray('.sec .cab').forEach((c) => {
        gsap.from(c.children, { opacity: 0, y: 28, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 82%', once: true } });
      });
      gsap.from('.coche', { opacity: 0, y: 40, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '#rejilla', start: 'top 80%', once: true } });
      gsap.from('.fila', { opacity: 0, y: 16, duration: .7, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: '.tabla', start: 'top 80%', once: true } });
      gsap.from('.calc, .pasos, .cita', { opacity: 0, y: 30, duration: 1, ease: 'power3.out', stagger: .1, scrollTrigger: { trigger: '#cuota', start: 'top 70%', once: true } });
      gsap.fromTo('.gar-img img', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.garantia', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from('.gar-lista li', { opacity: 0, x: -16, duration: .8, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.gar-lista', start: 'top 80%', once: true } });
      gsap.from('.resena', { opacity: 0, y: 30, duration: .9, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.res-rejilla', start: 'top 82%', once: true } });
      gsap.from('.final h2', { opacity: 0, y: 40, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.final', start: 'top 75%', once: true } });
    });
  };
  if (window.gsap) anima(); else addEventListener('load', anima);
})();
