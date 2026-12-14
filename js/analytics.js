// Analíticas propias ExBoarD: sin cookies, sin datos personales.
// Registra visita de página y clics en redes/descargas/tienda vía /api/track
// (Cloudflare Pages Function + KV). Si el KV no está conectado, no pasa nada.
(function(){
  var cfg = window.EXBOARD_ANALYTICS || {};
  // Cloudflare Web Analytics: pega aquí el token cuando Douglas lo cree.
  if (cfg.cloudflareToken) {
    var s=document.createElement('script'); s.defer=true;
    s.src='https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({token:cfg.cloudflareToken}));
    document.head.appendChild(s);
  }
  function send(type,label){
    try{
      var body=JSON.stringify({type:type,label:label||'',path:location.pathname,ref:document.referrer?new URL(document.referrer).hostname:''});
      if(navigator.sendBeacon){navigator.sendBeacon('/api/track',new Blob([body],{type:'application/json'}));}
      else{fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:body,keepalive:true}).catch(function(){});}
    }catch(e){}
  }
  var seen={};
  window.exbTrack=function(label,once){
    if(once){if(seen[label])return;seen[label]=1;}
    send('herramienta',label);
  };
  send('pageview',document.title);
  if(location.pathname.indexOf('/herramientas')===0)window.exbTrack('abrir');
  if(location.pathname.indexOf('/herramientas')===0)document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#btnconnect'))window.exbTrack('mando',true);},true);
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]'); if(!a)return;
    // Salidas de acción (Tienda/Discord): solo cuentan al Confirmar en el modal.
    if(window.exbNeedsConfirm&&window.exbNeedsConfirm(a))return;
    var h=a.href||'';
    if(/discord\.gg|discord\.com/.test(h)&&a.dataset.confirmed==='1') send('click_tienda','discord');
    else if(/tiktok\.com|instagram\.com|facebook\.com|youtube\.com|twitch\.tv|kick\.com|discord\.gg/.test(h)) send('click_red',a.hostname);
    else if(/\/downloads\//.test(h)||/\.(exe|zip|msi)$/i.test(h)) send('click_descarga',h.split('/').pop());
    else if(a.hostname&&a.hostname!==location.hostname) send('click_externo',a.hostname);
  },true);
})();
