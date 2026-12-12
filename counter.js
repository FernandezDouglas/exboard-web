// Contador de seguidores: lee counts.json (actualizado cada hora por
// GitHub Actions, ver scripts/update_counts.py) y actualiza el total,
// las tarjetas por red y las cifras del hero.
// Si counts.json no carga, quedan las cifras escritas en index.html.
(function () {
  "use strict";
  var HOUR = 60 * 60 * 1000;
  var totalEl = document.getElementById("totalFollowers");
  var lastEl = document.getElementById("lastUpdated");
  var nextEl = document.getElementById("nextUpdateIn");
  if (!totalEl) return;
  var nextAt = Date.now() + HOUR;

  function fmt(n) { return Number(n).toLocaleString("es-ES"); }
  function fmtTime(d) {
    return d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
  }

  // Red -> dominio del enlace de su tarjeta en la sección Redes.
  var NET_DOMAINS = {
    tiktok: "tiktok.com",
    youtube: "youtube.com",
    instagram: "instagram.com",
    kick: "kick.com"
  };

  function applyCounts(c) {
    var sum = 0, ok = true;
    Object.keys(NET_DOMAINS).forEach(function (net) {
      var v = parseInt(c[net], 10);
      if (isNaN(v) || v < 0) { ok = false; return; }
      sum += v;
      var card = document.querySelector(
        '.social-card[href*="' + NET_DOMAINS[net] + '"]'
      );
      if (card) {
        card.setAttribute("data-followers", v);
        var f = card.querySelector(".followers");
        if (f && f.firstChild) f.firstChild.textContent = fmt(v);
      }
    });
    if (!ok) return;
    var total = parseInt(c.total, 10);
    totalEl.textContent = fmt(isNaN(total) ? sum : total);
    // Cifras del hero: 1ª = TikTok, 2ª = YouTube.
    var stats = document.querySelectorAll(".stats .stat b");
    if (stats[0]) stats[0].textContent = fmt(c.tiktok);
    if (stats[1]) stats[1].textContent = fmt(c.youtube);
    if (lastEl && c.updated) {
      var d = new Date(c.updated);
      if (!isNaN(d)) lastEl.textContent = fmtTime(d);
    }
  }

  function refresh() {
    fetch("counts.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(applyCounts)
      .catch(function () { /* respaldo: cifras ya escritas en la página */ });
    nextAt = Date.now() + HOUR;
  }

  function countdown() {
    if (!nextEl) return;
    var left = Math.max(0, nextAt - Date.now());
    var sec = Math.ceil(left / 1000);
    var mm = Math.floor(sec / 60), ss = sec % 60;
    nextEl.textContent =
      (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
  }

  refresh();
  countdown();
  setInterval(refresh, HOUR);
  setInterval(countdown, 1000);
})();
