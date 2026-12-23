/* Nocturna · visor 3D reutilizable (Clipeya, 23-dic-2026).
   Una sola plantilla para cualquier coche: lee la configuración de [data-visor] (la genera build.py desde datos.json).
   tipo "glb": modelo 3D real (three.js, se descarga solo al abrir). tipo "secuencia": vuelta de 360° con fotogramas del estudio.
   En la página solo hay un póster y un botón: el scroll del móvil no se toca hasta que la persona abre el visor. */
const TRES = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
let libs = null;
export async function cargaTres(){
  if (libs) return libs;
  const [T, {OrbitControls}, {GLTFLoader}, {DRACOLoader}, {RoomEnvironment}, {Reflector}] = await Promise.all([
    import('three'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/environments/RoomEnvironment.js'),
    import('three/addons/objects/Reflector.js')]);
  return (libs = {T, OrbitControls, GLTFLoader, DRACOLoader, RoomEnvironment, Reflector});
}

/* fondo de estudio: degradado gris en el centro que separa el coche del negro */
function fondo(T){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576;
  const g = c.getContext('2d'), r = g.createRadialGradient(512, 250, 40, 512, 300, 620);
  r.addColorStop(0, '#3a3c42'); r.addColorStop(.45, '#1b1c20'); r.addColorStop(1, '#060607');
  g.fillStyle = r; g.fillRect(0, 0, 1024, 576);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/* carga el modelo y le pone los acabados de la unidad (lo usan el visor de la ficha y el showroom de la portada) */
export async function cargaCoche(cfg){
  const {T, GLTFLoader, DRACOLoader} = await cargaTres();
  const draco = new DRACOLoader(); draco.setDecoderPath(TRES + 'examples/jsm/libs/draco/gltf/');
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  const gltf = await loader.loadAsync(cfg.modelo);
  const coche = gltf.scene.children[0];
  const pintura = new T.MeshPhysicalMaterial({color: cfg.color, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .04});
  const llanta = new T.MeshStandardMaterial({color: cfg.llanta, metalness: 1, roughness: .38});
  const cristal = new T.MeshPhysicalMaterial({color: 0x9aa3ad, metalness: .2, roughness: 0, transmission: .92, transparent: true, opacity: .55});
  coche.getObjectByName('body').material = pintura;
  ['rim_fl', 'rim_fr', 'rim_rr', 'rim_rl'].forEach(n => coche.getObjectByName(n)?.traverse(o => { if (o.isMesh) o.material = llanta; }));
  const g = coche.getObjectByName('glass'); if (g) g.material = cristal;
  /* acabados del modelo original (gris claro de maqueta) -> los de la unidad: interior negro, plásticos y carbono oscuros */
  const acabado = Object.assign({Carpet: 0x1c1c1e, Interior_light: 0x2e2e31, Interior_dark: 0x161618, Leather: 0x242427, Carbon_Fiber: 0x151517, plastic_gray: 0x141416, Tires: 0x0d0d0e}, cfg.acabados || {});
  coche.traverse(o => { if (o.isMesh && acabado[o.material.name] != null){ o.material = o.material.clone(); o.material.color.setHex(acabado[o.material.name]); o.material.envMapIntensity = .5; } });
  if (cfg.sombra){
    const s = new T.Mesh(new T.PlaneGeometry(.655 * 4, 1.3 * 4), new T.MeshBasicMaterial({map: new T.TextureLoader().load(cfg.sombra), blending: T.MultiplyBlending, toneMapped: false, transparent: true}));
    s.rotation.x = -Math.PI / 2; s.position.y = .002; s.renderOrder = 2; coche.add(s);
  }
  return {coche, draco};
}

/* escena del modelo: la misma para el visor y para las fotos de la ficha (así coinciden siempre) */
export async function escenaGLB(lienzo, cfg, {foto = false} = {}){
  const {T, OrbitControls, GLTFLoader, DRACOLoader, RoomEnvironment, Reflector} = await cargaTres();
  const renderer = new T.WebGLRenderer({canvas: lienzo, antialias: true, preserveDrawingBuffer: foto, powerPreference: 'high-performance'});
  renderer.setPixelRatio(foto ? 1 : Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = cfg.exposicion || 1.05;
  const scene = new T.Scene(); scene.background = fondo(T);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .7;
  const clave = new T.DirectionalLight(0xffffff, .9); clave.position.set(4, 6, 1); scene.add(clave);
  const contorno = new T.DirectionalLight(0xcfd8ff, 2.4); contorno.position.set(-2, 3, -6); scene.add(contorno);
  /* suelo de estudio: espejo suave bajo una capa oscura (reflejo húmedo como en las fotos del resto del stock) */
  const espejo = new Reflector(new T.CircleGeometry(16, 64), {textureWidth: foto ? 2048 : 1024, textureHeight: foto ? 2048 : 1024, color: 0x777777});
  espejo.rotation.x = -Math.PI / 2; scene.add(espejo);
  const velo = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshStandardMaterial({color: 0x050506, roughness: .9, metalness: 0, transparent: true, opacity: .92, envMapIntensity: .1}));
  velo.rotation.x = -Math.PI / 2; velo.position.y = .001; scene.add(velo);
  scene.fog = new T.Fog(0x060607, 9, 17);
  const camera = new T.PerspectiveCamera(cfg.fov || 32, 16 / 9, .1, 60);
  camera.position.set(...(cfg.camara || [4.6, 1.5, 4.6]));
  const controls = new OrbitControls(camera, lienzo);
  controls.target.set(...(cfg.objetivo || [0, .55, 0]));
  Object.assign(controls, {enableDamping: true, dampingFactor: .08, enablePan: false, rotateSpeed: .55, zoomSpeed: .6,
    minDistance: cfg.dmin || 3.4, maxDistance: cfg.dmax || 8.5, maxPolarAngle: T.MathUtils.degToRad(86), minPolarAngle: T.MathUtils.degToRad(20)});
  controls.update();
  const {coche, draco} = await cargaCoche(cfg);
  scene.add(coche);
  /* en pantallas verticales se abre el ángulo para que el coche quepa de lado a lado (mismo ancho visible que en 16:9) */
  const fov0 = cfg.fov || 32, ancho = 2 * Math.atan(Math.tan(T.MathUtils.degToRad(fov0) / 2) * 16 / 9);
  const tam = (w, h) => { renderer.setSize(w, h, false); camera.aspect = w / h;
    if (!foto) camera.fov = Math.min(68, Math.max(fov0, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(ancho / 2) / camera.aspect)) * .92));
    camera.updateProjectionMatrix(); };
  const render = () => renderer.render(scene, camera);
  return {T, renderer, scene, camera, controls, coche, tam, render, cerrar(){ renderer.dispose(); draco.dispose(); pm.dispose(); }};
}

/* ---------- interfaz común (póster en la página, capa a pantalla completa al abrir) ---------- */
const capa = document.createElement('div');
const conVisor = !!document.querySelector('[data-visor]');
capa.className = 'v3d-capa'; capa.hidden = true;
capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true');
capa.innerHTML = `<div class="v3d-escena"></div><div class="v3d-puntos"></div>
  <p class="v3d-pista">Gira sola: arrastra para girarla tú · pellizca o usa la rueda para ampliar</p>
  <button type="button" class="v3d-salir">Salir del visor <span aria-hidden="true">×</span></button>
  <div class="v3d-carga" role="status">Cargando el visor…</div>
  <div class="v3d-det" hidden><img alt="" width="1280" height="720"><div><b></b><p></p></div><button type="button" class="v3d-det-c" aria-label="Cerrar el detalle">×</button></div>`;
if (conVisor) document.body.append(capa);
const $ = s => capa.querySelector(s), escena = $('.v3d-escena'), puntosC = $('.v3d-puntos'), carga = $('.v3d-carga'), det = $('.v3d-det');
let activo = null, volverA = null;

function detalle(p){
  det.querySelector('img').src = p.foto; det.querySelector('b').textContent = p.titulo; det.querySelector('p').textContent = p.dato;
  det.hidden = false; det.querySelector('.v3d-det-c').focus();
}
$('.v3d-det-c').addEventListener('click', () => { det.hidden = true; });

function puntosDom(cfg){
  puntosC.innerHTML = '';
  return cfg.puntos.map(p => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'v3d-p'; b.hidden = true;
    b.innerHTML = `<span class="v3d-p-d" aria-hidden="true"></span><span class="v3d-p-t">${p.titulo}</span>`;
    b.setAttribute('aria-label', `${p.titulo}: ver foto y dato`);
    b.addEventListener('click', ev => { ev.stopPropagation(); detalle(p); });
    puntosC.append(b); return b;
  });
}

function cierra(){
  if (!activo) return;
  activo.parar(); activo = null; escena.innerHTML = ''; puntosC.innerHTML = '';
  capa.hidden = true; det.hidden = true; document.documentElement.classList.remove('v3d-on');
  volverA && volverA.focus();
}
$('.v3d-salir').addEventListener('click', cierra);
addEventListener('keydown', e => { if (e.key === 'Escape' && activo){ det.hidden ? cierra() : (det.hidden = true); } });

function falla(cfg){
  carga.textContent = 'No se ha podido cargar el visor en este dispositivo. Tienes todas las fotos de la unidad en la galería.';
  carga.classList.add('mal');
}

async function abre(cfg, boton, punto){
  volverA = boton; capa.hidden = false; capa.setAttribute('aria-label', `Visor 3D del ${cfg.nombre}`);
  document.documentElement.classList.add('v3d-on');
  carga.hidden = false; carga.classList.remove('mal'); carga.textContent = 'Cargando el visor…';
  $('.v3d-salir').focus();
  try { activo = cfg.tipo === 'glb' ? await abreGLB(cfg) : await abreSecuencia(cfg); }
  catch (err){ console.warn('visor', err); falla(cfg); activo = {parar(){}}; return; }
  carga.hidden = true;
  if (punto != null) activo.ir(punto);
}

/* --- modelo 3D --- */
async function abreGLB(cfg){
  const lienzo = document.createElement('canvas'); escena.append(lienzo);
  const s = await escenaGLB(lienzo, cfg);
  const {T, camera, controls} = s, botones = puntosDom(cfg), v = new T.Vector3(), n = new T.Vector3(), aCam = new T.Vector3();
  /* encuadre: la distancia se calcula para que el coche entero (unos 5,5 m de lado a lado en tres cuartos) quepa en cualquier pantalla */
  const dir0 = camera.position.clone().sub(controls.target).normalize(), d0 = camera.position.distanceTo(controls.target);
  let tocado = false;
  const ajusta = () => { s.tam(escena.clientWidth, escena.clientHeight);
    const hf = 2 * Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov) / 2) * camera.aspect), d = Math.max(d0, 3 / Math.tan(hf / 2));
    controls.maxDistance = Math.max(cfg.dmax || 9, d * 1.15);
    if (!tocado) camera.position.copy(controls.target).addScaledVector(dir0, d); };
  const ro = new ResizeObserver(ajusta); ro.observe(escena); ajusta();
  /* gira solo hasta que la persona lo toca: así se ve desde el primer segundo que es 3D */
  Object.assign(controls, {autoRotate: true, autoRotateSpeed: -.7});
  controls.addEventListener('start', () => { tocado = true; controls.autoRotate = false; });
  let vivo = true, anim = null;
  (function bucle(){
    if (!vivo) return;
    if (anim){ const k = Math.min(1, (performance.now() - anim.t0) / 700), e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(anim.de, anim.a, e); if (k === 1) anim = null; }
    controls.update(); s.render();
    cfg.puntos.forEach((p, i) => {
      v.set(...p.pos); n.set(...p.n); aCam.copy(camera.position).sub(v).normalize();
      const visible = n.dot(aCam) > .2; v.project(camera);
      const b = botones[i]; b.hidden = !visible || v.z > 1;
      b.style.transform = `translate(${(v.x + 1) / 2 * escena.clientWidth}px, ${(1 - v.y) / 2 * escena.clientHeight}px)`;
    });
    requestAnimationFrame(bucle);
  })();
  return {
    ir(i){ tocado = true; controls.autoRotate = false; const p = cfg.puntos[i]; anim = {t0: performance.now(), de: camera.position.clone(), a: new T.Vector3(...p.vista)}; setTimeout(() => detalle(p), 750); },
    parar(){ vivo = false; ro.disconnect(); s.controls.dispose(); s.cerrar(); }
  };
}

/* --- vuelta de 360° con fotogramas --- */
async function abreSecuencia(cfg){
  const total = cfg.fotogramas, fr = new Array(total);
  const img = document.createElement('img'); img.className = 'v3d-sec'; img.alt = ''; img.draggable = false; escena.append(img);
  const carga1 = i => fr[i] || (fr[i] = new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im.src); im.onerror = ko; im.src = cfg.ruta.replace('{n}', String(i).padStart(2, '0')); }));
  img.src = await carga1(0);
  for (let i = 1; i < total; i++) carga1(i).catch(() => {});
  const botones = puntosDom(cfg);
  let pos = 0, zoom = 1, ox = 0, oy = 0, vel = 0, vivo = true, anim = null;
  const pinta = async () => {
    const i = Math.round(pos);
    const src = await carga1(i).catch(() => null); if (src && Math.round(pos) === i) img.src = src;
    /* el coche ocupa el 60 % central del fotograma: se ajusta al ancho para que se vea entero en cualquier pantalla */
    const W = escena.clientWidth, H = escena.clientHeight, w = Math.min(W / .92, H * 16 / 9) , h = w * 9 / 16, x0 = (W - w) / 2, y0 = (H - h) / 2;
    Object.assign(img.style, {width: w + 'px', height: h + 'px', left: x0 + 'px', top: y0 + 'px', transform: `translate(${ox}px, ${oy}px) scale(${zoom})`});
    cfg.puntos.forEach((p, k) => {
      const b = botones[k], cerca = Math.abs(i - p.f) <= 2 && zoom < 1.2;
      b.hidden = !cerca;
      if (cerca) b.style.transform = `translate(${x0 + p.x * w}px, ${y0 + p.y * h}px)`;
    });
  };
  const fija = p => { pos = Math.max(0, Math.min(total - 1, p)); pinta(); };
  let toques = new Map(), d0 = 0, z0 = 1, xPrev = 0, tPrev = 0;
  const abajo = e => { escena.setPointerCapture(e.pointerId); toques.set(e.pointerId, e); vel = 0; anim = null; xPrev = e.clientX; tPrev = performance.now();
    if (toques.size === 2){ const [a, b] = [...toques.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = zoom; } };
  const mueve = e => {
    if (!toques.has(e.pointerId)) return; const prev = toques.get(e.pointerId); toques.set(e.pointerId, e);
    if (toques.size === 2){ const [a, b] = [...toques.values()]; zoom = Math.max(1, Math.min(cfg.zoomMax || 2.2, z0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d0)); if (zoom === 1){ ox = oy = 0; } pinta(); return; }
    if (zoom > 1){ ox += e.clientX - prev.clientX; oy += e.clientY - prev.clientY; pinta(); return; }
    const dx = e.clientX - xPrev, t = performance.now(); vel = dx / Math.max(1, t - tPrev); xPrev = e.clientX; tPrev = t;
    fija(pos - dx * total / (escena.clientWidth * 2));
  };
  const arriba = e => { toques.delete(e.pointerId);
    if (!toques.size && zoom === 1 && Math.abs(vel) > .15){ (function inercia(){ if (!vivo || toques.size || Math.abs(vel) < .01) return; fija(pos - vel * 12 * total / escena.clientWidth); vel *= .92; requestAnimationFrame(inercia); })(); } };
  const rueda = e => { e.preventDefault(); zoom = Math.max(1, Math.min(cfg.zoomMax || 2.2, zoom * (e.deltaY < 0 ? 1.12 : .89))); if (zoom === 1) ox = oy = 0; pinta(); };
  escena.addEventListener('pointerdown', abajo); escena.addEventListener('pointermove', mueve);
  escena.addEventListener('pointerup', arriba); escena.addEventListener('pointercancel', arriba);
  escena.addEventListener('wheel', rueda, {passive: false});
  const teclas = e => { if (e.key === 'ArrowLeft') fija(pos - 1); if (e.key === 'ArrowRight') fija(pos + 1); };
  addEventListener('keydown', teclas);
  pinta();
  /* da la vuelta sola (ida y vuelta, son unos 315°) hasta que la persona toca: los 4 puntos aparecen al pasar por su ángulo */
  let auto = true, sentido = 1;
  const paraAuto = () => { auto = false; };
  escena.addEventListener('pointerdown', paraAuto); escena.addEventListener('wheel', paraAuto);
  (function gira(){ if (!vivo || !auto) return; const cerca = cfg.puntos.some(q => Math.abs(pos - q.f) < 2.5); let p = pos + sentido * (cerca ? .05 : .22);
    if (p >= total - 1 || p <= 0){ sentido = -sentido; p = Math.max(0, Math.min(total - 1, p)); }
    fija(p); requestAnimationFrame(gira); })();
  return {
    ir(k){ auto = false; const p = cfg.puntos[k], de = pos, t0 = performance.now(); zoom = 1; ox = oy = 0;
      (function paso(){ const q = Math.min(1, (performance.now() - t0) / 600); fija(de + (p.f - de) * (1 - Math.pow(1 - q, 3))); if (q < 1 && vivo) requestAnimationFrame(paso); else setTimeout(() => detalle(p), 120); })(); },
    parar(){ vivo = false; removeEventListener('keydown', teclas); }
  };
}

/* ---------- enganche en la ficha ---------- */
document.querySelectorAll('[data-visor]').forEach(sec => {
  const cfg = JSON.parse(sec.dataset.visor);
  sec.querySelector('.v3d-abrir').addEventListener('click', e => abre(cfg, e.currentTarget));
  sec.querySelectorAll('[data-punto]').forEach(b => b.addEventListener('click', () => abre(cfg, b, +b.dataset.punto)));
});
