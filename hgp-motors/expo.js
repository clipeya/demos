// expo.js · un solo espacio real: el vídeo entra desde la fachada hasta la nave y se para en la plataforma real;
// con cada gesto de scroll aparece sobre esa plataforma el holograma de un coche (modelo sacado de su foto real),
// con su nombre y su precio. Sin túnel ni sala 3D aparte.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';

const $ = id => document.getElementById(id);
const {coches, eur, valor} = window.TUNEL;
const N = coches.length;
const MODELOS = window.MODELOS_COCHE || {};
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = x => Math.min(Math.max(x, 0), 1);
const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const sec = $('paseo'), v = $('paseoVideo'), poster = $('paseoPoster'), plat = $('paseoPlataforma');
const texto = $('paseoTexto'), fin = $('paseoFin'), pista = $('paseoPista'), sombra = $('paseoSombra');
const ficha = $('fichaTunel'), barraProg = $('barraTunel'), lienzo = $('lienzo');

// tramos en pantallas de scroll
const VIDEO = 2.4, PLATAFORMA = .5, INICIO = VIDEO + PLATAFORMA + .2;
sec.style.height = ((INICIO + N + .6) * 100) + 'vh';

// imagen horizontal o vertical (móvil), con la plataforma medida en píxeles de la imagen
const vert = matchMedia('(max-aspect-ratio: 1/1)').matches;
const IMG = vert ? {w: 540, h: 960, cx: 272, cy: 720, a: 424} : {w: 1280, h: 720, cx: 641, cy: 540, a: 318};
const suf = vert ? 'v' : 'h';
poster.src = 'paseo/inicio_' + suf + '.jpg'; plat.src = 'paseo/plataforma_' + suf + '.jpg';
v.src = 'paseo/paseo_' + suf + '.mp4'; v.muted = true;
let dur = 7.9, listoV = false, tVideo = 0;
v.addEventListener('loadedmetadata', () => { dur = v.duration || dur; });
v.addEventListener('canplay', () => { listoV = true; poster.style.opacity = 0; }, {once: true});
const desbloquea = () => { const pr = v.play(); pr && pr.then(() => v.pause()).catch(() => {}); removeEventListener('touchstart', desbloquea); };
addEventListener('touchstart', desbloquea, {passive: true});
v.load();

// ---------- hologramas ----------
const render = new THREE.WebGLRenderer({canvas: lienzo, antialias: true, alpha: false});
render.setPixelRatio(Math.min(devicePixelRatio, 1.5));
render.setClearColor(0x000000, 1);
const escena = new THREE.Scene();
const ASPECTO = 1.5, R = 2.7, ELEV = 11.2 * Math.PI / 180, DIST = 15;
const camara = new THREE.PerspectiveCamera(22, ASPECTO, .1, 100);
camara.position.set(0, DIST * Math.sin(ELEV), DIST * Math.cos(ELEV));
camara.lookAt(0, 1.05, 0); camara.updateMatrixWorld(); camara.updateProjectionMatrix();
// dónde caen el centro y el borde de la plataforma en el lienzo (fracciones), para encajarlo sobre la foto
const p0 = new THREE.Vector3(0, 0, 0).project(camara), pR = new THREE.Vector3(R, 0, 0).project(camara);
const O = {x: (p0.x + 1) / 2, y: (1 - p0.y) / 2, r: (pR.x - p0.x) / 2};

const COLOR = new THREE.Color('#ff3b3b');
const vertHolo = `varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const fragHolo = `uniform vec3 uColor; uniform float uT; uniform float uAparece;
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  float tope = uAparece * 1.9 - .15;
  if (vW.y > tope) discard;
  vec3 n = length(vN) > 1e-4 ? normalize(vN) : vec3(0., 1., 0.);
  float f = pow(clamp(1. - abs(dot(n, normalize(vV))), 0., 1.), 2.);
  float lineas = .6 + .4 * sin(vW.y * 80. - uT * 5.);
  float borde = smoothstep(.12, 0., tope - vW.y) * step(uAparece, .999);
  float a = (.05 + f * .9) * lineas + borde;
  vec3 c = mix(uColor, vec3(1.), f * .35) * (.5 + f * 1.3 + borde * 2.);
  gl_FragColor = vec4(c * a, 1.);
}`;
const uni = {uColor: {value: COLOR}, uT: {value: 0}, uAparece: {value: 0}};
const mat = new THREE.ShaderMaterial({uniforms: uni, vertexShader: vertHolo, fragmentShader: fragHolo,
  blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.FrontSide});
// haz de luz que sube desde la plataforma
const cono = new THREE.Mesh(new THREE.CylinderGeometry(R * .92, R * .98, 2.6, 64, 1, true), new THREE.ShaderMaterial({
  uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec3 uColor; uniform float uAparece; uniform float uT; varying vec2 vUv;
    void main(){ float a = pow(clamp(1. - vUv.y, 0., 1.), 3.) * .22 * uAparece * (.85 + .15 * sin(vUv.x * 90. + uT * 2.));
      gl_FragColor = vec4(uColor * a, 1.); }`}));
cono.position.y = 1.3; escena.add(cono);

const giro = new THREE.Group(); escena.add(giro);
const piezas = new Array(N).fill(null);
const loader = new GLTFLoader();
const draco = new DRACOLoader(); draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
loader.setDRACOLoader(draco);
function encaja(m){
  m.traverse(o => { if (o.isMesh){ if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = mat; o.frustumCulled = false; } });
  const caja = new THREE.Box3().setFromObject(m), tam = caja.getSize(new THREE.Vector3()), c = caja.getCenter(new THREE.Vector3());
  const g = new THREE.Group(); g.add(m); m.position.set(-c.x, -caja.min.y, -c.z);
  if (tam.z > tam.x) g.rotation.y = Math.PI / 2;
  const h = new THREE.Group(); h.add(g); h.scale.setScalar(4.4 / (Math.max(tam.x, tam.z) || 1)); h.visible = false;
  return h;
}
coches.forEach((c, i) => {
  const url = MODELOS[i] || MODELOS[i % Object.keys(MODELOS).length]; if (!url) return;
  loader.load(url, gltf => { piezas[i] = encaja(gltf.scene); giro.add(piezas[i]); });
});

let anchoL = 0, altoL = 0;
function coloca(){
  const W = innerWidth, H = innerHeight, s = Math.max(W / IMG.w, H / IMG.h);
  const CX = (W - IMG.w * s) / 2 + IMG.cx * s, CY = (H - IMG.h * s) / 2 + IMG.cy * s, A = IMG.a * s;
  anchoL = A / O.r; altoL = anchoL / ASPECTO;
  Object.assign(lienzo.style, {width: anchoL + 'px', height: altoL + 'px', left: (CX - O.x * anchoL) + 'px', top: (CY - O.y * altoL) + 'px'});
  render.setSize(anchoL, altoL, false);
}
coloca(); addEventListener('resize', coloca);

// ---------- ficha del coche ----------
let actual = -1;
function ponFicha(i){
  if (i === actual) return; actual = i;
  ficha.classList.remove('ver');
  if (i < 0) return;
  const c = coches[i];
  setTimeout(() => {
    if (actual !== i) return;
    $('ftNum').innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b> / ${String(N).padStart(2, '0')} · en exposición`;
    $('ftNombre').textContent = c.nombre;
    $('ftDatos').innerHTML = [c.anio, c.km, c.cv].filter(Boolean).map(t => `<span>${t}</span>`).join('');
    $('ftPrecio').textContent = eur(valor(c));
    ficha.classList.add('ver');
  }, 120);
}
$('ftLoQuiero').addEventListener('click', () => actual >= 0 && window.abreFicha(coches[actual]));
$('ftVer').addEventListener('click', () => actual >= 0 && window.abreFicha(coches[actual]));

// ---------- bucle ----------
let visible = true;
new IntersectionObserver(e => visible = e[0].isIntersecting).observe(sec);
let uSuave = 0;
function bucle(t){
  requestAnimationFrame(bucle);
  if (!visible || document.hidden) return;
  const r = sec.getBoundingClientRect();
  const u = Math.max(0, -r.top / innerHeight);
  uSuave += (u - uSuave) * (quieto ? 1 : .18);
  const k = uSuave;
  // vídeo: fachada → nave
  const obj = sm(.05, VIDEO, k) * (dur - .05);
  tVideo += (obj - tVideo) * (quieto ? 1 : .5);
  if (listoV && Math.abs(v.currentTime - tVideo) > .03 && !v.seeking) v.currentTime = tVideo;
  plat.style.opacity = sm(VIDEO - .1, VIDEO + .3, k);
  texto.style.opacity = 1 - sm(.05, .35, k); texto.style.transform = `translateY(${-30 * sm(.05, .35, k)}px)`;
  pista.style.opacity = 1 - sm(.02, .12, k);
  fin.style.opacity = sm(VIDEO + .25, VIDEO + .45, k) * (1 - sm(INICIO - .15, INICIO + .1, k));
  sombra.style.opacity = sm(VIDEO + .4, INICIO + .1, k);
  // coche que toca y cuánto se ha formado
  const x = k - INICIO, i = Math.min(Math.max(Math.floor(x), 0), N - 1), f = x - i;
  let aparece = x < 0 ? 0 : sm(0, .3, f) * (i === N - 1 ? 1 : 1 - sm(.82, .98, f));
  if (quieto && x >= 0) aparece = 1;
  piezas.forEach((p, j) => { if (p) p.visible = j === i; });
  uni.uAparece.value = aparece; uni.uT.value = t / 1000;
  if (!quieto) giro.rotation.y = t / 1000 * .3;
  ponFicha(x >= 0 && f > .28 && (i === N - 1 || f < .86) ? i : -1);
  barraProg.style.width = (cl(x / N) * 100) + '%';
  lienzo.style.opacity = x > -.3 ? 1 : 0;
  render.render(escena, camara);
}
requestAnimationFrame(bucle);
