/* inmo/api_local.js · el servidor de «Probar», dentro del navegador.
   Esta demo está alojada sin servidor: aquí se contesta lo que en la versión real contestaba el CRM
   (empezar, enviar, mensajes, estado, recordatorio, borrar-pruebas). Misma lógica que el asistente real:
   presupuesto → fichas de la cartera → visita → 2 huecos libres → visita agendada.
   Las conversaciones de prueba viven en localStorage; el chat y el CRM son del mismo origen y se ven al momento. */
(() => {
  if (window.__inmoLocal) return;
  window.__inmoLocal = true;

  const BASE = '/demos/explay-invest/crm/', ESTADO = BASE + 'inmo/api/estado/', IMG = BASE + 'static/';
  const KEY = 'inmo_demo_pruebas_v1', ASESOR = 'Rubén', FRANJAS = [[11, 0], [17, 30]], DURACION = 60;
  const realFetch = window.fetch.bind(window);

  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const TRAMOS = {nuevo: 'Nuevo', cualificado: 'Cualificado', visita: 'Visita agendada', hecha: 'Visita hecha', no_vino: 'No vino', oferta: 'Oferta', vendido: 'Vendido'};
  const TIPOS = {chalet: 'chalet', casa: 'chalet', villa: 'chalet', piso: 'piso', apartamento: 'piso', atico: 'atico', adosado: 'adosado', pareado: 'adosado', local: 'local', terreno: 'terreno', parcela: 'terreno'};
  const NOMBRE_TIPO = {piso: 'Piso', chalet: 'Chalet', atico: 'Ático', adosado: 'Adosado', local: 'Local', terreno: 'Terreno'};
  const PREGUNTA_VISITA = 'Te envío la ficha con planos y fotos ✅ ¿Quieres que te agende una visita?';
  const B_VISITA = ['Sí, agendar', 'Ver otro'], IDS_VISITA = ['si_agendar', 'ver_otro'];
  const PERSONA = /\b(persona|humano|asesor|agente|hablar con|llamame|llamadme)\b/;
  const NUMEROS = {1: 'Uno encaja', 2: 'Dos encajan', 3: 'Tres encajan'};

  const CARTERA = [
    ['CH-01', 'Chalet con piscina', 'chalet', 590000, 4, 3, 280, 'parcela 900 m²', 'Urbanización norte', 'inmo/img/villa1.jpg'],
    ['CH-02', 'Chalet de obra nueva', 'chalet', 655000, 5, 4, 320, 'jardín', 'Zona residencial', 'inmo/img/villa2.jpg'],
    ['AD-01', 'Adosado en urbanización', 'adosado', 465000, 4, 2, 190, 'piscina comunitaria', 'Urbanización norte', 'inmo/img/villa3.jpg'],
    ['CH-03', 'Villa con vistas', 'chalet', 780000, 5, 4, 360, 'parcela 1.200 m²', 'Zona alta', 'inmo/img/villa4.jpg'],
    ['PI-01', 'Piso reformado', 'piso', 320000, 3, 2, 110, 'terraza', 'Centro', 'inmo/img/salon.jpg'],
    ['AT-01', 'Ático con terraza', 'atico', 395000, 3, 2, 120, 'terraza 40 m²', 'Centro', 'inmo/img/estar.jpg'],
  ].map(([ref, titulo, tipo, precio, hab, banos, m2, extra, zona, foto], i) => {
    const eur = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
    return {id: i + 1, ref, titulo, tipo, precio, hab, banos, m2, extra, zona, foto: IMG + foto, precio_txt: eur(precio),
            resumen: [hab && `${hab} hab`, banos && `${banos} baños`, m2 && `${m2} m²`, extra, zona].filter(Boolean).join(' · ')};
  });
  const inmueble = id => CARTERA.find(i => i.id === +id) || null;

  // ---------- datos ----------
  const vacio = () => ({sig: 1000, msg: 0, vis: 0, contactos: [], visitas: []});
  const cargar = () => { try { return JSON.parse(localStorage.getItem(KEY)) || vacio(); } catch (e) { return vacio(); } };
  const guardar = d => localStorage.setItem(KEY, JSON.stringify(d));
  const eur = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';

  // ---------- texto ----------
  const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hh = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const dia0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diaTxt = (d, hoy = new Date()) => {
    const n = DIAS[(d.getDay() + 6) % 7], dif = Math.round((dia0(d) - dia0(hoy)) / 864e5);
    return dif > 0 && dif < 7 ? n : `${n} ${d.getDate()}`;
  };
  const huecoTxt = d => `${diaTxt(d)} a las ${hh(d)}`;
  const botonHueco = d => {
    let largo = huecoTxt(d); largo = largo[0].toUpperCase() + largo.slice(1);
    if (largo.length <= 20) return largo;
    const n = DIAS[(d.getDay() + 6) % 7].slice(0, 3);
    return `${n[0].toUpperCase()}${n.slice(1)} ${d.getDate()} · ${hh(d)}`;
  };

  function leerPresupuesto(texto) {
    const t = plano(texto).replace(/€/g, ' ');
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*(millones|millon|m\b)/);
    if (m) return Math.trunc(parseFloat(m[1].replace(',', '.')) * 1e6);
    m = t.match(/(\d+(?:[.,]\d+)?)\s*(k\b|mil\b)/);
    if (m) return Math.trunc(parseFloat(m[1].replace(',', '.')) * 1000);
    for (const n of t.match(/\d{1,3}(?:[.\s]\d{3})+|\d{4,}/g) || []) {
      const v = parseInt(n.replace(/\D/g, ''), 10);
      if (v >= 1000) return v;
    }
    return null;
  }
  function leerZona(texto) {
    const t = (texto || '').replace(/[\d.,€]+/g, ' ').replace(/\b(hasta|presupuesto|euros?|mil|k|en|por|la|el|de|zona|busco|buscamos|un|una|piso|casa|chalet|atico|ático|villa|adosado|con|habitaciones|hab|y)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    if (!t || t.length < 3) return '';
    return t.split(' ').slice(0, 4).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }
  function leerTipo(texto) {
    const t = plano(texto);
    for (const [k, v] of Object.entries(TIPOS)) if (new RegExp('\\b' + k).test(t)) return v;
    return '';
  }
  function leerHab(texto) {
    const t = plano(texto);
    let m = t.match(/(\d)\s*(hab|dorm|habitaciones|cuartos)/);
    if (m) return +m[1];
    for (const [p, n] of [['dos', 2], ['tres', 3], ['cuatro', 4], ['cinco', 5]]) if (new RegExp('\\b' + p + '\\s+(hab|dorm|cuartos)').test(t)) return n;
    return null;
  }

  // ---------- agenda ----------
  let estaticoP = null;
  const estatico = () => estaticoP || (estaticoP = realFetch(ESTADO, {cache: 'no-store'}).then(r => r.json()).catch(e => { estaticoP = null; return {lunes: '', hoy: '', contactos: [], visitas: [], ocupados: [], kpi: {}}; }));
  const lunesDe = (off = 0) => {
    let s = dia0(new Date()); s.setDate(s.getDate() + 1);
    while ((s.getDay() + 6) % 7 > 4) s.setDate(s.getDate() + 1);
    s.setDate(s.getDate() - ((s.getDay() + 6) % 7) + 7 * off);
    return s;
  };
  const iso = d => d.toLocaleDateString('sv');
  const deltaDias = est => est.lunes ? Math.round((lunesDe(0) - new Date(est.lunes + 'T00:00')) / 864e5) : 0;
  const desplaza = (s, dias) => { const d = new Date(s); d.setDate(d.getDate() + dias); return d; };

  function bloques(db, est) {   // [inicio, fin] de lo ya ocupado: agenda de Rubén (ejemplo) + visitas agendadas
    const dd = Math.max(0, deltaDias(est)), out = [];
    (est.ocupados || []).forEach(o => { const a = desplaza(o.inicio, dd); out.push([a, new Date(+a + o.min * 6e4)]); });
    (est.visitas || []).forEach(v => { const a = desplaza(v.inicio, dd); out.push([a, new Date(+a + v.min * 6e4)]); });
    db.visitas.filter(v => v.estado === 'agendada').forEach(v => { const a = new Date(v.inicio); out.push([a, new Date(+a + v.min * 6e4)]); });
    return out;
  }
  const ocupado = (bl, ini, min = DURACION) => { const fin = new Date(+ini + min * 6e4); return bl.some(([a, b]) => ini < b && a < fin); };

  function huecosLibres(bl, desde, cuantos = 8) {
    const dia = dia0(desde || new Date()), out = [];
    for (let k = 0; k < 40; k++) {
      dia.setDate(dia.getDate() + 1);
      if ((dia.getDay() + 6) % 7 > 4) continue;
      for (const [h, m] of FRANJAS) {
        const ini = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, m);
        if (!ocupado(bl, ini)) out.push(ini);
      }
      if (out.length >= cuantos) break;
    }
    return out;
  }
  const semanaDe = d => iso(desplaza(dia0(d), -((d.getDay() + 6) % 7)));
  function elegirDos(libres) {
    if (!libres.length) return [];
    const a = libres[0];
    const otro = libres.slice(1).find(h => dia0(h) - dia0(a) !== 0 && semanaDe(h) === semanaDe(a) && hh(h) !== hh(a));
    const b = otro || libres[1];
    return b ? [a, b] : [a];
  }

  // ---------- el asistente ----------
  function bot(db, c, texto, o = {}) {
    const m = {id: ++db.msg, de: 'bot', texto, hora: hh(new Date()), botones: o.botones || [], ids: o.botones ? (o.ids || o.botones) : [], tarjetas: o.tarjetas || [], enlace: o.enlace || null};
    c.mensajes.push(m); return m;
  }
  const tarjeta = i => ({id: i.id, titulo: i.titulo, precio: i.precio_txt, resumen: i.resumen, foto: i.foto});

  function carteraPara(presupuesto, tipo) {
    let qs = CARTERA.slice();
    if (presupuesto) { const dentro = qs.filter(i => i.precio <= Math.trunc(presupuesto * 1.05)); if (dentro.length) qs = dentro; }
    let lista = qs.sort((a, b) => b.precio - a.precio);
    if (tipo) lista = lista.filter(i => i.tipo === tipo).concat(lista.filter(i => i.tipo !== tipo));
    if (!presupuesto) lista = lista.slice().sort((a, b) => a.precio - b.precio);
    return lista.slice(0, 3);
  }

  function fichas(db, c, lista) {
    c.datos = {...c.datos, ofrecidos: lista.map(i => i.id), idx: 0};
    c.inmueble = lista[0].id;
    const p = lista[0];
    bot(db, c, `${NUMEROS[lista.length]}. El primero: ${p.resumen}, ${p.precio_txt}.`, {tarjetas: lista.map(tarjeta)});
    bot(db, c, PREGUNTA_VISITA, {botones: B_VISITA, ids: IDS_VISITA});
    c.paso = 'propuesto'; c.siguiente = '¿Agendar visita?';
  }

  const botonesHuecos = hs => ({botones: hs.map(botonHueco).concat('Otro día'), ids: hs.map(h => 'hueco:' + h.toISOString()).concat('otro_dia')});

  function ofrecerHuecos(db, c, bl, despuesDe) {
    const dos = elegirDos(huecosLibres(bl, despuesDe));
    if (!dos.length) {
      bot(db, c, `Ahora mismo ${ASESOR} no tiene huecos libres. Te escribe él para cuadrarlo 🙏`);
      c.siguiente = `${ASESOR}: buscarle hueco`; c.quien = ASESOR; return;
    }
    c.datos = {...c.datos, huecos: dos.map(h => h.toISOString())};
    const oferta = dos.length === 2 && dia0(dos[0]) - dia0(dos[1]) === 0
      ? `el ${diaTxt(dos[0])} a las ${hh(dos[0])} o a las ${hh(dos[1])}` : dos.map(h => `el ${huecoTxt(h)}`).join(' o ');
    bot(db, c, `Tengo hueco ${oferta}. ¿Cuál te viene mejor?`, botonesHuecos(dos));
    c.paso = 'hueco';
  }

  function agendar(db, c, inicio) {
    const inm = inmueble(c.inmueble) || CARTERA[0];
    db.visitas.filter(v => v.contacto === c.id && v.estado === 'agendada').forEach(v => v.estado = 'cancelada');
    db.visitas.push({id: 'p' + (++db.vis), contacto: c.id, inmueble: inm.titulo, inicio: inicio.toISOString(), min: DURACION, estado: 'agendada', confirmada: false});
    c.tramo = 'visita'; c.quien = ASESOR; c.paso = 'agendado';
    c.siguiente = `Recordatorio 24 h y 2 h antes de la visita del ${huecoTxt(inicio)}`;
    bot(db, c, `✅ Visita confirmada: ${huecoTxt(inicio)}, ${inm.titulo}. Te acompañará ${ASESOR}`, {botones: ['📍 Abrir en Maps', 'Reagendar'], ids: ['maps', 'reagendar']});
  }

  function huecoDeTexto(c, texto, payload) {
    const huecos = (c.datos.huecos || []).map(h => new Date(h));
    if (payload && payload.startsWith('hueco:')) {
      const e = new Date(payload.slice(6));
      return huecos.find(h => +h === +e) || null;
    }
    const t = plano(texto);
    const exacto = huecos.filter(h => t.includes(plano(huecoTxt(h))) || t.includes(plano(botonHueco(h))));
    if (exacto.length) return exacto[0];
    const diaDe = h => plano(DIAS[(h.getDay() + 6) % 7]);
    const horaDe = h => t.includes(hh(h)) || new RegExp('\\b' + h.getHours() + '\\b').test(t);
    const ambos = huecos.filter(h => horaDe(h) && t.includes(diaDe(h)));
    if (ambos.length === 1) return ambos[0];
    const soloHora = huecos.filter(horaDe);
    if (soloHora.length === 1) return soloHora[0];
    const dias = huecos.filter(h => t.includes(diaDe(h)));
    if (dias.length === 1) return dias[0];
    if (/\b(manana|por la manana)\b/.test(t)) return huecos.find(h => h.getHours() < 14) || null;
    if (/\btarde\b/.test(t)) return huecos.find(h => h.getHours() >= 14) || null;
    return null;
  }

  function cualificar(db, c, texto, soloGuardar) {
    const pres = leerPresupuesto(texto), tipo = leerTipo(texto), hab = leerHab(texto);
    const busca = [NOMBRE_TIPO[tipo] || '', hab ? `${hab} hab` : ''].filter(Boolean);
    if (busca.length) c.busca = busca.join(' · ');
    if (pres) c.presupuesto = pres;
    const zona = leerZona(texto);
    if (zona && !c.zona) c.zona = zona;
    if (soloGuardar) return;
    c.datos = c.datos || {};
    if (!c.presupuesto && !c.datos.preguntado) {
      c.datos.preguntado = true;
      bot(db, c, (c.zona ? `Genial, ${c.zona} 👍 ` : 'Genial 👍 ') + '¿Y hasta qué presupuesto, más o menos? (por ejemplo: 250.000)');
      return;
    }
    c.tramo = 'cualificado';
    if (c.presupuesto && c.presupuesto < 60000) {
      bot(db, c, `Anotado ✅ Con ${eur(c.presupuesto)} ahora mismo no tengo nada a la venta, pero ${ASESOR} te llama y te cuenta opciones (financiación o lo que vaya entrando). ¿Te va bien?`);
      c.quien = ASESOR; c.siguiente = `${ASESOR}: llamarle (presupuesto bajo)`; c.paso = 'agendado';
      return;
    }
    bot(db, c, c.presupuesto ? 'Anotado ✅ Mira lo que encaja:' : 'Sin problema, te enseño lo que tenemos ahora:');
    const lista = carteraPara(c.presupuesto, tipo || TIPOS[plano(c.busca).split(' ')[0]] || '');
    if (lista.length) fichas(db, c, lista);
    else { bot(db, c, `Ahora mismo no tengo nada en ese rango. ${ASESOR} te avisa en cuanto entre algo 🙏`); c.siguiente = `${ASESOR}: avisar cuando entre algo en su rango`; c.quien = ASESOR; }
  }

  async function responder(db, c, texto, payload) {
    texto = (texto || '').trim().slice(0, 1000); payload = payload || '';
    c.mensajes.push({id: ++db.msg, de: 'cliente', texto, hora: hh(new Date()), botones: [], ids: [], tarjetas: [], enlace: null});
    const t = plano(texto), paso = c.paso;
    const est = await estatico(), bl = bloques(db, est);
    const visitaDe = () => db.visitas.filter(v => v.contacto === c.id && v.estado === 'agendada').sort((a, b) => new Date(a.inicio) - new Date(b.inicio))[0];

    if (c.pausado) c.siguiente = `${ASESOR}: contestar su mensaje`;
    else if ((PERSONA.test(t) || new RegExp('\\b' + plano(ASESOR) + '\\b').test(t)) && paso !== 'inicio') {
      bot(db, c, `Claro 🙂 Le paso tu mensaje a ${ASESOR} y te escribe él por aquí.`);
      c.pausado = true; c.quien = ASESOR; c.siguiente = `${ASESOR}: contestarle por WhatsApp`;
    } else if (payload.startsWith('ficha:') && paso !== 'inicio') {
      const inm = inmueble(payload.split(':')[1]);
      if (inm) { c.inmueble = inm.id; bot(db, c, PREGUNTA_VISITA, {botones: B_VISITA, ids: IDS_VISITA}); c.paso = 'propuesto'; }
    } else if (paso === 'inicio') {
      bot(db, c, '¡Hola! Para enseñarte lo que mejor encaje: ¿qué presupuesto manejas y en qué zona buscas?');
      c.paso = 'cualificar'; c.siguiente = 'Saber presupuesto y qué busca';
      cualificar(db, c, texto, true);
    } else if (paso === 'cualificar') cualificar(db, c, texto, false);
    else if (paso === 'propuesto') {
      if (payload === 'ver_otro' || (t.includes('otro') && !t.includes('dia'))) {
        const ids = c.datos.ofrecidos || [];
        const idx = ((c.datos.idx || 0) + 1) % Math.max(ids.length, 1);
        const inm = ids.length ? inmueble(ids[idx]) : null;
        if (inm) {
          c.inmueble = inm.id; c.datos = {...c.datos, idx};
          bot(db, c, `Este otro: ${inm.resumen}, ${inm.precio_txt}.`, {tarjetas: [tarjeta(inm)]});
          bot(db, c, PREGUNTA_VISITA, {botones: B_VISITA, ids: IDS_VISITA});
        }
      } else if (payload === 'si_agendar' || /\b(si|vale|ok|agenda|agendar|visita|claro|perfecto)\b/.test(t)) ofrecerHuecos(db, c, bl);
      else bot(db, c, '¿Te agendo una visita para verlo?', {botones: B_VISITA, ids: IDS_VISITA});
    } else if (paso === 'hueco') {
      if (payload === 'otro_dia' || t.includes('otro dia') || t.includes('otra')) {
        const hs = (c.datos.huecos || [new Date().toISOString()]).map(h => new Date(h));
        ofrecerHuecos(db, c, bl, new Date(Math.max(...hs)));
      } else {
        const h = huecoDeTexto(c, texto, payload);
        if (h && ocupado(bl, h)) { bot(db, c, 'Esa hora se acaba de ocupar 🙏 Te propongo otras:'); ofrecerHuecos(db, c, bl); }
        else if (h) agendar(db, c, h);
        else bot(db, c, 'Dime cuál de las dos te va mejor 🙂', botonesHuecos((c.datos.huecos || []).map(x => new Date(x))));
      }
    } else if (paso === 'agendado') {
      const v = visitaDe();
      if (payload === 'reagendar' || payload === 'cambiar' || t.includes('reagendar') || t.includes('cambiar')) {
        if (v) v.estado = 'cancelada';
        c.tramo = 'cualificado';
        ofrecerHuecos(db, c, bloques(db, est));
      } else if (payload === 'maps' || t.includes('maps') || t.includes('ubicacion') || t.includes('donde')) {
        const inm = (v && CARTERA.find(i => i.titulo === v.inmueble)) || inmueble(c.inmueble);
        bot(db, c, `📍 ${inm ? inm.titulo : 'El inmueble'}` + (inm && inm.zona ? `, ${inm.zona}` : '') + `. ${ASESOR} te manda el pin exacto antes de la visita.`);
      } else if (payload === 'voy' || t.startsWith('voy') || t.includes('alli estare')) {
        if (v) v.confirmada = true;
        bot(db, c, `¡Perfecto! ${ASESOR} te espera 🙌`);
        if (v) c.siguiente = `Visita ${huecoTxt(new Date(v.inicio))} confirmada`;
      } else { bot(db, c, `Apuntado 👍 Se lo paso a ${ASESOR}.`); c.siguiente = `${ASESOR}: contestar su mensaje`; }
    }
    c.actualizado = new Date().toISOString();
  }

  function recordatorio(db, c, cual) {
    const v = db.visitas.filter(x => x.contacto === c.id && x.estado === 'agendada').sort((a, b) => new Date(a.inicio) - new Date(b.inicio))[0];
    if (!v) return false;
    const ini = new Date(v.inicio);
    if (cual === '24h') bot(db, c, `Hola ${c.nombre.split(' ')[0]}, recordatorio de tu visita mañana a las ${hh(ini)} 🏡 ${v.inmueble}`, {botones: ['Voy 👍', 'Cambiar hora'], ids: ['voy', 'cambiar']});
    else bot(db, c, `Te esperamos a las ${hh(ini)}. ${ASESOR} estará en la puerta del inmueble.`);
    c.paso = 'agendado'; c.actualizado = new Date().toISOString();
    return true;
  }

  // ---------- el CRM: ejemplo + pruebas ----------
  async function estado(off) {
    const est = await estatico(), db = cargar(), ahora = new Date();
    const lunes = lunesDe(off), ini = lunes, fin = desplaza(lunes, 5), dd = Math.max(0, deltaDias(est));
    const enVentana = a => a >= ini && a < fin;
    const contactos = db.contactos.map(c => {
      const v = db.visitas.filter(x => x.contacto === c.id && x.estado === 'agendada' && new Date(x.inicio) >= ahora).sort((a, b) => new Date(a.inicio) - new Date(b.inicio))[0];
      const ult = c.mensajes[c.mensajes.length - 1];
      return {id: c.id, nombre: c.nombre, inicial: (c.nombre[0] || '?').toUpperCase(), tel: 'prueba', tramo: c.tramo, tramo_txt: TRAMOS[c.tramo],
        busca: c.busca, presupuesto: c.presupuesto, zona: c.zona || '', perfil: [c.busca, c.zona || '', c.presupuesto ? `hasta ${eur(c.presupuesto)}` : ''].filter(Boolean).join(' · '),
        inmueble: (inmueble(c.inmueble) || {}).titulo || '', quien: c.quien, siguiente: c.siguiente, muestra: true, origen: 'Prueba', pausado: !!c.pausado,
        visita: v ? huecoTxt(new Date(v.inicio)) : '', visita_iso: v ? v.inicio : '', confirmada: !!(v && v.confirmada),
        ultimo: ult ? ult.texto.slice(0, 70) : '', ultimo_hora: ult ? ult.hora : '', nuevo: false, actualizado: c.actualizado};
    }).reverse();
    const visitasEj = (est.visitas || []).map(v => ({...v, inicio: desplaza(v.inicio, dd).toISOString()})).filter(v => enVentana(new Date(v.inicio)));
    const visitasP = db.visitas.filter(v => v.estado === 'agendada' && enVentana(new Date(v.inicio)))
      .map(v => ({id: v.id, contacto: v.contacto, nombre: (db.contactos.find(c => c.id === v.contacto) || {}).nombre || '', inmueble: v.inmueble, inicio: v.inicio, min: v.min, quien: ASESOR, confirmada: v.confirmada, muestra: true}));
    const ocupados = (est.ocupados || []).map(o => ({...o, inicio: desplaza(o.inicio, dd).toISOString()})).filter(o => enVentana(new Date(o.inicio)));
    const prox = db.visitas.filter(v => v.estado === 'agendada' && new Date(v.inicio) >= ahora && new Date(v.inicio) < desplaza(ahora, 7));
    const k = est.kpi || {};
    const todos = contactos.concat(est.contactos || []);
    return {lunes: iso(lunes), hoy: iso(ahora), contactos: todos, visitas: visitasEj.concat(visitasP), ocupados,
      kpi: {leads_hoy: (k.leads_hoy || 0), visitas_7d: (k.visitas_7d || 0) + prox.length, confirmadas: (k.confirmadas || 0) + prox.filter(v => v.confirmada).length, total: todos.length},
      ultimo_cambio: [est.ultimo_cambio || ''].concat(db.contactos.map(c => c.actualizado)).sort().pop()};
  }

  // ---------- las rutas ----------
  const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {'Content-Type': 'application/json'}});
  const cuerpo = init => { const b = init && init.body; return b instanceof URLSearchParams ? Object.fromEntries(b) : {}; };
  const buscar = (db, id) => db.contactos.find(c => c.id === +id);

  async function ruta(url, init) {
    const u = new URL(url, location.href), p = u.pathname, q = u.searchParams, b = cuerpo(init);
    if (p.endsWith('/inmo/api/empezar/')) {
      const db = cargar(), nombre = (b.nombre || '').trim().slice(0, 60) || 'Cliente de prueba';
      const c = {id: ++db.sig, nombre, tramo: 'nuevo', busca: '', presupuesto: null, inmueble: null, quien: 'Asistente', siguiente: 'Contestar',
                 paso: 'cualificar', datos: {}, pausado: false, actualizado: new Date().toISOString(), mensajes: []};
      bot(db, c, `¡Hola ${nombre.split(' ')[0]}! Soy el asistente de Explay Invest. Para enseñarte lo que mejor encaje: ¿qué presupuesto manejas y en qué zona buscas?`);
      db.contactos.push(c); guardar(db);
      return json({contacto: c.id, nombre});
    }
    if (p.endsWith('/inmo/api/enviar/')) {
      const db = cargar(), c = buscar(db, b.contacto);
      if (!c) return json({detail: 'no'}, 404);
      if (!(b.texto || '').trim()) return json({error: 'vacío'}, 400);
      await responder(db, c, b.texto, b.payload); guardar(db);
      return json({ok: true});
    }
    if (p.endsWith('/inmo/api/mensajes/')) {
      const c = buscar(cargar(), q.get('contacto'));
      if (!c) return json({detail: 'no'}, 404);
      const desde = +q.get('desde') || 0;
      return json({mensajes: c.mensajes.filter(m => m.id > desde)});
    }
    if (p.endsWith('/inmo/api/estado/')) return json(await estado(+q.get('semana') || 0));
    if (p.endsWith('/inmo/api/recordatorio/')) {
      const db = cargar(), c = buscar(db, b.contacto), ok = c ? recordatorio(db, c, b.cual || '24h') : false;
      guardar(db); return json({ok});
    }
    if (p.endsWith('/inmo/api/borrar-pruebas/')) {
      const db = cargar(), n = db.contactos.length; guardar(vacio());
      return json({ok: true, borrados: n});
    }
    return null;
  }

  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('/inmo/api/') === -1) return realFetch(input, init);
    return ruta(url, init).then(r => r || realFetch(input, init));
  };

  // Las pruebas no tienen ficha propia en esta demo: que el clic no lleve a una página que no existe.
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="/inmo/c/"]'), tr = e.target.closest && e.target.closest('tr.fila[data-id]');
    if ((a && /\/inmo\/c\/\d{4,}\//.test(a.getAttribute('href'))) || (tr && +tr.dataset.id >= 1000 && !e.target.closest('button'))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
