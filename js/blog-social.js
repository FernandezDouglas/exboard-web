// Comentarios tipo red social + estrellas en cada noticia.
// Leer no pide login. El login con Google se pide SOLO al participar:
// comentar, responder, reaccionar o calificar.
(function(){
  var box = document.querySelector('[data-blog-social]');
  if(!box) return;
  var slug = box.getAttribute('data-slug') || '';
  var esc = function(s){ return String(s||'').replace(/[&<>\"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var config = {configured:false, googleClientId:''};
  var state = {rating:{average:0,count:0}, comments:[], myStars:0};
  var parentId = null, pendingAction = null;

  function credential(){
    try{
      var t = sessionStorage.getItem('exb-google-credential') || '';
      if(!t) return '';
      var payload = JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      if(payload.exp && payload.exp*1000 < Date.now()){ sessionStorage.removeItem('exb-google-credential'); return ''; }
      return t;
    }catch(e){ return ''; }
  }
  function myProfile(){
    try{
      var t = credential(); if(!t) return null;
      var p = JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      return {name:p.name||'Gamer', picture:p.picture||''};
    }catch(e){ return null; }
  }
  function adminToken(){
    try{
      var d = JSON.parse(localStorage.getItem('exboard-admin-session')||'null');
      return d && typeof d.token === 'string' ? d.token : '';
    }catch(e){ return ''; }
  }
  function api(path, opts){
    opts = opts || {};
    opts.headers = Object.assign({'Content-Type':'application/json'}, opts.headers||{});
    return fetch(path, opts).then(function(r){
      return r.json().catch(function(){ return {}; }).then(function(d){
        if(!r.ok) throw d; return d; });
    });
  }
  function authApi(path, body){
    return api(path, {method:'POST',
      headers:{Authorization:'Bearer '+credential()},
      body:JSON.stringify(Object.assign({slug:slug}, body||{}))});
  }
  function timeLabel(at){
    try{
      return new Intl.DateTimeFormat('es',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
        .format(new Date(at));
    }catch(e){ return ''; }
  }
  function starsHtml(){
    var avg = state.rating.average || 0, count = state.rating.count || 0;
    var btns = '';
    for(var i=1;i<=5;i++){
      var on = (state.myStars ? i<=state.myStars : i<=Math.round(avg));
      btns += '<button type="button" class="bs-star'+(on?' on':'')+'" data-star="'+i+'" '+
        'aria-label="Calificar con '+i+' estrellas">★</button>';
    }
    return '<div class="bs-rating"><div><h2>¿Te gustó esta noticia?</h2>'+
      '<p>'+(count ? '<b>'+avg.toFixed(1)+'</b> de 5 · '+count+(count===1?' voto':' votos')
                   : 'Sé el primero en calificarla')+'</p></div>'+
      '<div class="bs-stars" role="group" aria-label="Calificar esta noticia">'+btns+'</div></div>';
  }
  function commentHtml(c, isReply){
    var initial = esc((c.name||'G').trim().charAt(0).toUpperCase());
    var avatar = c.picture
      ? '<img class="bs-avatar" src="'+esc(c.picture)+'" alt="" loading="lazy" referrerpolicy="no-referrer">'
      : '<span class="bs-avatar bs-avatar-fallback">'+initial+'</span>';
    var admin = adminToken()
      ? '<button type="button" class="bs-mini bs-mod" data-mod="hide" data-id="'+esc(c.id)+'">Ocultar</button>'+
        '<button type="button" class="bs-mini bs-mod" data-mod="delete" data-id="'+esc(c.id)+'">Borrar</button>'
      : '';
    return '<div class="bs-comment'+(isReply?' bs-reply':'')+'" data-cid="'+esc(c.id)+'">'+avatar+
      '<div class="bs-bubble"><div class="bs-head"><b>'+esc(c.name)+'</b>'+
      '<time>'+esc(timeLabel(c.at))+'</time></div>'+
      '<p>'+esc(c.text)+'</p>'+
      '<div class="bs-actions">'+
      '<button type="button" class="bs-mini" data-react="like" data-id="'+esc(c.id)+'">❤️ '+
        ((c.reactions&&c.reactions.like)||0)+'</button>'+
      '<button type="button" class="bs-mini" data-react="fire" data-id="'+esc(c.id)+'">🔥 '+
        ((c.reactions&&c.reactions.fire)||0)+'</button>'+
      (isReply ? '' : '<button type="button" class="bs-mini" data-reply="'+esc(c.id)+'" '+
        'data-name="'+esc(c.name)+'">Responder</button>')+
      admin+'</div></div></div>';
  }
  function render(){
    var me = myProfile();
    var tops = state.comments.filter(function(c){ return !c.parentId; });
    var list = tops.map(function(c){
      var replies = state.comments.filter(function(r){ return r.parentId===c.id; });
      return commentHtml(c,false) + replies.map(function(r){ return commentHtml(r,true); }).join('');
    }).join('');
    var ready = config.configured;
    box.innerHTML =
      starsHtml()+
      '<div class="bs-chat"><h2>Comentarios de la comunidad</h2>'+
      '<p class="bs-sub">Lee sin cuenta. Para comentar, responder, reaccionar o calificar '+
      'solo inicia sesión con Google en ese momento.</p>'+
      '<div class="bs-list">'+(list || '<p class="bs-empty">Todavía no hay comentarios. '+
        '¿Quién abre el debate? 👇</p>')+'</div>'+
      (parentId ? '<p class="bs-replying">Respondiendo a <b>'+esc(box.dataset.replyName||'')+
        '</b> <button type="button" class="bs-mini" id="bs-cancel-reply">Cancelar</button></p>' : '')+
      '<div class="bs-composer">'+
      (me && me.picture ? '<img class="bs-avatar" src="'+esc(me.picture)+'" alt="" referrerpolicy="no-referrer">'
                        : '<span class="bs-avatar bs-avatar-fallback">'+esc(me?(me.name||'G').charAt(0).toUpperCase():'?')+'</span>')+
      '<textarea id="bs-text" maxlength="500" rows="2" placeholder="'+
        (me ? 'Escribe tu comentario…' : 'Escribe tu comentario… te pediremos Google al enviarlo')+
        '" aria-label="Escribe tu comentario"></textarea>'+
      '<button type="button" class="btn btn-grad bs-send" id="bs-send">Comentar</button></div>'+
      '<p class="bs-msg" id="bs-msg" role="status"></p>'+
      (ready ? '' : '<p class="bs-note">Estamos activando los comentarios con Google. '+
        'La lectura ya está abierta; participar se habilita en cuanto quede el acceso.</p>')+
      '</div>';
    bind();
  }
  function msg(text){
    var el = document.getElementById('bs-msg');
    if(el) el.textContent = text || '';
  }
  function friendly(err){
    var code = err && err.error;
    if(code==='sin-enlaces') return 'Sin enlaces en los comentarios, por seguridad.';
    if(code==='espera') return 'Espera unos segundos entre comentarios.';
    if(code==='limite') return 'Llegaste al límite de comentarios por ahora.';
    if(code==='texto-corto') return 'Escribe un comentario un poco más largo.';
    if(code==='oauth-no-configurado' || code==='kv-no-configurado')
      return 'Los comentarios se están activando. Inténtalo pronto.';
    if(code==='login-vencido' || code==='login-invalido' || code==='login-requerido')
      return 'Vuelve a iniciar sesión con Google para participar.';
    return 'No se pudo completar. Inténtalo de nuevo.';
  }
  function requireLogin(action){
    if(credential()){ action(); return; }
    pendingAction = action;
    if(!config.googleClientId){ msg(friendly({error:'oauth-no-configurado'})); return; }
    openLogin();
  }
  function openLogin(){
    var modal = document.getElementById('bs-login-modal');
    if(!modal){
      modal = document.createElement('div');
      modal.id = 'bs-login-modal';
      modal.className = 'bs-modal';
      modal.innerHTML = '<div class="bs-modal-card" role="dialog" aria-modal="true" '+
        'aria-label="Iniciar sesión con Google"><h2>Participa con tu cuenta de Google</h2>'+
        '<p>Solo para comentar, responder, reaccionar o calificar. '+
        'Se mostrará tu nombre y foto de Google; tu correo no se publica.</p>'+
        '<div id="bs-google-btn"></div>'+
        '<button type="button" class="bs-mini" id="bs-login-close">Ahora no</button></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function(e){
        if(e.target===modal || e.target.id==='bs-login-close') modal.hidden = true;
      });
    }
    modal.hidden = false;
    loadGis(function(){
      if(!window.google || !google.accounts) { msg('No se pudo cargar Google.'); return; }
      google.accounts.id.initialize({
        client_id: config.googleClientId,
        callback: function(resp){
          if(resp && resp.credential){
            try{ sessionStorage.setItem('exb-google-credential', resp.credential); }catch(e){}
            modal.hidden = true;
            render();
            if(pendingAction){ var a = pendingAction; pendingAction = null; a(); }
          }
        }
      });
      var holder = document.getElementById('bs-google-btn');
      holder.innerHTML = '';
      google.accounts.id.renderButton(holder,
        {theme:'filled_black', size:'large', text:'continue_with', locale:'es'});
    });
  }
  var gisLoading = false, gisQueue = [];
  function loadGis(cb){
    if(window.google && google.accounts){ cb(); return; }
    gisQueue.push(cb);
    if(gisLoading) return;
    gisLoading = true;
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = function(){ gisQueue.splice(0).forEach(function(f){ f(); }); };
    s.onerror = function(){ msg('No se pudo cargar Google.'); };
    document.head.appendChild(s);
  }
  function refresh(){
    return api('/api/social?slug='+encodeURIComponent(slug)).then(function(d){
      state.rating = d.rating || state.rating;
      state.comments = d.comments || [];
      render();
    }).catch(function(){ render(); });
  }
  function bind(){
    box.querySelectorAll('[data-star]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var stars = Number(btn.getAttribute('data-star'));
        requireLogin(function(){
          authApi('/api/social/rating', {stars:stars}).then(function(d){
            state.rating = d.rating; state.myStars = d.myStars; render();
            msg('¡Gracias por calificar! ⭐');
          }).catch(function(e){ msg(friendly(e)); });
        });
      });
    });
    var send = document.getElementById('bs-send');
    if(send) send.addEventListener('click', function(){
      var text = (document.getElementById('bs-text')||{}).value || '';
      if(text.trim().length < 2){ msg('Escribe tu comentario primero.'); return; }
      requireLogin(function(){
        authApi('/api/social/comment', {text:text, parentId:parentId}).then(function(){
          parentId = null; delete box.dataset.replyName;
          refresh();
        }).catch(function(e){ msg(friendly(e)); });
      });
    });
    var cancel = document.getElementById('bs-cancel-reply');
    if(cancel) cancel.addEventListener('click', function(){
      parentId = null; delete box.dataset.replyName; render();
    });
    box.querySelectorAll('[data-reply]').forEach(function(btn){
      btn.addEventListener('click', function(){
        parentId = btn.getAttribute('data-reply');
        box.dataset.replyName = btn.getAttribute('data-name') || '';
        render();
        var t = document.getElementById('bs-text');
        if(t){ t.focus(); t.scrollIntoView({behavior:'smooth', block:'center'}); }
      });
    });
    box.querySelectorAll('[data-react]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var id = btn.getAttribute('data-id'), reaction = btn.getAttribute('data-react');
        requireLogin(function(){
          authApi('/api/social/reaction', {id:id, reaction:reaction})
            .then(refresh).catch(function(e){ msg(friendly(e)); });
        });
      });
    });
    box.querySelectorAll('[data-mod]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var action = btn.getAttribute('data-mod'), id = btn.getAttribute('data-id');
        if(action==='delete' && !confirm('¿Borrar este comentario?')) return;
        api('/api/social/moderate', {method:'POST',
          headers:{Authorization:'Bearer '+adminToken()},
          body:JSON.stringify({slug:slug, id:id, action:action})})
          .then(refresh).catch(function(){ msg('No se pudo moderar. Revisa tu sesión de admin.'); });
      });
    });
  }
  render();
  api('/api/social/config').then(function(d){ config = d; }).catch(function(){})
    .then(refresh);
})();
