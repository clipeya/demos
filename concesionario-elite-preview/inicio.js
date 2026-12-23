/* Nocturna · portada: vídeo del showroom de fondo con rótulos pegados a cada coche, y catálogo con filtros. */
(() => {
const {$, $$} = window.NC;

/* fondo de la portada: el showroom avanza al deslizar (fotogramas del vídeo en un lienzo, con fundido entre fotogramas).
   Sin deslizar, avanza solo y despacio. El póster (primer fotograma) ya está en el HTML: se ve sin JS, si los fotogramas
   tardan o fallan, y con movimiento reducido o ahorro de datos se queda fijo. Rótulos pegados a cada coche con sus pistas. */
(function fondo(){
  const sec = $('#hero'); if (!sec) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData){ sec.classList.add('quieto'); return; }
  const caja = $('.hv-pegado', sec), lienzo = $('.hv-lienzo', sec), ctx = lienzo.getContext('2d'), capa = $('.hv-etis', sec);
  const ver = matchMedia('(max-width: 699px)').matches ? 'v' : 'h', F = JSON.parse(sec.dataset.frames)[ver], cfg = JSON.parse(capa.dataset.pistas).versiones[ver];
  const N = F.n, img = new Array(N), listo = new Array(N).fill(false);
  const carga = i => new Promise(ok => { const im = new Image(); im.decoding = 'async';
    im.onload = () => { img[i] = im; listo[i] = true; ok(); }; im.onerror = ok; im.src = F.ruta.replace('{n}', String(i).padStart(2, '0')); });
  /* orden de carga: primero uno de cada 4, luego los pares, luego el resto (se puede avanzar enseguida) */
  const orden = [...Array(N).keys()].sort((a, b) => (a % 4 ? (a % 2 ? 2 : 1) : 0) - (b % 4 ? (b % 2 ? 2 : 1) : 0) || a - b);
  (async () => { await carga(0); sec.classList.add('vivo'); for (let k = 1; k < orden.length; k += 4) await Promise.all(orden.slice(k, k + 4).map(carga)); })();
  const cerca = i => { for (let d = 0; d < N; d++){ if (listo[(i - d + N) % N]) return (i - d + N) % N; } return -1; };
  let W = 0, H = 0;
  const tam = () => { const r = Math.min(devicePixelRatio || 1, 1.5); W = caja.clientWidth; H = caja.clientHeight; lienzo.width = Math.round(W * r); lienzo.height = Math.round(H * r); };
  addEventListener('resize', tam); tam();
  const pinta1 = (im, alfa) => { const k = Math.max(lienzo.width / im.naturalWidth, lienzo.height / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    ctx.globalAlpha = alfa; ctx.drawImage(im, (lienzo.width - w) / 2, (lienzo.height - h) / 2, w, h); };
  /* posición: avance automático lento + lo deslizado dentro del hero (todo el recorrido = una vuelta al showroom) */
  let auto = 0, f = 0, ultimoScroll = -1e9, prev = performance.now(), visible = true;
  addEventListener('scroll', () => { ultimoScroll = performance.now(); }, {passive: true});
  const recorrido = () => { const r = sec.getBoundingClientRect(), largo = sec.offsetHeight - innerHeight; return largo > 0 ? Math.max(0, Math.min(1, -r.top / largo)) : 0; };
  const obst = $$(ver === 'h' ? '.hv-txt' : '.hv-demo, #inicio-t, .rec-dato, .rec-ctas, .h-con', sec);
  const etis = cfg.coches.map(c => { const a = document.createElement('a'); a.className = 'hv-eti'; a.href = c.h;
    a.innerHTML = `<b>${c.n}</b><span>${c.p}</span>`; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); capa.append(a); return {a, s: c.s}; });
  const enPunto = (s, u) => { if (u < s[0][0] - .06 || u > s[s.length - 1][0] + .06) return null;
    let k = s.findIndex(q => q[0] >= u); if (k <= 0) return s[Math.max(0, k)];
    const A = s[k - 1], B = s[k], t = (u - A[0]) / (B[0] - A[0] || 1); return [u, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t, A[3] + (B[3] - A[3]) * t]; };
  (function bucle(t){
    requestAnimationFrame(bucle);
    const dt = Math.min(.1, (t - prev) / 1000); prev = t;
    if (!visible || !sec.classList.contains('vivo')) return;
    if (t - ultimoScroll > 1200) auto += dt * 2.6;            // sin deslizar: avance lento (fotogramas por segundo)
    const objetivo = auto + recorrido() * N * 1.6;            // deslizar todo el hero = algo más de una vuelta
    f += (objetivo - f) * Math.min(1, dt * 7);               // suavizado: sin tirones
    const pos = ((f % N) + N) % N, i = Math.floor(pos), fr = pos - i, a0 = cerca(i), j = (i + 1) % N;
    if (a0 < 0) return;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height); pinta1(img[a0], 1);
    if (a0 === i && listo[j] && fr > .01) pinta1(img[j], fr);
    ctx.globalAlpha = 1;
    /* rótulos */
    const u = pos / F.fps, k = Math.max(W / cfg.ancho, H / cfg.alto), dx = (W - cfg.ancho * k) / 2, dy = (H - cfg.alto * k) / 2, base = caja.getBoundingClientRect();
    const ocupado = obst.map(el => { const r = el.getBoundingClientRect(); return [r.left - base.left - 6, r.top - base.top - 6, r.right - base.left + 6, r.bottom - base.top + 6]; });
    const choca = r => ocupado.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
    etis.map(e => ({e, q: enPunto(e.s, u)})).sort((A, B) => (B.q ? B.q[2] : -1) - (A.q ? A.q[2] : -1)).forEach(({e: {a}, q}) => {
      const esconde = () => { a.style.opacity = 0; a.style.pointerEvents = 'none'; };
      if (!q) return esconde();
      const xc = dx + q[1] * cfg.ancho * k, y = dy + q[2] * cfg.alto * k, w = a.offsetWidth, h = a.offsetHeight, m = w / 2 + 8;
      if (xc < 0 || xc > W) return esconde();
      const x = Math.max(m, Math.min(W - m, xc)), r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
      if (choca(r)) return esconde();
      ocupado.push(r); a.style.opacity = q[3]; a.style.pointerEvents = q[3] < .5 ? 'none' : 'auto';
      a.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    });
  })(performance.now());
  new IntersectionObserver(es => { visible = es[0].isIntersecting; sec.classList.toggle('oculto', !visible); }).observe(sec);
})();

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
