/* escena.js · sala de pesas y mancuerna en three.js, todo generado por codigo (sin modelos de terceros).
   Escena(canvas, movil) -> {pinta(modo, p, film), tam(w,h), listo} · modo 'cambio' (se desarma, cae, se vuelve a montar y la camara cruza la sala) o 'calma' (recorrido de cerca) */
(function(){
const T=window.THREE,AM='#FFC400',S=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},L=(a,b,t)=>a+(b-a)*t,C=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
const PAL=['COMIDA','ENTRENO','CARDIO','RUTINA'],SUELO=-1.75;
function lienzo(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function cara(txt,n){ // cara del disco: goma con grano, aro y palabra en dos arcos
  const pinta=(x,w,bump)=>{x.fillStyle=bump?'#808080':'#17181a';x.fillRect(0,0,w,w);const k=w/1024;
    for(let i=0;i<(bump?9000:5000);i++){const v=bump?110+Math.random()*40:20+Math.random()*16;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*w,Math.random()*w,2*k+1,2*k+1)}
    x.save();x.translate(w/2,w/2);x.lineWidth=26*k;x.strokeStyle=bump?'#e8e8e8':AM;x.beginPath();x.arc(0,0,456*k,0,7);x.stroke();
    x.fillStyle=bump?'#f4f4f4':'#f3f1ea';x.font=`900 ${222*k}px "Sofia XC",Impact,sans-serif`;x.textAlign='center';x.textBaseline='middle';
    const R=312*k;for(const s of[0,Math.PI]){let a=0;const A=[...txt].map(c=>x.measureText(c).width+9*k),tot=A.reduce((p,c)=>p+c)/R;a=-tot/2;x.save();x.rotate(s);[...txt].forEach((c,i)=>{const d=A[i]/R;x.save();x.rotate(a+d/2);x.translate(0,-R);x.fillText(c,0,0);x.restore();a+=d});x.restore()}
    x.restore()};
  const mk=(b)=>{const t=new T.CanvasTexture(lienzo(n,n,(x,w)=>pinta(x,w,b)));t.anisotropy=4;if(!b)t.colorSpace=T.SRGBColorSpace;return t};return[mk(false),mk(true)]}
window.Escena=function(cv,movil,imgPantalla){
  const r=new T.WebGLRenderer({canvas:cv,antialias:!movil||devicePixelRatio<2.5,powerPreference:'high-performance',alpha:false});
  let dpr=Math.min(devicePixelRatio||1,movil?1.35:1.6);r.setPixelRatio(dpr);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;let somb='';
  const sc=new T.Scene();sc.background=new T.Color('#070708');sc.fog=new T.FogExp2('#070708',.027);
  const cam=new T.PerspectiveCamera(35,1,.05,120);
  // luz de estudio para los reflejos del metal
  const es=new T.Scene(),luz=(w,h,x,y,z,i,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c||'#fff').multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
  es.background=new T.Color('#050505');luz(9,1.1,0,6,1,16);luz(1,7,-7,1,2,9);luz(.7,6,7,2,-2,12);luz(5,.6,0,1.2,8,3);luz(3,3,3,-6,0,.5,AM);
  const pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(es,.02).texture;pm.dispose();
  const foco=new T.SpotLight('#fff1da',190,22,.52,.7,2);foco.position.set(2.6,7.5,4.2);foco.target.position.set(0,-.6,0);foco.castShadow=true;foco.shadow.mapSize.set(movil?1024:1536,movil?1024:1536);foco.shadow.bias=-.0006;foco.shadow.normalBias=.02;foco.shadow.camera.near=3;foco.shadow.camera.far=16;foco.shadow.radius=5;sc.add(foco,foco.target);
  const contra=new T.DirectionalLight('#f2f3f6',.75);contra.position.set(-3,6,-7);sc.add(contra);
  const TN=movil?512:1024,SG=movil?64:96;
  // --- mancuerna
  const goma=new T.MeshStandardMaterial({color:'#1b1c1e',roughness:.62,metalness:.05,envMapIntensity:.9});
  const acero=new T.MeshStandardMaterial({color:'#c9ccd0',roughness:.22,metalness:1,envMapIntensity:1.25});
  const moleta=new T.CanvasTexture(lienzo(256,256,(x,w)=>{x.fillStyle='#777';x.fillRect(0,0,w,w);x.lineWidth=5;for(const s of[1,-1])for(let i=-w;i<2*w;i+=16){x.strokeStyle='#e8e8e8';x.beginPath();x.moveTo(i,0);x.lineTo(i+s*w,w);x.stroke();x.strokeStyle='#222';x.beginPath();x.moveTo(i+7,0);x.lineTo(i+7+s*w,w);x.stroke()}}));moleta.wrapS=moleta.wrapT=T.RepeatWrapping;moleta.repeat.set(3,5);moleta.anisotropy=8;
  const grip=new T.MeshStandardMaterial({color:'#b9bcc0',roughness:.34,metalness:1,bumpMap:moleta,bumpScale:2.2,roughnessMap:moleta});
  const man=new T.Group();sc.add(man);const eje=new T.Group();man.add(eje);
  const cil=(a,b,h,m,x,s=48)=>{const g=new T.Mesh(new T.CylinderGeometry(a,b,h,s),m);g.rotation.z=Math.PI/2;g.position.x=x;g.castShadow=g.receiveShadow=true;eje.add(g);return g};
  cil(.135,.135,1.06,grip,0);cil(.105,.105,2.62,acero,0);for(const s of[-1,1]){cil(.2,.2,.07,acero,s*.56);cil(.16,.16,.03,acero,s*.61)}
  const tuercas=[-1,1].map(s=>{const g=cil(.2,.23,.1,acero,s*1.22,6);return g});
  const perfil=[[.12,-.14],[.2,-.14],[.22,-.12],[.5,-.12],[.53,-.145],[.63,-.145],[.665,-.115],[.67,-.08],[.67,.08],[.665,.115],[.63,.145],[.53,.145],[.5,.12],[.22,.12],[.2,.14],[.12,.14],[.12,-.14]].map(p=>new T.Vector2(p[0],p[1]));
  const gd=new T.LatheGeometry(perfil,SG),ga=new T.RingGeometry(.12,.5,SG),gb=new T.TorusGeometry(.16,.035,10,40);
  const discos=PAL.map((w,i)=>{const g=new T.Group(),m=new T.Mesh(gd,goma);m.rotation.x=Math.PI/2;m.castShadow=m.receiveShadow=true;g.add(m);
    const[t,b]=cara(w,TN),mt=new T.MeshStandardMaterial({map:t,bumpMap:b,bumpScale:3,roughness:.55,metalness:.05,envMapIntensity:.9});
    for(const s of[1,-1]){const f=new T.Mesh(ga,mt);f.position.z=s*.1235;if(s<0)f.rotation.y=Math.PI;f.receiveShadow=true;g.add(f);const h=new T.Mesh(gb,acero);h.position.z=s*.125;g.add(h)}
    g.scale.setScalar(i===0||i===3?.9:1);man.add(g);return g});
  const X=[-1.03,-.755,.755,1.03];// sitio de cada disco en el eje
  // --- suelo de caucho
  const ts=new T.CanvasTexture(lienzo(512,512,(x,w)=>{x.fillStyle='#1a1a1c';x.fillRect(0,0,w,w);for(let i=0;i<5200;i++){const v=18+Math.random()*34;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*w,Math.random()*w,1+Math.random()*2.4,1+Math.random()*2.4)}for(let i=0;i<260;i++){x.fillStyle='rgba(200,200,205,.35)';x.fillRect(Math.random()*w,Math.random()*w,2,2)}x.strokeStyle='#08080a';x.lineWidth=4;x.strokeRect(0,0,w,w)}));ts.wrapS=ts.wrapT=T.RepeatWrapping;ts.repeat.set(16,40);ts.anisotropy=8;ts.colorSpace=T.SRGBColorSpace;
  const suelo=new T.Mesh(new T.PlaneGeometry(40,100),new T.MeshStandardMaterial({map:ts,bumpMap:ts,bumpScale:1.2,roughness:.48,metalness:.12,envMapIntensity:.35,transparent:true,opacity:.86}));suelo.rotation.x=-Math.PI/2;suelo.position.set(0,SUELO,-36);suelo.receiveShadow=true;sc.add(suelo);
  // --- sala: jaulas, barras con discos y tubos de luz (instancias)
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),Z=new T.Vector3(1,1,1),caj=[],dis=[],bar=[],seg=[];
  const add=(a,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{E.set(rx,ry,rz);a.push(new T.Matrix4().compose(V.set(x,y,z).clone(),Q.setFromEuler(E).clone(),new T.Vector3(sx,sy,sz)))};
  const F=SUELO,N=movil?8:10;
  for(let i=0;i<N;i++){const z=-7-i*5.6;for(const s of[-1,1]){const x0=s*4.2,x1=s*8;
    for(const x of[x0,x1])for(const dz of[-1.5,1.5])add(caj,x,F+3.6,z+dz,.2,7.2,.26);
    for(const dz of[-1.5,1.5]){add(caj,(x0+x1)/2,F+7.1,z+dz,4,.2,.2)}for(const x of[x0,x1]){add(caj,x,F+7.1,z,.2,.2,3);add(caj,x,F+.12,z,.22,.24,3.6)}
    const y=F+(i%3==0?2.1:i%3==1?3.5:4.6);add(bar,s*5.9,y,z+1.75,.07,7,.07,0,0,Math.PI/2);
    for(const q of[-1,1])for(let d=0;d<2+(i+(q>0))%2;d++)add(dis,s*5.9+q*(2.75+d*.2),y,z+1.75,1.05-d*.12,.17,1.05-d*.12,0,0,Math.PI/2);
    for(const dz of[-1.5,1.5])add(seg,x0-s*.02,y-.28,z+dz+.0,.34,.13,.13);
    for(let d=0;d<3;d++)add(dis,x0+s*(.5+d*.34),F+.95,z-.2,.95,.15,.95,Math.PI/2*.94,0,0)}}
  const inst=(g,m,a)=>{const k=new T.InstancedMesh(g,m,a.length);a.forEach((q,i)=>k.setMatrixAt(i,q));k.frustumCulled=false;sc.add(k);return k};
  const pint=new T.MeshStandardMaterial({color:'#2a2b2e',roughness:.36,metalness:.65,envMapIntensity:1.2});
  inst(new T.BoxGeometry(1,1,1),pint,caj);inst(new T.CylinderGeometry(1,1,1,movil?28:40),new T.MeshStandardMaterial({color:'#1c1d1f',roughness:.5,metalness:.1,envMapIntensity:1}),dis);inst(new T.CylinderGeometry(1,1,1,10),acero,bar);
  inst(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:AM,roughness:.45,metalness:.1,emissive:AM,emissiveIntensity:.16}),seg);
  const tub=[],ref=[];for(let i=0;i<N+1;i++)for(const s of[-1,1]){add(tub,s*2.1,F+8.6,-3-i*5.6,.16,.07,3.9);add(ref,s*2.1,F-8.6,-3-i*5.6,.5,.05,4.6)}
  const mt=new T.MeshBasicMaterial({color:'#fff',fog:true}),tubos=inst(new T.BoxGeometry(1,1,1),mt,tub),refl=inst(new T.BoxGeometry(1,1,1),mt,ref),col=new T.Color();
  // --- pantalla del fondo: por ella se entra en el siguiente plano
  const tp=new T.Texture(imgPantalla);tp.colorSpace=T.SRGBColorSpace;tp.generateMipmaps=false;tp.minFilter=T.LinearFilter;tp.needsUpdate=true;
  const PH=7.6,PZ=-9-(N-1)*5.6,PY=F+PH/2+.25,pant=new T.Mesh(new T.PlaneGeometry(PH*9/16,PH),new T.MeshBasicMaterial({map:tp,toneMapped:false,fog:false}));pant.position.set(0,PY,PZ);sc.add(pant);
  const marco=new T.Mesh(new T.BoxGeometry(PH*9/16+.22,PH+.22,.2),pint);marco.position.set(0,PY,PZ-.12);sc.add(marco);
  // --- polvo de magnesio en el golpe
  const np=movil?140:260,pg=new T.BufferGeometry(),pd=new Float32Array(np*3),ps=[];for(let i=0;i<np;i++)ps.push([Math.random()*6.28,.4+Math.random()*2.4,Math.random()*.9,i%4]);pg.setAttribute('position',new T.BufferAttribute(pd,3));
  const pt=new T.CanvasTexture(lienzo(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}));
  const pol=new T.Points(pg,new T.PointsMaterial({size:.11,map:pt,transparent:true,opacity:0,depthWrite:false,color:'#cfcac0'}));pol.frustumCulled=false;sc.add(pol);
  let W=1,H=1,ret=false;
  const qA=new T.Quaternion(),qB=new T.Quaternion(),pA=new T.Vector3(),pB=new T.Vector3(),mira=new T.Vector3();
  const q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
  const sitio=X.map(()=>q(0,Math.PI/2,0));
  const bote=t=>{if(t>=1)return 0;if(t<.55)return 1-(t/.55)**2;if(t<.82){const u=(t-.55)/.27;return .17*4*u*(1-u)}const u=(t-.82)/.18;return .045*4*u*(1-u)};
  function poses(ap){ // reparto de los discos segun el formato
    return ap?{ab:[[-.8,.5,.5],[.8,.5,.5],[-.8,-1.0,.5],[.8,-1.0,.5]],eje:[0,-.25,-.5],su:[[-.85,.35],[.8,.2],[-.75,1.95],[.8,1.75]],ord:[2,3,0,1],d:10.2}
      :{ab:[[-2.45,.15,.4],[-.82,.15,.4],[.82,.15,.4],[2.45,.15,.4]],eje:[0,-.9,-.9],su:[[-2.2,.5],[-.5,1.25],[1.05,.2],[2.5,.95]],ord:[0,1,2,3],d:8.6}}
  const TUM=[q(-Math.PI/2+.0,0,.3),q(-Math.PI/2+.0,0,-.5),q(-Math.PI/2+.0,0,.12),q(-Math.PI/2+.0,0,.9)],FR=[q(0,.12,-.05),q(0,-.14,.04),q(0,.1,.05),q(0,-.1,-.04)];
  function camara(x,y,z,lx,ly,lz,f,roll){cam.position.set(x,y,z);cam.up.set(Math.sin(roll||0),Math.cos(roll||0),0);mira.set(lx,ly,lz);cam.lookAt(mira);cam.fov=f}
  function pinta(modo,p,o){ // o: {rect:[cx,cy,ancho] de la mancuerna en el ultimo fotograma; pant:[cx,cy,alto] del siguiente plano}, en px
    const ap=W/H<.8,P=poses(ap);let dx=0,dy=0;const enc=modo=='cambio'?S(0,.16,p):.55;
    for(let i=0;i<N+1;i++)for(let j=0;j<2;j++){const k=i*2+j,a=modo=='cambio'?C(.015+i*.012,.03+i*.012,p):.5,par=a>0&&a<1?(Math.sin(a*37)>0?1:.25):a;col.setScalar(.03+4.2*par);tubos.setColorAt(k,col);col.setScalar(.22*par);refl.setColorAt(k,col)}
    tubos.instanceColor.needsUpdate=refl.instanceColor.needsUpdate=true;
    foco.intensity=modo=='cambio'?L(420,900,enc):620;pol.material.opacity=0;
    if(modo=='cambio'){
      const ab=S(.25,.36,p),vuelta=[.655,.69,.725,.76],giro=L(.26,-.5,S(0,.25,p))+L(0,.62,S(.64,.84,p));
      man.rotation.set(0,0,0);eje.rotation.set(0,giro*(1-ab)+(p>.5?giro*S(.64,.76,p):0),0);
      const cae=C(.475,.555,p),sube=S(.62,.70,p);eje.position.set(L(0,P.eje[0],ab),0,L(0,P.eje[2],ab)*(1-sube));
      eje.position.y=sube>0?L(SUELO+.2,0,sube):L(L(0,P.eje[1],ab),SUELO+.2,1-bote(cae));if(p>.475&&p<.64)eje.rotation.y=L(0,.35,cae)+giro*sube;
      const ey=eje.rotation.y,ay=eje.position.y;
      discos.forEach((g,i)=>{const a0=.245+i*.012,a=S(a0,a0+.085,p),f=C(.465+P.ord[i]*.022,.55+P.ord[i]*.022,p),v=C(vuelta[i],vuelta[i]+.052,p),ve=v*v*(3-2*v);
        // en el eje
        pA.set(X[i]*Math.cos(ey),ay,-X[i]*Math.sin(ey)+eje.position.z);qA.setFromEuler(new T.Euler(0,Math.PI/2+ey,0));
        if(p<.6){pB.set(P.ab[i][0],P.ab[i][1]+Math.sin(p*60+i*1.7)*.03*a*(1-Math.min(1,f*9)),P.ab[i][2]);g.position.lerpVectors(pA,pB,a);g.position.z+=Math.sin(a*Math.PI)*.8;
          qB.copy(FR[i]);g.quaternion.slerpQuaternions(qA,qB,a);
          if(f>0){const b=bote(f);g.position.y=L(SUELO+.15,P.ab[i][1],b);g.position.x=L(P.ab[i][0],P.su[i][0],1-(1-f)**2);g.position.z=L(P.ab[i][2],P.su[i][1],1-(1-f)**2);g.quaternion.slerpQuaternions(FR[i],TUM[i],S(.12,.6,f));if(f>.55&&f<1){g.rotateX(Math.sin((f-.55)*40)*.1*(1-f)*2)}}}
        else if(v<=0){g.position.set(P.su[i][0],SUELO+.15,P.su[i][1]);g.quaternion.copy(TUM[i])}
        else{const s=i<2?-1:1,u=S(0,.6,ve),w=C(.6,1,ve),fu=X[i]+s*1.05*(1-w*w*w);pA.set(fu*Math.cos(ey),ay,-fu*Math.sin(ey)+eje.position.z);g.position.lerpVectors(pB.set(P.su[i][0],SUELO+.15,P.su[i][1]),pA,u);g.position.y+=Math.sin(u*Math.PI)*.45;g.quaternion.slerpQuaternions(TUM[i],qA,u);g.rotateZ((1-w)*1.2*s)}
      });
      tuercas.forEach((t,i)=>{const s=i?1:-1,o2=S(.24,.28,p)*(1-S(.8,.84,p));t.position.x=s*(1.22+.5*o2);t.rotation.x=o2*6;t.visible=o2<.98});
      // golpe: temblor y polvo
      let t=0;for(const g of[.511,.533,.555,.577,.52]){const d=(p-g)/.02;if(d>0&&d<1)t=Math.max(t,(1-d)**2)}for(const v of vuelta){const d=(p-v-.05)/.014;if(d>0&&d<1)t=Math.max(t,(1-d)*.45)}
      const d=C(.51,.66,p);if(d>0&&d<1){for(let i=0;i<np;i++){const z=ps[i],g=P.su[z[3]],e=1-(1-d)**3;pd[i*3]=g[0]+Math.cos(z[0])*z[1]*e;pd[i*3+1]=SUELO+.06+z[2]*e*(1-d*.6);pd[i*3+2]=g[1]+Math.sin(z[0])*z[1]*e*.8}pg.attributes.position.needsUpdate=true;pol.material.opacity=.5*(1-d)*Math.min(1,d*12)}
      const tx=Math.sin(p*9000)*.05*t,ty=-.09*t;
      // camara
      const a1=S(.0,.13,p),a2=S(.24,.36,p),a3=S(.46,.56,p),a4=S(.62,.80,p),v=C(.845,.985,p),d0=o&&o.rect?2.75*H/(o.rect[2]*2*Math.tan(17.5*Math.PI/180)):7;
      let D=L(d0,ap?8.6:6.2,a1);D=L(D,P.d,a2);let cy=L(0,ap?.35:.45,a1),ly=L(0,ap?.35:-.02,a1);cy=L(cy,ap?.1:.1,a2);ly=L(ly,ap?-.15:.15,a2);cy=L(cy,ap?3.4:2.5,a3);ly=L(ly,ap?-1.1:-1.1,a3);cy=L(cy,.5,a4);ly=L(ly,ap?.45:.1,a4);D=L(D,ap?8.9:6.4,a4);
      if(o&&o.rect){dx=(W/2-o.rect[0])*(1-a1);dy=(H/2-o.rect[1])*(1-a1)}
      if(!ap&&p>.02){dx-=W*.0}
      if(v<=0)camara(tx,cy+ty,D,0,ly+ty,0,35,tx*.12);
      else{ // vuelo por la sala hasta la pantalla
        const fp=o&&o.pant?o.pant:[W/2,H/2,H],dF=PH*H/(fp[2]*2*Math.tan(17.5*Math.PI/180)),e=v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2,z=L(D,PZ+dF,e),s=S(0,.28,v)*(1-S(.5,1,v));
        camara(Math.sin(e*5)*.55*s,L(cy,PY,S(0,1,e))+s*1.15,z,L(0,0,e),L(ly,PY,S(.0,.5,e)),Math.min(z-6,L(0,PZ,S(0,.3,e))),35+27*Math.sin(Math.PI*Math.min(1,v*1.02))*(1-S(.8,1,v)),Math.sin(v*Math.PI*2)*.05*s);
        dx=(W/2-fp[0])*S(.55,1,v);dy=(H/2-fp[1])*S(.55,1,v)}
    }else{ // calma: montada en el suelo, la camara la roza
      eje.position.set(0,SUELO+.62,0);eje.rotation.set(0,0,0);man.rotation.set(0,0,0);tuercas.forEach((t,i)=>{t.position.x=(i?1:-1)*1.22;t.visible=true;t.rotation.x=0});
      discos.forEach((g,i)=>{g.position.set(X[i],SUELO+.62,0);g.quaternion.copy(sitio[i])});
      const a=S(0,1,p),an=L(-1.18,1.12,a),D=ap?L(5.1,4.4,Math.sin(a*Math.PI)):L(2.9,3.5,Math.sin(a*Math.PI)),yy=SUELO+.62;
      camara(Math.sin(an)*D,yy+L(.5,.95,Math.sin(a*Math.PI)),Math.cos(an)*D,Math.sin(an)*.55,yy+(ap?.55:.1),0,35,0);if(!ap)dx=-W*.2}
    pant.visible=modo!=='calma';if(W>H){if(modo==='calma'){dx-=W*.2;dy-=H*.07}else{const q=S(.04,.12,p)*(1-S(.22,.28,p)),u=S(.645,.69,p)*(1-S(.835,.88,p)),t=S(.22,.28,p)*(1-S(.47,.52,p));dx-=W*.2*(q+u);dy-=H*(.06*(q+u)+.12*t)}}cam.aspect=W/H;if(dx||dy)cam.setViewOffset(W,H,dx,dy,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix();{const q=modo+(modo==='cambio'?(p<.86?p.toFixed(4):'v'):'')+W;if(q!==somb){somb=q;r.shadowMap.needsUpdate=true}}r.render(sc,cam)}
  const api={pinta,tam(w,h){W=w;H=h;r.setPixelRatio(dpr);r.setSize(w,h,false)},baja(){if(dpr>.8){dpr=Math.max(.75,dpr*.8);api.tam(W,H);return true}return false},dpr:()=>dpr,info:r.info,compila(){r.compile(sc,cam)}};
  return api};
})();
