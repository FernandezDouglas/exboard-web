// Estadísticas del admin ExBoarD.
(function(){
  const {$,esc,fmt,findToken}=window.ExbAdmin;
  let data=null, range=30;
  function sumDays(days,fn){return days.reduce((a,d)=>a+((d.stats&&fn(d.stats))||0),0);}
  function merge(days,key){const o={};days.forEach(d=>{if(!d.stats)return;
    Object.entries(d.stats[key]||{}).forEach(([k,v])=>o[k]=(o[k]||0)+v);});return o;}
  const countryName=c=>{try{return new Intl.DisplayNames(['es'],{type:'region'}).of(c)||c;}catch(e){return c==='??'?'Desconocido':c;}};
  const netName=h=>({'tiktok.com':'TikTok','www.tiktok.com':'TikTok','instagram.com':'Instagram','www.instagram.com':'Instagram','facebook.com':'Facebook','www.facebook.com':'Facebook','youtube.com':'YouTube','www.youtube.com':'YouTube','twitch.tv':'Twitch','kick.com':'Kick','discord.gg':'Discord'}[h]||h);
  function bars(el,obj,mapFn,gold){
    const rows=Object.entries(obj||{}).sort((a,b)=>b[1]-a[1]).slice(0,12);
    if(!rows.length){el.innerHTML='<p class="empty">Sin datos todavía. Midiendo desde que se activó el panel.</p>';return;}
    const max=Math.max(...rows.map(r=>r[1]),1);
    el.innerHTML=rows.map(([k,v])=>'<div class="bar-row"><span>'+esc(mapFn?mapFn(k):k)+'</span><span class="bar'+(gold?' gold':'')+'"><i style="width:'+Math.max(3,v/max*100)+'%"></i></span><span class="val">'+fmt(v)+'</span></div>').join('');
  }
  function draw(days){
    const c=$('exb-chart'),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
    const vals=days.map(d=>(d.stats&&d.stats.total&&d.stats.total.pageview)||0);
    const max=Math.max(1,...vals),bw=c.width/vals.length,base=205;
    x.strokeStyle='#23234a';x.beginPath();x.moveTo(0,base);x.lineTo(c.width,base);x.stroke();
    vals.forEach((v,i)=>{const h=Math.max(v?4:0,(v/max)*165);
      const g=x.createLinearGradient(0,base-h,0,base);g.addColorStop(0,'#00E5FF');g.addColorStop(1,'#7C4DFF');
      x.fillStyle=g;const w=Math.max(3,bw-5);
      x.beginPath();x.roundRect(i*bw+(bw-w)/2,base-h,w,h,4);x.fill();
      if(v&&days.length<=14){x.fillStyle='#eef2ff';x.font='bold 12px system-ui';x.textAlign='center';x.fillText(v,i*bw+bw/2,base-h-6);}});
    x.fillStyle='#9aa3c7';x.font='12px system-ui';x.textAlign='left';
    x.fillText(days[0].day,2,228);x.textAlign='right';x.fillText(days[days.length-1].day,c.width-2,228);
    x.textAlign='left';x.fillText('máx '+max+' visitas únicas/día',2,16);
  }
  function delta(cur,prev){
    if(!prev&&!cur)return '<div class="delta flat">sin cambio</div>';
    if(!prev)return '<div class="delta up">▲ nuevo</div>';
    const p=Math.round((cur-prev)/prev*100);
    return '<div class="delta '+(p>0?'up':p<0?'down':'flat')+'">'+(p>0?'▲ +':p<0?'▼ ':'')+p+'% vs periodo anterior</div>';
  }
  async function renderRatings(){
    const el=$('exb-ratings');
    try{
      const dl=await (await fetch('/data/downloads.json')).json();
      const items=dl.items||[];
      const slug=n=>String(n||'programa').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'programa';
      const slugs=items.map(i=>slug(i.name));
      const r=await (await fetch('/api/ratings?slugs='+encodeURIComponent(slugs.join(',')))).json();
      if(!items.length){el.innerHTML='<p class="empty">Sin programas en Descargas todavía.</p>';return;}
      el.innerHTML=items.map((i,idx)=>{const v=(r.ratings||{})[slugs[idx]]||{average:0,count:0};
        const full=Math.round(v.average);
        return '<div class="app"><div><b>'+esc(i.icon||'🎮')+' '+esc(i.name)+'</b><div class="mut">'+esc(i.version||'')+'</div></div>'+
        '<div style="text-align:right"><span class="stars">'+'★'.repeat(full)+'☆'.repeat(5-full)+'</span>'+
        '<div class="mut">'+(v.count?('<b style="color:var(--txt)">'+v.average.toFixed(1)+'</b> · '+fmt(v.count)+' voto'+(v.count===1?'':'s')):'Sin votos aún — sé el primero')+'</div></div></div>';}).join('');
      return items.map((i,idx)=>(r.ratings||{})[slugs[idx]]||{average:0,count:0});
    }catch(e){el.innerHTML='<p class="empty">No se pudieron cargar las calificaciones.</p>';return [];}
  }
  async function render(){
    if(!data)return;
    const all=data.days, days=all.slice(-range), prev=all.slice(-range*2,-range);
    const pv=d=>sumDays(d,s=>s.total&&s.total.pageview);
    const today=pv(all.slice(-1)), d7=pv(all.slice(-7)), d30=pv(all);
    const clicks=sumDays(days,s=>(s.total||{}).click_red||0);
    const downloads=sumDays(days,s=>(s.total||{}).click_descarga||0);
    const store=sumDays(days,s=>(s.total||{}).click_tienda||0);
    const conv=pv(days)?(downloads/pv(days)*100):0;
    const ratings=await renderRatings();
    const votes=ratings.reduce((a,r)=>a+r.count,0);
    const avg=votes?ratings.reduce((a,r)=>a+r.average*r.count,0)/votes:0;
    const kpis=[
      ['👀 Visitas únicas hoy',fmt(today),delta(today,pv(all.slice(-2,-1)))],
      ['📅 Visitas únicas 7 días',fmt(d7),delta(d7,pv(all.slice(-14,-7)))],
      ['🗓️ Visitas únicas 30 días',fmt(d30),''],
      ['🔗 Clics en redes',fmt(clicks),'<div class="delta flat">últimos '+range+' días</div>'],
      ['⬇️ Descargas',fmt(downloads),'<div class="delta flat">'+conv.toFixed(1)+'% de las visitas</div>'],
      ['🛒 Tienda / WhatsApp',fmt(store),'<div class="delta flat">últimos '+range+' días</div>'],
      ['⭐ Calificación apps',votes?avg.toFixed(1)+' ★':'—','<div class="delta flat">'+fmt(votes)+' votos en total</div>']
    ];
    $('exb-kpis').innerHTML=kpis.map(([l,v,d])=>'<div class="kpi"><div class="num">'+v+'</div><div class="lbl">'+l+'</div>'+d+'</div>').join('');
    $('exb-chart-title').textContent='Visitas únicas por día ('+range+' días)';
    draw(days);
    bars($('exb-pages'),merge(days,'pages'),k=>k==='/'?'Inicio (/)':k);
    const labels=merge(days,'labels'), nets={};
    Object.entries(labels).forEach(([k,v])=>{if(k.startsWith('click_red:')){const n=netName(k.slice(10));nets[n]=(nets[n]||0)+v;}});
    bars($('exb-networks'),nets);
    bars($('exb-countries'),merge(days,'countries'),countryName);
    bars($('exb-refs'),merge(days,'referrers'),k=>k==='directo'||!k?'Directo':k);
    const hours=merge(days,'hours'), hourObj={};
    Object.entries(hours).sort().forEach(([h,v])=>hourObj[h+':00']=v);
    bars($('exb-hours'),hourObj,null,true);
    if(!Object.keys(hours).length)$('exb-hours').innerHTML='<p class="empty">Las horas pico se empiezan a medir desde hoy. Vuelve mañana.</p>';
    const toolNames={abrir:'🚪 Abrir Herramientas',mando:'🎮 Prueba de mando',polling:'⚡ Polling rate',drift:'🕹️ Drift',circularidad:'⭕ Circularidad',calibracion_inicio:'🛠️ Calibraciones iniciadas',calibracion_completada:'✅ Calibraciones completadas'};
    const toolsRange=merge(days,'tools'), toolsObj={};
    Object.keys(toolNames).forEach(k=>{if(toolsRange[k])toolsObj[toolNames[k]]=toolsRange[k];});
    bars($('exb-tools'),toolsObj);
    if(!Object.keys(toolsObj).length)$('exb-tools').innerHTML='<p class="empty">Sin usos registrados todavía. Se empieza a medir desde hoy.</p>';
    const toolSum=(arr,k)=>sumDays(arr,s=>(s.tools||{})[k]||0);
    $('exb-tools-kpis').innerHTML='<div class="kpis" style="margin-bottom:12px">'+
      [['Hoy','abrir',all.slice(-1)],['7 días','abrir',all.slice(-7)],['30 días','abrir',all],
       ['Calibraciones hoy','calibracion_inicio',all.slice(-1)],['Completadas 30 días','calibracion_completada',all]]
      .map(([l,k,arr])=>'<div class="kpi"><div class="num">'+fmt(toolSum(arr,k))+'</div><div class="lbl">'+l+(k==='abrir'?' · aperturas':'')+'</div></div>').join('')+'</div>';
    bars($('exb-clicks'),labels,k=>k.replace('click_red:','Red · ').replace('click_descarga:','Descarga · ').replace('click_tienda:','Tienda · ').replace('click_externo:','Externo · '));
    $('exb-empty').textContent=!data.configured?'⚠️ Almacenamiento aún no conectado.':(!d30?'Sin visitas registradas todavía. Midiendo desde hoy; vuelve mañana.':'');
    $('exb-gsc').innerHTML='<div class="kpis" style="margin-bottom:12px">'+
      [['2','Clics Google'],['12','Impresiones'],['16.7%','CTR'],['1.7','Posición media']]
      .map(([v,l])=>'<div class="kpi"><div class="num">'+v+'</div><div class="lbl">'+l+'</div></div>').join('')+'</div>'+
      '<p class="mut">Última revisión manual: 15 dic 2026 · consulta principal «exboard» · Herramientas ya aparece en Google. '+
      'No es en vivo: conectar la API gratis de Search Console requiere tu autorización Google de solo lectura una sola vez; '+
      'la credencial quedaría en el servidor (Cloudflare), nunca en el navegador ni en GitHub.</p>'+
      '<p><a class="btn ghost" href="https://search.google.com/search-console" target="_blank" rel="noopener">Abrir Search Console</a></p>';
    $('range-7').className='btn'+(range===7?'':' ghost');
    $('range-30').className='btn'+(range===30?'':' ghost');
  }
  async function load(){
    const token=findToken();
    if(!token){$('exb-login').hidden=false;$('exb-msg').textContent='';return;}
    $('exb-msg').textContent='Cargando estadísticas…';
    try{
      const r=await fetch('/api/stats',{headers:{Authorization:'Bearer '+token}});
      if(!r.ok)throw new Error(r.status);
      data=await r.json();
      $('exb-login').hidden=true;$('exb-msg').textContent='';$('exb-panel').hidden=false;
      $('exb-updated').textContent='Actualizado '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'});
      render();
    }catch(e){
      $('exb-login').hidden=false;
      $('exb-msg').textContent='No se pudo verificar tu acceso admin. Toca primero «📝 Textos» y entra con GitHub y vuelve aquí.';
    }
  }
  $('exb-refresh').onclick=()=>load();
  $('range-7').onclick=()=>{range=7;render();};
  $('range-30').onclick=()=>{range=30;render();};
  window.ExbStats={load};
})();
