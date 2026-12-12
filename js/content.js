// Textos editables desde el panel admin (data/content.json).
// Si el archivo no carga, quedan los textos escritos en el HTML.
(function () {
  "use strict";
  fetch("data/content.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      document.querySelectorAll("[data-content]").forEach(function (el) {
        var v = data[el.getAttribute("data-content")];
        if (typeof v === "string" && v.trim()) el.textContent = v;
      });
    })
    .catch(function () { /* respaldo: textos del HTML */ });
})();
