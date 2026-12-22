/* Nocturna · portada: hero con coches que van pasando (cada uno con su frase) y catálogo con filtros. */
(() => {
const {$, $$} = window.NC;

/* hero: el primer coche ya está pintado en el HTML (se ve sin JS); el resto entra en bucle, con pausa si no se ve */
(function hero(){
  const caras = $$('.h-coche'), puntos = $$('.h-punto');
  if (caras.length < 2) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, t = null, visible = true;
  const ve = n => {
    const viejo = caras[i];
    viejo.classList.replace('on', 'sale');
    setTimeout(() => viejo.classList.toggle('sale', false), 950);
    i = (n + caras.length) % caras.length;
    caras[i].classList.add('on');
    puntos.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i)));
  };
  const sigue = () => { clearTimeout(t); if (!quieto && visible) t = setTimeout(() => { ve(i + 1); sigue(); }, 4200); };
  puntos.forEach((p, k) => p.addEventListener('click', () => { if (k !== i) ve(k); sigue(); }));
  new IntersectionObserver(es => { visible = es[0].isIntersecting; sigue(); }).observe($('#hero'));
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; sigue(); });
  sigue();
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
