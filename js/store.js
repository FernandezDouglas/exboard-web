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
      var items = (data && data.items) || [];
      if (!items.length) { showEmpty(); return; }
      if (empty) empty.style.display = "none";
      items.forEach(function (d) {
        var card = document.createElement("article"); card.className = "download-card product-card";
        if (d.image) {
          var img = document.createElement("img"); img.className = "product-img";
          img.src = d.image; img.alt = d.name || "Producto"; img.loading = "lazy"; card.appendChild(img);
        }
        var t = document.createElement("h3"); t.textContent = d.name || ""; card.appendChild(t);
        if (d.description) { var p = document.createElement("p"); p.textContent = d.description; card.appendChild(p); }
        if (d.price) {
          var price = document.createElement("div"); price.className = "product-price";
          price.textContent = d.price; card.appendChild(price);
        }
        var btn = document.createElement("a"); btn.className = "btn btn-grad";
        btn.href = d.order_url || "https://www.instagram.com/exboard_";
        btn.target = "_blank"; btn.rel = "noopener"; btn.textContent = "Pedir por mensaje";
        // Salida de acción: confirm-actions.js pregunta antes de abrir WhatsApp/otra app.
        btn.setAttribute("data-confirm-action", "");
        if (d.name) btn.dataset.confirmName = d.name;
        if (d.price) btn.dataset.confirmPrice = d.price;
        card.appendChild(btn);
        grid.appendChild(card);
      });
    })
    .catch(showEmpty);
})();
