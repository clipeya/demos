// galeria.js · V5 3D de la landing de Gerard León (three.js r160 LOCAL, vendor/, sin CDN).
// Qué hace: calco de la galería circular 3D de Clipeya v4 (WEB_V4_GALERIA_23NOV/web/app.js): anillo de 2 filas con las grabaciones
// y capturas reales de sus trabajos (Cobari, panel de clientes, Nolessia), cámara guiada por el scroll (desde arriba → dentro, delante
// de cada pantalla → por el túnel que sale de un hueco del anillo → portal del contacto). Las pantallas giran con el anillo en el inicio
// y se pueden mirar arrastrando (gira la cámara alrededor de la pantalla enfocada y vuelve sola).
// Entra: secciones con data-vista («arriba», «sala:ángulo:fila», «obra:id:fila», «tunel», «portal»). Sale: lienzo #escena.
// Respaldo: si WebGL falla o va a menos de 20 fps de media (salvo ?3d=1), se quita el lienzo y la página queda con imágenes fijas (html.sin3d).
// Prueba: servir por http (python -I herramientas/probar.py), ?3d=1 fuerza el 3D; window.__galeria.listo() / .fps().
import * as THREE from './vendor/three.module.min.js';

const H = document.documentElement;
const lienzo = document.getElementById('escena');
const forzado = new URLSearchParams(location.search).get('3d') === '1';
const token = (n) => getComputedStyle(H).getPropertyValue(n).trim();
const C = { fondo: token('--fondo'), tarjeta: token('--tarjeta'), rosa: token('--rosa'), oro: token('--oro'), crema: token('--crema') };

export function iniciar() {
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { renderer = null; }
  if (!renderer) return respaldo('sin WebGL');
  arrancar(renderer).catch((e) => respaldo('fallo: ' + (e && e.message)));
}

function respaldo(motivo) {
  H.classList.remove('con3d'); H.classList.add('sin3d');
  if (lienzo) lienzo.remove();
  window.__galeria = { listo: () => false, motivo };
}

async function arrancar(renderer) {
  const V3 = THREE.Vector3;
  const estrecho = () => innerWidth / innerHeight < 0.8;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, estrecho() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(new THREE.Color(C.fondo), 10, 30);
  const camara = new THREE.PerspectiveCamera(50, 1, 0.1, 140);

  // ---------- las obras (solo trabajos reales de Gerard; sin capturas con importes) ----------
  const R = 6.2, ALTO = 3.0, FILAS = [1.6, 4.85];
  const AM = 420 / 909;
  // V5 vuelta 2: solo material sin datos personales ni importes (Cobari recortado antes de «Quiénes somos»; Nolessia sin precios ni email)
  const G = window.GAL, OBRAS = { hueco: { a: 1.15 } };
  for (const [id, o] of Object.entries(G.obras)) OBRAS[id] = { a: 1.6, ...o };
  const FILA_A = G.filaA, FILA_B = G.filaB;

  const gestor = new THREE.LoadingManager();
  const cargador = new THREE.TextureLoader(gestor);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texturas = new Map();
  const videos = [];
  const voltear = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; t.anisotropy = maxAniso; return t; };
  const derecha = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
  function textura(id) {
    if (!texturas.has(id)) texturas.set(id, voltear(cargador.load(OBRAS[id].src)));
    return texturas.get(id);
  }

  const anillo = new THREE.Group(); escena.add(anillo);
  const matDorso = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.tarjeta), side: THREE.FrontSide });
  const paneles = [];
  let huecoAng = 0;

  function colocarFila(lista, y, fila, desfase) {
    const anchos = lista.map((id) => ALTO * OBRAS[id].a);
    const total = anchos.reduce((s, w) => s + w, 0);
    const sep = (2 * Math.PI * R - total) / lista.length / R;
    let ang = desfase;
    lista.forEach((id, i) => {
      const len = anchos[i] / R, inicio = ang + sep / 2;
      if (id === 'hueco') { huecoAng = inicio + len / 2; ang += len + sep; return; }
      const segs = Math.max(6, Math.ceil(len * 28));
      const mat = new THREE.MeshBasicMaterial({ map: textura(id), side: THREE.BackSide, color: new THREE.Color(0.6, 0.6, 0.6) });
      // desenfoque barato de lo que no es el foco: sesgo de mipmap (sin postproceso), igual que Clipeya v4
      const desenfoque = { value: 0 };
      mat.onBeforeCompile = (s) => {
        s.uniforms.uDes = desenfoque;
        s.fragmentShader = 'uniform float uDes;\n' + s.fragmentShader.replace('#include <map_fragment>',
          THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, uDes )'));
      };
      const cara = new THREE.Mesh(new THREE.CylinderGeometry(R, R, ALTO, segs, 1, true, inicio, len), mat);
      const dorso = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, ALTO, segs, 1, true, inicio, len), matDorso);
      cara.position.y = dorso.position.y = y;
      anillo.add(cara, dorso);
      paneles.push({ id, fila, mat, cara, desenfoque, centro: inicio + len / 2, y, ancho: anchos[i], brillo: 0.6 });
      ang += len + sep;
    });
  }
  colocarFila(FILA_A, FILAS[0], 0, 0);
  colocarFila(FILA_B, FILAS[1], 1, 0.31);

  // vídeos reales: el póster primero; cuando el vídeo tiene un fotograma, pasa a vídeo
  for (const id of Object.keys(OBRAS).filter((k) => OBRAS[k].video)) {
    const v = document.createElement('video');
    Object.assign(v, { src: OBRAS[id].video, muted: true, loop: true, playsInline: true, preload: 'none' });
    v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.dataset.id = id;
    let puesto = false;
    const poner = () => {
      if (puesto) return; puesto = true;
      const tv = voltear(new THREE.VideoTexture(v));
      paneles.filter((p) => p.id === id).forEach((p) => { p.mat.map = tv; p.mat.needsUpdate = true; });
    };
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(poner); else v.addEventListener('playing', poner, { once: true });
    videos.push(v);
  }
  let empezado = false;
  const reproducir = () => { empezado = true; };

  // ---------- suelo, raya y halo (rosa y oro de la marca como luz) ----------
  function canvasRadial(tam, paradas) {
    const c = document.createElement('canvas'); c.width = c.height = tam;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(tam / 2, tam / 2, 0, tam / 2, tam / 2, tam / 2);
    paradas.forEach(([p, col]) => gr.addColorStop(p, col)); g.fillStyle = gr; g.fillRect(0, 0, tam, tam);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const rgbaDe = (hex) => { const c = new THREE.Color(hex); return (a) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`; };
  const rosa = rgbaDe(C.rosa), oro = rgbaDe(C.oro);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(R * 1.9, 72),
    new THREE.MeshBasicMaterial({ map: canvasRadial(512, [[0, rosa(0.42 * G.suelo)], [0.22, rosa(0.16 * G.suelo)], [0.55, rosa(0.04 * G.suelo)], [1, rosa(0)]]), transparent: true, depthWrite: false }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = 0.01; escena.add(suelo);
  const raya = new THREE.Mesh(new THREE.RingGeometry(R - 0.03, R + 0.03, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.oro), transparent: true, opacity: 0.4 }));
  raya.rotation.x = -Math.PI / 2; raya.position.y = 0.02; escena.add(raya);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: canvasRadial(256, [[0, rosa(0.55)], [0.5, rosa(0.16)], [1, rosa(0)]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  escena.add(halo);
  let haloDe = null;

  // V6: partículas redondas con brillo (textura radial) en vez de cuadrados; el tamaño cambia con la profundidad (sizeAttenuation)
  const punto = canvasRadial(64, [[0, 'rgba(255,248,236,1)'], [0.22, 'rgba(255,240,224,.55)'], [0.5, 'rgba(255,236,220,.12)'], [1, 'rgba(255,236,220,0)']]);
  const N = 240, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = Math.sqrt((i * 0.6180339 * 7) % 1) * (R - 0.4), a = i * 2.39996;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = ((i * 0.377) % 1) * 7; pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const polvoGeo = new THREE.BufferGeometry(); polvoGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const polvo = new THREE.Points(polvoGeo, new THREE.PointsMaterial({ map: punto, color: new THREE.Color(C.crema), size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  escena.add(polvo);

  // ---------- el túnel: sale del hueco de la fila de abajo hacia fuera ----------
  const dirT = new V3(Math.sin(huecoAng), 0, Math.cos(huecoAng));
  const boca = dirT.clone().multiplyScalar(R).setY(FILAS[0]);
  const L = 34, RT = 1.42;
  const P = (z, dy = 0) => boca.clone().addScaledVector(dirT, z).setY(FILAS[0] + dy);
  const tubo = new THREE.Group(); tubo.position.copy(boca); tubo.lookAt(P(1)); escena.add(tubo);
  // marco del hueco (portal de oro) visible desde el anillo
  const marco = new THREE.Mesh(new THREE.TorusGeometry(RT + 0.06, 0.014, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.oro), transparent: true, opacity: 0.6 }));
  marco.position.copy(boca); marco.lookAt(P(1)); escena.add(marco);
  const anillos = [];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(RT, i % 4 === 0 ? 0.011 : 0.006, 6, 72),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 4 === 0 ? C.oro : C.rosa), transparent: true, opacity: i % 4 === 0 ? 0.42 : 0.26 }));
    m.position.z = 0.6 + i * 0.84; m.userData.op = m.material.opacity; tubo.add(m); anillos.push(m);
  }
  const lin = [];
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; lin.push(Math.cos(a) * RT, Math.sin(a) * RT, 0, Math.cos(a) * RT, Math.sin(a) * RT, L); }
  const linGeo = new THREE.BufferGeometry(); linGeo.setAttribute('position', new THREE.Float32BufferAttribute(lin, 3));
  tubo.add(new THREE.LineSegments(linGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(C.rosa), transparent: true, opacity: 0.12 })));
  const NE = 520, est = new Float32Array(NE * 3);
  for (let i = 0; i < NE; i++) { const a = Math.random() * Math.PI * 2, r = 0.25 + Math.random() * (RT - 0.35); est[i * 3] = Math.cos(a) * r; est[i * 3 + 1] = Math.sin(a) * r; est[i * 3 + 2] = Math.random() * L; }
  const estGeo = new THREE.BufferGeometry(); estGeo.setAttribute('position', new THREE.BufferAttribute(est, 3));
  const estrellas = new THREE.Points(estGeo, new THREE.PointsMaterial({ map: punto, color: new THREE.Color(C.crema), size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  estrellas.frustumCulled = false; tubo.add(estrellas);
  // pantallas que giran dentro del túnel (las mismas obras, sin espejo)
  const cuadrosT = [];
  const listaT = G.tunel;
  listaT.forEach((id, i) => {
    const t = derecha(cargador.load(OBRAS[id].src)); const a = OBRAS[id].a; const h = a > 1 ? 0.62 : 0.95;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * a, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    const ang = (i % 2 ? 0.35 : Math.PI - 0.35) + (i % 3) * 0.25;
    m.position.set(Math.cos(ang) * (RT - 0.55), Math.sin(ang) * (RT - 0.55) * 0.6, 4 + i * 3.4);
    m.userData = { giro: (i % 2 ? 1 : -1) * (0.25 + (i % 3) * 0.08), fase: i };
    tubo.add(m); cuadrosT.push(m);
  });
  // portal del final: luz de oro y rosa
  const portal = new THREE.Mesh(new THREE.CircleGeometry(RT * 0.98, 64),
    new THREE.MeshBasicMaterial({ map: canvasRadial(512, [[0, oro(0.5)], [0.25, oro(0.26)], [0.6, rosa(0.2)], [1, rosa(0)]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  portal.position.z = L; tubo.add(portal);
  // V6: aro fino en oro apagado (#D4AF37 al 70 %) con un halo suave detrás, en vez del aro grueso y chillón
  const aro = new THREE.Mesh(new THREE.TorusGeometry(RT * 0.72, 0.012, 10, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.oro), transparent: true, opacity: 0.7 }));
  aro.position.z = L - 0.2; tubo.add(aro);
  const aroLuz = new THREE.Mesh(new THREE.TorusGeometry(RT * 0.72, 0.07, 10, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.oro), transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }));
  aroLuz.position.z = L - 0.21; tubo.add(aroLuz);

  // ---------- cámara guiada por el scroll ----------
  const secciones = [...document.querySelectorAll('[data-vista]')];
  let claves = [];

  function vista(clave) {
    const asp = camara.aspect, movil = asp < 0.8;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    if (clave === 'arriba') {
      if (movil) return { pos: new V3(...G.movil[0]), tgt: new V3(...G.movil[1]), orbita: 1 };
      return { pos: new V3(...G.pc[0]), tgt: new V3(...G.pc[1]), orbita: 1 };
    }
    if (clave === 'tunel0') return { pos: P(-R + 1.2, 0.05), tgt: P(0), orbita: 0, tunel: 1 };
    if (clave === 'tunel1') return { pos: P(L - 10), tgt: P(L), orbita: 0, tunel: 1 };
    if (clave === 'portal') {
      // como una obra de Clipeya v4: el portal a la derecha (escritorio) o arriba (móvil); el texto del contacto no lo cruza
      const dist = movil ? 8.5 : 5.6,  // V6: más cerca en escritorio, para que el aro enmarque el iPhone flotante
      pos = P(L - dist), centro = P(L);
      if (movil) return { pos, tgt: P(L, -0.42 * dist * tanV), orbita: 0, tunel: 1 };
      const alfa = Math.atan(0.36 * tanV * asp);
      return { pos, tgt: pos.clone().add(centro.clone().sub(pos).applyAxisAngle(new V3(0, 1, 0), alfa)), orbita: 0, tunel: 1 };
    }
    const partes = clave.split(':');
    if (partes[0] === 'sala') {
      const a = THREE.MathUtils.degToRad(+partes[1] || 0), y = FILAS[+partes[2] || 0];
      const dir = new V3(Math.sin(a), 0, Math.cos(a));
      return { pos: new V3(-dir.x * 1.6, y + 0.2, -dir.z * 1.6), tgt: new V3(dir.x * R, y - (movil ? 1.2 : 0.1), dir.z * R), orbita: 0 };
    }
    const id = partes[1], filaQuiero = +partes[2] || 0;
    const p = paneles.find((x) => x.id === id && x.fila === filaQuiero) || paneles.find((x) => x.id === id);
    const necesitoAlto = (ALTO * (movil ? 2.3 : 1.4)) / (2 * tanV);
    const necesitoAncho = (p.ancho * (movil ? 1.08 : 1.92)) / (2 * tanV * asp);
    const d = Math.min(Math.max(necesitoAlto, necesitoAncho), R * 1.75);
    const dir = new V3(Math.sin(p.centro), 0, Math.cos(p.centro));
    const centro = new V3(dir.x * R, p.y, dir.z * R);
    const posi = centro.clone().addScaledVector(dir, -d); posi.y = p.y + (movil ? 0.2 : 0.12);
    const adelante = centro.clone().sub(posi);
    let tgt;
    if (movil) { tgt = centro.clone(); tgt.y = p.y - 0.36 * adelante.length() * tanV; }
    else { const alfa = Math.atan(0.35 * tanV * asp); tgt = posi.clone().add(adelante.applyAxisAngle(new V3(0, 1, 0), alfa)); tgt.y = p.y - 0.04; }
    return { pos: posi, tgt, orbita: 0, foco: id, fila: p.fila, centro };
  }

  function medir() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h; camara.fov = camara.aspect < 0.8 ? 64 : 50; camara.updateProjectionMatrix();
    escena.fog.near = camara.aspect < 0.8 ? 15 : 10; escena.fog.far = camara.aspect < 0.8 ? 42 : 30;
    claves = [];
    for (const s of secciones) {
      const top = s.getBoundingClientRect().top + scrollY, alto = s.offsetHeight, fin = top + Math.max(0, alto - innerHeight);
      if (s.dataset.vista === 'tunel') { claves.push({ y: top, v: vista('tunel0') }); claves.push({ y: Math.max(fin, top + 1), v: vista('tunel1'), lineal: true }); }
      else { const v = vista(s.dataset.vista); claves.push({ y: top, v }); if (fin > top + 1) claves.push({ y: fin, v }); }
    }
    claves.sort((a, b) => a.y - b.y);
  }
  medir();
  addEventListener('resize', medir);
  addEventListener('load', medir);
  new ResizeObserver(() => medir()).observe(document.body);

  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const pinza = (x) => Math.min(1, Math.max(0, x));
  const objetivo = { pos: new V3(), tgt: new V3(), orbita: 1, foco: null, fila: 0, centro: null, tunel: 0 };

  function calcularObjetivo() {
    const y = scrollY;
    let i = 0;
    for (let k = 0; k < claves.length; k++) if (claves[k].y <= y + 1) i = k;
    const j = Math.min(i + 1, claves.length - 1);
    const A = claves[i].v, B = claves[j].v;
    const t = j === i ? 0 : pinza((y - claves[i].y) / (claves[j].y - claves[i].y));
    const e = claves[j].lineal ? t : suave(pinza((t - 0.12) / 0.76));
    objetivo.pos.lerpVectors(A.pos, B.pos, e);
    objetivo.tgt.lerpVectors(A.tgt, B.tgt, e);
    objetivo.orbita = A.orbita + (B.orbita - A.orbita) * e;
    objetivo.tunel = (A.tunel || 0) + ((B.tunel || 0) - (A.tunel || 0)) * e;
    const deB = e >= 0.5;
    objetivo.foco = deB ? B.foco : A.foco;
    objetivo.fila = (deB ? B.fila : A.fila) || 0;
    objetivo.centro = (deB ? B.centro : A.centro) || null;
  }

  // ratón: la mirada sigue un poco al puntero (como Clipeya v4); arrastrar sobre una pantalla la gira para mirarla
  const puntero = { x: 0, y: 0 };
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (ev) => { puntero.x = ev.clientX / innerWidth * 2 - 1; puntero.y = ev.clientY / innerHeight * 2 - 1; }, { passive: true });
  let mirarQ = 0, mirar = 0;
  document.querySelectorAll('.obra-pantalla').forEach((el) => {
    let x0 = null;
    el.addEventListener('pointerdown', (ev) => { x0 = ev.clientX; el.setPointerCapture(ev.pointerId); el.classList.add('mirando'); });
    el.addEventListener('pointermove', (ev) => { if (x0 === null) return; mirarQ = Math.max(-0.75, Math.min(0.75, (ev.clientX - x0) / 320)); });
    const suelta = () => { x0 = null; mirarQ = 0; el.classList.remove('mirando'); };
    el.addEventListener('pointerup', suelta); el.addEventListener('pointercancel', suelta);
    el.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowLeft') mirarQ = -0.5; else if (ev.key === 'ArrowRight') mirarQ = 0.5; else return; setTimeout(() => { mirarQ = 0; }, 900); });
  });

  let agarra = false, inercia = 0;
  {
    const ini = document.getElementById('inicio'), rayo = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let x0 = 0, y0 = 0, xa = 0, ta = 0, movido = 0;
    const caras = () => paneles.map((p) => p.cara);
    const toca = (ev) => { ndc.set(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2); rayo.setFromCamera(ndc, camara); const h = rayo.intersectObjects(caras(), false)[0]; return h ? paneles.find((p) => p.cara === h.object) : null; };
    const libre = (ev) => !ev.target.closest('a,button,input,textarea');
    ini.addEventListener('pointerdown', (ev) => { if (!libre(ev) || ev.button) return; agarra = true; x0 = xa = ev.clientX; y0 = ev.clientY; ta = ev.timeStamp; movido = 0; inercia = 0; });
    addEventListener('pointermove', (ev) => {
      if (!agarra) { if (ev.pointerType === 'mouse' && scrollY < innerHeight * 0.5 && ini.contains(ev.target)) ini.style.cursor = libre(ev) && toca(ev) ? 'pointer' : 'grab'; return; }
      const dx = ev.clientX - xa, d = -dx / innerWidth * 2.6, s = Math.max(0.008, (ev.timeStamp - ta) / 1000);
      giro += d; inercia = Math.max(-2.2, Math.min(2.2, d / s * 0.5)); xa = ev.clientX; ta = ev.timeStamp;
      movido = Math.max(movido, Math.hypot(ev.clientX - x0, ev.clientY - y0)); ini.style.cursor = 'grabbing';
    }, { passive: true });
    const fin = (ev) => {
      if (!agarra) return; agarra = false; ini.style.cursor = '';
      if (movido > 8 || ev.type === 'pointercancel') return;
      const p = toca(ev); if (!p) return;
      const s = document.querySelector(`[data-vista="obra:${OBRAS[p.id].de || p.id}:0"]`); (s || document.querySelector('#panel,#hacemos'))?.scrollIntoView({ behavior: 'smooth' });
    };
    addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }
  calcularObjetivo();
  const actual = { pos: objetivo.pos.clone(), tgt: objetivo.tgt.clone() };
  const reloj = new THREE.Clock();
  let giro = 0, primero = true, cuenta = 0, entrada = -1;
  const eje = new V3(0, 1, 0), vDer = new V3(), vArr = new V3(), mira = new V3(), tmp = new V3(), tmp2 = new V3();
  // fps: media de los primeros 90 cuadros tras estar lista; por debajo de 20, respaldo de imágenes fijas (salvo ?3d=1)
  let cuadros = 0, t0fps = 0, fpsMedido = null;

  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    calcularObjetivo();
    if (!agarra) { giro += dt * (0.06 + inercia) * objetivo.orbita; inercia *= Math.exp(-dt * 1.8); }
    if (objetivo.orbita > 0.999) { if (giro > Math.PI) giro -= 2 * Math.PI; if (giro < -Math.PI) giro += 2 * Math.PI; }
    const pos = tmp.copy(objetivo.pos).applyAxisAngle(eje, giro * objetivo.orbita);
    const tgt = tmp2.copy(objetivo.tgt);
    mirar += (mirarQ - mirar) * (1 - Math.exp(-dt * 6));
    if (objetivo.centro && Math.abs(mirar) > 0.001) {
      pos.sub(objetivo.centro).applyAxisAngle(eje, mirar).add(objetivo.centro);
      tgt.sub(objetivo.centro).applyAxisAngle(eje, mirar * 0.6).add(objetivo.centro);
    }
    const lento = entrada >= 0 && reloj.elapsedTime - entrada < 2.6;
    const k = primero ? 1 : 1 - Math.exp(-dt * (lento ? 1.3 : objetivo.tunel > 0.5 ? 3.6 : 2.3)); // inercia suave (vuelta 2)
    actual.pos.lerp(pos, k); actual.tgt.lerp(tgt, k); primero = false;
    camara.position.copy(actual.pos); camara.lookAt(actual.tgt);
    vDer.setFromMatrixColumn(camara.matrixWorld, 0); vArr.setFromMatrixColumn(camara.matrixWorld, 1);
    mira.copy(actual.tgt).addScaledVector(vDer, puntero.x * 0.35).addScaledVector(vArr, -puntero.y * 0.22);
    camara.lookAt(mira);

    const dentro = 1 - objetivo.orbita, suaviza = 1 - Math.exp(-dt * 4);
    let enFoco = null;
    for (const p of paneles) {
      const esFoco = p.id === objetivo.foco && p.fila === objetivo.fila && dentro > 0.5;
      if (esFoco) enFoco = p;
      const quiero = esFoco ? 1 : 0.95 - 0.7 * dentro; // fuera de foco, dentro: al 18 % y difuminado (vuelta 2)
      p.brillo += (quiero - p.brillo) * suaviza; p.mat.color.setScalar(p.brillo);
      const des = esFoco ? 0 : 1.4 * dentro;
      p.desenfoque.value += (des - p.desenfoque.value) * suaviza;
    }
    if (enFoco && enFoco !== haloDe) {
      haloDe = enFoco; const r = R + 0.14;
      halo.position.set(Math.sin(enFoco.centro) * r, enFoco.y, Math.cos(enFoco.centro) * r);
      halo.scale.set(enFoco.ancho * 1.75, ALTO * 1.9, 1); halo.lookAt(0, enFoco.y, 0);
    }
    halo.material.opacity += ((enFoco ? 0.9 : 0) - halo.material.opacity) * suaviza;

    // túnel: solo se pinta cuando la cámara ya está dentro del anillo
    tubo.visible = objetivo.orbita < 0.5;
    if (tubo.visible) {
      const ps = estGeo.attributes.position.array;
      for (let i = 2; i < ps.length; i += 3) { ps[i] -= dt * 4.5; if (ps[i] < 0) ps[i] += L; }
      estGeo.attributes.position.needsUpdate = true;
      const tt = reloj.elapsedTime;
      for (const m of cuadrosT) m.rotation.y = Math.PI + Math.sin(tt * m.userData.giro + m.userData.fase) * 0.9; // de cara a la cámara y girando
      // los aros y pantallas que pasan pegados a la cámara se apagan: nada cruza el texto (vuelta 2)
      const zc = tmp.copy(camara.position).sub(boca).dot(dirT);
      const cerca = (dz) => Math.min(1, Math.max(0, (dz - 2.2) / 3.2));
      for (let i = 0; i < anillos.length; i++) { const a = anillos[i]; a.rotation.z = tt * 0.05 * (i % 2 ? 1 : -1); const f = cerca(a.position.z - zc); a.material.opacity = a.userData.op * f; a.visible = f > 0.01; }
      for (const m of cuadrosT) { const f = cerca(m.position.z - zc); m.material.opacity = 0.92 * f; m.visible = f > 0.01; }
      aro.rotation.z = tt * 0.4;
    }

    if (!document.hidden && (cuenta = (cuenta + 1) % 15) === 0) {
      for (const v of videos) {
        const quiero = empezado && ((objetivo.orbita > 0.5 && !OBRAS[v.dataset.id].soloFoco) || v.dataset.id === objetivo.foco);
        if (quiero && v.paused) { v.preload = 'auto'; v.play().catch(() => {}); }
        else if (!quiero && !v.paused) v.pause();
      }
    }
    polvo.rotation.y += dt * 0.01;
    renderer.render(escena, camara);

    if (fpsMedido === null && lienzo.classList.contains('lista')) {
      if (!cuadros) t0fps = performance.now();
      if (++cuadros === 91) {
        fpsMedido = 90000 / (performance.now() - t0fps);
        if (false && fpsMedido < 20 && !forzado) { /* Gerard 29-nov: sin paso a imágenes fijas por fps */ renderer.setAnimationLoop(null); videos.forEach((v) => v.pause()); renderer.dispose(); respaldo('fps ' + fpsMedido.toFixed(1)); }
      }
    }
  }

  gestor.onLoad = () => {
    if (scrollY < 10) {
      actual.pos.copy(objetivo.pos).add(new V3(0, 16, 14));
      actual.tgt.copy(objetivo.tgt).add(new V3(0, -5, 0));
      entrada = reloj.elapsedTime;
    }
    lienzo.classList.add('lista');
    setTimeout(reproducir, 600);
  };
  addEventListener('scroll', reproducir, { once: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) videos.forEach((v) => v.pause()); });
  renderer.setAnimationLoop(() => { if (!document.hidden) cuadro(); });
  window.__galeria = { listo: () => lienzo.classList.contains('lista'), paneles: paneles.length, fps: () => fpsMedido, cuadros: () => cuadros };
}
