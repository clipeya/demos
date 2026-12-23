/* Nocturna · comportamiento común a todas las páginas (cabecera, menú, financiación, formularios a WhatsApp). */
(() => {
const N = window.NOCTURNA.negocio;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const eur = (v, d = 0) => v.toLocaleString('es-ES', {minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always'}) + ' €';
const pct = v => v.toLocaleString('es-ES', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' %';
const wa = msg => `https://wa.me/${N.whatsapp}?text=${encodeURIComponent(msg)}`;
window.NC = {$, $$, eur, pct, wa};

/* cabecera: siempre opaca (nada se lee a través) */
const cab = $('#cab');
const pinta = () => cab.classList.add('solido');
addEventListener('scroll', pinta, {passive: true}); pinta();

/* menú móvil */
const mb = $('.menu-b'), menu = $('#menu');
const abre = si => {
  mb.setAttribute('aria-expanded', si); mb.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
  menu.hidden = !si; document.documentElement.classList.toggle('menu-on', si); cab.classList.toggle('abierto', si);
};
mb.addEventListener('click', () => abre(menu.hidden));
$$('a', menu).forEach(a => a.addEventListener('click', () => abre(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) abre(false); });

/* financiación: mismo cálculo que build.py (cuota francesa, comisión de apertura, TAE por tipo interno) */
function financia(precio, entrada, meses){
  /* la comisión de apertura se financia: va dentro de la cuota, así cuota × meses = total adeudado */
  const F = N.financiacion, cap = Math.max(0, precio - entrada), r = F.tin / 100 / 12;
  const com = Math.round(cap * F.comision_apertura) / 100, fin = cap + com;
  const cuota = cap ? Math.round(fin * r / (1 - Math.pow(1 + r, -meses)) * 100) / 100 : 0;
  let lo = 0, hi = .05;
  for (let k = 0; k < 200; k++){ const m = (lo + hi) / 2, va = cuota * (1 - Math.pow(1 + m, -meses)) / m; if (va > cap) lo = m; else hi = m; }
  const tae = cap ? (Math.pow(1 + lo, 12) - 1) * 100 : 0, total = Math.round(cuota * meses * 100) / 100;
  return {cap, com, fin, cuota, tae, total, coste: total - cap, plazos: entrada + total};
}
window.NC.financia = financia;
$$('[data-fin]').forEach(b => {
  const fijo = +b.dataset.precio || 0, i = k => $(`[data-i="${k}"]`, b), o = k => $(`[data-o="${k}"]`, b);
  function calc(){
    const precio = fijo || +i('precio').value, ent = i('entrada');
    ent.max = Math.round(precio * .6 / 500) * 500; const entrada = Math.min(+ent.value, +ent.max), meses = +i('meses').value;
    const f = financia(precio, entrada, meses);
    if (!fijo) o('precio').textContent = eur(precio);
    o('entrada').textContent = eur(entrada); o('meses').textContent = meses + ' meses';
    o('cuota').textContent = eur(f.cuota, 2); o('n').textContent = meses; o('tae').textContent = pct(f.tae); o('capital').textContent = eur(f.cap); o('financiado').textContent = eur(f.fin, 2);
    o('comision').textContent = eur(f.com, 2); o('total').textContent = eur(f.total, 2); o('coste').textContent = eur(f.coste, 2); o('plazos').textContent = eur(f.plazos, 2);
    $$('input[type=range]', b).forEach(r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'));
  }
  $$('input', b).forEach(r => r.addEventListener('input', calc));
  /* al cambiar de coche, la entrada vuelve al 20 % de su precio */
  $$('select', b).forEach(r => r.addEventListener('change', () => { const ent = i('entrada'); ent.max = Math.round(+r.value * .6 / 500) * 500; ent.value = Math.round(+r.value * N.financiacion.entrada_pct / 100 / 500) * 500; calc(); }));
  calc();
});

/* formularios: validan, enseñan la confirmación y abren WhatsApp con el mensaje ya escrito */
const hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
$$('input[type=date]').forEach(d => { d.min = hoy.toISOString().slice(0, 10); });
const fecha = s => new Date(s + 'T12:00').toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long'});
const MSG = {
  prueba: d => [`Hola, quiero pedir una prueba privada del ${d.coche} el ${fecha(d.dia)} a las ${d.hora}. Me llamo ${d.nombre}, contacto: ${d.contacto}.${d.nota ? ' ' + d.nota : ''}`,
               `Solicitud lista: ${d.coche}, ${fecha(d.dia)} a las ${d.hora}. Envíala por WhatsApp y te confirmamos la cita en ese chat.`],
  tasacion: d => [`Hola, quiero tasar mi coche: ${d.coche}, ${d.anio}, ${d.km} km. Me llamo ${d.nombre}, contacto: ${d.contacto}.`,
                  `Tasación lista: ${d.coche} de ${d.anio}. Envíala por WhatsApp y te damos la horquilla en el día.`],
  alerta: d => [`Hola, avisadme si entra un ${d.busca}${d.pres ? ', presupuesto ' + d.pres.toLowerCase() : ''}${d.anio ? ', del ' + d.anio + ' o más nuevo' : ''}. Me llamo ${d.nombre}, contacto: ${d.contacto}.`,
                `Alerta lista: ${d.busca}. Envíala por WhatsApp y te escribimos en cuanto entre una unidad así, antes de publicarla.`]
};
$$('form[data-form]').forEach(f => f.addEventListener('submit', ev => {
  ev.preventDefault();
  let mal = null;
  $$('input,select,textarea', f).forEach(c => {
    const vacio = c.required && !c.value.trim();
    const raro = (c.name === 'anio' && c.value && !/^(19|20)\d\d$/.test(c.value)) || (c.name === 'cp' && c.value && !/^\d{5}$/.test(c.value)) || (c.name === 'km' && c.value && !/^[\d.]+$/.test(c.value)) || (c.name === 'contacto' && c.value && !(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c.value.trim()) || c.value.replace(/\D/g, '').length >= 9));
    c.toggleAttribute('aria-invalid', vacio || raro); c.closest('label')?.classList.toggle('mal', vacio || raro);
    if ((vacio || raro) && !mal) mal = c;
  });
  if (mal){ mal.focus(); return; }
  const d = Object.fromEntries(new FormData(f));
  const [msg, ok] = MSG[f.dataset.form](d), url = wa(msg), caja = $('.form-ok', f);
  caja.innerHTML = `<b>${ok}</b> <a href="${url}" target="_blank" rel="noopener">Abrir WhatsApp</a>`;
  caja.hidden = false; f.classList.add('enviado');
  window.open(url, '_blank', 'noopener');
}));

/* aparición suave de los bloques */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting){ x.target.classList.add('vis'); io.unobserve(x.target); } }), {rootMargin: '0px 0px -8% 0px'});
  $$('.aparece').forEach(el => io.observe(el));
} else $$('.aparece').forEach(el => el.classList.add('vis'));
})();
