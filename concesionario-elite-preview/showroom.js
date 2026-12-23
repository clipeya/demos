/* Nocturna · showroom 3D de la portada (Clipeya, 23-dic-2026).
   Nave oscura con suelo de espejo y tiras de luz: avanzas por el pasillo y los coches del stock quedan a los lados.
   El Ferrari 458 es el modelo 3D real (mismo que su ficha); el resto, sus fotos de estudio en paneles de luz.
   Cada coche lleva su nombre y precio; al tocarlo vas a su ficha o a su tarjeta del stock.
   En la página solo hay un póster y un botón: three.js y el modelo se descargan al entrar, y el scroll no se toca. */
const V = new URL(import.meta.url).search;
const libsVisor = () => import('./visor.js' + V);

/* textura de máscara: el panel se funde con la oscuridad de la nave (sin bordes duros) */
function mascara(T){
  const c = document.createElement('canvas'); c.width = 256; c.height = 144;
  const g = c.getContext('2d'), img = g.createImageData(256, 144);
  const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < 144; y++) for (let x = 0; x < 256; x++){
    const dx = Math.abs(x / 255 - .5) * 2, dy = Math.abs(y / 143 - .5) * 2, v = (1 - s(.5, .98, dx)) * (1 - s(.42, .96, dy)) * 255, k = (y * 256 + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); return new T.CanvasTexture(c);
}
/* charco de luz en el suelo, delante de cada coche */
function charco(T){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c);
}
/* rótulo del fondo de la nave */
function rotulo(T){
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 256);
  g.font = '400 120px Michroma, "Manrope", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.letterSpacing = '40px'; g.fillStyle = '#ece7de'; g.fillText('NOCTURNA', 1024, 128);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export async function escenaShowroom(lienzo, cfg, {foto = false} = {}){
  const {cargaTres, cargaCoche} = await libsVisor();
  const {T, RoomEnvironment, Reflector} = await cargaTres();
  if (document.fonts) await document.fonts.load('400 120px Michroma').catch(() => {});
  const renderer = new T.WebGLRenderer({canvas: lienzo, antialias: true, preserveDrawingBuffer: foto, powerPreference: 'high-performance'});
  renderer.setPixelRatio(foto ? 1 : Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(); scene.background = new T.Color(0x050506); scene.fog = new T.Fog(0x050506, 14, 40);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const coches = cfg.coches, PASO = 6.5, Z0 = -6, n = coches.length;
  const fin = Z0 - PASO * (n - 1) - 9, largo = 8 - fin + 4, zc = (8 + fin) / 2;
  /* suelo: espejo bajo un velo oscuro (reflejo húmedo de las luces) */
  const tx = foto ? 2048 : 1024;
  const espejo = new Reflector(new T.PlaneGeometry(14, largo), {textureWidth: tx, textureHeight: tx, color: 0x8c8c8c});
  espejo.rotation.x = -Math.PI / 2; espejo.position.z = zc; scene.add(espejo);
  const velo = new T.Mesh(new T.PlaneGeometry(14, largo), new T.MeshBasicMaterial({color: 0x050506, transparent: true, opacity: .72}));
  velo.rotation.x = -Math.PI / 2; velo.position.set(0, .002, zc); scene.add(velo);
  /* paredes y techo, casi negros */
  const muro = new T.MeshStandardMaterial({color: 0x0d0d0f, roughness: .8, metalness: .05, envMapIntensity: .25});
  for (const s of [-1, 1]){ const m = new T.Mesh(new T.PlaneGeometry(largo, 6), muro); m.rotation.y = -s * Math.PI / 2; m.position.set(s * 7, 3, zc); scene.add(m); }
  const techo = new T.Mesh(new T.PlaneGeometry(14, largo), new T.MeshBasicMaterial({color: 0x07070a})); techo.rotation.x = Math.PI / 2; techo.position.set(0, 5.4, zc); scene.add(techo);
  const fondoM = new T.Mesh(new T.PlaneGeometry(14, 6), new T.MeshBasicMaterial({color: 0x09090b})); fondoM.position.set(0, 3, fin - 2); scene.add(fondoM);
  const logo = new T.Mesh(new T.PlaneGeometry(7, .875), new T.MeshBasicMaterial({map: rotulo(T), transparent: true, blending: T.AdditiveBlending, toneMapped: false}));
  logo.position.set(0, 2.6, fin - 1.98); scene.add(logo);
  /* luz: tiras longitudinales y travesaños en el techo, línea de zócalo en las paredes */
  const blanco = new T.MeshBasicMaterial({color: 0xffffff, toneMapped: false}), frio = new T.MeshBasicMaterial({color: 0xbfc8d8, toneMapped: false});
  for (const x of [-2.4, 2.4]){ const t = new T.Mesh(new T.BoxGeometry(.07, .02, largo), blanco); t.position.set(x, 5.38, zc); scene.add(t); }
  for (let z = 6; z > fin - 1; z -= PASO / 2){ const t = new T.Mesh(new T.BoxGeometry(4.8, .02, .06), frio); t.position.set(0, 5.38, z); scene.add(t); }
  for (const s of [-1, 1]){ const t = new T.Mesh(new T.BoxGeometry(.02, .025, largo), frio); t.position.set(s * 6.97, .06, zc); scene.add(t); }
  /* coches */
  const tlo = new T.TextureLoader(), mk = mascara(T), ch = charco(T), objetos = [], hits = [];
  const ang = .62;
  coches.forEach((c, i) => {
    const s = i % 2 ? 1 : -1, g = new T.Group(); g.position.z = Z0 - i * PASO; scene.add(g);
    const tex = tlo.load(c.f); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const panel = new T.Mesh(new T.PlaneGeometry(4.8, 2.7), new T.MeshBasicMaterial({map: tex, alphaMap: mk, transparent: true, depthWrite: false, toneMapped: false}));
    panel.position.y = 1.72; panel.rotation.y = -s * ang; g.add(panel);
    const repisa = new T.Mesh(new T.BoxGeometry(3.6, .025, .04), frio); repisa.position.set(0, .3, .02); repisa.rotation.y = -s * ang; g.add(repisa);
    const luz = new T.Mesh(new T.PlaneGeometry(5.5, 4), new T.MeshBasicMaterial({map: ch, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0x7d8494, toneMapped: false}));
    luz.rotation.x = -Math.PI / 2; luz.position.set(0, .004, .6); g.add(luz);
    const hit = new T.Mesh(new T.BoxGeometry(4.8, 3, 1.6), new T.MeshBasicMaterial({visible: false})); hit.position.y = 1.6; hit.rotation.y = -s * ang; hit.userData.i = i; g.add(hit); hits.push(hit);
    objetos.push({c, s, g, panel, repisa, alto: 3.25});
  });
  /* el Ferrari: modelo 3D real sobre plataforma giratoria (sustituye a su panel cuando carga) */
  const i3d = coches.findIndex(c => c.glb);
  let girar = null;
  if (i3d >= 0 && cfg.glb){
    try {
      const {coche} = await cargaCoche(cfg.glb), o = objetos[i3d];
      const plato = new T.Mesh(new T.CylinderGeometry(2.75, 2.75, .1, 96), new T.MeshStandardMaterial({color: 0x0b0b0d, metalness: .6, roughness: .45, envMapIntensity: .35}));
      plato.position.y = .05; o.g.add(plato);
      const aro = new T.Mesh(new T.TorusGeometry(2.76, .012, 8, 160), blanco); aro.rotation.x = Math.PI / 2; aro.position.y = .1; o.g.add(aro);
      const giro = new T.Group(); giro.position.y = .1; giro.add(coche);  o.g.add(giro);
      const foco = new T.SpotLight(0xffffff, 45, 12, .42, .8, 1.6); foco.position.set(-o.s * .8, 6.5, 2.2); foco.target = giro; o.g.add(foco);
      const contra = new T.DirectionalLight(0xcfd8ff, 1.6); contra.position.set(o.s * 3, 4, -8); contra.target = giro; o.g.add(contra);
      o.panel.visible = false; o.repisa.visible = false; o.alto = 1.95; o.modelo = true;
      girar = t => { giro.rotation.y = .5 + t * .00022; };
    } catch (err){ console.warn('showroom: el modelo no ha cargado, queda la foto', err); }
  }
  const camera = new T.PerspectiveCamera(52, 16 / 9, .1, 80);
  let X = 3.9;
  const coloca = () => { objetos.forEach(o => { o.g.position.x = o.s * (o.modelo ? X - .4 : X); }); };
  const tam = (w, h) => {
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 70 : 50; X = camera.aspect < 1 ? 2.75 : 3.9; coloca(); camera.updateProjectionMatrix();
  };
  /* cámara en el pasillo: mira hacia delante y gira un poco hacia el coche que viene */
  const mira = new T.Vector3(); let yaw = 0;
  const ponZ = (z, suave = true) => {
    let peso = 0, lado = 0;
    objetos.forEach(o => { const d = z - o.g.position.z; if (d > 1 && d < 11){ const w = Math.sin(Math.PI * (d - 1) / 10); lado += o.s * w; peso += w; } });
    const obj = peso ? lado / Math.max(1, peso) * (camera.aspect < 1 ? .34 : .16) : 0;
    yaw = suave ? yaw + (obj - yaw) * .06 : obj;
    camera.position.set(0, 1.62, z);
    mira.set(Math.sin(yaw) * 8, 1.32, z - Math.cos(yaw) * 8); camera.lookAt(mira);
  };
  const render = t => { if (girar) girar(t); renderer.render(scene, camera); };
  const paradas = objetos.map(o => o.g.position.z + 6.2);
  return {T, renderer, scene, camera, tam, ponZ, render, objetos, hits, paradas, inicio: 6.5, final: fin + 4,
    cerrar(){ renderer.dispose(); pm.dispose(); scene.traverse(o => { o.geometry?.dispose(); }); }};
}

/* ---------- interfaz: póster en la página, capa a pantalla completa al entrar ---------- */
const sec = document.querySelector('[data-showroom]');
if (sec){
  const cfg = JSON.parse(sec.dataset.showroom);
  const capa = document.createElement('div');
  capa.className = 'v3d-capa sr-capa'; capa.hidden = true;
  capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-label', 'Showroom 3D');
  capa.innerHTML = `<div class="v3d-escena sr-escena"></div><div class="sr-etis"></div>
    <p class="v3d-pista sr-pista">Arrastra para avanzar · toca un coche para ver su ficha</p>
    <div class="sr-nav"><button type="button" class="sr-b" data-d="-1" aria-label="Coche anterior">‹</button><a class="sr-b sr-todo" href="#stock">Ver todo el stock</a><button type="button" class="sr-b" data-d="1" aria-label="Coche siguiente">›</button></div>
    <button type="button" class="v3d-salir">Salir del showroom <span aria-hidden="true">×</span></button>
    <div class="v3d-carga" role="status">Abriendo el showroom…</div>`;
  document.body.append(capa);
  const $ = s => capa.querySelector(s), escena = $('.sr-escena'), etis = $('.sr-etis'), carga = $('.v3d-carga');
  let activo = null, volverA = null;

  const ve = href => {
    cierra();
    if (href.startsWith('#')){ const t = document.querySelector(href); if (t){ t.scrollIntoView({block: 'center'}); t.classList.add('marcada'); setTimeout(() => t.classList.remove('marcada'), 2400); } }
    else location.href = href;
  };
  function cierra(){
    if (!activo) return;
    activo.parar(); activo = null; escena.innerHTML = ''; etis.innerHTML = '';
    capa.hidden = true; document.documentElement.classList.remove('v3d-on'); volverA && volverA.focus();
  }
  $('.v3d-salir').addEventListener('click', cierra);
  $('.sr-todo').addEventListener('click', e => { e.preventDefault(); ve('#stock'); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && activo) cierra(); });

  async function abre(boton){
    volverA = boton; capa.hidden = false; document.documentElement.classList.add('v3d-on');
    carga.hidden = false; carga.classList.remove('mal'); carga.textContent = 'Abriendo el showroom…';
    $('.v3d-salir').focus();
    try { activo = await monta(); }
    catch (err){ console.warn('showroom', err); carga.textContent = 'No se ha podido abrir el showroom 3D en este dispositivo. Tienes todo el stock con fotos justo debajo.'; carga.classList.add('mal'); activo = {parar(){}}; return; }
    carga.hidden = true;
  }
  sec.querySelectorAll('.sr-abrir').forEach(b => b.addEventListener('click', () => abre(b)));

  async function monta(){
    const lienzo = document.createElement('canvas'); escena.append(lienzo);
    const s = await escenaShowroom(lienzo, cfg);
    const {T, camera, objetos, paradas} = s;
    const ajusta = () => s.tam(escena.clientWidth, escena.clientHeight);
    const ro = new ResizeObserver(ajusta); ro.observe(escena); ajusta();
    /* rótulos: nombre y precio de cada coche, se pueden tocar */
    const rot = objetos.map(o => {
      const a = document.createElement('a'); a.className = 'sr-eti'; a.href = o.c.h;
      a.innerHTML = `<b>${o.c.n}</b><span>${o.c.p}</span>`;
      a.addEventListener('click', e => { e.preventDefault(); ve(o.c.h); });
      etis.append(a); return a;
    });
    let z = s.inicio, meta = paradas[0], vivo = true, tocado = false, ultimo = performance.now(), k = 0;
    const lim = v => Math.max(s.final, Math.min(s.inicio, v));
    const sig = d => { const i = paradas.findIndex(p => p < Math.min(z, meta) - .5); let j = d > 0 ? (i < 0 ? paradas.length : i) : paradas.findLastIndex(p => p > Math.max(z, meta) + .5);
      meta = j >= paradas.length ? s.final : j < 0 ? s.inicio : paradas[j]; };
    const v = new T.Vector3();
    (function bucle(t){
      if (!vivo) return;
      /* visita guiada: se para en cada coche unos segundos hasta que la persona toma el control */
      if (!tocado && Math.abs(z - meta) < .05 && t - ultimo > 3200){ k++; meta = k < paradas.length ? paradas[k] : s.final; ultimo = t; }
      if (Math.abs(z - meta) >= .05) ultimo = t;
      z += (meta - z) * .035; s.ponZ(z); s.render(t || 0);
      const W = escena.clientWidth, H = escena.clientHeight;
      objetos.forEach((o, i) => {
        const d = z - o.g.position.z; v.set(o.g.position.x, o.alto, o.g.position.z).project(camera);
        const dentro = v.z < 1 && Math.abs(v.x) < .92 && v.y < .9 && d > 1.2 && d < 21;
        const op = dentro ? Math.min(1, (21 - d) / 5, (d - 1.2) / 2) : 0, r = rot[i];
        r.style.opacity = op.toFixed(2); r.style.pointerEvents = op > .4 ? 'auto' : 'none'; r.tabIndex = op > .4 ? 0 : -1;
        if (dentro){ const m = r.offsetWidth / 2 + 10, x = Math.max(m, Math.min(W - m, (v.x + 1) / 2 * W)), y = Math.max(r.offsetHeight + 70, (1 - v.y) / 2 * H);
          r.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; }
      });
      requestAnimationFrame(bucle);
    })(performance.now());
    /* mover: arrastrar (vertical u horizontal), rueda, flechas y botones */
    let p0 = null, mov = 0;
    const abajo = e => { escena.setPointerCapture(e.pointerId); p0 = {x: e.clientX, y: e.clientY}; mov = 0; tocado = true; };
    const mueve = e => { if (!p0) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; mov += Math.abs(dx) + Math.abs(dy);
      const d = Math.abs(dx) > Math.abs(dy) ? dx : dy; meta = lim(meta + d * .03); z = lim(z + d * .03); p0 = {x: e.clientX, y: e.clientY}; };
    const arriba = e => { if (p0 && mov < 8){ const r = escena.getBoundingClientRect(), ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
        const h = ray.intersectObjects(s.hits, false)[0]; if (h) ve(objetos[h.object.userData.i].c.h); }
      p0 = null; };
    const rueda = e => { e.preventDefault(); tocado = true; meta = lim(meta - e.deltaY * .012); };
    const teclas = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight'){ tocado = true; sig(1); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft'){ tocado = true; sig(-1); } };
    escena.addEventListener('pointerdown', abajo); escena.addEventListener('pointermove', mueve);
    escena.addEventListener('pointerup', arriba); escena.addEventListener('pointercancel', () => { p0 = null; });
    escena.addEventListener('wheel', rueda, {passive: false}); addEventListener('keydown', teclas);
    const botones = [...capa.querySelectorAll('.sr-b[data-d]')], pulsa = e => { tocado = true; sig(+e.currentTarget.dataset.d); };
    botones.forEach(b => b.addEventListener('click', pulsa));
    return {parar(){ vivo = false; ro.disconnect(); removeEventListener('keydown', teclas); botones.forEach(b => b.removeEventListener('click', pulsa)); s.cerrar(); }};
  }
}
