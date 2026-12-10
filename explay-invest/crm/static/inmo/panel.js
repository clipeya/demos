/* inmo/panel.js · el panel se rehace cada 2 s con /inmo/api/estado. Lo que cambia desde la última vez se ilumina:
   lead nuevo, lead que cambia de tramo y visita que cae en la agenda. */
(() => {
  const $ = s => document.querySelector(s), I = window.INMO;
  const csrf = (document.querySelector('[name=csrfmiddlewaretoken]')||{}).value;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie'];
  const H0 = 9, H1 = 20;
  let semana = 0, antes = null, firma = '', saltado = null, forzarNueva = null;

  const urlFicha = id => I.ficha.replace('/0/', `/${id}/`);
  const abrir = id => { location.href = urlFicha(id) + (I.embebido ? '?embed=1' : ''); };

  function tarjeta(c, brilla) {
    const linea2 = c.perfil || c.inmueble || c.busca || (c.ultimo ? `«${c.ultimo}»` : '');
    const linea3 = c.visita ? `<span class="tar-v ${c.confirmada ? 'ok' : ''}">📅 ${esc(c.visita)}${c.confirmada ? ' ✓' : ''}</span>`
                            : `<span class="tar-l">${esc(c.siguiente)}</span>`;
    return `<li><a class="tar ${brilla ? 'flash' : ''}" href="${urlFicha(c.id)}${I.embebido ? '?embed=1' : ''}">
      <span class="ava ${c.muestra ? 'm' : ''}">${esc(c.inicial)}</span>
      <span class="tar-c"><span class="tar-n">${esc(c.nombre)}</span><span class="tar-l">${esc(linea2)}</span>${linea3}</span></a></li>`;
  }

  function agenda(d, nuevas) {
    const cal = $('#cal');
    const lunes = new Date(d.lunes + 'T00:00'), hoy = d.hoy;
    let h = '<div></div>';
    for (let i = 0; i < 5; i++) {
      const x = new Date(lunes); x.setDate(lunes.getDate() + i);
      const iso = x.toLocaleDateString('sv');
      h += `<div class="cal-h ${iso === hoy ? 'hoy' : ''}">${DIAS[i]}<b>${x.getDate()}</b></div>`;
    }
    for (let k = H0; k < H1; k++) h += `<div class="cal-hora">${k}:00</div>` + '<div class="cal-c"></div>'.repeat(5);
    cal.innerHTML = h;
    const fin = new Date(lunes); fin.setDate(lunes.getDate() + 4);
    $('#sem-txt').textContent = `${lunes.getDate()}–${fin.getDate()} ${fin.toLocaleDateString('es', {month: 'short'})}`;
    const cab = cal.querySelector('.cal-h').offsetHeight, fila = 34, col0 = 40, ancho = (cal.clientWidth - col0) / 5;
    const pon = (inicio, min, cls, html, href) => {
      const t = new Date(inicio), dia = (t.getDay() + 6) % 7, hh = t.getHours() + t.getMinutes() / 60;
      if (dia > 4 || hh < H0 || hh >= H1) return;
      const e = document.createElement(href ? 'a' : 'div');
      e.className = 'ev ' + cls;
      if (href) e.href = href;
      e.style.cssText = `top:${cab + (hh - H0) * fila + 1}px;height:${min / 60 * fila - 2}px;left:${col0 + dia * ancho + 2}px;width:${ancho - 5}px`;
      e.innerHTML = html; cal.appendChild(e);
    };
    d.ocupados.forEach(o => pon(o.inicio, o.min, '', `<b>${esc(o.titulo)}</b>`));
    d.visitas.forEach(v => {
      const hora = new Date(v.inicio).toTimeString().slice(0, 5);
      pon(v.inicio, v.min, `visita ${v.confirmada ? 'ok' : ''} ${nuevas.has(v.id) ? 'nueva' : ''}`,
          `<b>${esc((v.nombre || 'Visita').split(' ').slice(0, 2).join(' '))}</b><small>${hora}<span class="inm"> · ${esc(v.inmueble)}</span></small>`, v.contacto ? urlFicha(v.contacto) + (I.embebido ? '?embed=1' : '') : '');
    });
  }

  function pinta(d) {
    const prev = antes || {contactos: [], visitas: []};
    const prevC = Object.fromEntries(prev.contactos.map(c => [c.id, c]));
    const prevV = new Set(prev.visitas.map(v => v.id));
    const brilla = new Set(antes ? d.contactos.filter(c => !prevC[c.id] || prevC[c.id].tramo !== c.tramo || prevC[c.id].visita !== c.visita).map(c => c.id) : []);
    const nuevas = new Set(antes ? d.visitas.filter(v => !prevV.has(v.id)).map(v => v.id) : []);

    const fl = !antes && localStorage.getItem('inmo_flash');
    if (fl) { localStorage.removeItem('inmo_flash'); forzarNueva = fl; const vv = d.visitas.find(v => v.id === fl); if (vv && vv.contacto) brilla.add(vv.contacto); }
    document.querySelectorAll('.col').forEach(col => {
      const t = col.id.slice(2), cs = d.contactos.filter(c => c.tramo === t);
      col.querySelector('.n').textContent = cs.length;
      col.querySelector('.lista').innerHTML = cs.length ? cs.map(c => tarjeta(c, brilla.has(c.id))).join('') : '<li class="vacio">—</li>';
    });
    const colores = {nuevo: 'var(--t-nuevo)', cualificado: 'var(--t-cualificado)', visita: 'var(--t-visita)', hecha: 'var(--t-hecha)', no_vino: 'var(--t-no_vino)', oferta: 'var(--t-oferta)', vendido: 'var(--t-vendido)'};
    $('#filas').innerHTML = d.contactos.map(c => `<tr class="fila ${brilla.has(c.id) ? 'flash' : ''}" data-id="${c.id}">
      <td><div class="quien"><span class="ava ${c.muestra ? 'm' : ''}">${esc(c.inicial)}</span><div>${esc(c.nombre)}${c.pausado ? ' <em class="tuyo">lo llevas tú</em>' : ''}<small>${esc(c.perfil || c.inmueble || c.busca || 'sin inmueble aún')}</small></div></div></td>
      <td><span class="pill" style="--c:${colores[c.tramo]}">${esc(c.tramo_txt)}</span></td>
      <td>${c.visita ? esc(c.visita) + (c.confirmada ? ' ✓' : '') : '—'}</td>
      <td>${esc(c.quien)}</td>
      <td>${c.visita ? `<div class="rec"><button type="button" data-r="24h" data-c="${c.id}">24 h</button><button type="button" data-r="2h" data-c="${c.id}">2 h</button></div>` : ''}</td></tr>`).join('');
    $('#sin-leads').hidden = d.contactos.length > 0;
    document.querySelectorAll('#filas tr').forEach(tr => tr.onclick = e => { if (!e.target.closest('button')) abrir(tr.dataset.id); });
    document.querySelectorAll('.rec button').forEach(b => b.onclick = () => {
      b.disabled = true;
      fetch(I.recordatorio, {method: 'POST', headers: {'X-CSRFToken': csrf}, body: new URLSearchParams({contacto: b.dataset.c, cual: b.dataset.r})})
        .then(() => { b.textContent = 'Enviado'; tick(true); });
    });
    for (const [k, v] of Object.entries(d.kpi)) {
      const el = document.querySelector(`[data-k="${k}"]`);
      if (el.textContent !== String(v)) { el.textContent = v; if (antes) { el.classList.remove('sube'); void el.offsetWidth; el.classList.add('sube'); } }
    }
    if (forzarNueva) { nuevas.add(forzarNueva); forzarNueva = null; }
    agenda(d, nuevas);
    antes = d;
  }

  function tick(forzar) {
    fetch(`${I.estado}?semana=${semana}`).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
      if (d.salto !== undefined && d.salto_id !== saltado) { saltado = d.salto_id; if (d.salto !== semana) { semana = d.salto; forzarNueva = d.visita_nueva; return tick(true); } }
      $('#vivo').classList.remove('caido');
      const f = JSON.stringify([d.ultimo_cambio, d.visitas.map(v => v.id + v.inicio + v.confirmada), d.lunes, d.contactos.length]);
      if (forzar || f !== firma) { firma = f; pinta(d); }
    }).catch(() => $('#vivo').classList.add('caido'));
  }
  $('#sem-ant').onclick = () => { semana--; antes = null; tick(true); };
  $('#sem-sig').onclick = () => { semana++; antes = null; tick(true); };
  addEventListener('resize', () => antes && agenda(antes, new Set()));
  tick(true);
  setInterval(tick, 2000);
})();
