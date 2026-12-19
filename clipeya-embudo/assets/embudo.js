/* embudo.js · Clipeya · una sola pieza para todas las páginas del embudo (sin dependencias).
   Cada paso: se guarda siempre en este navegador (registro + cola) y, si CFG.CRM tiene URL, se manda al CRM; lo que falle se reintenta en la
   próxima página. sid = identificador al azar de la sesión (sin datos personales); también viaja en ?s= para los enlaces de seguimiento. */
(function () {
  'use strict';
  var C = window.CFG || {}, L = location, H = L.hostname;
  var LOCAL = H === 'localhost' || H === '127.0.0.1';
  var Q = new URLSearchParams(L.search);
  var CRM = (LOCAL && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(Q.get('crm') || '')) ? Q.get('crm') : C.CRM;
  function $(i) { return document.getElementById(i); }
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function azar() { var a = new Uint8Array(16); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  var s = Q.get('s');
  if (s && /^[A-Za-z0-9_-]{16,64}$/.test(s)) set('ce_sid', s);
  var SID = get('ce_sid') || (function () { var n = azar(); set('ce_sid', n); return n; })();
  var FUENTE = (Q.get('utm_source') || Q.get('f') || get('ce_fuente') || '').slice(0, 60); if (FUENTE) set('ce_fuente', FUENTE);
  window.EMBUDO = { sid: SID, crm: CRM };

  function enviar(ev) {
    if (!CRM) return Promise.resolve('sin');
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch(CRM, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ev), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); return r.ok ? 'ok' : (r.status >= 400 && r.status < 500 && r.status !== 429 ? 'rechazado' : 'fallo'); })
      .catch(function () { clearTimeout(t); return 'fallo'; });
  }
  // track: apunta el paso en el registro de este navegador (lo lee panel/) y lo manda al CRM. Devuelve 'ok' | 'sin' | 'fallo' | 'rechazado'.
  function track(paso, datos) {
    var ev = Object.assign({ paso: paso, sid: SID, fuente: FUENTE }, datos || {});
    var reg = get('ce_log') || []; reg.push({ paso: paso, t: new Date().toISOString(), encaja: ev.encaja }); set('ce_log', reg.slice(-300));
    return enviar(ev).then(function (r) {
      if (r === 'fallo') { var cola = get('ce_cola') || []; cola.push(ev); set('ce_cola', cola.slice(-50)); }
      return r;
    });
  }
  function reintentar() {
    var cola = get('ce_cola') || []; if (!cola.length || !CRM) return;
    set('ce_cola', []);
    cola.reduce(function (p, ev) { return p.then(function () { return enviar(ev).then(function (r) { if (r === 'fallo') { var c = get('ce_cola') || []; c.push(ev); set('ce_cola', c); } }); }); }, Promise.resolve());
  }
  reintentar();

  function once(clave, fn) { var k = 'ce_once_' + clave; if (get(k)) return; set(k, 1); fn(); }
  function cifras(t) { return String(t || '').replace(/\D/g, ''); }
  function waHref(txt) { return 'https://wa.me/' + C.WA + '?text=' + encodeURIComponent(txt); }
  function sig(url) { return url + '?s=' + SID + (LOCAL && Q.get('crm') ? '&crm=' + encodeURIComponent(Q.get('crm')) : ''); }
  if (!CRM) { var vb = document.createElement('div'); vb.className = 'vista'; vb.textContent = 'Vista previa: lo que rellenes se guarda solo en este navegador. Aún no está conectado al CRM.'; document.body.appendChild(vb); vb.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9;margin:0'; }
  document.querySelectorAll('[data-sig]').forEach(function (a) { a.href = sig(a.getAttribute('data-sig')); });
  document.querySelectorAll('[data-wa]').forEach(function (a) { a.href = waHref(a.getAttribute('data-wa')); a.target = '_blank'; a.rel = 'noopener'; });

  var P = document.body.getAttribute('data-p');
  function xp(v) { document.documentElement.style.setProperty('--xp', v + '%'); }
  xp(parseInt(document.body.getAttribute('data-xp'), 10) || 0);
  // ---------- registro ----------
  if (P === 'registro') {
    track('visita', { pagina: 'registro' });
    var f = $('registro'), campos = f.querySelectorAll('.campo'), idx = 0;
    $('empezar').addEventListener('click', function (e) { e.preventDefault(); $('form').scrollIntoView({ behavior: 'smooth' }); setTimeout(function () { f.nombre.focus({ preventScroll: true }); }, 450); });
    function muestra(i) {
      idx = i; campos.forEach(function (c, k) { c.classList.toggle('on', k === i); });
      var ultimo = i === campos.length - 1; $('sig').classList.toggle('oculto', ultimo); $('enviar').classList.toggle('oculto', !ultimo);
      xp(4 + Math.round(21 * i / (campos.length - 1)));
      var inp = campos[i].querySelector('input'); if (inp && i) inp.focus();
    }
    function valida(i) {
      var e = $('err'), k = campos[i].getAttribute('data-k'), n = cifras(f.whatsapp.value);
      e.textContent = '';
      if (k === 'nombre' && f.nombre.value.trim().length < 2) { e.textContent = 'Escribe tu nombre.'; return false; }
      if (k === 'whatsapp' && (!/^\+?[\d\s().-]+$/.test(f.whatsapp.value.trim()) || n.length < 9 || n.length > 15)) { e.textContent = 'El WhatsApp tiene de 9 a 15 cifras.'; return false; }
      if (k === 'negocio' && f.negocio.value.trim().length < 2) { e.textContent = 'Escribe el nombre de tu negocio.'; return false; }
      if (k === 'final') {
        var c = f.correo.value.trim();
        if (c && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) { e.textContent = 'Ese correo no parece válido (puedes dejarlo vacío).'; return false; }
        if (!f.consiente.checked) { e.textContent = 'Marca la casilla para que podamos escribirte.'; return false; }
      }
      return true;
    }
    $('sig').addEventListener('click', function () { if (valida(idx)) muestra(idx + 1); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && idx < campos.length - 1) { e.preventDefault(); $('sig').click(); } });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!valida(idx)) return;
      var d = { nombre: f.nombre.value.trim(), whatsapp: f.whatsapp.value.trim(), negocio: f.negocio.value.trim(), correo: f.correo.value.trim() };
      var b = $('enviar'); b.disabled = true;
      set('ce_lead', { nombre: d.nombre, negocio: d.negocio });
      track('registro', Object.assign({ consentimiento: true }, d)).then(function (r) { set('ce_registro', r); L.href = sig('../gracias/'); });
    });
  }
  // ---------- gracias ----------
  if (P === 'gracias') {
    var lead = get('ce_lead'), saludo = $('saludo');
    if (lead && saludo) saludo.textContent = lead.nombre.split(' ')[0] + ', aquí tienes tu clase';
    var rr = get('ce_registro');
    if (!lead) $('sinregistro').classList.remove('oculto');
    else if (rr === 'rechazado' || rr === 'fallo') $('malregistro').classList.remove('oculto');
    var v = $('clase');
    v.addEventListener('play', function () { xp(40); once('inicio_' + SID, function () { track('clase_inicio'); }); });
    v.addEventListener('timeupdate', function () { if (v.duration && v.currentTime / v.duration > 0.9) once('fin_' + SID, function () { track('clase_fin'); }); });
    v.addEventListener('ended', function () { xp(50); once('fin_' + SID, function () { track('clase_fin'); }); });
  }
  // ---------- agenda: filtro de 4 preguntas y franjas ----------
  if (P === 'agenda') {
    var PREG = [
      { k: 'tipo', q: '¿Qué tipo de negocio tienes?', o: [['salud', 'Clínica, salud o bienestar'], ['oficio', 'Taller, reformas u oficios'], ['formacion', 'Academia o formación'], ['tienda', 'Tienda con atención por WhatsApp'], ['otro', 'Otro servicio local'], ['aun-no', 'Todavía no tengo negocio']] },
      { k: 'clientes_mes', q: '¿Cuántos clientes nuevos te escriben al mes?', o: [['0-10', 'Menos de 10'], ['10-30', 'De 10 a 30'], ['30-100', 'De 30 a 100'], ['100+', 'Más de 100']] },
      { k: 'ticket_medio', q: '¿Cuánto vale de media una venta?', o: [['50', 'Menos de cien euros'], ['300', 'Entre cien y quinientos euros'], ['1000', 'Entre quinientos y dos mil euros'], ['3000', 'Más de dos mil euros']] },
      { k: 'cuando', q: '¿Cuándo querrías empezar?', o: [['ya', 'Este mes'], ['pronto', 'En uno o dos meses'], ['curioseo', 'Solo estoy mirando']] }
    ];
    var resp = {}, paso = 0, caja = $('filtro'), lead2 = get('ce_lead') || {};
    var pinta = function () {
      var p = PREG[paso], h = '<p class="cuenta"><b>' + (paso + 1) + '</b> de ' + PREG.length + '</p>'; xp(55 + Math.round(15 * paso / PREG.length));
      h += '<p class="q" id="pq">' + p.q + '</p><div class="opts' + (p.k === 'clientes_mes' ? ' dos' : '') + '" role="group" aria-labelledby="pq">' + p.o.map(function (o) { return '<button type="button" class="opt" data-v="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>'; }).join('') + '</div>';
      caja.innerHTML = h;
      caja.querySelectorAll('.opt').forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', 'true'); resp[p.k] = b.getAttribute('data-v'); setTimeout(function () { paso++; if (paso < PREG.length) pinta(); else terminar(); }, 220); }); });
    };
    var terminar = function () {
      var encaja = resp.tipo !== 'aun-no' && resp.cuando !== 'curioseo';
      track('filtro', Object.assign({ encaja: encaja }, resp)).then(function (r) { if (r === 'rechazado') $('sinreg').classList.remove('oculto'); });
      set('ce_filtro', Object.assign({ encaja: encaja }, resp));
      caja.classList.add('oculto'); xp(encaja ? 72 : 60);
      $(encaja ? 'calendario' : 'recurso').classList.remove('oculto');
      if (encaja) slots();
      window.scrollTo({ top: 0 });
    };
    var slots = function () {
      var elegidas = [], dias = [], d = new Date(), act = 0;
      var HORAS = ['10:00', '12:00', '16:00', '18:00'], DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
      while (dias.length < 5) { d = new Date(d.getTime() + 86400000); if (d.getDay() === 0 || d.getDay() === 6) continue; dias.push({ n: DIAS[d.getDay()], f: d.getDate() + '/' + (d.getMonth() + 1) }); }
      function pintaDias() { $('dias').innerHTML = dias.map(function (x, i) { return '<button type="button" class="dia" data-i="' + i + '" aria-pressed="' + (i === act) + '">' + x.n.slice(0, 3) + '<small>' + x.f + '</small></button>'; }).join(''); $('dias').querySelectorAll('.dia').forEach(function (b) { b.addEventListener('click', function () { act = +b.getAttribute('data-i'); pintaDias(); pintaHoras(); }); }); }
      function pintaHoras() { var x = dias[act]; $('slots').innerHTML = HORAS.map(function (hh) { var v = x.n + ' ' + x.f + ' a las ' + hh; return '<button type="button" class="slot" aria-pressed="' + (elegidas.indexOf(v) >= 0) + '" data-v="' + v + '">' + hh + '</button>'; }).join('');
        $('slots').querySelectorAll('.slot').forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-v'), i = elegidas.indexOf(v);
          if (i >= 0) { elegidas.splice(i, 1); b.setAttribute('aria-pressed', 'false'); } else if (elegidas.length < 2) { elegidas.push(v); b.setAttribute('aria-pressed', 'true'); }
          estado(); }); }); }
      pintaDias(); pintaHoras();
      var btn = $('pedir');
      var estado = function () { btn.disabled = elegidas.length < 2; $('cuentaf').textContent = elegidas.length + ' de 2'; };
      estado();
      btn.addEventListener('click', function () {
        btn.disabled = true;
        track('agenda', { franja1: elegidas[0], franja2: elegidas[1] }).then(function (r) {
          set('ce_agenda', elegidas); xp(75);
          $('calendario').classList.add('oculto'); $('hecho').classList.remove('oculto');
          $('franjas').textContent = elegidas.join(' · ');
          $('wa').href = waHref('Hola, soy ' + (lead2.nombre || '') + (lead2.negocio ? ' de ' + lead2.negocio : '') + '. Quiero el Meet de 15 minutos con Clipeya. Me van bien: ' + elegidas.join(' o ') + '.');
          $('wa').target = '_blank'; $('wa').rel = 'noopener';
          if (r === 'fallo' || r === 'rechazado') $('mal').classList.remove('oculto');
          window.scrollTo({ top: 0 });
        });
      });
      if (C.CAL) { var cal = $('cal'); cal.href = C.CAL; cal.classList.remove('oculto'); cal.addEventListener('click', function () { track('agenda', { franja1: 'calendario externo', franja2: '' }); }); }
    };
    pinta();
  }
  // ---------- propuesta ----------
  if (P === 'propuesta') {
    var ticket = parseInt((get('ce_filtro') || {}).ticket_medio, 10) || 0;
    var clave = Q.get('p') === 'alto' ? 'alto' : (Q.get('p') === 'pequeno' ? 'pequeno' : (ticket >= 2000 ? 'alto' : 'pequeno'));
    var pr = C.PROD[clave], eur = function (n) { return n.toLocaleString('es-ES') + ' €'; };
    $('nombre').textContent = pr.nombre; $('para').textContent = pr.para;
    $('inst').textContent = eur(pr.instalacion); $('mes').textContent = eur(pr.mes);
    $('incluye').innerHTML = pr.incluye.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('condiciones').innerHTML = '<li>Importes sin IVA (+ IVA).</li><li>Se paga por adelantado: la instalación antes de empezar y cada mensualidad antes de que empiece el mes.</li><li>Mínimo de ' + pr.meses + ' meses de cuota.</li>' + (pr.extra ? '<li>' + pr.extra + '</li>' : '');
    var otra = clave === 'alto' ? 'pequeno' : 'alto'; $('otra').href = '?p=' + otra + '&s=' + SID + (LOCAL && Q.get('crm') ? '&crm=' + encodeURIComponent(Q.get('crm')) : ''); $('otra').textContent = 'Ver el ' + C.PROD[otra].nombre.toLowerCase() + ' (' + C.PROD[otra].para.toLowerCase() + ')';
    once('prop_' + SID + clave, function () { track('propuesta_vista'); });
    var lk = C.STRIPE[clave];
    $('acepto').addEventListener('click', function () {
      if (!$('ok').checked) { $('errp').textContent = 'Marca la casilla para aceptar la propuesta.'; return; }
      $('errp').textContent = ''; $('acepto').disabled = true;
      track('aceptada', { producto: clave }).then(function (r) {
        $('aceptada').classList.remove('oculto'); $('acepto').classList.add('oculto'); xp(100);
        $('wapago').href = waHref('Hola, acepto la propuesta de Clipeya: ' + pr.nombre + ' (' + pr.instalacion + ' € de instalación y ' + pr.mes + ' € al mes, + IVA, pago por adelantado). ¿Cómo hago el pago?');
        if (lk) { var st = $('stripe'); st.href = lk; st.classList.remove('oculto'); } else { $('hueco').classList.remove('oculto'); }
        if (r === 'fallo' || r === 'rechazado') $('malp').classList.remove('oculto');
      });
    });
  }
  // ---------- panel (vista previa: lo de este navegador) ----------
  if (P === 'panel') {
    var log = get('ce_log') || [], FIL = [['visita', 'Visitas a la página de registro', null], ['registro', 'Se registran', 'visita'], ['clase_inicio', 'Empiezan la clase', 'registro'], ['clase_fin', 'Terminan la clase', 'clase_inicio'], ['filtro', 'Responden el filtro', 'registro'], ['encaja', 'Encajan', 'filtro'], ['agenda', 'Piden hora del Meet', 'encaja'], ['propuesta_vista', 'Ven la propuesta', 'agenda'], ['aceptada', 'Aceptan', 'propuesta_vista']];
    var cnt = {}, nom = {}; FIL.forEach(function (x) { cnt[x[0]] = 0; nom[x[0]] = x[1].toLowerCase(); });
    log.forEach(function (e) { if (cnt[e.paso] != null) cnt[e.paso]++; if (e.paso === 'filtro' && e.encaja) cnt.encaja++; });
    $('cuerpo').innerHTML = FIL.map(function (x) { var n = cnt[x[0]], b = x[2], p = b && cnt[b] ? Math.round(100 * n / cnt[b]) + ' % de «' + nom[b] + '»' : '·'; return '<tr><th scope="row">' + x[1] + '</th><td class="n">' + n + '</td><td class="n">' + p + '</td></tr>'; }).join('');
    $('reiniciar').addEventListener('click', function () { Object.keys(localStorage).filter(function (k) { return k.indexOf('ce_') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); L.reload(); });
    $('modo').textContent = CRM ? 'Conectado al CRM: las cifras de todos están en el panel del CRM (/panel-embudo/).' : 'Vista previa: estas cifras son solo de este navegador.';
  }
})();
