// JOHN v4 Â· three.js: (1) hero = su vÃ­deo como textura en un plano con profundidad falsa por luminancia, aberraciÃ³n por velocidad de scroll,
// grano y polvo 3D; (2) galerÃ­a de la rutina en WebGL con curvatura por velocidad (solo escritorio). GSAP + Lenis para el resto.
import * as THREE from './vendor/three.module.min.js';
const $ = (s, r) => (r || document).querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 899px)').matches;
const saveData = navigator.connection && navigator.connection.saveData;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const top = $('#top'), mbar = $('.mbar');
const closeEl = document.querySelector('.close'); if (mbar && closeEl && 'IntersectionObserver' in window) new IntersectionObserver(e => mbar.classList.toggle('hide', e[0].isIntersecting), { threshold: .15 }).observe(closeEl);
const onScroll = () => { top.classList.toggle('solid', scrollY > 40); if (mbar) mbar.classList.toggle('on', scrollY > innerHeight * .7); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
const GL = webglOK();
let scrollVel = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
addEventListener('pointermove', e => { tmx = e.clientX / innerWidth * 2 - 1; tmy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
let lastY = scrollY;
function trackVel(dt) { const y = scrollY; scrollVel += ((y - lastY) / Math.max(dt, .001) * .0012 - scrollVel) * Math.min(1, dt * 6); lastY = y; mx += (tmx - mx) * Math.min(1, dt * 3); my += (tmy - my) * Math.min(1, dt * 3); }

/* ---------- vÃ­deos (como en la v3) ---------- */
function armVideo(v, onPlay) {
  if (!v || reduce || saveData) return;
  v.muted = true;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { if (!v.src) v.src = small ? v.dataset.srcM : v.dataset.srcD; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
  }), { threshold: .15 });
  io.observe(v);
  v.addEventListener('playing', () => { const i = v.previousElementSibling; if (i && i.tagName === 'IMG') i.style.opacity = 0; if (onPlay) onPlay(); });
}

/* ---------- HERO WebGL ---------- */
function heroGL() {
  const canvas = $('#glh'), host = canvas.parentElement, vid = $('#heroVid'), poster = $('.hero-media img');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
  const scene = new THREE.Scene(), FOV = 35, CZ = 6;
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 50); cam.position.z = CZ;
  let W = 1, H = 1, cw = 1, ch = 1;
  const U = { uTex: { value: null }, uCover: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2() }, uVel: { value: 0 }, uTime: { value: 0 }, uFade: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float; uniform sampler2D uTex; uniform vec2 uCover,uMouse; uniform float uVel,uTime,uFade; varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec2 uv=(vUv-.5)*uCover+.5;
        float l0=dot(texture2D(uTex,uv).rgb,vec3(.299,.587,.114));
        vec2 par=uMouse*(l0-.45)*.03;
        uv+=par; vec2 ca=vec2(uVel*.012,0.)+ (uMouse*.002);
        vec3 c=vec3(texture2D(uTex,uv+ca).r,texture2D(uTex,uv).g,texture2D(uTex,uv-ca).b);
        c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.08);
        c=smoothstep(.0,1.,c*1.04); c=pow(c,vec3(.96));
        float v=smoothstep(1.05,.35,length(vUv-.5)*1.25); c*=mix(.62,1.,v);
        c+=(h(vUv*vec2(900.,1600.)+uTime)-.5)*.05;
        gl_FragColor=vec4(c,uFade);
      }` });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); scene.add(plane);
  // polvo con profundidad
  const N = small ? 120 : 260, pos = new Float32Array(N * 3), sp = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 8; pos[i * 3 + 1] = (Math.random() - .5) * 6; pos[i * 3 + 2] = .1 + Math.random() * 3.2; sp[i] = .05 + Math.random() * .25; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc8fff0, size: .035, sizeAttenuation: true, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);
  let tex = null, isVideo = false;
  function setTex(t, w, h) { tex = t; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; U.uTex.value = t; img = { w, h }; fit(); }
  let img = { w: 720, h: 1280 };
  function fit() { const a = cw / ch, b = img.w / img.h; U.uCover.value.set(a > b ? 1 : a / b, a > b ? b / a : 1); }
  function resize() {
    cw = host.clientWidth || innerWidth; ch = host.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(cw, ch, false);
    cam.aspect = cw / ch; cam.updateProjectionMatrix();
    H = 2 * Math.tan(FOV * Math.PI / 360) * CZ; W = H * cam.aspect; plane.scale.set(W, H, 1); fit();
  }
  new ResizeObserver(resize).observe(host); resize();
  const loader = new THREE.TextureLoader();
  loader.load('img/hero_poster.webp', t => { setTex(t, 720, 1280); canvas.classList.add('on'); });
  armVideo(vid, () => { if (isVideo) return; const go = () => { if (isVideo || !vid.videoWidth) return; isVideo = true; const vt = new THREE.VideoTexture(vid); setTex(vt, vid.videoWidth, vid.videoHeight); }; if (vid.videoWidth) go(); else vid.addEventListener('loadeddata', go, { once: true }); });
  let last = performance.now(), vis = true, frames = 0, acc = 0;
  new IntersectionObserver(e => { vis = e[0].isIntersecting; }, { threshold: 0 }).observe(host);
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !vis) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; trackVel(dt);
    U.uTime.value = (now / 1000) % 100; U.uMouse.value.set(mx, -my); U.uVel.value = clamp(scrollVel, -2, 2);
    plane.position.y = scrollY * .0006; cam.position.x = mx * .05; cam.lookAt(0, 0, 0);
    const a = dust.geometry.attributes.position;
    for (let i = 0; i < N; i++) { let y = a.array[i * 3 + 1] + sp[i] * dt * (1 + Math.abs(scrollVel) * 6); if (y > 3.2) y = -3.2; a.array[i * 3 + 1] = y; }
    a.needsUpdate = true; dust.rotation.y = mx * .06;
    renderer.render(scene, cam);
    if (++frames === 90) { if (acc / 90 > .026 && dpr > 1) { dpr = Math.max(1, dpr - .5); resize(); } frames = 0; acc = 0; } acc += dt;
  }
  if (reduce) { const t = setInterval(() => { if (tex) { renderer.render(scene, cam); clearInterval(t); } }, 200); }
  else requestAnimationFrame(frame);
}

/* ---------- GALERÃA de la rutina en WebGL (escritorio) ---------- */
function galleryGL() {
  const canvas = $('#glr'), sec = $('.rut'), imgs = [...document.querySelectorAll('.rut .card figure img')];
  if (!imgs.length) return;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(); let vw = 1, vh = 1;
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -100, 100);
  function resize() { vw = innerWidth; vh = canvas.clientHeight || innerHeight; renderer.setSize(vw, vh, false); cam.right = vw; cam.bottom = -vh; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const VS = `uniform float uVel,uVw; varying vec2 vUv;
    void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); float nx=(w.x/uVw)-.5;
      w.y+=sin(uv.x*3.14159)*uVel*16.+nx*uVel*46.; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FS = `precision highp float; uniform sampler2D uT; uniform float uVel,uHover,uAsp; varying vec2 vUv; varying float vB;
    void main(){ vec2 uv=vUv; float ca=uVel*.012; vec3 c=vec3(texture2D(uT,uv+vec2(ca,0.)).r,texture2D(uT,uv).g,texture2D(uT,uv-vec2(ca,0.)).b);
      c*=1.+uHover*.08; gl_FragColor=vec4(c,1.); }`;
  const items = imgs.map(im => {
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uT: { value: null }, uVel: { value: 0 }, uVw: { value: vw }, uHover: { value: 0 }, uAsp: { value: 1 } } });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 1), m); mesh.visible = false; scene.add(mesh);
    new THREE.TextureLoader().load(im.currentSrc || im.src, t => { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; m.uniforms.uT.value = t; });
    const fig = im.parentElement; let hov = 0, tgt = 0;
    fig.addEventListener('pointerenter', () => tgt = 1); fig.addEventListener('pointerleave', () => tgt = 0);
    return { im, fig, mesh, m, get hov() { return hov; }, step(dt) { hov += (tgt - hov) * Math.min(1, dt * 8); return hov; } };
  });
  let on = false, last = performance.now();
  new IntersectionObserver(e => { on = e[0].isIntersecting; canvas.classList.toggle('on', on);  }, { threshold: 0 }).observe(sec);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!on || document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    let ready = true;
    items.forEach(it => {
      const r = it.fig.getBoundingClientRect(), u = it.m.uniforms;
      if (!u.uT.value) { ready = false; return; }
      const vis = r.right > -50 && r.left < vw + 50 && r.bottom > 0 && r.top < vh;
      it.mesh.visible = vis; if (!vis) return;
      const hv = it.step(dt); it.mesh.scale.set(r.width * (1 + hv * .03), r.height * (1 + hv * .03), 1); it.mesh.position.set(r.left + r.width / 2, -(r.top + r.height / 2), 0);
      // cover: la imagen 4/5 llena el marco
      u.uVel.value = clamp(scrollVel, -1.3, 1.3); u.uVw.value = vw; u.uHover.value = hv;
    });
    document.documentElement.classList.toggle('gl-gal', ready);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
}

/* ---------- GSAP ---------- */
function motion() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const big = $('.bigw'); if (big) big.innerHTML = big.textContent.trim().split(/\s+/).map(w => '<span class="w">' + w + '</span>').join(' ');
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    let lenis = null;
    if (window.Lenis && matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    }
    gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } })
      .from('.hero h1 .l > span', { yPercent: 110, stagger: .09 })
      .from('.hero .kicker, .hero .sub, .hero .acts, .hero .who', { y: 18, opacity: 0, stagger: .08, duration: .8 }, '-=.7')
      .from('.hero-media', { scale: 1.08, duration: 1.6, ease: 'power3.out' }, 0);
    gsap.fromTo('.bigw .w', { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.bigw', start: 'top 80%', end: 'bottom 50%', scrub: .5 } });
    gsap.from('.step .bar', { scaleX: 0, duration: 1, ease: 'power3.out', stagger: .25, scrollTrigger: { trigger: '.steps-grid', start: 'top 80%' } });
    gsap.from('.wall-row figure', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '.wall-row', start: 'top 85%' } });
    const mq = $('.marq-in'); if (mq) ScrollTrigger.create({ onUpdate: s => { mq.style.animationDuration = (38 / (1 + clamp(Math.abs(s.getVelocity()) / 1200, 0, 3))) + 's'; } });
    if (matchMedia('(pointer: fine)').matches) {
      const cur = $('#cur'); let cx = 0, cy = 0, tx = 0, ty = 0;
      addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; cur.classList.add('on'); }, { passive: true });
      gsap.ticker.add(() => { cx += (tx - cx) * .22; cy += (ty - cy) * .22; cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; });
      document.querySelectorAll('a,summary').forEach(a => { a.addEventListener('pointerenter', () => cur.classList.add('big')); a.addEventListener('pointerleave', () => cur.classList.remove('big')); });
      document.querySelectorAll('.btn').forEach(b => {
        b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .18, y: (e.clientY - r.top - r.height / 2) * .28, duration: .4, ease: 'power3.out' }); });
        b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.5)' }));
      });
    }
    return () => { if (lenis) lenis.destroy(); };
  });
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', () => {
    const items = gsap.utils.toArray('.prob-list li'), pics = gsap.utils.toArray('.prob-pics img');
    gsap.set(items, { opacity: .18 }); gsap.set(items[0], { opacity: 1 }); gsap.set(pics, { opacity: 0 }); gsap.set(pics[0], { opacity: 1 });
    const ptl = gsap.timeline({ scrollTrigger: { trigger: '.prob', start: 'top top', end: '+=1600', pin: '.prob-pin', scrub: .6, anticipatePin: 1 } });
    for (let i = 1; i < items.length; i++) ptl.to(items[i - 1], { opacity: .18, duration: 1, ease: 'none' }, i).to(items[i], { opacity: 1, duration: 1, ease: 'none' }, i).to(pics[i - 1], { opacity: 0, duration: 1, ease: 'none' }, i).to(pics[i], { opacity: 1, duration: 1, ease: 'none' }, i);
    ptl.to({}, { duration: .6 });
    const track = $('#rutTrack'), dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.rut', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
    gsap.fromTo('#filmBox', { clipPath: 'inset(14% 18% 14% 18% round 26px)' }, { clipPath: 'inset(0% 0% 0% 0% round 26px)', ease: 'none', scrollTrigger: { trigger: '.film', start: 'top 85%', end: 'center center', scrub: .6 } });
  });
  mm.add('(prefers-reduced-motion: no-preference) and (max-width: 899px)', () => {
    gsap.utils.toArray('.prob-list li').forEach(li => gsap.from(li, { y: 30, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 85%' } }));
    gsap.fromTo('#filmBox', { scale: .88 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.film', start: 'top 90%', end: 'center center', scrub: .6 } });
  });
}

addEventListener('load', () => { armVideo($('#filmVid')); if (!GL) armVideo($('#heroVid')); });
if (GL) { const boot = () => setTimeout(() => { try { heroGL(); if (!small && !reduce) galleryGL(); } catch (e) { console.warn('GL', e); armVideo($('#heroVid')); } }, 150); if (document.readyState === 'complete') boot(); else addEventListener('load', boot, { once: true }); }
else armVideo($('#heroVid'));
motion();
