// Analíticas propias ExBoarD: sin cookies, sin datos personales.
// Registra visita de página y clics en redes/descargas/tienda vía /api/track
// (Cloudflare Pages Function + KV). Si el KV no está conectado, no pasa nada.
(function(){
  // No contar al admin: si este navegador entró al panel, queda marcado.
  try{ if(localStorage.getItem('exboard-no-count')==='1' || localStorage.getItem('exboard-admin-session')) return; }catch(e){}
  var cfg = window.EXBOARD_ANALYTICS || {};
  // Cloudflare Web Analytics: pega aquí el token cuando Douglas lo cree.
  if (cfg.cloudflareToken) {
    var s=document.createElement('script'); s.defer=true;
    s.src='https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({token:cfg.cloudflareToken}));
    document.head.appendChild(s);
  }
  var sid='';
  try{ sid=sessionStorage.getItem('exb-sid')||''; if(!sid){ sid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2); sessionStorage.setItem('exb-sid',sid); } }catch(e){ sid=String(Date.now())+'-'+Math.random().toString(16).slice(2); }
  function send(type,label){
    try{
      var body=JSON.stringify({type:type,label:label||'',path:location.pathname,sid:sid,ref:document.referrer?new URL(document.referrer).hostname:''});
      if(navigator.sendBeacon){navigator.sendBeacon('/api/track',new Blob([body],{type:'application/json'}));}
      else{fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:body,keepalive:true}).catch(function(){});}
    }catch(e){}
  }
  var seen={};
  function oncePerSession(key){
    try{ var k='exb-counted:'+key; if(sessionStorage.getItem(k))return false; sessionStorage.setItem(k,'1'); return true; }
    catch(e){ if(seen[key])return false; seen[key]=1; return true; }
  }
  window.exbTrack=function(label,once){
    if(once && !oncePerSession('tool:'+label))return;
    send('herramienta',label);
  };
  // Una visita por sesión y página: recargar no infla.
  if(oncePerSession('page:'+location.pathname)) send('pageview',document.title);
  if(location.pathname.indexOf('/herramientas')===0)window.exbTrack('abrir',true);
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
