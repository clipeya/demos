/* alineacion.js · Adikto demo v4 · la «alineación» de tatuadores en 3D (Three.js 0.187.0, módulo)
   Qué hace: pinta en #lienzo tres figuras humanas en sombra (cuerpo negro + luz de contorno en colores de la paleta),
   con la cámara recorriendo la fila como en la presentación de un once: cada figura sale de la oscuridad, se gira a cámara
   y se cruza de brazos (o pone las manos en la cadera); al final, el equipo junto.
   Entra: window.AdiktoPasillo.t() (posición suavizada de la alineación, de -1 a 3, la da web.js) y modelos/*.glb.
   Sale: el canvas pintado; window.AdiktoAlineacion = { listo, fallo, fps }.
   Cómo se prueba: prueba_demo.py (capturas de cada parada, 0 errores de consola) y medir_v4.py (fps y rueda).
   Modelos: rpm.glb (Ready Player Me) y Michelle.glb (Mixamo), sacados de los ejemplos de three.js (r170). Son figuras de
   muestra [ejemplo]: no son los tatuadores. Licencia de uso público de esos modelos: sin comprobar antes de publicar. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const lienzo = document.getElementById('lienzo');
const estado = { listo: false, fallo: null, fps: 0, cuadros: 0 };
window.AdiktoAlineacion = estado;

/* Colores de luz: la paleta de estilo.css aclarada (luz, no pintura). lila #675788 · cian #77b0b2 · magenta #d91c9c · morado #6C2273 */
const LUZ = { dsanty: 0xe9e3da, mimi: 0xe9e3da, roland: 0xe9e3da };   // v5 (Andy 30-nov): sin neón, contraluz blanco cálido
const ORDEN = ['dsanty', 'mimi', 'roland'];

function bonito(n) { return n.replace(/^mixamorig:?/, ''); }

function iniciar() {
  let render;
  try {
    render = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { estado.fallo = 'sin WebGL'; document.documentElement.classList.add('sin3d'); return; }
  render.setClearColor(0x000000, 0);
  render.outputColorSpace = THREE.SRGBColorSpace;
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.0;

  const escena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const TAN = Math.tan(THREE.MathUtils.degToRad(13));

  // luz: casi nada de frente (solo se adivinan pliegues) y el contorno lo dan dos contraluces + el término de borde del material
  escena.add(new THREE.HemisphereLight(0x2b2a2c, 0x050505, 0.22));
  const frente = new THREE.DirectionalLight(0xfff4ea, 0.12); frente.position.set(0.6, 1.8, 3); escena.add(frente);
  const contraI = new THREE.DirectionalLight(0xffffff, 2.2); contraI.position.set(-3, 2.6, -2.5); escena.add(contraI);
  const contraD = new THREE.DirectionalLight(0xf3ede4, 1.3); contraD.position.set(3, 2.2, -2.2); escena.add(contraD);

  function materialSombra(color) {
    const m = new THREE.MeshStandardMaterial({ color: 0x0b090d, roughness: 0.58, metalness: 0.05, transparent: true });
    m.userData.u = { uLuz: { value: new THREE.Color(color) }, uFuerza: { value: 1 } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, m.userData.u);
      // altura en el mundo: la luz cae de arriba y las piernas se funden con la sombra (como en un plató)
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vAltura;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvAltura = (modelMatrix * vec4(transformed, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uLuz; uniform float uFuerza; varying float vAltura;')
        .replace('#include <opaque_fragment>',
          'float bordeK = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);\n' +
          'float alto = smoothstep(0.45, 1.2, vAltura);\n' +
          'outgoingLight *= mix(0.45, 1.0, alto);\n' +
          'outgoingLight += uLuz * uFuerza * mix(0.3, 1.0, alto) * (pow(bordeK, 5.0) * 0.16 + pow(bordeK, 12.0) * 0.28);\n#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(0.72, 1.05, vAltura);');
    };
    return m;
  }

  // apunta un hueso hacia una dirección (espacio del modelo, mirando a +Z) girándolo lo mínimo
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), qD = new THREE.Quaternion(), qP = new THREE.Quaternion(), qW = new THREE.Quaternion();
  function apuntar(raiz, b, hijo, dir) {
    raiz.updateMatrixWorld(true);
    b.getWorldPosition(vA); hijo.getWorldPosition(vB);
    qD.setFromUnitVectors(vB.sub(vA).normalize(), dir.clone().normalize());
    b.getWorldQuaternion(qW); b.parent.getWorldQuaternion(qP);
    b.quaternion.copy(qP.invert().multiply(qD).multiply(qW));
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const POSES = {
    abajo: { RightArm: V(-0.1, -1, 0.03), RightForeArm: V(-0.04, -1, 0.14), RightHand: V(-0.02, -1, 0.1),
             LeftArm: V(0.1, -1, 0.03), LeftForeArm: V(0.04, -1, 0.14), LeftHand: V(0.02, -1, 0.1) },
    brazos: { RightArm: V(-0.2, -0.82, 0.5), RightForeArm: V(0.94, 0.16, 0.3), RightHand: V(0.45, 0.05, -0.9),
              LeftArm: V(0.2, -0.82, 0.5), LeftForeArm: V(-0.93, 0.3, 0.36), LeftHand: V(-0.45, 0.1, -0.9) },
    menton: { LeftArm: V(0.16, -0.86, 0.48), LeftForeArm: V(-0.95, 0.18, 0.28), LeftHand: V(-0.5, 0.1, -0.85),
              RightArm: V(-0.12, -0.86, 0.5), RightForeArm: V(0.22, 0.95, 0.22), RightHand: V(0.15, 0.75, 0.62) },
    cadera: { RightArm: V(-0.62, -0.72, -0.18), RightForeArm: V(0.6, -0.68, 0.3), RightHand: V(0.4, -0.75, 0.3),
              LeftArm: V(0.62, -0.72, -0.18), LeftForeArm: V(-0.6, -0.68, 0.3), LeftHand: V(-0.4, -0.75, 0.3) }
  };
  const CADENA = [['RightArm', 'RightForeArm'], ['RightForeArm', 'RightHand'], ['RightHand', 'RightHandMiddle1'],
                  ['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['LeftHand', 'LeftHandMiddle1']];

  function preparar(raiz, id, gesto) {
    const H = {};
    raiz.traverse(o => { if (o.isBone) H[bonito(o.name)] = o; });
    const mat = materialSombra(LUZ[id]);
    raiz.traverse(o => {
      if (!o.isMesh) return;
      if (/Eye|Teeth/i.test(o.name)) { o.visible = false; return; }   // ojos y dientes no se ven en sombra y estorban al fundir
      o.material = mat; o.frustumCulled = false;
    });
    const reposo = {}; Object.keys(H).forEach(k => { reposo[k] = H[k].quaternion.clone(); });
    function calcula(nombre) {
      Object.keys(H).forEach(k => H[k].quaternion.copy(reposo[k]));
      const p = POSES[nombre], out = {};
      CADENA.forEach(([a, b]) => { if (H[a] && H[b]) { apuntar(raiz, H[a], H[b], p[a]); out[a] = H[a].quaternion.clone(); } });
      return out;
    }
    const q0 = calcula('abajo'), q1 = calcula(gesto);
    Object.keys(H).forEach(k => H[k].quaternion.copy(reposo[k]));
    return { raiz, H, mat, reposo, q0, q1, id };
  }

  const figuras = [];
  const carga = new GLTFLoader();
  const pedir = url => new Promise((ok, mal) => carga.load(url, ok, undefined, mal));
  Promise.all([pedir('modelos/rpm.glb'), pedir('modelos/Michelle.glb')]).then(([rpm, mic]) => {
    // D'Santy: con sombrero, brazos cruzados · Mimi: manos en la cadera · Roland: sin sombrero, mano al mentón
    const a = rpm.scene;
    const c = SkeletonUtils.clone(rpm.scene);
    c.traverse(o => { if (o.isMesh && /Headwear/i.test(o.name)) o.visible = false; });
    const b = mic.scene;
    // proporción más real: el modelo es de dibujo (cabeza grande, brazos y piernas muy finos). El eje Y del hueso va a lo largo.
    b.traverse(o => { if (!o.isBone) return; const n = bonito(o.name);
      if (n === 'Head') o.scale.setScalar(0.8);
      if (/^(Left|Right)(Arm|UpLeg)$/.test(n)) o.scale.set(1.22, 1, 1.22); });
    figuras.push(preparar(a, 'dsanty', 'brazos'), preparar(b, 'mimi', 'cadera'), preparar(c, 'roland', 'menton'));
    figuras.forEach(f => escena.add(f.raiz));
    estado.listo = true;
    document.documentElement.classList.add('con3d');
    pedirCuadro();
  }).catch(e => { estado.fallo = 'modelos: ' + (e && e.message || e); document.documentElement.classList.add('sin3d'); });

  /* --------- dónde está cada cosa según T (-1 entrada · 0, 1, 2 cada tatuador · 3 el equipo junto) --------- */
  const suave = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const tramo = (t, a, b) => suave((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const SEP = 1.25;                          // separación en la fila mientras se presentan
  function plano(movil) {                    // encuadres: centro (x, y), alto visible H (m), punto de anclaje en pantalla
    return movil
      ? { uno: { y: 1.5, H: 1.32, ax: 0.5, ay: 0.5 }, todos: { y: 1.3, H: 2.6, ax: 0.5, ay: 0.42 }, sepFin: 0.52 }   // v5: de cintura para arriba
      : { uno: { y: 1.48, H: 1.18, ax: 0.33, ay: 0.5 }, todos: { y: 1.32, H: 1.6, ax: 0.33, ay: 0.48 }, sepFin: 0.66 };
  }
  let W = 1, Hh = 1, movil = false;
  function medir() {
    const r = lienzo.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); Hh = Math.max(1, Math.round(r.height)); movil = W < 760;
    render.setPixelRatio(Math.min(devicePixelRatio || 1, movil ? 1.5 : 1.75));
    render.setSize(W, Hh, false);
    cam.aspect = W / Hh;
  }
  medir(); addEventListener('resize', () => { medir(); pedirCuadro(); });

  function colocarCamara(T, reloj) {
    const P = plano(movil);
    let x, y, H, ax, ay;
    if (T <= 2) {
      const k = Math.max(0, Math.min(2, T)), i = Math.floor(Math.min(k, 1.999)), f = suave(k - i);
      x = lerp((i - 1) * SEP, i * SEP, f);
      y = P.uno.y; H = P.uno.H; ax = P.uno.ax; ay = P.uno.ay;
      if (T < 0) { const e = suave(-T); H *= 1 + 0.35 * e; x = -SEP; y += 0.1 * e; }   // antes de la 1.ª: cámara más atrás
    } else {
      const f = tramo(T, 2, 3);
      x = lerp(SEP, 0, f); y = lerp(P.uno.y, P.todos.y, f); H = lerp(P.uno.H, P.todos.H, f);
      ax = lerp(P.uno.ax, P.todos.ax, f); ay = lerp(P.uno.ay, P.todos.ay, f);
    }
    x += Math.sin(reloj * 0.31) * 0.012; y += Math.sin(reloj * 0.23) * 0.008;   // pulso de cámara al hombro, casi nada
    const d = (H / 2) / TAN;
    cam.position.set(x, y, d); cam.lookAt(x, y, 0);
    cam.setViewOffset(W, Hh, (0.5 - ax) * W, (0.5 - ay) * Hh, W, Hh);
    cam.updateProjectionMatrix();
  }

  const qT = new THREE.Quaternion(), eT = new THREE.Euler();
  function posarFigura(f, i, T, reloj) {
    const P = plano(movil);
    const entra = tramo(T, i - 1, i);                      // 0 → 1 mientras sale de la sombra
    const gesto = tramo(T, i - 0.55, i - 0.02);            // brazos: empieza a mitad de la entrada y acaba en la parada
    const giro = tramo(T, i - 0.9, i - 0.1);
    const junta = tramo(T, 2, 3);
    const enFoco = 1 - Math.min(1, Math.abs(T - i) / 0.85);
    const finalK = junta;
    f.raiz.visible = entra > 0.001;
    if (!f.raiz.visible) return;
    const xFila = i * SEP - SEP, xFin = (i - 1) * P.sepFin;
    const x = lerp(xFila, xFin, finalK);
    const z = lerp(-0.7, 0, entra) + (i !== 1 ? -0.3 : 0.05) * finalK;
    f.raiz.position.set(x, 0, z);
    const lado = i === 1 ? 1 : -1;
    f.raiz.rotation.y = lerp(0.62 * lado, 0, giro) + (i === 0 ? 0.16 : i === 2 ? -0.16 : 0) * finalK + Math.sin(reloj * 0.5 + i) * 0.012;
    f.mat.opacity = suave(entra * 1.6);
    f.mat.userData.u.uFuerza.value = lerp(0.12, 1, Math.max(enFoco, finalK * 0.95)) * suave(entra * 1.3);
    // brazos: de caídos al gesto
    CADENA.forEach(([a]) => { const b = f.H[a]; if (b && f.q0[a]) b.quaternion.copy(f.q0[a]).slerp(f.q1[a], gesto); });
    // respiración y cabeza: la cabeza mira a cámara un poco después que el cuerpo
    const resp = Math.sin(reloj * 1.7 + i * 1.3);
    if (f.H.Spine1) { f.H.Spine1.quaternion.copy(f.reposo.Spine1); eT.set(resp * 0.012, 0, 0); qT.setFromEuler(eT); f.H.Spine1.quaternion.multiply(qT); }
    if (f.H.Head) {
      const cab = lerp(0.42 * lado, 0, tramo(T, i - 0.6, i)) - f.raiz.rotation.y * 0.15;
      f.H.Head.quaternion.copy(f.reposo.Head); eT.set(-0.04 + Math.sin(reloj * 0.6 + i) * 0.01, cab + Math.sin(reloj * 0.4 + i * 2) * 0.02, 0); qT.setFromEuler(eT); f.H.Head.quaternion.multiply(qT);
    }
  }

  /* --------- bucle: solo mientras la sección se ve --------- */
  let visible = false, pedido = false, cuentaT = performance.now(), cuenta = 0;
  const reloj0 = performance.now();
  function pedirCuadro() { if (!pedido && visible) { pedido = true; requestAnimationFrame(cuadro); } }
  function cuadro(ahora) {
    pedido = false;
    if (!visible) return;
    const reloj = (ahora - reloj0) / 1000;
    const T = window.AdiktoPasillo ? window.AdiktoPasillo.t() : 0;
    colocarCamara(T, reloj);
    figuras.forEach((f, i) => posarFigura(f, i, T, reloj));
    render.render(escena, cam);
    cuenta++; estado.cuadros++;
    if (ahora - cuentaT > 1000) { estado.fps = Math.round(cuenta * 1000 / (ahora - cuentaT)); cuenta = 0; cuentaT = ahora; }

    pedirCuadro();
  }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) pedirCuadro(); }, { rootMargin: '20% 0px' }).observe(lienzo);
  estado.cuadro = () => { const v = visible; visible = true; cuadro(performance.now()); visible = v; };
}

// No se carga nada pesado hasta que el pasillo está cerca (la primera pantalla, el logo, va primero)
const zona = document.getElementById('pasillo');
// Espera al evento load y a que la página esté ociosa (o a que el pasillo asome, si alguien baja muy rápido): así los
// 5 MB de modelos no compiten con el logo de la primera pantalla (LCP).
if (lienzo && zona && document.documentElement.classList.contains('vivo3d')) {
  let hecho = false;
  const ya = () => { if (hecho) return; hecho = true; io.disconnect(); iniciar(); };
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) ya(); }, { rootMargin: '0px' });
  io.observe(zona);
  const ocioso = window.requestIdleCallback || (f => setTimeout(f, 300));
  const tras = () => setTimeout(() => ocioso(ya, { timeout: 1500 }), 900);
  if (document.readyState === 'complete') tras(); else addEventListener('load', tras, { once: true });
}
