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
      document.querySelectorAll("[data-content-tags]").forEach(function (row) {
        var tags = data[row.getAttribute("data-content-tags")];
        if (!Array.isArray(tags)) return;
        var clean = tags.filter(function (tag) {
          return typeof tag === "string" && tag.trim() && tag.trim().length <= 40;
        }).slice(0, 8);
        row.textContent = "";
        row.hidden = clean.length === 0;
        clean.forEach(function (tag, i) {
          var pill = document.createElement("span");
          pill.className = "role-pill" + (i === 0 ? " hot" : "");
          pill.textContent = tag.trim();
          row.appendChild(pill);
        });
      });
    })
    .catch(function () { /* respaldo: textos del HTML */ });
})();
