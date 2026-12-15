// Pedidos del admin ExBoarD.
(function(){
  const {$,esc,findToken}=window.ExbAdmin;
  let orders=[], lastReceipt='';
  const statusLabel={pendiente:'Pendiente',usado:'Usado',cancelado:'Cancelado'};
  const money=n=>'$'+Number(n||0).toLocaleString('es',{minimumFractionDigits:2,maximumFractionDigits:2})+' USD';
  const orderDate=v=>v?new Date(v).toLocaleString('es',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
  async function ordersApi(method,body){
    const token=findToken();
    if(!token)throw new Error('sin-token');
    const r=await fetch('/api/orders',{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error||r.status);
    return d;
  }
  function receiptText(o){
    return '🧾 RECIBO ExBoarD\nCódigo: '+o.code+'\nProducto: '+o.product+'\nMonto: '+money(o.amount)+'\nCliente: '+o.customer+'\nFecha: '+orderDate(o.createdAt)+'\nEstado: '+statusLabel[o.status]+'\n\nAbre tu ticket en Discord y pega este código para verificar tu servicio.';
  }
  function renderOrders(){
    const q=$('ord-search').value.trim().toLowerCase(), f=$('ord-filter').value;
    const counts={pendiente:0,usado:0,cancelado:0}; let total=0;
    orders.forEach(o=>{counts[o.status]=(counts[o.status]||0)+1;if(o.status!=='cancelado')total+=Number(o.amount||0);});
    $('exb-orders-kpis').innerHTML=[['🧾 Pedidos',orders.length],['⏳ Pendientes',counts.pendiente],['✅ Usados',counts.usado],['💵 Total registrado',money(total)]]
      .map(([l,v])=>'<div class="kpi"><div class="num">'+esc(v)+'</div><div class="lbl">'+l+'</div></div>').join('');
    const rows=orders.filter(o=>(!f||o.status===f)&&(!q||[o.code,o.customer,o.product,o.contact,o.method].join(' ').toLowerCase().includes(q)));
    $('exb-orders-list').innerHTML=rows.length?rows.map(o=>
      '<article class="order" id="order-'+esc(o.code)+'"><div class="order-head"><span class="code">'+esc(o.code)+'</span><span class="badge '+esc(o.status)+'">'+esc(statusLabel[o.status]||o.status)+'</span></div>'+
      '<div class="meta"><span>Producto<br><b>'+esc(o.product)+'</b></span><span>Monto<br><b>'+esc(money(o.amount))+'</b></span><span>Cliente<br><b>'+esc(o.customer)+'</b></span><span>Método<br><b>'+esc(o.method)+'</b></span><span>Contacto / ticket<br><b>'+esc(o.contact||'—')+'</b></span><span>Creado<br><b>'+esc(orderDate(o.createdAt))+'</b></span>'+(o.usedAt?'<span>Usado<br><b>'+esc(orderDate(o.usedAt))+'</b></span>':'')+(o.note?'<span>Nota<br><b>'+esc(o.note)+'</b></span>':'')+'</div>'+
      '<div class="actions"><button class="btn ghost" data-order-copy="'+esc(o.code)+'" type="button">📋 Copiar recibo</button>'+
      (o.status==='pendiente'?'<button class="btn" data-order-action="used" data-code="'+esc(o.code)+'" type="button">✅ Marcar usado</button><button class="btn ghost" data-order-action="cancel" data-code="'+esc(o.code)+'" type="button">Cancelar</button>':'')+
      (o.status!=='pendiente'?'<button class="btn" data-order-action="reactivate" data-code="'+esc(o.code)+'" type="button">↩️ Reactivar</button>':'')+
      '</div></article>').join(''):'<p class="empty">No hay pedidos con ese filtro todavía.</p>';
    document.querySelectorAll('[data-order-copy]').forEach(b=>b.onclick=async()=>{
      const o=orders.find(x=>x.code===b.dataset.orderCopy); if(!o)return;
      await navigator.clipboard.writeText(receiptText(o)); $('exb-orders-msg').textContent='Recibo '+o.code+' copiado.';
    });
    document.querySelectorAll('[data-order-action]').forEach(b=>b.onclick=async()=>{
      const labels={used:'marcar usado',cancel:'cancelar',reactivate:'reactivar'};
      if(!confirm('¿Seguro que quieres '+labels[b.dataset.orderAction]+' el recibo '+b.dataset.code+'?'))return;
      b.disabled=true;
      try{const d=await ordersApi('POST',{action:b.dataset.orderAction,code:b.dataset.code});
        orders=orders.map(o=>o.code===d.order.code?d.order:o); renderOrders();
        $('exb-orders-msg').textContent='Recibo '+d.order.code+': '+statusLabel[d.order.status]+'.';
      }catch(e){alert('No se pudo actualizar el pedido. Revisa tu sesión.');b.disabled=false;}
    });
  }
  async function loadOrders(){
    const token=findToken();
    if(!token){$('exb-orders-login').hidden=false;$('exb-orders-panel').hidden=true;return;}
    $('exb-orders-msg').textContent='Cargando pedidos…';
    try{const d=await ordersApi('GET');orders=d.orders||[];
      $('exb-orders-login').hidden=true;$('exb-orders-panel').hidden=false;$('exb-orders-msg').textContent='';
      renderOrders();
    }catch(e){$('exb-orders-login').hidden=false;$('exb-orders-panel').hidden=true;
      $('exb-orders-msg').textContent='No se pudo verificar tu acceso admin. Entra con GitHub desde Textos y vuelve aquí.';}
  }
  $('ord-product').onchange=e=>{const a=e.target.selectedOptions[0].dataset.amount;if(a)$('ord-amount').value=a;};
  $('exb-order-form').onsubmit=async e=>{
    e.preventDefault();
    const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;
    try{const d=await ordersApi('POST',{action:'create',product:$('ord-product').value,amount:Number($('ord-amount').value),method:$('ord-method').value,customer:$('ord-customer').value.trim(),contact:$('ord-contact').value.trim(),note:$('ord-note').value.trim()});
      orders.unshift(d.order);lastReceipt=receiptText(d.order);
      $('exb-receipt').textContent=lastReceipt;$('exb-receipt-box').hidden=false;
      $('exb-orders-msg').textContent='Recibo creado: '+d.order.code;
      e.target.reset();$('ord-amount').value='75';renderOrders();
      $('exb-receipt-box').scrollIntoView({behavior:'smooth',block:'center'});
    }catch(err){alert('No se pudo crear el recibo. Revisa los datos y tu sesión.');}
    btn.disabled=false;
  };
  $('exb-copy-receipt').onclick=async()=>{if(lastReceipt){await navigator.clipboard.writeText(lastReceipt);$('exb-orders-msg').textContent='Recibo copiado.';}};
  $('exb-print-receipt').onclick=()=>window.print();
  $('ord-search').addEventListener('input',renderOrders);
  $('ord-filter').onchange=renderOrders;
  $('ord-refresh').onclick=loadOrders;
  $('ord-verify').onclick=async()=>{
    const code=$('ord-verify-code').value.trim().toUpperCase();
    if(!code)return;
    try{const d=await ordersApi('POST',{action:'verify',code});const o=d.order;
      $('ord-verify-result').innerHTML='✅ <b>'+esc(o.code)+'</b> · '+esc(o.product)+' · '+esc(money(o.amount))+' · Cliente: '+esc(o.customer)+' · Estado: <b>'+esc(statusLabel[o.status])+'</b>';
      const el=$('order-'+o.code);if(el){el.classList.add('highlight');el.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>el.classList.remove('highlight'),3500);}
    }catch(e){$('ord-verify-result').textContent='❌ Código no encontrado o sin acceso admin.';}
  };
  window.ExbOrders={loadOrders};
})();
