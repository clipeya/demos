const WA='34600235411',q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=t=>t.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// cada oficio tiene su propia web: distinto dibujo, no la misma pintada
const base='*{box-sizing:border-box;margin:0}a{color:inherit;text-decoration:none}img{display:block}.w{position:absolute;inset:0;overflow:hidden;font-family:Br,sans-serif;container-type:size}ul{list-style:none;padding:0}';
const OF={
peluqueria:{f:'img/peluqueria.webp',t:'Sal con el pelo que querías',s:['Corte','Color','Peinado'],b:'Pedir hora',
 c:'.w{background:#123C2E;color:#F3EBDD}img{position:absolute;right:0;top:0;width:56%;height:100%;object-fit:cover}.n{position:absolute;left:5%;top:5%;font-weight:800;font-size:22px}h1{position:absolute;left:5%;top:17%;width:62%;font-size:13.2cqmin;line-height:.88;letter-spacing:-.05em}ul{position:absolute;left:5%;bottom:21%;font-size:21px;line-height:1.55}.b{position:absolute;left:5%;bottom:6%;background:#F2B5C4;color:#123C2E;padding:15px 24px;border-radius:99px;font-weight:800}'},
taller:{f:'img/taller.webp',t:'Tu coche, listo y sin sustos',s:['Revisión','Frenos','Neumáticos'],b:'Pedir cita',
 c:'.w{background:#FFC21A;color:#101828}img{position:absolute;left:0;bottom:0;width:100%;height:52%;object-fit:cover}.n{position:absolute;left:5%;top:5%;font-weight:800;font-size:22px}h1{position:absolute;left:5%;top:14%;width:88%;font-size:13.4cqmin;line-height:.86;letter-spacing:-.05em}ul{position:absolute;left:0;bottom:0;width:100%;display:flex;background:#101828;color:#fff;font-weight:700}li{flex:1;padding:18px 5%;font-size:18px}.b{position:absolute;right:5%;top:42%;background:#101828;color:#fff;padding:15px 24px;border-radius:6px;font-weight:800}'},
clinica:{f:'img/clinica.webp',t:'Pide cita sin llamar diez veces',s:['Limpieza','Ortodoncia','Implantes'],b:'Pedir cita',
 c:'.w{background:#E6F1F8;color:#0B3550}img{position:absolute;left:4%;top:12%;width:92%;height:44%;object-fit:cover;border-radius:26px}.n{position:absolute;left:5%;top:4%;font-weight:800;font-size:22px}h1{position:absolute;left:5%;top:59%;width:66%;font-size:9.4cqmin;line-height:.92;letter-spacing:-.045em}ul{position:absolute;right:5%;top:61%;font-size:19px;line-height:1.7;text-align:right}.b{position:absolute;left:5%;bottom:4%;background:#0B6FA4;color:#fff;padding:14px 24px;border-radius:14px;font-weight:800}'},
otro:{t:'Aquí te atienden bien',s:['Qué hacemos','Dónde estamos','Horario'],b:'Pedir cita',
 c:'.w{background:#2B3BFF;color:#fff}.n{position:absolute;left:4%;right:4%;bottom:5%;font-weight:800;font-size:19cqmin;line-height:.82;letter-spacing:-.06em;overflow-wrap:anywhere}h1{position:absolute;left:5%;top:6%;width:56%;font-size:38px;line-height:.98;letter-spacing:-.04em}ul{position:absolute;left:5%;top:33%;font-size:19px;line-height:1.7}.b{position:absolute;right:5%;top:6%;background:#D8FF3E;color:#0b1040;padding:15px 22px;border-radius:99px;font-weight:800}'},
restaurante:{f:'img/restaurante.webp',t:'Hoy cenas aquí',s:['Tapas','Arroces','Vinos'],b:'Reservar mesa',
 c:'.w{background:#1a0705;color:#fff}img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.62)}.n{position:absolute;left:0;right:0;top:5%;text-align:center;font-weight:800;font-size:24px}h1{position:absolute;left:5%;right:5%;top:27%;text-align:center;font-size:21cqmin;line-height:.84;letter-spacing:-.055em}ul{position:absolute;left:0;right:0;bottom:22%;display:flex;justify-content:center;gap:26px;font-size:21px;font-weight:700}.b{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);background:#E8482B;color:#fff;padding:16px 28px;border-radius:8px;font-weight:800;white-space:nowrap}'}};
const R=q('#ve').attachShadow({mode:'open'}),S=q('#inicio'),co=q('#co');let vez=0;
const trozos=(n,o)=>{const d=OF[o];return[['.w'+d.c.slice(2).split('}')[0]+'}',''],['<header>'+esc(n)+'</header>',`<div class="n">${esc(n)}</div>`],[`<h1>${d.t}</h1>`,`<h1>${d.t}</h1>`],...(d.f?[[`<img src="${o}.webp">`,`<img src="${d.f}" alt="">`]]:[]),...d.s.map(x=>[`<li>${x}</li>`,`<li>${x}</li>`,1]),[`<a href="#cita">${d.b}</a>`,`<span class="b">${d.b}</span>`]]};
const pinta=(o,T,k)=>{let img='',a='',li='';T.slice(0,k).forEach(t=>{if(t[2])li+=t[1];else if(t[1].startsWith('<img'))img=t[1];else a+=t[1]});return `<style>${base}${k?OF[o].c:''}.nu{animation:e .5s cubic-bezier(.2,.9,.3,1.1)}@keyframes e{from{opacity:0;translate:0 22px}}@media(prefers-reduced-motion:reduce){.nu{animation:none}}</style><div class="w">${img}${a}${li?'<ul>'+li+'</ul>':''}</div>`};
const url=n=>(n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'tu-negocio')+'.es';
const poner=(n,o)=>{const T=trozos(n,o);R.innerHTML=pinta(o,T,T.length);q('#url').textContent=url(n)};
const z=ms=>new Promise(r=>setTimeout(r,ms));
async function monta(n,o){const v=++vez,T=trozos(n,o);if(calma){poner(n,o);S.dataset.e='lista';return}
 if(OF[o].f)new Image().src=OF[o].f;S.dataset.e='monta';co.innerHTML='';R.innerHTML=pinta(o,T,0);q('#url').textContent=url(n);q('#pi').textContent='Montando '+n+'…';
 if(innerWidth<801)q('.mesa').scrollIntoView({behavior:'smooth',block:'start'});await z(450);
 for(let k=0;k<T.length;k++){const l=document.createElement('div');co.append(l);const c=T[k][0],p=Math.max(1,Math.ceil(c.length/26));for(let i=0;i<=c.length;i+=p){if(v!==vez)return;l.textContent=c.slice(0,i+p);await z(22)}
  R.innerHTML=pinta(o,T,k+1);const e=[...R.querySelectorAll('.w>*:not(ul),li')],t=T[k][1],x=t&&e.find(y=>y.outerHTML===t);if(x)x.classList.add('nu');await z(k==3?420:190)}
 await z(500);if(v!==vez)return;S.dataset.e='lista';q('#pi').innerHTML='Es una maqueta de ejemplo. El nombre no se guarda. <a href="#elige">¿Quién la termina?</a>';const i=q('#f [name=n]');if(!i.value)i.value=n}
const ofi=()=>q('#m [name=o]:checked').value,nom=()=>q('#m [name=n]').value.trim()||'Tu negocio';
q('#m').addEventListener('submit',e=>{e.preventDefault();monta(nom(),ofi())});
qa('#m [name=o]').forEach(i=>i.addEventListener('change',()=>{vez++;S.dataset.e='pide';poner(nom(),i.value)}));
q('#m [name=n]').addEventListener('input',()=>{vez++;S.dataset.e='pide';poner(nom(),ofi())});
poner('Tu negocio','peluqueria');
q('#f').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);open('https://wa.me/'+WA+'?text='+encodeURIComponent(`Hola, Gerard. Tengo ${d.get('n')}. Lo que más tiempo me quita: ${d.get('q')}.`),'_blank','noopener')});
if(!calma){const o=new IntersectionObserver(E=>E.forEach(({target:v,isIntersecting:s})=>{if(s){if(!v.src)v.src=v.dataset.s;v.play().catch(()=>{})}else v.pause()}),{threshold:.4});qa('video').forEach(v=>o.observe(v))}
