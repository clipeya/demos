// homografía: caja w×h → cuadrilátero Q (tl,tr,br,bl)
function m3d(w,h,Q){const src=[[0,0],[w,0],[w,h],[0,h]],A=[],b=[];
 src.forEach(([x,y],i)=>{const[X,Y]=Q[i];A.push([x,y,1,0,0,0,-x*X,-y*X]);b.push(X);A.push([0,0,0,x,y,1,-x*Y,-y*Y]);b.push(Y)});
 for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];
  for(let r=c+1;r<8;r++){const f=A[r][c]/A[c][c];for(let k=c;k<8;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}
 const s=Array(8);for(let r=7;r>=0;r--){let v=b[r];for(let k=r+1;k<8;k++)v-=A[r][k]*s[k];s[r]=v/A[r][r]}
 const[a,b_,c,d,e,f,g,i]=s;return `matrix3d(${a},${d},0,${g},${b_},${e},0,${i},0,0,1,0,${c},${f},0,1)`}
const cl=v=>Math.max(0,Math.min(1,v)),sm=v=>{v=cl(v);return v*v*(3-2*v)},out=v=>1-Math.pow(1-cl(v),3);
// pulso de cámara en mano
function mano(t,k=1){return{x:(6*Math.sin(t*2.1)+3.5*Math.sin(t*5.3+1)+1.6*Math.sin(t*11.7))*k,y:(7*Math.sin(t*1.7+.6)+3*Math.sin(t*4.4)+1.4*Math.sin(t*9.9+2))*k,r:(.35*Math.sin(t*1.3+.4)+.12*Math.sin(t*6.1))*k}}
