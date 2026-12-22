// Tienda editable desde el panel admin (data/products.json).
// Tarjetas resumidas 4 por fila + modal con detalle completo (Douglas 2026-12-22).
(function () {
  "use strict";
  var grid = document.getElementById("storeGrid");
  var empty = document.getElementById("storeEmpty");
  if (!grid) return;
  function showEmpty() { grid.style.display = "none"; if (empty) empty.style.display = ""; }

  // Modal de producto
  var modal = document.createElement("div");
  modal.className = "product-modal"; modal.hidden = true;
  modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
  modal.innerHTML = '<div class="product-modal-box"><button type="button" class="product-modal-x" aria-label="Cerrar">×</button><div class="product-modal-body"></div></div>';
  document.body.appendChild(modal);
  var modalBody = modal.querySelector(".product-modal-body");
  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; }
  modal.querySelector(".product-modal-x").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  function actionBtn(d, cls) {
    var btn = document.createElement("a"); btn.className = cls || "btn btn-grad";
    btn.href = d.order_url || "https://discord.gg/UF9n665pkH";
    var internal = /^\/(?!\/)/.test(btn.href.replace(location.origin, ""));
    if (!internal) { btn.target = "_blank"; btn.rel = d.note ? "sponsored noopener noreferrer" : "noopener"; }
    btn.textContent = d.button_label || "Pedir por Discord 🎫";
    if (!internal) btn.setAttribute("data-confirm-action", "");
    if (d.name) btn.dataset.confirmName = d.name;
    if (d.price) btn.dataset.confirmPrice = d.price;
    if (d.confirm_title) btn.dataset.confirmTitle = d.confirm_title;
    return btn;
  }
  function openModal(d) {
    modalBody.innerHTML = "";
    if (d.image) { var img = document.createElement("img"); img.className = "product-modal-img"; img.src = d.image; img.alt = d.name || "Producto"; modalBody.appendChild(img); }
    if (d.badge && d.badge.trim().toLowerCase() !== (d.price || "").trim().toLowerCase()) { var b = document.createElement("div"); b.className = "product-badge"; b.textContent = d.badge; modalBody.appendChild(b); }
    var t = document.createElement("h3"); t.textContent = d.name || ""; modalBody.appendChild(t);
    if (d.description) { var p = document.createElement("p"); p.className = "product-modal-desc"; p.textContent = d.description; modalBody.appendChild(p); }
    if (d.price) { var pr = document.createElement("div"); pr.className = "product-price"; pr.textContent = d.price; modalBody.appendChild(pr); }
    modalBody.appendChild(actionBtn(d));
    if (d.note) { var n = document.createElement("p"); n.className = "product-note"; n.textContent = d.note; modalBody.appendChild(n); }
    modal.hidden = false; document.body.style.overflow = "hidden";
  }

  fetch("data/products.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      if (data && data.enabled === false) {
        var sec = document.getElementById("tienda"); if (sec) sec.hidden = true;
        document.querySelectorAll('a[href="#tienda"]').forEach(function (a) { a.hidden = true; });
        return;
      }
      document.querySelectorAll("[data-store]").forEach(function (el) {
        if (el.getAttribute("data-store") === "subtitle") return;
        var v = data && data[el.getAttribute("data-store")];
        if (typeof v === "string" && v.trim()) el.textContent = v.trim();
      });
      var items = (data && data.items) || [];
      if (!items.length) { showEmpty(); return; }
      if (empty) empty.style.display = "none";
      items.forEach(function (d) {
        var card = document.createElement("article");
        card.className = "download-card product-card product-compact" + (/gratis/i.test(d.price || "") ? " product-free" : "");
        if (d.image) { var img = document.createElement("img"); img.className = "product-img"; img.src = d.image; img.alt = d.name || "Producto"; img.loading = "lazy"; card.appendChild(img); }
        if (d.badge && d.badge.trim().toLowerCase() !== (d.price || "").trim().toLowerCase()) { var badge = document.createElement("div"); badge.className = "product-badge"; badge.textContent = d.badge; card.appendChild(badge); }
        var t = document.createElement("h3"); t.textContent = d.name || ""; card.appendChild(t);
        if (d.price) { var price = document.createElement("div"); price.className = "product-price"; price.textContent = d.price; card.appendChild(price); }
        var actions = document.createElement("div"); actions.className = "product-actions";
        actions.appendChild(actionBtn(d));
        var more = document.createElement("button"); more.type = "button"; more.className = "btn btn-ghost product-more"; more.textContent = "Ver más";
        more.addEventListener("click", function () { openModal(d); });
        actions.appendChild(more);
        card.appendChild(actions);
        grid.appendChild(card);
      });
    })
    .catch(showEmpty);
})();
