// Directos junto a los botones del hero: consulta /api/live (TikTok manual en admin, Kick/Twitch automáticos).
// Offline = rojo. Online = verde con punto rojo LIVE.
(function(){
  "use strict";
  var icons=document.querySelectorAll("[data-live-platform]");
  if(!icons.length) return;
  var names={tiktok:"TikTok",twitch:"Twitch",kick:"Kick"};
  function render(data){
    var live={};
    ((data&&data.live)||[]).forEach(function(l){
      if(l&&l.platform) live[String(l.platform).toLowerCase()]=l;
    });
    if(data&&data.tiktok&&data.tiktok.on&&!live.tiktok) live.tiktok={platform:"tiktok"};
    icons.forEach(function(icon){
      var key=icon.getAttribute("data-live-platform");
      var on=!!live[key];
      icon.classList.toggle("is-online",on);
      icon.classList.toggle("is-offline",!on);
      var label=names[key]+" "+(on?"online, en vivo":"offline");
      var state=icon.querySelector(".live-state");
      if(state) state.textContent=on?"Online":"Offline";
      icon.setAttribute("aria-label",label);
      icon.title=label;
      if(on&&live[key].url) icon.href=live[key].url;
    });
  }
  function check(){ fetch("/api/live").then(function(r){return r.json();}).then(render).catch(function(){}); }
  check(); setInterval(check,60000);
})();
