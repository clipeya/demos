/* Embudo de las demos de Clipeya: propuesta → «Acepto» (CRM + plan B WhatsApp) → pago → alta.
   Cada página trae window.PROP con los datos de SU demo (nada de otras). Sin dependencias. */
(function () {
  'use strict';
  var P = window.PROP || {};
  var CLAVE = 'clipeya-acepta-' + (P.slug || '');
  function $(id) { return document.getElementById(id); }
  function leer() { try { return JSON.parse(sessionStorage.getItem(CLAVE) || localStorage.getItem(CLAVE) || 'null'); } catch (e) { return null; } }
  function guardar(o) { var s = JSON.stringify(o); try { sessionStorage.setItem(CLAVE, s); } catch (e) {} try { localStorage.setItem(CLAVE, s); } catch (e) {} }
  function cifras(t) { return String(t || '').replace(/\D/g, ''); }
  function waTexto(a) {
    return 'Hola, acepto la propuesta de Clipeya para ' + a.negocio + ': ' + P.producto + ' (' + P.instalacion + ' € de instalación y ' + P.mes +
      ' € al mes, ' + (P.iva_incluido ? 'IVA incluido' : '+ IVA') + ', pago por adelantado). Me llamo ' + a.nombre + ' y mi WhatsApp es ' + a.whatsapp + '. ¿Cómo hago el pago?';
  }
  function waHref(a) { return 'https://wa.me/' + cifras(P.wa) + '?text=' + encodeURIComponent(waTexto(a)); }

  // ---------- propuesta ----------
  var form = $('acepto');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var a = { nombre: form.nombre.value.trim(), negocio: form.negocio.value.trim(), whatsapp: form.whatsapp.value.trim() };
      var err = $('err'), n = cifras(a.whatsapp);
      if (a.nombre.length < 2) { err.textContent = 'Escribe tu nombre.'; form.nombre.focus(); return; }
      if (a.negocio.length < 2) { err.textContent = 'Escribe el nombre del negocio.'; form.negocio.focus(); return; }
      if (!/^\+?[\d\s().-]+$/.test(a.whatsapp) || n.length < 9 || n.length > 15) { err.textContent = 'El WhatsApp tiene que tener de 9 a 15 cifras.'; form.whatsapp.focus(); return; }
      if (!form.acepta.checked) { err.textContent = 'Marca la casilla de aceptar la propuesta.'; return; }
      if (!form.consiente.checked) { err.textContent = 'Marca la casilla para que podamos escribirte por WhatsApp.'; return; }
      err.textContent = '';
      var b = $('btnAcepto'); b.disabled = true; b.textContent = 'Guardando…';
      a.ts = new Date().toISOString(); a.crm = 'pendiente';
      var cuerpo = JSON.stringify({
        evento: 'propuesta_aceptada', consentimiento: true, whatsapp: a.whatsapp,
        nombre: (P.prueba ? 'TEST ' : '') + a.nombre, negocio: a.negocio, demo: P.slug, producto: P.clave, importe: P.instalacion,
        mensaje: 'Acepta ' + P.producto + ': ' + P.instalacion + ' € de instalación y ' + P.mes + ' € al mes' + (P.iva_incluido ? ' (IVA incluido)' : ' (+ IVA)') + ', pago por adelantado. Web: ' + P.web + (P.prueba ? ' · TEST' : '')
      });
      var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
      function sigue(estado) { clearTimeout(t); a.crm = estado; guardar(a); location.href = '../pago/'; }
      if (!P.crm) { sigue('sin'); return; }
      fetch(P.crm, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo, signal: ctl ? ctl.signal : undefined })
        .then(function (r) { sigue(r.ok ? 'ok' : 'fallo'); })
        .catch(function () { sigue('fallo'); });
    });
  }

  // ---------- pago ----------
  var caja = $('estado');
  if (caja) {
    var a = leer();
    var wa = $('btnWa');
    if (a) {
      wa.href = waHref(a);
      if (a.crm === 'ok') {
        caja.className = 'aviso';
        caja.textContent = 'Listo, ' + a.nombre.split(' ')[0] + ': tenemos tu aceptación para ' + a.negocio + '. Te escribimos por WhatsApp al ' + a.whatsapp + '.';
        wa.textContent = 'Escribirnos para recibir el enlace';
      } else {
        caja.className = 'aviso mal';
        caja.textContent = 'Tu aceptación aún no nos ha llegado. Envíala con este botón: se abre WhatsApp con el mensaje ya escrito.';
        wa.textContent = 'Enviar mi aceptación por WhatsApp';
        if ($('subPaso')) $('subPaso').textContent = 'Envía tu aceptación por WhatsApp y te mandamos el enlace de pago. Cuando hayas pagado, rellena el alta.';
        wa.className = 'btn';
      }
    } else {
      caja.className = 'aviso mal';
      caja.innerHTML = 'Aún no has aceptado la propuesta. <a href="../propuesta/">Ir a la propuesta</a>.';
      wa.style.display = 'none';
    }
  }
})();
