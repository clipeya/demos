// Cerebro del recepcionista de voz. Sin red ni claves: mismas respuestas siempre.
// Datos de PRUEBA en CLINICA: se cambian aquí para cada clínica.
(function (raiz) {
  const CLINICA = {
    nombre: { es: 'la clínica dental de prueba', ca: 'la clínica dental de prova' },
    direccion: { es: 'Calle de Ejemplo, 10, en Barcelona', ca: 'Carrer d’Exemple, 10, a Barcelona' },
    horario: {
      es: 'de lunes a viernes de 9 a 20 horas. Sábados y domingos está cerrada',
      ca: 'de dilluns a divendres de 9 a 20 hores. Dissabtes i diumenges està tancada'
    },
    ortodoncista: { es: 'los martes y los jueves por la tarde', ca: 'els dimarts i els dijous a la tarda' },
    tratamientos: {
      es: 'limpiezas, empastes, endodoncias, implantes, ortodoncia y odontología infantil',
      ca: 'neteges, empastaments, endodòncies, implants, ortodòncia i odontologia infantil'
    }
  };

  const T = {
    es: {
      hola: 'Hola, soy el asistente virtual de ' + CLINICA.nombre.es + '. Ahora está cerrada, pero te puedo ayudar. ¿Qué necesitas?',
      grave: 'Esto puede ser grave. Cuelga y llama ahora al 112. No esperes a que abra la clínica.',
      horario: 'La clínica abre ' + CLINICA.horario.es + '.',
      direccion: 'Estamos en ' + CLINICA.direccion.es + '.',
      tratamientos: 'Hacemos ' + CLINICA.tratamientos.es + '.',
      ortodoncista: 'El ortodoncista viene ' + CLINICA.ortodoncista.es + '.',
      precio: 'El precio te lo da la clínica cuando te vea, yo no lo tengo. Si quieres, tomo nota y te llaman.',
      persona: 'Ahora no hay nadie en la clínica. Tomo nota y te llaman cuando abran.',
      mas: ' ¿Algo más?',
      urgente: 'Lo siento. Lo marco como urgente para que te llamen los primeros. Si te cuesta respirar o tragar, o sangras mucho, llama al 112.',
      nombre: ' ¿Cómo te llamas?',
      telefono: (n) => 'Gracias, ' + n + '. ¿A qué teléfono te llaman?',
      telefonoMal: 'No lo he cogido bien. Dime las nueve cifras, por favor.',
      confirma: (t) => 'Apunto el ' + t + '. ¿Es correcto?',
      motivo: '¿Para qué es la cita?',
      cuando: '¿Qué día y a qué hora te va mejor?',
      fin: (d) => 'Listo, ' + d.nombre + '. La solicitud queda apuntada. La clínica te llama para confirmarte la hora. ¿Algo más?',
      cita: 'Claro. Tomo nota y la clínica te confirma la hora.',
      adios: 'Gracias por llamar. ¡Que vaya bien!',
      nada: 'Perdona, no te he entendido. Te puedo decir el horario, la dirección o los tratamientos, o pedirte una cita.'
    },
    ca: {
      hola: 'Hola, soc l’assistent virtual de ' + CLINICA.nombre.ca + '. Ara està tancada, però et puc ajudar. Què necessites?',
      grave: 'Això pot ser greu. Penja i truca ara al 112. No esperis que obri la clínica.',
      horario: 'La clínica obre ' + CLINICA.horario.ca + '.',
      direccion: 'Som a ' + CLINICA.direccion.ca + '.',
      tratamientos: 'Fem ' + CLINICA.tratamientos.ca + '.',
      ortodoncista: 'L’ortodoncista ve ' + CLINICA.ortodoncista.ca + '.',
      precio: 'El preu te’l dona la clínica quan et vegi, jo no el tinc. Si vols, en prenc nota i et truquen.',
      persona: 'Ara no hi ha ningú a la clínica. En prenc nota i et truquen quan obrin.',
      mas: ' Alguna cosa més?',
      urgente: 'Ho sento. Ho marco com a urgent perquè et truquin els primers. Si et costa respirar o empassar, o sagnes molt, truca al 112.',
      nombre: ' Com et dius?',
      telefono: (n) => 'Gràcies, ' + n + '. A quin telèfon et truquen?',
      telefonoMal: 'No l’he agafat bé. Digue’m les nou xifres, si us plau.',
      confirma: (t) => 'Apunto el ' + t + '. És correcte?',
      motivo: 'Per a què és la cita?',
      cuando: 'Quin dia i a quina hora et va millor?',
      fin: (d) => 'Fet, ' + d.nombre + '. La sol·licitud queda apuntada. La clínica et truca per confirmar-te l’hora. Alguna cosa més?',
      cita: 'És clar. En prenc nota i la clínica et confirma l’hora.',
      adios: 'Gràcies per trucar. Que vagi bé!',
      nada: 'Perdona, no t’he entès. Et puc dir l’horari, l’adreça o els tractaments, o demanar-te una cita.'
    }
  };

  const limpia = (s) => ' ' + String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`]/g, "'").replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';

  const GRAVE = [
    /(no puedo|no puc|me cuesta|em costa|cuesta|costa|dificultad para|dificultat per) (mucho |molt )?(respirar|tragar|empassar)/,
    /(ahogo|ahogando|ofego|ofegant)/,
    /(sangr\w+|sagn\w+) (muchisimo|mucho|molt|moltissim|sin parar|sense parar)/,
    /(no para de|no deja de|no me para de|no em para de) (sangrar|sagnar)/,
    /(mucha sangre|molta sang)/,
    /(hincha\w+|inflad\w+|inflat|inflor|flemon|flegmo).*(cuello|coll|ojo|ull|fiebre|febre|lengua|llengua)/,
    /(fiebre|febre).*(hincha\w+|inflad\w+|inflat|flemon|flegmo)/,
    /(perdido el conocimiento|perdut el coneixement|desmay\w+|desmaiat|inconscient\w*)/
  ];
  const URGENTE = /(urgen\w+|mucho dolor|dolor fuerte|molt de mal|dolor fort|mal fort|duele mucho|fa molt mal|me duele|em fa mal|dolor de muela|mal de queixal|flemon|flegmo|infeccion|infeccio|diente roto|dent trencada|roto (un|el) diente|trencat (una|la) dent|caido (un|el) diente|caigut (una|la) dent|partido (un|el|una|la) (diente|muela)|golpe|cop a la boca|hinchad\w+|inflat|inflada|sangr\w+|sagn\w+)/;
  const DUELE = (l) => URGENTE.test(l.replace(/ no (me |em )?(duele|fa (molt )?mal|es urgente?|corre prisa)/g, ' '));
  const INT = [
    ['ortodoncista', /(ortodon\w+|brackets|alineador\w*|invisalign)/],
    ['persona', /(una persona|alguna persona|hablar con alguien|parlar amb algu|parlar amb una persona|recepcionista humana)/],
    ['precio', /(precio\w*|preu\w*|cuanto (cuesta|vale|cobr\w+)|quant (costa|val|cobr\w+)|presupuesto|pressupost)/],
    ['cita', /( cita| hora para | hora per |visita|reserv\w+|agendar|que me (vean|miren)|que em (vegin|mirin)|que me llamen|que em truquin)/],
    ['horario', /(horari\w*|a que hora|a quina hora|cuando abr\w+|quan obr\w+|abiert\w+|obert\w*|abris|obriu|cerrais|tanqueu|sabado|dissabte)/],
    ['direccion', /(direccion|adreca|donde esta\w*|on (sou|esteu|es la)|como llego|com arribo|ubicacio\w*)/],
    ['tratamientos', /(tratamiento\w*|tractament\w*|que haceis|que feu|haceis|feu |implante?s?|limpieza\w*|neteja|netegeu|empaste\w*|empastament\w*|endodon\w+|blanque\w+|blanquej\w+|ninos|nens)/]
  ];
  const SI = /^ (si|vale|correcto|correcte|exacto|exacte|eso es|aixo es|claro|es clar|d'acord|ok|perfecto|perfecte)( |$)/;
  const NO = /^ (no|incorrecto|incorrecte|esta mal|esta malament)( |$)/;
  const ADIOS = /(adios|adeu|hasta luego|fins ara|fins aviat|nada mas|res mes|eso es todo|aixo es tot|ya esta|ja esta|no gracias|no gracies)/;
  const CAT = /( vull | voldria | quin | quina | quan | amb | dilluns | dimarts | dimecres | dijous | divendres | dissabte | em | tinc | gracies | sisplau | si us plau | adreca | queixal | per a | on sou | soc | meva | meu | dic | obriu | feu | puc | hores | tarda | demana\w* )/g;
  const ESP = /( quiero | quisiera | que | cuando | con | lunes | martes | miercoles | jueves | viernes | sabado | me | tengo | gracias | por favor | direccion | muela | para | donde | soy | mi | llamo | abris | haceis | puedo | horas | tarde | pedir )/g;

  const CIF = { cero: 0, zero: 0, uno: 1, un: 1, u: 1, dos: 2, tres: 3, cuatro: 4, quatre: 4, cinco: 5, cinc: 5, seis: 6, sis: 6, siete: 7, set: 7, ocho: 8, vuit: 8, nueve: 9, nou: 9 };
  function telefono(texto) {
    const d = limpia(texto).trim().split(' ').map((p) => (p in CIF ? CIF[p] : p.replace(/\D/g, ''))).join('');
    const n = d.replace(/^(0034|34)(?=\d{9}$)/, '');
    return /^[6789]\d{8}$/.test(n) ? n.replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4') : null;
  }
  function nombre(texto) {
    const t = String(texto).trim().replace(/^(hola[, ]*)?(me llamo|mi nombre es|soy|em dic|soc (en|la|l’|l')?|el meu nom és|a nombre de)\s*/i, '')
      .replace(/[.,;!?¿¡].*$/, '').trim();
    return t.split(/\s+/).slice(0, 3).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
  }
  function idioma(texto, antes) {
    const l = limpia(texto).replace(/ /g, '  ');
    const c = (l.match(CAT) || []).length, e = (l.match(ESP) || []).length;
    return c > e ? 'ca' : e > c ? 'es' : antes;
  }

  function nueva(leng) {
    const s = { leng: leng || 'es', paso: null, acabada: false,
      datos: { nombre: '', telefono: '', motivo: '', cuando: '', prioridad: 'normal', preguntas: [], aviso112: false } };
    const di = () => T[s.leng];
    const pregunta = (q) => { if (!s.datos.preguntas.includes(q)) s.datos.preguntas.push(q); };

    function empiezaDatos(prefijo) {
      if (s.datos.nombre && s.datos.telefono) { s.paso = s.datos.motivo ? 'cuando' : 'motivo'; return prefijo + ' ' + di()[s.paso]; }
      s.paso = 'nombre';
      return prefijo + di().nombre;
    }
    function siguiente(texto) {
      if (s.acabada) return '';
      s.leng = s.paso === 'nombre' || s.paso === 'telefono' ? s.leng : idioma(texto, s.leng);
      const l = limpia(texto), d = s.datos;

      if (GRAVE.some((r) => r.test(l))) {
        d.prioridad = 'grave'; d.aviso112 = true; if (!d.motivo) d.motivo = texto.trim();
        s.paso = null; s.acabada = true;
        return di().grave;
      }
      if (s.paso === 'nombre') {
        const n = nombre(texto);
        if (n.length < 2) return di().nombre.trim();
        d.nombre = n; s.paso = 'telefono'; return di().telefono(n);
      }
      if (s.paso === 'telefono') {
        const t = telefono(texto);
        if (!t) return di().telefonoMal;
        d.telefono = t; s.paso = 'confirma'; return di().confirma(t);
      }
      if (s.paso === 'confirma') {
        const otro = telefono(texto);
        if (otro) { d.telefono = otro; return di().confirma(otro); }
        if (NO.test(l)) { d.telefono = ''; s.paso = 'telefono'; return di().telefonoMal; }
        if (!SI.test(l)) return di().confirma(d.telefono);
        s.paso = d.motivo ? 'cuando' : 'motivo'; return di()[s.paso];
      }
      if (s.paso === 'motivo') {
        d.motivo = texto.trim(); if (DUELE(l)) d.prioridad = 'urgente';
        s.paso = 'cuando'; return di().cuando;
      }
      if (s.paso === 'cuando') { d.cuando = texto.trim(); s.paso = null; return di().fin(d); }

      if (s.paso === 'ofrece') {
        s.paso = null;
        if (SI.test(l)) return empiezaDatos(di().cita);
      }
      if (DUELE(l) && d.prioridad === 'normal') {
        d.prioridad = 'urgente'; d.motivo = texto.trim(); return empiezaDatos(di().urgente);
      }
      // Una frase puede llevar varias preguntas: se contestan todas.
      const hay = INT.filter((x) => x[1].test(l)).map((x) => x[0]);
      if (hay.includes('cita')) { if (hay.includes('ortodoncista')) d.motivo = 'ortodoncia'; return empiezaDatos(di().cita); }
      if (hay.includes('persona')) return empiezaDatos(di().persona);
      const info = hay.filter((x) => !(x === 'tratamientos' && hay.includes('precio')));
      if (info.length) {
        info.forEach(pregunta);
        if (info.includes('precio')) { s.paso = 'ofrece'; return info.map((x) => di()[x]).join(' '); }
        return info.map((x) => di()[x]).join(' ') + di().mas;
      }
      if (ADIOS.test(l) || NO.test(l)) { s.acabada = true; return di().adios; }
      return di().nada;
    }
    return { saludo: () => di().hola, siguiente, estado: s };
  }

  function resumen(s) {
    const d = s.datos, L = [];
    L.push(d.prioridad === 'grave' ? 'GRAVE: se le ha dicho que llame al 112' : d.prioridad === 'urgente' ? 'URGENTE: llamar primero' : 'Llamada normal');
    if (d.nombre) L.push('Nombre: ' + d.nombre);
    if (d.telefono) L.push('Teléfono: ' + d.telefono);
    if (d.motivo) L.push('Motivo: ' + d.motivo);
    if (d.cuando) L.push('Le va bien: ' + d.cuando);
    const N = { horario: 'horario', direccion: 'dirección', tratamientos: 'tratamientos', ortodoncista: 'ortodoncista', precio: 'precio' };
    if (d.preguntas.length) L.push('Ha preguntado por: ' + d.preguntas.map((x) => N[x]).join(', '));
    L.push('Idioma: ' + (s.leng === 'ca' ? 'catalán' : 'castellano'));
    if (d.nombre && !d.telefono) L.push('Sin teléfono: colgó antes de darlo');
    return L;
  }
  const api = { nueva, resumen, telefono, CLINICA };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Cerebro = api;
})(this);
