// app.js · galería circular 3D de la portada de Clipeya (three.js r160). Revisión 7-dic: más obra real, el sistema de 4 piezas en el centro,
//   calidad adaptativa (baja la resolución si el móvil no llega) y luz horneada (todo el brillo son texturas pintadas una vez, sin luces en tiempo real).
// Qué hace: cuelga en un anillo las capturas y grabaciones reales de nuestras webs y mueve la cámara con el scroll:
//   desde arriba (portada) → dentro, delante de cada obra (secciones) → delante del hueco vacío «tu tienda» (cierre).
// Sin WebGL, con fallo de carga o con «reducir movimiento», la página se lee igual (texto en el HTML + imagen de respaldo).
// three.js se pide DESPUÉS del primer pintado (import dinámico): sus 600 KB no compiten con el texto, que es el LCP en móvil
const URL_THREE = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
let THREE = null;

const raiz = document.documentElement;
const lienzo = document.getElementById('escena');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (n) => getComputedStyle(raiz).getPropertyValue(n).trim();
const C = { tinta: token('--tinta'), panel: token('--panel'), papel: token('--papel'), gris: token('--gris'), acento: token('--acento') };

const empezar3D = async () => {
  try { THREE = await import(URL_THREE); } catch (e) { lienzo.remove(); return; }
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
  if (renderer) arrancar(renderer).catch(() => lienzo.remove());
  else lienzo.remove();
};
// el 3D arranca cuando la página ha cargado lo suyo (texto, fuente y fondo) o, como mucho, a los 2,5 s
let lanzado = false;
const lanzar = () => { if (lanzado) return; lanzado = true; requestAnimationFrame(() => setTimeout(empezar3D, 0)); };
if (document.readyState === 'complete') lanzar(); else addEventListener('load', lanzar, { once: true });
setTimeout(lanzar, 2500);

async function arrancar(renderer) {
  const V3 = THREE.Vector3;
  const movilEstrecho = () => innerWidth / innerHeight < 0.8;
  const paraVideo = new URLSearchParams(location.search).has('grabar');
  renderer.setPixelRatio(paraVideo ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, movilEstrecho() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(C.tinta);
  escena.fog = new THREE.Fog(new THREE.Color(C.tinta), 12, 36);
  const camara = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  let fovBase = 50;

  // ---------- las obras ----------
  const R = 7.4;
  const ALTO = 2.9;
  const FILAS = [1.6, 4.9];
  const K = R / 6.2;  // escala respecto a la galería aprobada (distancias de cámara y niebla)
  const OBRAS = {  // todo es trabajo real nuestro (grabado o capturado); marcas, caras, nombres y cifras de terceros, difuminados
    nolessia_pc: { src: 'obras/nolessia_pc.jpg', video: 'obras/nolessia_pc.mp4', a: 1.6 },
    nolessia_movil: { src: 'obras/nolessia_movil.jpg', a: 390 / 844 },
    reformas_pc: { src: 'obras/reformas_pc.jpg', video: 'obras/reformas_pc.mp4', a: 1.6 },
    crm: { src: 'obras/crm_pc.jpg', video: 'obras/crm_pc.mp4', a: 1.6 },
    hueco: { src: null, a: 0.8 },  // pintado en lienzo con Geist (la imagen anterior llevaba un rótulo en serifa: regla 20)
    sis_anuncio: { src: 'obras/sis_anuncio.jpg', a: 0.8 },
    sis_registro: { src: 'obras/sis_registro.jpg', a: 1.6 },
    sis_video: { src: 'obras/sis_video.jpg', a: 1.6 },
    sis_llamada: { src: 'obras/sis_llamada.jpg', a: 1.6 },
    sis_panel: { src: 'obras/sis_panel.jpg', a: 1.6 },
    wa_panel: { src: 'obras/wa_panel.jpg', a: 1.6 },
    amida3d: { src: 'obras/amida3d.jpg', a: 1.6 },
    motor: { src: 'obras/motor.jpg', a: 1.6 },
    dental: { src: 'obras/dental.jpg', a: 1.6 },
    fisio: { src: 'obras/fisio.jpg', a: 1.6 },
    asistente: { src: 'obras/asistente.jpg', a: 1.6 },
    coach: { src: 'obras/coach.jpg', a: 1.6 },
    tatuajes: { src: 'obras/tatuajes.jpg', a: 1.6 },
    alta: { src: 'obras/alta.jpg', a: 1.6 },
  };
  const FILA_A = ['nolessia_pc', 'nolessia_movil', 'sis_registro', 'sis_video', 'crm', 'wa_panel', 'amida3d', 'reformas_pc', 'motor', 'hueco'];
  const FILA_B = ['sis_anuncio', 'sis_panel', 'dental', 'fisio', 'asistente', 'coach', 'tatuajes', 'alta', 'sis_llamada'];

  const gestor = new THREE.LoadingManager();
  const cargador = new THREE.TextureLoader(gestor);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texturas = new Map();
  const videos = [];

  const voltear = (t) => {
    // vista desde dentro (BackSide): la imagen sale en espejo; se le da la vuelta en horizontal
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = -1;
    t.offset.x = 1;
    t.anisotropy = maxAniso;
    return t;
  };

  await Promise.race([document.fonts.load('600 92px "Geist"'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  function texturaHueco() {
    const c = document.createElement('canvas');
    c.width = 600; c.height = 750;
    const g = c.getContext('2d');
    g.fillStyle = C.panel; g.fillRect(0, 0, 600, 750);
    g.setLineDash([22, 16]); g.lineWidth = 6; g.strokeStyle = C.acento;
    g.beginPath(); g.roundRect(34, 34, 532, 682, 26); g.stroke();
    g.fillStyle = C.papel; g.textAlign = 'center';
    g.font = '600 96px "Geist", system-ui, sans-serif';
    g.fillText('Tu negocio', 300, 380);
    g.fillStyle = C.gris; g.font = '400 34px "Geist", system-ui, sans-serif';
    g.fillText('aquí, en la pared', 300, 446);
    return voltear(new THREE.CanvasTexture(c));
  }

  function textura(id) {
    if (texturas.has(id)) return texturas.get(id);
    const o = OBRAS[id];
    let t;
    if (id === 'hueco' && !o.src) t = texturaHueco();
    else t = voltear(cargador.load(o.src));
    texturas.set(id, t);
    return t;
  }

  const anillo = new THREE.Group();
  escena.add(anillo);
  const matDorso = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.panel), side: THREE.FrontSide });
  const paneles = [];

  function colocarFila(lista, y, fila, desfase) {
    const anchos = lista.map((id) => ALTO * OBRAS[id].a);
    const total = anchos.reduce((s, w) => s + w, 0);
    const huecoAng = (2 * Math.PI * R - total) / lista.length / R;
    let ang = desfase;
    lista.forEach((id, i) => {
      const len = anchos[i] / R;
      const inicio = ang + huecoAng / 2;
      const segs = Math.max(6, Math.ceil(len * 28));
      const mat = new THREE.MeshBasicMaterial({ map: textura(id), side: THREE.BackSide, color: new THREE.Color(0.8, 0.8, 0.8) });
      // desenfoque barato de lo que no es el foco: sesgo de mipmap en el muestreo de la textura (sin postproceso)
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
      paneles.push({ id, fila, mat, cara, desenfoque, centro: inicio + len / 2, y, ancho: anchos[i], brillo: 0.8 });
      ang += len + huecoAng;
    });
  }
  colocarFila(FILA_A, FILAS[0], 0, 0);
  colocarFila(FILA_B, FILAS[1], 1, 0.31);

  // vídeos reales: el cartel primero; cuando el vídeo tiene imagen, pasa a vídeo
  for (const id of Object.keys(OBRAS).filter((k) => OBRAS[k].video)) {  // v9: todos los que tienen vídeo
    const v = document.createElement('video');
    Object.assign(v, { src: OBRAS[id].video, muted: true, loop: true, playsInline: true, preload: movilEstrecho() ? 'metadata' : 'auto', crossOrigin: 'anonymous' });
    v.setAttribute('playsinline', '');
    v.dataset.id = id;
    // el cartel se queda hasta que el vídeo tiene un fotograma de verdad (si no, el panel sale negro)
    let puesto = false;
    const poner = () => {
      if (puesto) return; puesto = true;
      const tv = voltear(new THREE.VideoTexture(v));
      paneles.filter((p) => p.id === id).forEach((p) => { p.mat.map = tv; p.mat.needsUpdate = true; });
    };
    if (paraVideo) v.addEventListener('seeked', poner, { once: true });
    else if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(poner);
    else v.addEventListener('playing', poner, { once: true });
    videos.push(v);
  }
  const reproducir = () => { if (!paraVideo) { empezado = true; videos.forEach((v) => v.play().catch(() => {})); } };

  // ---------- suelo, chispa y polvo ----------
  function canvasRadial(tam, paradas) {
    const c = document.createElement('canvas'); c.width = c.height = tam;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(tam / 2, tam / 2, 0, tam / 2, tam / 2, tam / 2);
    paradas.forEach(([p, col]) => gr.addColorStop(p, col));
    g.fillStyle = gr; g.fillRect(0, 0, tam, tam);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const acentoRGB = new THREE.Color(C.acento);
  const rgba = (a) => `rgba(${Math.round(acentoRGB.r * 255)},${Math.round(acentoRGB.g * 255)},${Math.round(acentoRGB.b * 255)},${a})`;
  const suelo = new THREE.Mesh(
    new THREE.CircleGeometry(R * 1.9, 72),
    new THREE.MeshBasicMaterial({ map: canvasRadial(512, [[0, rgba(0.5)], [0.22, rgba(0.2)], [0.55, rgba(0.05)], [1, rgba(0)]]), transparent: true, depthWrite: false })
  );
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = 0.01;
  escena.add(suelo);
  const raya = new THREE.Mesh(new THREE.RingGeometry(R - 0.03, R + 0.03, 128), new THREE.MeshBasicMaterial({ color: acentoRGB, transparent: true, opacity: 0.45 }));
  raya.rotation.x = -Math.PI / 2; raya.position.y = 0.02;
  escena.add(raya);

  // halo de acento detrás de la obra enfocada: asoma por los bordes (1 malla, mezcla aditiva)
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: canvasRadial(256, [[0, rgba(0.55)], [0.5, rgba(0.16)], [1, rgba(0)]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })
  );
  escena.add(halo);
  let haloDe = null;

  function texturaChispa() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.translate(256, 256); g.scale(0.5, 0.5);
    g.shadowColor = C.acento; g.shadowBlur = 90;
    g.fillStyle = C.acento; g.fill(new Path2D('M62 -181Q75 -13 246 0Q75 13 62 181Q49 13 -122 0Q49 -13 62 -181Z'));
    g.shadowBlur = 30; g.shadowColor = C.papel;
    g.fillStyle = C.papel; g.fill(new Path2D('M314.0 -174.0A359 359 0 1 0 314.0 174.0L200.3 111.0A229 229 0 1 1 200.3 -111.0Z'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const chispa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaChispa(), transparent: true, depthWrite: false }));
  chispa.scale.setScalar(1.35); chispa.position.set(0, 3.25, 0);
  escena.add(chispa);

  // ---------- el sistema: 4 piezas alrededor de la chispa, unidas por un circuito por el que corren los contactos ----------
  // luz horneada: los halos son texturas radiales pintadas una vez; las líneas, tubos finos con mezcla aditiva (sin luces ni sombras en tiempo real)
  const sistema = new THREE.Group(); escena.add(sistema);
  const HUB = new V3(0, 3.25, 0), RS = 2.05;
  const NOMBRES = ['Web', 'Embudo', 'WhatsApp', 'CRM'];
  function texturaNombre(txt) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(11,11,12,.72)'; g.beginPath(); g.roundRect(8, 24, 496, 80, 40); g.fill();
    g.strokeStyle = 'rgba(240,239,236,.28)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = C.papel; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 46px "Geist", system-ui, sans-serif'; g.fillText(txt, 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const brilloTex = canvasRadial(128, [[0, rgba(1)], [0.25, rgba(0.55)], [0.6, rgba(0.12)], [1, rgba(0)]]);
  const nodos = NOMBRES.map((n, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 2 + Math.PI / 4;
    const p = new V3(HUB.x + Math.cos(a) * RS, HUB.y + (i % 2 ? 0.28 : -0.28), HUB.z + Math.sin(a) * RS);
    const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    luz.scale.setScalar(1.1); luz.position.copy(p);
    const etiqueta = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaNombre(n), transparent: true, depthWrite: false }));
    etiqueta.scale.set(1.24, 0.31, 1); etiqueta.position.copy(p).add(new V3(0, 0.46, 0));
    sistema.add(luz, etiqueta);
    return { p, luz, etiqueta, brillo: 0.5 };
  });
  const circuito = new THREE.CatmullRomCurve3(nodos.map((n) => n.p), true, 'centripetal');
  const matLinea = new THREE.MeshBasicMaterial({ color: acentoRGB, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  sistema.add(new THREE.Mesh(new THREE.TubeGeometry(circuito, 180, 0.014, 6, true), matLinea));
  const matRadio = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.papel), transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending });
  nodos.forEach((n) => sistema.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(HUB, n.p), 1, 0.006, 4, false), matRadio)));
  // contactos que recorren el circuito (tabla precalculada: 512 puntos; 0 cálculos de curva por fotograma)
  const TABLA = circuito.getSpacedPoints(512);
  const NC = 72, posC = new Float32Array(NC * 3), faseC = new Float32Array(NC);
  for (let i = 0; i < NC; i++) faseC[i] = (i / NC + ((i * 0.618) % 1) * 0.02) % 1;
  const geoC = new THREE.BufferGeometry(); geoC.setAttribute('position', new THREE.BufferAttribute(posC, 3));
  const contactos = new THREE.Points(geoC, new THREE.PointsMaterial({ color: new THREE.Color('#ffd2c2'), size: 0.075, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasRadial(64, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]) }));
  contactos.frustumCulled = false;
  sistema.add(contactos);
  let recorrido = 0;

  const N = 240, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = Math.sqrt((i * 0.6180339 * 7) % 1) * (R - 0.4), a = i * 2.39996;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = ((i * 0.377) % 1) * 7; pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const polvoGeo = new THREE.BufferGeometry(); polvoGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const polvo = new THREE.Points(polvoGeo, new THREE.PointsMaterial({ color: new THREE.Color(C.papel), size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
  escena.add(polvo);

  // ---------- cámara guiada por el scroll ----------
  const secciones = [...document.querySelectorAll('[data-vista]')];
  let vistas = [];

  function vista(clave) {
    const asp = camara.aspect, movil = asp < 0.8;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    if (clave === 'arriba') {
      // móvil: el anillo más cerca y en la mitad de arriba, para que el titular quede debajo
      if (movil) return { pos: new V3(0, 15.5 * K, 12.5 * K), tgt: new V3(0, -2.6 * K, 0), orbita: 1, foco: null, sis: 0 };
      return { pos: new V3(0, 12.5 * K, 10.5 * K), tgt: new V3(0, 1.2, 0), orbita: 1, foco: null, sis: 0 };
    }
    if (clave === 'sistema') {
      // dentro del anillo, delante del sistema: en escritorio el sistema queda a la derecha (el texto, a la izquierda); en móvil, arriba
      if (movil) return { pos: new V3(0, HUB.y + 3.9, 6.3), tgt: new V3(0, HUB.y - 1.9, -0.6), orbita: 0, foco: null, sis: 1 };
      return { pos: new V3(-1.2, HUB.y + 2.3, 6.2), tgt: new V3(-1.45, HUB.y - 0.55, 0), orbita: 0, foco: null, sis: 1 };
    }
    const partes = clave.split(':');
    if (partes[0] === 'sala') {
      // dentro del anillo, casi en el centro, mirando a un tramo de pared: ninguna obra en foco, el texto manda
      const a = THREE.MathUtils.degToRad(+partes[1] || 0);
      const y = FILAS[+partes[2] || 0];
      const dir = new V3(Math.sin(a), 0, Math.cos(a));
      return { pos: new V3(-dir.x * 1.6, y + 0.2, -dir.z * 1.6), tgt: new V3(dir.x * R, y - (movil ? 1.2 : 0.1), dir.z * R), orbita: 0, foco: null, sis: 0 };
    }
    const id = partes[1];
    const filaQuiero = +partes[2] || 0;
    const p = paneles.find((x) => x.id === id && x.fila === filaQuiero) || paneles.find((x) => x.id === id);
    // móvil: la obra arriba (mitad superior) y el texto debajo; ordenador: la obra a la derecha y el texto a la izquierda
    const necesitoAlto = (ALTO * (movil ? 2.3 : 1.6)) / (2 * tanV);
    const necesitoAncho = (p.ancho * (movil ? 1.15 : 2.0)) / (2 * tanV * asp);
    const d = Math.min(Math.max(necesitoAlto, necesitoAncho), R * 1.75);
    const dir = new V3(Math.sin(p.centro), 0, Math.cos(p.centro));
    const centro = new V3(dir.x * R, p.y, dir.z * R);
    const posi = centro.clone().addScaledVector(dir, -d);
    posi.y = p.y + (movil ? 0.2 : 0.12);
    const adelante = centro.clone().sub(posi);
    let tgt;
    if (movil) {
      tgt = centro.clone();
      tgt.y = p.y - 0.36 * adelante.length() * tanV; // centro de la obra al 32 % desde arriba
    } else {
      const alfa = Math.atan(0.33 * tanV * asp); // centro de la obra al 67 % del ancho; el texto, en el 36 % de la izquierda
      tgt = posi.clone().add(adelante.applyAxisAngle(new V3(0, 1, 0), alfa));
      tgt.y = p.y - 0.04;
    }
    return { pos: posi, tgt, orbita: 0, foco: id, fila: p.fila, sis: 0 };
  }

  function medir() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.fov = camara.aspect < 0.8 ? 64 : 50;
    camara.updateProjectionMatrix();
    fovBase = camara.fov;
    // en móvil vertical el sistema se encoge alrededor de la chispa para que las 4 piezas y sus nombres quepan dentro del encuadre
    const es = camara.aspect < 0.8 ? 0.66 : 1;
    sistema.scale.setScalar(es); sistema.position.copy(HUB).multiplyScalar(1 - es);
    escena.fog.near = (camara.aspect < 0.8 ? 15 : 10) * K;
    escena.fog.far = (camara.aspect < 0.8 ? 42 : 30) * K;
    // en móvil vertical, una sección puede pedir otra obra (la versión de móvil de la web) con data-vista-movil
    vistas = secciones.map((s) => vista((camara.aspect < 0.8 && s.dataset.vistaMovil) || s.dataset.vista));
  }
  medir();
  addEventListener('resize', medir);

  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const pinza = (x) => Math.min(1, Math.max(0, x));
  const objetivo = { pos: new V3(), tgt: new V3(), orbita: 1, foco: null };

  // con un tramo fijado (GSAP), la sección vive dentro de su «pin-spacer»: la posición buena es la del envoltorio
  const topDe = (s) => { const p = s.parentElement; return p && p.classList.contains('pin-spacer') ? p.offsetTop : s.offsetTop; };
  function calcularObjetivo() {
    const y = scrollY;
    let i = 0;
    for (let k = 0; k < secciones.length; k++) if (topDe(secciones[k]) <= y + 1) i = k;
    const j = Math.min(i + 1, secciones.length - 1);
    const a = topDe(secciones[i]), b = topDe(secciones[j]);
    // en una sección más alta que la pantalla, la cámara se queda quieta en su obra y solo viaja en la última pantalla
    const tramo = Math.min(b - a, innerHeight);
    const t = j === i ? 0 : pinza((y - (b - tramo)) / tramo);
    const e = suave(pinza((t - 0.12) / 0.76));
    const A = vistas[i], B = vistas[j];
    objetivo.pos.lerpVectors(A.pos, B.pos, e);
    objetivo.tgt.lerpVectors(A.tgt, B.tgt, e);
    objetivo.orbita = A.orbita + (B.orbita - A.orbita) * e;
    objetivo.sis = A.sis + (B.sis - A.sis) * e;
    const deB = e >= 0.5;
    objetivo.foco = deB ? B.foco : A.foco;
    objetivo.fila = (deB ? B.fila : A.fila) || 0;
    objetivo.e = e;
  }

  const puntero = { x: 0, y: 0 };
  if (matchMedia('(pointer: fine)').matches && !quieto) {
    addEventListener('pointermove', (ev) => { puntero.x = ev.clientX / innerWidth * 2 - 1; puntero.y = ev.clientY / innerHeight * 2 - 1; });
  }

  calcularObjetivo();
  const actual = { pos: objetivo.pos.clone(), tgt: objetivo.tgt.clone() };
  const reloj = new THREE.Clock();
  let giro = 0, primero = true, cuenta = 0, empezado = false, entrada = -1;
  const eje = new V3(0, 1, 0), derecha = new V3(), arriba = new V3(), mira = new V3(), tmp = new V3();

  function cuadro(pasoFijo) {
    const dt = pasoFijo || Math.min(reloj.getDelta(), 0.05);
    calcularObjetivo();
    if (!quieto) giro += dt * 0.045 * objetivo.orbita;
    const pos = tmp.copy(objetivo.pos).applyAxisAngle(eje, giro * objetivo.orbita);
    // la entrada (cámara que baja al cargar) va más despacio que los viajes entre obras
    const lento = entrada >= 0 && reloj.elapsedTime - entrada < 2.6;
    const k = quieto || primero ? 1 : 1 - Math.exp(-dt * (lento ? 1.5 : 3.2));
    actual.pos.lerp(pos, k);
    actual.tgt.lerp(objetivo.tgt, k);
    primero = false;
    camara.position.copy(actual.pos);
    camara.lookAt(actual.tgt);
    if (!quieto) {
      derecha.setFromMatrixColumn(camara.matrixWorld, 0); arriba.setFromMatrixColumn(camara.matrixWorld, 1);
      mira.copy(actual.tgt).addScaledVector(derecha, puntero.x * 0.35).addScaledVector(arriba, -puntero.y * 0.22);
      camara.lookAt(mira);
    }
    const dentro = 1 - objetivo.orbita;
    const suaviza = quieto ? 1 : 1 - Math.exp(-dt * 4);
    let enFoco = null;
    for (const p of paneles) {
      const esFoco = p.id === objetivo.foco && p.fila === objetivo.fila && dentro > 0.5;
      if (esFoco) enFoco = p;
      const quiero = esFoco ? 1 : 0.85 - 0.62 * dentro; // dentro, lo que no es foco baja al 23 %: el texto se lee y la obra destaca
      p.brillo += (quiero - p.brillo) * suaviza;
      p.mat.color.setScalar(p.brillo);
      const des = esFoco ? 0 : 2.2 * dentro;
      p.desenfoque.value += (des - p.desenfoque.value) * suaviza;
    }
    // halo detrás de la obra enfocada
    if (enFoco && enFoco !== haloDe) {
      haloDe = enFoco;
      const r = R + 0.14;
      halo.position.set(Math.sin(enFoco.centro) * r, enFoco.y, Math.cos(enFoco.centro) * r);
      halo.scale.set(enFoco.ancho * 1.75, ALTO * 1.9, 1);
      halo.lookAt(0, enFoco.y, 0);
    }
    const haloQuiero = enFoco ? 0.9 : 0;
    halo.material.opacity += (haloQuiero - halo.material.opacity) * suaviza;
    // vídeos: solo se decodifica el que se ve (o los dos desde fuera)
    if (!paraVideo && !document.hidden && (cuenta = (cuenta + 1) % 15) === 0) {
      for (const v of videos) {
        const quiero = objetivo.orbita > 0.5 || v.dataset.id === objetivo.foco;
        if (quiero && v.paused && empezado) v.play().catch(() => {});
        else if (!quiero && !v.paused) v.pause();
      }
    }
    chispa.material.rotation += quieto ? 0 : dt * 0.25;
    // la chispa y el sistema: desde fuera (portada) y en el tramo del sistema; en las obras se apagan (se cruzarían delante de la cámara)
    const verSistema = Math.max(Math.pow(pinza((objetivo.orbita - 0.55) / 0.45), 2), Math.pow(objetivo.sis || 0, 2));
    chispa.material.opacity = verSistema;
    chispa.scale.setScalar(1.35 - 0.4 * (objetivo.sis || 0));
    chispa.visible = verSistema > 0.01;
    sistema.visible = verSistema > 0.01;
    if (sistema.visible) {
      // los contactos corren por el circuito; en el tramo del sistema, más deprisa y se encienden las piezas que ya ha recorrido el scroll
      const sp = window.__sistema || 0;
      recorrido = (recorrido + (quieto ? 0 : dt * (0.035 + 0.05 * (objetivo.sis || 0)))) % 1;
      for (let i = 0; i < NC; i++) {
        const q = TABLA[Math.floor(((faseC[i] + recorrido) % 1) * 512)];
        posC[i * 3] = q.x; posC[i * 3 + 1] = q.y; posC[i * 3 + 2] = q.z;
      }
      geoC.attributes.position.needsUpdate = true;
      const activo = (objetivo.sis || 0) > 0.5 ? Math.min(3, Math.floor(sp * 4.4)) : 3;
      nodos.forEach((n, i) => {
        const quiero = i <= activo ? 1 : 0.28;
        n.brillo += (quiero - n.brillo) * suaviza;
        const pulso = quieto ? 1 : 1 + 0.08 * Math.sin(reloj.elapsedTime * 2.2 + i);
        n.luz.material.opacity = n.brillo * verSistema;
        n.luz.scale.setScalar((0.7 + 0.6 * n.brillo) * pulso);
        n.etiqueta.material.opacity = (0.35 + 0.65 * n.brillo) * Math.pow(objetivo.sis || 0, 2);  // los nombres, solo en el tramo del sistema
      });
      matLinea.opacity = 0.55 * verSistema;
      matRadio.opacity = 0.12 * verSistema;
      contactos.material.opacity = 0.9 * verSistema;
    }
    // el scroll rápido abre un poco el objetivo (como un travelling): hasta +5° y vuelve solo
    if (!quieto) {
      const v = Math.abs(scrollY - ultimoY) / Math.max(dt, 0.008);
      ultimoY = scrollY;
      velocidad += (Math.min(v / 900, 1) - velocidad) * (1 - Math.exp(-dt * 6));
      const fov = fovBase + 5 * velocidad;
      if (Math.abs(fov - camara.fov) > 0.01) { camara.fov = fov; camara.updateProjectionMatrix(); }
    }
    polvo.rotation.y += quieto ? 0 : dt * 0.01;
    renderer.render(escena, camara);
    calidad(dt);
  }

  // ---------- calidad adaptativa: si los fotogramas tardan, baja la resolución por pasos (1,75 → 1,25 → 1 → 0,8) y quita lo decorativo ----------
  let ultimoY = scrollY, velocidad = 0;
  const ESCALONES = [Math.min(devicePixelRatio || 1, 1.75), 1.25, 1, 0.8].filter((v, i, a) => i === 0 || v < a[0]);
  let escalon = 0, muestras = 0, suma = 0, gracia = 150, lentas = 0;
  function calidad(dt) {
    if (paraVideo || escalon >= ESCALONES.length - 1 || !lienzo.classList.contains('lista')) return;
    if (gracia > 0) { gracia--; return; }  // los primeros ~2,5 s tras aparecer (subida de texturas y vídeos) no cuentan
    muestras++; suma += dt;
    if (muestras < 90) return;
    const media = suma / muestras; muestras = 0; suma = 0;
    lentas = media > 1 / 45 ? lentas + 1 : 0;
    if (lentas >= 2) {  // dos tandas seguidas por debajo de 45 fotogramas por segundo: un escalón abajo
      lentas = 0;
      escalon++;
      renderer.setPixelRatio(ESCALONES[escalon]);
      renderer.setSize(innerWidth, innerHeight, false);
      if (escalon >= 2) { polvo.visible = false; halo.visible = false; }
    }
    window.__galeria && (window.__galeria.calidad = { escalon, pixelRatio: ESCALONES[escalon], ms: Math.round(media * 1000) });
  }

  gestor.onLoad = () => {
    if (!quieto && !paraVideo && scrollY < 10) {
      // entrada: la cámara empieza más arriba y baja hasta la portada mientras aparece el lienzo
      actual.pos.copy(objetivo.pos).add(new V3(0, 16, 14));
      actual.tgt.copy(objetivo.tgt).add(new V3(0, -5, 0));
      entrada = reloj.elapsedTime;
    }
    lienzo.classList.add('lista');
    // el fotograma fijo del anillo se queda debajo hasta que el lienzo ha terminado de aparecer (sin hueco negro en medio)
    setTimeout(() => { document.getElementById('respaldo').style.visibility = 'hidden'; }, 1600);
    setTimeout(reproducir, 600);
  };
  addEventListener('scroll', reproducir, { once: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) videos.forEach((v) => v.pause()); else reproducir();
  });
  // ?grabar=1: sin bucle; quien graba avanza la escena fotograma a fotograma (vídeo fluido aunque el PC vaya lento)
  const grabando = new URLSearchParams(location.search).has('grabar');
  if (!grabando) renderer.setAnimationLoop(() => { if (!document.hidden) cuadro(); });
  window.__galeria = {
    listo: () => lienzo.classList.contains('lista'),
    paneles: paneles.length,
    paso: (dt) => cuadro(dt),
  };
  if (grabando) {
    // solo para grabar: los vídeos se mueven a mano (a la vez que los fotogramas) y la foto sale del lienzo
    Object.assign(window.__galeria, {
      videos,
      async videosA(t) {
        await Promise.all(videos.map((v) => new Promise((ok) => {
          if (!v.duration) return ok();
          v.addEventListener('seeked', ok, { once: true });
          v.currentTime = t % v.duration;
          setTimeout(ok, 1500);
        })));
        paneles.forEach((p) => { if (p.mat.map && p.mat.map.isVideoTexture) p.mat.map.needsUpdate = true; });
      },
      foto: () => { cuadro(0.016); return lienzo.toDataURL('image/jpeg', 0.86); },
    });
  }
}
