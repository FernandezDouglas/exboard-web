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

// Noticias y últimos videos editables desde el panel admin (data/news.json).
// Si el archivo no carga o no trae tarjetas válidas, quedan las del HTML.
(function () {
  "use strict";
  var ICONS = {
    facebook: "M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2.1-.1-2.1 0-3.6 1.3-3.6 3.7V11H8.3v3h2.4v7h2.8z",
    tiktok: "M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.6 0-3-.5-3.9-1.3v6.6c0 3.4-2.4 5.8-5.6 5.8A5.5 5.5 0 0 1 5.5 15c0-3.2 2.6-5.7 5.9-5.5v3.1c-1.5-.3-2.8.8-2.8 2.4 0 1.4 1 2.4 2.3 2.4 1.5 0 2.6-1.1 2.6-2.9V3h3.1z",
    youtube: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z",
    instagram: "M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1s-3.6 0-4.8-.1C3.9 21.6 2.4 20 2.3 16.8 2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 4 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"
  };
  var LABELS = { facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", instagram: "Instagram" };
  function safeUrl(v) { return typeof v === "string" && /^https:\/\//i.test(v.trim()) ? v.trim() : ""; }
  function safeImage(v) {
    if (typeof v !== "string") return "";
    v = v.trim();
    return /^https:\/\//i.test(v) || /^\/(?!\/)/.test(v) ? v : "";
  }
  function safeGradient(v, i) {
    if (typeof v === "string" && /^linear-gradient\(120deg, #[0-9a-f]{6}, #[0-9a-f]{6}\)$/i.test(v.trim())) return v.trim();
    return i % 2 ? "linear-gradient(120deg, #00e5ff, #7c4dff)" : "linear-gradient(120deg, #7c4dff, #00e5ff)";
  }
  fetch("data/news.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      if (!data || !Array.isArray(data.items)) return;
      var items = data.items.filter(function (it) {
        return it && typeof it.title === "string" && it.title.trim();
      }).slice(0, 24);
      if (!items.length) return;
      document.querySelectorAll("[data-news]").forEach(function (el) {
        var v = data[el.getAttribute("data-news")];
        if (typeof v === "string" && v.trim()) el.textContent = v.trim();
      });
      var feed = document.getElementById("feed");
      if (!feed) return;
      feed.textContent = "";
      items.forEach(function (it, i) {
        var nets = Object.keys(LABELS).filter(function (k) { return safeUrl(it[k]); });
        var article = document.createElement("article");
        article.className = "post";
        article.setAttribute("data-nets", nets.join(" "));
        var thumb = document.createElement("div");
        thumb.className = "post-thumb";
        thumb.style.setProperty("--thumb", safeGradient(it.gradient, i));
        var img = safeImage(it.image);
        if (img) {
          var im = document.createElement("img");
          im.src = img; im.alt = ""; im.loading = "lazy";
          thumb.appendChild(im);
        }
        if (typeof it.badge === "string" && it.badge.trim()) {
          var badge = document.createElement("span");
          badge.className = "badge-new"; badge.textContent = it.badge.trim();
          thumb.appendChild(badge);
        }
        var tt = document.createElement("span");
        tt.className = "thumb-title";
        tt.textContent = (typeof it.thumb_title === "string" && it.thumb_title.trim()) ? it.thumb_title.trim() : it.title.trim();
        thumb.appendChild(tt);
        article.appendChild(thumb);
        var body = document.createElement("div"); body.className = "post-body";
        var meta = document.createElement("div"); meta.className = "post-meta";
        if (typeof it.date === "string" && it.date.trim()) {
          var d = document.createElement("span"); d.textContent = it.date.trim(); meta.appendChild(d);
        }
        if (typeof it.meta === "string" && it.meta.trim()) {
          var m = document.createElement("span"); m.className = "views"; m.textContent = it.meta.trim(); meta.appendChild(m);
        }
        if (meta.childNodes.length) body.appendChild(meta);
        var h = document.createElement("h3"); h.textContent = it.title.trim(); body.appendChild(h);
        if (typeof it.text === "string" && it.text.trim()) {
          var p = document.createElement("p"); p.textContent = it.text.trim(); body.appendChild(p);
        }
        var tags = Array.isArray(it.tags) ? it.tags.filter(function (t) { return typeof t === "string" && t.trim() && t.trim().length <= 30; }).slice(0, 8) : [];
        if (tags.length) {
          var tagRow = document.createElement("div"); tagRow.className = "post-tags";
          tags.forEach(function (t) { var s = document.createElement("span"); s.textContent = t.trim(); tagRow.appendChild(s); });
          body.appendChild(tagRow);
        }
        if (nets.length) {
          var links = document.createElement("div"); links.className = "post-links";
          nets.forEach(function (k) {
            var a = document.createElement("a");
            a.href = safeUrl(it[k]); a.target = "_blank"; a.rel = "noopener";
            a.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg>';
            a.appendChild(document.createTextNode(LABELS[k]));
            links.appendChild(a);
          });
          body.appendChild(links);
        }
        article.appendChild(body);
        feed.appendChild(article);
      });
    })
    .catch(function () { /* respaldo: tarjetas del HTML */ });
})();
