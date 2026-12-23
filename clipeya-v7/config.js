// config.js · Clipeya · ÚNICO sitio con el número de WhatsApp y los datos legales de la web.
// WA: número con prefijo (34…) sin espacios. WA_CONFIRMADO: false hasta que el coordinador lo confirme (no se da por bueno).
// LEGAL: lo que sale en aviso-legal.html y privacidad.html. Mientras falten los datos fiscales, esas páginas lo dicen en su titular.
window.CONFIG = {
  WA: '34600235411',
  WA_CONFIRMADO: true,
  // MEET: enlace de reserva del Meet de 15 min (Cal.com, Google Calendar...). Vacío = los botones «Agendar Meet» abren WhatsApp con el texto ya escrito.
  MEET: '',
  LEGAL: {
    // HUECOS QUE SOLO PUEDE RELLENAR GERARD (quien factura): no se inventan. Se escriben aquí, nunca en un chat.
    titular: '[pendiente: nombre o razón social de quien factura]',
    nif: '[pendiente: NIF de quien factura]',
    domicilio: '[pendiente: domicilio fiscal]',
    email: '[pendiente: correo de contacto]',
    actualizado: '25 de noviembre de 2026',
  },
};
