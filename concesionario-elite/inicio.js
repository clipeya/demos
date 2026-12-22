/* Nocturna · portada: recorrido 3D atado al scroll y catálogo con filtros. */
(() => {
const {$, $$} = window.NC;
const movil = matchMedia('(max-width: 899px)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function recorridoLienzo(){
  const sec = $('#recorrido'), lz = $('#rec-lienzo'), cx = lz.getContext('2d', {alpha: false}), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const total = +sec.dataset.m;
  const fr = new Array(total), listo = new Array(total).fill(false);
  let W = 0, H = 0, fVis = 0, fPint = -1;
  const carga = i => {
    if (i < 0 || i >= total || fr[i]) return;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { listo[i] = true; if (Math.abs(i - fVis) < 9) pinta(fVis, true); };
    im.src = `rec/m/${String(i).padStart(3, '0')}.webp?v=8`; fr[i] = im;
  };
  // orden de carga: el 0, luego 1 de cada 8, luego 1 de cada 4, de cada 2 y el resto
  const orden = [];
  for (const paso of [8, 4, 2, 1]) for (let i = 0; i < total; i += paso) if (!orden.includes(i)) orden.push(i);
  let k = 0;
  const tanda = () => { for (let n = 0; n < 12 && k < orden.length; n++) carga(orden[k++]); if (k < orden.length) setTimeout(tanda, 40); };
  tanda();

  function medida(){
    const r = Math.min(devicePixelRatio || 1, 2); W = lz.clientWidth; H = lz.clientHeight;
    lz.width = Math.round(W * r); lz.height = Math.round(H * r);
    cx.setTransform(r, 0, 0, r, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    pinta(fVis, true);
  }
  const antes = i => { for (let j = i; j >= 0; j--) if (listo[j]) return j; return -1; };
  const despues = i => { for (let j = i; j < total; j++) if (listo[j]) return j; return -1; };
  function pinta(f, forzar){
    if (!forzar && Math.abs(f - fPint) < .002) return;
    const a = antes(Math.floor(f)), b = despues(Math.ceil(f));
    if (a < 0 && b < 0) return;
    const ia = a < 0 ? b : a, ib = b < 0 ? ia : b;
    const t = ib === ia ? 0 : clamp((f - ia) / (ib - ia));
    const im = fr[ia];
    // el coche a 130 % del ancho y en la parte de arriba: el texto queda debajo, sin taparlo
    const s = 1.3 * W / im.naturalWidth, w = im.naturalWidth * s, h = im.naturalHeight * s;
    const x = (W - w) / 2, y = Math.max(0, H * .3 - h / 2);
    lz.classList.add('pintado'); cx.globalAlpha = 1; cx.fillStyle = '#050506'; cx.fillRect(0, 0, W, H);
    cx.drawImage(im, x, y, w, h);
    if (t > .01){ cx.globalAlpha = t; cx.drawImage(fr[ib], x, y, w, h); cx.globalAlpha = 1; }
    const kf = h * .22; // funde arriba y abajo de la imagen con el fondo
    let g = cx.createLinearGradient(0, y, 0, y + kf); g.addColorStop(0, '#050506'); g.addColorStop(1, 'rgba(5,5,6,0)'); cx.fillStyle = g; cx.fillRect(0, y - 1, W, kf + 1);
    g = cx.createLinearGradient(0, y + h - kf, 0, y + h); g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(1, '#050506'); cx.fillStyle = g; cx.fillRect(0, y + h - kf, W, kf + 1);
    fPint = f;
  }
  const avance = () => clamp((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
  let visible = true, volvio = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  function bucle(){
    requestAnimationFrame(bucle);
    if (!visible){ volvio = true; return; }
    const p = avance(); if (!Number.isFinite(p)) return;
    const obj = p * (total - 1);
    if (volvio){ fVis = obj; volvio = false; }
    fVis += (obj - fVis) * .25; if (Math.abs(obj - fVis) < .01) fVis = obj;
    pinta(fVis);
    const pv = fVis / (total - 1);
    prog.style.transform = `scaleX(${pv.toFixed(4)})`;
    txts.forEach(x => x.el.classList.toggle('on', pv >= x.a && pv < x.b));
  }
  addEventListener('resize', medida); medida(); requestAnimationFrame(bucle);
  window.__rec = {salta(p){ scrollTo(0, sec.offsetTop + p * (sec.offsetHeight - innerHeight)); fVis = p * (total - 1); }, listos: () => 'lienzo ' + listo.filter(Boolean).length + '/' + total};
}

/* recorrido: vídeo de 24 fps (vuelta entera → maletero → puertas → interior) que avanza y retrocede con el scroll.
   El vídeo se baja entero a memoria (blob) para que saltar de un punto a otro sea instantáneo; la gráfica lo decodifica. */
function recorrido(){
  if (movil) return recorridoLienzo();
  const sec = $('#recorrido'), v = $('#rec-video'), prog = $('#rec-prog');
  const txts = $$('.rec-txt').map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
  const src = `rec/${movil ? 'm' : 'd'}.mp4?v=8`;
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  let listo = false, tVis = 0, dur = 55.25;
  const arranca = () => {
    dur = v.duration || dur; listo = true; v.classList.add('pintado');
    // Safari en iPhone a veces no pinta un vídeo parado hasta que ha sonado un instante: play + pausa, sin sonido
    const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.currentTime = tVis; }).catch(() => {});
  };
  v.addEventListener('loadeddata', arranca, {once: true});
  v.addEventListener('loadedmetadata', () => { dur = v.duration || dur; listo = true; }, {once: true});
  fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); })
    .then(b => { v.src = URL.createObjectURL(b); v.load(); })
    .catch(() => { v.src = src; v.load(); });
  // iPhone en ahorro de batería no carga el vídeo hasta que se toca la pantalla: al primer toque, lo despierta
  const despierta = () => {
    if (!v.src) return;
    if (v.readyState < 2) v.load();
    const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.currentTime = tVis; }).catch(() => {});
  };
  ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(ev => addEventListener(ev, despierta, {passive: true, once: true}));
  // si en 8 s no ha cargado desde memoria, se pide directo a la red
  setTimeout(() => { if (!listo && v.src.startsWith('blob')){ v.src = src; v.load(); } }, 8000);

  const avance = () => clamp((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
  let visible = true, volvio = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  function bucle(){
    requestAnimationFrame(bucle);
    if (!visible){ volvio = true; return; }
    const p = avance(); if (!Number.isFinite(p)) return;
    const objetivo = p * dur;
    if (volvio){ tVis = objetivo; volvio = false; }
    tVis += (objetivo - tVis) * .2; if (Math.abs(objetivo - tVis) < .005) tVis = objetivo;
    if (listo && !v.seeking && Math.abs(v.currentTime - tVis) > .015) v.currentTime = Math.min(tVis, dur - .05);
    const pv = tVis / dur;
    prog.style.transform = `scaleX(${pv.toFixed(4)})`;
    txts.forEach(x => x.el.classList.toggle('on', pv >= x.a && pv < x.b));
  }
  requestAnimationFrame(bucle);
  window.__rec = {salta(p){ scrollTo(0, sec.offsetTop + p * (sec.offsetHeight - innerHeight)); tVis = p * dur; }, listos: () => (listo ? 'video listo ' : 'cargando ') + v.readyState + ' ' + (v.currentSrc.startsWith('blob') ? 'blob' : 'red')};
}

recorrido();

/* catálogo: buscador y filtros con controles propios (chips y un interruptor); en móvil, plegados tras «Filtrar» */
const rej = $('#rejilla'), tarjetas = $$('.tarjeta[data-marca]', rej), pedido = $('#bajo-pedido'), cuenta = $('#cuenta'), sin = $('#sin');
const panel = $('#filtros'), abrir = $('.f-abrir'), q = $('#f-q'), vend = $('#f-vend'), fn = $('#f-n'), ver = $('#f-ver');
const orden0 = tarjetas.slice();
const valor = k => $(`.f-grupo[data-f="${k}"] .chip[aria-pressed="true"]`)?.dataset.v || '';
function filtra(){
  const d = {marca: valor('marca'), tipo: valor('tipo'), comb: valor('comb'), caja: valor('caja'), pres: valor('pres'), orden: valor('orden')};
  const texto = q.value.trim().toLowerCase(), vendidos = vend.getAttribute('aria-checked') === 'true';
  const [pmin, pmax] = d.pres ? d.pres.split('-').map(Number) : [0, Infinity];
  const vis = tarjetas.filter(t => {
    const ok = (!texto || t.dataset.texto.includes(texto) || t.dataset.marca.toLowerCase().includes(texto)) && (!d.marca || t.dataset.marca === d.marca) && (!d.tipo || t.dataset.tipo === d.tipo)
      && (!d.comb || t.dataset.comb === d.comb) && (!d.caja || t.dataset.caja === d.caja)
      && +t.dataset.precio >= pmin && +t.dataset.precio < pmax && (vendidos || t.dataset.estado !== 'vendido');
    t.hidden = !ok; return ok;
  });
  const [k, dir] = (d.orden || '').split('-');
  const lista = k ? tarjetas.slice().sort((a, b) => (dir === 'asc' ? 1 : -1) * (+a.dataset[k] - +b.dataset[k])) : orden0;
  lista.forEach(t => rej.insertBefore(t, pedido));
  const disp = vis.filter(t => t.dataset.estado === 'disponible').length;
  cuenta.textContent = `${vis.length} ${vis.length === 1 ? 'unidad' : 'unidades'} · ${disp} disponible${disp === 1 ? '' : 's'}`;
  sin.hidden = vis.length > 0;
  const activos = ['marca', 'tipo', 'comb', 'caja', 'pres'].filter(x => d[x]).length + (vendidos ? 0 : 1);
  fn.textContent = activos; fn.hidden = !activos;
  ver.textContent = `Ver ${vis.length} ${vis.length === 1 ? 'unidad' : 'unidades'}`;
}
$$('.f-grupo').forEach(g => g.addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  $$('.chip', g).forEach(x => x.setAttribute('aria-pressed', x === c)); filtra();
}));
vend.addEventListener('click', () => { vend.setAttribute('aria-checked', vend.getAttribute('aria-checked') !== 'true'); filtra(); });
q.addEventListener('input', filtra);
const plegar = si => { panel.classList.toggle('abierto', !si); abrir.setAttribute('aria-expanded', !si); };
abrir.addEventListener('click', () => plegar(panel.classList.contains('abierto')));
ver.addEventListener('click', () => { plegar(true); $('#rejilla').scrollIntoView({behavior: 'smooth', block: 'start'}); });
$('#f-limpiar').addEventListener('click', () => {
  $$('.f-grupo').forEach(g => $$('.chip', g).forEach((x, n) => x.setAttribute('aria-pressed', n === 0)));
  vend.setAttribute('aria-checked', 'true'); q.value = ''; filtra();
});
filtra();

/* carrusel de últimas llegadas */
const car = $('#carrusel');
$$('.car-b').forEach(b => b.addEventListener('click', () => car.scrollBy({left: +b.dataset.d * car.clientWidth * .85, behavior: 'smooth'})));
})();
