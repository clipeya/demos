// SOFT.B v4 · un vinilo 3D de verdad (three.js r160) que sale de su funda y acompaña el scroll por toda la página.
// Lo pidió Sergi en su PDF: «un vinilo girando que acompañe el desplazamiento… secciones como cambiando de disco o sacando un vinilo de su funda».
// Piezas: funda (caja con su foto) + disco (surcos y brillo anisótropo en shader, etiqueta A / B / edición especial) + polvo en 3D.
// Cara A = bases · Cara B = sesiones en vinilo · Edición especial = curso (igual que su PDF). Sin WebGL queda la foto de la funda.
import * as THREE from './vendor/three.module.min.js';

const $ = (s, r) => (r || document).querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mob = () => innerWidth < 900;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- cabecera y barra móvil ---------- */
const top = $('#top'), mbar = $('.mbar');
const closeEl = $('.close'); if (mbar && closeEl && 'IntersectionObserver' in window) new IntersectionObserver(e => mbar.classList.toggle('hide', e[0].isIntersecting), { threshold: .15 }).observe(closeEl);
const onScroll = () => { top.classList.toggle('solid', scrollY > 40); if (mbar) mbar.classList.toggle('on', scrollY > innerHeight * 0.7); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- estado del vinilo (lo mueven GSAP y el scroll) ---------- */
// x,y: centro de la funda en pantalla (-1..1) · size: diámetro del disco / alto de pantalla · slide: cuánto ha salido el disco (0..1)
// so: funda fuera (0..1) · flip: 0 cara A/edición, 1 cara B · special: 0 cara A, 1 edición especial · spin: rad/s · a: opacidad del lienzo
const S = { x: .3, y: -.02, size: .62, tx: .12, ty: -.4, tz: 0, slide: 0, so: 0, flip: 0, special: 0, spin: .5, a: 1 };
const PRE = {
  hero:   () => mob() ? { x: -.12, y: .4, size: .34, tx: .2, ty: -.35, tz: 0, slide: .55, so: 0, flip: 0, special: 0, spin: .8, a: 1 }
                      : { x: .2, y: -.02, size: .52, tx: .1, ty: -.4, tz: 0, slide: .3, so: 0, flip: 0, special: 0, spin: .6, a: 1 },
  prob:   () => mob() ? { x: .72, y: .72, size: .3, tx: .5, ty: -.2, tz: .3, slide: 0, so: 1, flip: 0, special: 0, spin: .7, a: .45 }
                      : { x: .74, y: -.1, size: .62, tx: .55, ty: -.15, tz: .15, slide: 0, so: 1, flip: 0, special: 0, spin: .7, a: 1 },
  bases:  () => mob() ? { x: .7, y: .8, size: .3, tx: .5, ty: .1, tz: -.2, slide: 0, so: 1, flip: 0, special: 0, spin: 1.1, a: .35 }
                      : { x: .78, y: .78, size: 1.0, tx: .9, ty: .1, tz: -.3, slide: 0, so: 1, flip: 0, special: 0, spin: 1.2, a: .9 },
  how:    () => mob() ? { x: .78, y: .86, size: .26, tx: .6, ty: -.2, tz: 0, slide: 0, so: 1, flip: 0, special: 0, spin: .9, a: .4 }
                      : { x: .95, y: .82, size: .46, tx: .7, ty: -.3, tz: .1, slide: 0, so: 1, flip: 0, special: 0, spin: .9, a: .95 },
  course: () => mob() ? { x: .7, y: .88, size: .26, tx: .5, ty: .2, tz: 0, slide: 0, so: 1, flip: 0, special: 1, spin: .8, a: .4 }
                      : { x: .97, y: .9, size: .56, tx: .4, ty: -.35, tz: -.15, slide: 0, so: 1, flip: 0, special: 1, spin: .8, a: 1 },
  sess:   () => mob() ? { x: .7, y: .82, size: .4, tx: .2, ty: .3, tz: .2, slide: 0, so: 1, flip: 1, special: 0, spin: .6, a: .45 }
                      : { x: .62, y: 0, size: .82, tx: .25, ty: .35, tz: .15, slide: 0, so: 1, flip: 1, special: 0, spin: .55, a: 1 }
};
let cur = 'hero';
function go(name, dur) {
  if (reduce) { Object.assign(S, PRE[name]()); cur = name; return; }
  const p = PRE[name]();
  // al cambiar de cara el disco da un giro rápido, como quien da la vuelta al disco
  const faceChange = p.flip !== S.flip || p.special !== S.special;
  gsap.to(S, Object.assign({ duration: dur || 1.5, ease: 'power3.inOut', overwrite: 'auto' }, p));
  if (faceChange) { gsap.fromTo(S, { burst: 0 }, { burst: 1, duration: 1.2, ease: 'power2.out', overwrite: false }); }
  cur = name;
}
S.burst = 0;

/* ---------- WebGL ---------- */
function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
const GL = webglOK();
if (!GL) document.documentElement.classList.add('no-gl');

const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function arcText(g, text, cx, cy, r, mid) {
  const widths = [...text].map(ch => g.measureText(ch).width + 5);
  const total = widths.reduce((a, b) => a + b, 0) / r;
  let a = mid - total / 2;
  [...text].forEach((ch, i) => {
    const w = widths[i] / r; a += w / 2;
    g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore();
    a += w / 2;
  });
}
function makeLabel(face, logo) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const pal = [{ bg: '#B96835', fg: '#171717', ring: '#8a4a21' }, { bg: '#E7E0D5', fg: '#171717', ring: '#B96835' }, { bg: '#171717', fg: '#DB8D56', ring: '#B96835' }][face];
  g.fillStyle = pal.bg; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = pal.ring; g.lineWidth = 4;
  [488, 462, 250].forEach(r => { g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke(); });
  g.fillStyle = pal.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 46px Archivo, Arial, sans-serif';
  const txt = ['SOFT.B MASTA MUSIC · CARA A · BEATS · 33 RPM', 'SOFT.B MASTA MUSIC · CARA B · SESIONES EN VINILO', 'EDICIÓN ESPECIAL · ABLETON LIVE · DE CERO A TU PRIMER BEAT'][face];
  arcText(g, txt, 512, 512, 400, -Math.PI / 2);
  if (logo) { const w = 300, h = w * logo.height / logo.width; g.drawImage(logo, 512 - w / 2, 372 - h / 2, w, h); }
  g.font = '400 220px Anton, Impact, sans-serif'; g.fillText(['A', 'B', '★'][face], 512, 700);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
function makeSleeve(photo, logo) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#B96835'; g.fillRect(0, 0, 1024, 1024);
  const pad = 52, S2 = 1024 - pad * 2;
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = S2; const tg = tmp.getContext('2d');
  tg.drawImage(photo, 0, 0, S2, S2);
  const d = tg.getImageData(0, 0, S2, S2), px = d.data;
  for (let i = 0; i < px.length; i += 4) { const l = px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; const v = clamp((l - 128) * 1.08 + 128, 0, 255); px[i] = px[i + 1] = px[i + 2] = v; }
  tg.putImageData(d, 0, 0); g.drawImage(tmp, pad, pad);
  g.fillStyle = '#171717'; g.fillRect(pad + 26, pad + 26, 360, 56);
  g.fillStyle = '#E7E0D5'; g.font = '700 30px Archivo, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('SOFT.B MASTA MUSIC', pad + 44, pad + 55);
  if (logo) { const w = 170, h = w * logo.height / logo.width; g.drawImage(logo, 1024 - pad - 40 - w, 1024 - pad - 40 - h, w, h); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

const VERT = `varying vec3 vObj; varying vec3 vW; varying vec3 vT; varying vec3 vN;
void main(){ vObj=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz;
  vT=normalize(mat3(modelMatrix)*vec3(-position.z,0.,position.x)); vN=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `precision highp float;
uniform sampler2D uA,uB,uS; uniform float uSpecial,uSpin,uSide,uBurst; uniform vec3 uL1,uL2;
varying vec3 vObj; varying vec3 vW; varying vec3 vT; varying vec3 vN;
float band(float r,float c,float w){ return smoothstep(w,0.,abs(r-c)); }
void main(){
  vec2 p=vec2(vObj.x*uSide,vObj.z); float r=length(p); vec3 col;
  vec3 V=normalize(cameraPosition-vW);
  if(r<0.335){
    float cs=cos(uSpin),sn=sin(uSpin); vec2 q=p/0.335; q=mat2(cs,-sn,sn,cs)*q; vec2 uv=vec2(q.x,-q.y)*.5+.5;
    vec3 lab=(uSide>0.)?mix(texture2D(uA,uv).rgb,texture2D(uS,uv).rgb,uSpecial):texture2D(uB,uv).rgb;
    float h=smoothstep(.02,.012,r); col=mix(lab,vec3(.04),h);
    vec3 Hh=normalize(uL1+V); col+=vec3(.9,.8,.7)*pow(max(dot(normalize(vN),Hh),0.),60.)*.16;
  } else {
    float fw=fwidth(r); float aa1=1.-smoothstep(.35,.9,fw*1400./6.2832), aa2=1.-smoothstep(.35,.9,fw*3900./6.2832);
    float g1=mix(.5,.5+.5*sin(r*1400.),aa1), g2=mix(.5,.5+.5*sin(r*3900.+1.7),aa2);
    float gap=band(r,.47,.007)+band(r,.60,.006)+band(r,.72,.007)+band(r,.84,.006);
    vec3 base=mix(vec3(.028),vec3(.075),g1*.55+g2*.45); base=mix(base,vec3(.012),gap*.8);
    col=base;
    // brillo anisotropico: dos lobulos que quedan fijos aunque el disco gire (la tangente del surco manda)
    vec3 T=normalize(vT); vec3 H1=normalize(uL1+V), H2=normalize(uL2+V);
    float t1=dot(T,H1), t2=dot(T,H2);
    float s1=pow(sqrt(max(0.,1.-t1*t1)),26.), s2=pow(sqrt(max(0.,1.-t2*t2)),18.);
    float vis=smoothstep(.34,.4,r)*(1.-smoothstep(.985,1.,r));
    col+=vec3(1.,.8,.58)*s1*(.55+.45*g1)*vis*(1.-gap*.4);
    col+=vec3(.75,.8,.95)*s2*.3*(.6+.4*g2)*vis;
    col+=vec3(.95,.55,.28)*uBurst*.05*g1;
    col+=vec3(.5,.45,.4)*smoothstep(.975,.99,r)*.05;
    col*=1.-smoothstep(.99,1.,r)*.7;
  }
  gl_FragColor=vec4(col,1.);
}`;

async function startGL() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  let dpr = Math.min(devicePixelRatio || 1, mob() ? 2 : 2);
  const scene = new THREE.Scene();
  const FOV = 28, CZ = 14;
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 60); cam.position.z = CZ;
  let W = 1, H = 1;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    H = 2 * Math.tan(FOV * Math.PI / 360) * CZ; W = H * cam.aspect;
  }
  new ResizeObserver(resize).observe(canvas); resize();

  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x2a1a10, 1.1));
  const key = new THREE.DirectionalLight(0xffe2c4, 2.2); key.position.set(-3, 4, 6); scene.add(key);

  const [photo, logoW, logoN, logoO] = await Promise.all([loadImg('img/sergi_gorro.webp'), loadImg('img/logo_blanco.webp'), loadImg('img/logo_negro.webp'), loadImg('img/logo_naranja.webp')]);
  try { await Promise.all([document.fonts.load('700 40px Archivo'), document.fonts.load('220px Anton')]); } catch (e) {}

  const pair = new THREE.Group(); scene.add(pair);
  // funda: caja con su foto delante; el disco sale por el lado derecho
  const sleeveTex = makeSleeve(photo, logoW);
  const edge = new THREE.MeshStandardMaterial({ color: 0x8a4a21, roughness: .8 });
  const front = new THREE.MeshStandardMaterial({ map: sleeveTex, roughness: .55, metalness: 0 });
  const back = new THREE.MeshStandardMaterial({ color: 0xB96835, roughness: .7 });
  const sleeveMats = [edge, edge, edge, edge, front, back];
  sleeveMats.forEach(m => { m.transparent = true; });
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.14, .07), sleeveMats);
  pair.add(sleeve);

  // disco
  const texA = makeLabel(0, logoN), texB = makeLabel(1, logoN), texS = makeLabel(2, logoO);
  const U = { uA: { value: texA }, uB: { value: texB }, uS: { value: texS }, uSpecial: { value: 0 }, uSpin: { value: 0 }, uBurst: { value: 0 },
    uL1: { value: new THREE.Vector3(-.55, .62, .56).normalize() }, uL2: { value: new THREE.Vector3(.7, -.35, .62).normalize() } };
  const mk = side => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: Object.assign({}, U, { uSide: { value: side } }) });
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x0b0b0b });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .035, 160, 1), [edgeMat, mk(1), mk(-1)]);
  disc.rotation.x = Math.PI / 2;
  const flip = new THREE.Group(); flip.add(disc);
  const discPos = new THREE.Group(); discPos.add(flip); pair.add(discPos);

  // polvo en 3D (da profundidad)
  const N = mob() ? 140 : 260, pos = new Float32Array(N * 3), sd = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 20; pos[i * 3 + 1] = (Math.random() - .5) * 12; pos[i * 3 + 2] = -3 + Math.random() * 7; sd[i] = .2 + Math.random() * .8; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xe9c9a6, size: .05, sizeAttenuation: true, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // ratón: paralaje suave
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  addEventListener('pointermove', e => { tmx = e.clientX / innerWidth * 2 - 1; tmy = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  let spin = 0, last = performance.now(), lastY = scrollY, vel = 0, frames = 0, acc = 0, ready = false;
  function apply(dt) {
    mx += (tmx - mx) * Math.min(1, dt * 3); my += (tmy - my) * Math.min(1, dt * 3);
    const s = S.size * H / 2;
    pair.scale.setScalar(s);
    pair.position.set(S.x * W / 2, S.y * H / 2, 0);
    pair.rotation.set(S.tx + my * .07, S.ty + mx * .1, S.tz);
    discPos.position.x = S.slide * 2.2 + (S.slide > 0 ? 0 : 0);
    discPos.position.z = S.slide * .0;
    sleeve.position.x = -S.so * 8;
    const op = clamp(1 - S.so * 1.4, 0, 1); sleeveMats.forEach(m => { m.opacity = op; }); sleeve.visible = op > .01;
    flip.rotation.y = S.flip * Math.PI;
    U.uSpecial.value = S.special; U.uBurst.value = S.burst * (1 - S.burst * .0);
    canvas.style.opacity = S.a;
    spin += (S.spin + vel * .55 + S.burst * 9) * dt; U.uSpin.value = spin;
    dust.position.y = (scrollY * .0016) % 12 - 0; dust.rotation.y = mx * .05;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const y = scrollY; vel += ((y - lastY) / Math.max(dt, .001) * .004 - vel) * Math.min(1, dt * 6); lastY = y;
    apply(reduce ? 0 : dt);
    renderer.render(scene, cam);
    // calidad adaptable: si tarda mas de 26 ms de media en 90 fotogramas, baja la resolucion
    if (!reduce) { acc += dt; if (++frames === 90) { if (acc / 90 > .026 && dpr > 1) { dpr = Math.max(1, dpr - .5); resize(); } frames = 0; acc = 0; } }
  }
  if (reduce) { apply(0); renderer.render(scene, cam); addEventListener('resize', () => { apply(0); renderer.render(scene, cam); }); }
  else requestAnimationFrame(frame);
  ready = true;
  window.__sb = { S, renderer, scene, cam, get fps() { return renderer.info.render.frame; } };
  document.documentElement.classList.add('gl-on');
  return true;
}

/* ---------- movimiento de la página (GSAP) ---------- */
function motion() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const big = $('.prob .big');
  if (big) big.innerHTML = big.textContent.trim().split(/\s+/).map(w => '<span class="w">' + w + '</span>').join(' ');
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    let lenis = null;
    if (window.Lenis && matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    }
    // entrada
    gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } })
      .from('.hero h1 .l > span', { yPercent: 110, stagger: .09 })
      .from('.hero .tag.box, .hero .sub, .hero .acts, .hero .fact', { y: 18, opacity: 0, stagger: .07, duration: .8 }, '-=.75');
    // titulares: salen de detrás de una línea, como un disco de su funda
    gsap.utils.toArray('h2:not(.big)').forEach(h => {
      if (h.closest('.hero')) return;
      gsap.fromTo(h, { clipPath: 'inset(-25% 100% -25% 0)', x: -40 }, { clipPath: 'inset(-25% -5% -25% -5%)', x: 0, clearProps: 'clipPath,transform', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    gsap.fromTo('.prob .big .w', { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.prob .big', start: 'top 80%', end: 'bottom 45%', scrub: .5 } });
    gsap.from('.pitem', { y: 40, opacity: 0, duration: .9, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '.prob-grid', start: 'top 85%' } });
    gsap.fromTo('#howLine', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.how-grid', start: 'top 75%', end: 'bottom 60%', scrub: .5 } });
    gsap.from('.hstep .dot', { scale: .6, opacity: 0, duration: .7, ease: 'back.out(1.6)', stagger: .2, scrollTrigger: { trigger: '.how-grid', start: 'top 75%' } });
    gsap.fromTo('#aboutImg', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.mods li', { x: -16, opacity: 0, duration: .6, ease: 'power3.out', stagger: .06, scrollTrigger: { trigger: '.mods', start: 'top 80%' } });
    gsap.from('.lcard', { y: 50, opacity: 0, duration: .9, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '.lic-grid', start: 'top 85%' } });
    gsap.fromTo('.sess .bg', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.sess', start: 'top bottom', end: 'bottom top', scrub: true } });
    // la marquesina se acelera con el scroll
    const mq = $('.marq-in'); if (mq) { let sk = 0; ScrollTrigger.create({ onUpdate: s => { sk = clamp(Math.abs(s.getVelocity()) / 1200, 0, 3); mq.style.animationDuration = (38 / (1 + sk)) + 's'; } }); }
    // botones magnéticos y cursor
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
    // el disco va cambiando de sitio y de cara con cada seccion
    ['prob', 'bases', 'how', 'course', 'sess'].forEach(n => {
      ScrollTrigger.create({ trigger: '[data-gl="' + n + '"]', start: 'top 55%', end: 'bottom 45%', onEnter: () => go(n), onEnterBack: () => go(n) });
    });
    ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom 60%', onEnterBack: () => go('hero') });
    return () => { if (lenis) lenis.destroy(); };
  });

  // escritorio: el hero se fija, el disco sale entero de la funda y gira; las bases pasan en horizontal
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', () => {
    const p = PRE.hero();
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=1000', pin: '.hero-pin', scrub: .6, anticipatePin: 1, refreshPriority: 10, onLeave: () => go('prob'), onEnterBack: () => { cur = 'hero'; } } })
      .fromTo(S, { slide: .3, ty: p.ty, spin: .6 }, { slide: 1.1, ty: -.2, spin: 2.4, ease: 'none', duration: 1 }, 0)
      .to('.hero .tag.box, .hero h1, .hero .sub, .hero .acts, .hero .fact', { y: -24, opacity: .22, ease: 'none', duration: .7 }, .35);
    const track = $('#track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.bases', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 9 } });
  });
  // móvil: el disco sale solo de la funda al cargar (no se fija nada)
  mm.add('(prefers-reduced-motion: no-preference) and (max-width: 899px)', () => {
    gsap.fromTo(S, { slide: 0 }, { slide: .58, duration: 2.4, ease: 'power3.out', delay: .6, overwrite: false });
    gsap.to(S, { ty: -.1, a: .22, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: .5 } });
  });
}

Object.assign(S, PRE.hero());
if (reduce) { S.slide = .6; }
motion();
if (GL) {
  (document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }))).then(() => new Promise(r => setTimeout(r, 150))).then(startGL)
    .catch(err => { console.warn('GL', err); document.documentElement.classList.add('no-gl'); });
}
