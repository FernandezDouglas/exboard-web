// JS general de la página: botón volver arriba, filtro de noticias
// y resaltado del menú según la sección visible (scrollspy).
(function () {
  "use strict";

  // Botón volver arriba: aparece al bajar y regresa al inicio.
  // Funciona con clic de mouse (escritorio) y toque (móvil).
  var btn = document.getElementById("toTop");
  if (btn) {
    var onScroll = function () {
      var show = window.scrollY > 300;
      btn.classList.toggle("show", show);
      btn.setAttribute("aria-hidden", show ? "false" : "true");
      btn.tabIndex = show ? 0 : -1;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      // Respaldo por si el desplazamiento suave no responde.
      setTimeout(function () {
        if (window.scrollY > 0) window.scrollTo(0, 0);
      }, 700);
    });
  }

  // Menú: resalta la opción de la sección que se está viendo.
  var navLinks = document.querySelectorAll(".topnav nav a[href^='#']");
  var sections = [];
  navLinks.forEach(function (link) {
    var sec = document.querySelector(link.getAttribute("href"));
    if (sec) sections.push({ link: link, sec: sec });
  });
  function setActive(link) {
    navLinks.forEach(function (l) {
      var on = l === link;
      l.classList.toggle("active", on);
      if (on) l.setAttribute("aria-current", "true");
      else l.removeAttribute("aria-current");
    });
  }
  if (sections.length && "IntersectionObserver" in window) {
    var visible = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      // Gana la primera sección visible en orden de la página.
      for (var i = 0; i < sections.length; i++) {
        if (visible.has(sections[i].sec)) {
          setActive(sections[i].link);
          break;
        }
      }
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { observer.observe(s.sec); });
  }
  // Al hacer clic, el resaltado se mueve de inmediato.
  navLinks.forEach(function (link) {
    link.addEventListener("click", function () { setActive(link); });
  });

  // Aparición suave de secciones al entrar en pantalla.
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll("main section").forEach(function (sec) {
      sec.classList.add("reveal");
      revealObserver.observe(sec);
    });
  }

  // Filtro de la sección de noticias por red.
  var chips = document.querySelectorAll(".chip");
  var posts = document.querySelectorAll("#feed .post");
  var empty = document.getElementById("feedEmpty");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      chip.setAttribute("aria-pressed", "true");
      var f = chip.getAttribute("data-filter");
      var visibleCount = 0;
      posts.forEach(function (p) {
        var nets = (p.getAttribute("data-nets") || "").split(" ");
        var show = f === "all" || nets.indexOf(f) !== -1;
        p.style.display = show ? "" : "none";
        if (show) visibleCount++;
      });
      if (empty) empty.style.display = visibleCount === 0 ? "block" : "none";
    });
  });
  // Copiar usuario (Discord) al portapapeles con confirmación visual.
  document.querySelectorAll("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function () {
      var text = el.getAttribute("data-copy");
      var label = el.querySelector(".copy-label") || el;
      var original = label.textContent;
      var done = function () {
        label.textContent = "¡Copiado! ✅ " + text;
        label.classList.add("copied");
        setTimeout(function () { label.textContent = original; label.classList.remove("copied"); }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta); done();
      }
    });
  });
})();

// Menú hamburguesa móvil en cascada (responsive aprobado 2026-12-14)
(function () {
  var btn = document.getElementById('navToggle');
  var nav = document.getElementById('mainNav');
  if (!btn || !nav) return;
  function close() {
    nav.classList.remove('open');
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menú');
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = nav.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) close();
  });
  document.addEventListener('click', function (e) {
    if (nav.classList.contains('open') && !e.target.closest('.topnav')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 860) close();
  });
})();
