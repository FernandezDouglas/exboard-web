// Admin Bot EX: aprendizaje controlado. Douglas aprueba cada respuesta.
(function(){
  const A=window.ExbAdmin; if(!A)return;
  const {$,esc,fmt,findToken}=A;
  let loaded=false;
  function msg(t){ $('exb-bot-msg').textContent=t||''; }
  async function api(method,body){
    const tk=findToken();
    const r=await fetch('/api/chatbot/admin',{method,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk},
      body:body?JSON.stringify(body):undefined});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error||r.status);
    return d;
  }
  function pendingCard(item){
    return `<div class="card bot-q" data-id="${esc(item.id)}">
      <p><b>❓ ${esc(item.question)}</b></p>
      <p class="mut">Preguntada ${fmt(item.count||1)} vez/veces · última: ${esc(new Date(item.lastAt||item.firstAt).toLocaleString('es'))}</p>
      <label>Respuesta que EX aprenderá<textarea class="bot-answer" maxlength="600" placeholder="Escribe la respuesta aprobada…"></textarea></label>
      <label>Palabras clave (opcional, separadas por coma)<input class="bot-keywords" maxlength="300" placeholder="Ej.: horario, directo, colombia"></label>
      <div class="toolbar">
        <button class="btn bot-approve" type="button">✅ Aprobar y enseñar</button>
        <button class="btn ghost bot-reject" type="button">🗑️ Rechazar</button>
      </div></div>`;
  }
  function approvedCard(item){
    return `<div class="card bot-q" data-id="${esc(item.id)}">
      <p><b>❓ ${esc(item.question)}</b></p>
      <p>🤖 ${esc(item.answer)}</p>
      <p class="mut">Aprobada: ${esc(new Date(item.approvedAt).toLocaleString('es'))}</p>
      <div class="toolbar"><button class="btn ghost bot-delete" type="button">🗑️ Quitar respuesta</button></div></div>`;
  }
  async function load(){
    msg('Cargando preguntas…');
    try{
      const d=await api('GET');
      $('exb-bot-panel').hidden=false;
      $('exb-bot-kpis').innerHTML=
        `<div class="kpi"><b>${fmt(d.pending.length)}</b><span>En revisión</span></div>`+
        `<div class="kpi"><b>${fmt(d.approved.length)}</b><span>Aprendidas</span></div>`;
      $('exb-bot-pending').innerHTML=d.pending.length?d.pending.map(pendingCard).join(''):
        '<div class="card"><p>🎉 No hay preguntas en revisión. Cuando alguien pregunte algo que EX no sepa, aparecerá aquí.</p></div>';
      $('exb-bot-approved').innerHTML=d.approved.length?d.approved.map(approvedCard).join(''):
        '<div class="card"><p class="mut">Todavía no hay respuestas aprendidas.</p></div>';
      msg('');
      loaded=true;
    }catch(e){ msg('❌ No se pudo cargar: '+e.message); }
  }
  document.addEventListener('click',async e=>{
    const card=e.target.closest&&e.target.closest('.bot-q'); if(!card)return;
    const id=card.dataset.id;
    try{
      if(e.target.classList.contains('bot-approve')){
        const answer=card.querySelector('.bot-answer').value.trim();
        const keywords=card.querySelector('.bot-keywords').value.trim();
        if(!answer){alert('Escribe primero la respuesta que EX debe aprender.');return;}
        e.target.disabled=true;e.target.textContent='Guardando…';
        await api('POST',{action:'approve',id,answer,keywords});
        msg('✅ Respuesta aprobada. EX ya la sabe.');
        await load();
      }else if(e.target.classList.contains('bot-reject')){
        if(!confirm('¿Rechazar esta pregunta? EX no la aprenderá.'))return;
        await api('POST',{action:'reject',id});
        msg('🗑️ Pregunta rechazada.');
        await load();
      }else if(e.target.classList.contains('bot-delete')){
        if(!confirm('¿Quitar esta respuesta aprendida?'))return;
        await api('POST',{action:'delete-approved',id});
        msg('🗑️ Respuesta quitada.');
        await load();
      }
    }catch(err){ msg('❌ No se guardó: '+err.message); }
  });
  $('bot-refresh').onclick=load;
  window.ExbBot={load};
})();
