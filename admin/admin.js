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
  let currentView='home';
  function updateChrome(){
    const hasToken=!!findToken();
    const root=document.querySelector('#nc-root');
    const loginVisible=!!(root&&[...root.querySelectorAll('button')].some(b=>b.offsetParent!==null&&/Iniciar sesión con GitHub|Sign in with GitHub/i.test(b.textContent)));
    $('exb-bar').style.display=hasToken?'':'none';
    $('exb-help').style.display=hasToken?'':'none';
    // Guardar solo dentro del editor de una entrada abierta (no en lista de colecciones)
    const inEntry=/#\/collections\/[^/]+\/(entries\/|new(?:\/|$))/.test(location.hash);
    $('exb-save').hidden=!(currentView==='edit'&&hasToken&&!loginVisible&&inEntry);
    // Botón Atrás + migas: visible solo editando (lista o entrada), nunca en login/Inicio/Estadísticas
    const m=location.hash.match(/#\/collections\/([^/]+)(\/(entries\/|new(?:\/|$)))?/);
    const showBack=currentView==='edit'&&hasToken&&!loginVisible&&!!m;
    $('exb-back').hidden=!showBack;
    $('exb-crumb').hidden=!showBack;
    if(showBack){
      const names={textos:'📝 Textos',descargas:'⬇️ Descargas',tienda:'🛒 Tienda'};
      $('exb-crumb').textContent='📍 '+(names[m[1]]||m[1])+(inEntry?' › editando':' › lista');
      $('exb-back').textContent=inEntry?'⬅️ Atrás a la lista':'⬅️ Atrás a Inicio';
    }
    document.querySelectorAll('#exb-bar .navbtn').forEach(b=>
      b.classList.toggle('active',currentView==='edit'&&!!m&&b.dataset.section===m[1]));
  }
  function show(view){
    currentView=view;
    $('exb-home').hidden=view!=='home';
    $('exb-stats').hidden=view!=='stats';
    $('exb-orders').hidden=view!=='orders';
    $('tab-home').classList.toggle('active',view==='home');
    $('tab-stats').classList.toggle('active',view==='stats');
    $('tab-orders').classList.toggle('active',view==='orders');
    document.body.style.overflow=view==='edit'?'':'hidden';
    updateChrome();
    if(view==='stats'&&window.ExbStats)window.ExbStats.load();
    if(view==='orders'&&window.ExbOrders)window.ExbOrders.loadOrders();
  }
  function unsavedChanges(){
    const inEntry=/#\/collections\/[^/]+\/(entries\/|new(?:\/|$))/.test(location.hash);
    if(!inEntry)return false;
    const lbl=b=>[b.textContent,b.getAttribute('aria-label'),b.title].filter(Boolean).join(' ');
    const save=[...document.querySelectorAll('#nc-root button')].find(b=>/guardar|publicar|save|publish/i.test(lbl(b))&&!/borrar|delete|eliminar/i.test(lbl(b)));
    return !!(save&&!save.disabled);
  }
  function goSection(name){
    if(currentView==='edit'&&unsavedChanges()&&
       !confirm('Tienes cambios sin guardar. ¿Cambiar de sección y perderlos? Pulsa Cancelar y guarda primero con 💾 Guardar / Publicar.'))return;
    show('edit');
    if(location.hash!=='#/collections/'+name)location.hash='#/collections/'+name;
    updateChrome();
  }

  // Botón fijo Guardar/Publicar: pulsa el botón real de Sveltia (en móvil quedaba tapado/fuera)
  $('exb-save').onclick=()=>{
    const label=b=>[b.textContent,b.getAttribute('aria-label'),b.title].filter(Boolean).join(' ');
    const btns=[...document.querySelectorAll('#nc-root button')];
    const cands=btns.filter(b=>/guardar|publicar|save|publish/i.test(label(b))&&!/borrar|delete|eliminar/i.test(label(b)));
    const save=cands.find(b=>!b.disabled)||cands[0];
    if(save&&!save.disabled){save.click();return;}
    // En móvil Sveltia puede esconder su botón Guardar: su atajo oficial es Ctrl+S
    const ev=new KeyboardEvent('keydown',{key:'s',code:'KeyS',ctrlKey:true,bubbles:true,cancelable:true});
    (document.activeElement||document.body).dispatchEvent(ev);
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',code:'KeyS',ctrlKey:true,bubbles:true,cancelable:true}));
    if(save&&save.disabled)setTimeout(()=>alert('Si no se guardó: revisa que el cambio esté escrito y pulsa Guardar otra vez.'),600);
  };
  $('exb-back').onclick=()=>{
    const m=location.hash.match(/#\/collections\/([^/]+)(\/(entries\/|new(?:\/|$)))?/);
    if(!m){show('home');return;}
    if(m[2]){ // dentro de una entrada: volver a la lista de esa colección
      // Si el Guardar de Sveltia está activo hay cambios sin guardar: avisar antes de salir
      if(unsavedChanges()&&!confirm('Tienes cambios sin guardar. ¿Volver a la lista y perderlos? Pulsa Cancelar y guarda primero con 💾 Guardar / Publicar.'))return;
      location.hash='#/collections/'+m[1];
    }else{ // en la lista de una colección: volver a Inicio del panel (sin cerrar sesión)
      show('home');
    }
    updateChrome();
  };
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
    if(!tk){alert('Primero toca «📝 Textos» y entra con el botón azul Iniciar sesión con GitHub, y vuelve aquí.');show('edit');return;}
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
    if(!findToken()){ $('exb-idle').hidden=true; lastActivity=Date.now(); return; }
    const idle=Date.now()-lastActivity;
    if(idle>=IDLE_MS){ logout(); return; }
    if(idle>=IDLE_MS-WARN_MS){
      $('exb-idle').hidden=false;
      $('exb-idle-count').textContent=Math.max(1,Math.ceil((IDLE_MS-idle)/1000));
    } else $('exb-idle').hidden=true;
  },1000);
  setInterval(updateChrome,500); updateChrome();
  document.addEventListener('DOMContentLoaded',()=>{
  const params=new URLSearchParams(location.search);
  if(params.get('tab')==='pedidos'&&findToken())show('orders');
  else if(params.get('tab')==='estadisticas'&&findToken())show('stats');
  else if(params.has('login')||!findToken()||location.hash.startsWith('#/'))show('edit');
  else show('home');
  });
})();
