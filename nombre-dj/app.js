(function(){"use strict";
// letra.js · coloca el nombre: elige líneas y anchura de letra para llenar cada superficie sin deformarla nunca
var ANCHOS = [62, 66, 70, 75, 80, 86, 92, 100, 108, 116, 125];
var medidor = document.createElement('canvas').getContext('2d');
var memoria = {};
function fam(s) { return '900 1000px N' + s + ',N100,"Arial Black",sans-serif'; }
function mide(t, s) {
  var k = s + '|' + t; if (memoria[k]) return memoria[k];
  medidor.font = fam(s); var m = medidor.measureText(t);
  return memoria[k] = { w: Math.max(1, m.width) / 1000, a: Math.max(m.actualBoundingBoxAscent || 690, 480) / 1000, d: Math.max(0, m.actualBoundingBoxDescent || 0) / 1000, i: (m.actualBoundingBoxLeft || 0) / 1000 };
}
function cortes(t, max) { // todas las formas de partir por espacios en 1..max líneas
  var p = t.trim().split(/\s+/), n = p.length, r = [];
  for (var b = 0; b < 1 << (n - 1); b++) {
    var l = [p[0]]; for (var i = 1; i < n; i++) if (b >> (i - 1) & 1) l.push(p[i]); else l[l.length - 1] += ' ' + p[i];
    if (l.length <= max) r.push(l);
  }
  return r;
}
// caja W×H: mismo cuerpo en todas las líneas y cada línea con la letra más ancha que cabe
function encaja(t, W, H, max, hueco) {
  var mejor = null; hueco = hueco === undefined ? 0.13 : hueco;
  cortes(t, max).forEach(function (ls) {
    var n = ls.length, alto = 0, S = 1e9;
    ls.forEach(function (l) { var m = mide(l, 62); alto += m.a + m.d; S = Math.min(S, W / m.w); });
    S = Math.min(S, H / (alto + (n - 1) * hueco));
    var area = 0, fil = ls.map(function (l) {
      var s = 62; ANCHOS.forEach(function (a) { if (mide(l, a).w * S <= W) s = a; });
      var m = mide(l, s); area += m.w * S * (m.a + m.d) * S; return { t: l, s: s, S: S, w: m.w * S, a: m.a * S, d: m.d * S };
    });
    if (!mejor || area > mejor.area) mejor = { area: area, fil: fil, S: S, alto: S * (alto + (n - 1) * hueco), hueco: hueco * S };
  });
  return mejor;
}
// filas a todo el ancho que llenan una altura: para el cartel. Cada fila mide lo mismo de ancho y cambia de altura
function pila(t, W, H, hueco) {
  var mejor = null;
  cortes(t, 3).forEach(function (ls) {
    var alt = function (s) { return ls.reduce(function (z, l) { var m = mide(l, s); return z + (m.a + m.d) * W / m.w + hueco; }, 0); };
    for (var k = 1; k <= 7; k++) for (var ini = 0; ini < ANCHOS.length; ini++) {
      var tot = 0, fil = [];
      for (var j = 0; j < k; j++) {
        var s = ANCHOS[Math.min(ANCHOS.length - 1, k === 1 ? ini : Math.round(ini + (ANCHOS.length - 1 - ini) * j / (k - 1)))]; tot += alt(s);
        ls.forEach(function (l) { var m = mide(l, s); fil.push({ t: l, s: s, S: W / m.w, a: m.a * W / m.w, d: m.d * W / m.w }); });
      }
      tot -= hueco; if (tot > H) continue;
      var may = Math.max.apply(0, fil.map(function (f) { return f.a; })), nota = tot / H * 2.2 + may / H * 1.4 - (k > 4 ? (k - 4) * .12 : 0);
      if (!mejor || nota > mejor.nota) mejor = { nota: nota, fil: fil, tot: tot };
    }
  });
  if (!mejor) { var e = encaja(t, W, H, 3); mejor = { fil: e.fil, tot: e.alto }; }
  return mejor;
}
function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---- pantalla de la sala: rojo = letra, verde = número de letra (para encenderlas de una en una) ----
var cLed = lienzo(1024, 512), xLed = cLed.getContext('2d');
var cRej = lienzo(128, 64), xRej = cRej.getContext('2d', { willReadFrequently: true });
function pintaLed(t, arriba) {
  var x = xLed, W = 1024, H = 512; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  var r = { x: W / 2, y: H * .4 }; if (!t.trim()) return r;
  var alt = H * (arriba ? .74 : .84), e = encaja(t, W * .925, alt, 3), y = H * (arriba ? .05 : .08) + (alt - e.alto) / 2, k = 0, orden = t.replace(/\s+/g, ' ').trim();
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  e.fil.forEach(function (f) {
    x.font = '900 ' + f.S + 'px N' + f.s + ',N100,"Arial Black",sans-serif'; var x0 = (W - f.w) / 2, b = y + f.a, L = Array.from(f.t);
    x.globalCompositeOperation = 'source-over'; var ac = '';
    L.forEach(function (c, i) { var a = x.measureText(ac).width; ac += c; var z = x.measureText(ac).width; x.fillStyle = 'rgb(0,' + (k + i + 1) * 12 + ',0)'; x.fillRect(Math.floor(x0 + a), Math.floor(y - 8), Math.ceil(z - a) + 1, Math.ceil(f.a + f.d + 16)); });
    x.globalCompositeOperation = 'lighter'; x.fillStyle = '#f00'; x.fillText(f.t, x0, b); k += L.length + 1; y += f.a + f.d + e.hueco;
  });
  x.globalCompositeOperation = 'source-over';
  // el punto encendido más cercano al centro: por ahí entra la cámara
  xRej.imageSmoothingQuality = 'high'; xRej.drawImage(cLed, 0, 0, 128, 64); var d = xRej.getImageData(0, 0, 128, 64).data, m = 1e9;
  for (var j = 4; j < 40; j++) for (var i = 20; i < 108; i++) if (d[(j * 128 + i) * 4] > 225) { var q = (i - 64) * (i - 64) * .6 + (j - 24) * (j - 24); if (q < m) { m = q; r = { x: (i + .5) * 8, y: (j + .5) * 8 }; } }
  return r;
}

// ---- galleta del vinilo (solo tinta; el papel lo pone la foto) ----
var cGal = lienzo(1024, 1024), xGal = cGal.getContext('2d');
function pintaGalleta(t) {
  var x = xGal, C = 512; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = x.strokeStyle = '#fff';
  x.lineWidth = 5; x.beginPath(); x.arc(C, C, 486, 0, 7); x.stroke();
  var e = encaja(t, 660, 228, 2, .1), y = 186 + (228 - e.alto) / 2; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  e.fil.forEach(function (f) { x.font = '900 ' + f.S + 'px N' + f.s + ',N100,sans-serif'; x.fillText(f.t, C, y + f.a); y += f.a + f.d + e.hueco; });
  x.font = '700 34px Texto,sans-serif'; x.fillText('LADO A', C - 262, C + 14); x.fillText('124 BPM', C + 262, C + 14);
  x.lineWidth = 3; x.beginPath(); x.moveTo(C - 330, 640); x.lineTo(C + 330, 640); x.stroke(); x.font = '700 40px Texto,sans-serif'; x.fillText('33 1/3 RPM', C, 706);
  // el nombre da la vuelta al borde: se lee en cualquier giro
  x.font = '900 62px N100,sans-serif'; var u = t + '  ·  ', w = x.measureText(u).width, R = 424, n = Math.max(1, Math.round(1.18 * Math.PI * R / w)), arc = 1.18 * Math.PI, esp = arc * R / n / w, a = Math.PI / 2 + arc / 2;
  var todo = ''; for (var i = 0; i < n; i++) todo += u; todo = todo.replace(/\s+·\s+$/, ''); var L = Array.from(todo), tot = x.measureText(todo).width, g = arc - .1, esc = g * R / tot, ac = 0;
  a = Math.PI / 2 + g / 2; var fz = Math.min(1, esc); x.font = '900 ' + 62 * fz + 'px N100,sans-serif'; tot = x.measureText(todo).width; var suelto = (g * R - tot) / L.length;
  L.forEach(function (c) { var q = x.measureText(c).width; x.save(); x.translate(C, C); x.rotate(a - (ac + q / 2) / R - Math.PI / 2); x.fillText(c, 0, R + 20 * fz); x.restore(); ac += q + suelto; });
}

// ---- cartel ----
var cCar = lienzo(768, 1152), xCar = cCar.getContext('2d');
function pintaCartel(t, fecha) {
  var x = xCar, W = 768, H = 1152, m = 40; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  x.font = '700 38px Texto,sans-serif'; x.textAlign = 'left'; x.fillText(fecha, m, 76); x.textAlign = 'right'; x.fillText('[Ejemplo]', W - m, 76); x.fillRect(m, 98, W - 2 * m, 7);
  var alto = 850, p = pila(t, W - 2 * m, alto, 20), y = 132 + (p.fil.length > 1 ? 0 : (alto - p.tot) / 2), ex = p.fil.length > 1 ? Math.min(26, (alto - p.tot) / (p.fil.length - 1)) : 0;
  x.textAlign = 'left'; p.fil.forEach(function (f) { x.font = '900 ' + f.S + 'px N' + f.s + ',N100,sans-serif'; x.fillText(f.t, m, y + f.a); y += f.a + f.d + 20 + ex; });
  x.fillRect(0, 1022, W, 130); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.font = '900 72px N62,sans-serif'; x.textAlign = 'left'; x.fillText('TODA LA NOCHE', m, 1113); x.textAlign = 'right'; x.fillText('124 BPM', W - m, 1113);
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
}

// una línea: la letra más ancha que cabe hasta «ancha» y, si ni la estrecha cabe, más pequeña
function unaLinea(el, t, W, S, ancha) { var s = 62; ANCHOS.forEach(function (a) { if (a <= ancha && mide(t, a).w * S <= W) s = a; }); var w = mide(t, s).w; if (w * S > W) S = W / w; el.style.fontFamily = 'N' + s + ',N100,sans-serif'; el.style.fontSize = S.toFixed(2) + 'px'; return S; }
// ---- nombre en la página (web del móvil, panel, titular final): mismas letras, en HTML ----
function ponNombre(el, t, W, H, max) {
  var e = encaja(t, W, H, max || 2, .1); el.textContent = '';
  e.fil.forEach(function (f, i) { var s = document.createElement('span'); s.textContent = f.t; s.style.fontFamily = 'N' + f.s + ',N100,sans-serif'; s.style.fontSize = f.S.toFixed(2) + 'px'; s.style.lineHeight = ((f.a + f.d + (i ? e.hueco : 0)) / f.S).toFixed(3); el.appendChild(s); });
}

// imagen.js · un solo lienzo a pantalla completa. Cada escena es una foto con su profundidad y su mapa de luz;
// lo que cambia (el nombre) se pinta dentro con la perspectiva de la foto y la luz que saldría de verdad.
var LIMA = [0.571, 1.0, 0.052]; // #C7FF40 en lineal
var VERT = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
var COMUN = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uRes,uPar,uC,uSo2; uniform float uT,uGol,uAl,uDol,uDp,uAmb,uSom,uDpr,uLad; uniform sampler2D tF,tA,tR; uniform vec4 uCam,uAt,uCaja; uniform mat2 uM; uniform vec3 uCol;
out vec4 o;
float azar(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float luzA(vec2 u){u=clamp(u,.003,.997);float v=texture(tA,vec2(u.x*.5,u.y*uAt.x)).r;v*=v;return v*v;}
float proA(vec2 u){u=clamp(u,.003,.997);return texture(tA,vec2(.5+u.x*.5,u.y*uAt.x)).r;}
float recA(vec2 u){vec2 k=(u-uCaja.xy)/(uCaja.zw-uCaja.xy);if(k.x<0.||k.y<0.||k.x>1.||k.y>1.)return 0.;return texture(tA,vec2(k.x*uAt.y,uAt.z+k.y*uAt.w)).r;}
vec2 mueve(vec2 u,float d){return u+(d-uDp)*(uPar-uDol*(u-uC));}
vec2 entra(vec2 px,out float d){vec2 u=uCam.xy+uM*(px-uCam.zw);d=proA(u);d=proA(mueve(u,d));d=proA(mueve(u,d));return mueve(u,d);}
vec2 pix(){return vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);}
void sale(vec3 c,vec2 px){vec2 q=px/uRes;float so=1.-uSom*smoothstep(uSo2.x,uSo2.y,q.y)*(1.-uLad*smoothstep(.54,.88,q.x));c*=mix(so,so*so,uLad);c=1.-exp(-max(c,0.)*1.35);c=sqrt(c);c+=(azar(floor(px/max(1.,uDpr*.75))+floor(uT*24.)*7.13)-.5)*.034;o=vec4(clamp(c,0.,1.)*uAl,uAl);}
`;
var SALA = COMUN + `
uniform sampler2D tN,tV; uniform mat3 uH; uniform vec2 uGr; uniform float uL[24],uVie,uInv,uEnc,uBra,uFuer,uAsp; uniform vec2 uCel;
float celda(vec2 c,vec2 id){float v=smoothstep(.22,.62,textureLod(tN,c,2.6).r);int i=int(texelFetch(tN,ivec2(clamp(c,0.,.999)*vec2(1024.,512.)),0).g*255./12.+.5);v*=i>0&&i<24?uL[i-1]:1.;v=max(v,smoothstep(.22,.62,textureLod(tV,c,2.6).r)*uVie);
 v=mix(v,1.-min(v,1.),uInv);if(uFuer>0.&&all(lessThan(abs(id-uCel),vec2(.5))))v=max(v,uFuer);return v;}
void main(){vec2 px=pix();float d;vec2 u=entra(px,d);
 float cerca=smoothstep(.12,.6,d);
 float ola=texture(tR,vec2(u.x*2.3,d*.7)).r*6.28; u.y+=cerca*(1.-uFuer)*uBra*(.0032*(sin(uT*12.985+ola*.6)*.5-.2)+.0016*sin(uT*6.49+ola*2.)); u.x+=cerca*(1.-uFuer)*uBra*.0014*sin(uT*3.25+ola);
 vec3 f=texture(tF,clamp(u,.002,.998)).rgb;f*=f;float L=luzA(u),rec=recA(u);
 vec3 h=uH*vec3(u,1.);vec2 l=h.xy/h.z;vec2 lc=clamp(l,0.,1.);
 // luz que da la pantalla a cada parte de la sala según lo que hay encendido encima
 float z=textureLod(tN,vec2(mix(.5,lc.x,.82),.45),6.6).r;z=mix(z,.95-z*.6,uInv);float I=uEnc*(.10+z*1.95)*(.74+.42*uGol);
 float hu=texture(tR,u*vec2(1.3,1.9)+vec2(uT*.011,-uT*.017)).r*texture(tR,u*vec2(2.6,3.1)-vec2(uT*.019,uT*.012)).r*2.4;
 float lejos=1.-smoothstep(.05,.45,d);vec3 luz=uCol*L*I*mix(1.,.30+hu*1.25,lejos)*.40;
 vec3 c=f*uAmb+luz;
 vec2 g=l*uGr,id=floor(g),ce=(id+.5)/uGr,q=fract(g)-.5;vec2 w=fwidth(g);float ap=max(w.x,w.y),r=length(q);
 vec2 e=min(l,1.-l)/max(fwidth(l),1e-6);float den=clamp(min(e.x,e.y)+.5,0.,1.);
 if(den>0.&&rec>.004){
  float v=celda(ce,id);
  float fino=smoothstep(.30,.62,ap);float bor=mix(.15,max(ap*1.2,.012),uFuer);float ra=mix(.435,.40,uFuer);float punto=smoothstep(ra+bor*.5,ra-bor*.5,r);
  float disco=punto*mix(1.+.55*(1.-r*2.3),1.,uFuer);float m=mix(disco,.56,fino);
  float vb=v; if(fino>0.)vb=mix(v,smoothstep(.12,.75,textureLod(tN,l,2.4).r)*mix(1.,min(v,1.6),step(.01,v))*(1.-uInv)+uInv*v,fino*.0);
  float mod=.965+.035*step(.5,fract((id.x+id.y*3.)/16./2.));
  vec3 enc=mix(uCol,vec3(1.),clamp(v-1.,0.,1.)*.7)*vb*m*(1.75+.6*uGol)*mod*uEnc;
  vec3 ap0=vec3(.0032,.0036,.0034)*(.6+.8*punto);
  float bl=(textureLod(tN,l,3.6).r*.55+textureLod(tN,l,5.2).r*.5)*(1.-uInv);
  vec3 led=ap0+enc+uCol*bl*.17*uEnc*(1.-uFuer);
  vec2 cab=abs(fract(l*vec2(8.,4.))-.5);led*=1.-.35*smoothstep(.5-.006,.5,max(cab.x,cab.y))*(1.-uFuer);
  c=mix(c,led,rec*den);
 }
 // resplandor: se come un poco los bordes de quien está delante
 vec2 df=(l-lc)*vec2(uAsp,1.);float ha=exp(-length(df)*5.2);float b=textureLod(tN,lc,5.6).r*.6+textureLod(tN,lc,7.).r*.6;b=mix(b,.8,uInv);
 c+=uCol*b*ha*(.075+.06*uGol)*uEnc*(1.-uFuer)*mix(1.,.55,cerca);
 sale(c,px);}
`;
var CALLE = COMUN + `
uniform sampler2D tC; uniform mat3 uH4[6]; uniform int uN; uniform float uFar,uFla,uBor,uSer;
int cual(vec2 u,out vec2 q){for(int i=0;i<6;i++){if(i>=uN)break;vec3 h=uH4[i]*vec3(u,1.);q=h.xy/h.z;if(q.x>-.03&&q.y>-.03&&q.x<1.03&&q.y<1.03)return i;}q=vec2(.5,.02);return -1;}
vec3 barre(vec2 px){vec2 u=uCam.xy+uM*(px-uCam.zw);u=mueve(u,proA(u));vec3 f=textureLod(tF,clamp(u,.002,.998),1.).rgb;f*=f;float rec=recA(u);vec3 c=f*(.35+1.05*sqrt(f))*uAmb;vec2 q;int i=cual(u,q);float t=i<0?0.:smoothstep(.25,.75,textureLod(tC,clamp(q,.001,.999),1.5).r);return mix(c,mix(uCol*.86,vec3(.0075),t)*f.g*1.75*uAmb,rec);}
vec3 mira(vec2 px){float d;vec2 u=entra(px,d);vec3 f=texture(tF,clamp(u,.002,.998)).rgb;f*=f;float rec=recA(u),L=luzA(u);vec2 q;int qi=cual(u,q);
 f=f*(.35+1.05*sqrt(f));vec3 c=f*uAmb;
 if(rec>.004){vec2 t=1.6/vec2(textureSize(tF,0));float s0=texture(tF,clamp(u,.002,.998)).g;s0*=s0;float sx=texture(tF,u+vec2(t.x,0.)).g,sy=texture(tF,u+vec2(0.,t.y)).g,s1=sqrt(s0);vec2 arr=vec2(sx-s1,sy-s1);
  vec3 p=uCol*vec3(.92,.9,1.);float tin=0.;
  if(qi>=0){q+=arr*.055;float k=texture(tC,clamp(q,.001,.999)).r;tin=smoothstep(.25,.75,k);float des=texture(tR,q*vec2(11.,15.)+float(qi)*.37).r;tin*=1.-.75*smoothstep(.020,.075,length(arr))*smoothstep(.35,.75,des);}
  vec3 papel=mix(p*.92,vec3(.0075),tin);float br=smoothstep(.55,1.,s1)*.045;c=mix(c,(papel*s0*1.75+br*s0)*uAmb,rec);}
 c+=uCol*L*.30*uAmb;
 vec2 z=px/uRes;float x=(u.x-uFar)/.17;float ba=exp(-x*x)*uSer;c*=1.+ba*1.9;c+=f*ba*.25;
 float fl=uFla*exp(-dot(z-vec2(.5,.42),(z-vec2(.5,.42))*vec2(1.2,1.))*2.2);c=c*(1.+fl*7.)+vec3(fl*fl*1.3);return c;}
void main(){vec2 px=pix();vec3 c=vec3(0.);
 if(uBor<.004)c=mira(px);else{for(int i=0;i<7;i++){float k=(float(i)+azar(px+float(i)))/7.-.5;c+=barre(px+vec2(k*uBor*uRes.x,0.));}c/=7.;}
 sale(c,px);}
`;
var DISCO = COMUN + `
uniform sampler2D tG; uniform mat3 uHp; uniform vec2 uCen; uniform float uRg,uRv,uAng,uTex,uBor,uFoco,uDes,uPla; uniform vec3 uOjo;
vec3 mira(vec2 px){vec3 q=uHp*vec3(px,1.);if(q.z<=1e-5)return vec3(0.);vec2 p=q.xy/q.z;
 vec2 u=uCen+p*.5;float r=length(p);
 float lod=uDes*abs(q.z-uFoco)/uFoco;vec2 du=fwidth(u)*vec2(textureSize(tF,0));float base=max(0.,log2(max(du.x,du.y)));
 vec3 f=textureLod(tF,clamp(u,.002,.998),base+lod).rgb;f*=f;
 vec2 b=min(u,1.-u);float den=smoothstep(0.,.10,min(b.x,b.y));
 vec3 c=f*uAmb*1.25;
 float an=atan(p.y,p.x);
 if(r<uRv){// surcos: el brillo se queda quieto con la luz y tiembla con el giro
  float g=texture(tR,vec2((an+uAng)*.4775,r*3.1)).r,g2=texture(tR,vec2((an+uAng)*.159,r*9.)).r;float lu=dot(f,vec3(.333));
  c*=1.+(g-.5)*.55+(g2-.5)*.35;c+=uCol*lu*(.20+1.5*uGol)*smoothstep(uRg,uRg*1.25,r)*.75;}
 float wr=fwidth(r);float ga=smoothstep(uRg+wr*.7,uRg-wr*.7,r);
 if(ga>0.){float rec=recA(u);float cs=cos(-uAng),sn=sin(-uAng);vec2 k=mat2(cs,sn,-sn,cs)*p/uRg*.4925+.5;vec2 dk=vec2(fwidth(r)/uRg*512.);float lk=max(0.,log2(max(dk.x,.001)))+lod;
  float t=smoothstep(.28,.72,textureLod(tG,k,lk).r)*uTex;float som=mix(1.,f.g*1.18,uPla);
  vec3 pap=mix(uCol*mix(1.55,.92,uPla),vec3(.008),t)*som;float br=pow(max(0.,1.-length(p-vec2(-.10,-.16))*2.4),2.)*.10*uPla;pap+=br;
  c=mix(c,mix(f*uAmb*1.25,pap,mix(1.,rec,uPla)),ga);}
 return c*den;}
void main(){vec2 px=pix();vec3 c=vec3(0.);
 if(uBor<.004)c=mira(px);else{for(int i=0;i<5;i++){float k=(float(i)+azar(px+float(i)))/5.-.5;c+=mira(px+vec2(k*uBor*uRes.x,0.));}c/=5.;}
 sale(c,px);}
`;
var PLANO = COMUN + `
uniform vec3 uUi; uniform float uDes;
void main(){vec2 px=pix();float d;vec2 u=entra(px,d);float lej=1.-smoothstep(uDp-.35,uDp-.05,d);
 vec3 f=textureLod(tF,clamp(u,.002,.998),uDes*lej).rgb;f*=f;float L=luzA(u),rec=recA(u);
 vec2 q=px/uRes-.5;float vi=1.-dot(q,q)*.9;
 vec3 c=f*uAmb*vi*mix(1.,.62,lej)+uUi*L*(.62+.2*uGol);c=mix(c,uUi*.02,rec);sale(c,px);}
`;

function Imagen(cv) {
  var gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  var P = {}, T = {}, yo = { gl: gl, T: T };
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); return x; }
  function prog(n, fs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); P[n] = { p: p, u: {} }; }
  // varias escenas a la vez y en segundo plano (KHR_parallel_shader_compile): la página no se para mientras se escribe
  yo.prepara = function (ns) {
    var ex = gl.getExtension('KHR_parallel_shader_compile'), F = { sala: SALA, calle: CALLE, disco: DISCO, plano: PLANO };
    var l = ns.filter(function (n) { return !P[n]; }).map(function (n) { var p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, F[n]]].map(function (q) { var x = gl.createShader(q[0]); gl.shaderSource(x, q[1]); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return { n: n, p: p, h: hs }; });
    return new Promise(function (ok, no) { (function mira() {
      if (ex && !gl.isContextLost() && l.some(function (q) { return !gl.getProgramParameter(q.p, ex.COMPLETION_STATUS_KHR); })) return setTimeout(mira, 40);
      for (var i = 0; i < l.length; i++) { if (!gl.getProgramParameter(l[i].p, gl.LINK_STATUS) && !gl.isContextLost()) return no(new Error(l[i].n + ': ' + gl.getProgramInfoLog(l[i].p) + gl.getShaderInfoLog(l[i].h[1]))); P[l[i].n] = { p: l[i].p, u: {} }; } ok();
    })(); });
  };
  yo.monta = function (n) { if (!P[n]) prog(n, { sala: SALA, calle: CALLE, disco: DISCO, plano: PLANO }[n]); };
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  yo.tex = function (n, src, op) {
    op = op || {}; if (!T[n]) T[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T[n]);
    gl.texImage2D(gl.TEXTURE_2D, 0, op.gris ? gl.R8 : gl.RGBA8, op.gris ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, src);
    var w = op.repite ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    if (op.mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, op.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  // ruido suave que se repite, para el humo, los surcos y la tinta gastada
  (function () { var n = 128, a = new Float32Array(n * n), i, o, s = 7; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (o = 0; o < 4; o++) { var c = 4 << o, g = [], k = .5 / (1 << o); for (i = 0; i < c * c; i++) g.push(r()); for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var u = x / n * c, v = y / n * c, X = Math.floor(u), Y = Math.floor(v); u -= X; v -= Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var q = function (p, q) { return g[(q % c) * c + p % c]; }; a[y * n + x] += k * ((q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - v) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * v); } }
    var mi = 9, ma = -9; a.forEach(function (v) { mi = Math.min(mi, v); ma = Math.max(ma, v); }); var c2 = lienzo(n, n), x2 = c2.getContext('2d'), d = x2.createImageData(n, n); for (i = 0; i < n * n; i++) { var v2 = (a[i] - mi) / (ma - mi) * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v2; d.data[i * 4 + 3] = 255; } x2.putImageData(d, 0, 0); yo.tex('ruido', c2, { repite: true, mip: true }); })();
  function pon(pr, k, v) {
    var l = pr.u[k]; if (l === undefined) { l = pr.u[k] = gl.getUniformLocation(pr.p, k); } if (!l) return;
    if (typeof v === 'number') { if (k === 'uN') gl.uniform1i(l, v); else gl.uniform1f(l, v); } else if (k === 'uM') gl.uniformMatrix2fv(l, false, v); else if (k === 'uH' || k === 'uHp' || k === 'uH4') gl.uniformMatrix3fv(l, false, v); else if (k === 'uL') gl.uniform1fv(l, v); else gl['uniform' + v.length + 'fv'](l, v);
  }
  // pinta(programa, texturas {uniform: nombre}, uniforms)
  yo.pinta = function (n, tx, un) {
    var pr = P[n]; if (!pr) return; gl.useProgram(pr.p); var i = 0;
    for (var k in tx) { if (!T[tx[k]]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[tx[k]]); var l = pr.u[k]; if (l === undefined) l = pr.u[k] = gl.getUniformLocation(pr.p, k); gl.uniform1i(l, i); i++; }
    for (k in un) pon(pr, k, un[k]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  };
  yo.limpia = function (w, h) { gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); };
  return yo;
}

// ---- cuatro puntos: de rectángulo 0-1 a cuadrilátero, y su inversa ----
function homo(q) { // q = 4 esquinas [x,y] (ai, ad, bd, bi) -> matriz fila-mayor que lleva (0-1) a q
  var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
  var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, de = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / de, h = (dx1 * dy3 - dx3 * dy1) / de;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
function inversa(m) { var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8], A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C); return [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D]; }
function porCol(m) { return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; }
function matrizCss(q, w, h) { var m = homo(q); return 'matrix3d(' + [m[0] / w, m[3] / w, 0, m[6] / w, m[1] / h, m[4] / h, 0, m[7] / h, 0, 0, 1, 0, m[2], m[5], 0, 1].map(function (v) { return Math.abs(v) < 1e-9 ? 0 : +v.toFixed(9); }).join(',') + ')'; }

// pagina.js · nombre, recorrido de cámara, pantallas que se tocan, bombo, historia y contacto
var TEL = '34600235411', GEO = {"sala_9":{"w":1242,"h":2208,"aw":1242,"ah":1632,"mh":1104,"caja":[0.21494708994708994,0.29129464285714285,0.9001322751322751,0.5293898809523809],"rec":[850,524],"q":[[0.22553,0.31897],[0.88924,0.29952],[0.89034,0.50955],[0.22553,0.5082]],"dp":0.063},"vinilo":{"w":1600,"h":1600,"aw":1600,"ah":1268,"mh":800,"caja":[0.353515625,0.35498046875,0.64404296875,0.6455078125],"rec":[464,464],"cen":[0.49907,0.50033],"rg":0.28471,"rv":0.853,"dp":0.5},"calle_9":{"w":1242,"h":2208,"aw":1242,"ah":2888,"mh":1104,"caja":[0.14087301587301587,0.06956845238095238,0.8538359788359788,0.8761160714285714],"rec":[884,1780],"qs":[[[0.16287,0.08993],[0.53772,0.17807],[0.53767,0.47477],[0.16188,0.46537]],[[0.61243,0.19692],[0.83349,0.24981],[0.83295,0.48285],[0.61243,0.4767]],[[0.16103,0.4923],[0.53659,0.49639],[0.53641,0.7849],[0.1636,0.85617]],[[0.61376,0.4977],[0.83236,0.50004],[0.83393,0.72725],[0.61376,0.76895]]],"dp":0.705},"movil_9":{"w":1080,"h":1920,"aw":1080,"ah":2016,"mh":960,"caja":[0.2804232804232804,0.23065476190476192,0.716931216931217,0.7793898809523809],"rec":[470,1052],"q":[[0.29088,0.23884],[0.70701,0.23884],[0.70701,0.75859],[0.29412,0.75957]],"dp":0.902},"portatil_16":{"w":1920,"h":1080,"aw":1920,"ah":1046,"mh":540,"caja":[0.2942708333333333,0.18716931216931218,0.7046130952380952,0.6521164021164021],"rec":[786,502],"q":[[0.30432,0.19577],[0.69494,0.19577],[0.69494,0.63228],[0.30432,0.63228]],"dp":0.569},"sala_16":{"w":2048,"h":1152,"aw":2048,"ah":964,"mh":576,"caja":[0.34561011904761907,0.25727513227513227,0.6863839285714286,0.591931216931217],"rec":[696,384],"q":[[0.35565,0.29259],[0.67508,0.26573],[0.67664,0.57106],[0.35565,0.5725]],"dp":0.098},"portatil_9":{"w":1080,"h":1920,"aw":1080,"ah":1500,"mh":960,"caja":[0.13822751322751323,0.27232142857142855,0.8604497354497355,0.5524553571428571],"rec":[780,536],"q":[[0.14849,0.28051],[0.85054,0.28051],[0.84505,0.53274],[0.1544,0.53274]],"dp":0.459},"movil_16":{"w":1920,"h":1080,"aw":1920,"ah":1442,"mh":540,"caja":[0.5725446428571429,0.09259259259259259,0.7972470238095238,0.9252645502645502],"rec":[430,898],"q":[[0.58264,0.10119],[0.78757,0.10119],[0.78757,0.90531],[0.58358,0.90346]],"dp":0.98},"calle_16":{"w":2048,"h":1152,"aw":2048,"ah":1514,"mh":576,"caja":[0.08444940476190477,0.08134920634920635,0.9360119047619048,0.8935185185185185],"rec":[1744,934],"qs":[[[0.10549,0.102],[0.34321,0.18007],[0.3426,0.81146],[0.10465,0.87372]],[[0.37277,0.19014],[0.53683,0.24286],[0.53683,0.76091],[0.37277,0.80101]],[[0.5576,0.24343],[0.67395,0.32701],[0.67415,0.72472],[0.55772,0.75327]],[[0.70616,0.30013],[0.77567,0.32199],[0.77567,0.69786],[0.68705,0.7211]],[[0.78922,0.32446],[0.85438,0.34512],[0.85507,0.67695],[0.78994,0.69373]],[[0.86426,0.34818],[0.91455,0.36447],[0.91617,0.66096],[0.86627,0.67393]]],"dp":0.722}};
var R = document.documentElement, $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, dedo = matchMedia('(pointer: coarse)').matches;
var MAX = 18, POR_DEFECTO = 'TU NOMBRE', nombre = '', visto = '';
var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, seg = function (s, a, b) { return lim((s - a) / (b - a), 0, 1); }, mez = function (a, b, t) { return a + (b - a) * t; };
var sua = function (t) { return t * t * (3 - 2 * t); }, sale3 = function (t) { return 1 - Math.pow(1 - t, 3); }, ent = function (t) { return t * t * t; };
var ahora = function () { return window.__reloj !== undefined ? window.__reloj : performance.now() / 1000; };

// ================= nombre =================
function limpia(t) { return Array.from(String(t).normalize('NFC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u2028-\u202e]/g, '')).slice(0, MAX).join(''); }
function deEnlace() { var h = location.hash.slice(1); if (!h || document.getElementById(h) && /^[a-z]/.test(h)) return ''; try { h = decodeURIComponent(h.replace(/\+/g, ' ')); } catch (e) {} return limpia(h.replace(/_/g, ' ')).trim(); }
function enlace(n) { return location.href.split('#')[0] + (n ? '#' + encodeURIComponent(n).replace(/%20/g, '_').replace(/\.$/, '%2E') : ''); }
var LED = { on: new Float32Array(24).fill(9), entrada: { x: 512, y: 200 }, vie: -9, golpe: -9, listo: false }, img, sucias = {}, tGalleta = 0;
function letras(t) { return Array.from(t.replace(/\s+/g, ' ').trim()); }
function muestra(t, golpe) { // pinta el nombre en la pantalla de la sala; las letras nuevas entran parpadeando
  var a = letras(visto), b = letras(t), n = ahora(), i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (img && LED.listo) { img.tex('ledv', cLed, { mip: true }); LED.vie = n; }
  visto = t; LED.entrada = pintaLed(t, true); for (var k = i; k < 24; k++) LED.on[k] = quieto ? -9 : n; if (golpe) LED.golpe = n;
  if (img) { img.tex('led', cLed, { mip: true }); LED.listo = true; }
  clearTimeout(tGalleta); tGalleta = setTimeout(resto, golpe ? 140 : 0);
}
function resto() { // galleta, cartel y los textos en HTML
  var t = visto.trim() || POR_DEFECTO; pintaGalleta(t); pintaCartel(t, CAL.corta(CAL.f[1])); if (img) { img.tex('gal', cGal, { mip: true }); img.tex('car', cCar, { mip: true }); }
  ponNombre($('#w-nom'), t, 300, 190, 3); [['#w-marca', t, 140, 17, 92], ['#w-con', 'Contratar a ' + t, 298, 25, 80], ['#p-marca', t, innerWidth / innerHeight < .85 ? 336 : 760, 36, 86]].forEach(function (q) { var e = $(q[0]); e.textContent = q[1]; unaLinea(e, q[1], q[2], q[3], q[4]); });
  var ca = campo.clientWidth - 82, ct = nombre || campo.placeholder, cs = unaLinea(campo, ct, ca, 25, 92); campo.style.letterSpacing = '';
  if (cs < 16) { campo.style.fontSize = '16px'; campo.style.letterSpacing = (ca * (1 - 16 / cs) / Array.from(ct).length).toFixed(2) + 'px'; } // por debajo de 16 px el iPhone amplía la página al tocar
  var f = $('#fin-t'), v = nombre.trim(), W = Math.min(innerWidth - 2 * parseFloat(getComputedStyle(f.parentNode).paddingLeft), 900), vert = innerWidth / innerHeight < .85; f.textContent = '';
  if (v) { var s = document.createElement('span'); s.className = 'n'; ponNombre(s, v, vert ? W : innerWidth * .345, innerHeight * (vert ? .115 : .15), 2); f.appendChild(s); }
  ['¿Lo hacemos?'].forEach(function (x) { var s = document.createElement('span'), i = document.createElement('i'); i.textContent = x; s.appendChild(i); f.appendChild(s); });
  $('#cta').href = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(v ? 'Hola Andy, soy ' + v + '. He visto mi nombre en la pantalla y me interesa la web y el panel.' : 'Hola Andy, pincho y me interesa la web y el panel que he visto.');
  $('#hist1').hidden = $('#borra').hidden = !v; R.classList.toggle('con-nombre', !!v); foto = null;
}
var campo = $('#nombre'), solo = 0;
function pon(t, desde) { nombre = limpia(t); if (campo.value !== nombre && desde !== 'campo') campo.value = nombre; clearTimeout(solo); muestra(nombre.trim() ? nombre : '', desde === 'campo'); if (desde !== 'enlace') try { history.replaceState(null, '', enlace(nombre.trim())); } catch (e) {} if (!nombre.trim()) solo = setTimeout(escribeSola, 700); }
function escribeSola() { if (nombre.trim()) return; if (quieto) return muestra(POR_DEFECTO); var i = 0; (function va() { if (nombre.trim()) return; i++; muestra(POR_DEFECTO.slice(0, i), true); if (i < POR_DEFECTO.length) solo = setTimeout(va, POR_DEFECTO[i] === ' ' ? 60 : 115); })(); }
campo.addEventListener('input', function () { pon(campo.value, 'campo'); });
campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); campo.blur(); } });
// en el ordenador basta con empezar a teclear
addEventListener('keydown', function (e) { if (dedo || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ' || S > .6 || /^(INPUT|BUTTON|A)$/.test(document.activeElement.tagName)) return; campo.focus({ preventScroll: true }); });
$('#borra').addEventListener('click', function () { pon(''); campo.focus(); });
addEventListener('hashchange', function () { var n = deEnlace(); if (n && n !== nombre) pon(n, 'enlace'); });
// con el teclado del móvil abierto, el campo se coloca justo debajo de la pantalla de la sala
function altoCampo() { var v = window.visualViewport, h = v ? v.height : innerHeight; R.style.setProperty('--ty', Math.round(Math.min(h - 80, (SALA_B || 280) + 22)) + 'px'); }
var SALA_B = 0;
campo.addEventListener('pointerdown', function () { if (dedo && innerWidth / innerHeight < .85) { R.classList.add('escribe'); altoCampo(); } });
campo.addEventListener('focus', function () { if (dedo && innerWidth / innerHeight < .85) { R.classList.add('escribe'); altoCampo(); setTimeout(function () { if (scrollY > 4) scrollTo(0, 0); altoCampo(); }, 60); } });
campo.addEventListener('blur', function () { R.classList.remove('escribe'); });
if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (R.classList.contains('escribe')) altoCampo(); });

// ================= fechas de ejemplo (siempre las próximas noches) =================
var CAL = (function () {
  var D = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], h = window.__hoy ? new Date(window.__hoy) : new Date(), d = new Date(h.getFullYear(), h.getMonth(), h.getDate() + 9), f = [];
  if (d.getDate() > 14) d = new Date(d.getFullYear(), d.getMonth() + 1, 2); while (f.length < 6) { if (d.getDay() === 5 || d.getDay() === 6) f.push(new Date(d)); d.setDate(d.getDate() + 1); }
  return { f: f, D: D, M: M, corta: function (x) { return D[x.getDay()].toUpperCase() + ' ' + x.getDate() + ' ' + M[x.getMonth()].slice(0, 3).toUpperCase(); }, media: function (x) { return D[x.getDay()] + ' ' + x.getDate() + ' ' + M[x.getMonth()].slice(0, 3); } };
})();
var elige = { dia: 1, tipo: 0 }, TIPOS = ['Club', 'Festival', 'Evento privado'], mandada = false;
function chips(caja, lista, k) { lista.forEach(function (t, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', elige[k] === i); b.addEventListener('click', function () { elige[k] = i; [].forEach.call(caja.children, function (c, j) { c.setAttribute('aria-pressed', j === i); }); peticion(); }); caja.appendChild(b); }); }
function peticion() { var x = CAL.f[elige.dia]; $('#p-dia').textContent = CAL.media(x); $('#p-tipo').textContent = TIPOS[elige.tipo] + ' · desde tu web'; $('#w-res').textContent = CAL.media(x) + ' · ' + TIPOS[elige.tipo]; $('.p-cd').textContent = CAL.media(x); calendario(); }
function calendario() {
  var x = CAL.f[elige.dia], a = x.getFullYear(), m = x.getMonth(), n = new Date(a, m + 1, 0).getDate(), v = (new Date(a, m, 1).getDay() + 6) % 7, c = $('#p-dias'); c.textContent = ''; $('#p-mes').textContent = CAL.M[m][0].toUpperCase() + CAL.M[m].slice(1);
  for (var i = 0; i < v; i++) { var q = document.createElement('i'); q.className = 'no'; c.appendChild(q); }
  for (var d = 1; d <= n; d++) { var e = document.createElement('i'); e.textContent = d; if (d === x.getDate()) e.className = 'nue'; else if ([4, 5].some(function (k) { return CAL.f[k].getDate() === d && CAL.f[k].getMonth() === m; })) e.className = 'occ'; c.appendChild(e); }
}
chips($('#w-dias'), CAL.f.slice(0, 4).map(CAL.media), 'dia'); chips($('#w-tipos'), TIPOS, 'tipo');
[[3, 'Club'], [4, 'Festival'], [5, 'Evento privado']].forEach(function (q) { var l = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = CAL.media(CAL.f[q[0]]); s.textContent = q[1]; l.appendChild(b); l.appendChild(s); $('#w-fechas').appendChild(l); });
$('#p-v1').textContent = $('.p-cv1').textContent = CAL.media(CAL.f[4]); $('#p-v2').textContent = $('.p-cv2').textContent = CAL.media(CAL.f[5]); peticion();
function manda(si) { if (mandada === si) return; mandada = si; $('#web').classList.toggle('enviada', si); }
function acepta(si) { $('#panel').classList.toggle('acepta', si); }
var tocado = false, tocadoP = false;
$('#w-form').addEventListener('submit', function (e) { e.preventDefault(); tocado = true; manda(true); vibra(12); });
$('#p-si').addEventListener('click', function () { tocadoP = true; acepta(true); vibra(12); }); $('#p-no').addEventListener('click', function () { tocadoP = true; $('#p-nueva').style.opacity = .35; setTimeout(function () { $('#p-nueva').style.opacity = ''; }, 900); });
$$('[data-ir]').forEach(function (b) { b.addEventListener('click', function () { var t = T('movil'); scrollTo({ top: (t.a + (t.b - t.a) * +b.dataset.ir) * mide_.h, behavior: quieto ? 'auto' : 'smooth' }); }); });
function vibra(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

// ================= cámara =================
var W = innerWidth, H = innerHeight, HL = H, DPR = 1, vert = true, cv = $('#gl'), cam = {}, S = 0, meta = 0, tramos = [], raton = [0, 0], rat = [0, 0];
function mide_() {
  W = innerWidth; H = innerHeight; HL = $('#fondo').clientHeight || H; vert = W / HL < .85; var y = 0, h = Math.max(1, $('#sala').offsetHeight / 2.35);
  tramos = $$('main section').map(function (s) { var t = { id: s.id, a: s.offsetTop / h, b: (s.offsetTop + s.offsetHeight) / h }; return t; }); mide_.h = h; mideT();
  var q = window.__escala || escala; DPR = Math.min(window.devicePixelRatio || 1, vert ? 2 : 1.5) * q; if (W * HL * DPR * DPR > 1.75e6) DPR = Math.sqrt(1.75e6 / (W * HL)); var nw = Math.round(W * DPR), nh = Math.round(HL * DPR); if (cv.width !== nw || cv.height !== nh) { cv.width = nw; cv.height = nh; }
}
var escala = 1;
// dónde empieza el titular de cada escena (px desde arriba, sin contar transformaciones) y dónde acaba la foto con el nombre en la web
var LT = {}, LTo = {}, YB = 470, YC = 0; function mideT() { LAM.forEach(function (l) { var h = l.querySelector('h1,h2'), id = l.parentNode.id; if (h && !(id === 'sala' && R.classList.contains('escribe'))) { LTo[id] = l.offsetTop + h.offsetTop; if (LT[id] === undefined) LT[id] = LTo[id]; } }); var f = $('.w-foto'); YB = f.offsetTop + f.offsetHeight; }
function T(id) { for (var i = 0; i < tramos.length; i++) if (tramos[i].id === id) return tramos[i]; }
function L(id, s) { var t = T(id); return (s - t.a) / (t.b - t.a); }
// encuadre: el punto F de la foto (0-1) cae en el punto P de la ventana (px) con aumento z
function encuadra(g, F, Pp, z, rot, libre) {
  var s = Math.max(W / g.w, HL / g.h) * z, w = g.w * s, h = g.h * s, P = Pp.slice(), m = 6;
  if (!libre) { P[0] = lim(P[0], W - w + F[0] * w + m, F[0] * w - m); P[1] = lim(P[1], HL - h + F[1] * h + m, F[1] * h - m); }
  var c = Math.cos(rot || 0), n = Math.sin(rot || 0);
  return { g: g, F: F, P: P, s: s, z: z, a: function (u) { var x = (u[0] - F[0]) * w, y = (u[1] - F[1]) * h; return [P[0] + x * c - y * n, P[1] + x * n + y * c]; }, uCam: [F[0], F[1], P[0] * DPR, P[1] * DPR], uM: [c / w / DPR, -n / h / DPR, n / w / DPR, c / h / DPR] };
}
function comunes(e, x) { var g = e.g; return Object.assign({ uRes: [cv.width, cv.height], uDpr: DPR, uT: x.t % 600, uGol: x.gol, uAl: x.al, uCam: e.uCam, uM: e.uM, uPar: x.par || [0, 0], uDol: x.dol || 0, uDp: g.dp, uC: x.C || e.F, uAmb: x.amb === undefined ? .6 : x.amb, uSom: x.som || 0, uSo2: x.so2 || (vert ? [.44, .74] : [.46, .92]), uLad: vert ? 0 : x.lad || 0, uCol: LIMA, uAt: [g.mh / g.ah, g.rec[0] / g.aw, (g.mh + 4) / g.ah, g.rec[1] / g.ah], uCaja: g.caja }, x.mas || {}); }
function centro(q) { return [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4]; }
function gsala() { return GEO[vert ? 'sala_9' : 'sala_16'] || GEO.sala_9; }
function hs(g) { return g._h || (g._h = porCol(inversa(homo(g.q)))); }

function camSala(p, modo) { // p = pantallas bajadas; modo 'fin' = vuelta del final
  var g = gsala(), q = g.q, lw = (q[1][0] - q[0][0]), s0 = Math.max(W / g.w, HL / g.h), C = centro(q), z0 = Math.max(1.03, (vert ? .935 : .60) * W / (lw * g.w * s0)), esc = R.classList.contains('escribe') && !modo;
  var al = (q[2][1] - q[0][1]) * g.h * s0 * z0, vv = window.visualViewport ? visualViewport.height : H, py = esc ? (SALA_B = lim(vv - 106 - al, 50, 96) + al) - al / 2 : HL * (vert ? .285 : .335), d = modo ? 0 : sua(seg(p, 0, 1.05)); LEV += ((esc ? 1 : 0) - LEV) * .22;
  if (modo === 'foto') return encuadra(g, [C[0], C[1]], [W * .5, HL * (vert ? .405 : .40)], Math.max(1.02, (vert ? .86 : .62) * W / (lw * g.w * s0)), 0);
  if (modo && !vert) return encuadra(g, C, [W * .655, HL * .37], Math.max(1.02, .53 * W / (lw * g.w * s0)), 0);
  if (esc) PESC = py; var zf = z0 * (1 + .13 * d + (modo ? .05 : 0)), P = encuadra(g, C, [W * .5, vert ? Math.min(HL * .285, (LT[modo ? 'cierre' : 'sala'] || 9e3) - al * zf / z0 / 2 - 8) : HL * .335], zf, 0, false).P; if (!modo && LEV > .004) P[1] = mez(P[1], PESC, LEV); return encuadra(g, C, P, zf, 0, true);
}
var LEV = 0, PESC = 0;
function luces(t) { var n = LED.on, r = new Float32Array(24); for (var i = 0; i < 24; i++) { var d = t - n[i]; r[i] = d < 0 ? 0 : d < .05 ? 1.9 : d < .10 ? .15 : d < .17 ? 1.7 : d < .21 ? .5 : d < .5 ? 1.35 - (d - .21) * 1.2 : 1; } return r; }
function pintaSala(p, t, gol, al, modo) {
  var g = gsala(), n = vert ? 'sala_9' : 'sala_16'; if (!GEO[n]) n = 'sala_9'; var e = camSala(p, modo), F = 0, dol = modo === 'foto' ? 0 : modo ? .10 : .10 + .42 * sua(seg(p, 0, 1.2)), lo = T('sala').b, q = modo || quieto ? 0 : seg(p, .82, lo - .06), enc = 1, cx = Math.floor(LED.entrada.x / 8), cy = Math.floor(LED.entrada.y / 8);
  if (q > 0) { // la cámara se mete por un punto encendido hasta que el punto llena la pantalla
    var H0 = homo(g.q), u = (cx + .5) / 128, v = (cy + .5) / 64, w = H0[6] * u + H0[7] * v + 1, c = [(H0[0] * u + H0[1] * v + H0[2]) / w, (H0[3] * u + H0[4] * v + H0[5]) / w], u2 = u + 1 / 128, w2 = H0[6] * u2 + H0[7] * v + 1, c2 = (H0[0] * u2 + H0[1] * v + H0[2]) / w2, paso = (c2 - c[0]) * g.w * e.s, P0 = e.a(c), k = Math.pow(q, 1.55), zf = RGAL() / .40 / paso, zz = Math.exp(Math.log(zf) * k), P1 = PDIS();
    e = encuadra(g, c, [mez(P0[0], P1[0], sua(q)), mez(P0[1], P1[1], sua(q))], e.z * zz, 0, true); F = sua(seg(q, .62, .93)); dol *= 1 - seg(q, 0, .4);
  }
  if (modo) { var a = t - ENC; enc = a < 0 ? 0 : a < .07 ? 1 : a < .16 ? .05 : a < .24 ? .8 : a < .36 ? .1 : 1; if (quieto) enc = 1; }
  var golpes = Math.floor(t * 124 / 60), inv = !quieto && !F && q < .05 && golpes % 16 === 15 && p < 1.4 && LED.on[0] < t - 3 && !document.activeElement.matches('#nombre') ? 1 : 0, vaiv = quieto ? 0 : 1;
  img.pinta('sala', { tF: n, tA: n + 'a', tR: 'ruido', tN: 'led', tV: 'ledv' }, comunes(e, { t: t, gol: gol + .7 * Math.max(0, 1 - (t - LED.golpe) / .16), al: al, par: [vaiv * .006 * Math.sin(t * .31) + rat[0] * .013, vaiv * .003 * Math.sin(t * .23 + 1) + rat[1] * .007], dol: dol, C: centro(g.q), amb: modo === 'foto' ? .95 : mez(.52, .3, seg(q, 0, .5)), som: (modo === 'foto' ? .34 : modo ? .82 : vert ? .80 : .72) * (1 - seg(p, .7, 1.1) * (modo ? 0 : 1)),
    mas: { uH: hs(g), uGr: [128, 64], uL: luces(t), uVie: quieto ? 0 : Math.max(0, 1 - (t - LED.vie) / .13) * .5, uInv: inv, uEnc: enc, uBra: vaiv, uFuer: F, uCel: [cx, cy], uAsp: 2.0 } }));
}
var ENC = -9;
function RGAL() { return vert ? W * .30 : HL * .185; } function PDIS() { return [W * (vert ? .5 : .5), HL * .43]; }

// el plato: cámara 3D sobre el plano de la foto. Unidad = media foto
var plato = { a: 0, v: 0, tira: false, ult: 0 };
function camDisco(u) {
  var rg = GEO.vinilo.rg, f = HL * 1.25, R0 = RGAL(), D0 = f * rg / R0, k1 = sua(seg(u, .10, .40)), k2 = sua(seg(u, .46, .82)), k3 = quieto ? 0 : ent(seg(u, .86, 1)), P = PDIS();
  var til = mez(mez(0, .98, k1), .30, k2), Rm = mez(R0, vert ? W * .45 : HL * .42, k1); Rm = mez(Rm, vert ? W * .205 : HL * .158, k2); var D = f * rg / Rm, az = mez(mez(0, -.42, k1), .16, k2), T3 = [mez(mez(0, vert ? -.012 : .02, k1), vert ? .16 : (.0), k2) + k3 * 3.2, mez(mez(0, .03, k1), .10, k2)];
  var st = Math.sin(til), ct = Math.cos(til), sa = Math.sin(az), ca = Math.cos(az), C = [T3[0] + D * st * sa, T3[1] + D * st * ca, D * ct], fw = [-st * sa, -st * ca, -ct], ri = [ca, -sa, 0], dw = [ct * sa, ct * ca, -st], px = mez(P[0], vert ? P[0] : W * .665, k1), py = mez(P[1], HL * (vert ? .37 : .42), k1);
  var col = function (d) { return [C[2] * d[0] - C[0] * d[2], C[2] * d[1] - C[1] * d[2], -d[2]]; }, c0 = [ri[0] / DPR, ri[1] / DPR, ri[2] / DPR], c1 = [dw[0] / DPR, dw[1] / DPR, dw[2] / DPR], c2 = [0, 1, 2].map(function (i) { return fw[i] * f - ri[i] * px - dw[i] * py; });
  var a = col(c0), b = col(c1), c = col(c2); plato.c = [px, py]; plato.R = Rm; return { uHp: a.concat(b, c), foco: ct * f, k1: k1, k3: k3 };
}
function pintaDisco(u, t, gol, al) {
  var c = camDisco(u), g = GEO.vinilo, e = { g: g, F: [0, 0], uCam: [0, 0, 0, 0], uM: [1, 0, 0, 1] };
  img.pinta('disco', { tF: 'vinilo', tA: 'viniloa', tR: 'ruido', tG: 'gal' }, comunes(e, { t: t, gol: gol, al: al, amb: mez(0, 1, sua(seg(u, .06, .26))), som: .78 * seg(u, .15, .3) * (1 - seg(u, .84, .9)), mas: { uHp: c.uHp, uCen: g.cen, uRg: g.rg, uRv: g.rv, uAng: plato.a, uTex: sua(seg(u, .075, .16)), uPla: sua(seg(u, .05, .17)), uFoco: c.foco, uDes: 5.5 * c.k1 * (1 - .75 * sua(seg(u, .46, .82))), uBor: c.k3 * .55, uOjo: [0, 0, 1] } }));
}
function gcalle() { return GEO[vert ? 'calle_9' : 'calle_16'] || GEO.calle_9; }
function pintaCalle(u, t, gol, al) {
  var n = vert ? 'calle_9' : 'calle_16'; if (!GEO[n]) n = 'calle_9'; var g = GEO[n], k = sua(seg(u, .04, .80)), en = quieto ? 0 : 1 - sale3(seg(u, -.06, .10)), q0 = centro(g.qs[0]), F = vert ? [mez(q0[0] - .02, .50, k), mez(q0[1] + .02, .485, k)] : [mez(q0[0] + .02, .5, k), mez(q0[1], .48, k)], z = vert ? mez(1.62, 1.045, k) : mez(1.75, 1.04, k);
  var Pc = encuadra(g, F, [W * .5, HL * (vert ? mez(.40, .50, k) : .46)], z, 0, false).P; Pc[0] += en * W * .9; var e = encuadra(g, F, Pc, z, (1 - k) * -.018, true), fl = quieto ? 0 : Math.pow(seg(u, .93, 1.0), 2.2);
  if (!g._hh) g._hh = [].concat.apply([], g.qs.map(function (q) { return porCol(inversa(homo(q))); }));
  img.pinta('calle', { tF: n, tA: n + 'a', tR: 'ruido', tC: 'car' }, comunes(e, { t: t, gol: gol, al: al, amb: .80, par: [mez(.05, -.045, seg(u, 0, 1)) + rat[0] * .02, 0], dol: .06 * k, som: 1 - fl, lad: 1, so2: vert ? [Math.min(.72, (LT.calle || 9e3) / HL - .01) - .26, Math.min(.72, (LT.calle || 9e3) / HL - .01)] : [.45, .70], C: [.9, .45], mas: { uH4: g._hh, uN: g.qs.length, uFar: quieto ? -3 : (t * .24 % 2.1) - .5, uSer: 1, uFla: fl, uBor: en * .5 } }));
}
function pantallaEn(el, e, w, h, op) { if (SIN) SIN[w === 340 ? 'm' : 'p'] = e; el.style.transform = matrizCss(e.g.q.map(e.a), w, h); el.style.opacity = op; }
function pintaPlano(n, e, t, gol, al, x) { if (!img) return; img.pinta('plano', { tF: n, tA: n + 'a', tR: 'ruido' }, comunes(e, { t: t, gol: gol, al: al, amb: x.amb, par: x.par, dol: x.dol || 0, som: x.som, C: x.C, mas: { uUi: x.ui, uDes: x.des || 0 } })); }
var web = $('#web'), tel = $('#tel'), por = $('#por'), altoWeb = 0;
function mano(t, a) { return quieto ? [0, 0, 0] : [a * (Math.sin(t * .9) * 2.2 + Math.sin(t * 2.3 + 1) * .9), a * (Math.sin(t * .71 + 2) * 2.6 + Math.sin(t * 1.9) * .8), a * .0035 * Math.sin(t * .6)]; }
function pintaMovil(u, t, gol, al) {
  var n = vert ? 'movil_9' : 'movil_16'; if (!GEO[n]) n = 'movil_9'; var g = GEO[n], q = g.q, C = centro(q), s0 = Math.max(W / g.w, HL / g.h), lw = (q[1][0] - q[0][0]) * g.w * s0, lh = (q[2][1] - q[0][1]) * g.h * s0, k = sua(seg(u, .16, .32)), fin = quieto ? 0 : ent(seg(u, .90, 1)), sube = quieto ? 0 : 1 - sale3(seg(u, 0, .11));
  var z1 = vert ? Math.min(W * .80 / lw, (HL - 158) / lh) : Math.min((HL - 60) / lh, 1.9), z0 = mez(vert ? 1.17 : 1.03, Math.max(1.02, z1), k), z = z0 * (1 + fin * 1.6), m = mano(t, 1 - .8 * k), P = encuadra(g, C, [W * (vert ? .5 : mez(.68, .60, k)) + m[0], mez(HL * (vert ? .36 : .5), vert ? 66 + lh * z1 / 2 : HL * .5, k) + m[1]], z0, 0, false).P;
  if (vert && LT.movil) P[1] = Math.min(P[1], mez(LT.movil - 14 - (YB - 375.5) * lh * z0 / 751, P[1], k));
  P[1] += sube * HL * .5; var e = encuadra(g, C, P, z, m[2] + sube * .10, true); if (!altoWeb) altoWeb = Math.max(0, web.offsetHeight - 751);
  var b = sua(seg(u, .30, .60)) ; web.style.transform = 'translate3d(0,' + (-altoWeb * b).toFixed(2) + 'px,0)';
  if (!tocado) { manda(u > .795); $('.w-pide').classList.toggle('pulsa', u > .755 && u < .795); }
  pintaPlano(n, e, t, gol, al, { amb: .5 + 5 * Math.pow(1 - seg(u, 0, .09), 2) , par: [rat[0] * -.02 + .012 * Math.sin(t * .5) * (quieto ? 0 : 1), rat[1] * -.01], dol: .22 * k, som: .95 * (1 - k), ui: mandada && u > .7 ? [LIMA[0] * .5, LIMA[1] * .5, LIMA[2] * .5] : [.10, .13, .08], C: C, des: 1.6 });
  pantallaEn(tel, e, 340, 751, seg(u, -.01, .03) * (1 - seg(u, .965, 1)));
}
function pintaPortatil(u, t, gol, al) {
  var n = vert ? 'portatil_9' : 'portatil_16'; if (!GEO[n]) n = 'portatil_16'; var g = GEO[n], q = g.q, H0 = g._d || (g._d = homo(q)), s0 = Math.max(W / g.w, HL / g.h), lw = (q[1][0] - q[0][0]) * g.w * s0;
  var pt = function (x, y) { var w = H0[6] * x + H0[7] * y + 1; return [(H0[0] * x + H0[1] * y + H0[2]) / w, (H0[3] * x + H0[4] * y + H0[5]) / w]; };
  var a = pt(.168, .36), b = pt(.545, .52), c = pt(.5, vert ? .62 : .54), k1 = sua(seg(u, .34, .56)), k2 = sua(seg(u, .70, .92)), en = quieto ? 0 : 1 - sale3(seg(u, 0, .12)), zo = Math.min(.73 * W, 1.17 * HL), sc = vert ? lim(((LT.portatil || 9e3) - 128) / (.748 * W), .6, 1) : 1, ya = Math.max(.36 * HL, 100 + .485 * W * sc), za = (vert ? 2.32 * W * sc : zo) / lw, zb = (vert ? 2.02 * W * sc : zo * 1.05) / lw, zc = Math.max(1.02, (vert ? .97 * W : .56 * W) / lw); YC = ya + .263 * W * sc;
  var F = [0, 1].map(function (i) { return mez(mez(a[i], b[i], k1), c[i], k2); }), z = mez(mez(za, zb, k1), zc, k2) * (1 + en * .8), m = mano(t, .35), px = vert ? .5 : mez(mez(.53, .66, k1), .63, k2), e = encuadra(g, F, [W * px + m[0], (vert ? mez(ya, .375 * HL, k2) : HL * mez(mez(.345, .40, k1), .45, k2)) + m[1]], z, 0, false);
  if (!tocadoP) acepta(u > .60); var ap = 1 - seg(u, .965, 1);
  pintaPlano(n, e, t, gol, al, { amb: mez(1.0, vert ? 2.1 : 1.35, k2) * ap, par: [rat[0] * .012 + mez(-.02, .02, u), 0], dol: .2 * k2, som: vert ? .9 : .8, lad: 1, ui: u > .60 ? [LIMA[0] * .62, LIMA[1] * .62, LIMA[2] * .62] : [.30, .42, .12], C: centro(q), des: 1 });
  pantallaEn(por, e, 1200, 754, seg(u, 0, .05) * ap);
}

// ================= fotograma =================
var antes = 0, previo = '', lentos = 0, cuadros = 0, arr = {}, foto = null, LAM = $$('.lam');
function escena() { // qué se ve: [escena, opacidad] de atrás a delante
  var s = S, r = [], a = T('disco').a, b = T('calle').a, c = T('movil').a, d = T('portatil').a, e = T('cierre').a;
  if (s < a + .16) r.push(['sala', 1]); if (s > a - .02 && s < b + .06) r.push(['disco', sua(seg(s, a - .02, a + .14))]);
  if (s > b - .13 && s < c + .02) r.push(['calle', seg(s, b - .13, b + .05)]); if (s >= c - .005 && s < d + .03) r.push(['movil', seg(s, c - .005, c + .05)]);
  if (s > d - .10 && s < e) r.push(['portatil', seg(s, d - .10, d + .04)]); if (s >= e) r.push(['fin', 1]); return r;
}
function cuadro() {
  var t = ahora(), dt = lim(t - antes, 0, .06); antes = t; meta = scrollY / mide_.h; if (window.__reloj !== undefined && window.__pegado) S = meta; else S += (meta - S) * (quieto ? 1 : 1 - Math.exp(-dt * 9)); if (Math.abs(meta - S) < .0004) S = meta;
  for (var kt in LTo) { var dl = LTo[kt] - LT[kt]; if (dl) LT[kt] += Math.abs(dl) < .4 || quieto || window.__reloj !== undefined ? dl : dl * (1 - Math.exp(-dt * 6)); }
  if (R.classList.contains('escribe')) altoCampo();
  rat[0] += (raton[0] - rat[0]) * .06; rat[1] += (raton[1] - rat[1]) * .06;
  var fase = AUD.on ? AUD.fase(t) : t * 124 / 60 % 1, gol = quieto ? .4 : Math.exp(-fase * 5.2); R.style.setProperty('--g', gol.toFixed(2));
  var ud = L('disco', S); if (!plato.tira) { var vb = quieto ? 0 : 3.49 * sua(seg(ud, .10, .24)) + 26 * ent(seg(ud, .88, 1)); plato.v += (vb - plato.v) * (1 - Math.exp(-dt * 2.6)); plato.a += plato.v * dt; if (ud < .06) { plato.a = 0; plato.v = 0; } }
  var es = escena(), dentro = es.some(function (x) { return x[0] === 'fin'; }); if (dentro && previo !== 'fin') ENC = t + .12; previo = dentro ? 'fin' : ''; var hayT = false, hayP = false;
  if (img) {
    img.limpia(cv.width, cv.height);
    es.forEach(function (x) { var n = x[0], o = x[1]; if (o <= 0) return; if (n === 'sala') pintaSala(S, t, gol, o); else if (n === 'fin') pintaSala(0, t, gol, o, 'fin'); else if (n === 'disco') pintaDisco(ud, t, gol, o); else if (n === 'calle') pintaCalle(L('calle', S), t, gol, o); else if (n === 'movil') { hayT = true; pintaMovil(L('movil', S), t, gol, o); } else { hayP = true; pintaPortatil(L('portatil', S), t, gol, o); } });
  }
  else if (SIN) { es.forEach(function (x) { var n = x[0]; if (n === 'movil') { hayT = true; pintaMovil(L('movil', S), t, gol, 1); } else if (n === 'portatil') { hayP = true; pintaPortatil(L('portatil', S), t, gol, 1); } }); pintaSin(es); }
  interruptor(tel, hayT); interruptor(por, hayP); var vu = L('movil', S), vl = hayP ? (hayT ? 0 : 1) * sua(seg(L('portatil', S), .03, .11)) : hayT && vert ? sua(seg(vu, .03, .09)) * (1 - sua(seg(vu, .27, .36))) : SIN && arr.i === 2 ? 1 : 0; var hv = 0, vq = 70; if (vert) { var yt = (LT[hayP ? 'portatil' : hayT ? 'movil' : 'calle'] || .71 * innerHeight) - 12, op = innerHeight - yt; hv = op / .7; if (hv < .44 * innerHeight) hv = .44 * innerHeight; else if (hayP) { hv = op + Math.min(op * .43, Math.max(26, yt - YC)); vq = op / hv * 100; } hv = Math.round(hv); vq = Math.round(vq); } if (hv !== arr.hv || vq !== arr.vq) { arr.hv = hv; arr.vq = vq; $('#velo').style.height = hv ? hv + 'px' : ''; $('#velo').style.setProperty('--vq', vq + '%'); } if (vl !== arr.vl) { arr.vl = vl; $('#velo').style.opacity = vl.toFixed(3); } $('#plato').classList.toggle('on', ud > .12 && ud < .84);
  LAM.forEach(function (l) { var u = L(l.parentNode.id, S), id = l.parentNode.id, on = id === 'sala' ? S < +l.dataset.a : u > +l.dataset.de && u < +l.dataset.a; if (l._on !== on) { l._on = on; l.classList.toggle('on', on); } });
  var i = 0; tramos.forEach(function (x, k) { if (S >= x.a - .02) i = k; }); if (arr.i !== i) { arr.i = i; $('#cuenta').textContent = (i + 1) + '/6'; AUD.sitio(i); R.classList.toggle('tapa', i === 2 || i === 4); $('#aviso').classList.remove('on'); }
  if (dt > 0 && window.__reloj === undefined && !document.hidden) { cuadros++; if (dt > .0215) lentos++; if (cuadros > 50) { if (lentos > 26 && escala > .62) { escala *= .84; mide_(); } cuadros = lentos = 0; } }
}
// sin WebGL (moviles muy viejos): la foto de cada escena con el nombre colocado encima con CSS
var SIN = null;
function pintaSin(es) {
  var n = es[es.length - 1][0], v = vert ? '_9' : '_16', f = n === 'disco' ? 'vinilo' : (n === 'fin' ? 'sala' : n) + v, g = GEO[f], i = SIN.i;
  if (SIN.n !== f) { SIN.n = f; i.src = 'i/' + f + '.webp'; } SIN.c.forEach(function (c) { c.style.display = 'none'; });
  var e, qs, src, w, h; if (n === 'sala' || n === 'fin') { e = camSala(n === 'fin' ? 0 : S, n === 'fin' ? 'fin' : ''); qs = [g.q]; src = 'l'; }
  else if (n === 'disco') { e = encuadra(g, g.cen, [W * .5, HL * .4], 1.05, 0); var a = g.rg / 2; qs = [[[g.cen[0] - a, g.cen[1] - a], [g.cen[0] + a, g.cen[1] - a], [g.cen[0] + a, g.cen[1] + a], [g.cen[0] - a, g.cen[1] + a]]]; src = 'g'; }
  else if (n === 'calle') { e = encuadra(g, [.5, .485], [W * .5, HL * .4], 1.04, 0); qs = g.qs; src = 'c'; }
  if (e) { qs.forEach(function (q, k) { var c = SIN.c[k], o = src === 'l' ? cLed : src === 'g' ? cGal : cCar; if (c.dataset.v !== src + visto) { c.dataset.v = src + visto; c.width = o.width / 2; c.height = o.height / 2; var x = c.getContext('2d', { willReadFrequently: true }), W2 = c.width, H2 = c.height; x.drawImage(o, 0, 0, W2, H2); var d = x.getImageData(0, 0, W2, H2), p = d.data; for (var j = 0; j < p.length; j += 4) { var on = p[j] > 120; if (src === 'l') { p[j] = 199; p[j + 1] = 255; p[j + 2] = 64; p[j + 3] = on ? 255 : 0; } else { p[j] = on ? 12 : 199; p[j + 1] = on ? 14 : 255; p[j + 2] = on ? 10 : 64; p[j + 3] = 235; } } x.putImageData(d, 0, 0); } c.style.display = 'block'; c.style.borderRadius = src === 'g' ? '50%' : 0; c.style.transform = matrizCss(q.map(e.a), c.width, c.height); }); }
  else e = n === 'movil' ? SIN.m : SIN.p;
  if (e) { i.style.width = g.w * e.s + 'px'; i.style.height = g.h * e.s + 'px'; i.style.transform = 'translate(' + (e.P[0] - e.F[0] * g.w * e.s) + 'px,' + (e.P[1] - e.F[1] * g.h * e.s) + 'px)'; }
}
function interruptor(el, si) { if (el._si === si) return; el._si = si; el.classList.toggle('on', si); el.inert = !si; }
function bucle() { if (!document.hidden) cuadro(); requestAnimationFrame(bucle); }

// ================= bombo hecho con código, apagado de entrada =================
var AUD = { on: false, c: null, sig: 0, lp: null, g: null,
  fase: function (t) { var p = (AUD.c.currentTime - AUD.t0) * 124 / 60; return p < 0 ? .99 : p % 1; },
  golpe: function (a) { var c = AUD.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(155, a); o.frequency.exponentialRampToValueAtTime(48, a + .085); o.frequency.exponentialRampToValueAtTime(41, a + .34); g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(1, a + .003); g.gain.exponentialRampToValueAtTime(.0008, a + .40); o.connect(g); g.connect(AUD.lp); o.start(a); o.stop(a + .42); },
  plan: function () { if (!AUD.on) return; while (AUD.sig < AUD.c.currentTime + .28) { AUD.golpe(AUD.sig); AUD.sig += 60 / 124; } AUD.tm = setTimeout(AUD.plan, 90); },
  sitio: function (i) { if (!AUD.c) return; var q = [[9000, .85], [5200, .75], [170, .95], [900, .22], [420, .5], [9000, .85]][i], a = AUD.c.currentTime; AUD.lp.frequency.setTargetAtTime(q[0], a, .12); AUD.g.gain.setTargetAtTime(AUD.on ? q[1] : 0, a, .08); },
  toca: function () {
    if (!AUD.c) { var X = window.AudioContext || window.webkitAudioContext; if (!X) return; AUD.c = new X(); AUD.lp = AUD.c.createBiquadFilter(); AUD.lp.type = 'lowpass'; AUD.g = AUD.c.createGain(); AUD.g.gain.value = 0; AUD.lp.connect(AUD.g); AUD.g.connect(AUD.c.destination); }
    AUD.on = !AUD.on; if (AUD.on) { AUD.c.resume(); AUD.t0 = AUD.sig = AUD.c.currentTime + .08; AUD.plan(); } else clearTimeout(AUD.tm); AUD.sitio(arr.i || 0); $('#bombo').setAttribute('aria-pressed', AUD.on); R.classList.toggle('suena', AUD.on);
  } };
$$('[data-bombo]').forEach(function (b) { b.addEventListener('click', AUD.toca); });
document.addEventListener('visibilitychange', function () { if (document.hidden && AUD.on) AUD.toca(); antes = ahora(); });

// ================= pasar el dedo por el disco =================
(function () { var z = $('#plato'), a0 = 0, t0 = 0; function an(e) { return Math.atan2(e.clientY - plato.c[1], e.clientX - plato.c[0]); }
  z.addEventListener('pointerdown', function (e) { if (!plato.c) return; plato.tira = true; a0 = an(e); t0 = ahora(); plato.v = 0; try { z.setPointerCapture(e.pointerId); } catch (x) {} vibra(6); });
  z.addEventListener('pointermove', function (e) { if (!plato.tira) return; var a = an(e), d = a - a0, t = ahora(); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a0 = a; plato.a += d; plato.v = lim(mez(plato.v, d / Math.max(.008, t - t0), .5), -30, 30); t0 = t; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { z.addEventListener(n, function () { plato.tira = false; }); }); })();
if (!dedo) $('#pista').textContent = 'Agárralo con el ratón y gíralo.';
if (!dedo) addEventListener('pointermove', function (e) { raton = [e.clientX / W * 2 - 1, e.clientY / H * 2 - 1]; }, { passive: true });

// ================= llévatelo a tu historia: 1080×1920 hecha en el propio móvil =================
function aviso(m, u) { var a = $('#aviso'); a.textContent = m; if (u) { var i = new Image(); i.alt = ''; i.src = u; a.insertBefore(i, a.firstChild); } a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.classList.remove('on'); }, 4200); }
function retrato(w, h, op) { // pinta la sala a otro tamaño sin que se note en la página
  op = op || {}; var g = { W: W, H: H, HL: HL, DPR: DPR, vert: vert, a: cv.width, b: cv.height, rat: rat.slice(), LEV: LEV }, v = visto, esc = R.classList.contains('escribe'); R.classList.remove('escribe'); LEV = 0;
  W = w / 2; HL = H = h / 2; DPR = 2; vert = w / h < .85; cv.width = w; cv.height = h; rat[0] = rat[1] = 0; if (op.t) { pintaLed(op.t, true); img.tex('led', cLed, { mip: true }); }
  img.limpia(w, h); var on = LED.on.slice(), en = ENC; LED.on.fill(-9); ENC = -9; pintaSala(0, 3.3, 1, 1, 'foto'); var c = lienzo(w, h), x = c.getContext('2d'); x.drawImage(cv, 0, 0); LED.on = on; ENC = en;
  if (op.t) { pintaLed(v, true); img.tex('led', cLed, { mip: true }); }
  W = g.W; H = g.H; HL = g.HL; DPR = g.DPR; vert = g.vert; rat = g.rat; LEV = g.LEV; cv.width = g.a; cv.height = g.b; if (esc) R.classList.add('escribe'); cuadro(); return c;
}
function listaVertical() { return img.T.sala_9a ? Promise.resolve() : carga(['sala_9']); }
function haz() { return listaVertical().then(function () { return document.fonts.ready; }).then(function () { var c = retrato(1080, 1920), x = c.getContext('2d'); x.fillStyle = 'rgba(237,241,230,.92)'; x.textAlign = 'center'; x.font = '600 32px Texto,sans-serif'; x.shadowColor = 'rgba(5,6,5,.9)'; x.shadowBlur = 18; x.fillText('hecho en clipeya.com', 540, 1920 - 268); return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(); }, 'image/jpeg', .92); }); }).then(function (b) { var n = (nombre.trim() || 'tu-nombre').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'dj'; return foto = new File([b], n + '-clipeya.jpg', { type: 'image/jpeg' }); }); }
function baja(f) { var u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); aviso('Imagen guardada. Súbela a tu historia.', u); setTimeout(function () { URL.revokeObjectURL(u); }, 20000); }
function comparte(e) { var b = e.currentTarget; if (!img) return aviso('Este móvil no puede hacer la imagen. Haz una captura.'); b.setAttribute('aria-busy', 'true'); (foto ? Promise.resolve(foto) : haz()).then(function (f) { if (dedo && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function (x) { if (x && x.name !== 'AbortError') baja(f); }); baja(f); }).catch(function () { aviso('No ha salido. Prueba otra vez.'); }).then(function () { b.removeAttribute('aria-busy'); }); }
$('#hist1').addEventListener('click', comparte); $('#hist2').addEventListener('click', comparte);
// con el nombre puesto, la imagen se prepara antes de pulsar: así compartir abre al momento
setInterval(function () { if (img && !foto && nombre.trim() && !document.hidden && window.__reloj === undefined && document.activeElement !== campo && Math.abs(meta - S) < .001 && (S < .3 || previo === 'fin') && ahora() - LED.golpe > 1.2) haz().catch(function () {}); }, 1500);
function alPrincipio(e) { e.preventDefault(); scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); } $('#cab a').addEventListener('click', alPrincipio); $('#otro').addEventListener('click', function (e) { alPrincipio(e); setTimeout(function () { campo.focus({ preventScroll: true }); }, quieto ? 50 : 900); }); $('.salta').addEventListener('click', function (e) { alPrincipio(e); campo.focus(); });

// ================= arranque =================
function unaFoto(u) { return new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(function () { ok(i); }); }; i.onerror = no; i.src = u; }); }
function carga(ns) { return ns.reduce(function (p, n) { return p.then(function () { if (!GEO[n] || img.T[n + 'a']) return; return Promise.all([unaFoto('i/' + n + '.webp'), unaFoto('i/' + n + '_a.webp')]).then(function (f) { img.tex(n, f[0], { mip: n[0] !== 's' }); img.tex(n + 'a', f[1], { gris: true }); }); }); }, Promise.resolve()); }
function letrasListas() { // una sola fuente variable; cada anchura es una familia
  return fetch('f/titular.woff2').then(function (r) { return r.arrayBuffer(); }).then(function (b) { return Promise.all(ANCHOS.map(function (a) { var f = new FontFace('N' + a, b.slice(0), { weight: '900', stretch: a + '%' }); document.fonts.add(f); return f.load(); })); }).then(function () { return document.fonts.load('700 20px Texto'); }).catch(function () {}).then(function () { memoria = {}; });
}
function sinLienzo() { R.classList.add('sin-gl'); img = null; SIN = { i: $('#fondo img'), c: [] }; var so = $('#fondo source'); if (so) so.remove(); for (var k = 0; k < 6; k++) { var c = document.createElement('canvas'); c.className = 'suelto'; $('#fondo').appendChild(c); SIN.c.push(c); } }
// primer uso de cada escena con la página en reposo: así no hay tirón al llegar
function calienta() { if (!img) return; var gl = img.gl; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 2, 2); var t = ahora(); try { pintaDisco(.5, t, 0, 0); pintaCalle(.5, t, 0, 0); pintaCalle(.01, t, 0, 0); pintaDisco(.95, t, 0, 0); if (L('movil', S) < -.2) { pintaMovil(.4, t, 0, 0); pintaPortatil(.2, t, 0, 0); var dj = $('.w-foto img'), wn = $('#w-nom'); dj.style.visibility = wn.style.visibility = 'hidden'; if (dj.decode) dj.decode().catch(function () {}); [tel, por].forEach(function (e) { e.style.opacity = .004; e.classList.add('on'); }); setTimeout(function () { dj.style.visibility = wn.style.visibility = ''; tel._si = por._si = undefined; }, 260); } } finally { gl.disable(gl.SCISSOR_TEST); } }
function empieza() {
  mide_(); pon(deEnlace(), 'enlace'); if (nombre.trim()) campo.value = nombre;
  try { img = Imagen(cv); if (img) img.monta('sala'); } catch (e) { console.error(e); img = null; } if (!img) sinLienzo();
  var v = innerWidth / innerHeight < .85, s = v ? '_9' : '_16', L1 = letrasListas(), una = GEO['sala' + s] ? 'sala' + s : 'sala_9';
  Promise.all([L1, img ? carga([una]) : 0]).then(function () {
    if (nombre.trim()) { muestra(nombre); } else { muestra(''); setTimeout(escribeSola, 120); } antes = ahora(); resto(); mide_(); if (img) { img.tex('ledv', cLed, { mip: true }); cuadro(); R.classList.add('gl'); } requestAnimationFrame(bucle); window.__lista = true;
    if (!img) return; var idle = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 900 }); } : function (f) { setTimeout(f, 120); };
    idle(function () { Promise.resolve(img.prepara(['disco', 'calle', 'plano'])).then(function () { return carga(['vinilo', 'calle' + s, 'movil' + s, 'portatil' + s].map(function (n) { return GEO[n] ? n : n.replace(/_\d+$/, n[0] === 'p' ? '_16' : '_9'); })); }).then(function () { calienta(); window.__todo = true; }).catch(function (e) { console.error(e); }); });
  }).catch(function (e) { console.error(e); sinLienzo(); });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); R.classList.remove('gl'); img = null; }); cv.addEventListener('webglcontextrestored', function () { location.reload(); });
}
if (window.__pruebas) window.__pruebas({ led: cLed, galleta: cGal, cartel: cCar, pon: pon, resto: resto });
var tm; addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { if (R.classList.contains('escribe')) return; var a = vert, aw = W, ah = H; mide_(); if (W === aw && Math.abs(H - ah) < 130) return; altoWeb = 0; resto(); if (a !== vert && img) carga([(vert ? 'sala_9' : 'sala_16'), (vert ? 'calle_9' : 'calle_16'), (vert ? 'movil_9' : 'movil_16'), (vert ? 'portatil_9' : 'portatil_16')]); }, 120); });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
empieza();

})();
