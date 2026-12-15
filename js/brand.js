// Marca editable desde el panel admin (data/brand.json).
// Si el archivo no carga o trae datos inválidos, quedan nombre, logo,
// colores y enlaces escritos en el HTML (respaldo Estable 1.0).
(function () {
  "use strict";
  var THEMES = {
    neon: ["#00e5ff", "#7c4dff"],
    rojo: ["#ff2a3c", "#ff7a18"],
    verde: ["#39ff6a", "#00c2a8"],
    dorado: ["#ffd23f", "#ff8a00"],
    rosa: ["#ff4fd8", "#7c4dff"],
    hielo: ["#7dd7ff", "#2f6bff"]
  };
  function isHex(v) { return /^#[0-9a-f]{6}$/i.test(String(v || "")); }
  function isSafeUrl(v) {
    return typeof v === "string" && (/^https:\/\//i.test(v) || /^\/(?!\/)/.test(v));
  }
  function rgba(hex, alpha) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + alpha + ")";
  }
  fetch("/data/brand.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (brand) {
      if (!brand || typeof brand !== "object") return;
      var theme = THEMES[brand.theme] || THEMES.neon;
      var primary = isHex(brand.primary) ? brand.primary : theme[0];
      var secondary = isHex(brand.secondary) ? brand.secondary : theme[1];
      var root = document.documentElement.style;
      root.setProperty("--cyan", primary);
      root.setProperty("--violet", secondary);
      root.setProperty("--grad", "linear-gradient(92deg," + primary + "," + secondary + ")");
      root.setProperty("--line", rgba(primary, 0.16));

      var name = typeof brand.name === "string" ? brand.name.trim() : "";
      if (name) {
        document.querySelectorAll("[data-brand-name]").forEach(function (el) { el.textContent = name; });
        document.querySelectorAll("[data-brand-aria]").forEach(function (el) {
          el.setAttribute("aria-label", el.getAttribute("data-brand-aria").replaceAll("{name}", name));
        });
      }
      var title = typeof brand.title === "string" ? brand.title.trim() : "";
      if (title && document.querySelector("[data-brand-title]")) {
        document.title = title;
        ["og:title", "twitter:title"].forEach(function (key) {
          var meta = document.querySelector('meta[property="' + key + '"],meta[name="' + key + '"]');
          if (meta) meta.setAttribute("content", title);
        });
      }
      if (isSafeUrl(brand.logo)) {
        document.querySelectorAll("[data-brand-logo]").forEach(function (el) { el.src = brand.logo; });
        document.querySelectorAll('link[rel="icon"][type="image/png"],link[rel="apple-touch-icon"]').forEach(function (el) {
          el.href = brand.logo;
        });
      }
      var socials = brand.socials && typeof brand.socials === "object" ? brand.socials : {};
      document.querySelectorAll("[data-brand-social]").forEach(function (el) {
        var url = socials[el.getAttribute("data-brand-social")];
        if (isSafeUrl(url) && /^https:\/\//i.test(url)) el.href = url;
      });
    })
    .catch(function () { /* respaldo: valores del HTML */ });
})();
