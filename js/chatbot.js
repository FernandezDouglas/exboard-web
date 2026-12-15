/* EX — widget de chat de ExBoarD. Aprendizaje controlado: las preguntas
   desconocidas se dejan en revisión y solo se aprenden respuestas
   aprobadas por Douglas en el panel admin. */
(function () {
  "use strict";
  var data = window.EX_CHATBOT;
  if (!data) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function normalize(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  }
  function findIntent(text) {
    var q = " " + normalize(text) + " ", best = null, bestScore = 0;
    data.intents.forEach(function (intent) {
      var score = 0;
      intent.keywords.forEach(function (k) {
        var nk = normalize(k);
        if (nk && q.indexOf(nk) !== -1) score += nk.indexOf(" ") !== -1 ? 3 : 1;
      });
      if (score > bestScore) { bestScore = score; best = intent; }
    });
    return bestScore > 0 ? best : null;
  }

  var learned = [];
  fetch("/api/chatbot/approved").then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.approved) learned = d.approved; }).catch(function () {});
  function findLearned(text) {
    var q = normalize(text), best = null, bestScore = 0;
    learned.forEach(function (item) {
      var keys = (item.keywords && item.keywords.length ? item.keywords : [item.question]);
      keys.forEach(function (k) {
        var nk = normalize(k); if (!nk) return;
        var score = 0;
        if (q === nk) score = 100;
        else if (q.indexOf(nk) !== -1 || nk.indexOf(q) !== -1) score = 60;
        else {
          var qw = q.split(" "), kw = nk.split(" "), hit = 0;
          kw.forEach(function (w) { if (w.length > 2 && qw.indexOf(w) !== -1) hit++; });
          if (kw.length && hit / kw.length >= 0.6) score = 30 + hit;
        }
        if (score > bestScore) { bestScore = score; best = item; }
      });
    });
    return bestScore >= 30 ? best : null;
  }
  function leaveForReview(text) {
    if (/(https?:\/\/|www\.|[\w.+-]+@[\w-]+\.[\w.]+)/i.test(text)) return;
    if (/(?:\+?\d[\s().-]*){7,}\d/.test(text)) return;
    try {
      fetch("/api/chatbot/question", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text.slice(0, 240) }) }).catch(function () {});
    } catch (e) {}
  }

  var root = el("div", "exchat");
  var button = el("button", "exchat-btn");
  button.type = "button";
  button.setAttribute("aria-label", "Abrir chat con EX, asistente de ExBoarD");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "exchatPanel");
  var btnImg = el("img"); btnImg.src = "assets/ex-avatar.png"; btnImg.className = "exchat-face"; btnImg.alt = ""; btnImg.setAttribute("aria-hidden", "true");
  button.appendChild(btnImg);
  button.appendChild(el("span", "exchat-btn-label", "EX"));

  var panel = el("section", "exchat-panel");
  panel.id = "exchatPanel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat con EX, asistente de ExBoarD");
  panel.hidden = true;

  var header = el("div", "exchat-header");
  var hImg = el("img", "exchat-avatar"); hImg.src = "assets/ex-avatar.png"; hImg.alt = "";
  var hText = el("div", "exchat-header-text");
  hText.appendChild(el("strong", "", "EX"));
  hText.appendChild(el("span", "", "Asistente de ExBoarD · en línea"));
  var closeBtn = el("button", "exchat-close", "✕");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Cerrar chat");
  header.appendChild(hImg); header.appendChild(hText); header.appendChild(closeBtn);

  var log = el("div", "exchat-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  log.setAttribute("aria-label", "Mensajes del chat");

  var quick = el("div", "exchat-quick");
  quick.setAttribute("aria-label", "Preguntas rápidas");

  var form = el("form", "exchat-form");
  var input = el("input", "exchat-input");
  input.type = "text";
  input.placeholder = "Pregúntale a EX…";
  input.setAttribute("aria-label", "Escribe tu pregunta para EX");
  input.autocomplete = "off";
  var send = el("button", "exchat-send", "Enviar");
  send.type = "submit";
  form.appendChild(input); form.appendChild(send);

  panel.appendChild(header); panel.appendChild(log); panel.appendChild(quick); panel.appendChild(form);
  root.appendChild(panel); root.appendChild(button);
  document.body.appendChild(root);

  function addLinks(parent, links) {
    if (!links || !links.length) return;
    var wrap = el("div", "exchat-links");
    links.forEach(function (l) {
      if (!l || !l.href || !(/^(#|https:\/\/|mailto:)/.test(l.href))) return;
      var a = el("a", "exchat-link", l.label || l.href);
      a.href = l.href;
      if (/^https:\/\//.test(l.href)) { a.target = "_blank"; a.rel = "noopener"; }
      else a.addEventListener("click", function () { toggle(false); });
      wrap.appendChild(a);
    });
    if (wrap.children.length) parent.appendChild(wrap);
  }
  function addMsg(text, who, links) {
    var msg = el("div", "exchat-msg exchat-" + who);
    if (who.indexOf("bot") === 0) {
      var face = el("img", "exchat-msg-face"); face.src = "assets/ex-avatar.png"; face.alt = ""; face.setAttribute("aria-hidden", "true");
      msg.appendChild(face);
    }
    var body = el("div", "exchat-msg-body");
    body.appendChild(el("p", "", text));
    msg.appendChild(body);
    addLinks(body, links);
    log.appendChild(msg);
    log.scrollTop = log.scrollHeight;
    return msg;
  }
  function reply(text) {
    var typing = addMsg("", "bot exchat-typing");
    typing.querySelector("p").innerHTML = "EX está escribiendo <span class=\"exchat-dots\"><i></i><i></i><i></i></span>";
    setTimeout(function () {
      typing.remove();
      var learnedHit = findLearned(text);
      if (learnedHit) { addMsg(learnedHit.answer, "bot"); return; }
      var intent = findIntent(text);
      if (intent) addMsg(intent.answer, "bot", intent.links);
      else {
        leaveForReview(text);
        addMsg(data.fallback, "bot", data.fallbackLinks);
      }
    }, 450);
  }
  function ask(text) {
    var q = (text || "").trim();
    if (!q) return;
    addMsg(q, "user");
    reply(q);
  }

  (data.quickReplies || []).forEach(function (q) {
    var b = el("button", "exchat-chip", q);
    b.type = "button";
    b.addEventListener("click", function () { ask(q); });
    quick.appendChild(b);
  });

  var greeted = false;
  function toggle(open) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Cerrar chat con EX" : "Abrir chat con EX, asistente de ExBoarD");
    root.classList.toggle("open", open);
    document.body.classList.toggle("exchat-open", open);
    if (open) {
      if (!greeted) { greeted = true; var g = addMsg(data.greeting, "bot"); g.classList.add("exchat-greet"); }
      input.focus();
    } else {
      button.focus();
    }
  }
  button.addEventListener("click", function () { toggle(panel.hidden); });
  closeBtn.addEventListener("click", function () { toggle(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) toggle(false);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    ask(input.value);
    input.value = "";
    input.focus();
  });
})();
