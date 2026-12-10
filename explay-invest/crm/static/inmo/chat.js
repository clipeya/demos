/* inmo/chat.js · WhatsApp de prueba: escribe al servidor y pinta lo que contesta el asistente.
   Pregunta cada 1,5 s por mensajes nuevos (así llegan también los recordatorios que se mandan desde el CRM). */
(() => {
  const $ = s => document.querySelector(s);
  const chat = $('#chat'), entrada = $('#entrada'), I = window.INMO;
  const csrf = (document.querySelector('[name=csrfmiddlewaretoken]')||{}).value;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  let contacto = +localStorage.getItem('inmo_contacto') || 0, ultimo = 0, pintando = Promise.resolve(), vivo = false;

  const post = (url, datos) => fetch(url, {method: 'POST', headers: {'X-CSRFToken': csrf}, body: new URLSearchParams(datos)})
    .then(r => r.ok ? r.json() : Promise.reject(r.status));
  const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const abajo = () => { chat.scrollTop = chat.scrollHeight; };

  function apagarBotones() { chat.querySelectorAll('.bots button, .tar button').forEach(b => b.disabled = true); }

  function enviar(texto, payload = '', boton = null) {
    if (!texto.trim() || !contacto) return;
    if (boton) boton.classList.add('toca');
    apagarBotones();
    post(I.enviar, {contacto, texto, payload}).then(leer).catch(() => alert('No se pudo enviar. ¿Está arrancado el CRM?'));
  }

  function pinta(m) {
    const d = document.createElement('div');
    d.className = 'm ' + (m.de === 'cliente' ? 'cliente' : 'bot');
    d.innerHTML = esc(m.texto) + `<span class="h">${m.hora}</span>`;
    chat.appendChild(d);
    if (m.tarjetas.length) {
      const c = document.createElement('div'); c.className = 'carru';
      c.innerHTML = m.tarjetas.map(t => `<div class="tar">${t.foto ? `<img src="${t.foto}" alt="${esc(t.titulo)}">` : ''}<div class="tx"><b>${t.precio}</b>${esc(t.titulo)}<br><small>${esc(t.resumen)}</small></div><button type="button" data-p="ficha:${t.id}">Ver ficha</button></div>`).join('');
      c.querySelectorAll('button').forEach(b => b.onclick = () => enviar('Ver ficha', b.dataset.p, b));
      chat.appendChild(c);
    }
    if (m.enlace) {
      const b = document.createElement('div'); b.className = 'bots';
      b.innerHTML = `<a class="cta" href="${esc(m.enlace.url)}" target="_blank" rel="noopener">↗ ${esc(m.enlace.texto)}</a>`;
      chat.appendChild(b);
    }
    if (m.botones.length) {
      const b = document.createElement('div'); b.className = 'bots';
      b.innerHTML = m.botones.map((t, i) => `<button type="button" data-p="${esc((m.ids || [])[i] || '')}">${esc(t)}</button>`).join('');
      b.querySelectorAll('button').forEach(x => x.onclick = () => enviar(x.textContent, x.dataset.p, x));
      chat.appendChild(b);
    }
    abajo();
  }

  async function escribe() {
    const d = document.createElement('div'); d.className = 'escribe'; d.innerHTML = '<i></i><i></i><i></i>';
    chat.appendChild(d); abajo(); $('#wa-estado').textContent = 'escribiendo…';
    await espera(750); d.remove(); $('#wa-estado').textContent = 'en línea';
  }

  let leyendo = false, otra = false;
  function leer() {
    if (!contacto) return Promise.resolve();
    if (leyendo) { otra = true; return Promise.resolve(); }
    leyendo = true;
    return fetch(`${I.mensajes}?contacto=${contacto}&desde=${ultimo}`).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(({mensajes}) => {
      if (!mensajes.length) return;
      ultimo = mensajes[mensajes.length - 1].id;
      pintando = pintando.then(async () => {
        for (const m of mensajes) {
          if (m.de === 'cliente') apagarBotones();
          if (vivo && m.de === 'bot') await escribe();
          pinta(m);
        }
        vivo = true;
      });
    }).catch(e => { if (e === 404) nueva(); })
      .finally(() => { leyendo = false; if (otra) { otra = false; leer(); } });
  }

  function nueva() {
    localStorage.removeItem('inmo_contacto'); contacto = 0; ultimo = 0; vivo = false;
    chat.innerHTML = '<div class="wa-dia">Hoy</div>'; $('#wa-estado').textContent = 'Cuenta de empresa';
    entrada.hidden = false; $('#nombre').value = ''; $('#nombre').focus();
  }

  $('#f-empezar').onsubmit = e => {
    e.preventDefault();
    post(I.empezar, {nombre: $('#nombre').value}).then(r => {
      contacto = r.contacto; localStorage.setItem('inmo_contacto', contacto);
      entrada.hidden = true; vivo = true; $('#texto').focus();
    });
  };
  $('#f-enviar').onsubmit = e => { e.preventDefault(); const t = $('#texto'); enviar(t.value); t.value = ''; };
  $('#b-nueva').onclick = nueva;

  if (contacto) { entrada.hidden = true; leer(); } else { $('#nombre').focus(); }
  setInterval(leer, 1500);
})();
