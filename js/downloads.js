// ===== Descargas para la comunidad =====
// Para publicar una descarga nueva:
//   1. Sube el archivo a la carpeta downloads/ del repo.
//   2. Agrega una entrada al arreglo DOWNLOADS de abajo.
//   3. Commit: la web se republica sola y la tarjeta aparece aquí.
//
// Ejemplo de entrada (copia, pega y cambia los datos):
//   {
//     name: "Nombre del programa",
//     description: "Qué hace, en una o dos frases.",
//     version: "1.0",
//     size: "2,4 MB",
//     file: "downloads/nombre-del-archivo.zip",
//     icon: "🛠️"            // opcional
//   },

var DOWNLOADS = [
  // Todavía no hay descargas publicadas.
];

(function () {
  "use strict";
  var grid = document.getElementById("downloadsGrid");
  var empty = document.getElementById("downloadsEmpty");
  if (!grid) return;

  if (!DOWNLOADS.length) {
    grid.style.display = "none";
    if (empty) empty.style.display = "";
    return;
  }
  if (empty) empty.style.display = "none";

  DOWNLOADS.forEach(function (d) {
    var card = document.createElement("article");
    card.className = "download-card";

    var icon = document.createElement("div");
    icon.className = "dl-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = d.icon || "📦";
    card.appendChild(icon);

    var title = document.createElement("h3");
    title.textContent = d.name;
    card.appendChild(title);

    if (d.description) {
      var desc = document.createElement("p");
      desc.textContent = d.description;
      card.appendChild(desc);
    }

    var meta = document.createElement("div");
    meta.className = "download-meta";
    if (d.version) {
      var v = document.createElement("span");
      v.innerHTML = "Versión <b></b>";
      v.querySelector("b").textContent = d.version;
      meta.appendChild(v);
    }
    if (d.size) {
      var s = document.createElement("span");
      s.innerHTML = "Tamaño <b></b>";
      s.querySelector("b").textContent = d.size;
      meta.appendChild(s);
    }
    if (meta.children.length) card.appendChild(meta);

    var btn = document.createElement("a");
    btn.className = "btn btn-grad";
    btn.href = d.file;
    btn.setAttribute("download", "");
    btn.textContent = "⬇ Descargar";
    card.appendChild(btn);

    grid.appendChild(card);
  });
})();
