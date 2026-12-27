const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const VIDEO=new URLSearchParams(location.search).has('v'),CALMA=!VIDEO&&matchMedia('(prefers-reduced-motion:reduce)').matches;
if(VIDEO)document.documentElement.classList.add('video');if(CALMA)document.documentElement.classList.add('tranquilo');
const cl=v=>Math.max(0,Math.min(1,v)),sm=v=>{v=cl(v);return v*v*(3-2*v)},out=v=>1-Math.pow(1-cl(v),3),ent=v=>v*v*v;

/* ---------- escenas: cada una se parte en dos por el filo ---------- */
const PASO=1.25,capas=$$('.capa').map((el,i)=>{
  const b=document.createElement('div');b.className='mitad';b.append(...el.childNodes);el.append(b);
  const a=b.cloneNode(true);a.setAttribute('aria-hidden','true');a.inert=true;a.style.visibility='hidden';el.append(a);
  const[p,q]=el.dataset.corte.split(',').map(Number);el.style.zIndex=5-i;
  return{el,a,b,p,q,ca:`polygon(0 0,100% 0,100% ${q}%,0 ${p}%)`,cb:`polygon(0 ${p}%,100% ${q}%,100% 100%,0 100%)`,fotos:[...el.querySelectorAll('.foto')],luces:[...el.querySelectorAll('.luz')]}});
const filo=$('.filo'),puesto=$('#puesto'),cierre=$('#cierre'),fijo=$('.fijo');
function parte(c,k,w,h){// k: 0 entera, 1 fuera
  const on=k>0&&k<1;c.el.style.visibility=k>=1?'hidden':'visible';c.a.style.visibility=on?'visible':'hidden';
  if(!on){c.b.style.clipPath='none';c.b.style.transform='none';return}
  const s=ent(cl((k-.22)/.78)),r=(c.p<c.q?1:-1);
  c.a.style.clipPath=c.ca;c.b.style.clipPath=c.cb;
  c.a.style.transform=`translate(${-r*s*16}%,${-s*78}%) rotate(${-r*s*7}deg)`;c.b.style.transform=`translate(${r*s*16}%,${s*78}%) rotate(${r*s*5}deg)`;
  // el filo recorre el corte y se apaga al abrirse
  const y1=h*c.p/100,y2=h*c.q/100,ang=Math.atan2(y2-y1,w),paso=cl(k/.24);
  filo.style.visibility='visible';filo.style.top=(y1-Math.tan(ang)*w*.1)+'px';filo.style.transform=`rotate(${ang}rad) scaleX(${paso})`;filo.style.opacity=1-cl((k-.3)/.25)}
function luz(L,F,t){const x=50-66*Math.sin(t*.62+.35);// un foco duro que cruza la pared
  for(const l of L)l.style.setProperty('--lx',x.toFixed(2)+'%');
  for(const f of F)f.style.transform=`scale(${(1.075+.045*Math.sin(t*.5)).toFixed(4)}) translate(${(1.1*Math.sin(t*.37)).toFixed(3)}%,0)`}
function escena(t){
  const y=scrollY,w=innerWidth,h=fijo.clientHeight;
  if(y<puesto.offsetHeight){const p=y/(h*PASO);filo.style.visibility='hidden';
    capas.forEach((c,i)=>{let k=i<3?cl((p-i-.38)/.62):0;if(!i&&!VIDEO&&!CALMA&&t<1.15&&p<.3)k=Math.max(k,.85*Math.pow(1-t/1.15,2));
      const tapada=p<i-.62;if(tapada){c.el.style.visibility=c.a.style.visibility='hidden';return}parte(c,k,w,h);
      if(i&&k<1){const z=CALMA?1:1.16-.10*cl((p-i+.62)/1.4),d=CALMA?0:1.1*Math.sin(t*.55+i);for(const f of c.fotos)f.style.transform=`scale(${z.toFixed(4)}) translate(${d.toFixed(3)}%,0)`}});
    if(p<1&&!CALMA)luz(capas[0].luces,capas[0].fotos,t);pelo(t,p)}
  if(y+h>cierre.offsetTop&&!CALMA)luz($$('#cierre .luz'),$$('#cierre .foto'),t)}

/* ---------- pelo recién cortado que cae por la luz ---------- */
const cv=$('#pelo'),x2=cv.getContext('2d');let cw=0,ch=0;
const az=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
function mide(){const k=Math.min(devicePixelRatio||1,2);cw=cv.clientWidth;ch=cv.clientHeight;cv.width=cw*k;cv.height=ch*k;x2.setTransform(k,0,0,k,0,0)}
addEventListener('resize',mide);mide();
function pelo(t,p){x2.clearRect(0,0,cw,ch);if(CALMA)return;const a=1-sm((p-1.35)/.4);if(a<=0)return;x2.lineCap='round';
  for(let i=0;i<46;i++){const v=.05+.10*az(i),y=((az(i+50)+t*v+p*.5)%1)*1.1-.05,g=az(i+9),X=(az(i+20)+.03*Math.sin(t*(.6+g)+i))*cw,Y=y*ch,l=(5+13*az(i+31))*(cw>800?1.5:1),r=t*(.5+g)*(i%2?1:-1)+i;
    x2.strokeStyle=`rgba(214,240,228,${(a*(.16+.42*az(i+77))).toFixed(3)})`;x2.lineWidth=.7+g*1.1;x2.beginPath();x2.moveTo(X-Math.cos(r)*l/2,Y-Math.sin(r)*l/2);x2.quadraticCurveTo(X+3*Math.sin(r),Y-3*Math.cos(r),X+Math.cos(r)*l/2,Y+Math.sin(r)*l/2);x2.stroke()}}

/* ---------- la hora: tres toques, no sale nada de aquí ---------- */
const SER={corte:['Corte',30],barba:['Barba',20],completo:['Arreglo completo',50]};
const DN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const DIAS=[14,15,16,19,20,21,22,23].map(d=>({d,n:DN[new Date(2027,0,d).getDay()]}));
const HORAS={sábado:['10:00','11:00','12:00','13:00'],otro:['10:00','11:30','17:00','18:30','19:30']};
const est={t:null,d:null,h:null,marca:null};let hechas=[],ultima=null;
const nom=d=>DIAS.find(x=>x.d==d).n,diaTxt=d=>`${nom(d)} ${d} de enero`;
const horasDe=d=>(d==14?['17:00','19:00']:HORAS[nom(d)]||HORAS.otro).filter(h=>!hechas.some(o=>o.d==d&&o.h==h));
function pintaCita(){const e=est,c=$('.caja'),fin=e.t&&e.d&&e.h&&!e.marca,paso=e.marca?e.marca[0]:!e.t?'t':!e.d?'d':'h';
  const m=(k,v,f)=>v?`<button data-vuelve="${k}" aria-label="Cambiar: ${v}">${v}</button>`:`<span${paso==k&&!fin?' class="aqui"':''}>${f}</span>`;
  const op=(k,v,h,cls='')=>`<button class="op ${cls}${e.marca==k+v?' si':''}" data-k="${k}" data-v="${v}">${h}</button>`,g=s=>`<span class="gordo">${s}</span>`;
  const miga=`<div class="miga">${m('t',e.t&&(e.t=='completo'?'Completo':SER[e.t][0]),'Qué')}${m('d',e.d&&`${nom(e.d).slice(0,3)} ${e.d}`,'Día')}${m('h',e.h,'Hora')}</div>`;
  if(fin){c.innerHTML=miga+`<h2 tabindex="-1">Hora<br>reservada</h2><div class="fin"><div class="bono"><img src="img/brocha.jpg" alt="Brocha de afeitar con espuma" width="1000" height="1282"><p><span class="gordo">${e.h}</span>${SER[e.t][0]}<br>${diaTxt(e.d)[0].toUpperCase()+diaTxt(e.d).slice(1)}</p></div><button class="btn" data-panel>Así le llega al barbero</button><button class="otra" data-otra>Pedir otra hora</button></div>`;return}
  if(paso=='t')c.innerHTML=miga+'<h2 tabindex="-1">¿Qué te<br>haces?</h2><div class="ops">'+Object.keys(SER).map(k=>op('t',k,`<img src="img/${k}.jpg" alt="" width="1900" height="1188">${g(SER[k][0])}<small>${SER[k][1]} min</small>`,'ser')).join('')+'</div>';
  else if(paso=='d')c.innerHTML=miga+'<h2 tabindex="-1">¿Qué día<br>de enero?</h2><div class="ops dias">'+DIAS.filter(x=>horasDe(x.d).length).map(x=>op('d',x.d,`<small>${x.d==14?'hoy, jue':x.n.slice(0,3)}</small>${g(x.d)}`)).join('')+'</div>';
  else c.innerHTML=miga+'<h2 tabindex="-1">¿A qué<br>hora?</h2><div class="ops horas">'+horasDe(e.d).map(h=>op('h',h,g(h))).join('')+'</div>'}
const limpia=()=>{est.t=est.d=est.h=est.marca=null};
function elige(k,v){if(est.marca)return;est.marca=k+v;pintaCita();
  setTimeout(()=>{est.marca=null;est[k]=k=='d'?+v:v;if(est.t&&est.d&&est.h){ultima={t:SER[est.t][0],d:est.d,h:est.h};hechas.push(ultima)}pintaCita();$('.caja h2').focus({preventScroll:true})},CALMA?0:260)}
let cortando=false;
function tajo(f){if(CALMA)return f();if(cortando)return;cortando=true;const j=$('#tajo');j.classList.add('ya');setTimeout(f,390);setTimeout(()=>{j.classList.remove('ya');cortando=false},860)}
const irACita=()=>tajo(()=>scrollTo({top:$('#cita').offsetTop,behavior:'instant'}));
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const s=b.dataset;
  if(s.k)elige(s.k,s.v);
  else if(s.vuelve&&!est.marca){if(est.h&&ultima)hechas=hechas.filter(o=>o!=ultima),ultima=null;est.h=null;if(s.vuelve!='h')est.d=null;if(s.vuelve=='t')est.t=null;pintaCita()}
  else if(s.pide){limpia();est.t=s.pide;pintaCita();irACita()}
  else if('cita'in s){if(est.h)limpia();pintaCita();irACita()}
  else if('otra'in s){limpia();pintaCita()}
  else if('panel'in s||b.id=='ver')tajo(abre);
  else if(b.id=='salir')tajo(cierra);
  else if(b.id=='falla')acabado?empieza():falla();
  else if(b.classList.contains('logo')){e.preventDefault();tajo(()=>scrollTo({top:0,behavior:'instant'}))}});
pintaCita();

/* ---------- la vista del barbero: su sillón, ahora y después ---------- */
let crono=[],acabado=false,corriendo=false,foco=null;
const sig=$('.sig'),bot=$('#falla');
function pintaResto(){const l=[['17:00'],['18:00','Toni','Arreglo completo'],['19:00']];
  $('#d-resto').innerHTML=l.map(([h,n,q])=>{const m=hechas.find(o=>o.d==14&&o.h==h);return m?`<li class="nuevo"><time>${h}</time><span><b>Tú</b>, ${m.t.toLowerCase()}. Acaba de entrar.</span></li>`:n?`<li><time>${h}</time><span><b>${n}</b>, ${q.toLowerCase()}</span></li>`:`<li class="libre"><time>${h}</time>Libre</li>`}).join('')
    +hechas.filter(o=>o.d!=14).map(o=>`<li class="nuevo"><time>${o.h}</time><span><b>Tú</b>, ${o.t.toLowerCase()}. ${diaTxt(o.d)[0].toUpperCase()+diaTxt(o.d).slice(1)}.</span></li>`).join('');
  $('#d-nueva').textContent=ultima?`Hora nueva: ${ultima.t.toLowerCase()}, ${ultima.d==14?'hoy':nom(ultima.d)+' '+ultima.d} a las ${ultima.h}.`:''}
function empieza(){crono.forEach(clearTimeout);crono=[];acabado=corriendo=false;sig.className='sig';
  const r=`<h3>Después</h3><div class="fila"><span class="gordo">Rubén</span><p>16:30<br>Barba, 20 min</p></div><div class="turno">Esperan por si hay hueco<ul class="espera"><li>Óscar</li><li>Dani</li><li>Marc</li></ul></div>`;
  sig.innerHTML=`<div class="ficha f-hueco" aria-hidden="true"></div><div class="ficha f-ruben a" aria-hidden="true">${r}</div><div class="ficha f-ruben b">${r}</div><div class="ficha f-oscar" aria-hidden="true"></div>`;
  bot.disabled=false;bot.textContent='¿Y si Rubén no viene?';pintaResto()}
function falla(){if(corriendo)return;corriendo=true;bot.disabled=true;bot.textContent='Tú sigue con Iván';
  $('#dueno').scrollTo({top:0,behavior:CALMA?'auto':'smooth'});
  const pon=(ms,f)=>crono.push(setTimeout(f,CALMA?0:ms)),H=sig.querySelector('.f-hueco'),R=[...sig.querySelectorAll('.f-ruben')],O=sig.querySelector('.f-oscar');
  R.forEach(r=>{r.querySelector('.turno').remove();r.insertAdjacentHTML('beforeend','<p class="bu el"><b>Rubén:</b> No llego, me ha salido un lío. Lo siento.</p>')});
  pon(1700,()=>{H.removeAttribute('aria-hidden');H.innerHTML='<h3>Se queda libre</h3><div class="fila"><span class="gordo">16:30</span><p>20 min<br>en blanco</p></div><ul class="espera"><li>Óscar</li><li>Dani</li><li>Marc</li></ul>';sig.classList.add('cortada')});
  pon(3300,()=>{H.querySelector('li').classList.add('va');H.querySelector('h3').textContent='Se ofrece solo, al primero de la lista de espera';H.insertAdjacentHTML('beforeend','<p class="bu tu">Óscar, hoy a las 16:30 se ha quedado libre para la barba. ¿La quieres?</p>')});
  pon(5500,()=>H.insertAdjacentHTML('beforeend','<p class="bu el"><b>Óscar:</b> ¡Mía! Bajo ya.</p>'));
  pon(7300,()=>{O.removeAttribute('aria-hidden');O.innerHTML='<h3>Después</h3><div class="fila"><span class="gordo">Óscar</span><p>16:30<br>Barba, 20 min</p></div><p class="final"><b>Hueco ocupado.</b>Y tú no has soltado la máquina.</p>';sig.classList.add('llena');acabado=true;corriendo=false;bot.disabled=false;bot.textContent='Volver a empezar'})}
function abre(){foco=document.activeElement;empieza();$('#dueno').hidden=false;$('#dueno').scrollTop=0;document.body.classList.add('quieto');$('#salir').focus({preventScroll:true})}
function cierra(){empieza();$('#dueno').hidden=true;document.body.classList.remove('quieto');foco&&foco.isConnected&&foco.focus({preventScroll:true})}
addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('#dueno').hidden)cierra()});

/* ---------- marcha ---------- */
if(VIDEO){
  const dedo=$('#dedo');let firma='';
  window.pon=t=>{const h=innerHeight,P=h*PASO,c=$('#cita').offsetTop;
    // al volver a la portada el reloj coincide con el del primer fotograma
    const tp=t>=20?t-23:t;
    const K=[[0,0],[10.55,0],[11.25,P],[12.45,P*1.2],[13.05,P*2],[14.15,P*2.2],[14.75,P*3],[15.75,P*3.2],[16.25,c],[19.95,c],[20,0],[99,0]];
    let i=0;while(t>=K[i+1][0])i++;const[a,ya]=K[i],[b,yb]=K[i+1],k=(t-a)/(b-a);
    scrollTo(0,ya+(yb-ya)*(b-a<.8?sm(k):k));
    const T=[[16.95,'d',16],[18.25,'h','11:00']];limpia();est.t='corte';
    for(const[s,q,v]of T){if(t>=s+.22)est[q]=v;else if(t>=s)est.marca=q+v}
    const f=JSON.stringify(est);if(f!=firma){pintaCita();firma=f}
    dedo.hidden=t<16.3||t>18.75;
    if(!dedo.hidden){const s=T.find(x=>t<x[0]+.22)||T[1],b=document.querySelector(`[data-k="${s[1]}"][data-v="${s[2]}"]`);
      if(b){const r=b.getBoundingClientRect(),n=T.indexOf(s),o=n?dedo._p0||[innerWidth*.6,h*.6]:[innerWidth*.9,h*.95],q=out((t-s[0]+.6)/.52),X=r.left+r.width*.7,Y=r.top+r.height*.86;if(!n)dedo._p0=[X,Y];
        dedo.style.left=o[0]+(X-o[0])*q+'px';dedo.style.top=o[1]+(Y-o[1])*q+'px'}
      dedo.style.transform=`scale(${T.some(x=>t>=x[0]-.05&&t<x[0]+.2)?.7:1})`}
    escena(tp)};
}else{const bucle=()=>{if($('#dueno').hidden)escena(performance.now()/1000-ini);requestAnimationFrame(bucle)};const ini=performance.now()/1000;bucle()}
