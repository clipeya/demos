// JOHN v3 · movimiento con medida: entrada del titular, problema fijado con fotos que se funden,
// rutina en horizontal (solo escritorio; en móvil se desliza con el dedo), vídeo que crece, barras de pasos.
(function () {
  var top = document.getElementById('top');
  var mbar = document.querySelector('.mbar');
  var onScroll = function () { top.classList.toggle('solid', window.scrollY > 40); if (mbar) mbar.classList.toggle('on', window.scrollY > window.innerHeight * 0.7); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 899px)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;

  // vídeos: el fichero se elige por ancho; con movimiento reducido o ahorro de datos se queda el póster
  function armVideo(v) {
    if (!v || reduce || saveData) return;
    v.muted = true;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          if (!v.src) { v.src = small ? v.dataset.srcM : v.dataset.srcD; }
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      });
    }, { threshold: 0.15 });
    io.observe(v);
    v.addEventListener('playing', function () { var img = v.previousElementSibling; if (img && img.tagName === 'IMG') img.style.opacity = 0; });
  }
  window.addEventListener('load', function () {
    armVideo(document.getElementById('heroVid'));
    armVideo(document.getElementById('filmVid'));
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    // desplazamiento suave solo con ratón (en táctil manda el scroll nativo)
    var lenis = null;
    if (window.Lenis && window.matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // entrada del hero, una sola vez
    var tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } });
    tl.from('.hero h1 .l > span', { yPercent: 110, stagger: 0.09 })
      .from('.hero .kicker, .hero .sub, .hero .acts, .hero .who', { y: 18, opacity: 0, stagger: 0.08, duration: 0.8 }, '-=0.7')
      .from('.hero-media', { scale: 1.08, duration: 1.6, ease: 'power3.out' }, 0);

    return function () { if (lenis) { lenis.destroy(); } };
  });

  // escritorio: problema fijado + rutina horizontal + vídeo que crece
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', function () {
    var items = gsap.utils.toArray('.prob-list li');
    var pics = gsap.utils.toArray('.prob-pics img');
    gsap.set(items, { opacity: 0.18 }); gsap.set(items[0], { opacity: 1 });
    gsap.set(pics, { opacity: 0 }); gsap.set(pics[0], { opacity: 1 });
    var ptl = gsap.timeline({
      scrollTrigger: { trigger: '.prob', start: 'top top', end: '+=1600', pin: '.prob-pin', scrub: 0.6, anticipatePin: 1 }
    });
    for (var i = 1; i < items.length; i++) {
      ptl.to(items[i - 1], { opacity: 0.18, duration: 1, ease: 'none' }, i)
         .to(items[i], { opacity: 1, duration: 1, ease: 'none' }, i)
         .to(pics[i - 1], { opacity: 0, duration: 1, ease: 'none' }, i)
         .to(pics[i], { opacity: 1, duration: 1, ease: 'none' }, i);
    }
    ptl.to({}, { duration: 0.6 });

    var track = document.getElementById('rutTrack');
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: '.rut', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
    });

    gsap.fromTo('#filmBox', { clipPath: 'inset(14% 18% 14% 18% round 26px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 26px)', ease: 'none',
      scrollTrigger: { trigger: '.film', start: 'top 85%', end: 'center center', scrub: 0.6 }
    });
  });

  // móvil: el problema entra por bloques, sin fijar (no marea)
  mm.add('(prefers-reduced-motion: no-preference) and (max-width: 899px)', function () {
    gsap.utils.toArray('.prob-list li').forEach(function (li) {
      gsap.from(li, { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 85%' } });
    });
    gsap.fromTo('#filmBox', { scale: 0.88 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.film', start: 'top 90%', end: 'center center', scrub: 0.6 } });
  });

  // todas las anchuras: las barras de los pasos se dibujan en secuencia
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.from('.step .bar', { scaleX: 0, duration: 1, ease: 'power3.out', stagger: 0.25, scrollTrigger: { trigger: '.steps-grid', start: 'top 80%' } });
  });
})();
