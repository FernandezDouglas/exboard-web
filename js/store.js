// Tienda editable desde el panel admin (data/products.json).
(function () {
  "use strict";
  var grid = document.getElementById("storeGrid");
  var empty = document.getElementById("storeEmpty");
  if (!grid) return;
  function showEmpty() { grid.style.display = "none"; if (empty) empty.style.display = ""; }
  fetch("data/products.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      if (data && data.enabled === false) {
        var sec = document.getElementById("tienda"); if (sec) sec.hidden = true;
        document.querySelectorAll('a[href="#tienda"]').forEach(function (a) { a.hidden = true; });
        return;
      }
      document.querySelectorAll("[data-store]").forEach(function (el) {
        var v = data && data[el.getAttribute("data-store")];
        if (typeof v === "string" && v.trim()) el.textContent = v.trim();
      });
      var items = (data && data.items) || [];
      if (!items.length) { showEmpty(); return; }
      if (empty) empty.style.display = "none";
      items.forEach(function (d) {
        var card = document.createElement("article"); card.className = "download-card product-card" + (/gratis/i.test(d.price||"") ? " product-free" : "");
        if (d.image) {
          var img = document.createElement("img"); img.className = "product-img";
          img.src = d.image; img.alt = d.name || "Producto"; img.loading = "lazy"; card.appendChild(img);
        }
        if (d.badge) {
          var badge = document.createElement("div"); badge.className = "product-badge";
          badge.textContent = d.badge; card.appendChild(badge);
        }
        var t = document.createElement("h3"); t.textContent = d.name || ""; card.appendChild(t);
        if (d.description) { var p = document.createElement("p"); p.textContent = d.description; card.appendChild(p); }
        if (d.price) {
          var price = document.createElement("div"); price.className = "product-price";
          price.textContent = d.price; card.appendChild(price);
        }
        var btn = document.createElement("a"); btn.className = "btn btn-grad";
        btn.href = d.order_url || "https://discord.gg/UF9n665pkH";
        var internal = /^\/(?!\/)/.test(btn.href.replace(location.origin, ""));
        if (!internal) { btn.target = "_blank"; btn.rel = d.note ? "sponsored noopener noreferrer" : "noopener"; }
        btn.textContent = d.button_label || "Pedir por Discord 🎫";
        // Salida de acción: confirm-actions.js pregunta antes de abrir Discord.
        if (!internal) btn.setAttribute("data-confirm-action", "");
        if (d.name) btn.dataset.confirmName = d.name;
        if (d.price) btn.dataset.confirmPrice = d.price;
        if (d.confirm_title) btn.dataset.confirmTitle = d.confirm_title;
        card.appendChild(btn);
        if (d.note) {
          var note = document.createElement("p"); note.className = "product-note";
          note.textContent = d.note; card.appendChild(note);
        }
        grid.appendChild(card);
      });
    })
    .catch(showEmpty);
})();
