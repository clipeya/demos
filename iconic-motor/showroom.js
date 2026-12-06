// showroom.js · concesionario en 3D que se recorre con el scroll: entras por la puerta de cristal,
// avanzas por la nave y te paras delante de cada proyector, donde el coche aparece en holograma a color
// (modelos de ejemplo; el color sale de la foto real del coche, que no se enseña) con su nombre y precio.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const {coches, eur, valor} = window.TUNEL;
const D = window.DATOS;
const $ = id => document.getElementById(id);
const seccion = $('tunel'), lienzo = $('lienzo');
const movil = matchMedia('(max-width: 900px)').matches;
const ligero = movil || (navigator.hardwareConcurrency || 8) <= 4;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

const PASO = 11, INICIO = 10, LADO = 3.4;
const N = coches.length;
const FONDO = INICIO + (N - 1) * PASO + 12;
seccion.style.height = (N * 100 + 140) + 'vh';

const render = new THREE.WebGLRenderer({canvas: lienzo, antialias: !ligero, powerPreference: 'high-performance'});
render.setPixelRatio(Math.min(devicePixelRatio, ligero ? 1.25 : 1.75));
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 1.0;
render.outputColorSpace = THREE.SRGBColorSpace;
const escena = new THREE.Scene();
escena.background = new THREE.Color(0x050608);
escena.fog = new THREE.Fog(0x050608, 14, 44);
const pmrem = new THREE.PMREMGenerator(render);
escena.environment = pmrem.fromScene(new RoomEnvironment(render), .04).texture;
const camara = new THREE.PerspectiveCamera(movil ? 60 : 46, 1, .1, 120);

const acento = new THREE.Color(D.acento);
const ANCHO = 16, ALTO = 7;

// suelo: espejo en ordenador, brillante en móvil
const largoNave = FONDO + 20;
if (!ligero){
  const espejo = new Reflector(new THREE.PlaneGeometry(ANCHO, largoNave), {textureWidth: innerWidth * .6, textureHeight: innerHeight * .6, color: 0x777777});
  espejo.rotation.x = -Math.PI / 2; espejo.position.set(0, -.01, -largoNave / 2 + 8); escena.add(espejo);
}
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, largoNave), new THREE.MeshStandardMaterial({color: 0x0c0d10, roughness: .28, metalness: .2, transparent: !ligero, opacity: ligero ? 1 : .82}));
suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, 0, -largoNave / 2 + 8); escena.add(suelo);

// paredes, techo y luces lineales
const matPared = new THREE.MeshStandardMaterial({color: 0x101216, roughness: .8});
[-1, 1].forEach(s => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(largoNave, ALTO), matPared);
  p.rotation.y = -s * Math.PI / 2; p.position.set(s * ANCHO / 2, ALTO / 2, -largoNave / 2 + 8); escena.add(p);
});
const techo = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, largoNave), new THREE.MeshStandardMaterial({color: 0x0a0b0d, roughness: 1}));
techo.rotation.x = Math.PI / 2; techo.position.set(0, ALTO, -largoNave / 2 + 8); escena.add(techo);
const matLuz = new THREE.MeshBasicMaterial({color: 0xffffff});
[-4.5, 0, 4.5].forEach(x => {
  const l = new THREE.Mesh(new THREE.PlaneGeometry(.18, largoNave), matLuz);
  l.rotation.x = Math.PI / 2; l.position.set(x, ALTO - .02, -largoNave / 2 + 8); escena.add(l);
});
const matAleta = new THREE.MeshBasicMaterial({color: acento});
for (let z = 2; z > -largoNave + 8; z -= 3){
  [-1, 1].forEach(s => { const a = new THREE.Mesh(new THREE.BoxGeometry(.06, ALTO * .7, .06), matAleta); a.position.set(s * (ANCHO / 2 - .05), ALTO * .42, z); escena.add(a); });
}
escena.add(new THREE.HemisphereLight(0xffffff, 0x222222, .5));

// fondo: nombre del concesionario en luz
function rotulo(texto, color, w, h){
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 230px Archivo, Arial Black, sans-serif'; g.shadowColor = color; g.shadowBlur = 40; g.fillText(texto, 1024, 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t, transparent: true}));
}
const fondoNombre = rotulo(D.nombre.toUpperCase(), '#ffffff', 12, 3);
fondoNombre.position.set(0, 4.2, -FONDO); escena.add(fondoNombre);
const pared = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), matPared); pared.position.set(0, ALTO / 2, -FONDO - .05); escena.add(pared);

// fachada de cristal con puertas que se abren (no se pone si la web empieza con el paseo en vídeo real)
const SIN_FACHADA = !!window.SIN_FACHADA;
const matCristal = new THREE.MeshPhysicalMaterial({color: 0x9fb4c0, metalness: 0, roughness: .05, transparent: true, opacity: .16, envMapIntensity: 1.5});
const matMarco = new THREE.MeshStandardMaterial({color: 0x1b1d22, metalness: .8, roughness: .3});
const puertas = [];
[-1, 1].forEach(s => {
  const g = new THREE.Group();
  const v = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.2), matCristal); v.position.y = 1.6; g.add(v);
  const m = new THREE.Mesh(new THREE.BoxGeometry(2.04, .06, .06), matMarco); m.position.y = 3.22; g.add(m);
  const m2 = m.clone(); m2.position.y = .02; g.add(m2);
  g.position.set(s * 1, 0, 3); if (!SIN_FACHADA){ escena.add(g); puertas.push({g, s}); }
});
if (!SIN_FACHADA){
  [-1, 1].forEach(s => { const f = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO / 2 - 2, ALTO), matCristal); f.position.set(s * (ANCHO / 4 + 1), ALTO / 2, 3); escena.add(f); });
  const cartel = rotulo(D.nombre.toUpperCase(), D.acento, 5, 1.25); cartel.position.set(0, 4, 3.05); escena.add(cartel);
}

// coches en holograma a color sobre su proyector (dos modelos de ejemplo que se alternan)
const loader = new GLTFLoader();
const draco = new DRACOLoader(); draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
loader.setDRACOLoader(draco);
const plataformas = [];

function colorDeFoto(img){
  const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 40, 30);
  const d = g.getImageData(8, 10, 24, 14).data; let r = 0, gg = 0, b = 0, peso = 0;
  for (let i = 0; i < d.length; i += 4){
    const max = Math.max(d[i], d[i + 1], d[i + 2]), min = Math.min(d[i], d[i + 1], d[i + 2]);
    const w = 1 + (max - min) / 40;
    r += d[i] * w; gg += d[i + 1] * w; b += d[i + 2] * w; peso += w;
  }
  const col = new THREE.Color(`rgb(${Math.round(r / peso)},${Math.round(gg / peso)},${Math.round(b / peso)})`), hsl = {};
  col.getHSL(hsl);
  return hsl.s < .18 ? null : col.setHSL(hsl.h, Math.max(.75, hsl.s), .55);   // gris/blanco/negro → color de la paleta
}
const PALETA = ['#38d6ff', '#ff3b5c', '#ffc23a', '#7c5cff', '#2bf0a8', '#ff7a2b'];

const vertHolo = `varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const fragHolo = `uniform vec3 uColor; uniform float uT; uniform float uAparece; uniform float uBase;
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  float h = vW.y - uBase, tope = uAparece * 1.9 - .15;
  if (h > tope) discard;
  vec3 n = length(vN) > 1e-4 ? normalize(vN) : vec3(0., 1., 0.);
  float f = pow(clamp(1. - abs(dot(n, normalize(vV))), 0., 1.), 2.2);
  float lineas = .55 + .45 * sin(vW.y * 90. - uT * 5.);
  float barrido = smoothstep(.12, 0., abs(fract(h * .45 - uT * .35) - .5) - .38);
  float borde = smoothstep(.12, 0., tope - h) * step(uAparece, .999);
  float parpadeo = .92 + .08 * sin(uT * 37.) * sin(uT * 11.);
  float a = (.012 + f * .42) * lineas + barrido * .05 + borde * .6;
  gl_FragColor = vec4(clamp(uColor * (.6 + f * 1.1 + borde * 2.), 0., 3.), clamp(a * parpadeo, 0., 1.));
}`;
const vertCono = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const fragCono = `uniform vec3 uColor; uniform float uT; uniform float uAparece; varying vec2 vUv;
void main(){ float a = pow(clamp(1. - vUv.y, 0., 1.), 2.5) * .12 * uAparece * (.85 + .15 * sin(vUv.x * 80. + uT * 2.));
  gl_FragColor = vec4(uColor, a); }`;

const texCarga = new THREE.TextureLoader();
coches.forEach((c, i) => {
  const s = i % 2 === 0 ? -1 : 1, z = -(INICIO + i * PASO);
  const color = new THREE.Color(PALETA[i % PALETA.length]);
  const grupo = new THREE.Group(); grupo.position.set(s * LADO, 0, z); escena.add(grupo);
  // proyector
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.85, .22, 64), new THREE.MeshStandardMaterial({color: 0x101216, metalness: .8, roughness: .22}));
  base.position.y = .11; grupo.add(base);
  const uni = {uColor: {value: color}, uT: {value: 0}, uAparece: {value: 0}, uBase: {value: .23}};
  const matAro = new THREE.MeshBasicMaterial({color, toneMapped: false});
  [2.78, 2.2, 1.4].forEach((r, k) => {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(r, k ? .012 : .03, 8, 128), matAro);
    aro.rotation.x = Math.PI / 2; aro.position.y = .225; grupo.add(aro);
  });
  const disco = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshBasicMaterial({color, transparent: true, opacity: .1, toneMapped: false, depthWrite: false}));
  disco.rotation.x = -Math.PI / 2; disco.position.y = .224; grupo.add(disco);
  const cono = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 2.8, 64, 1, true),
    new THREE.ShaderMaterial({uniforms: uni, vertexShader: vertCono, fragmentShader: fragCono, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}));
  cono.position.y = 1.62; grupo.add(cono);
  const luz = new THREE.PointLight(color, 6, 7, 1.6); luz.position.y = 1; grupo.add(luz);
  const giro = new THREE.Group(); giro.position.y = .23; grupo.add(giro);
  const mat = new THREE.ShaderMaterial({uniforms: uni, vertexShader: vertHolo, fragmentShader: fragHolo, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, toneMapped: false});
  // color del coche real (sale de su foto, que no se enseña)
  texCarga.load(c.foto, tex => { try { const col = colorDeFoto(tex.image); if (col){ color.copy(col); } } catch (e) {} tex.dispose(); });
  plataformas.push({grupo, giro, mat, uni, luz, z, s, aparece: 0});
});

const MODELOS = [{url: 'ferrari.glb', escala: 1.15, dz: 0}, {url: 'concept.glb', escala: 1.0, dz: -.24}];
// window.MODELOS_COCHE = {indice_en_la_sala: 'archivo.glb'}: modelo 3D sacado de la foto real de ese coche
const PROPIOS = window.MODELOS_COCHE || {};
function ponModelo(p, objeto){
  objeto.traverse(o => { if (o.isMesh){ if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = p.mat; o.frustumCulled = false; } });
  const pivote = new THREE.Group(); pivote.add(objeto); pivote.rotation.y = p.s * .6;
  p.giro.add(pivote);
}
const totalModelos = MODELOS.length + Object.keys(PROPIOS).length;
let cargados = 0;
const listo = () => { if (++cargados >= totalModelos) $('cargando')?.remove(); };
MODELOS.forEach((m, k) => loader.load(m.url, gltf => {
  const modelo = gltf.scene;
  plataformas.forEach((p, i) => {
    if (PROPIOS[i] || i % MODELOS.length !== k) return;
    const copia = modelo.clone(true);
    copia.scale.setScalar(m.escala); copia.position.z = m.dz;
    ponModelo(p, copia);
  });
  listo();
}, undefined, listo));
Object.entries(PROPIOS).forEach(([i, url]) => loader.load(url, gltf => {
  const p = plataformas[+i]; if (!p){ listo(); return; }
  const m = gltf.scene, caja = new THREE.Box3().setFromObject(m), tam = caja.getSize(new THREE.Vector3()), centro = caja.getCenter(new THREE.Vector3());
  const largo = Math.max(tam.x, tam.z) || 1, esc = 4.5 / largo;
  const ajuste = new THREE.Group(); ajuste.add(m);
  m.position.set(-centro.x, -caja.min.y, -centro.z);
  if (tam.x > tam.z) m.rotation.y = 0; else ajuste.rotation.y = Math.PI / 2;
  ajuste.scale.setScalar(esc);
  ponModelo(p, ajuste);
  listo();
}, undefined, listo));

// brillo de los hologramas (solo en ordenador)
let compositor = null, brillo = null;
if (!ligero){
  compositor = new EffectComposer(render);
  compositor.addPass(new RenderPass(escena, camara));
  brillo = new UnrealBloomPass(new THREE.Vector2(256, 256), .45, .35, .82);
  compositor.addPass(brillo); compositor.addPass(new OutputPass());
}
function ajusta(){
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  render.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
  if (compositor){ compositor.setPixelRatio(render.getPixelRatio()); compositor.setSize(w, h); }
}
ajusta(); addEventListener('resize', ajusta);

// recorrido: fuera → puerta → una parada por coche (30 % quieto, 55 % andando, 15 % quieto)
const FUERA = SIN_FACHADA ? {x: 0, y: 1.7, z: 1, mx: 0, mz: -INICIO} : {x: 0, y: 1.7, z: 11, mx: 0, mz: 0};
function parada(i){
  const p = plataformas[i];
  return {x: -p.s * 1.6, y: 1.65, z: p.z + 5.4, mx: p.s * LADO, mz: p.z};
}
function poseDeX(x){
  const tramos = N, u = Math.min(x, 1) * tramos;
  const i = Math.min(Math.floor(u), tramos - 1), f = u - i;
  const A = i === 0 ? FUERA : parada(i - 1), B = parada(i);
  const k = i === 0 ? Math.min(f / .8, 1) : (f < .3 ? 0 : f > .85 ? 1 : (f - .3) / .55);
  const t = k * k * (3 - 2 * k);
  const L = (a, b) => a + (b - a) * t;
  return {x: L(A.x, B.x), y: L(A.y, B.y), z: L(A.z, B.z), mx: L(A.mx, B.mx), mz: L(A.mz, B.mz), puerta: i === 0 ? Math.min(f / .45, 1) : 1, parado: i === 0 ? (f >= .8 ? 0 : -1) : (f > .85 ? i : (f < .3 ? i - 1 : -1)), i};
}
let objetivo = poseDeX(0), pose = {...objetivo}, total = 1;
function progreso(){
  total = seccion.offsetHeight - innerHeight;
  const x = Math.min(Math.max(-seccion.getBoundingClientRect().top / total, 0), 1);
  objetivo = poseDeX(x);
  $('barraTunel').style.width = (x * 100) + '%';
}
addEventListener('scroll', progreso, {passive: true}); progreso();

let mx = 0, my = 0, lx = 0, ly = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

const ficha = $('fichaTunel'), intro = $('intro'), pista = $('pista');
let actual = -2;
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
    ficha.classList.toggle('derecha', plataformas[i].s < 0);
    ficha.classList.add('ver');
  }, 200);
}
$('ftLoQuiero').addEventListener('click', () => actual >= 0 && window.abreFicha(coches[actual]));
$('ftVer').addEventListener('click', () => actual >= 0 && window.abreFicha(coches[actual]));

let visible = true, oculto = false, ultimo = performance.now();
new IntersectionObserver(e => visible = e[0].isIntersecting).observe(seccion);
document.addEventListener('visibilitychange', () => oculto = document.hidden);
const mira = new THREE.Vector3();

function bucle(t){
  requestAnimationFrame(bucle);
  const dt = Math.min((t - ultimo) / 1000, .05); ultimo = t;
  if (!visible || oculto) return;
  const k = quieto ? 1 : Math.min(1, dt * 6);
  for (const c of ['x', 'y', 'z', 'mx', 'mz', 'puerta']) pose[c] += (objetivo[c] - pose[c]) * k;
  lx += ((quieto ? 0 : mx) - lx) * .05; ly += ((quieto ? 0 : my) - ly) * .05;
  camara.position.set(pose.x + lx * .6, pose.y - ly * .3, pose.z);
  mira.set(pose.mx + lx * 2.5, .9 - ly * .8, pose.mz);
  camara.lookAt(mira);
  puertas.forEach(p => p.g.position.x = p.s * (1 + pose.puerta * 2.1));
  const s = t / 1000;
  plataformas.forEach(p => {
    const d = Math.abs(pose.z - p.z);
    p.grupo.visible = d < 40;
    if (!quieto) p.giro.rotation.y = s * .25 + p.s;
    const meta = d < 18 ? 1 : 0;
    p.aparece += (meta - p.aparece) * Math.min(1, dt * (meta ? .9 : 3));
    if (quieto) p.aparece = meta;
    p.uni.uAparece.value = p.aparece; p.uni.uT.value = s;
    p.luz.intensity = 6 * p.aparece;
  });
  const llegado = Math.abs(objetivo.z - pose.z) < .6;
  ponFicha(objetivo.parado >= 0 && llegado ? objetivo.parado : -1);
  intro.classList.toggle('fuera', pose.z < 8);
  pista.style.opacity = pose.z < 8 ? 0 : 1;
  compositor ? compositor.render() : render.render(escena, camara);
}
requestAnimationFrame(bucle);
