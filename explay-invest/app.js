// app.js · el edificio de la semana (three.js r160).
// Una torre de 7 plantas (lunes abajo, domingo arriba) con 24 ventanas por planta, 6 por fachada: 168 ventanas = 168 horas.
// Las horas del horario de ejemplo se encienden con fotos de muestra de casas (Pexels); el resto, a oscuras.
// Llegan preguntas (puntos de luz) desde la calle a cualquier hora: a ventana encendida se contestan (volt); a oscuras se apagan.
// En la sección del embudo se encienden las 168 en volt y la cámara sube por la torre. Sin WebGL o con «reducir movimiento»: la página se lee igual.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const lienzo = document.getElementById('escena');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (!renderer) lienzo.remove(); else arrancar().catch(() => lienzo.remove());

async function arrancar() {
  const estrecho = () => innerWidth / innerHeight < 0.85;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, estrecho() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const escena = new THREE.Scene();
  escena.background = new THREE.Color('#06080C');
  escena.fog = new THREE.Fog('#06080C', 16, 46);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  // reflejos: entorno de estudio (sin descargar nada)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const Q = new URLSearchParams(location.search);
  if (!Q.has('noenv')) escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  // brillo de las ventanas y las preguntas (bloom)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(escena, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.65, 0.55, 0.8);
  if (!Q.has('nobloom')) composer.addPass(bloom); composer.addPass(new OutputPass());

  // ---- cielo: degradado y estrellas finas ----
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { arriba: { value: new THREE.Color('#0E1830') }, abajo: { value: new THREE.Color('#06080C') } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 arriba; uniform vec3 abajo; varying vec3 p; void main(){ float t = smoothstep(-.1,.7,p.y); gl_FragColor = vec4(mix(abajo,arriba,t),1.); }'
  }));
  escena.add(cielo);
  const est = new THREE.BufferGeometry(); const pe = [];
  for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, y = 0.15 + Math.random() * 0.85, r = 70; pe.push(Math.cos(a) * r * Math.sqrt(1 - y * y), y * r, Math.sin(a) * r * Math.sqrt(1 - y * y)); }
  est.setAttribute('position', new THREE.Float32BufferAttribute(pe, 3));
  const estrellas = new THREE.Points(est, new THREE.PointsMaterial({ color: '#9fb3d9', size: 0.12, transparent: true, opacity: 0.6, fog: false })); escena.add(estrellas);

  // ---- suelo y ciudad de fondo ----
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: '#0A0D14', roughness: 0.75, metalness: 0.2, envMapIntensity: 0.05 }));
  suelo.rotation.x = -Math.PI / 2; escena.add(suelo);
  const fondo = new THREE.Group(); escena.add(fondo);
  // texturas de fachada CC0 de ambientCG (Facade018A ladrillo, Facade009 ventanas de noche); entran cuando llegan
  const carTex = new THREE.TextureLoader();
  function tex(n, srgb, rx, ry, ox, oy) { const t = carTex.load('img/tex/' + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.offset.set(ox || 0, oy || 0);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
  const matFondo = new THREE.MeshBasicMaterial({ color: '#C9C2B6', map: tex('noche_color', true, 1, 1) });
  const TESELA = 11; // metros que ocupa una baldosa de la fachada de noche (16 plantas)
  const geos = [];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + Math.random() * 0.1, r = 25 + Math.random() * 14, h = 2 + Math.random() * 7, w = 1.5 + Math.random() * 2.5;
    const g = new THREE.BoxGeometry(w, h, w), uv = g.attributes.uv, ox = Math.random(), oy = Math.random();
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / TESELA + ox, uv.getY(k) * h / TESELA + oy);
    g.translate(Math.cos(a) * r, h / 2, Math.sin(a) * r); geos.push(g);
  }
  fondo.add(new THREE.Mesh(mergeGeometries(geos), matFondo)); geos.forEach((g) => g.dispose());

  // ---- la torre ----
  const PLANTAS = 7, POR_CARA = 6, LADO = 4.2, ALTO_P = 1.05, BASE = 0.6;
  const torre = new THREE.Group(); escena.add(torre);
  // cuerpo de ladrillo continuo (franjas de ladrillo de Facade018A, sin sus ventanas): 1 baldosa = 3,96 m
  const ALTO_C = PLANTAS * ALTO_P + 0.5, BALD = 3.96, RX = LADO / BALD, RY = ALTO_C / BALD;
  const matCuerpo = new THREE.MeshStandardMaterial({ color: '#D9CFC6', roughness: 1, metalness: 0, envMapIntensity: 0.3, normalScale: new THREE.Vector2(1.4, 1.4),
    map: tex('ladrillo_color', true, RX, RY), normalMap: tex('ladrillo_normal', false, RX, RY), roughnessMap: tex('ladrillo_rugosidad', false, RX, RY), aoMap: tex('ladrillo_ao', false, RX, RY) });
  const lc = document.createElement('canvas'); lc.width = 64; lc.height = 128; const lg = lc.getContext('2d');
  const im = lg.createImageData(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const v = 1 - y / 127, u = x / 63, borde = Math.max(Math.exp(-u * u / 0.05), Math.exp(-(1 - u) * (1 - u) / 0.05));
    const l = 0.28 + 0.55 * Math.pow(v, 1.6) * (0.45 + 0.55 * borde) + 0.12 * borde, k = (y * 64 + x) * 4;
    im.data[k] = Math.min(255, l * 255); im.data[k + 1] = Math.min(255, l * 225); im.data[k + 2] = Math.min(255, l * 185); im.data[k + 3] = 255; }
  lg.putImageData(im, 0, 0);
  const luzHorneada = new THREE.CanvasTexture(lc); luzHorneada.colorSpace = THREE.SRGBColorSpace;
  matCuerpo.lightMap = luzHorneada; matCuerpo.lightMapIntensity = 0; // 0 mientras hay focos reales
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(LADO, ALTO_C, LADO), matCuerpo);
  cuerpo.position.y = BASE + (PLANTAS * ALTO_P + 0.5) / 2 - 0.25; torre.add(cuerpo);
  // forjados (líneas de planta)
  const matLosa = new THREE.MeshStandardMaterial({ color: '#8E939C', roughness: 0.85, metalness: 0.05, envMapIntensity: 0.4 });
  for (let p = 0; p <= PLANTAS; p++) { const l = new THREE.Mesh(new THREE.BoxGeometry(LADO + 0.16, 0.07, LADO + 0.16), matLosa); l.position.y = BASE + p * ALTO_P; torre.add(l); }
  const azotea = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), matLosa); azotea.position.y = BASE + PLANTAS * ALTO_P + 0.5; torre.add(azotea);

  // fotos de muestra de casas (Pexels, licencia libre; ver FUENTES.md)
  const cargador = new THREE.TextureLoader();
  const FOTOS = ['salon', 'villa3', 'cocina', 'estar', 'villa1', 'dormitorio', 'salon2', 'villa4', 'cocina2', 'escalera', 'salon3', 'villa2'];
  // la torre se pinta ya; cada foto entra en sus ventanas cuando llega (sin esperar a todas)
  const porFoto = FOTOS.map(() => []);
  FOTOS.forEach((f, i) => cargador.load('img/' + f + '.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    for (const w of porFoto[i]) { w.mat.map = encuadre(t, w.k); w.mat.needsUpdate = true; } }));

  function abierta(d, h) { return window.EXP_ABIERTA ? window.EXP_ABIERTA(d, h) : false; }
  const ventanas = []; // {malla, d, h, abierta, mat}
  const VW = 0.42, VH = 0.6, vg = new THREE.PlaneGeometry(VW, VH), mg = new THREE.PlaneGeometry(VW + 0.07, VH + 0.07);
  const matMarco = new THREE.MeshStandardMaterial({ color: '#2A2E35', roughness: 0.4, metalness: 0.6, envMapIntensity: 0.8 });
  // cada ventana abierta: un encuadre distinto de una foto distinta (no se repiten)
  function encuadre(t, i) {
    if (!t) return null; const c = t.clone(); const img = t.image, ar = img ? img.width / img.height : 1.33;
    const rv = 0.74, rh = Math.min(1, rv * (VW / VH) / ar);
    c.repeat.set(rh, rv); c.offset.set(((i * 0.37) % 1) * (1 - rh), ((i * 0.53) % 1) * (1 - rv)); c.needsUpdate = true; return c;
  }
  const BLANCO = new THREE.Color(1, 1, 1), ROJO = new THREE.Color(1.0, 0.33, 0.29), OSCURO = new THREE.Color('#26344F'), LUZ = new THREE.Color('#FFC97A'), VOLT = new THREE.Color('#CCFF00'), CALIDA = new THREE.Color('#F2B66A');
  let k = 0;
  const marcos = new THREE.InstancedMesh(mg, matMarco, PLANTAS * 24); let nMarco = 0; torre.add(marcos);
  for (let d = 0; d < PLANTAS; d++) {
    for (let h = 0; h < 24; h++) {
      const cara = Math.floor(h / POR_CARA), j = h % POR_CARA;
      const ab = abierta(d, h);
      const mat = new THREE.MeshBasicMaterial({ color: OSCURO.clone(), map: null, toneMapped: false });
      if (ab) { porFoto[k % FOTOS.length].push({ mat, k }); k++; }
      const v = new THREE.Mesh(vg, mat);
      const u = (j - (POR_CARA - 1) / 2) * 0.66;
      const y = BASE + d * ALTO_P + ALTO_P / 2;
      const off = LADO / 2 + 0.012;
      // cara 0 = frente (+z), 1 = derecha (+x), 2 = detrás (-z), 3 = izquierda (-x), en sentido horario como un reloj
      const px = [u, off, -u, -off][cara], pz = [off, -u, -off, u][cara];
      v.position.set(px, y, pz); v.rotation.y = [0, Math.PI / 2, Math.PI, -Math.PI / 2][cara];
      const mo = new THREE.Object3D(); mo.position.copy(v.position); mo.rotation.y = v.rotation.y;
      mo.position.addScaledVector(new THREE.Vector3(Math.sin(v.rotation.y), 0, Math.cos(v.rotation.y)), -0.006); mo.updateMatrix(); marcos.setMatrixAt(nMarco++, mo.matrix);
      torre.add(v);
      ventanas.push({ malla: v, mat, d, h, ab, enc: ab ? 1 : 0, obj: 0, retraso: (d * 24 + h) * 0.012 });
    }
  }
  // halo cálido que sale de las ventanas encendidas
  const luzCalida = new THREE.PointLight('#FFC97A', 6, 14, 2); luzCalida.position.set(2.5, 3.5, 4); escena.add(luzCalida);
  // luz de fachada: cuatro focos cálidos desde la acera hacia arriba (el edificio se lee entero, también las horas a oscuras)
  const focos = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, f = new THREE.SpotLight('#FFD39A', 60, 16, 0.55, 0.7, 1.6);
    f.position.set(Math.sin(a) * 4.2, 0.15, Math.cos(a) * 4.2); f.target.position.set(Math.sin(a) * 0.8, 7.5, Math.cos(a) * 0.8); torre.add(f, f.target); focos.push(f); }
  const ambiente = new THREE.AmbientLight('#5a6b8f', 0.45); escena.add(ambiente);
  const contra = new THREE.DirectionalLight('#5f86ff', 1.1); contra.position.set(6, 9, -10); escena.add(contra);
  const luna = new THREE.DirectionalLight('#9fb6ff', 1.0); luna.position.set(-8, 12, 6); escena.add(luna);

  // ---- preguntas que llegan: puntos que suben de la calle a una ventana ----
  const N = 26, preguntas = [];
  const gp = new THREE.SphereGeometry(0.05, 12, 8);
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(gp, new THREE.MeshBasicMaterial({ color: '#E8ECF5', transparent: true, opacity: 0, toneMapped: false }));
    escena.add(m); preguntas.push({ m, t: Math.random(), dest: null, ini: new THREE.Vector3(), vel: 0.18 + Math.random() * 0.12 });
  }
  const GRIS_P = new THREE.Color('#3A4252');
  function nueva(p) {
    const v = ventanas[Math.floor(Math.random() * ventanas.length)];
    p.dest = v; const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 4;
    p.ini.set(Math.cos(a) * r, 0.2, Math.sin(a) * r); p.t = 0;
  }
  preguntas.forEach(nueva); preguntas.forEach((p) => { p.t = Math.random(); });

  // ---- cámara por secciones (data-cam) ----
  const CAMS = [
    { p: [7.4, 3.8, 9.8], m: [0.6, 4.1, 0], fov: 42 },   // 0 hero: torre entera
    { p: [6.8, 4.6, 7.6], m: [0, 3.9, 0], fov: 40 },      // 1 horas: más cerca, se leen las ventanas
    { p: [-8.5, 6.5, 9.5], m: [0, 3.4, 0], fov: 44 },     // 2 coste: vuelta, desde arriba a la izquierda
    { p: [10.5, 9.5, 9.8], m: [0, 5.0, 0], fov: 42 },      // 3 embudo: sube por la torre
    { p: [12, 7.5, 14], m: [0, 8.8, 0], fov: 40 },      // 4 propuesta: desde arriba, todo encendido
  ];
  const posAct = new THREE.Vector3(...CAMS[0].p), miraAct = new THREE.Vector3(...CAMS[0].m); let fovAct = CAMS[0].fov;
  const tmp = new THREE.Vector3(), lado = new THREE.Vector3();
  function ajustar() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  addEventListener('resize', ajustar); ajustar();

  let cuenta = 0, tArr = 0, tMed = 0, nivel = 0, usarBloom = !Q.has('nobloom');
  function poner(n) { nivel = n; window.EXP_NIVEL = n;
    if (n >= 1) { renderer.setPixelRatio(1); composer.setPixelRatio(1); }
    if (n >= 2) { usarBloom = false; focos.forEach((f) => { f.visible = false; }); luzCalida.visible = false; escena.environment = null; matCuerpo.lightMapIntensity = 3.0; ambiente.intensity = 0.6; matCuerpo.needsUpdate = true; matLosa.needsUpdate = true; matMarco.needsUpdate = true; }
    if (n >= 3) { renderer.setPixelRatio(0.75); estrellas.visible = false; }
    if (n >= 4) { renderer.setPixelRatio(0.6); }
    ajustar(); }
  window.EXP_NIVEL = 0;
  let ultimo = performance.now(), giro = 0, reloj = 0, pasoAct = 0, visible = true;
  torre.rotation.y = -0.9;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) { ultimo = performance.now(); tMed = 0; requestAnimationFrame(bucle); } });
  // al volver atrás desde la propuesta (caché del navegador) el 3D sigue
  addEventListener('pageshow', (e) => { if (window.EXP_PARAR) { window.EXP_PARAR = false; ultimo = performance.now(); requestAnimationFrame(bucle); } });
  function bucle(ahora) {
    if (!visible || window.EXP_PARAR) return;
    const dt = Math.max(0, Math.min(0.05, (ahora - ultimo) / 1000)); ultimo = Math.max(ultimo, ahora);
    // con GSAP ScrollTrigger la cámara va pegada al scroll (EXP_CAMF continuo); sin él, salta por sección (EXP_CAM)
    let c;
    if (typeof window.EXP_CAMF === 'number') {
      const f = Math.max(0, Math.min(CAMS.length - 1, window.EXP_CAMF)), i0 = Math.floor(f), i1 = Math.min(CAMS.length - 1, i0 + 1), k = f - i0;
      const A = CAMS[i0], B = CAMS[i1], mez = (a, b) => a.map((x, j) => x + (b[j] - x) * k);
      c = { p: mez(A.p, B.p), m: mez(A.m, B.m), fov: A.fov + (B.fov - A.fov) * k };
    } else c = CAMS[Math.max(0, Math.min(CAMS.length - 1, window.EXP_CAM || 0))];
    const s = quieto ? 1 : 1 - Math.pow(0.0025, dt);
    // en móvil la torre va arriba y a la derecha del texto: se aleja un poco
    const lejos = estrecho() ? 1.12 : 1;
    const wEmb = typeof window.EXP_CAMF === 'number' ? Math.max(0, 1 - Math.abs(window.EXP_CAMF - 3)) : (window.EXP_CAM === 3 ? 1 : 0);
    pasoAct += ((window.EXP_PASO || 0) - pasoAct) * Math.min(1, dt * 2.2);
    const ang = pasoAct * 0.34 * wEmb, ca = Math.cos(ang), sa = Math.sin(ang);
    c = { p: [c.p[0] * ca - c.p[2] * sa, c.p[1] + pasoAct * 0.22 * wEmb, c.p[0] * sa + c.p[2] * ca], m: [c.m[0], c.m[1] + pasoAct * 0.12 * wEmb, c.m[2]], fov: c.fov };
    // escritorio, embudo: la torre va en la columna del medio, entera y por debajo del titular
    const kE = estrecho() ? 0 : wEmb;
    const mx = c.m[0] + (estrecho() ? 0 : -3.2 * (1 - kE)), my = c.m[1] - (estrecho() ? 3.4 : 0) + 1.7 * kE, mz = c.m[2], esc = 1 + 0.3 * kE;
    tmp.set(c.p[0] * lejos, c.p[1] * (estrecho() ? 1.05 : 1), c.p[2] * lejos); tmp.set(mx + (tmp.x - mx) * esc, my + (tmp.y - my) * esc, mz + (tmp.z - mz) * esc);
    // pasos 3 y 4 (escritorio): la torre se aparta ~60 px a la izquierda para dejar hueco con la tarjeta (cámara y mira se mueven juntas, mismo tamaño)
    // r9: los pasos 1, 2, 5 y 6 también se apartan (0.6) para tener 24 px o más de hueco con la tarjeta
    // r10: en los pasos 3 y 4 la torre va un 15 % más lejos (más pequeña) y se desplaza menos (0,65), para que quepa entre la lista y la tarjeta; el resto de pasos, igual que en r9 (0,57)
    const p34 = kE * Math.max(0, Math.min(1, 1.5 - Math.abs(pasoAct - 2.5))), w34 = kE * 0.57 + p34 * 0.08;
    if (p34 > 0) { const f = 1 + 0.15 * p34; tmp.set(mx + (tmp.x - mx) * f, my + (tmp.y - my) * f, mz + (tmp.z - mz) * f); }
    if (w34 > 0) { lado.set(mx - tmp.x, 0, mz - tmp.z).normalize(); lado.set(-lado.z, 0, lado.x).multiplyScalar(w34); }
    else lado.set(0, 0, 0);
    tmp.add(lado); posAct.lerp(tmp, s);
    tmp.set(mx, my, mz).add(lado); miraAct.lerp(tmp, s);
    fovAct += (c.fov * (estrecho() ? 1.45 : 1) - fovAct) * s;
    cam.position.copy(posAct); cam.lookAt(miraAct); cam.fov = fovAct; cam.updateProjectionMatrix();
    if (!quieto) { reloj += dt; giro = -0.9 + Math.sin(reloj * 0.14) * 0.38; torre.rotation.y = giro; fondo.rotation.y = reloj * 0.01; }

    // ventanas: horario o embudo (todas en volt, encendiéndose en orden de la semana)
    const embudo = window.EXP_MODO === 'embudo', coste = window.EXP_MODO === 'coste';
    const perdidas = coste ? Math.min(128, Math.round((window.EXP_PERDIDAS || 6) * 128 / 40)) : 0; let nOsc = 0;
    for (const v of ventanas) {
      v.obj = embudo ? 1 : (v.ab ? 1 : 0);
      const vel = embudo ? 2.2 : 3.0;
      if (embudo && v.enc < 1 && !quieto) { v.retraso -= dt; if (v.retraso > 0) continue; }
      if (!embudo) v.retraso = (v.d * 24 + v.h) * 0.012;
      v.enc += (v.obj - v.enc) * Math.min(1, dt * vel); if (quieto) v.enc = v.obj;
      if (v.ab) {
        // ventana con foto: la foto, teñida de luz cálida; en modo embudo, con borde volt
        v.mat.color.copy(OSCURO).lerp(v.mat.map ? BLANCO : LUZ, v.enc);
      } else {
        v.mat.color.copy(OSCURO).lerp(CALIDA, v.enc * 0.85);
        if (coste && ((nOsc++ * 37) % 128) < perdidas) v.mat.color.lerp(ROJO, 0.55 + 0.45 * Math.sin(reloj * 3 + v.h));
      }
    }

    // preguntas
    for (const p of preguntas) {
      p.t += dt * p.vel * (quieto ? 0 : 1);
      if (p.t >= 1.35) nueva(p);
      const t = Math.min(1, p.t), dw = p.dest.malla.getWorldPosition(tmp);
      const e = 1 - Math.pow(1 - t, 3);
      p.m.position.set(p.ini.x + (dw.x - p.ini.x) * e, p.ini.y + (dw.y - p.ini.y) * e + Math.sin(t * Math.PI) * 1.2, p.ini.z + (dw.z - p.ini.z) * e);
      const contesta = embudo || p.dest.ab;
      if (p.t < 1) { p.m.material.opacity = Math.min(1, p.t * 4) * 0.95; p.m.material.color.set('#E8ECF5'); p.m.scale.setScalar(1); }
      else { const f = (p.t - 1) / 0.35; p.m.material.color.copy(contesta ? LUZ : GRIS_P); p.m.material.opacity = contesta ? 1 - f : 0.9 * (1 - f); p.m.scale.setScalar(contesta ? 1 + f * 2.5 : 1 - f * 0.6); }
    }
    // calidad adaptativa con la hora real: tras 0,8 s de arranque mide cada 1,2 s; por debajo de 30 fps baja 1 escalón, de 15 baja 2, de 8 va al último
    if (!tArr) tArr = ahora;
    if (ahora - tArr > 800) { if (!tMed) { tMed = ahora; cuenta = 0; } cuenta++;
      const pas = (ahora - tMed) / 1000;
      if (pas >= 1.2) { const fps = cuenta / pas; cuenta = 0; tMed = ahora; window.EXP_FPS = Math.round(fps);
        if (fps < 30 && nivel < 4) poner(Math.min(4, nivel + (fps < 8 ? 4 : fps < 15 ? 2 : 1))); } }
    if (usarBloom) composer.render(); else renderer.render(escena, cam);
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);
}
