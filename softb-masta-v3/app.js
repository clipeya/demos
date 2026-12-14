// SOFT.B v3 · el vinilo sale de su funda y gira con el scroll (lo que pidió Sergi en su PDF), titular por palabras,
// bases en horizontal (escritorio; en móvil se deslizan con el dedo), línea de pasos, foto con paralaje suave.
(function () {
  var top = document.getElementById('top');
  var mbar = document.querySelector('.mbar');
  var onScroll = function () {
    top.classList.toggle('solid', window.scrollY > 40);
    if (mbar) mbar.classList.toggle('on', window.scrollY > window.innerHeight * 0.7);
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  // el titular grande del problema, partido en palabras (sin plugin)
  var big = document.querySelector('.prob .big');
  if (big) { big.innerHTML = big.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' '); }

  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var lenis = null;
    if (window.Lenis && window.matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // entrada: titular por líneas y el disco asomando de la funda
    var tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } });
    tl.from('.hero h1 .l > span', { yPercent: 110, stagger: 0.09 })
      .from('.hero .tag.box, .hero .sub, .hero .acts, .hero .fact', { y: 18, opacity: 0, stagger: 0.07, duration: 0.8 }, '-=0.75')
      .from('#sleeve', { y: 40, opacity: 0, duration: 1.2, ease: 'power3.out' }, 0.1)
      .from('#disci', { xPercent: -26, rotation: -60, duration: 1.4, ease: 'power3.out' }, 0.5);

    // titular del problema: las palabras se encienden al pasar
    gsap.fromTo('.prob .big .w', { opacity: 0.15 }, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '.prob .big', start: 'top 80%', end: 'bottom 45%', scrub: 0.5 }
    });

    // pasos: la línea se dibuja con el scroll
    gsap.fromTo('#howLine', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.how-grid', start: 'top 75%', end: 'bottom 60%', scrub: 0.5 } });
    gsap.from('.hstep .dot', { scale: 0.6, opacity: 0, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.2, scrollTrigger: { trigger: '.how-grid', start: 'top 75%' } });

    // foto de Sergi: paralaje suave dentro de su marco
    gsap.fromTo('#aboutImg', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });

    // temario: entra en secuencia, una vez
    gsap.from('.mods li', { x: -16, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: '.mods', start: 'top 80%' } });

    // sesiones: el fondo se acerca despacio
    gsap.fromTo('#sessBg', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.sess', start: 'top bottom', end: 'bottom top', scrub: true } });

    return function () { if (lenis) lenis.destroy(); };
  });

  // escritorio: el hero se fija, el disco sale entero de la funda y gira; las bases pasan en horizontal
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', function () {
    var htl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=900', pin: '.hero-pin', scrub: 0.6, anticipatePin: 1 } });
    htl.fromTo('#discw', { xPercent: 26 }, { xPercent: 62, ease: 'none', duration: 1 }, 0)
       .fromTo('#disc', { rotation: 0 }, { rotation: 420, ease: 'none', duration: 1 }, 0)
       .to('#sleeve', { xPercent: -8, rotation: -4, ease: 'none', duration: 1 }, 0)
       .to('.hero h1, .hero .sub, .hero .acts, .hero .fact, .hero .tag.box', { y: -30, opacity: 0.25, ease: 'none', duration: 0.6 }, 0.4);

    var track = document.getElementById('track');
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: '.bases', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
    });
  });

  // móvil: sin fijar nada; el disco gira con el scroll del hero (no marea)
  mm.add('(prefers-reduced-motion: no-preference) and (max-width: 899px)', function () {
    gsap.fromTo('#disc', { rotation: 0 }, { rotation: 300, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.5 } });
  });
})();
