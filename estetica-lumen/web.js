const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const VIDEO=new URLSearchParams(location.search).has('v'),CALMA=!VIDEO&&matchMedia('(prefers-reduced-motion:reduce)').matches;
const raiz=document.documentElement;if(VIDEO)raiz.classList.add('video');if(CALMA)raiz.classList.add('tranquilo');
const cl=v=>Math.max(0,Math.min(1,v)),sm=v=>{v=cl(v);return v*v*(3-2*v)},out=v=>1-Math.pow(1-cl(v),3);
let reloj=0;const ahora=()=>VIDEO?reloj:performance.now()/1000;

/* ---------- portada: cristal empañado que se limpia con el dedo ---------- */
const cristal=(()=>{
  const c=$('#vaho'),g=c.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:VIDEO});
  if(!g||CALMA){c.hidden=true;return{pinta(){},toca(){}}}
  const V='attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const F=`precision highp float;varying vec2 u;uniform sampler2D foto,vaho,mano;uniform vec2 res;uniform float t,alto,cy;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec2 cubre(vec2 q){float a=res.x/res.y;vec2 s=vec2(a/(1.5*alto),1./alto);return vec2(.5+(q.x-.5)*s.x-.03,(q.y-cy)*s.y+cy);}
  // gotas quietas que hacen de lupa
  vec3 gotas(vec2 q,float k){vec2 i=floor(q*k),f=fract(q*k)-.5;float r=h(i);vec2 o=(vec2(h(i+3.1),h(i+7.7))-.5)*.55;float R=.06+.24*r*r*r;vec2 d=(f-o)*vec2(1.,.86);float m=smoothstep(R,R*.72,length(d))*step(.45,r);return vec3(d/R*m,m);}
  void main(){
    vec2 a=vec2(res.x/res.y,1.),q=u*a;
    float m=texture2D(mano,u).r;vec2 e=vec2(.006,0.);
    vec2 borde=vec2(texture2D(mano,u+e.xy).r-texture2D(mano,u-e.xy).r,texture2D(mano,u+e.yx).r-texture2D(mano,u-e.yx).r);
    vec3 d=gotas(q,17.);vec3 d2=gotas(q+4.3,34.);d=d.z>.01?d:d2;
    float seco=1.-smoothstep(.15,.6,m);d*=mix(.35,1.,seco);
    vec2 agua=vec2(n(q*2.6+vec2(t*.22,t*.13))-.5,n(q*2.6+vec2(-t*.17,t*.2)+9.)-.5)*.030+vec2(n(q*7.+t*.35)-.5,n(q*7.-t*.3+5.)-.5)*.007;
    vec2 v=cubre(u+vec2(0.,.006*sin(t*.5)))+agua-borde*.05;
    vec3 claro=texture2D(foto,v).rgb,niebla=texture2D(vaho,v).rgb;
    float mv=n(q*1.7+vec2(t*.10,-t*.16))*.65+n(q*4.+vec2(-t*.12,-t*.25))*.35;
    niebla=niebla*(.80+.35*mv)+vec3(.03,.13,.15)*(.35+mv)+(h(floor(u*res/2.))-.5)*.022;
    vec3 col=mix(niebla,claro*1.06,smoothstep(.05,.85,m));
    if(d.z>.01){vec3 g=texture2D(foto,cubre(u)-d.xy*.16).rgb;g=g*1.05+pow(cl_(dot(d.xy,vec2(-.55,-.7))),4.)*.55;col=mix(col,g,d.z*.9);}
    float ray=n(vec2((q.x+q.y*.22)*5.+t*.12,t*.09));col+=vec3(.05,.36,.40)*pow(ray,3.)*(1.-u.y)*.75;
    float baj=smoothstep(.42,1.,u.y);col=mix(col,vec3(.006,.075,.095),baj*.86);
    gl_FragColor=vec4(col,1.);}`.replace('cl_(','max(0.,');
  const pr=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,V],[g.FRAGMENT_SHADER,F]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));g.attachShader(pr,o)}
  g.linkProgram(pr);g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(pr,0,'p');g.vertexAttribPointer(g.getAttribLocation(pr,'p'),2,g.FLOAT,false,0,0);
  const U=k=>g.getUniformLocation(pr,k),u={res:U('res'),t:U('t'),alto:U('alto'),cy:U('cy')};
  const tex=(i,k)=>{const x=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,x);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);g.uniform1i(U(k),i)};
  tex(0,'foto');tex(1,'vaho');tex(2,'mano');
  let listas=0;[window.PORTADA,window.VAHO].forEach((s,i)=>{const im=new Image;im.onload=()=>{g.activeTexture(g.TEXTURE0+i);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);listas++};im.src=s});
  const mk=document.createElement('canvas'),x=mk.getContext('2d');let pts=[],W=0,H=0,ultimo=-99;
  function mide(){const w=innerWidth,h=c.clientHeight,k=Math.min(devicePixelRatio||1,w<800?1.6:1.25);W=c.width=Math.round(w*k);H=c.height=Math.round(h*k);mk.width=256;mk.height=Math.round(256*h/w);g.viewport(0,0,W,H)}
  addEventListener('resize',mide);mide();
  const pincel=(X,Y,R,a)=>{const q=x.createRadialGradient(X,Y,0,X,Y,R);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.55,`rgba(255,255,255,${a*.8})`);q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(X-R,Y-R,2*R,2*R)};
  // pasada automática: una mano que barre el cristal
  const barrido=s=>[.12+.76*s,.40+.20*Math.sin(s*9.2)*(1-.25*s)];
  function mascara(t){const w=mk.width,h=mk.height,e=Math.max(w,h);x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,w,h);
    const alto=w/h<1;pincel(w*.5,h*(alto?.27:.36),e*(alto?.30:.34),.92);
    const ini=VIDEO?.5:1.2,ciclo=VIDEO?100:11,f=(t-ini)%ciclo;
    if(t>ini&&t-ultimo>6)for(let i=0;i<70;i++){const s=i/70,tt=s*2.4,ed=f-tt;if(ed<0)break;const a=.5*(1-sm((ed-3.5)/4.5));if(a<=0)continue;const[X,Y]=barrido(s);pincel(X*w,(alto?Y*.8:Y)*h,e*.085,a)}
    pts=pts.filter(p=>t-p[2]<9);for(const p of pts)pincel(p[0]*w,p[1]*h,e*.065,.6*(1-sm((t-p[2]-4)/5)));
    g.activeTexture(g.TEXTURE2);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,mk)}
  return{toca(X,Y){const t=ahora();ultimo=t;const y=Y/c.clientHeight,px=X/innerWidth,p=pts[pts.length-1];
      if(p&&t-p[2]<.12){const n=Math.min(8,Math.ceil(Math.hypot(px-p[0],y-p[1])/.03));for(let i=1;i<n;i++)pts.push([p[0]+(px-p[0])*i/n,p[1]+(y-p[1])*i/n,t])}
      pts.push([px,y,t]);if(pts.length>260)pts.splice(0,pts.length-260)},
    pinta(t){if(listas<2)return;mascara(t);const v=W/H<1;g.uniform2f(u.res,W,H);g.uniform1f(u.t,t);g.uniform1f(u.alto,v?.70:Math.max(1.06,W/H/1.5*1.04));g.uniform1f(u.cy,v?0:.30);g.drawArrays(g.TRIANGLES,0,3)}}
})();
addEventListener('pointermove',e=>cristal.toca(e.clientX,e.clientY),{passive:true});
addEventListener('touchmove',e=>{const q=e.touches[0];cristal.toca(q.clientX,q.clientY)},{passive:true});

/* ---------- lo que se mueve al bajar ---------- */
const capas=$$('.capa'),fT=$('#tratamientos'),fM=$('#manos'),fC=$('#cabina'),tira=$('.tira'),on=$('#cabina .on'),rot=$('.rotulo');
const avance=(s,y,vh)=>(y-s.offsetTop)/(s.offsetHeight-vh);
const ancho=(el,k)=>{const v=(62+63*k).toFixed(1)+'%';if(el._a!==v){el.style.fontStretch=v;el._a=v}};
function lamp(){const w=innerWidth,h=innerHeight,m=w/h<=1;// la lámpara en la foto recortada, con object-fit:cover
  const[iw,ih,px,py]=m?[1000,1776,.43,.51]:[1800,1125,.216,.51],e=Math.max(w/iw,h/ih);
  on.style.setProperty('--lx',(w/2+(px-.5)*iw*e)+'px');on.style.setProperty('--ly',(h/2+(py-.5)*ih*e)+'px')}
addEventListener('resize',lamp);lamp();
function escena(t){
  const y=scrollY,vh=innerHeight,cerca=s=>y+vh>s.offsetTop&&y<s.offsetTop+s.offsetHeight;
  const rc=$('#cita').getBoundingClientRect(),cb=$('#cab');cb.classList.toggle('clara',rc.top<40&&rc.bottom>40);cb.classList.toggle('menta',$('#cita').classList.contains('lista'));
  if(y<vh*1.02||y+vh>$('#cierre').offsetTop)cristal.pinta(t);
  if(cerca(fT)){const p=avance(fT,y,vh)*4;
    capas.forEach((c,i)=>{const k=i?sm((p-i+.32)/.5):1,sig=sm((p-i-.68)/.5),v=k>0&&sig<1;c.style.visibility=v?'visible':'hidden';if(!v)return;
      const m=i&&k<1?`linear-gradient(to top,#000 ${k*124-24}%,transparent ${k*124}%)`:'none';c.style.maskImage=c.style.webkitMaskImage=m;
      c.querySelector('img').style.transform=CALMA?'none':`scale(${1.16-.10*cl((p-i+.4)/1.4)}) translateY(${(1-k)*5-sig*4}%)`;
      c.querySelector('.tx').style.opacity=((i?sm((k-.62)/.38):1)*(1-sm(sig*3.4))).toFixed(3);
      ancho(c.querySelector('h2'),CALMA?1:out(i?(p-i+.18)/.62:(p+.55)/.6))})}
  if(cerca(fM)){const p=cl((y-fM.offsetTop+vh*.35)/(fM.offsetHeight-vh*.65)),l=tira.scrollWidth-innerWidth;
    tira.style.transform=`translate3d(${-l*p+(1-p)*innerWidth*.10}px,0,0)`;rot.style.transform=`translate3d(${p*innerWidth*.05}px,0,0)`;ancho(rot,CALMA?1:out(p/.22))}
  if(cerca(fC)){const p=avance(fC,y,vh);const parp=p>.12&&p<.2?.75+.25*Math.sin(p*400):1;on.style.setProperty('--r',(sm((p-.03)/.55)*1.5*(VIDEO||CALMA?1:parp)).toFixed(4));
    ancho($('#cabina h2'),CALMA?1:out((p+.1)/.5))}
}

/* ---------- la cita: tres toques, no sale nada de aquí ---------- */
const TR={facial:['Limpieza facial','60 min'],masaje:['Masaje','50 min'],unas:['Uñas','45 min'],depi:['Depilación','30 min']};
const DN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const DIAS=[14,15,16,18,19,20,21,22].map(d=>({d,n:DN[new Date(2027,0,d).getDay()]}));
const HORAS=['10:00','11:30','16:00','17:30'];
const AGENDA=[['10:00','Marta R.','Limpieza facial'],['11:30'],['13:00','Elena P.','Uñas'],['16:00'],['17:30','Rosa M.','Masaje'],['19:00']];
const agenda=AGENDA.map(a=>[...a]);let otras=[];
const est={t:null,d:null,h:null,marca:null};
const huecos=()=>agenda.filter(a=>!a[1]).map(a=>a[0]);
const horasDe=d=>d==14?huecos():HORAS.filter(h=>!otras.some(o=>o.d==d&&o.h==h));
const diaTxt=d=>`${DIAS.find(x=>x.d==d).n} ${d} de enero`;
function pintaCita(){
  const f=$('.frase'),p=$('.paso'),e=est,fin=e.t&&e.d&&e.h&&!e.marca;$('#cita').classList.toggle('lista',!!fin);
  const l=(v,txt,falta,k)=>v?`<button data-vuelve="${k}" aria-label="Cambiar: ${txt}">${txt}</button>`:`<span class="falta">${falta}</span>`;
  f.innerHTML=fin?`<span>Cita reservada.</span>`:l(e.t,e.t&&TR[e.t][0],'¿Qué te haces?','t')+l(e.d,e.d&&diaTxt(e.d).split(' de ')[0],'¿Qué día?','d')+l(e.h,'a las '+e.h,'¿A qué hora?','h');
  const op=(k,v,h)=>`<button class="op${e.marca==k+v?' si':''}" data-k="${k}" data-v="${v}">${h}</button>`;
  const paso=e.marca?e.marca[0]:!e.t?'t':!e.d?'d':!e.h?'h':'';
  if(paso=='t')p.innerHTML='<h3>Toca un tratamiento</h3><div class="ops">'+Object.keys(TR).map(k=>op('t',k,`${TR[k][0]}<small>${TR[k][1]}</small>`)).join('')+'</div>';
  else if(paso=='d')p.innerHTML='<h3>Toca un día de enero</h3><div class="ops dias">'+DIAS.filter(x=>horasDe(x.d).length).map(x=>op('d',x.d,`<small>${x.n.slice(0,3)}</small>${x.d}`)).join('')+'</div>';
  else if(paso=='h')p.innerHTML='<h3>Toca una hora libre</h3><div class="ops horas">'+horasDe(e.d).map(h=>op('h',h,h)).join('')+'</div>';
  else p.innerHTML=`<div class="fin"><p>${TR[e.t][0]}, ${diaTxt(e.d)} a las ${e.h}. Tres toques y sin llamar a nadie.</p><button class="btn" data-panel>Así le llega a la dueña</button><button class="otra" data-otra>Pedir otra cita</button></div>`;
}
let ultima=null;
function reserva(){const n=TR[est.t][0];ultima={t:n,d:est.d,h:est.h};if(est.d==14){const a=agenda.find(a=>a[0]==est.h);a[1]='Tú, ahora mismo';a[2]=n;a[3]=1}else otras.push(ultima)}
function elige(k,v){if(est.marca)return;est.marca=k+v;if(k=='d')v=+v;pintaCita();
  setTimeout(()=>{est.marca=null;est[k]=v;if(k=='d'&&est.h&&!horasDe(v).includes(est.h))est.h=null;if(est.t&&est.d&&est.h)reserva();pintaCita()},CALMA?0:260)}
const irACita=()=>$('#cita').scrollIntoView({behavior:CALMA?'auto':'smooth'});
const limpia=()=>{est.t=est.d=est.h=est.marca=null};
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const s=b.dataset;
  if(s.k)elige(s.k,s.v);
  else if(s.vuelve&&!est.marca){if(s.vuelve=='t')limpia();else{est.h=null;if(s.vuelve=='d')est.d=null}pintaCita()}
  else if(s.pide){limpia();est.t=s.pide;pintaCita();irACita()}
  else if('otra'in s){limpia();pintaCita()}
  else if('panel'in s||b.id=='ver')abre();
  else if(b.id=='salir')cierra();
  else if(b.id=='escribir')escribe();
  else if('chat'in s)cierraChat();
  else if('reinicia'in s)reinicia()});
pintaCita();

/* ---------- la vista de la dueña ---------- */
const DORM=[['Laura G.','Masaje','9 de octubre','3 meses'],['Carmen T.','Limpieza facial','25 de septiembre','3 meses'],['Sonia V.','Uñas','3 de septiembre','4 meses'],['Pilar A.','Depilación','28 de julio','5 meses']];
const PAL=['No te quedan huecos.','Te queda 1 hueco.'];let lauraViene=false,crono=[],foco=null;
function pintaPanel(){const n=huecos().length;$('#d-tit').textContent=PAL[n]||`Te quedan ${n} huecos.`;
  $('#d-nueva').innerHTML=ultima?`<b>Acaba de entrar una cita.</b> ${ultima.t}, ${ultima.d==14?'hoy':diaTxt(ultima.d)} a las ${ultima.h}. Se ha apuntado sola.`:'';
  $('#d-agenda').innerHTML=agenda.map(a=>a[1]?`<li class="${a[3]?'nueva':''}"><time>${a[0]}</time><span><b>${a[1]}</b> ${a[2]}</span></li>`:`<li class="hueco"><time>${a[0]}</time>Hueco libre</li>`).join('');
  $('#d-lista').innerHTML=DORM.map((d,i)=>`<li><b>${d[0]}</b><span>${d[1]}, ${d[2]}</span><em>${i==0&&lauraViene?'Viene hoy':d[3]}</em></li>`).join('');
  const b=$('#escribir');b.disabled=!n&&!lauraViene;b.textContent=lauraViene?'Volver a empezar':n?'Escribirles':'Hoy lo tienes lleno';if(lauraViene)b.dataset.reinicia='';else delete b.dataset.reinicia;b.id='escribir'}
function abre(){foco=document.activeElement;pintaPanel();$('#duena').hidden=false;$('#duena').scrollTop=0;document.body.classList.add('quieto');$('#salir').focus({preventScroll:true})}
function cierra(){cierraChat();$('#duena').hidden=true;document.body.classList.remove('quieto');foco&&foco.focus({preventScroll:true})}
addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('#duena').hidden)$('#d-chat').hidden?cierra():cierraChat()});
function reinicia(){agenda.splice(0,9,...AGENDA.map(a=>[...a]));otras=[];ultima=null;lauraViene=false;limpia();pintaCita();pintaPanel();$('#duena').scrollTop=0}
function cierraChat(){crono.forEach(clearTimeout);crono=[];$('#d-chat').hidden=true;$('.d-cuerpo').classList.remove('con-chat')}
function escribe(){if(lauraViene)return reinicia();
  const l=huecos(),h=l.includes('16:00')?'16:00':l[0];if(!h)return;const c=$('#d-chat');c.hidden=false;$('.d-cuerpo').classList.add('con-chat');
  c.innerHTML=`<h3>Para Laura<button class="cerrar" data-chat aria-label="Cerrar">×</button></h3><p class="res">Ya está escrito. A Carmen, Sonia y Pilar les llega el suyo, con su nombre.</p>
  <div class="bu yo">Hola, Laura. Soy Alba, de Lumen. Desde octubre no te veo por aquí. Hoy me queda libre a las ${h} para tu masaje. ¿Te lo guardo?</div>`;
  const pon=(ms,f)=>crono.push(setTimeout(f,CALMA?0:ms)),mete=x=>{c.insertAdjacentHTML('beforeend',x);c.scrollTop=c.scrollHeight};
  pon(1500,()=>mete('<p class="vis">Enviado</p>'));
  pon(2700,()=>mete('<div class="bu ella esc">Laura está escribiendo…</div>'));
  pon(4300,()=>{const e=c.querySelector('.esc');e&&e.remove();mete(`<div class="bu ella">¡Hola, Alba! Pues me viene genial. Guárdamelo, a las ${h} estoy ahí.</div>`)});
  pon(5600,()=>{const a=agenda.find(a=>a[0]==h);a[1]='Laura G.';a[2]='Masaje';a[3]=1;lauraViene=true;pintaPanel();
    mete(`<div class="ocupa"><p>El hueco de las ${h} ya es de Laura.</p><button class="btn" data-ver-agenda data-chat>Ver mi día</button></div>`)})}
document.addEventListener('click',e=>{if(e.target.closest('[data-ver-agenda]'))$('#duena').scrollTo({top:0,behavior:CALMA?'auto':'smooth'})});

/* ---------- marcha ---------- */
if(VIDEO){
  const pos=(id,k)=>{const s=$(id);return s.offsetTop+(s.offsetHeight-innerHeight)*k};
  const dedo=$('#dedo');let firma='';
  window.pon=t=>{reloj=t;
    // [segundo, sitio]
    const K=[[0,0],[3.7,0],[4.5,pos('#tratamientos',0)],[12,pos('#tratamientos',.97)],[12.9,pos('#manos',0)],[19.7,pos('#manos',1)],[20.6,pos('#cabina',0)],[27.6,pos('#cabina',1)],[28.5,pos('#cita',0)],[35,pos('#cita',0)],[35.45,0],[99,0]];
    let i=0;while(t>=K[i+1][0])i++;const[a,ya]=K[i],[b,yb]=K[i+1],k=(t-a)/(b-a);
    scrollTo(0,ya+(yb-ya)*(b-a<1?sm(k):k));
    // tres toques
    const T=[[29.5,'t','masaje'],[30.8,'d',14],[32.4,'h','16:00']];est.t=est.d=est.h=est.marca=null;
    for(const[s,q,v]of T){if(t>=s+.22)est[q]=v;else if(t>=s)est.marca=q+v}
    const f=JSON.stringify(est);if(f!=firma){pintaCita();firma=f}
    dedo.hidden=t<28.9||t>32.85;
    if(!dedo.hidden){const sig=T.find(x=>t<x[0]+.22)||T[2],b=document.querySelector(`[data-k="${sig[1]}"][data-v="${sig[2]}"]`);
      if(b){const r=b.getBoundingClientRect(),X=r.left+r.width*.62,Y=r.top+r.height*.55,q=out((t-sig[0]+.62)/.55);dedo._x??=innerWidth*.7;dedo._y??=innerHeight*.85;
        if(dedo._s!==sig[0]){dedo._s=sig[0];dedo._ox=dedo._x;dedo._oy=dedo._y}
        dedo._x=dedo._ox+(X-dedo._ox)*q;dedo._y=dedo._oy+(Y-dedo._oy)*q}
      const pul=T.some(x=>t>=x[0]-.05&&t<x[0]+.2);dedo.style.left=dedo._x+'px';dedo.style.top=dedo._y+'px';dedo.style.transform=`scale(${pul?.72:1})`}
    escena(t)};
}else{const bucle=()=>{if($('#duena').hidden)escena(ahora());requestAnimationFrame(bucle)};bucle()}
