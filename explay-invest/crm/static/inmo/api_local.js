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
  const PERSONA = /\b(persona|humano|asesor|agente|hablar con|llamame|llamadme|llamar|llamarme|llamen|llamas|llamada|telefono)\b/;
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
    const n = DIAS[(d.getDay() + 6) % 7], dif = Math.round((dia0(d) - dia0(new Date())) / 864e5);
    return `${n[0].toUpperCase()}${n.slice(1)}${dif >= 7 ? ' ' + d.getDate() : ''} ${hh(d)}`;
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
  const lev = (a, b) => {
    const d = Array.from({length: a.length + 1}, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const palabras = t => plano(t).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(Boolean);
  const ZONAS = ['sabadell', 'terrassa', 'barcelona', 'castellar', 'cerdanyola', 'barbera', 'rubi', 'sant cugat', 'sant quirze', 'matadepera', 'polinya', 'sentmenat', 'granollers', 'mollet'];
  const NOM_ZONA = {sabadell: 'Sabadell', terrassa: 'Terrassa', barcelona: 'Barcelona', castellar: 'Castellar', cerdanyola: 'Cerdanyola', barbera: 'Barberà', rubi: 'Rubí', 'sant cugat': 'Sant Cugat', 'sant quirze': 'Sant Quirze', matadepera: 'Matadepera', polinya: 'Polinyà', sentmenat: 'Sentmenat', granollers: 'Granollers', mollet: 'Mollet'};
  function leerZona(texto) {
    const w = palabras(texto);
    for (const z of ZONAS) {
      const zp = z.split(' ');
      for (let i = 0; i + zp.length <= w.length; i++) {
        const ok = zp.every((p, k) => w[i + k] === p || (p.length >= 6 && w[i + k].length >= 5 && lev(w[i + k], p) <= 2));
        if (ok) return NOM_ZONA[z];
      }
    }
    return '';
  }
  const SALUDOS = new Set(['hola', 'ola', 'holaa', 'holaaa', 'buenas', 'buenos', 'dias', 'tardes', 'noches', 'hey', 'ei', 'que', 'tal', 'saludos', 'buen', 'dia', 'buenass', 'hello', 'hi', 'wenas', 'gracias', 'ok']);
  const esSaludo = t => { const w = palabras(t); return w.length > 0 && w.every(x => SALUDOS.has(x)); };
  function leerTipo(texto) {
    const w = palabras(texto).map(x => x.replace(/z/g, 's'));
    const claves = ['piso', 'pisos', 'apartamento', 'chalet', 'casa', 'casas', 'villa', 'atico', 'adosado', 'pareado', 'local', 'terreno', 'parcela'];
    for (const x of w) {
      for (const k of claves) {
        if (x === k || (k.length >= 4 && x.length >= 4 && lev(x, k) <= 1 && !(k === 'casa' && x !== 'casa') && !(k === 'local' && x !== 'local'))) return TIPOS[k.replace(/s$/, '')] || TIPOS[k];
      }
      if (x === 'xalet' || x === 'chale' || x === 'chalets') return 'chalet';
    }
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
  const variante = (c, lista) => lista[((c.datos && c.datos.n) || 0) % lista.length];
  const sube = c => { c.datos = c.datos || {}; c.datos.n = (c.datos.n || 0) + 1; };

  function carteraPara(presupuesto, tipo, hab) {
    let qs = CARTERA.slice();
    if (presupuesto) {
      const dentro = qs.filter(i => i.precio <= presupuesto);
      if (!dentro.length) { const l = qs.sort((x, y) => x.precio - y.precio).slice(0, 1); l.fuera = true; return l; }
      qs = dentro;
    }
    let lista = qs.sort((a, b) => b.precio - a.precio);
    const peso = i => (tipo && i.tipo === tipo ? 2 : 0) + (hab && i.hab >= hab ? 1 : 0);
    lista = lista.map((i, k) => [i, k]).sort((x, y) => peso(y[0]) - peso(x[0]) || x[1] - y[1]).map(x => x[0]);
    if (!presupuesto && !tipo && !hab) lista = lista.slice().sort((a, b) => a.precio - b.precio);
    const r = lista.slice(0, 3); if (tipo && r.length && r[0].tipo !== tipo) r.otro = true;
    return r;
  }

  const PREG_VARIAS = ['Si alguno te gusta, te agendo una visita con Rubén 😊', '¿Alguno te encaja? Te agendo una visita con Rubén cuando quieras 😊'];
  const PREG_UNO = ['¿Quieres verlo en persona? Te agendo una visita 😊', '¿Te agendo una visita para verlo? 😊'];

  function fichas(db, c, lista, intro) {
    c.datos = {...c.datos, ofrecidos: lista.map(i => i.id), idx: 0};
    c.inmueble = lista[0].id; sube(c);
    bot(db, c, intro, {tarjetas: lista.map(tarjeta)});
    bot(db, c, lista.length > 1 ? variante(c, PREG_VARIAS) : variante(c, PREG_UNO), {botones: B_VISITA, ids: IDS_VISITA});
    c.paso = 'propuesto'; c.siguiente = '¿Agendar visita?';
  }

  const botonesHuecos = hs => ({botones: hs.map(botonHueco).concat('Otro día'), ids: hs.map(h => 'hueco:' + h.toISOString()).concat('otro_dia')});

  function ofrecerHuecos(db, c, bl, despuesDe, intro) {
    const dos = elegirDos(huecosLibres(bl, despuesDe));
    if (!dos.length) {
      bot(db, c, `Ahora mismo ${ASESOR} no tiene huecos libres. Te escribe él para cuadrarlo 🙏`);
      c.siguiente = `${ASESOR}: buscarle hueco`; c.quien = ASESOR; return;
    }
    c.datos = {...c.datos, huecos: dos.map(h => h.toISOString()), fb: 0};
    const oferta = dos.length === 2 && dia0(dos[0]) - dia0(dos[1]) === 0
      ? `el ${diaTxt(dos[0])} a las ${hh(dos[0])} o a las ${hh(dos[1])}` : dos.map(h => `el ${huecoTxt(h)}`).join(' o ');
    bot(db, c, `${intro || 'Perfecto 🙌'} Tengo hueco ${oferta}. ¿Cuál te viene mejor?`, botonesHuecos(dos));
    c.paso = 'hueco';
  }

  function ofrecerDia(db, c, bl, dow) {   // el cliente pide un día concreto
    const libres = huecosLibres(bl, new Date(), 30).filter(h => ((h.getDay() + 6) % 7) === dow);
    if (!libres.length) return false;
    const dos = libres.filter(h => dia0(h) - dia0(libres[0]) === 0).slice(0, 2);
    c.datos = {...c.datos, huecos: dos.map(h => h.toISOString()), fb: 0};
    const oferta = dos.length === 2 ? `el ${diaTxt(dos[0])} a las ${hh(dos[0])} o a las ${hh(dos[1])}` : `el ${huecoTxt(dos[0])}`;
    bot(db, c, `Ese día tengo hueco ${oferta}. ¿Te va bien?`, botonesHuecos(dos)); c.paso = 'hueco';
    return true;
  }

  function agendar(db, c, inicio) {
    const inm = inmueble(c.inmueble) || CARTERA[0];
    db.visitas.filter(v => v.contacto === c.id && v.estado === 'agendada').forEach(v => v.estado = 'cancelada');
    db.visitas.push({id: 'p' + (++db.vis), contacto: c.id, inmueble: inm.titulo, inicio: inicio.toISOString(), min: DURACION, estado: 'agendada', confirmada: false});
    try { localStorage.setItem('inmo_flash', 'p' + db.vis); } catch (e) {}
    c.tramo = 'visita'; c.quien = ASESOR; c.paso = 'agendado';
    c.siguiente = `Recordatorio 24 h y 2 h antes de la visita del ${huecoTxt(inicio)}`;
    bot(db, c, `✅ Visita confirmada: ${huecoTxt(inicio)}, ${inm.titulo}. Te acompañará ${ASESOR}. Te aviso el día antes 😉`, {botones: ['📍 Abrir en Maps', 'Reagendar'], ids: ['maps', 'reagendar']});
  }

  const ORD = [[/\b(primer[oa]?|1[oa]?)\b/, 0], [/\b(segund[oa]?|2[oa]?|ultim[oa]|el otro|la otra)\b/, 1]];
  const DIA_NOM = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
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
    const horaDe = h => t.includes(hh(h)) || new RegExp('\\b' + h.getHours() + '(?!\\d)').test(t);
    const ambos = huecos.filter(h => horaDe(h) && t.includes(diaDe(h)));
    if (ambos.length === 1) return ambos[0];
    const soloHora = huecos.filter(horaDe);
    if (soloHora.length === 1) return soloHora[0];
    const dias = huecos.filter(h => t.includes(diaDe(h)));
    if (dias.length === 1) return dias[0];
    for (const [re, k] of ORD) if (re.test(t) && huecos[k]) return huecos[k];
    if (/\b(manana|por la manana|temprano)\b/.test(t)) return huecos.find(h => h.getHours() < 14) || null;
    if (/\btarde\b/.test(t)) return huecos.find(h => h.getHours() >= 14) || null;
    if (/\b(cualquiera|me da igual|lo que sea|indiferente)\b/.test(t)) return huecos[0] || null;
    return null;
  }

  const eurosIntro = (c, lista) => {
    const p = c.presupuesto, n = lista.length;
    if (!p) return c.datos.precio ? `Los precios van de ${eur(Math.min(...CARTERA.map(i => i.precio)))} a ${eur(Math.max(...CARTERA.map(i => i.precio)))}, según la vivienda. Mira lo que tenemos 👇` : 'Sin problema, te enseño lo que tenemos ahora 👇';
    if (lista.fuera) return `Justo hasta ${eur(p)} ahora mismo no tengo nada, pero te enseño lo más cercano 👇`;
    let s = n === 1 ? `Con ${eur(p)} tengo este que te puede encajar 👇` : `Con ${eur(p)} te encajan ${n === 2 ? 'dos' : 'tres'} que creo que te van a gustar 👇`;
    if (lista.otro && c.busca) s = `Con ${eur(p)} no tengo justo eso, pero mira lo más parecido 👇`;
    return s;
  };

  function cualificar(db, c, texto, soloGuardar, reintento) {
    const pres = leerPresupuesto(texto), tipo = leerTipo(texto), hab = leerHab(texto), zona = leerZona(texto);
    const busca = [NOMBRE_TIPO[tipo] || '', hab ? `${hab} hab` : ''].filter(Boolean);
    if (busca.length) c.busca = busca.join(' · ');
    if (pres) c.presupuesto = pres;
    if (zona) c.zona = zona;
    if (soloGuardar) return;
    c.datos = c.datos || {};
    if (/\b(cuanto|precio|cuesta|cuestan)\b/.test(plano(texto))) c.datos.precio = true;
    const saludo = esSaludo(texto), sinInfo = !pres && !tipo && !hab && !zona;
    if (!c.presupuesto && (c.datos.pidio || 0) < 1) {
      if (saludo) { bot(db, c, variante(c, ['¡Hola de nuevo! 😊 Cuéntame: ¿qué buscas y hasta qué presupuesto?', '¡Buenas! 😊 Dime qué tipo de vivienda buscas y más o menos tu presupuesto.'])); sube(c); return; }
      c.datos.pidio = 1;
      const que = c.busca ? `${c.busca.split(' · ')[0].toLowerCase()}${c.zona ? ' en ' + c.zona : ''}` : '';
      bot(db, c, sinInfo ? 'Claro 🙂 Para enseñarte lo que encaja necesito un número aproximado: ¿hasta cuánto te quieres gastar? (por ejemplo: 250.000)'
        : (que ? `Perfecto, ${que} 👍 ` : 'Perfecto 👍 ') + '¿Y hasta qué presupuesto, más o menos? (por ejemplo: 250.000)');
      return;
    }
    c.tramo = 'cualificado';
    if (c.presupuesto && c.presupuesto < 60000) {
      bot(db, c, `Anotado ✅ Con ${eur(c.presupuesto)} ahora mismo no tengo nada a la venta, pero ${ASESOR} puede ver contigo opciones (financiación o lo que vaya entrando). ¿Te llama él esta semana?`, {botones: ['Sí, que me llame', 'Mejor ver otras'], ids: ['llamar', 'subir_presupuesto']});
      c.quien = ASESOR; c.siguiente = `${ASESOR}: llamarle (presupuesto bajo)`; c.paso = 'bajo';
      return;
    }
    const lista = carteraPara(c.presupuesto, tipo || TIPOS[plano(c.busca).split(' ')[0]] || '', hab || (c.busca && +(c.busca.match(/(\d) hab/) || [])[1]) || null);
    if (!lista.length) {
      bot(db, c, `Ahora mismo no tengo nada en ese rango. ${ASESOR} te avisa en cuanto entre algo 🙏`); c.siguiente = `${ASESOR}: avisar cuando entre algo en su rango`; c.quien = ASESOR; return;
    }
    let intro = eurosIntro(c, lista);
    if (c.zona && c.zona !== 'Sabadell') intro = `Ahora mismo lo mío es sobre todo Sabadell y alrededores. ${intro}`;
    if (reintento) intro = intro.replace(/^Con /, 'Vale, con ');
    fichas(db, c, lista, intro);
  }

  const detalle = i => `${i.titulo}: ${i.hab} hab, ${i.banos} baños y ${i.m2} m², con ${i.extra}. Zona: ${i.zona}. Sale por ${i.precio_txt}.`;

  async function responder(db, c, texto, payload) {
    texto = (texto || '').trim().slice(0, 1000); payload = payload || '';
    c.mensajes.push({id: ++db.msg, de: 'cliente', texto, hora: hh(new Date()), botones: [], ids: [], tarjetas: [], enlace: null});
    const t = plano(texto), paso = c.paso; c.datos = c.datos || {};
    const est = await estatico(), bl = bloques(db, est);
    const visitaDe = () => db.visitas.filter(v => v.contacto === c.id && v.estado === 'agendada').sort((a, b) => new Date(a.inicio) - new Date(b.inicio))[0];
    const gracias = /\b(gracias|genial|perfecto|ok|vale|de acuerdo|listo|guay|estupendo)\b/.test(t) && t.length < 40;
    const nueva = leerPresupuesto(texto) || leerTipo(texto) || leerHab(texto) || leerZona(texto);

    if (c.pausado) {
      c.siguiente = `${ASESOR}: contestar su mensaje`;
      c.datos.pausas = (c.datos.pausas || 0) + 1;
      if (c.datos.pausas === 1) bot(db, c, gracias ? `¡A ti! 😊 ${ASESOR} te contacta en breve.` : `Anotado 👍 Se lo paso a ${ASESOR} y te contesta él.`);
    } else if ((PERSONA.test(t) || new RegExp('\\b' + plano(ASESOR) + '\\b').test(t)) && paso !== 'inicio') {
      bot(db, c, `Claro 🙂 Le aviso a ${ASESOR} para que te llame. Si tienes una franja que te vaya mejor, escríbemela por aquí.`);
      c.pausado = true; c.quien = ASESOR; c.siguiente = `${ASESOR}: llamarle`;
    } else if (payload.startsWith('ficha:') && paso !== 'inicio') {
      const inm = inmueble(payload.split(':')[1]);
      if (inm) { c.inmueble = inm.id; bot(db, c, `${detalle(inm)} ¿Te agendo una visita para verlo? 😊`, {botones: B_VISITA, ids: IDS_VISITA}); c.paso = 'propuesto'; }
    } else if (paso === 'inicio' || paso === 'cualificar') {
      cualificar(db, c, texto, false);
    } else if (paso === 'bajo') {
      if (payload === 'subir_presupuesto' || /\b(mas|otro|subir|aumentar)\b/.test(t) || leerPresupuesto(texto)) {
        if (leerPresupuesto(texto)) { c.presupuesto = null; c.paso = 'cualificar'; cualificar(db, c, texto, false, true); }
        else { c.presupuesto = null; c.paso = 'cualificar'; c.datos.pidio = 0; bot(db, c, 'Vale 🙂 ¿Hasta cuánto podrías llegar, más o menos?'); }
      } else if (payload === 'llamar' || /\b(si|vale|ok|claro|por favor)\b/.test(t)) {
        bot(db, c, `Hecho ✅ ${ASESOR} te llama esta semana. Si tienes una franja mejor, dímela por aquí.`);
        c.pausado = true; c.siguiente = `${ASESOR}: llamarle (presupuesto bajo)`;
      } else bot(db, c, `Sin problema 🙂 Si cambia algo, dime tu presupuesto y te enseño opciones.`);
    } else if (paso === 'propuesto') {
      const preguntaPrecio = /\b(cuanto|precio|cuesta|vale|sale)\b/.test(t);
      if (payload === 'ver_otro' || (/\b(otro|otra|siguiente)\b/.test(t) && !t.includes('dia'))) {
        const ids = c.datos.ofrecidos || [];
        if (ids.length < 2) { c.datos.solo = (c.datos.solo || 0) + 1; bot(db, c, c.datos.solo > 1 ? 'Es lo único que tengo cerca de ese presupuesto 😅 ¿Te agendo la visita?' : `Por ahora es lo más cercano que tengo 🙂 Si quieres, te agendo una visita con ${ASESOR} y te cuenta qué va a entrar.`, {botones: B_VISITA, ids: IDS_VISITA}); return c.actualizado = new Date().toISOString(); }
        const idx = ((c.datos.idx || 0) + 1) % Math.max(ids.length, 1);
        const inm = ids.length ? inmueble(ids[idx]) : null;
        if (inm) {
          c.inmueble = inm.id; c.datos = {...c.datos, idx}; sube(c);
          bot(db, c, variante(c, ['Vale, mira este 👇', 'Te enseño otro 👇']), {tarjetas: [tarjeta(inm)]});
          bot(db, c, `${inm.titulo}, ${inm.precio_txt}. ¿Te agendo una visita?`, {botones: B_VISITA, ids: IDS_VISITA});
        }
      } else if (payload === 'si_agendar' || (/\b(si|vale|ok|agenda|agendar|agendame|visita|visitar|verlo|ver|claro|perfecto|quiero|me gusta|me encanta)\b/.test(t) && !nueva)) ofrecerHuecos(db, c, bl);
      else if (nueva) {   // cambia presupuesto, zona o tipo: se vuelve a buscar
        c.datos.pidio = 1; cualificar(db, c, texto, false, true);
      } else if (preguntaPrecio) {
        const inm = inmueble(c.inmueble);
        bot(db, c, `${inm ? inm.titulo + ' sale por ' + inm.precio_txt : 'Cada uno tiene su precio, lo ves en la tarjeta'}. ${ASESOR} te lo detalla en la visita 🙂 ¿Te agendo?`, {botones: B_VISITA, ids: IDS_VISITA});
      } else if (/\b(no|ninguno|ninguna|nada|caro|muy caro)\b/.test(t)) {
        bot(db, c, 'Sin problema 🙂 Dime qué cambiarías: el presupuesto, la zona o el tipo de vivienda, y busco otra vez.', {botones: ['Ver otro'], ids: ['ver_otro']});
      } else if (gracias) bot(db, c, '¡De nada! 😊 Cuando quieras te agendo la visita.', {botones: B_VISITA, ids: IDS_VISITA});
      else {
        c.datos.fb = (c.datos.fb || 0) + 1;
        bot(db, c, c.datos.fb > 1 ? `Si prefieres, se lo paso a ${ASESOR} y te escribe él 🙂 O dime si quieres que te agende una visita.` : 'No sé si te he entendido 😅 ¿Quieres que te agende una visita o prefieres ver otro?', {botones: B_VISITA, ids: IDS_VISITA});
      }
    } else if (paso === 'hueco') {
      const dow = DIA_NOM.findIndex(d => new RegExp('\\b' + d + '\\b').test(t));
      if (payload === 'otro_dia' || /\b(otro dia|otra semana|ninguno|ninguna|ninguna de las dos|no puedo|otro horario)\b/.test(t)) {
        const hs = (c.datos.huecos || [new Date().toISOString()]).map(h => new Date(h));
        ofrecerHuecos(db, c, bl, new Date(Math.max(...hs)), 'Sin problema 🙂');
      } else if (/\b(donde|direccion|ubicacion)\b/.test(t)) {
        bot(db, c, `Te mando el pin exacto en cuanto confirmemos hora 📍 Entonces, ¿cuál te va mejor?`, botonesHuecos((c.datos.huecos || []).map(x => new Date(x))));
      } else {
        let h = huecoDeTexto(c, texto, payload);
        if (!h && dow >= 0 && ofrecerDia(db, c, bl, dow)) { /* ofrecido el día pedido */ }
        else if (h && ocupado(bl, h)) { bot(db, c, 'Esa hora se acaba de ocupar 🙏 Te propongo otras:'); ofrecerHuecos(db, c, bl); }
        else if (h) agendar(db, c, h);
        else {
          c.datos.fb = (c.datos.fb || 0) + 1;
          const hs = (c.datos.huecos || []).map(x => new Date(x));
          bot(db, c, c.datos.fb > 1 ? 'Si no te encajan, dime qué día te va bien y lo miro 🙂' : 'Dime cuál de las dos te va mejor 🙂', botonesHuecos(hs));
        }
      }
    } else if (paso === 'agendado') {
      const v = visitaDe();
      if (payload === 'reagendar' || payload === 'cambiar' || /\b(reagendar|cambi\w*|mover\w*|no puedo|cancel\w*|otra hora|otro dia)\b/.test(t)) {
        if (v) v.estado = 'cancelada';
        c.tramo = 'cualificado';
        ofrecerHuecos(db, c, bloques(db, est), null, 'Sin problema 🙂');
      } else if (DIA_NOM.some(d => new RegExp('\b' + d + '\b').test(t)) && ofrecerDia(db, c, bloques(db, est), DIA_NOM.findIndex(d => new RegExp('\b' + d + '\b').test(t)))) {
        /* quiere otro día: se le ofrecen huecos de ese día */
      } else if (payload === 'maps' || /\b(maps|ubicacion|donde|direccion|llegar)\b/.test(t)) {
        const inm = (v && CARTERA.find(i => i.titulo === v.inmueble)) || inmueble(c.inmueble);
        bot(db, c, `📍 ${inm ? inm.titulo : 'El inmueble'}` + (inm && inm.zona ? `, ${inm.zona}` : '') + `. ${ASESOR} te manda el pin exacto antes de la visita.`);
      } else if (payload === 'voy' || t.startsWith('voy') || t.includes('alli estare') || t.includes('confirmo')) {
        if (v) v.confirmada = true;
        bot(db, c, `¡Perfecto! ${ASESOR} te espera 🙌`);
        if (v) c.siguiente = `Visita ${huecoTxt(new Date(v.inicio))} confirmada`;
      } else if (/\b(cuando|hora|que dia|a que hora)\b/.test(t) && v) {
        bot(db, c, `Tu visita es ${huecoTxt(new Date(v.inicio))} 🏡`);
      } else if (gracias) {
        bot(db, c, variante(c, ['¡A ti! Nos vemos ahí 😊', '¡Genial! Nos vemos en la visita 😊']));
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
      return {id: c.id, nombre: c.nombre, inicial: (c.nombre[0] || '?').toUpperCase(), tel: '', tramo: c.tramo, tramo_txt: TRAMOS[c.tramo],
        busca: c.busca, presupuesto: c.presupuesto, zona: c.zona || '', perfil: [c.busca, c.zona || '', c.presupuesto ? `hasta ${eur(c.presupuesto)}` : ''].filter(Boolean).join(' · '),
        inmueble: (inmueble(c.inmueble) || {}).titulo || '', quien: c.quien, siguiente: c.siguiente, muestra: true, origen: 'Cliente', pausado: !!c.pausado,
        visita: v ? huecoTxt(new Date(v.inicio)) : '', visita_iso: v ? v.inicio : '', confirmada: !!(v && v.confirmada),
        ultimo: ult ? ult.texto.slice(0, 70) : '', ultimo_hora: ult ? ult.hora : '', nuevo: false, actualizado: c.actualizado};
    }).reverse();
    const visitasEj = (est.visitas || []).map(v => ({...v, inicio: desplaza(v.inicio, dd).toISOString()})).filter(v => enVentana(new Date(v.inicio)));
    const visitasP = db.visitas.filter(v => v.estado === 'agendada' && enVentana(new Date(v.inicio)))
      .map(v => ({id: v.id, contacto: v.contacto, nombre: (db.contactos.find(c => c.id === v.contacto) || {}).nombre || '', inmueble: v.inmueble, inicio: v.inicio, min: v.min, quien: ASESOR, confirmada: v.confirmada, muestra: true}));
    const ocupados = (est.ocupados || []).map(o => ({...o, inicio: desplaza(o.inicio, dd).toISOString()})).filter(o => enVentana(new Date(o.inicio)));
    const prox = db.visitas.filter(v => v.estado === 'agendada' && new Date(v.inicio) >= ahora && new Date(v.inicio) < desplaza(ahora, 7));
    const k = est.kpi || {};
    const ultV = db.visitas.filter(v => v.estado === 'agendada').slice(-1)[0];
    const semanaIni = d => { const x = dia0(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const todos = contactos.concat(est.contactos || []);
    return {lunes: iso(lunes), hoy: iso(ahora), contactos: todos, visitas: visitasEj.concat(visitasP), ocupados,
      kpi: {leads_hoy: (k.leads_hoy || 0), visitas_7d: (k.visitas_7d || 0) + prox.length, confirmadas: (k.confirmadas || 0) + prox.filter(v => v.confirmada).length, total: todos.length},
      salto: ultV ? Math.round((lunesDe(0) - semanaIni(new Date(ultV.inicio))) / -6048e5) : undefined, salto_id: ultV ? ultV.id + ultV.inicio : null, visita_nueva: ultV ? ultV.id : null,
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
