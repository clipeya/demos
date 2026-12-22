import * as T from 'three';import {RoundedBoxGeometry as RB} from './lib/RoundedBoxGeometry.js';
const $=s=>document.querySelector(s),S=$('#inicio'),cv=$('#c'),gl=$('#gl'),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const FR=['¿Tenéis hueco mañana?','¿Cuánto cuesta?','¿Abrís los sábados?','Os llamé dos veces','¿Hay alguien?','¿Me cambias la cita?','Era solo una pregunta','Os escribí el lunes','Me duele una muela','Vengo por mi hijo','¿Aquí es donde…?','Si no, llamo a otro'];
const ADIOS=['Pues nada','Voy al de enfrente','Ya si eso…','Otro día'];
let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){S.classList.add('sin3d')}
if(R){
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;
const E=new T.Scene(),K=new T.OrthographicCamera(-8,8,8,-8,.1,80);K.position.set(14,12.5,16);
E.add(new T.HemisphereLight('#ffffff','#c5e07a',1.75));const sol=new T.DirectionalLight('#fff3d6',2.5);sol.position.set(9,15,7);sol.castShadow=true;sol.shadow.mapSize.set(1536,1536);Object.assign(sol.shadow.camera,{left:-11,right:11,top:11,bottom:-11,far:45});sol.shadow.radius=5;sol.shadow.bias=-.0006;sol.shadow.normalBias=.03;E.add(sol);
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.75,...o});
const caja=(w,h,d,c,x,y,z,r=.12,p=E,o)=>{const m=new T.Mesh(new RB(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01)),typeof c=='string'?M(c,o):c);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
const cil=(a,b,h,c,x,y,z,p=E)=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,28),M(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
// suelo de sombra
const su=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({opacity:.17,color:'#24330a'}));su.rotation.x=-Math.PI/2;su.position.y=-.62;su.receiveShadow=true;E.add(su);
// parcela: local al fondo, acera delante
caja(11,.6,9.4,'#12150C',0,-.31,0,.28);caja(10.6,.12,5.5,'#F6EFD9',0,.05,-1.8,.05);
for(let i=0;i<6;i++)for(let j=0;j<3;j++)if((i+j)%2)caja(1.74,.03,1.8,'#EBDFBE',-4.4+i*1.76,.115,-3.6+j*1.82,.01);
caja(10.6,.1,3.3,'#8E9683',0,.02,2.9,.05);for(let i=0;i<7;i++)caja(.9,.02,.16,'#F6EFD9',-4.2+i*1.4,.08,4.05,.01);
// paredes
caja(10.6,4.4,.28,'#FF6A45',0,2.2,-4.45,.08);caja(.28,4.4,5.4,'#FF835F',-5.18,2.2,-1.85,.08);
caja(10.6,.5,.34,'#FBFFF0',0,.35,-4.38,.06);
// rótulo
const kc=document.createElement('canvas');kc.width=1024;kc.height=256;const k2=kc.getContext('2d');const tx=new T.CanvasTexture(kc);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
const rotulo=t=>{k2.fillStyle='#12150C';k2.fillRect(0,0,1024,256);k2.fillStyle='#C8F542';k2.font='900 150px Gab,sans-serif';k2.textAlign='center';k2.textBaseline='middle';k2.fillText(t,512,140);tx.needsUpdate=true};rotulo('TU NEGOCIO');document.fonts.load('900 150px Gab').then(()=>rotulo('TU NEGOCIO'));
caja(5.4,1.45,.2,'#12150C',.4,3.45,-4.2,.1);const ro=new T.Mesh(new T.PlaneGeometry(5.1,1.27),new T.MeshBasicMaterial({map:tx}));ro.position.set(.4,3.45,-4.09);E.add(ro);
// estantes, planta, lámparas
for(const y of[1.15,2.05]){caja(1.9,.1,.55,'#FBFFF0',-3.9,y,-4.05,.04);['#C8F542','#BDE3FF','#FFD0E4','#12150C'].forEach((c,i)=>caja(.3,.42+.12*(i%2),.3,c,-4.55+i*.43,y+.28+.06*(i%2),-4.05,.06))}
caja(.9,1.2,.12,'#BDE3FF',4,2.1,-4.24,.05);caja(.7,1,.04,'#FBFFF0',4,2.1,-4.17,.02);
cil(.34,.26,.6,'#FBFFF0',4.45,.42,-3.6);for(let i=0;i<7;i++){const h=new T.Mesh(new T.SphereGeometry(.3,14,10),M(i%2?'#4E8F1D':'#6DB82A'));h.scale.set(.5,1.55,.3);h.position.set(4.45+Math.cos(i*.9)*.25,1.15,-3.6+Math.sin(i*.9)*.25);h.rotation.set(Math.sin(i*.9)*.5,i,-Math.cos(i*.9)*.5);h.castShadow=true;E.add(h)}
// mostrador
caja(3.9,1.15,1,'#12150C',-2.4,.68,-2.1,.14);caja(4.15,.16,1.2,'#C8F542',-2.4,1.32,-2.1,.07);
const caj=caja(.8,.42,.55,'#FBFFF0',-3.5,1.6,-2.15,.08);caja(.6,.42,.06,'#12150C',-3.5,1.98,-2.3,.03).rotation.x=-.3;
const tel=caja(.34,.05,.62,'#FF6A45',-1.2,1.44,-1.95,.02);
// puerta sobre la acera
caja(.2,3,.24,'#12150C',2.05,1.55,.95,.05);caja(.2,3,.24,'#12150C',4.05,1.55,.95,.05);caja(2.2,.24,.24,'#12150C',3.05,3.05,.95,.05);
const hoja=new T.Group();hoja.position.set(2.15,0,.95);E.add(hoja);caja(1.8,2.75,.08,new T.MeshStandardMaterial({color:'#BDE3FF',transparent:true,opacity:.55,roughness:.15}),.9,1.5,0,.03,hoja);hoja.rotation.y=-1.9;
caja(1.7,.04,1,'#C8F542',3.05,.13,.2,.02);
// gente
const piel=['#F0C29B','#C98B5C','#8A5836','#F6D3B3'],ropa=['#BDE3FF','#FFD0E4','#FFC83D','#FBFFF0','#8B7BFF','#3FA796'],pelo=['#2B1A12','#6B3B1E','#12150C','#D9A441'];
const gen=(r,p,h)=>{const g=new T.Group(),c=new T.Mesh(new T.CapsuleGeometry(.36,.62,8,20),M(r));c.position.y=.98;const a=new T.Mesh(new T.SphereGeometry(.33,24,18),M(p));a.position.y=1.86;const b=new T.Mesh(new T.SphereGeometry(.355,24,14,0,7,0,1.45),M(h));b.position.set(0,1.9,-.03);b.rotation.x=-.35;g.add(c,a,b);for(const s of[-1,1]){const o=new T.Mesh(new T.SphereGeometry(.042,8,8),M('#12150C'));o.position.set(.12*s,1.86,.315);const z=new T.Mesh(new T.CapsuleGeometry(.12,.3,4,10),M('#12150C'));z.position.set(.16*s,.34,0);g.add(o,z);g['p'+(s+1)]=z;const br=new T.Mesh(new T.CapsuleGeometry(.1,.42,4,10),M(r));br.position.set(.43*s,1.08,0);br.rotation.z=.18*s;g.add(br);g['b'+(s+1)]=br}g.traverse(o=>{o.castShadow=true});g.cu=c;return g};
const yo=gen('#C8F542',piel[0],pelo[2]);yo.position.set(-2.4,.1,-3.1);E.add(yo);
const V=(x,z)=>new T.Vector3(x,.1,z),SIT=[V(-3.4,-.55),V(-1.3,-.6),V(.9,-2.2),V(-2.4,.65),V(.6,.1)],PU=V(3.05,1.1),CA=V(4.9,3.1),FU=V(-6,3.1);
let L=[],n=0,at=0,pe=0,ocu=0,t0=0,sig=0,est='espera',fraseI=0,ult=performance.now(),TOT=12;const occ=[];
function entra(){const j=SIT.findIndex((_,i)=>!occ[i]);n++;if(j<0){pierde();return}
 const g=gen(ropa[n%6],piel[n%4],pelo[(n*3)%4]);g.position.copy(CA);g.position.y=.1;E.add(g);const b=document.createElement('button');b.className='g';b.innerHTML='<i></i><span></span>';b.lastChild.textContent=FR[fraseI++%12];b.style.opacity=0;b.tabIndex=est=='juega'?0:-1;gl.append(b);
 const p={g,b,j,ru:[PU,SIT[j]],e:'va',pa:1,du:est=='juega'?Math.max(1.9,3.5-n*.14):4.2};occ[j]=p;b.onclick=()=>toca(p);L.push(p)}
function toca(p){if(est!='juega'||p.e!='esp'&&p.e!='va')return;if(ocu>0){p.b.classList.remove('no');void p.b.offsetWidth;p.b.classList.add('no');$('#av').textContent='Estás con otro cliente';$('#av').hidden=false;return}
 ocu=1.75;at++;$('#at').textContent=at;$('#av').hidden=true;p.e='bien';p.t=1.75;p.b.classList.add('bien');p.b.lastChild.textContent='Atendiendo…'}
function pierde(){if(est=='juega'){pe++;$('#pe').textContent=pe}}
function sale(p,bien){p.e='sale';occ[p.j]=null;p.ru=[PU,V(3.05,2.9),bien?CA.clone().setX(7.4):FU];p.bien=bien;p.t=1.3;p.b.className='g '+(bien?'bien':'fuera');p.b.lastChild.textContent=bien?'¡Gracias!':ADIOS[n%4];if(!bien){pierde();p.g.cu.material.color.set('#8c9184')}}
function limpia(){L.forEach(p=>{E.remove(p.g);p.b.remove()});L=[];occ.length=0}
function empieza(){limpia();n=at=pe=ocu=0;$('#at').textContent=$('#pe').textContent=0;est='juega';S.dataset.e='juega';t0=0;sig=.1;$('.ju__m').hidden=false;$('.ju__f').hidden=true;$('#av').textContent='Toca a cada cliente antes de que se canse';$('#av').hidden=false;enc()}
function acaba(){est='fin';S.dataset.e='fin';const r=pe+' de '+(at+pe);$('#fn').textContent=pe?'Se te han ido '+r+'.':'No se te ha ido ninguno.';$('#ff').textContent=!pe?'Eres rapidísimo. Ahora hazlo ocho horas, cortando el pelo a la vez.':pe<5?'Y solo estabas haciendo una cosa. En tu día a día haces diez.':'No te faltan ganas, te faltan manos. Y en un día normal no los ves irse.';$('.ju__m').hidden=true;$('#av').hidden=true;$('.ju__f').hidden=false;sessionStorage.setItem('ju',r);limpia();sig=1.5;enc()}
$('#ya').onclick=$('#ot').onclick=empieza;
let W,H,mov;function enc(){W=S.clientWidth;H=S.clientHeight;mov=W<800;R.setPixelRatio(Math.min(devicePixelRatio,mov?1.75:1.6));R.setSize(W,H,false);const a=W/H;let v=mov?(est=='espera'?24:19)*Math.min(1,.75/a*.62)+0:(est=="espera"?Math.max(15.6,25/a):Math.max(12.8,20.5/a));if(mov)v=(est=="espera"?13.6:14.6)/a;K.left=-v*a/2;K.right=v*a/2;K.top=v/2;K.bottom=-v/2;const m=new T.Vector3(0,1.4,-.4);K.position.set(14,12.5,16);K.lookAt(m);
 const dx=!mov&&est=='espera'?-.215:0,dy=mov?(est=='juega'?-.03:est=='fin'?-.17:-.2):est=='fin'?-.17:est=='espera'?-.02:0;K.setViewOffset(W,H,dx*W,-dy*H,W,H);K.updateProjectionMatrix()}
addEventListener('resize',enc);enc();
const v3=new T.Vector3();function paso(d,t){
 if(est=='juega'){t0+=d;$('#se').textContent=Math.max(0,Math.ceil(20-t0));sig-=d;if(sig<=0&&n<TOT){entra();sig=Math.max(.85,1.75-n*.08)}if(t0>=20&&(!L.some(p=>p.e=='esp'||p.e=='va'||p.e=='bien')||t0>24)){L.forEach(p=>{if(p.e=='esp'||p.e=='va')pierde();if(p.e=='bien')p.e='x'});acaba()}}
 else{sig-=d;if(sig<=0&&L.length<4){entra();sig=2.3}}
 if(ocu>0){ocu-=d;if(ocu<=0)$('#av').hidden=true}
 yo.position.y=.1+Math.abs(Math.sin(t*(ocu>0?11:2)))*(ocu>0?.14:.03);yo.rotation.y=ocu>0?Math.sin(t*9)*.3:0;tel.rotation.y=Math.sin(t*30)*(Math.sin(t*1.3)>.6?.12:0);tel.position.y=1.44;
 for(const p of L){const g=p.g;let anda=false;if((p.e=='va'||p.e=='sale')&&p.ru.length){const o=p.ru[0];v3.subVectors(o,g.position).setY(0);const q=v3.length(),vel=(p.e=='va'?5.6:p.bien?4.4:3.6)*d;if(q<=vel){g.position.x=o.x;g.position.z=o.z;p.ru.shift();if(!p.ru.length)p.e=='va'?p.e='esp':p.e='x'}else{v3.normalize();g.position.addScaledVector(v3,vel);const r=Math.atan2(v3.x,v3.z);let dr=r-g.rotation.y;dr=Math.atan2(Math.sin(dr),Math.cos(dr));g.rotation.y+=dr*Math.min(1,d*12)}anda=true}
  if(p.e=='esp'){p.pa-=d/p.du;g.rotation.y+=((p.j==2?-2.2:3.4)-g.rotation.y)*0;const ob=p.j==2||p.j==4?.55:.3;g.rotation.y+=(ob-g.rotation.y)*Math.min(1,d*6);if(p.pa<.4)g.rotation.z=Math.sin(t*26)*.05;if(p.pa<=0)sale(p,false)}
  if(p.e=='bien'){p.t-=d;g.rotation.z=0;g.position.y=.1+Math.abs(Math.sin(t*9))*.22;if(p.t<=0)sale(p,true)}else g.position.y=.1+(anda?Math.abs(Math.sin(t*12+p.j))*.1:0);
  const s=anda?Math.sin(t*12+p.j)*.6:0;g.p0.rotation.x=s;g.p2.rotation.x=-s;g.b0.rotation.x=-s;g.b2.rotation.x=s;
  // bocadillo
  v3.set(g.position.x,2.55,g.position.z).project(K);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H,w=p.b.offsetWidth;const bx=Math.max(6,Math.min(W-w-6,x-24)),by=Math.max(118,y-p.b.offsetHeight);p.x=bx;p.y=by;p.w=w;p.h=p.b.offsetHeight;const mu=p.e=='esp'||p.e=='bien'||p.e=='va'&&p.ru.length==1||p.e=='sale'&&(p.t-=d)>0;p.b.style.opacity=mu&&!(mov&&est=='espera'&&by>H*.5)?1:0;p.b.style.setProperty('--p',Math.max(0,p.pa));p.b.style.setProperty('--k',p.pa<.35?'#FF4B22':p.pa<.65?'#FFB300':'#5BB318');p.b.style.zIndex=Math.round(y)}
 const Z=L.filter(p=>p.b.style.opacity==1).sort((a,b)=>b.y-a.y);Z.forEach((p,i)=>{for(let v=0;v<4;v++)for(let k=0;k<i;k++){const o=Z[k];if(p.x<o.x+o.w+4&&p.x+p.w+4>o.x&&p.y<o.y+o.h+5&&p.y+p.h+5>o.y)p.y=o.y-p.h-6}p.y=Math.max(mov?122:128,p.y)});L.forEach(p=>{p.sy=p.sy==null?p.y:p.sy+(p.y-p.sy)*Math.min(1,d*14);p.b.style.transform=`translate(${p.x}px,${p.sy}px)`});
 L=L.filter(p=>{if(p.e=='x'){E.remove(p.g);p.b.remove();if(occ[p.j]==p)occ[p.j]=null;return false}return true})}
let ve=true;new IntersectionObserver(e=>{ve=e[0].isIntersecting}).observe(S);let tt=0;
function bucle(a){requestAnimationFrame(bucle);const d=Math.min(.05,(a-ult)/1000);ult=a;if(!ve||document.hidden)return;if(calma&&est!='juega'){R.render(E,K);return}tt+=d;paso(d,tt);R.render(E,K)}
requestAnimationFrame(bucle);window.__J={get e(){return{est,n,at,pe,t0,L:L.length}},toca:()=>{const p=L.find(p=>p.e=='esp');if(p)toca(p)}};
}
