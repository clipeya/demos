/* app.js · un solo escenario fijo; cada tramo de scroll gobierna fotogramas reales, escena 3D y textos */
(function(){
const MAN=[0.404, 0.595, 0.48];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],D=document.documentElement;
const C=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),S=(a,b,x)=>{x=C(a,b,x);return x*x*(3-2*x)},L=(a,b,t)=>a+(b-a)*t,Sal=x=>1-Math.pow(1-x,3);
const ANCHO=()=>innerWidth>=800&&innerWidth>innerHeight,movil=!ANCHO(),rm=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]quieto/.test(location.search);
if(rm)D.classList.add('rm');
// ---------- fotogramas: paquetes por plano, primero uno de cada cuatro
const FR=window.FR=window.FR||{},N={lat:63,inc:43,lev:30,fro:29,fin:33},seq={};
const aBlob=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:'image/webp'})};
const dec=b=>window.createImageBitmap?createImageBitmap(b):new Promise((ok,ko)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=ko;i.src=URL.createObjectURL(b)});
class Seq{constructor(k){this.k=k;this.n=N[k];this.b=[];this.m=new Map;this.v=new Set;this.uso=0}
  mete(i,b64){this.b[i]=aBlob(b64)}
  pide(i){if(i<0||i>=this.n||!this.b[i]||this.m.has(i)||this.v.has(i))return;this.v.add(i);dec(this.b[i]).then(x=>{this.v.delete(i);this.m.set(i,x);sucio=true}).catch(()=>this.v.delete(i))}
  cerca(f,a,d){const c=Math.round(f);for(let j=0;j<=d;j++)this.pide(c+j);for(let j=1;j<=a;j++)this.pide(c-j);for(const[i,x]of this.m)if((i<c-a-4||i>c+d+4)&&i%8){x.close&&x.close();this.m.delete(i)}}
  suelta(){for(const[i,x]of this.m)if(i%24){x.close&&x.close();this.m.delete(i)}}
  base(){for(let i=0;i<this.n;i+=8)this.pide(i)}
  en(i){i=Math.max(0,Math.min(this.n-1,i));for(let d=0;d<this.n;d++){if(this.m.has(i-d))return this.m.get(i-d);if(this.m.has(i+d))return this.m.get(i+d)}return null}}
for(const k in N)seq[k]=new Seq(k);const mat=[];
window.FRok=k=>{const[s]=k.split('_');if(s==='mat'){FR[k].forEach(([i,b])=>dec(aBlob(b)).then(x=>{mat[i]=x;sucio=true}))}else{FR[k].forEach(([i,b])=>seq[s].mete(i,b));seq[s].base()}delete FR[k];sucio=true};
const trae=k=>new Promise(ok=>{if(FR[k]){window.FRok(k);return ok()}if(window.UNO){return ok()}const s=document.createElement('script');s.src='fr/'+(movil?'m':'d')+'/'+k+'.js';s.onload=()=>{window.FRok(k);ok()};s.onerror=ok;document.head.append(s)});
// ---------- lienzos
const film=$('#film'),fx=film.getContext('2d',{alpha:false}),fig=$('#figura'),gx=fig.getContext('2d'),glc=$('#gl'),det=$('#detras'),poster=$('#poster');
let W=0,H=0,HV=0,dp=1,sucio=true,esc=null,secs=[];
const tmp=document.createElement('canvas'),tx=tmp.getContext('2d'),amb=document.createElement('canvas'),ax=amb.getContext('2d');amb.width=24;amb.height=14;
const FOCO={lat:[.60,.52],inc:[.50,.47],lev:[.62,.50],fro:[.52,.46],fin:[.50,.47]};
function caja(k,z=1,ox=0,oy=0){ // donde cae el fotograma 9:16 en pantalla
  const f=fo[k]||FOCO[k];let w,h,x,y;if(!ancho){const e=Math.max(W/1080,H/1920)*z*(k==='lat'?1.0:1.02);w=1080*e;h=1920*e;x=Math.min(0,Math.max(W-w,W/2-f[0]*w));y=Math.min(0,Math.max(H-h,H/2-f[1]*h))}
  else{w=Math.max(W*.54,H*.74)*z;h=w*16/9;x=W-w*(1-(z-1)*.5);y=H/2-(k==='lat'?.46:k==='inc'?.43:.42)*h;y=Math.min(0,Math.max(H-h,y));if(dx[k])x=L(x,W*.5-f[0]*w,dx[k]);if(dx[k+'_'])x+=w*dx[k+'_']}
  return[x+ox,y+oy,w,h]}
let ancho=false,mov=false,fo={},dx={};const bar=document.createElement('canvas'),bx=bar.getContext('2d');
function cuadro(c,k,f,z,ox,a=1){if(!mov&&!(k==='fin'&&f>15&&f<16))f=Math.round(f);const s=seq[k],i=Math.floor(f),A=s.en(i);if(!A)return false;const r=caja(k,z,ox);c.globalAlpha=a;
  c.drawImage(A,r[0],r[1],r[2],r[3]);const q=mov||(k==='fin'&&i===15)?f-i:0;if(q>.04&&s.m.has(i)&&s.m.has(i+1)){c.globalAlpha=a*q;c.drawImage(s.m.get(i+1),r[0],r[1],r[2],r[3])}c.globalAlpha=1;return r}
function bordes(r){if(!ancho||!r)return;const g=fx.createLinearGradient(r[0],0,r[0]+r[2]*.42,0);g.addColorStop(0,'#070708');g.addColorStop(.35,'rgba(7,7,8,.72)');g.addColorStop(1,'rgba(7,7,8,0)');fx.fillStyle=g;fx.fillRect(r[0]-2,0,r[2]*.42+2,H);
  if(r[0]>0){fx.fillStyle='#070708';fx.fillRect(-2,0,r[0]+2,H)}const d=r[0]+r[2];if(d<W){const q=fx.createLinearGradient(d-r[2]*.22,0,d,0);q.addColorStop(0,'rgba(7,7,8,0)');q.addColorStop(1,'#070708');fx.fillStyle=q;fx.fillRect(d-r[2]*.22,0,W,H)}}
function plano(k,f,z){const r=cuadro(fx,k,f,z,0);bordes(r);return r}
function barrido(a,fa,b,fb,t){ // giro rapido de camara entre dos planos, con estela
  const e=t<.5?8*t**4:1-Math.pow(-2*t+2,4)/2,v=Math.sin(Math.PI*t)**2;fx.fillStyle='#070708';fx.fillRect(0,0,W,H);
  const T=ancho?Math.max(W*.54,H*.74)*1.02:W*1.02;if(e<.999)cuadro(fx,a,fa,1.04+.06*v,-T*e);if(e>.001){fx.save();fx.beginPath();fx.rect(ancho?W-T+T*(1-e):T*(1-e),0,W*2,H);fx.clip();cuadro(fx,b,fb,1.04+.06*v,T*(1-e));fx.restore()}
  if(v>.03){const bw=Math.max(8,Math.round(W/(1+v*22))),bh=ancho?Math.round(H):Math.round(H*.6),NP=ancho?6:4;if(bar.width<W||bar.height!==bh){bar.width=W;bar.height=bh}bx.drawImage(film,0,0,bw,bh);const pa=W/bw*1.7;for(let i=0;i<NP;i++){fx.globalAlpha=Math.min(1,v*3)/(i+1);fx.drawImage(bar,0,0,bw,bh,(i/(NP-1)-.5)*pa-pa*.1,0,W*1.01+pa*.2,H)}fx.globalAlpha=1}
  if(ancho){const g=fx.createLinearGradient(0,0,W*.62,0),k=1-v*.8;g.addColorStop(0,`rgba(7,7,8,${k})`);g.addColorStop(.72,`rgba(7,7,8,${.95*k})`);g.addColorStop(1,'rgba(7,7,8,0)');fx.fillStyle=g;fx.fillRect(0,0,W,H)}}
// ---------- que se ve en cada tramo
const num=e=>({a:e.offsetTop,h:e.offsetHeight-HV});
function pinta(y){
  const P=secs.map(s=>(y-s.a)/s.h),[p1,p2,p3,p4,p5,p6]=P;let vf=0,vg=0,modo=null,pg=0,o=null,osc=0,usa={};
  fx.setTransform(dp,0,0,dp,0,0);
  const z1=1.02+.10*S(0,.8,p1)+.30*S(.8,1,p1),ult=N.lat-1;
  if(p1<1){ // 1 · la repeticion
    const f=C(.015,.83,p1)*ult;usa.lat=f;const ce=S(.76,.97,p1);fo.lat=[L(.60,MAN[0],ce),L(.52,MAN[1]-.04,ce)];dx.lat=ce;const r=plano('lat',f,z1);vf=r?1:0;if(!r)fx.clearRect(0,0,W,H);
    if(p1>.9){vg=S(.91,.985,p1);modo='cambio';pg=0}
    const tv=1-S(.11,.17,p1);det.style.transform=`translate3d(${(-C(0,.17,p1)*9).toFixed(2)}%,0,0)`;det.style.opacity=tv>0?1:0;[...det.querySelectorAll('.l>span')].forEach((s,i)=>s.style.transform=`translate3d(0,${(-135*Sal(S(.10+i*.015,.155+i*.015,p1))).toFixed(1)}%,0)`);
    gx.setTransform(dp,0,0,dp,0,0);gx.clearRect(0,0,W,H);
    if(tv>0&&r){let j=Math.round(f);while(j>0&&!mat[j])j--;const m=mat[j],A=seq.lat.en(Math.floor(f));if(m&&A&&Math.abs(j-f)<1.6){const tw=Math.round(Math.min(W,ancho?W:W)*dp*.75),th=Math.round(H*.62*dp*.75),e=dp*.75;if(tmp.width!==tw||tmp.height!==th){tmp.width=tw;tmp.height=th}tx.setTransform(e,0,0,e,0,0);tx.globalCompositeOperation='copy';tx.drawImage(m,r[0],r[1],r[2],r[3]);tx.globalCompositeOperation='source-in';tx.drawImage(A,r[0],r[1],r[2],r[3]);gx.drawImage(tmp,0,0,W,H*.62)}}
  }else{det.style.opacity=0;if(!fig.dataset.v){gx.setTransform(1,0,0,1,0,0);gx.clearRect(0,0,fig.width,fig.height)}}
  fig.style.display=p1<.2?'':'none';
  if(p1>=.9&&p2<1){fo.lat=[MAN[0],MAN[1]-.04];dx.lat=1;const r=caja('lat',1.42);o={rect:[r[0]+(MAN[0]+.03)*r[2],r[1]+MAN[1]*r[3],MAN[2]*r[2]]};const q=caja('inc',1);o.pant=[q[0]+q[2]/2,q[1]+q[3]/2,q[3]]}
  if(p1>=1&&p2<1){modo='cambio';pg=p2;vg=1;if(p2>.96){usa.inc=0;const r=plano('inc',0,1);vf=1;vg=1-S(.985,.998,p2)}}
  if(p2>=1&&p3<1){ // 3 · dia de hombro
    vf=1;const A=N.inc-1,B=N.lev-1,E=N.fro-1,fa=C(0,.335,p3)*A,fb=C(.34,.655,p3)*B,fc=C(.66,.98,p3)*E;
    if(p3<.30){usa.inc=fa;plano('inc',fa,L(1,1.04,C(0,.3,p3)));if(p3>.2)usa.lev=0}else if(p3<.375){usa.inc=fa;usa.lev=fb;barrido('inc',fa,'lev',fb,C(.30,.375,p3))}
    else if(p3<.615){usa.lev=fb;plano('lev',fb,1.04);if(p3>.5)usa.fro=0}else if(p3<.69){usa.lev=fb;usa.fro=fc;barrido('lev',fb,'fro',fc,C(.615,.69,p3))}else{usa.fro=fc;plano('fro',fc,L(1.04,1.07,C(.69,1,p3)))}}
  if(p3>=1&&p4<1){vf=1;usa.fro=N.fro-1;plano('fro',N.fro-1,L(1.07,1.16,p4));osc=.80*S(0,.12,p4)*(ancho?.6:1)+.0;const n=S(.88,1,p4);osc=L(osc,1,n)
    const li=$$('.lista li');li.forEach((e,i)=>e.style.opacity=L(.18,1,C(.12+i*.085,.2+i*.085,p4)))}
  if(p4>=1&&p5<1){modo='calma';pg=p5;vg=1;osc=Math.max(1-S(0,.07,p5),S(.94,1,p5))}
  if(p5>.9)usa.fin=0;
  if(p5>=1){ // 6 · se va, la sala se queda vacia, vuelve
    vf=1;const V=17,au=p6<.5?C(.05,.30,p6):1-C(.50,.78,p6),f=au<.62?au/.62*15:15+S(.62,.95,au)*(V-15),le=S(.2,.95,au);fo.fin=[L(.5,.36,le),.47];dx.fin_=.2*le;usa.fin=f;plano('fin',f,L(1.0,1.10,S(0,.5,p6))-.06*S(.5,.8,p6));osc=1-S(0,.06,p6)+ .62*S(.79,.88,p6)*(ancho?.35:1)}
  if(osc>0&&vf){fx.fillStyle=`rgba(7,7,8,${Math.min(1,osc).toFixed(3)})`;fx.fillRect(0,0,W,H)}
  film.style.opacity=vf?1:(p1<1?0:vf);poster.style.display=(p1<.3&&!vf)?'':'none';
  D.dataset.m=modo||'';if(esc&&modo&&vg>0){esc.pinta(modo,pg,o);glc.style.opacity=modo==='calma'?1-osc:vg}else glc.style.opacity=0;
  glc.style.visibility=glc.style.opacity>0?'visible':'hidden';
  for(const k in seq){if(k in usa)seq[k].cerca(usa[k],dir<0?9:5,dir<0?5:9);else if(seq[k].m.size>4)seq[k].suelta()}
  textos(P)}
let tex=[];
function textos(P){for(const t of tex){const p=P[t.s],[a,b,c,d]=t.t,v=p>a&&p<d;if(!v){if(t.on){t.e.style.visibility='hidden';t.on=0}continue}if(!t.on){t.e.style.visibility='visible';t.on=1}
  const en=a<0?1:C(a,b,p),sa=C(c,d,p),n=t.l.length;t.l.forEach((s,i)=>{const r=.5/Math.max(1,n),u=Sal(C(i*r,i*r+.5,en)),w=C(i*r,i*r+.5,sa)**2;s.style.transform=`translate3d(0,${(138*(1-u)-138*w).toFixed(1)}%,0)`});
  t.f.forEach((s,i)=>{const u=C(.35+i*.14,.7+i*.14,en)*(1-C(0,.5,sa));s.style.opacity=u;s.style.transform=`translate3d(0,${(22*(1-Sal(u))).toFixed(1)}px,0)`});
  if(t.w){const n2=t.w.length,[x,y]=t.q;t.w.forEach((s,i)=>s.style.opacity=L(.14,1,C(x+(y-x)*i/n2,x+(y-x)*(i+2.4)/n2,p)));t.e.style.opacity=1-sa;t.e.style.transform=`translate3d(0,${(-30*sa).toFixed(1)}px,0)`}}}
// ---------- medidas, bucle
function mide(){const e=$('#escenario').getBoundingClientRect();W=Math.round(e.width);H=Math.round(e.height);HV=$('.pin').offsetHeight||innerHeight;ancho=ANCHO();dp=Math.min(devicePixelRatio||1,ancho?1.5:1.6);
  for(const c of[film,fig]){c.width=W*dp;c.height=H*dp}fx.imageSmoothingQuality=ancho?'high':'medium';secs=$$('section').map(num);if(esc)esc.tam(W,H);sucio=true}
$$('section').forEach(s=>s.style.setProperty('--k',+s.dataset.n));
$$('.pal').forEach(e=>{e.innerHTML=e.textContent.trim().split(/\s+/).map(w=>`<span>${w}</span>`).join(' ')});
tex=$$('.tx').map(e=>({e,s:$$('section').indexOf(e.closest('section')),t:e.dataset.t.split(' ').map(Number),l:[...e.querySelectorAll('.l>span')],f:[...e.querySelectorAll('.f')],w:e.dataset.w?[...e.children]:0,q:(e.dataset.w||'').split(' ').map(Number),on:0}));
const TAU=matchMedia('(pointer:coarse)').matches?28:60;let sy=scrollY,ult0=0,dir=1,lentos=0,cuenta=0;
function bucle(t){requestAnimationFrame(bucle);const dt=Math.min(60,t-ult0||16);ult0=t;const o=scrollY,d=o-sy;if(Math.abs(d)>.4){dir=d>0?1:-1;sy=Math.abs(d)>H*3?o:sy+d*(1-Math.exp(-dt/TAU));if(Math.abs(o-sy)<.4)sy=o;mov=sy!==o;sucio=true;
    if(esc&&glc.style.opacity>0){cuenta++;if(dt>22)lentos++;if(cuenta>=24){if(lentos>7)esc.baja();cuenta=lentos=0}}}
  if(sucio){sucio=false;pinta(sy)}window.__cuadros=(window.__cuadros||0)+1}
function quieto(){ // movimiento reducido: planos fijos, todo el texto a la vista
  det.remove();fig.remove();const K=[['lat',N.lat-1],null,['inc',0],['fro',N.fro-1],null,['fin',0]];
  const pq=()=>{const m=scrollY+innerHeight/2;let i=secs.findIndex((s,j)=>m<(secs[j+1]?secs[j+1].a:1e9));fx.setTransform(dp,0,0,dp,0,0);fx.fillStyle='#070708';fx.fillRect(0,0,W,H);const k=K[i];poster.style.display='none';if(k){seq[k[0]].pide(k[1]);plano(k[0],k[1],1);fx.fillStyle='rgba(7,7,8,.6)';fx.fillRect(0,0,W,H);glc.style.opacity=0}else if(esc){esc.pinta('calma',i===1?.5:.7);glc.style.opacity=.5}};
  addEventListener('scroll',pq,{passive:true});setInterval(()=>{if(sucio){sucio=false;pq()}},200);pq()}
async function arranca(){
  mide();let ua=innerWidth,ro;addEventListener('resize',()=>{if(innerWidth===ua&&Math.abs(innerHeight-HV)<140)return;ua=innerWidth;clearTimeout(ro);ro=setTimeout(mide,120)});
  const g=document.createElement('canvas');g.width=g.height=160;const q=g.getContext('2d'),im=q.createImageData(160,160);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}q.putImageData(im,0,0);$('#grano').style.backgroundImage=`url(${g.toDataURL()})`;
  if(!rm)requestAnimationFrame(bucle);
  await trae('lat_a');seq.lat.pide(0);await trae('mat');trae('lat_b');
  try{await (document.fonts&&document.fonts.load('900 40px "Sofia XC"'))}catch(e){}
  await trae('inc_a');await new Promise(r=>setTimeout(r,60));
  try{const b=seq.inc.b[0],im2=new Image;im2.src=b?URL.createObjectURL(b):'';await im2.decode();esc=Escena(glc,!ANCHO(),im2);esc.tam(W,H);window.__esc=esc;esc.pinta('cambio',0,{rect:[W/2,H/2,W*.5]});esc.pinta('cambio',.4);sucio=true}catch(e){console.info('Sin WebGL, sigue con planos fijos')}
  if(rm){for(const k of['fro_a','fin_a','lat_b','fro_b'])await trae(k);quieto();return}
  await Promise.all(['inc_b','lev_a','lev_b'].map(trae));await Promise.all(['fro_a','fro_b','fin_a','fin_b'].map(trae));window.__listo=true;sucio=true}
$$('a[href="#empezar"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();scrollTo(0,document.body.scrollHeight)}));
if('scrollRestoration'in history)history.scrollRestoration='manual';
arranca();
})();
