// Descargas editables desde el panel admin (data/downloads.json).
(function () {
  "use strict";
  var grid = document.getElementById("downloadsGrid");
  var empty = document.getElementById("downloadsEmpty");
  if (!grid) return;
  function showEmpty() { grid.style.display = "none"; if (empty) empty.style.display = ""; }

  function slugify(name){return String(name||"programa").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"programa";}
  function ratingBlock(d){
    var slug=slugify(d.name);
    var wrap=document.createElement("div"); wrap.className="rating"; wrap.dataset.slug=slug;
    var label=document.createElement("div"); label.className="rating-label"; label.textContent="Califica esta app"; wrap.appendChild(label);
    var stars=document.createElement("div"); stars.className="rating-stars"; stars.setAttribute("role","radiogroup");
    stars.setAttribute("aria-label","Calificar "+(d.name||"")+" de 1 a 5 estrellas");
    var mine=0; try{mine=Number(localStorage.getItem("exboard_rating_"+slug))||0;}catch(e){}
    var btns=[];
    function paint(n){btns.forEach(function(b,i){b.classList.toggle("on",i<n);b.setAttribute("aria-checked",i+1===mine?"true":"false");});}
    for(var i=1;i<=5;i++){(function(n){
      var b=document.createElement("button"); b.type="button"; b.className="rating-star"; b.textContent="★";
      b.setAttribute("role","radio"); b.setAttribute("aria-label",n+" estrella"+(n>1?"s":""));
      b.addEventListener("mouseenter",function(){if(!mine)paint(n);});
      b.addEventListener("mouseleave",function(){paint(mine);});
      b.addEventListener("click",function(){if(!mine)vote(n);});
      btns.push(b); stars.appendChild(b);
    })(i);}
    wrap.appendChild(stars);
    var info=document.createElement("div"); info.className="rating-info"; info.textContent="Cargando calificaciones…"; wrap.appendChild(info);
    function show(avg,count){
      info.textContent = count ? (avg.toFixed(1)+" ★ · "+count+" voto"+(count>1?"s":"")+(mine?" · Tu voto: "+mine+" ★":""))
                               : "Sin votos aún — sé el primero en calificar";
      paint(mine || Math.round(avg));
    }
    function vote(n){
      mine=n; paint(n); info.textContent="Guardando tu voto…";
      fetch("/api/ratings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug:slug,stars:n})})
        .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});})
        .then(function(res){
          if(res.ok){try{localStorage.setItem("exboard_rating_"+slug,String(n));}catch(e){}
            show(res.j.average,res.j.count); label.textContent="¡Gracias por calificar!";}
          else if(res.j&&res.j.error==="ya-votaste"){try{localStorage.setItem("exboard_rating_"+slug,String(n));}catch(e){}
            info.textContent="Ya calificaste esta app desde esta conexión 👌";}
          else{mine=0;paint(0);info.textContent="Las calificaciones se están activando, vuelve pronto.";}
        })
        .catch(function(){mine=0;paint(0);info.textContent="No se pudo guardar tu voto, inténtalo de nuevo.";});
    }
    wrap._show=show; wrap._info=info;
    return wrap;
  }
  fetch("data/downloads.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      var items = (data && data.items) || [];
      if (!items.length) { showEmpty(); return; }
      if (empty) empty.style.display = "none";
      items.forEach(function (d) {
        var card = document.createElement("article"); card.className = "download-card";
        var icon = document.createElement("div"); icon.className = "dl-icon";
        icon.setAttribute("aria-hidden", "true"); icon.textContent = d.icon || "📦"; card.appendChild(icon);
        var t = document.createElement("h3"); t.textContent = d.name || ""; card.appendChild(t);
        if (d.description) { var p = document.createElement("p"); p.textContent = d.description; card.appendChild(p); }
        var meta = document.createElement("div"); meta.className = "download-meta";
        [["Versión", d.version], ["Tamaño", d.size]].forEach(function (kv) {
          if (!kv[1]) return;
          var s = document.createElement("span"); s.textContent = kv[0] + " ";
          var b = document.createElement("b"); b.textContent = kv[1]; s.appendChild(b); meta.appendChild(s);
        });
        if (meta.children.length) card.appendChild(meta);
        card.appendChild(ratingBlock(d));
        if (d.file) {
          var btn = document.createElement("a"); btn.className = "btn btn-grad";
          btn.href = d.file; btn.setAttribute("download", ""); btn.textContent = "⬇ Descargar";
          card.appendChild(btn);
        }
        grid.appendChild(card);
      });
      var blocks = grid.querySelectorAll(".rating");
      var slugs = Array.prototype.map.call(blocks, function(b){return b.dataset.slug;}).join(",");
      if (slugs) fetch("/api/ratings?slugs="+encodeURIComponent(slugs))
        .then(function(r){return r.json();})
        .then(function(j){
          blocks.forEach(function(b){
            if (!j.configured) { b._info.textContent="Calificaciones activándose pronto ⭐"; return; }
            var r=(j.ratings||{})[b.dataset.slug]||{average:0,count:0};
            b._show(r.average,r.count);
          });
        })
        .catch(function(){ blocks.forEach(function(b){ b._info.textContent="Calificaciones no disponibles ahora."; }); });
    })
    .catch(showEmpty);
})();
