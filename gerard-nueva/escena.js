// escena.js · retrato de puntos + embudo de cristal. WebGL a pelo, sin librerías.
// Cada punto es una persona: sale del retrato, cae por el embudo y, si una pieza no encaja, se escapa por el hueco.
const NIV = 5, ALTO = 1.02;
const radio = t => 0.24 + 2.05 * Math.pow(1 - t, 1.65);
const yDe = t => (0.5 - t) * NIV * ALTO;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;

const VP = `precision highp float;
attribute vec2 aP; attribute vec2 aL; attribute vec4 aR;
uniform mat4 uVP; uniform vec4 uRect; uniform vec2 uOff; uniform float uT,uForma,uPx,uRW,uOro,uAl; uniform float uA[5];
varying vec4 vC; varying float vB;
float rad(float t){return .24+2.05*pow(max(1.-t,0.),1.65);}
float asm_(float j){float s=0.;for(int i=0;i<5;i++){if(abs(float(i)-j)<.5)s=uA[i];}return s;}
void main(){
  float l=aL.x,e=aL.y;
  // --- retrato, en pantalla
  vec2 q=vec2(aP.x*2.-1.,1.-aP.y*2.);
  float gota=step(.58,aP.y+aR.y*.16)*step(.5,aR.z); float d=fract(uT*.045*(.6+aR.w)+aR.x);
  q.x+=sin(uT*.5+aR.x*40.)*.0016; q.y+=cos(uT*.6+aR.w*40.)*.0016;
  q.y-=gota*d*d*(.35+aR.y*.8); q.x+=gota*d*d*(aR.w-.5)*.28;
  vec2 ret=uRect.xy+q*uRect.zw;
  float aRet=min(1.,.6+l+e*.5)*(1.-gota*d);
  // --- caída por el embudo
  float p=fract(aR.x+uT*(.035+.03*aR.y));
  float ent=.2, sal=.86; float ang=aR.w*6.2832; vec3 c; float al=1.; float t=0.;
  float llega=uA[0]*.15+.85;
  if(p<ent){float k=p/ent; float R=mix(3.6*sqrt(aR.z)+.3,rad(0.)*(.25+.68*aR.z),k*k); ang+=uT*.05+k*.6; c=vec3(cos(ang)*R,mix(5.4,2.55,k),sin(ang)*R); al=smoothstep(0.,.35,k);}
  else if(p<sal){t=(p-ent)/(sal-ent); float R=rad(t)*(.25+.68*aR.z); ang+=uT*.05+.6+t*5.5*(.7+aR.y*.5); c=vec3(cos(ang)*R,2.55-t*5.1,sin(ang)*R);
    float j=floor(aR.y*5.7); // casi todos tienen un hueco por el que caerse
    if(j<5.){float tl=(j+.9)/5.; float f=(1.-asm_(j)); float x=max(t-tl,0.)*5.1; float R0=rad(tl); vec3 o=vec3(cos(ang),0.,sin(ang));
      vec3 h=o*(R0+x*(1.6+aR.z*1.6))+vec3(0.,2.55-tl*5.1-x*x*.55-x*.1,0.); float s=step(.0001,x)*f; c=mix(c,h,s); al*=1.-s*smoothstep(.5,2.4,x);}
  } else {t=1.; float k=(p-sal)/(1.-sal); ang+=6.+k*3.; float R=.06+.14*aR.z; c=vec3(cos(ang)*R,-2.55-k*4.6,sin(ang)*R); al=1.-k*k;}
  vec4 w=uVP*vec4(c,1.); vec2 cae=w.xy/w.w+uOff;
  // --- paso de retrato a caída: cada punto se suelta cuando le toca
  float ret0=(1.-aP.y)*.45+aR.z*.2; float m=smoothstep(ret0,ret0+.35,uForma);
  float arco=m*(1.-m);
  vec2 xy=mix(ret,cae,m)+vec2((aR.w-.5)*arco*1.1,arco*(.5-aR.y)*.9);
  gl_Position=vec4(xy*w.w,mix(0.,w.z/w.w,step(.5,m))*w.w,w.w);
  float cerca=clamp((5.5-w.w)/4.,0.,1.);
  float tam=uPx*(.014+.019*aR.z+.013*l)*(1.+cerca*.6)/w.w;
  gl_PointSize=clamp(mix((1.05+2.3*max(l,e*.6))*uRW,tam,m),1.,20.);
  float oro=max(uOro*(1.-m),smoothstep(.25,1.,t)*asm_(floor(min(t*5.,4.)))*m);
  vec3 col=mix(vec3(.74,.19,.39),vec3(.98,.89,.84),min(1.,l*1.3)*mix(1.,.45,m)+.12*m);
  vec3 dor=mix(vec3(.55,.36,.10),vec3(1.,.87,.52),min(1.,l*1.25+.35*m));
  col=mix(col,dor,oro);
  float a=mix(aRet,al*(.5+.5*aR.y)*(1.-cerca*.45),m)*uAl;
  vC=vec4(col*a,a); vB=m;
}`;
const FP = `precision mediump float; varying vec4 vC; varying float vB;
void main(){vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.)discard; float a=smoothstep(1.,.45,r); gl_FragColor=vec4(vC.rgb*a,vC.a*a*(1.-vB*.75));}`;
const VA = `precision highp float; attribute vec3 aV; attribute vec3 aN; attribute float aB;
uniform mat4 uVP,uM; uniform vec2 uOff; varying vec3 vN,vW; varying float vL;
void main(){vec4 w=uM*vec4(aV,1.); vW=w.xyz; vN=mat3(uM)*aN; vL=aB; gl_Position=uVP*w; gl_Position.xy+=uOff*gl_Position.w;}`;
const FA = `precision mediump float; varying vec3 vN,vW; varying float vL; uniform vec3 uOjo; uniform float uG,uAl,uCara;
void main(){vec3 V=normalize(uOjo-vW),N=normalize(vN); float nv=dot(N,V); N*=sign(nv); nv=abs(nv); vec3 R=reflect(-V,N);
 float f=pow(1.-nv,2.6);
 float s1=smoothstep(.5,.78,R.x)*smoothstep(-.35,.3,R.y)*(1.-smoothstep(.55,.95,R.y));
 float s2=smoothstep(.62,.8,-R.x)*smoothstep(-.6,.2,R.y);
 float s3=smoothstep(.93,.985,R.y);
 vec3 fr=vec3(.79,.23,.43),or=vec3(.93,.72,.28),cr=vec3(1.,.93,.86);
 if(vL>.5){ vec3 c=mix(fr*.42,or*.62,uG)*(.35+.65*nv)+mix(fr,cr,.5)*s2*.7+cr*s1*(.5+.5*uG)+cr*s3*.5+or*uG*f*.5; gl_FragColor=vec4(c,1.)*uAl; return;}
 vec3 c=vec3(.17,.045,.085)+fr*f*.85+fr*s2*.5+mix(fr,or,.35+.5*uG)*s1*.5+cr*s3*.25;
 float a=(.2+.62*f+.35*max(s1,s2))*mix(.8,1.,uCara);
 gl_FragColor=vec4(c*(.35+a*.75),a)*uAl;}`;

function prog(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); p['e' + t] = o; }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader ' + (gl.getShaderInfoLog(p['e' + gl.VERTEX_SHADER]) || gl.getShaderInfoLog(p['e' + gl.FRAGMENT_SHADER]) || gl.getProgramInfoLog(p)));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
  return { p, u };
}
function geometria() {
  const v = [], ix = [], ran = []; const S = 88;
  for (let r = 0; r < NIV; r++) {
    const i0 = ix.length, t0 = r / NIV + .004, t1 = (r + 1) / NIV - .016, F = 5;
    let b = v.length / 7;
    for (let k = 0; k <= F; k++) { const t = t0 + (t1 - t0) * k / F, R = radio(t), y = yDe(t), dr = (radio(t + .004) - radio(t - .004)) / (yDe(t + .004) - yDe(t - .004)), l = Math.hypot(1, dr);
      for (let s = 0; s <= S; s++) { const a = s / S * 6.28318, c = Math.cos(a), z = Math.sin(a); v.push(c * R, y, z * R, c / l, -dr / l, z / l, 0); } }
    for (let k = 0; k < F; k++) for (let s = 0; s < S; s++) { const a = b + k * (S + 1) + s, c = a + S + 1; ix.push(a, a + 1, c, c, a + 1, c + 1); }
    for (const [t, g] of [[t0, .042], [t1, .03]]) { const R = radio(t), y = yDe(t), K = 8; b = v.length / 7;
      for (let k = 0; k <= K; k++) { const q = k / K * 6.28318; for (let s = 0; s <= S; s++) { const a = s / S * 6.28318, c = Math.cos(a), z = Math.sin(a), n = Math.cos(q), m = Math.sin(q); v.push(c * (R + g * n), y + g * m, z * (R + g * n), c * n, m, z * n, 1); } }
      for (let k = 0; k < K; k++) for (let s = 0; s < S; s++) { const a = b + k * (S + 1) + s, c = a + S + 1; ix.push(a, c, a + 1, c, c + 1, a + 1); } }
    ran.push([i0, ix.length - i0]);
  }
  return { v: new Float32Array(v), i: new Uint16Array(ix), ran };
}
function vista(ojo, mira, fov, asp) {
  let z = [0, 1, 2].map(i => ojo[i] - mira[i]), l = Math.hypot(...z); z = z.map(a => a / l);
  let x = [z[2], 0, -z[0]]; l = Math.hypot(...x); x = x.map(a => a / l);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], D = a => -(a[0] * ojo[0] + a[1] * ojo[1] + a[2] * ojo[2]);
  const f = 1 / Math.tan(fov / 2), n = .3, r = 40, A = (r + n) / (n - r), B = 2 * r * n / (n - r), tz = D(z);
  return new Float32Array([f / asp * x[0], f * y[0], A * z[0], -z[0], f / asp * x[1], f * y[1], A * z[1], -z[1], f / asp * x[2], f * y[2], A * z[2], -z[2], f / asp * D(x), f * D(y), A * tz + B, -tz]);
}
// piezas sueltas: desplazamiento y giro de cada anillo cuando no encaja
const SUELTO = [[-.55, .75, .2, .16, -.3], [.95, .42, -.3, -.28, .42], [-1.15, -.02, .3, .34, -.5], [1.0, -.42, .2, -.4, .62], [-.6, -.95, -.3, .5, -.8]];
function anillo(i, k, t, m) {
  const [x, y, z, rx, rz] = SUELTO[i], q = 1 - k, w = Math.sin(t * .5 + i * 1.7) * .06 * q, a = rx * q + w, b = rz * q + w, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), yc = yDe((i + .5) / NIV);
  m.set([cb, ca * sb, sa * sb, 0, -sb, ca * cb, sa * cb, 0, 0, -sa, ca, 0, x * q + sb * yc, y * q + yc + w - ca * cb * yc, z * q - sa * cb * yc, 1]);
  return m;
}

export async function crear(cv, url, movil) {
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sin webgl');
  const bin = await (await fetch(url)).arrayBuffer();
  const N = bin.byteLength / 6 | 0; const u16 = new Uint16Array(bin.byteLength / 2 | 0); u16.set(new Uint16Array(bin, 0, u16.length));
  const azar = new Uint8Array(N * 4); let s = 9; for (let i = 0; i < azar.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; azar[i] = s >> 16; }
  const P = prog(gl, VP, FP), A = prog(gl, VA, FA); await 0;
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const bP = buf(u16), bR = buf(azar), G = geometria(), bV = buf(G.v), bI = buf(G.i, gl.ELEMENT_ARRAY_BUFFER);
  const at = (p, n, b, c, t, no, st, of) => { const l = gl.getAttribLocation(p, n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, t, no, st, of); };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
  const M = Array.from({ length: NIV }, () => new Float32Array(16)), asm = new Float32Array(NIV);
  let W = 1, H = 1, dpr = 1, tope = movil ? 1.5 : 1.5;
  const talla = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, tope); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height); };
  talla();
  const caras = (cual, e, vp, ojo) => {
    gl.useProgram(A.p); at(A.p, 'aV', bV, 3, gl.FLOAT, false, 28, 0); at(A.p, 'aN', bV, 3, gl.FLOAT, false, 28, 12); at(A.p, 'aB', bV, 1, gl.FLOAT, false, 28, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
    gl.uniformMatrix4fv(A.u.uVP, false, vp); gl.uniform2f(A.u.uOff, e.cam.ox, e.cam.oy); gl.uniform3fv(A.u.uOjo, ojo); gl.uniform1f(A.u.uAl, e.anillos); gl.uniform1f(A.u.uCara, cual ? 1 : 0);
    gl.cullFace(cual ? gl.BACK : gl.FRONT);
    for (let i = 0; i < NIV; i++) { gl.uniformMatrix4fv(A.u.uM, false, M[i]); gl.uniform1f(A.u.uG, asm[i]); gl.drawElements(gl.TRIANGLES, G.ran[i][1], gl.UNSIGNED_SHORT, G.ran[i][0] * 2); }
  };
  const yo = {
    talla, dpr: () => dpr, bajar() { if (tope <= .75) return false; tope = Math.max(.75, Math.min(dpr, tope) * .8); talla(); return true; },
    // e = {t, forma, rect:[x,y,w,h] px, piezas:[5], anillos, oro, alfa, cam:{d,el,az,y,ox,oy}}
    pinta(e) {
      const c = e.cam, ojo = [Math.sin(c.az) * Math.cos(c.el) * c.d, c.y + Math.sin(c.el) * c.d, Math.cos(c.az) * Math.cos(c.el) * c.d], vp = vista(ojo, [0, c.y, 0], .6, W / H);
      for (let i = 0; i < NIV; i++) { asm[i] = e.piezas[i]; anillo(i, asm[i], e.t, M[i]); }
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (e.anillos > .01) caras(0, e, vp, ojo);
      gl.useProgram(P.p); at(P.p, 'aP', bP, 2, gl.UNSIGNED_SHORT, true, 6, 0); at(P.p, 'aL', bP, 2, gl.UNSIGNED_BYTE, true, 6, 4); at(P.p, 'aR', bR, 4, gl.UNSIGNED_BYTE, true, 4, 0);
      const r = e.rect, u = P.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4f(u.uRect, (r[0] + r[2] / 2) / W * 2 - 1, 1 - (r[1] + r[3] / 2) / H * 2, r[2] / W, r[3] / H);
      gl.uniform2f(u.uOff, c.ox, c.oy); gl.uniform1f(u.uT, e.t); gl.uniform1f(u.uForma, e.forma); gl.uniform1f(u.uPx, cv.height * 1.6); gl.uniform1f(u.uRW, r[2] / 480 * dpr); gl.uniform1f(u.uOro, e.oro); gl.uniform1f(u.uAl, e.alfa); gl.uniform1fv(u.uA, asm);
      gl.drawArrays(gl.POINTS, 0, N);
      if (e.anillos > .01) caras(1, e, vp, ojo);
    },
  };
  // cuadro de calentamiento: compila los dos programas antes de que haga falta
  yo.pinta({ t: 0, forma: .5, rect: [0, 0, 9, 9], piezas: [0, 0, 0, 0, 0], anillos: .02, oro: 0, alfa: .004, cam: { d: 15, el: .3, az: 0, y: 0, ox: 0, oy: 0 } });
  return yo;
}
export { clamp, suave, mez };
