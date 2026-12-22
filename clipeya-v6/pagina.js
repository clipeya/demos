const C=window.CONFIG||{},q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
qa('[data-d]').forEach(a=>a.addEventListener('click',()=>{const i=qa('#f [name=d]').find(x=>x.value===a.dataset.d);if(i)i.checked=true}));
q('#f').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target),r=sessionStorage.getItem('ju');let t='Hola, tengo '+d.get('n')+'.';if(d.get('d'))t+=' Mi problema: «'+d.get('d')+'».';if(r)t+=' En el juego se me fueron '+r+'.';window.open('https://wa.me/'+C.WA+'?text='+encodeURIComponent(t),'_blank','noopener')});
// solo corre el vídeo que se ve
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!calma){const o=new IntersectionObserver(E=>E.forEach(({target:v,isIntersecting:s})=>{if(s){if(!v.src)v.src=v.dataset.s;v.play().catch(()=>{})}else v.pause()}),{threshold:.6});qa('video[data-s]').forEach(v=>o.observe(v))}
// arrastrar el carril con el ratón
const t=q('.tr');let x=null,l;t.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'){x=e.clientX;l=t.scrollLeft;t.setPointerCapture(e.pointerId);t.style.scrollSnapType='none'}});t.addEventListener('pointermove',e=>{if(x!==null)t.scrollLeft=l-(e.clientX-x)});['pointerup','pointercancel'].forEach(n=>t.addEventListener(n,()=>{x=null;t.style.scrollSnapType=''}));
