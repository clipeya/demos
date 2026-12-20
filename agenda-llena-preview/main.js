(function(){
  var NUM=(window.CONFIG&&CONFIG.WA)||'34600235411';
  var CAL=(window.CONFIG&&CONFIG.CALENDARIO)||'';
  var texto='Hola, quiero reservar una llamada para llenar la agenda de mi clínica.';
  var url=CAL||('https://wa.me/'+NUM+'?text='+encodeURIComponent(texto));
  document.querySelectorAll('[data-llamada]').forEach(function(a){a.href=url;a.target='_blank';a.rel='noopener';});
  var ag=document.querySelector('.agenda');
  if(ag){
    var n=0;ag.querySelectorAll('.hueco').forEach(function(h){h.style.setProperty('--k',n++);});
    requestAnimationFrame(function(){requestAnimationFrame(function(){ag.classList.add('lleno');});});
  }
})();
