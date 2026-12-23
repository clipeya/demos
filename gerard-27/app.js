/* app.js · 23-dic-2026 · la cara de luces de la capucha, el montaje en directo y las listas. Sin librerías. */
(function(){'use strict';
var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var CALMA=matchMedia('(prefers-reduced-motion:reduce)').matches,WA='https://wa.me/34623581270?text=';
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}

/* ---------- cara de luces: 21 x 17 puntos ---------- */
var W=21,H=17,D={
chat:['.############.','##############','##############','##..##..##..##','##..##..##..##','##############','##############','.############.','...###........','..##..........'],
cal:['..##....##..','############','############','#..........#','#.##.##.##.#','#..........#','#.##.##....#','#..........#','############'],
web:['##############','#.#.#........#','##############','#............#','#.######.....#','#.######.....#','#............#','#.##.........#','##############'],
num:['...........##','...........##','.......##..##','.......##..##','...##..##..##','...##..##..##','##.##..##..##','##.##..##..##'],
cod:['...#......#...','..##......##..','.##...##...##.','##....##....##','##...##.....##','.##..##....##.','..##......##..','...#......#...'],
tie:['....####....','...#....#...','...#....#...','############','############','############','############','############','.##########.'],
play:['###.......','#####.....','#######...','#########.','##########','#########.','#######...','#####.....','###.......'],
caja:['############','############','............','.##########.','.####..####.','.##########.','.##########.','.##########.'],
gente:['...##....##...','..####..####..','..####..####..','...##....##...','..............','.#####..#####.','######..######','######..######'],
lista:['##.##########','##.##########','.............','##.##########','##.##########','.............','##.##########','##.##########'],
rayo:['......###','.....###.','....###..','...######','..######.','....###..','...###...','..###....','..#......'],
ok:['..........##','.........###','........###.','##.....###..','###...###...','.###.###....','..#####.....','...###......']};
var caras=[],raton={x:0,y:0,t:0};
function Cara(c){this.c=c;this.g=c.getContext('2d');this.v=new Float32Array(W*H);this.o=new Float32Array(W*H);this.r=new Float32Array(W*H);for(var i=0;i<W*H;i++)this.r[i]=Math.random();this.que='';this.par=0;this.sig=2+Math.random()*3;this.dx=this.dy=0;this.ve=true;caras.push(this);
  var y=this;new IntersectionObserver(function(e){y.ve=e[0].isIntersecting}).observe(c)}
Cara.prototype.meta=function(t){var o=this.o,i,x,y,d=D[this.que];o.fill(0);
  if(d){var X=Math.round((W-d[0].length)/2),Y=Math.round((H-d.length)/2);for(y=0;y<d.length;y++)for(x=0;x<d[y].length;x++)if(d[y][x]==='#')o[(Y+y)*W+X+x]=1;return}
  if(t>this.sig){this.par=t+.13;this.sig=t+2.4+Math.random()*3.5}
  var b=this.c.getBoundingClientRect(),q=t-raton.t<3||matchMedia('(hover:hover)').matches&&raton.t;
  var tx=q?Math.max(-3,Math.min(3,(raton.x-b.left-b.width/2)/130)):Math.sin(t*.7)*2.2,ty=q?Math.max(-3,Math.min(3,(raton.y-b.top-b.height/2)/110)):Math.sin(t*.43)*1.2;
  this.dx+=(tx-this.dx)*.14;this.dy+=(ty-this.dy)*.14;var X=Math.round(this.dx),Y=Math.round(this.dy),c=t<this.par;
  [4,13].forEach(function(ox){for(y=0;y<6;y++)for(x=0;x<4;x++){if(c&&y!==3)continue;if(!c&&(y===0||y===5)&&(x===0||x===3))continue;var px=ox+x+X,py=5+y+Y;if(px>=0&&px<W&&py>=0&&py<H)o[py*W+px]=1}})};
Cara.prototype.pinta=function(t){if(!this.ve)return;this.meta(t);var g=this.g,p=14,v=this.v,k;g.clearRect(0,0,294,238);
  for(var i=0;i<W*H;i++){k=CALMA?1:.1+this.r[i]*.22;v[i]+=(this.o[i]-v[i])*k;var x=i%W,y=(i/W)|0,e=Math.hypot((x-10)/10.5,(y-8)/9);if(e>1.08)continue;var a=v[i],f=1-Math.max(0,e-.78)*2.4;
    g.globalAlpha=Math.max(0,f)*(.06+a*.94);g.fillStyle=a>.55?'#ffd3e1':'#ff5c8f';var s=2.1+a*3.1;g.beginPath();g.arc(x*p+7,y*p+7,s,0,7);g.fill();
    if(a>.4){g.globalAlpha=a*.16*Math.max(0,f);g.beginPath();g.arc(x*p+7,y*p+7,11,0,7);g.fillStyle='#ff5c8f';g.fill()}}
  g.globalAlpha=1};
$$('.led').forEach(function(c){c._cara=new Cara(c)});
addEventListener('pointermove',function(e){raton.x=e.clientX;raton.y=e.clientY;raton.t=performance.now()/1000},{passive:true});
(function vuelta(ms){caras.forEach(function(c){c.pinta(ms/1000)});requestAnimationFrame(vuelta)})(0);
var cHero=$('.figura .led')._cara,cMon=$('.m-fig .led')._cara,cFin=$('.final .led')._cara;

/* ---------- negocios ---------- */
var T={
clinica:{n:'Clínica',ej:'Clínica Alba',h:'Vuelve a morder sin pensarlo.',p:'Primera visita con revisión completa y presupuesto cerrado.',b:'Pedir mi primera visita',s:['Implantes','Ortodoncia','Urgencias'],c:['#e9f1ee','#0f3a35','#0f3a35','#fff'],q:'Hola, me duele una muela. ¿Tenéis hueco mañana?',r:'Sí. Mañana queda libre a las 10:30 y a las 17:00. ¿Cuál te va mejor?',e:'La de las 10:30',a:['Limpieza · Marta','Primera visita · Lucía','Revisión · Óscar'],k:'citas nuevas'},
pelu:{n:'Peluquería',ej:'Salón Mena',h:'Sales con ganas de foto.',p:'Corte, color y tratamientos. Elige a tu peluquera y tu hora.',b:'Reservar hora',s:['Corte','Color','Novias'],c:['#26191f','#ffe9ef','#ffc2d3','#2b0d18'],q:'Holaa, ¿me podéis hacer mechas mañana?',r:'¡Claro! Con Irene hay hueco a las 10:30. Son unas 2 horas. ¿Te la guardo?',e:'Sí porfa',a:['Corte · Nerea','Mechas · Sara','Peinado · Julia'],k:'reservas nuevas'},
inmo:{n:'Inmobiliaria',ej:'Casas del Sur',h:'Tu casa, vendida con cabeza.',p:'Te decimos por cuánto se vende de verdad en tu calle.',b:'Valorar mi piso',s:['Comprar','Vender','Alquilar'],c:['#f4f4f2','#16202b','#1f49ff','#fff'],q:'Buenas, quiero vender un piso de 80 m². ¿Cómo va?',r:'Primero lo vemos y te damos un precio con ventas reales de tu zona. ¿Mañana a las 10:30?',e:'Perfecto, a esa hora estoy',a:['Visita · C/ Mayor','Valoración · Andrés','Firma · Notaría'],k:'visitas nuevas'},
resto:{n:'Restaurante',ej:'Casa Lola',h:'Hoy hay arroz. Y mesa.',p:'Cocina de mercado. La carta cambia con lo que llega por la mañana.',b:'Reservar mesa',s:['Carta','Grupos','Para llevar'],c:['#ffd24a','#2a1400','#2a1400','#ffd24a'],q:'¿Tenéis mesa para 4 mañana al mediodía?',r:'Tenemos a las 13:30, dentro o en la terraza. ¿Alguna alergia que deba saber cocina?',e:'Terraza. Uno es celíaco',a:['2 personas · Pilar','4 terraza · sin gluten','6 personas · Nacho'],k:'reservas nuevas'},
taller:{n:'Taller',ej:'Talleres Roca',h:'Tu coche, listo cuando te decimos.',p:'Te mandamos foto de la avería y el precio antes de tocar nada.',b:'Pedir cita',s:['Revisión','Frenos','ITV'],c:['#14181d','#f3f5f7','#ff6a1f','#1a0a00'],q:'Me ha salido la luz del motor, ¿lo puedo llevar?',r:'Tráelo mañana a las 10:30 y lo leemos con la máquina. Dime la matrícula y lo dejo apuntado.',e:'4821 LKM',a:['Aceite · Seat León','Diagnosis · 4821 LKM','Frenos · Kangoo'],k:'coches nuevos'},
tienda:{n:'Tienda online',ej:'Nido',h:'Lo pides hoy y lo estrenas esta semana.',p:'Mira la talla, paga como quieras y síguelo hasta la puerta.',b:'Ver la colección',s:['Novedades','Más vendido','Regalos'],c:['#efeafc','#24124d','#24124d','#fff'],q:'Hola! ¿la chaqueta verde talla grande?',r:'Sale justa: si dudas entre dos, coge la mayor. Quedan 3 en M. ¿Te paso el enlace?',e:'Sí, la M',a:['Pedido 1041 · Vigo','Pedido 1042 · chaqueta M','Pedido 1043 · Jaén'],k:'pedidos nuevos',ag:'Para enviar'},
academia:{n:'Academia',ej:'Aula Norte',h:'Apruebas con plan, no con suerte.',p:'Grupos de ocho, simulacros cada mes y tutor que te contesta.',b:'Probar una clase',s:['Cursos','Horarios','Profesores'],c:['#0b3bd8','#fff','#fff','#0b3bd8'],q:'Hola, ¿aún puedo apuntarme al grupo de tarde?',r:'Sí, quedan 2 plazas. ¿Quieres venir a una clase de prueba mañana a las 17:30?',e:'Vale, ¿llevo algo?',a:['Tutoría · Hugo','Clase de prueba · Vera','Simulacro · grupo B'],k:'alumnos nuevos'},
otro:{n:'Otro',ej:'Tu negocio',h:'Lo que buscas, bien hecho.',p:'Cuéntanos qué necesitas y te decimos cuánto cuesta y cuándo está.',b:'Pedir presupuesto',s:['Servicios','Trabajos','Contacto'],c:['#f1efef','#1c1418','#e2316c','#fff'],q:'Hola, ¿me podéis dar precio para un trabajo?',r:'Claro. Dime qué necesitas y en qué zona, y te llamamos mañana a las 10:30. ¿Te va bien?',e:'Sí, perfecto',a:['Llamada · Raquel','Presupuesto · cliente nuevo','Entrega · Tomás'],k:'clientes nuevos'}};
var tipo='clinica',ti=[],F=$('#f'),N=$('#n'),fs=$('.tipos'),esc=$('.escena'),M=$('.montaje');
Object.keys(T).forEach(function(k,i){var l=el('label'),r=el('input');r.type='radio';r.name='t';r.value=k;r.checked=!i;r.onchange=function(){tipo=k;N.placeholder=T[k].ej;clearInterval(rueda);N.focus({preventScroll:true})};l.append(r,el('span','',T[k].n));fs.append(l)});
var ks=Object.keys(T),ix=0,rueda=CALMA?0:setInterval(function(){if(N.value||document.activeElement===N)return;ix=(ix+1)%7;tipo=ks[ix];$$('input',fs)[ix].checked=true;N.placeholder=T[tipo].ej},2600);
N.oninput=function(){clearInterval(rueda);cHero.par=performance.now()/1000+.07};

var P=[['Tu página',"web",'p-web'],['Te escriben y contesta','chat','p-chat'],['Se apunta solo','cal','p-age'],['Lo ves todo','num','p-num']];
P.forEach(function(p,i){var li=el('li'),b=el('button','',p[0]);b.type='button';b.onclick=function(){limpia();for(var j=0;j<=i;j++)paso(j,true);esc.dataset.fijo=1};li.append(b);$('.pasos').append(li)});
function limpia(){ti.forEach(clearTimeout);ti=[]}
function luego(f,ms){ti.push(setTimeout(f,CALMA?0:ms))}
function burbuja(x,yo){var b=$('.burb'),d=el('div',yo?'yo':'',x);b.append(d);return d}
function paso(i,ya){var t=T[tipo];cHero.que=P[i][1];$$('.pasos button').forEach(function(b,j){b.classList.toggle('ya',j<=i);if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  $$('.p').forEach(function(p){p.classList.toggle('ver',p.classList.contains(P[i][2]))});$('.'+P[i][2]).classList.add('on');
  if(i===1){$('.burb').textContent='';if(ya){burbuja(t.q);burbuja(t.r,1);burbuja(t.e);burbuja('Hecho, apuntado. Te aviso un día antes.',1)}else{luego(function(){burbuja(t.q)},250);luego(function(){var e=burbuja('escribiendo…',1);e.className='yo esc';luego(function(){e.remove();burbuja(t.r,1)},900)},1100);luego(function(){burbuja(t.e)},3200);luego(function(){burbuja('Hecho, apuntado. Te aviso un día antes.',1)},4000)}}
  if(i===2){var u=$('.p-age ul');u.textContent='';$('.p-age header b').textContent=t.ag||'Mañana';[['09:15',t.a[0]],['10:30','Libre'],['12:00',t.a[2]],['17:00','Libre']].forEach(function(x,j){var l=el('li',x[1]==='Libre'?'libre':'');l.append(el('b','',x[0]),el('span','',x[1]));u.append(l);if(j===1)luego(function(){l.className='nueva';l.lastChild.textContent=t.a[1]},ya?0:800)})}
  if(i===3){var c=$('.cifras');c.textContent='';[[12,t.k],[4,'contestados de noche']].forEach(function(x){var d=el('div'),n=el('span','','0');d.append(n,el('small','',x[1]));c.append(d);if(CALMA||ya)n.textContent=x[0];else for(var j=1;j<=x[0];j++)(function(j){luego(function(){n.textContent=j},j*(700/x[0]))})(j)});
    $('.p-num path').setAttribute('d','M0 70L0 58C40 56 50 40 90 44S150 52 180 30S250 26 300 8L300 70Z');luego(function(){cHero.que='ok';luego(function(){cHero.que=''},1800)},1900)}}
function monta(){var t=T[tipo],n=N.value.trim()||t.ej,s=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'')||'tunegocio';clearInterval(rueda);limpia();
  $$('.nom').forEach(function(e){e.textContent=n});$('.dir').textContent=s+'.com';$('.web h3').textContent=t.h;$('.web p').textContent=t.p;$('.w-bt').textContent=t.b;$('.w-men').textContent=t.s.join('   ');$('.w-ser').textContent='';t.s.forEach(function(x){$('.w-ser').append(el('span','',x))});
  ['--wf','--wt','--wa','--wb'].forEach(function(v,i){$('.web').style.setProperty(v,t.c[i])});
  $('#quiero').href=WA+encodeURIComponent('Hola Gerard, he montado '+n+' en tu web y quiero verlo de verdad. Te cuento:');$('#quiero').textContent=n.length<15?'Lo quiero para '+n:'Quiero el mío';
  $$('.p').forEach(function(p){p.classList.remove('on','ver')});esc.classList.add('montando');M.hidden=false;document.activeElement.blur&&document.activeElement.blur();scrollTo(0,0);cHero.que='cod';
  luego(function(){paso(0)},500);luego(function(){paso(1)},3000);luego(function(){paso(2)},8200);luego(function(){paso(3)},10800)}
F.onsubmit=function(e){e.preventDefault();monta()};
$('#otra').onclick=function(){limpia();esc.classList.remove('montando');M.hidden=true;cHero.que='';N.value='';N.focus()};

/* ---------- servicios ---------- */
var S=[['Tu web, hecha para que te escriban','Diseñada desde cero para tu negocio. Con pago, reservas o formulario, y rápida en el móvil.','web'],
['Tiendas online','Shopify montada entera: fichas, fotos, pagos, envíos y los correos que recuperan carritos.','tie'],
['WhatsApp e Instagram que contestan','Responde, pregunta lo que hace falta y deja la cita apuntada. Lo que no sabe, te lo pasa a ti.','chat'],
['Agendas que se apuntan solas','Recordatorios, huecos que se vuelven a ofrecer y avisos a clientes que hace meses que no vienen.','cal'],
['Tu propio CRM','Tus clientes, tus fases y tus avisos en un programa hecho a tu forma de trabajar.','gente'],
['Portales para tus clientes','Entran con su clave, ven cómo va lo suyo, aprueban, piden cambios y descargan sus facturas.','caja'],
['Programas a medida','Presupuestos en un minuto, generadores de contenido, calculadoras o el Excel ese que ya no puede más.','cod'],
['Paneles con tus números','Ventas, anuncios y llamadas en una pantalla, y un resumen cada mañana en el móvil.','num'],
['Tus grabaciones, en vídeos listos','Cortados, con texto y música, y un sitio para darles el visto bueno y su calendario.','play'],
['Lo repetitivo, sin tocarlo','Facturas que se archivan, datos que pasan de un programa a otro y avisos cuando algo falla.','rayo'],
['Mantenimiento y cambios','Después de entregar sigo ahí: copias, arreglos y lo que quieras añadir.','ok']];
var GR={0:'Que te encuentren y te compren',2:'Que nadie se quede esperando',4:'Que todo esté en un sitio',8:'Que no dependa de ti'};
var U=$('#lista'),act=-1;
function abre(i){if(i===act)return;act=i;$$('button',U).forEach(function(b,j){b.setAttribute('aria-expanded',j===i)});cMon.que=S[i][2]}
S.forEach(function(s,i){if(GR[i])U.append(el('li','grupo',GR[i]));var l=el('li'),b=el('button'),d=el('span');b.type='button';d.append(el('i','',s[1]));b.append(el('strong','',s[0]),d);b.onclick=function(){abre(i)};if(matchMedia('(hover:hover)').matches)b.onmouseenter=function(){abre(i)};l.append(b);U.append(l)});abre(0);
if(!matchMedia('(hover:hover)').matches){var oy=0;addEventListener('scroll',function(){if(oy)return;oy=requestAnimationFrame(function(){oy=0;var m=innerHeight*.52,b=$$('strong',U),k=-1,dm=1e9;b.forEach(function(x,i){var d=Math.abs(x.getBoundingClientRect().top-m);if(d<dm){dm=d;k=i}});if(dm<160&&Date.now()-tq>900)abre(k)})},{passive:true})}
var tq=0;U.addEventListener('click',function(){tq=Date.now()});

/* ---------- trabajos ---------- */
[['nocturna','Nocturna','Concesionario. El coche gira contigo al bajar. Proyecto de muestra.','https://clipeya.github.io/demos/concesionario-elite/'],['cobari','Cobari Solutions','Electricidad y fontanería. Recorres la casa y pides presupuesto.','https://clipeya.github.io/demos/cobari/'],['nolessia','Nolessia','Tienda online propia, con pagos y envíos funcionando.','https://nolessia.com'],['john','Jhon Fit','Entrenador personal. Una página, un mensaje y un botón.','https://clipeya.github.io/demos/jhon-fitcoach-v6/']].forEach(function(o){
  var a=el('a','obra'),v=el('video');a.href=o[3];a.target='_blank';a.rel='noopener';v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='none';v.poster='vid/'+o[0]+'.webp';v.src='vid/'+o[0]+'.mp4';a.append(v,el('h3','',o[1]),el('p','',o[2]));$('.tira').append(a);
  if(!CALMA)new IntersectionObserver(function(e){if(e[0].isIntersecting)v.play().catch(function(){});else v.pause()},{threshold:.5}).observe(v)});
[['Tu primera web con Claude Code','web'],['Un WhatsApp que contesta','responde'],['Tu CRM en ocho pasos','crm'],['Que recuerde tu negocio','memoria'],['Vender por mensaje','ventas'],['Los mensajes que uso yo','prompts']].forEach(function(g){var l=el('li'),a=el('a','',g[0]);a.href='https://arboogerard-design.github.io/regalos/'+g[1]+'/';a.target='_blank';a.rel='noopener';l.append(a);$('.guias').append(l)});

/* ---------- cierre ---------- */
$$('[data-wa]').forEach(function(a){a.href=WA+encodeURIComponent(a.dataset.wa+' ')});
$('#q').oninput=function(){cFin.que=this.value.length>3?'chat':''};
$('#g').onsubmit=function(e){e.preventDefault();var x=$('#q').value.trim();cFin.que='ok';open(WA+encodeURIComponent('Hola Gerard, esto es lo que hago a mano y ya me cansa: '+(x||'')),'_blank','noopener')};
addEventListener('scroll',function(){$('.cab').classList.toggle('baja',scrollY>40)},{passive:true});
})();
