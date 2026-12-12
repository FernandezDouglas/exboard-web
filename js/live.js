// Banner EN VIVO: consulta /api/live (TikTok manual en admin, Kick/Twitch automáticos).
(function(){
  "use strict";
  var el=document.getElementById("liveBanner"); if(!el) return;
  function render(data){
    var live=(data&&data.live)||[];
    if(!live.length){ el.hidden=true; el.innerHTML=""; return; }
    el.innerHTML="";
    var dot=document.createElement("span"); dot.className="live-banner-dot"; dot.setAttribute("aria-hidden","true");
    var txt=document.createElement("strong");
    txt.textContent="🔴 EN VIVO ahora en "+live.map(function(l){return l.platform;}).join(" y ");
    el.appendChild(dot); el.appendChild(txt);
    live.forEach(function(l){
      var a=document.createElement("a"); a.href=l.url; a.target="_blank"; a.rel="noopener";
      a.className="live-banner-btn"; a.textContent="Entrar a "+l.platform+" →";
      el.appendChild(a);
    });
    el.hidden=false;
  }
  function check(){ fetch("/api/live").then(function(r){return r.json();}).then(render).catch(function(){}); }
  check(); setInterval(check,60000);
})();
