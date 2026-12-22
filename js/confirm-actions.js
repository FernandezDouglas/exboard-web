// Confirmación antes de salir a otra app por una acción (pedir/comprar/contactar).
// Criterio: confirma correo, teléfono y botones marcados
// data-confirm-action (Tienda, pedido por Discord y botón flotante de
// comunidad Discord). NO confirma navegación interna ni redes, videos o directos.
// La analítica solo se registra al pulsar Confirmar (ver analytics.js).
(function () {
  "use strict";

  function needsConfirm(a) {
    if (!a || a.dataset.confirmed === "1") return false;
    if (a.hasAttribute("data-confirm-action")) return true;
    var h = a.getAttribute("href") || "";
    return /^(mailto|tel):/i.test(h);
  }
  window.exbNeedsConfirm = needsConfirm;

  function destinationName(a) {
    var h = a.getAttribute("href") || "";
    if (/discord\.gg|discord\.com/i.test(h)) return "Discord";
    if (/^mailto:/i.test(h)) return "tu correo";
    if (/^tel:/i.test(h)) return "el teléfono";
    try { return new URL(h, location.href).hostname; } catch (e) { return "otra app"; }
  }

  function showConfirm(a) {
    var old = document.querySelector(".dl-modal-backdrop");
    if (old) old.remove();
    var dest = destinationName(a);
    var product = a.dataset.confirmName || "";
    var price = a.dataset.confirmPrice || "";

    var back = document.createElement("div");
    back.className = "dl-modal-backdrop";
    var box = document.createElement("div");
    box.className = "dl-modal";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Confirmar salida a " + dest);

    var icon = document.createElement("div");
    icon.className = "dl-modal-icon";
    icon.textContent = a.dataset.confirmIcon || (dest === "Discord" ? "🎫" : "🛒");
    box.appendChild(icon);

    var h = document.createElement("h3");
    h.textContent = a.dataset.confirmTitle || (product
      ? "¿Pedir " + product + " por " + dest + "?"
      : "¿Abrir " + dest + "?");
    box.appendChild(h);

    if (price) {
      var meta = document.createElement("p");
      meta.className = "dl-modal-meta";
      meta.textContent = "Precio: " + price;
      box.appendChild(meta);
    }

    var note = document.createElement("p");
    note.className = "dl-modal-note";
    note.textContent = a.dataset.confirmNote || (dest === "Discord"
      ? "Saldrás de exboardgaming.com y entrarás a Discord. Ahí abre tu ticket en la sección de tickets para pedir tu optimización."
      : "Saldrás de exboardgaming.com y se abrirá " + dest + ".");
    box.appendChild(note);

    var row = document.createElement("div");
    row.className = "dl-modal-actions";
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn dl-modal-cancel";
    cancel.textContent = "Cancelar";
    var ok = document.createElement("a");
    ok.className = "btn btn-grad";
    ok.href = a.href;
    ok.target = a.target || "_blank";
    ok.rel = "noopener";
    ok.dataset.confirmed = "1";
    ok.textContent = "✅ Confirmar";

    function close() {
      back.remove();
      document.removeEventListener("keydown", onKey);
      if (a.focus) a.focus();
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    cancel.addEventListener("click", close);
    ok.addEventListener("click", function () { setTimeout(close, 300); });
    back.addEventListener("click", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", onKey);

    row.appendChild(cancel);
    row.appendChild(ok);
    box.appendChild(row);
    back.appendChild(box);
    document.body.appendChild(back);
    cancel.focus();
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || !needsConfirm(a)) return;
    e.preventDefault();
    showConfirm(a);
  });
})();
