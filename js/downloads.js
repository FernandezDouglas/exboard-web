// Descargas editables desde el panel admin (data/downloads.json).
(function () {
  "use strict";
  var grid = document.getElementById("downloadsGrid");
  var empty = document.getElementById("downloadsEmpty");
  if (!grid) return;
  function showEmpty() { grid.style.display = "none"; if (empty) empty.style.display = ""; }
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
        if (d.file) {
          var btn = document.createElement("a"); btn.className = "btn btn-grad";
          btn.href = d.file; btn.setAttribute("download", ""); btn.textContent = "⬇ Descargar";
          card.appendChild(btn);
        }
        grid.appendChild(card);
      });
    })
    .catch(showEmpty);
})();
