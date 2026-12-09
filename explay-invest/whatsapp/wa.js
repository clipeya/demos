/* Demo Explay Invest · el guion va en PASOS: cada paso es lo que pasa en el chat y lo que cambia en la agenda y el CRM.
   «Siguiente» (o la tecla →) avanza un paso; «Reproducir» los pasa solos. */
(() => {
  const $ = s => document.querySelector(s);
  const chat = $('#chat'), hoja = $('#hoja'), hojaLista = $('#hoja-lista');
  const espera = ms => new Promise(r => setTimeout(r, ms));

  // ---- fechas: la visita cae el siguiente día laborable; la agenda enseña esa semana ----
  const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  const qHoy = new URLSearchParams(location.search).get('hoy');   // ?hoy=2026-12-10 para probar otro día
  const hoy = qHoy ? new Date(qHoy + 'T00:00') : new Date(); hoy.setHours(0,0,0,0);
  const sig = new Date(hoy); do { sig.setDate(sig.getDate() + 1); } while (sig.getDay() === 0 || sig.getDay() === 6);
  const lunes = new Date(sig); lunes.setDate(sig.getDate() - (sig.getDay() + 6) % 7);
  const diaSem = d => DIAS[d.getDay()];
  const corto = d => diaSem(d).slice(0,3);
  const Cap = s => s[0].toUpperCase() + s.slice(1);
  // dos huecos: el siguiente día laborable a las 11:00 y el siguiente de esa misma semana a las 17:30
  const sig2 = new Date(sig); if (sig.getDay() < 5) sig2.setDate(sig.getDate() + 1);
  const iVisita = (sig2.getDay() + 6) % 7;            // columna 0..4
  const antes = new Date(sig2); antes.setDate(sig2.getDate() - 1);
  const H1T = `${diaSem(sig)} a las 11:00`, H2T = `${diaSem(sig2)} a las 17:30`;
  const mismoDia = sig.getTime() === sig2.getTime();
  const OFERTA = mismoDia ? `el ${diaSem(sig)} a las 11:00 o a las 17:30` : `el ${H1T} o el ${H2T}`;
  const ahora = new Date();
  const INICIO = 10 * 60 + 12;                       // la conversación empieza a las 10:12
  let min = INICIO;
  const reloj = () => { const h = String(Math.floor(min / 60) % 24).padStart(2,'0'), m = String(min % 60).padStart(2,'0'); return `${h}:${m}`; };

  // ---- cartera (de muestra) ----
  const CARTERA = [
    { img:'../img/villa1.jpg', tit:'Chalet con piscina', sub:'4 hab · 3 baños · 280 m² · parcela 900 m²', precio:'590.000 €' },
    { img:'../img/villa2.jpg', tit:'Chalet de obra nueva', sub:'5 hab · 4 baños · 320 m² · jardín', precio:'655.000 €' },
    { img:'../img/villa3.jpg', tit:'Adosado en urbanización', sub:'4 hab · 2 baños · 190 m² · piscina comunitaria', precio:'465.000 €' },
  ];

  // ---- agenda ----
  const cal = $('#cal');
  const H0 = 9, H1 = 20;
  function montarAgenda() {
    cal.querySelectorAll('.cal-h').forEach((h, i) => {
      if (!i) return;
      const d = new Date(lunes); d.setDate(lunes.getDate() + i - 1);
      h.innerHTML = `${corto(d)}<b>${d.getDate()}</b>`;
      h.classList.toggle('hoy', d.getTime() === hoy.getTime());
    });
    cal.querySelectorAll('.cal-hora,.cal-c,.ev').forEach(n => n.remove());
    for (let h = H0; h < H1; h++) {
      cal.insertAdjacentHTML('beforeend', `<div class="cal-hora">${h}:00</div>` + '<div class="cal-c"></div>'.repeat(5));
    }
    // citas que ya tenía (de muestra)
    const ya = [[0,10,11,'Firma en notaría'],[1,16.5,17.5,'Visita · ático'],[2,12,13,'Tasación'],[3,10.5,11.5,'Visita · piso'],[4,10,11,'Captación · chalet']];
    ya.forEach(([d,a,b,t]) => evento(d,a,b,`<b>${t}</b>`,'gris'));
  }
  function evento(dia, a, b, html, cls) {
    const cab = cal.querySelector('.cal-h').offsetHeight;
    const fila = (cal.clientHeight - cab) / (H1 - H0);
    const col0 = cal.querySelector('.cal-hora').offsetWidth;
    const ancho = (cal.clientWidth - col0) / 5;
    const e = document.createElement('div');
    e.className = 'ev ' + (cls || '');
    e.style.cssText = `top:${cab + (a - H0) * fila + 1}px;height:${(b - a) * fila - 2}px;left:${col0 + dia * ancho + 2}px;width:${ancho - 5}px`;
    e.innerHTML = html;
    cal.appendChild(e);
    return e;
  }

  // ---- CRM ----
  const set = (id, v) => { const n = $(id); n.textContent = v; n.classList.remove('cambia'); if (rapido) return; void n.offsetWidth; n.classList.add('cambia'); };
  const TR = ['nuevo','cualif','visita','hecha','oferta','venta'];
  function tramo(t, etiqueta) {
    const k = TR.indexOf(t);
    document.querySelectorAll('#tramos li').forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('pasado', i < k); });
    set('#f-tramo', etiqueta); $('#f-tramo').classList.toggle('v', t === 'visita');
  }
  const hist = t => $('#f-hist').insertAdjacentHTML('afterbegin', `<li><time>${reloj()}</time><span>${t}</span></li>`);
  function crmVacio() {
    document.querySelectorAll('#tramos li').forEach(li => li.className = '');
    ['#f-nombre','#f-origen','#f-busca','#f-pres','#f-visita','#f-quien','#f-sig','#f-tramo'].forEach(s => $(s).textContent = '—');
    $('#f-nombre').textContent = 'Esperando mensaje…';
    $('#f-ava').textContent = '?'; $('#f-ava').classList.remove('ok'); $('#f-tramo').classList.remove('v');
    $('#f-inm').hidden = true; $('#f-hist').innerHTML = '';
  }

  // ---- chat ----
  const abajo = () => { chat.scrollTop = chat.scrollHeight; };
  const esc = s => s.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/\*(.+?)\*/g, '<b>$1</b>');
  function msg(quien, texto) {
    const d = document.createElement('div');
    d.className = 'm ' + quien;
    d.innerHTML = esc(texto) + `<span class="h">${reloj()}</span>`;
    chat.appendChild(d); abajo(); return d;
  }
  async function escribe(ms) {
    if (rapido) return;
    const d = document.createElement('div'); d.className = 'escribe'; d.innerHTML = '<i></i><i></i><i></i>';
    chat.appendChild(d); abajo(); $('#wa-estado').textContent = 'escribiendo…';
    await espera(ms); d.remove(); $('#wa-estado').textContent = 'en línea';
  }
  function botones(lista, cls) {
    const b = document.createElement('div'); b.className = 'bots';
    b.innerHTML = lista.map(t => `<button type="button" disabled class="${cls || ''}">${t}</button>`).join('');
    chat.appendChild(b); abajo(); return b;
  }
  async function toca(el) { if (!el) return; el.classList.add('toca'); if (!rapido) await espera(650); }
  function carrusel() {
    const c = document.createElement('div'); c.className = 'carru';
    c.innerHTML = CARTERA.map(p => `<div class="tar"><img src="${p.img}" alt="${p.tit}"><div class="tx"><b>${p.precio}</b>${p.tit}<br><small>${p.sub}</small></div><button type="button" disabled>Ver ficha</button></div>`).join('');
    chat.appendChild(c); abajo(); return c;
  }

  // ---- el guion ----
  // Guion calcado de GuruSup (conversación de inmobiliaria publicada) con los elementos de WhatsApp de Ominiflow
  // (botones de franja, plantilla de confirmación con Maps/Reagendar, recordatorios 24 h y 2 h). Ver REFERENTE_CHATBOT.md.
  const PASOS = [
    async () => {                                         // 1 · cliente
      msg('yo', 'Hola, he visto vuestro anuncio y me interesa');
      $('#f-nombre').textContent = 'Laura Gómez'; $('#f-ava').textContent = 'L'; $('#f-ava').classList.add('ok');
      set('#f-origen', `WhatsApp · +34 6•• ••• •27 · hoy ${reloj()}`);
      tramo('nuevo', 'Nuevo'); set('#f-quien', 'Asistente');
      set('#f-sig', 'Preguntar presupuesto y zona'); hist('Escribe por WhatsApp. Ficha creada sola.');
    },
    async () => {                                         // 2 · bot
      await escribe(1000);
      msg('ellos', '¡Hola! Para enseñarte lo que mejor encaje: ¿qué presupuesto manejas y en qué zona buscas?');
    },
    async () => {                                         // 3 · cliente · 4 · bot
      msg('yo', 'Hasta 650.000 €, un chalet con piscina y 4 habitaciones'); min++;
      set('#f-busca', 'Chalet · 4 hab · piscina'); set('#f-pres', 'Hasta 650.000 €');
      tramo('cualif', 'Cualificado'); hist('Presupuesto hasta 650.000 €. Pasa a Cualificado.');
      set('#f-sig', 'Enseñarle los chalets que encajan');
      await escribe(900);
      msg('ellos', 'Anotado ✅');
    },
    async () => {                                         // 5 · bot · fichas
      await escribe(1300);
      const p = CARTERA[0];
      msg('ellos', `Tres encajan. El primero: ${p.sub}, ${p.precio}.`);
      carrusel();
      $('#f-inm-img').src = p.img; $('#f-inm-tit').textContent = `${p.tit} · ${p.precio}`; $('#f-inm-sub').textContent = p.sub; $('#f-inm').hidden = false;
      hist(`Le enseña 3 chalets de la cartera. Marca «${p.tit}».`);
    },
    async () => {                                         // 6 · bot
      await escribe(1100);
      msg('ellos', 'Te envío la ficha con planos y fotos ✅ ¿Quieres que te agende una visita?');
      botones(['Sí, agendar', 'Ver otro']);
    },
    async () => {                                         // 7 · cliente · 8 · bot
      await toca(chat.querySelectorAll('.bots')[0]?.children[0]);
      msg('yo', 'Sí, agendar'); min++;
      await escribe(1100);
      msg('ellos', `Tengo hueco ${OFERTA}. ¿Cuál te viene mejor?`);
      botones([Cap(H1T), Cap(H2T)]);
    },
    async () => {                                         // 9 · cliente · 10 · bot · 11 · agenda y CRM
      await toca(chat.querySelectorAll('.bots')[1]?.children[1]);
      msg('yo', `El ${H2T}`);
      await escribe(1300);
      msg('ellos', `✅ Visita confirmada: ${H2T}, ${CARTERA[0].tit}. Te acompañará Rubén`);
      botones(['📍 Abrir en Maps', 'Reagendar']);
      set('#f-visita', Cap(H2T)); set('#f-quien', 'Rubén'); tramo('visita', 'Visita agendada');
      set('#f-sig', `Recordatorio el ${diaSem(antes)} a las 17:30 y 2 h antes`);
      hist(`Visita agendada ${H2T}. Cae en la agenda de Rubén.`);
      evento(iVisita, 17.5, 18.5, `<b>Visita · ${CARTERA[0].tit}</b><small>17:30 · Laura Gómez</small>`, 'nueva');
    },
    async () => {                                         // 12 · recordatorio 24 h
      if (antes.getTime() !== hoy.getTime()) { const dia = document.createElement('div'); dia.className = 'wa-dia'; dia.textContent = Cap(diaSem(antes)); chat.appendChild(dia); } min = 17 * 60 + 30;
      await escribe(700);
      msg('ellos', `Hola Laura, recordatorio de tu visita mañana a las 17:30 🏡 ${CARTERA[0].tit}`);
      botones(['Voy 👍', 'Cambiar hora']);
      if (!rapido) await espera(900);
      await toca(chat.querySelectorAll('.bots')[3]?.children[0]);
      msg('yo', 'Voy 👍');
      hist('Confirma por el recordatorio de 24 h.'); set('#f-sig', `Recordatorio 2 h antes · ${Cap(H2T)}`);
    },
    async () => {                                         // 13 · recordatorio 2 h
      const dia = document.createElement('div'); dia.className = 'wa-dia'; dia.textContent = antes.getTime() === hoy.getTime() ? 'Mañana' : Cap(diaSem(sig2)); chat.appendChild(dia); min = 15 * 60 + 30;
      await escribe(700);
      msg('ellos', 'Te esperamos a las 17:30. Rubén estará en la puerta y se puede aparcar delante.');
      hist('Recordatorio de 2 h enviado.'); set('#f-sig', 'Rubén: hacer la visita y apuntar cómo fue');
    },
  ];

  // ---- mandos ----
  let i = 0, ocupado = false, auto = false, rapido = false;
  async function paso() {
    if (ocupado || i >= PASOS.length) return false;
    ocupado = true; await PASOS[i++](); ocupado = false;
    $('#b-paso').disabled = i >= PASOS.length;
    return i < PASOS.length;
  }
  async function reproducir() {
    if (auto) { auto = false; $('#b-play').textContent = 'Reproducir'; return; }
    if (i >= PASOS.length) reset();
    auto = true; $('#b-play').textContent = 'Pausa';
    while (auto && await paso()) await espera(1400);
    auto = false; $('#b-play').textContent = i >= PASOS.length ? 'Ver otra vez' : 'Reproducir';
  }
  function reset() {
    auto = false; i = 0; min = INICIO;
    chat.innerHTML = '<div class="wa-dia">Hoy</div>'; hoja.hidden = true; $('#wa-estado').textContent = 'Cuenta de empresa';
    crmVacio(); montarAgenda(); $('#b-paso').disabled = false; $('#b-play').textContent = 'Reproducir';
  }
  $('#b-paso').onclick = () => { auto = false; paso(); };
  $('#b-play').onclick = reproducir;
  $('#b-reset').onclick = reset;
  addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); auto = false; paso(); } });
  let anchoPrevio = innerWidth, tRes;
  addEventListener('resize', () => {                  // la agenda se recoloca solo si cambia el ancho
    if (innerWidth === anchoPrevio) return; anchoPrevio = innerWidth;
    clearTimeout(tRes); tRes = setTimeout(() => { const n = i; reset(); rapido = true; (async () => { for (let k = 0; k < n; k++) await paso(); rapido = false; })(); }, 250);
  });

  reset();
  // ?fin = todo el guion ya pasado (para capturas); ?paso=N = hasta el paso N
  const q = new URLSearchParams(location.search);
  const hasta = q.has('fin') ? PASOS.length : +q.get('paso') || 0;
  if (hasta) { rapido = true; (async () => { for (let k = 0; k < hasta; k++) await paso(); rapido = false; document.body.dataset.listo = '1'; })(); }
  else document.body.dataset.listo = '1';
})();
