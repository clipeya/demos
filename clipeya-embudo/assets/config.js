// config.js · embudo de Clipeya · ÚNICO sitio con los enlaces y los huecos que solo puede rellenar Gerard.
window.CFG = {
  WA: '34600235411',
  // CRM: URL del endpoint que recibe cada paso (POST /api/embudo del CRM). Vacío = vista previa: los pasos se guardan solo en este navegador.
  // Cuando Gerard despliegue el CRM, aquí va 'https://<dominio del CRM>/api/embudo' y nada más cambia.
  CRM: '',
  // Agenda: si Gerard crea su cuenta gratis en Cal.com (o similar) y pone aquí el enlace del evento «Meet 15 min», la agenda lo usa.
  // Vacío = el visitante elige dos franjas y Clipeya le confirma una por WhatsApp.
  CAL: '',
  // HUECOS DE STRIPE (F-92): enlaces de pago que NO existen todavía. Los crea Gerard en su cuenta de Stripe; se pegan aquí.
  STRIPE: { pequeno: '', alto: '' },
  // Precios: los mismos de COORDINACION/TARIFAS/TARIFAS.json (los comprueba HERRAMIENTAS/precios_check.py). Importes sin IVA.
  PROD: {
    pequeno: { nombre: 'Sistema de atención', para: 'Negocio pequeño', instalacion: 868, mes: 287, meses: 3, extra: '',
      incluye: ['Asistente de WhatsApp que contesta al momento y propone cita', 'Instagram conectado para que cada comentario acabe en conversación', 'CRM y panel con cada contacto, su estado y tus cifras', 'Una reunión al mes para mirar las cifras y ajustar'] },
    alto: { nombre: 'Sistema de captación', para: 'Servicios de ticket alto', instalacion: 1388, mes: 477, meses: 3, extra: 'Los anuncios se cobran con el 15 % de las ventas que traiga el sistema, medidas en el panel. La inversión en anuncios la pagas tú, directamente a Meta.',
      incluye: ['Página de captación con registro', 'Vídeo de venta o clase', 'Asistente de WhatsApp que contesta y da cita', 'CRM y panel con las cifras de cada paso', 'Anuncios de Instagram y Facebook'] },
  },
};
