// Admin ExBoarD: navegación, sesión y utilidades compartidas.
(function(){
  const $=id=>document.getElementById(id);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('es');
  function findToken(){
    const re=/(github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9]+)/;
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
      if(!/sveltia|decap|netlify/i.test(k))continue;
      const m=(localStorage.getItem(k)||'').match(re); if(m)return m[1];}
    return '';
  }
  window.ExbAdmin={$,esc,fmt,findToken};
  // Navegación: SOLO mostrar/ocultar la capa de estadísticas.
  // Nunca tocar location.hash: Sveltia CMS lo usa para sus rutas y pisarlo rompía el editor.
  let currentView='home', currentSection='', authed=false, validating=false, lastToken='';
  function updateChrome(){
    const hasToken=authed;
    $('exb-gate').hidden=authed;
    $('exb-bar').hidden=!authed;
    $('exb-help').hidden=!authed;
    document.body.classList.toggle('locked',!authed);
    if(!authed){$('exb-home').hidden=true;$('exb-stats').hidden=true;$('exb-orders').hidden=true;$('exb-editor').hidden=true;$('exb-save').hidden=true;return;}
    const root=document.querySelector('#nc-root');
    const loginVisible=false;
    $('exb-bar').style.display=hasToken?'':'none';
    $('exb-help').style.display=hasToken?'':'none';
    // Guardar solo dentro del editor de una entrada abierta (no en lista de colecciones)
    const inEntry=/#\/collections\/[^/]+\/(entries\/|new(?:\/|$))/.test(location.hash);
    $('exb-save').hidden=true;
    // Botón Atrás + migas: visible solo editando (lista o entrada), nunca en login/Inicio/Estadísticas
    const m=location.hash.match(/#\/collections\/([^/]+)(\/(entries\/|new(?:\/|$)))?/);
    const showBack=currentView==='editor'&&hasToken;
    $('exb-back').hidden=!showBack;
    $('exb-crumb').hidden=!showBack;
    if(showBack){
      const names={textos:'📝 Textos',descargas:'⬇️ Descargas',tienda:'🛒 Tienda'};
      $('exb-crumb').textContent='📍 '+(names[currentSection]||currentSection);
      $('exb-back').textContent='⬅️ Atrás a Inicio';
    }
    document.querySelectorAll('#exb-bar .navbtn').forEach(b=>
      b.classList.toggle('active',currentView==='editor'&&b.dataset.section===currentSection));
  }
  function show(view){
    if(!authed){updateChrome();return;}
    currentView=view;
    $('exb-home').hidden=view!=='home';
    $('exb-stats').hidden=view!=='stats';
    $('exb-orders').hidden=view!=='orders';
    $('exb-editor').hidden=view!=='editor';
    $('tab-home').classList.toggle('active',view==='home');
    $('tab-stats').classList.toggle('active',view==='stats');
    $('tab-orders').classList.toggle('active',view==='orders');
    document.body.style.overflow='';
    updateChrome();
    if(view==='stats'&&window.ExbStats)window.ExbStats.load();
    if(view==='orders'&&window.ExbOrders)window.ExbOrders.loadOrders();
  }
  function unsavedChanges(){return !!(window.ExbEditors&&window.ExbEditors.isDirty());}
  function goSection(name){
    if(currentView==='editor'&&currentSection!==name&&unsavedChanges()&&
       !confirm('Tienes cambios sin guardar. ¿Cambiar de sección y perderlos? Pulsa Cancelar y guarda primero.'))return;
    currentSection=name; show('editor');
    if(window.ExbEditors)window.ExbEditors.open(name);
    updateChrome();
  }

  $('exb-back').onclick=()=>{ if(unsavedChanges()&&!confirm('Tienes cambios sin guardar. ¿Volver a Inicio y perderlos?'))return; show('home'); };
  const closeMenu=()=>{$('exb-bar').classList.remove('open');$('exb-menu-btn').setAttribute('aria-expanded','false');};
  $('exb-menu-btn').onclick=()=>{const open=$('exb-bar').classList.toggle('open');$('exb-menu-btn').setAttribute('aria-expanded',String(open));};
  document.querySelectorAll('#exb-nav-links button').forEach(b=>b.addEventListener('click',closeMenu));
  $('tab-home').onclick=()=>show('home');
  $('tab-stats').onclick=()=>show('stats');
  $('tab-orders').onclick=()=>show('orders');
  document.querySelectorAll('#exb-bar .navbtn').forEach(b=>b.onclick=()=>goSection(b.dataset.section));
  document.querySelectorAll('#exb-cards [data-go]').forEach(c=>c.onclick=()=>{
    const g=c.dataset.go;
    if(g==='stats')show('stats');
    else if(g==='orders')show('orders');
    else if(g==='textos')goSection('textos');
    else if(g==='descargas')goSection('descargas');
    else if(g==='tienda')goSection('tienda');
  });
  $('exb-search').addEventListener('input',e=>{
    const q=e.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    document.querySelectorAll('#exb-cards > *, #exb-home .links a').forEach(el=>{
      const hay=(el.dataset.search||el.textContent).toLowerCase();
      el.style.display=(!q||hay.includes(q))?'':'none';
    });
  });
  fetch('/',{method:'HEAD'}).then(r=>{$('exb-webstatus').textContent=r.ok?'Tu web está en línea':'Tu web respondió con error';})
    .catch(()=>{$('exb-webstatus').textContent='No se pudo revisar tu web';});
  fetch('https://api.github.com/repos/FernandezDouglas/exboard-web/commits/main')
    .then(r=>r.json()).then(d=>{
      const dt=new Date(d.commit.committer.date);
      $('exb-lastpub').textContent=dt.toLocaleString('es',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    }).catch(()=>{$('exb-lastpub').textContent='no disponible';});

  // ---- Directo TikTok (interruptor, apagado automático 4 h) ----
  let liveOn=false;
  function liveStatus(tt){
    liveOn=!!(tt&&tt.on);
    const btn=$('exb-live-btn'), st=$('exb-live-status');
    btn.textContent=liveOn?'Terminar directo':'Estoy en vivo en TikTok';
    btn.classList.toggle('off',liveOn);
    st.textContent=liveOn
      ? '🔴 Tu web dice EN VIVO en TikTok. Se apaga solo a las '+new Date(tt.until).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'})+' si no lo apagas antes.'
      : 'Apagado. Al prender tu live en TikTok, toca el botón y tu web dirá 🔴 EN VIVO. Kick y Twitch se detectan solos.';
  }
  fetch('/api/live').then(r=>r.json()).then(d=>liveStatus(d.tiktok)).catch(()=>{$('exb-live-status').textContent='No se pudo revisar el estado.';});
  $('exb-live-btn').onclick=async()=>{
    const tk=findToken();
    if(!tk||!authed){alert('Inicia sesión con tu GitHub primero.');return;}
    $('exb-live-btn').disabled=true;
    try{
      const r=await fetch('/api/live',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk},body:JSON.stringify({on:!liveOn})});
      if(!r.ok)throw new Error(r.status);
      const d=await r.json(); liveStatus(d.tiktok);
    }catch(e){alert('No se pudo cambiar el estado. Revisa tu sesión e inténtalo de nuevo.');}
    $('exb-live-btn').disabled=false;
  };
  // ---- Cerrar sesión + cierre automático por inactividad (5 min, aviso 30 s) ----
  async function logout(){
    try{
      Object.keys(localStorage).forEach(k=>{if(/sveltia|decap|netlify|github/i.test(k))localStorage.removeItem(k);});
      Object.keys(sessionStorage).forEach(k=>{if(/sveltia|decap|netlify|github/i.test(k))sessionStorage.removeItem(k);});
    }catch(e){}
    try{
      if(indexedDB.databases){
        const dbs=await indexedDB.databases();
        await Promise.all(dbs.filter(d=>d.name&&/sveltia|decap|netlify/i.test(d.name))
          .map(d=>new Promise(res=>{const r=indexedDB.deleteDatabase(d.name);r.onsuccess=r.onerror=r.onblocked=()=>res();})));
      }
    }catch(e){}
    try{
      if(window.caches){const ks=await caches.keys();
        await Promise.all(ks.filter(k=>/sveltia|decap|netlify/i.test(k)).map(k=>caches.delete(k)));}
    }catch(e){}
    location.replace('/admin/?login=1');
  }
  $('tab-logout').onclick=()=>{ if(confirm('¿Cerrar sesión del panel? Tendrás que entrar de nuevo con GitHub.')) logout(); };
  const IDLE_MS=5*60*1000, WARN_MS=30*1000;
  let lastActivity=Date.now(), idleWarned=false, idleTick=null;
  function resetIdle(){ lastActivity=Date.now(); idleWarned=false; $('exb-idle').hidden=true; }
  ['pointerdown','keydown','input','touchstart','wheel'].forEach(ev=>
    document.addEventListener(ev,()=>{ if($('exb-idle').hidden) lastActivity=Date.now(); },{passive:true}));
  $('exb-idle-stay').onclick=resetIdle;
  setInterval(()=>{
    if(!authed){ $('exb-idle').hidden=true; lastActivity=Date.now(); return; }
    const idle=Date.now()-lastActivity;
    if(idle>=IDLE_MS){ logout(); return; }
    if(idle>=IDLE_MS-WARN_MS){
      $('exb-idle').hidden=false;
      $('exb-idle-count').textContent=Math.max(1,Math.ceil((IDLE_MS-idle)/1000));
    } else $('exb-idle').hidden=true;
  },1000);
  async function validateSession(){
    const tk=findToken();
    if(!tk){authed=false;lastToken='';if(!$('exb-gate-login').disabled){$('exb-gate-msg').textContent='Inicia sesión para entrar al panel.';$('exb-gate-login').hidden=false;}updateChrome();return;}
    if(validating||tk===lastToken&&authed)return;
    validating=true;$('exb-gate-msg').textContent='Verificando tu sesión…';$('exb-gate-login').hidden=true;
    try{
      const r=await fetch('/api/admin/me',{headers:{Authorization:'Bearer '+tk}});
      if(!r.ok)throw new Error(r.status);
      authed=true;lastToken=tk;$('exb-gate-login').disabled=false;
      const params=new URLSearchParams(location.search);
      const tab=params.get('tab');
      // El hash #/collections/... es residual de Sveltia tras el login, no una
      // ruta elegida: se limpia para que el panel abra en Inicio. Los enlaces
      // directos intencionales usan ?tab= (pedidos, estadisticas, textos,
      // descargas, tienda) y se siguen respetando.
      if(/^#\/collections\//.test(location.hash))
        history.replaceState(null,'',location.pathname+location.search);
      if(tab==='pedidos')show('orders');
      else if(tab==='estadisticas')show('stats');
      else if(tab==='textos'||tab==='descargas'||tab==='tienda')goSection(tab);
      else show('home');
    }catch(e){
      authed=false;lastToken='';
      if(e.message==='401'||e.message==='403'){try{Object.keys(localStorage).forEach(k=>{if(/sveltia|decap|netlify/i.test(k))localStorage.removeItem(k);});}catch(_){}}
      $('exb-gate-msg').textContent='Sesión no válida. Inicia sesión con tu GitHub.';
      $('exb-gate-login').hidden=false;updateChrome();
    }
    validating=false;
  }
  // Un solo botón: la tarjeta ExBoarD dispara directo el OAuth de GitHub que
  // Sveltia mantiene oculto (#nc-root nunca se muestra), sin segundo botón blanco.
  $('exb-gate-login').onclick=()=>{
    const btn=$('exb-gate-login');
    btn.disabled=true;btn.textContent='Abriendo GitHub…';
    $('exb-gate-msg').textContent='Completa el acceso en la ventana de GitHub.';
    let tries=0;
    const timer=setInterval(()=>{
      const cmsBtn=[...document.querySelectorAll('#nc-root button')]
        .find(b=>/iniciar sesión con github|sign in with github/i.test(b.textContent||''));
      if(cmsBtn){
        clearInterval(timer);cmsBtn.click();
        setTimeout(()=>{if(!authed){btn.disabled=false;btn.textContent='Iniciar sesión con GitHub';}},3000);
      }else if(++tries>=50){
        clearInterval(timer);btn.disabled=false;btn.textContent='Iniciar sesión con GitHub';
        $('exb-gate-msg').textContent='No se pudo abrir GitHub. Recarga la página e inténtalo de nuevo.';
      }
    },200);
  };
  setInterval(()=>{if(!authed)validateSession();updateChrome();},1000);
  document.addEventListener('DOMContentLoaded',validateSession);
  validateSession();
})();
