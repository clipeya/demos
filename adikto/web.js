/* web.js · Adikto demo · comportamiento de index.html v4 (28-nov tarde: pasillo → «alineación» 3D en sombra con alineacion.js; v2.1: entrada sola sin botón, altavoz opcional, pasillo sin desborde; pasillo 3D de artistas, walk-in, agenda, formulario, antes/después)
   Entra: window.Adikto (app.js). Sale: la página viva. Se prueba con prueba_demo.py. */
(function () {
  const A = window.Adikto;
  const $ = s => document.querySelector(s);
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 1. Sonido: máquina de tatuar con Web Audio (sin audios de terceros) ----------
     Zumbido de bobina ~124 Hz: diente de sierra filtrado (cuerpo) + ruido en banda modulado a la misma
     frecuencia (el golpe de la aguja) + leve vaivén del motor. Solo suena si el usuario activa el altavoz. */
  const Sonido = (function () {
    let ctx = null, activo = false, master = null, ruido = null;
    function crear() {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      ctx = new C(); master = ctx.createGain(); master.gain.value = 0.0001; master.connect(ctx.destination);
      const n = ctx.sampleRate * 2; ruido = ctx.createBuffer(1, n, ctx.sampleRate); const d = ruido.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return true;
    }
    function zumbido(dur, fuerza) {
      if (!activo || !ctx) return;
      const t = ctx.currentTime, f0 = 124;
      const env = ctx.createGain(); env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(fuerza, t + 0.09);
      env.gain.setValueAtTime(fuerza, t + Math.max(0.1, dur - 0.28));
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      env.connect(master);
      const saw = ctx.createOscillator(); saw.type = 'sawtooth'; saw.frequency.setValueAtTime(82, t); saw.frequency.exponentialRampToValueAtTime(f0, t + 0.22);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 2.5;
      const gS = ctx.createGain(); gS.gain.value = 0.55; saw.connect(lp).connect(gS).connect(env);
      const vai = ctx.createOscillator(); vai.frequency.value = 6.5; const gV = ctx.createGain(); gV.gain.value = 2.2; vai.connect(gV).connect(saw.frequency);
      const nz = ctx.createBufferSource(); nz.buffer = ruido; nz.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 1.1;
      const am = ctx.createGain(); am.gain.value = 0;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.setValueAtTime(82, t); lfo.frequency.exponentialRampToValueAtTime(f0, t + 0.22);
      const gL = ctx.createGain(); gL.gain.value = 0.32; lfo.connect(gL).connect(am.gain);
      nz.connect(bp).connect(am).connect(env);
      [saw, vai, nz, lfo].forEach(o => { o.start(t); o.stop(t + dur + 0.05); });
    }
    function encender() {
      if (!ctx && !crear()) return false;
      if (ctx.state === 'suspended') ctx.resume();
      activo = true; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0.22, ctx.currentTime, 0.02);
      return true;
    }
    function apagar() { activo = false; if (ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); }
    function despertar() { if (ctx && ctx.state === 'suspended') ctx.resume(); }
    return { encender, apagar, zumbido, despertar, get activo() { return activo; } };
  })();
  /* ---------- 1b. Altavoz y entrada sola ----------
     La entrada (gota → logo) arranca sola al cargar, siempre en silencio: el navegador no deja sonar audio sin un gesto.
     El altavoz de la cabecera (fijo, pequeño) es lo único que enciende el sonido. Si ya se activó otra vez (localStorage),
     el primer toque o tecla lo reanuda; el scroll por sí solo no cuenta como gesto, así que el zumbido llega con ese toque. */
  const bSon = $('#sonido'), PREF = 'adikto:sonido';
  const quiere = () => { try { return localStorage.getItem(PREF) === '1'; } catch (e) { return false; } };
  const guardar = v => { try { localStorage.setItem(PREF, v ? '1' : '0'); } catch (e) {} };
  function pintarSonido() {
    bSon.setAttribute('aria-pressed', String(Sonido.activo));
    bSon.setAttribute('aria-label', Sonido.activo ? 'Sonido activado. Silenciar' : 'Sonido apagado. Activar sonido');
  }
  bSon.addEventListener('click', () => {
    if (Sonido.activo) { Sonido.apagar(); guardar(false); }
    else if (Sonido.encender()) { guardar(true); Sonido.zumbido(0.9, 0.7); }
    pintarSonido();
  });
  function primerGesto(ev) {
    if (ev.target && ev.target.closest && ev.target.closest('#sonido')) return; // el propio altavoz ya lo gestiona
    if (!quiere()) return;                                                       // altavoz apagado: silencio siempre
    if (!Sonido.activo) { if (Sonido.encender()) { Sonido.zumbido(0.6, 0.5); pintarSonido(); } }
    else Sonido.despertar();                                                     // por si el navegador lo dejó en pausa
  }
  ['pointerup', 'touchend', 'keydown'].forEach(n => addEventListener(n, primerGesto, { capture: true, passive: true }));
  pintarSonido();

  const entrada = $('#intro'); let dentro = false;
  function entrar() {
    if (dentro) return; dentro = true;
    entrada.classList.add('dentro'); document.documentElement.classList.add('ya-dentro');
  }
  // Dos fotogramas: el navegador pinta primero el estado tapado y luego arranca la animación (si no, se la salta).
  requestAnimationFrame(() => requestAnimationFrame(entrar)); setTimeout(entrar, 600); // respaldo si no hay fotogramas (pestaña de fondo)
  window.AdiktoEntrada = { dentro: () => dentro };

  /* ---------- 2. Walk-in hoy ---------- */
  function pintarWalkin() {
    const w = A.walkin(); const L = $('#walkinLista');
    if (!w.abierto) { L.innerHTML = '<div class="wk-cerrado">Ahora el estudio está cerrado. Abrimos de martes a sábado, de 10:00 a 20:30. Mira los huecos de la semana en la agenda.</div>'; return; }
    if (!w.libres.length) { L.innerHTML = '<div class="wk-cerrado">Ahora mismo están todos con clientes (' + w.franja.ini + '-' + w.franja.fin + '). Mira el siguiente hueco libre en la agenda.</div>'; return; }
    L.innerHTML = w.libres.map(t => '<div class="wk"><div><span class="punto"></span><b>' + esc(t.nombre) + '</b><small>Libre ' + w.franja.ini + '-' + w.franja.fin + ' · ven sin cita</small></div><a class="btn btn-borde" href="#agenda" data-ver="' + t.id + '">Agenda</a></div>').join('');
  }

  /* ---------- 3. Alineación (v4, 28-nov): presentación tipo once inicial ----------
     Andy 28-nov: «como cuando empieza un partido… salen todos los jugadores… se cruzan de brazos… mirando a cámara»,
     «sombra negra pero más grande, más de cerca, más en 3D», «sin tanto neón», «parar justamente en la ficha de cada tatuador».
     Aquí: fichas, fondo de color fundido y el recorrido por scroll. Las figuras 3D las pinta alineacion.js leyendo t(). */
  const T = A.TATUADORES, N = T.length;
  function huecosDe(t) {
    const s = A.leer(), out = [];
    A.semana().forEach(d => A.FRANJAS.forEach(f => { if (out.length < 3 && A.estado(A.clave(t.id, d.iso, f.ini), s) === 'libre') out.push(d.txt + ' ' + f.ini); }));
    return out.map(h => '<li>' + esc(h) + '</li>').join('') || '<li class="nada">Sin huecos esta semana</li>';
  }
  function tablaTodos() {
    const s = A.leer(), dias = A.semana();
    const cab = '<tr><th scope="col"><span class="sr">Tatuador</span></th>' + dias.map(d => '<th scope="col">' + esc(d.txt) + ' <small>' + d.num + '</small></th>').join('') + '</tr>';
    const filas = T.map(t => '<tr><th scope="row">' + esc(t.nombre) + '</th>' + dias.map(d => {
      const f = A.FRANJAS.find(f => A.estado(A.clave(t.id, d.iso, f.ini), s) === 'libre');
      return '<td>' + (f ? '<b>' + f.ini + '</b>' : '<span>·</span>') + '</td>';
    }).join('') + '</tr>').join('');
    return '<table class="tabla-todos"><caption class="sr">Primer hueco libre de cada tatuador por día</caption><thead>' + cab + '</thead><tbody>' + filas + '</tbody></table>';
  }
  const dos = n => (n < 10 ? '0' : '') + n;
  $('#artistas').innerHTML = T.map((t, i) => '<article class="artista" id="art-' + t.id + '" data-i="' + i + '" aria-labelledby="n-' + t.id + '"><div class="ficha">' +
      '<p class="par-num"><b>' + dos(i + 1) + '</b><span>/ ' + dos(N) + ' · Tatuador</span></p>' +
      '<h2 class="par-nombre" id="n-' + t.id + '">' + esc(t.nombre) + '</h2>' +
      '<p class="par-estilo">' + esc(t.estilos.join(' · ')) + ' <span class="ej">[ejemplo]</span></p>' +
      (t.ig ? '<p class="par-ig"><a href="https://www.instagram.com/' + t.ig + '/" target="_blank" rel="noopener">@' + t.ig + '</a></p>' : '') +
      '<p class="par-sub">Próximos huecos <span class="ej">· demo</span></p><ul class="mini-huecos" data-huecos="' + t.id + '">' + huecosDe(t) + '</ul>' +
      '<a class="btn btn-tinta" href="#agenda" data-ver="' + t.id + '">Ver su agenda</a></div></article>').join('') +
    '<article class="artista juntos" id="art-juntos" data-i="' + N + '" aria-labelledby="n-juntos"><div class="ficha">' +
      '<p class="par-num"><span>' + T.map(t => esc(t.nombre)).join(' · ') + '</span></p>' +
      '<h2 class="par-nombre" id="n-juntos">Agenda de todos</h2>' +
      '<p class="par-estilo">Primer hueco libre de cada uno, de martes a sábado.</p>' +
      '<div class="tabla-caja" id="tablaTodos">' + tablaTodos() + '</div><a class="btn btn-tinta" href="#agenda">Pedir cita</a></div></article>';
  $('#nombres').innerHTML = T.map(t => '<span>' + esc(t.nombre) + '</span>').join('') + '<span>Adikto</span>';
  addEventListener('adikto:cambio', () => { document.querySelectorAll('[data-huecos]').forEach(u => { u.innerHTML = huecosDe(A.tatuador(u.dataset.huecos)); }); });
  addEventListener('adikto:cambio', () => { $('#tablaTodos').innerHTML = tablaTodos(); });

  const pasillo = $('#pasillo'), arts = [...document.querySelectorAll('.artista')], barra = $('#progreso'), guiaN = $('#guiaN');
  const nombres = [...document.querySelectorAll('#nombres span')], luces = [...document.querySelectorAll('#luces i')];
  const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  const vivo = !reducido && 'IntersectionObserver' in window;
  if (vivo && webgl) document.documentElement.classList.add('vivo3d');
  const K = arts.length;                      // paradas: 3 tatuadores + el equipo junto
  const VIAJE = 1, QUIETO = 1.35, SEG = VIAJE + QUIETO, TOTAL = K * SEG;
  const suave = x => x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x);   // arranca y frena sin tirón
  // el recorrido empieza cuando la sección asoma (15 % de pantalla) (la 1.ª figura sale de la sombra mientras entras)
  const inicio = () => pasillo.offsetTop - innerHeight * 0.85;
  const fin = () => pasillo.offsetTop + pasillo.offsetHeight - innerHeight;
  function objetivo(y) {
    const u = Math.min(1, Math.max(0, (y - inicio()) / (fin() - inicio()))) * TOTAL;
    const k = Math.min(K - 1, Math.floor(u / SEG)), d = u - k * SEG;
    return d < VIAJE ? (k - 1) + suave(d / VIAJE) : k;
  }
  // scroll en el que la ficha i está quieta delante (mitad de su tramo quieto); lo usan la prueba y las capturas
  function posicion(i) { const u = i * SEG + VIAJE + QUIETO * 0.5; return Math.round(inicio() + (u / TOTAL) * (fin() - inicio())); }
  function tramoQuieto(i) { const a = inicio(), L = fin() - a; return [a + (i * SEG + VIAJE) / TOTAL * L, a + ((i + 1) * SEG) / TOTAL * L]; }
  let tObj = -1, tVer = -1, enVista = false, bucle = false, tPrev = 0;
  window.AdiktoPasillo = { posicion, tramoQuieto, vivo: () => vivo, n: K, t: () => tVer, objetivo: () => tObj };

  const tramo = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  function pintar() {
    const t = tVer;
    arts.forEach((el, k) => {
      const d = Math.abs(t - k), o = 1 - tramo(d, 0.1, 0.42);
      el.style.display = o > 0.002 ? '' : 'none';
      el.style.opacity = o.toFixed(3);
      el.style.setProperty('--y', (Math.max(-1, Math.min(1, k - t)) * 26).toFixed(1) + 'px');
      el.classList.toggle('activo', o > 0.6);
    });
    nombres.forEach((el, k) => { const o = 1 - tramo(Math.abs(t - k), 0.15, 0.6); el.style.opacity = o.toFixed(3); el.style.transform = 'translate3d(' + ((k - t) * 9).toFixed(2) + 'vw,0,0)'; });
    luces.forEach((el, k) => { el.style.opacity = (1 - tramo(Math.abs(t - k), 0, 1)).toFixed(3); });
    const p = (t + 1) / K;
    barra.style.transform = 'scaleX(' + Math.max(0, Math.min(1, p)).toFixed(4) + ')';
    const n = Math.max(1, Math.min(K, Math.round(t) + 1)), txt = dos(n) + ' / ' + dos(K);
    if (guiaN.textContent !== txt) guiaN.textContent = txt;
    const parada = Math.abs(t - Math.round(t)) < 0.02 ? Math.round(t) : -1;
    if (parada !== pintar.ult) { if (parada >= 0 && Sonido.activo) Sonido.zumbido(0.42, 0.5); pintar.ult = parada; }
  }
  // seguimiento con inercia: lo que se ve persigue al scroll (sin saltos ni cuadrícula)
  function paso(ahora) {
    const dt = Math.min(0.1, (ahora - (tPrev || ahora)) / 1000); tPrev = ahora;
    tVer += (tObj - tVer) * (1 - Math.exp(-dt * 7.5));
    if (Math.abs(tObj - tVer) < 0.0008) tVer = tObj;
    pintar();
    if (tVer !== tObj && enVista) requestAnimationFrame(paso); else { bucle = false; tPrev = 0; }
  }
  function mover() { tObj = objetivo(scrollY); if (!bucle) { bucle = true; requestAnimationFrame(paso); } }

  /* Parar en la ficha sin atrapar la rueda: no hay scroll-snap ni preventDefault. Cada ficha tiene un tramo quieto largo
     (1,35 veces el tramo de viaje). Solo si sueltas a medio viaje, 240 ms después la página termina de llegar a la ficha más
     cercana en la dirección en que ibas (máx. 650 ms). Cualquier rueda, toque o tecla cancela ese ajuste al instante. */
  let dir = 1, ultY = scrollY, tQuieto = 0, ajuste = null;
  function cancelar() { if (ajuste) { cancelAnimationFrame(ajuste.raf); ajuste = null; } }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, cancelar, { passive: true, capture: true }));
  function asentar() {
    if (!vivo || ajuste) return;
    const y = scrollY, a = inicio(), L = fin() - a;
    if (y <= a + 2 || y >= fin() - 2) return;
    const u = (y - a) / L * TOTAL, k = Math.floor(u / SEG), d = u - k * SEG;
    if (d >= VIAJE || k >= K) return;                       // ya está quieta delante de una ficha
    const frac = d / VIAJE;
    let i = null;
    if (dir > 0) i = frac > 0.3 ? k : k - 1; else i = frac < 0.7 ? k - 1 : k;
    if (i < 0) return;                                      // antes de la 1.ª ficha: libre
    const [q0, q1] = tramoQuieto(i), destino = Math.round(dir > 0 ? q0 + (q1 - q0) * 0.12 : q1 - (q1 - q0) * 0.12);
    const desde = y, dist = destino - desde; if (Math.abs(dist) < 3) return;
    const dur = Math.min(650, 280 + Math.abs(dist) * 0.6), t0 = performance.now();
    ajuste = { raf: 0 };
    const f = ahora => {
      if (!ajuste) return;
      const k2 = Math.min(1, (ahora - t0) / dur), e = 1 - Math.pow(1 - k2, 3);
      window.scrollTo({ top: desde + dist * e, behavior: 'instant' });
      if (k2 < 1) ajuste.raf = requestAnimationFrame(f); else ajuste = null;
    };
    ajuste.raf = requestAnimationFrame(f);
  }
  window.AdiktoPasillo.ajustando = () => !!ajuste;

  if (vivo) {
    pasillo.classList.add('vivo');
    new IntersectionObserver(es => { enVista = es[0].isIntersecting; if (enVista) mover(); }, { rootMargin: '30% 0px' }).observe(pasillo);
    addEventListener('scroll', () => {
      const y = scrollY; if (y !== ultY && !ajuste) dir = y > ultY ? 1 : -1; ultY = y;
      if (enVista) mover();
      clearTimeout(tQuieto); if (enVista && !ajuste) tQuieto = setTimeout(asentar, 240);
    }, { passive: true });
    addEventListener('resize', mover);
    tObj = tVer = objetivo(scrollY); pintar();
  }

  /* ---------- 4. Agenda ---------- */
  const sem = A.semana();
  let diaSel = sem[0].iso, estiloSel = null, soloT = null;
  // primer día con algún hueco libre (si hoy ya ha cerrado, el siguiente)
  (function () {
    const s = A.leer();
    const d = sem.find(d => A.TATUADORES.some(t => A.FRANJAS.some(f => A.estado(A.clave(t.id, d.iso, f.ini), s) === 'libre')));
    if (d) diaSel = d.iso;
  })();

  function pintarFiltros() {
    const opc = [{ k: null, n: 'Todos' }].concat(A.ESTILOS.map(e => ({ k: e, n: e })));
    $('#filtros').innerHTML = opc.map(o => '<button type="button" data-estilo="' + (o.k || '') + '" aria-pressed="' + (estiloSel === o.k && !soloT) + '">' + esc(o.n) + '</button>').join('') +
      A.TATUADORES.map(t => '<button type="button" data-solo="' + t.id + '" aria-pressed="' + (soloT === t.id) + '">' + esc(t.nombre) + '</button>').join('');
  }
  function pintarDias() {
    $('#dias').innerHTML = sem.map(d => '<button type="button" role="tab" data-dia="' + d.iso + '" aria-selected="' + (d.iso === diaSel) + '"><small>' + d.txt + '</small><b>' + d.num + '</b></button>').join('');
  }
  function pintarRejilla() {
    const s = A.leer();
    const lista = A.TATUADORES.filter(t => (!soloT || t.id === soloT) && (!estiloSel || t.estilos.includes(estiloSel)));
    if (!lista.length) { $('#rejilla').innerHTML = '<div class="vacio">Nadie con ese estilo esta semana [ejemplo].</div>'; return; }
    $('#rejilla').innerHTML = lista.map(t => {
      const hs = A.FRANJAS.map(f => {
        const k = A.clave(t.id, diaSel, f.ini); const e = A.estado(k, s);
        const txt = { libre: 'Libre', solicitado: 'Solicitado', ocupado: 'Ocupado', pasado: 'Pasado' }[e];
        return '<button type="button" class="hueco ' + e + '" data-clave="' + k + '" aria-label="' + esc(t.nombre) + ' ' + f.ini + ' ' + txt + '">' + f.ini + '<small>' + txt + '</small></button>';
      }).join('');
      const libres = A.FRANJAS.filter(f => A.estado(A.clave(t.id, diaSel, f.ini), s) === 'libre').length;
      return '<div class="fila" data-tatuador="' + t.id + '"><div class="fila-cab"><b>' + esc(t.nombre) + '</b><small>' + libres + ' libre' + (libres === 1 ? '' : 's') + ' · ' + esc(t.estilos.join(', ')) + ' [ejemplo]</small></div><div class="huecos">' + hs + '</div></div>';
    }).join('');
  }
  function pintarMis() {
    const s = A.leer(); const L = s.solicitudes.filter(r => !r.ejemplo).reverse();
    $('#mis').hidden = !L.length;
    const txt = { pendiente: 'Pendiente', aceptada: 'Aceptada', propuesta: 'Te proponen otra hora', rechazada: 'No disponible' };
    $('#misLista').innerHTML = L.map(r => '<li data-id="' + r.id + '"><span>' + esc(A.txtHueco(r.clave)) + (r.estado === 'propuesta' ? '<br><small>Propuesta: ' + esc(A.txtHueco(r.propuesta)) + '</small>' : '') + '</span><span class="est ' + r.estado + '">' + txt[r.estado] + '</span></li>').join('');
  }
  function pintarTodo() { pintarFiltros(); pintarDias(); pintarRejilla(); pintarMis(); pintarWalkin(); }

  let tAviso;
  function aviso(t, mal) { const a = $('#aviso'); a.textContent = t; a.classList.toggle('mal', !!mal); a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 3200); }

  document.addEventListener('click', ev => {
    const ver = ev.target.closest('[data-ver]');
    if (ver) { soloT = ver.dataset.ver; estiloSel = null; pintarFiltros(); pintarRejilla(); }
    const be = ev.target.closest('[data-estilo]');
    if (be) { estiloSel = be.dataset.estilo || null; soloT = null; pintarFiltros(); pintarRejilla(); }
    const bs = ev.target.closest('[data-solo]');
    if (bs) { soloT = soloT === bs.dataset.solo ? null : bs.dataset.solo; estiloSel = null; pintarFiltros(); pintarRejilla(); }
    const bd = ev.target.closest('[data-dia]');
    if (bd) { diaSel = bd.dataset.dia; pintarDias(); pintarRejilla(); }
    const h = ev.target.closest('.hueco');
    if (h) {
      const e = A.estado(h.dataset.clave);
      if (e === 'libre') abrir(h.dataset.clave);
      else aviso(e === 'ocupado' ? 'Ese hueco está ocupado. Elige uno libre.' : e === 'pasado' ? 'Esa hora ya ha pasado.' : 'Ese hueco ya tiene una solicitud. Elige uno libre.', true);
    }
  });

  /* ---------- Formulario ---------- */
  const modal = $('#modal'), form = $('#form'); let claveSel = null, fotoData = '', fotoNombre = '';
  function abrir(k) {
    claveSel = k; form.reset(); fotoData = ''; fotoNombre = ''; $('#fotoPrev').hidden = true; $('#mError').textContent = '';
    $('#mHueco').textContent = A.txtHueco(k);
    modal.showModal(); setTimeout(() => form.nombre.focus(), 30);
  }
  $('#cerrar').onclick = () => modal.close();
  form.foto.addEventListener('change', () => {
    const f = form.foto.files[0]; if (!f) return; fotoNombre = f.name;
    const img = new Image(); const url = URL.createObjectURL(f);
    img.onload = () => { // miniatura pequeña para que quepa en localStorage
      const c = document.createElement('canvas'); const m = 240; const r = Math.min(1, m / Math.max(img.width, img.height));
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      fotoData = c.toDataURL('image/jpeg', .7); $('#fotoPrev').src = fotoData; $('#fotoPrev').hidden = false; URL.revokeObjectURL(url);
    };
    img.onerror = () => { fotoData = ''; URL.revokeObjectURL(url); };
    img.src = url;
  });
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const r = A.reservar(claveSel, { nombre: form.nombre.value, contacto: form.contacto.value, idea: form.idea.value, zona: form.zona.value, tamano: form.tamano.value, foto: fotoData, fotoNombre });
    if (!r.ok) { $('#mError').textContent = r.motivo; return; }
    modal.close();
    aviso('Solicitud enviada a ' + A.tatuador(r.solicitud.tatuador).nombre + '. Te contestará por WhatsApp.');
  });

  /* ---------- 5. Antes / después ---------- */
  const ad = $('#ad'), rango = $('#adRango');
  function adPinta() { ad.style.setProperty('--x', rango.value + '%'); }
  rango.addEventListener('input', adPinta); adPinta();

  /* ---------- Apariciones al hacer scroll ---------- */
  function observar() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .25 });
    document.querySelectorAll('.cuidados').forEach(el => reducido ? el.classList.add('visto') : io.observe(el));
  }

  addEventListener('adikto:cambio', () => { pintarRejilla(); pintarMis(); pintarWalkin(); });
  pintarTodo(); observar();
  setInterval(pintarWalkin, 60000);
})();
