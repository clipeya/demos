/* Nocturna · ficha de un coche: galería con miniaturas y visor a pantalla completa (teclado y deslizar). */
(() => {
const {$, $$} = window.NC;
const g = $('.galeria'); if (!g) return;
const fotos = JSON.parse(g.dataset.fotos), pIm = $('.g-p img', g), visor = $('#visor'), vIm = $('img', visor), vTx = $('figcaption', visor);
let actual = 0;
const nombre = document.querySelector('h1').textContent;
function pon(i){
  actual = (i + fotos.length) % fotos.length;
  pIm.src = fotos[actual][0]; pIm.alt = `${nombre}: ${fotos[actual][1].toLowerCase()}`;
  $$('.g-m', g).forEach((b, k) => b.setAttribute('aria-current', k === actual));
  if (!visor.hidden){ vIm.src = fotos[actual][0]; vIm.alt = pIm.alt; vTx.textContent = `${actual + 1} / ${fotos.length} · ${fotos[actual][1]}`; }
}
function abre(){ visor.hidden = false; document.documentElement.classList.add('menu-on'); pon(actual); $('.v-cerrar', visor).focus(); }
function cierra(){ visor.hidden = true; document.documentElement.classList.remove('menu-on'); $('.g-p', g).focus(); }
$$('.g-m', g).forEach(b => b.addEventListener('click', () => pon(+b.dataset.i)));
$('.g-p', g).addEventListener('click', abre);
$('.v-cerrar', visor).addEventListener('click', cierra);
$('.v-ant', visor).addEventListener('click', () => pon(actual - 1));
$('.v-sig', visor).addEventListener('click', () => pon(actual + 1));
visor.addEventListener('click', e => { if (e.target === visor) cierra(); });
addEventListener('keydown', e => {
  if (visor.hidden) return;
  if (e.key === 'Escape') cierra(); else if (e.key === 'ArrowLeft') pon(actual - 1); else if (e.key === 'ArrowRight') pon(actual + 1);
});
let x0 = null;
visor.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true});
visor.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) pon(actual + (dx < 0 ? 1 : -1)); x0 = null; });
pon(0);
})();
