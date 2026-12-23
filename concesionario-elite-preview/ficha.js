/* Nocturna · ficha de un coche: galería con miniaturas y visor de fotos a pantalla completa.
   El visor amplía de verdad: pellizcar, doble toque, rueda o el botón «Ampliar» (hasta 3×, con arrastre para moverse por la foto). */
(() => {
const {$, $$} = window.NC;
const g = $('.galeria'); if (!g) return;
const fotos = JSON.parse(g.dataset.fotos), pIm = $('.g-p img', g), visor = $('#visor'), vIm = $('img', visor), vTx = $('.v-txt', visor), bZ = $('.v-zoom', visor);
let actual = 0, z = 1, tx = 0, ty = 0;
const nombre = document.querySelector('h1').textContent, ZMAX = 3;
/* tamaño base: la foto entera dentro de la pantalla */
function base(){ const W = innerWidth, H = innerHeight - 120, r = 16 / 9; return W / H > r ? [H * r, H] : [W, W / r]; }
function aplica(anim){
  const [w, h] = base(), mx = Math.max(0, (w * z - innerWidth) / 2), my = Math.max(0, (h * z - innerHeight) / 2);
  tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  vIm.style.transition = anim ? 'transform .3s cubic-bezier(.2,.7,.2,1)' : 'none';
  Object.assign(vIm.style, {width: w + 'px', height: h + 'px', transform: `translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(${z})`});
  visor.classList.toggle('ampliada', z > 1.01); bZ.textContent = z > 1.01 ? 'Reducir' : 'Ampliar';
}
function zoomA(nz, cx = innerWidth / 2, cy = innerHeight / 2, anim = true){
  nz = Math.max(1, Math.min(ZMAX, nz)); const k = nz / z, ox = cx - innerWidth / 2, oy = cy - (innerHeight / 2);
  tx = ox - (ox - tx) * k; ty = oy - (oy - ty) * k; z = nz; if (z === 1){ tx = ty = 0; } aplica(anim);
}
function pon(i){
  actual = (i + fotos.length) % fotos.length;
  pIm.src = fotos[actual][0]; pIm.alt = `${nombre}: ${fotos[actual][1].toLowerCase()}`;
  $$('.g-m', g).forEach((b, k) => b.setAttribute('aria-current', k === actual));
  if (!visor.hidden){ vIm.src = fotos[actual][0]; vIm.alt = pIm.alt; vTx.textContent = `${actual + 1} / ${fotos.length} · ${fotos[actual][1]}`; z = 1; tx = ty = 0; aplica(false); }
}
function abre(){ visor.hidden = false; document.documentElement.classList.add('menu-on'); pon(actual); $('.v-cerrar', visor).focus(); }
function cierra(){ visor.hidden = true; document.documentElement.classList.remove('menu-on'); $('.g-p', g).focus(); }
$$('.g-m', g).forEach(b => b.addEventListener('click', () => pon(+b.dataset.i)));
$('.g-p', g).addEventListener('click', abre);
$('.v-cerrar', visor).addEventListener('click', cierra);
$('.v-ant', visor).addEventListener('click', () => pon(actual - 1));
$('.v-sig', visor).addEventListener('click', () => pon(actual + 1));
bZ.addEventListener('click', () => zoomA(z > 1.01 ? 1 : 2.5));
addEventListener('resize', () => { if (!visor.hidden) aplica(false); });
addEventListener('keydown', e => {
  if (visor.hidden) return;
  if (e.key === 'Escape') cierra(); else if (e.key === 'ArrowLeft') pon(actual - 1); else if (e.key === 'ArrowRight') pon(actual + 1);
  else if (e.key === '+') zoomA(z * 1.5); else if (e.key === '-') zoomA(z / 1.5);
});
/* gestos sobre la foto: un dedo desliza (o mueve la foto ampliada), dos dedos amplían, doble toque alterna */
const zona = $('figure', visor), toques = new Map();
let d0 = 0, z0 = 1, x0 = 0, y0 = 0, t0 = 0, ultimoToque = 0, mov = 0;
zona.addEventListener('pointerdown', e => {
  zona.setPointerCapture(e.pointerId); toques.set(e.pointerId, e); mov = 0;
  if (toques.size === 1){ x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); }
  if (toques.size === 2){ const [a, b] = [...toques.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = z; }
});
zona.addEventListener('pointermove', e => {
  if (!toques.has(e.pointerId)) return; const prev = toques.get(e.pointerId); toques.set(e.pointerId, e);
  mov += Math.abs(e.clientX - prev.clientX) + Math.abs(e.clientY - prev.clientY);
  if (toques.size === 2){ const [a, b] = [...toques.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    zoomA(z0 * d / d0, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, false); return; }
  if (z > 1.01){ tx += e.clientX - prev.clientX; ty += e.clientY - prev.clientY; aplica(false); }
});
const suelta = e => {
  if (!toques.has(e.pointerId)) return; toques.delete(e.pointerId);
  if (toques.size) return;
  const dx = e.clientX - x0, ahora = performance.now();
  if (z <= 1.01 && Math.abs(dx) > 50 && ahora - t0 < 600){ pon(actual + (dx < 0 ? 1 : -1)); return; }
  if (mov < 10){ if (ahora - ultimoToque < 320){ zoomA(z > 1.01 ? 1 : 2.5, e.clientX, e.clientY); ultimoToque = 0; } else ultimoToque = ahora; }
};
zona.addEventListener('pointerup', suelta); zona.addEventListener('pointercancel', suelta);
zona.addEventListener('wheel', e => { e.preventDefault(); zoomA(z * (e.deltaY < 0 ? 1.2 : .83), e.clientX, e.clientY, false); }, {passive: false});
pon(0);
})();
