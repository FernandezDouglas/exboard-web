// Pedidos / recibos manuales ExBoarD. Única implementación; auth compartida en _auth.js.
import { requireAdmin } from './_auth.js';
const ORDER_PRODUCTS = ['Optimización','Overclock de mandos','Otro servicio'];
const ORDER_METHODS = ['Manual','PayPal','Binance','Discord','Otro'];
const cleanText = (v,max) => String(v||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);
function makeOrderCode() {
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes=new Uint8Array(8); crypto.getRandomValues(bytes);
  const raw=[...bytes].map(b=>alphabet[b%alphabet.length]).join('');
  return 'EXB-'+raw.slice(0,4)+'-'+raw.slice(4);
}
export async function handleOrders(request, env) {
  const auth = await requireAdmin(request);
  if (auth.error) return Response.json({error:auth.error},{status:auth.status});
  if (!env.ANALYTICS_KV) return Response.json({error:'kv-no-configurado'},{status:503});
  if (request.method === 'GET') {
    const listed = await env.ANALYTICS_KV.list({prefix:'order:',limit:1000});
    const orders=[];
    for (const key of listed.keys) {
      try { const o=JSON.parse(await env.ANALYTICS_KV.get(key.name)||'null'); if(o&&o.code)orders.push(o); } catch(e){}
    }
    orders.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
    return Response.json({orders});
  }
  if (request.method !== 'POST') return Response.json({error:'metodo'},{status:405});
  let data={}; try { data=await request.json(); } catch(e) { return Response.json({error:'json'},{status:400}); }
  const action=String(data.action||'');
  if (action === 'create') {
    const product=cleanText(data.product,60), method=cleanText(data.method,30);
    const customer=cleanText(data.customer,80), contact=cleanText(data.contact,120), note=cleanText(data.note,300);
    const amount=Math.round(Number(data.amount)*100)/100;
    if (!ORDER_PRODUCTS.includes(product) || !ORDER_METHODS.includes(method) || !customer ||
        !Number.isFinite(amount) || amount<0 || amount>10000)
      return Response.json({error:'datos-invalidos'},{status:400});
    let code='', existing=null;
    for (let i=0;i<8;i++) {
      code=makeOrderCode();
      existing=await env.ANALYTICS_KV.get('order:'+code);
      if (!existing) break;
    }
    if (existing) return Response.json({error:'codigo-repetido'},{status:409});
    const now=new Date().toISOString();
    const order={code,product,amount,currency:'USD',method,customer,contact,note,
      status:'pendiente',createdAt:now,updatedAt:now,usedAt:null,createdBy:auth.user};
    await env.ANALYTICS_KV.put('order:'+code,JSON.stringify(order));
    return Response.json({order},{status:201});
  }
  const code=cleanText(data.code,20).toUpperCase();
  if (!/^EXB-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code))
    return Response.json({error:'codigo-invalido'},{status:400});
  let order=null;
  try { order=JSON.parse(await env.ANALYTICS_KV.get('order:'+code)||'null'); } catch(e){}
  if (!order) return Response.json({error:'no-encontrado'},{status:404});
  if (action === 'verify') return Response.json({order});
  if (!['used','cancel','reactivate'].includes(action))
    return Response.json({error:'accion-invalida'},{status:400});
  const now=new Date().toISOString();
  if (action==='used') { order.status='usado'; order.usedAt=now; }
  if (action==='cancel') { order.status='cancelado'; order.usedAt=null; }
  if (action==='reactivate') { order.status='pendiente'; order.usedAt=null; }
  order.updatedAt=now;
  await env.ANALYTICS_KV.put('order:'+code,JSON.stringify(order));
  return Response.json({order});
}
export async function onRequest({request, env}) {
  try { return await handleOrders(request, env); }
  catch(e) { return Response.json({error:'servidor'},{status:500}); }
}
