// Estadísticas del admin ExBoarD.
(function(){
  const {$,esc,fmt,findToken}=window.ExbAdmin;
  let data=null, range=30;
  function sumDays(days,fn){return days.reduce((a,d)=>a+((d.stats&&fn(d.stats))||0),0);}
  function merge(days,key){const o={};days.forEach(d=>{if(!d.stats)return;
    Object.entries(d.stats[key]||{}).forEach(([k,v])=>o[k]=(o[k]||0)+v);});return o;}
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
  async function render(){
    if(!data)return;
    const all=data.days, days=all.slice(-range), prev=all.slice(-range*2,-range);
    const pv=d=>sumDays(d,s=>s.total&&s.total.pageview);
    const today=pv(all.slice(-1)), d7=pv(all.slice(-7)), d30=pv(all);
    const clicks=sumDays(days,s=>(s.total||{}).click_red||0);
    const downloads=sumDays(days,s=>(s.total||{}).click_descarga||0);
    const store=sumDays(days,s=>(s.total||{}).click_tienda||0);
    const conv=pv(days)?(downloads/pv(days)*100):0;
    const kpis=[
      ['👀 Visitas únicas hoy',fmt(today),delta(today,pv(all.slice(-2,-1)))],
      ['📅 Visitas únicas 7 días',fmt(d7),delta(d7,pv(all.slice(-14,-7)))],
      ['🗓️ Visitas únicas 30 días',fmt(d30),''],
      ['🔗 Clics en redes',fmt(clicks),'<div class="delta flat">últimos '+range+' días</div>'],
      ['⬇️ Descargas',fmt(downloads),'<div class="delta flat">'+conv.toFixed(1)+'% de las visitas</div>'],
      ['🛒 Tienda / Discord',fmt(store),'<div class="delta flat">últimos '+range+' días</div>']
    ];
    $('exb-kpis').innerHTML=kpis.map(([l,v,d])=>'<div class="kpi"><div class="num">'+v+'</div><div class="lbl">'+l+'</div>'+d+'</div>').join('');
    $('exb-chart-title').textContent='Visitas únicas por día ('+range+' días)';
    draw(days);
    bars($('exb-pages'),merge(days,'pages'),k=>k==='/'?'Inicio (/)':k);
    const labels=merge(days,'labels'), nets={};
    Object.entries(labels).forEach(([k,v])=>{if(k.startsWith('click_red:')){const n=netName(k.slice(10));nets[n]=(nets[n]||0)+v;}});
    bars($('exb-networks'),nets);
    const byPrefix=prefix=>{const o={};Object.entries(labels).forEach(([k,v])=>{if(k.startsWith(prefix))o[k.slice(prefix.length)]=(o[k.slice(prefix.length)]||0)+v;});return o;};
    bars($('exb-store'),byPrefix('click_tienda:'));
    bars($('exb-downloads'),byPrefix('click_descarga:'));
    $('exb-empty').textContent=!data.configured?'⚠️ Almacenamiento aún no conectado.':(!d30?'Sin visitas registradas todavía.':'');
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
