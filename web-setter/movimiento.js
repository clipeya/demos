// movimiento.js · capa de movimiento con GSAP 3.13 + ScrollTrigger (versiones exactas en index.html).
// Qué hace: 1) el titular entra una vez al cargar, palabra a palabra; 2) los h2 entran igual la primera vez que se ven;
// 3) «El sistema» se fija en escritorio y sus 4 piezas se encienden con el scroll (y se lo cuenta al 3D en window.__sistema);
// 4) «Más trabajos» se fija en escritorio y la tira de trabajos corre en horizontal con el scroll.
// Con «reducir movimiento», sin GSAP o en móvil, todo se lee igual: nada fijado, las 4 piezas encendidas al verse.
(function () {
  window.__sistema = 0;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pasos = [...document.querySelectorAll('.flujo li')];
  const encender = (n) => pasos.forEach((li, i) => li.classList.toggle('encendido', i <= n));

  // palabras envueltas en <span class="p"> (sin cortar acentos ni signos)
  function partir(el) {
    if (!el || el.dataset.partido) return [];
    // si ya viene partido en el HTML (el titular, para no repintar el LCP), se usa tal cual
    if (el.querySelector('.p')) { el.dataset.partido = '1'; return [...el.querySelectorAll('.p')]; }
    el.dataset.partido = '1';
    const out = [];
    const nodos = [...el.childNodes];
    el.textContent = '';
    nodos.forEach((n) => {
      const destino = n.nodeType === 3 ? el : el.appendChild(n.cloneNode(false));
      (n.textContent || '').split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { destino.appendChild(document.createTextNode(w)); return; }
        const s = document.createElement('span'); s.className = 'p'; s.textContent = w; s.style.display = 'inline-block';
        destino.appendChild(s); out.push(s);
      });
    });
    return out;
  }

  if (quieto || !window.gsap || !window.ScrollTrigger) { encender(3); window.__sistema = 1; return; }
  gsap.registerPlugin(ScrollTrigger);

  // 1) titular: las palabras suben a su sitio (se pintan desde el primer fotograma: no retrasa el LCP)
  const h1 = partir(document.querySelector('.portada h1'));
  // si GSAP llega tarde (red lenta) el titular ya se está leyendo: no se mueve
  if (performance.now() < 2200 && scrollY < 40) gsap.from(h1, { yPercent: 38, rotate: 1.5, transformOrigin: '0 100%', duration: 1.15, ease: 'expo.out', stagger: 0.06, delay: 0.05 });

  // 2) cada h2, la primera vez que su tramo entra
  document.querySelectorAll('main h2').forEach((h) => {
    const ps = partir(h);
    gsap.from(ps, { yPercent: 70, opacity: 0, duration: 0.95, ease: 'expo.out', stagger: 0.045,
      scrollTrigger: { trigger: h, start: 'top 82%', once: true } });
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    // 3) el sistema, fijado 2,4 pantallas: 0-25 % web, 25-50 % embudo, 50-75 % WhatsApp, 75-100 % CRM
    const st = ScrollTrigger.create({
      trigger: '#sistema', start: 'top top', end: '+=240%', pin: true, anticipatePin: 1,
      onUpdate: (self) => { window.__sistema = self.progress; encender(Math.min(3, Math.floor(self.progress * 4.4))); },
      onLeave: () => { window.__sistema = 1; encender(3); },
      onEnterBack: () => {},
    });
    encender(0);
    // 4) la tira de trabajos corre en horizontal mientras el tramo está fijado
    const tira = document.querySelector('.tira');
    const largo = () => Math.max(0, tira.scrollWidth - innerWidth);
    const tw = gsap.to(tira, { x: () => -largo(), ease: 'none',
      scrollTrigger: { trigger: '#obras', start: 'top top', end: () => '+=' + largo(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
    return () => { st.kill(); tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); };
  });
  mm.add('(max-width: 899px)', () => {
    // móvil: nada fijado; cada pieza se enciende al cruzar el 70 % de la pantalla
    const sts = pasos.map((li, i) => ScrollTrigger.create({ trigger: li, start: 'top 70%',
      onEnter: () => { encender(i); window.__sistema = (i + 1) / 4; }, onLeaveBack: () => { encender(i - 1); window.__sistema = i / 4; } }));
    // las cartas de trabajo suben al entrar (una vez)
    gsap.utils.toArray('.carta').forEach((c) => gsap.from(c, { y: 40, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 90%', once: true } }));
    return () => sts.forEach((s) => s.kill());
  });
  // las fuentes cambian alturas: recalcular al tenerlas
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
