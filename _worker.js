// Worker de exboardgaming.com: sirve la web estática y las API de analíticas.
const CSP_SITE = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CSP_HERRAMIENTAS = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CSP_ADMIN = "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: blob: https:; connect-src 'self' https://unpkg.com https://api.github.com https://sveltia-cms-auth.douglasfernandez2025.workers.dev https://cloudflareinsights.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
function secure(resp, pathname) {
  const h = new Headers(resp.headers);
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', (pathname==='/herramientas'||pathname.startsWith('/herramientas/')) ? 'camera=(), microphone=(self), geolocation=(), payment=(), hid=(self)' : 'camera=(), microphone=(), geolocation=(), payment=(), hid=(self)');
  h.set('Content-Security-Policy', pathname.startsWith('/admin') ? CSP_ADMIN : (pathname==='/herramientas'||pathname.startsWith('/herramientas/')) ? CSP_HERRAMIENTAS : CSP_SITE);
  if (pathname.startsWith('/api/')) h.set('Cache-Control', 'no-store');
  return new Response(resp.body, {status: resp.status, statusText: resp.statusText, headers: h});
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' || url.hostname === 'www.exboardgaming.com') {
      url.protocol = 'https:';
      url.hostname = 'exboardgaming.com';
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname==='/herramientas-beta' || url.pathname.startsWith('/herramientas-beta/')) { url.pathname='/herramientas/'+url.pathname.slice('/herramientas-beta/'.length); return Response.redirect(url.toString(),301); }
    if (url.pathname==='/herramientas.html') { url.pathname='/herramientas/'; return Response.redirect(url.toString(),301); }
    let resp;
    if (url.pathname === '/api/live') resp = await live(request, env);
    else if (url.pathname === '/api/track' && request.method === 'POST') { try{ resp = await track(request, env); }catch(e){ resp = Response.json({error:String(e&&e.message||e)},{status:500}); } }
    else if (url.pathname === '/api/stats' && request.method === 'GET') resp = await stats(request, env);
    else if (url.pathname === '/api/orders') { try{ resp = await handleOrders(request, env); }catch(e){ resp = Response.json({error:'servidor'},{status:500}); } }
    else if (env.ASSETS) resp = await env.ASSETS.fetch(request);
    else resp = new Response('Not found', {status:404});
    return secure(resp, url.pathname);
  }
};
const cleanKey = (v, max) => String(v||'').replace(/[^\w\-.:/ áéíóúñÁÉÍÓÚÑ]/g,'').slice(0,max);
async function track(request, env) {
  if (!env.ANALYTICS_KV) return new Response('kv-not-configured', {status:204});
  const origin = request.headers.get('Origin') || '';
  if (origin) { try { if (new URL(origin).hostname !== new URL(request.url).hostname) return new Response('bad', {status:403}); } catch(e) { return new Response('bad', {status:400}); } }
  let data = {};
  try { data = await request.json(); } catch(e) { return new Response('bad', {status:400}); }
  const type = String(data.type||'').slice(0,30);
  if (!['pageview','click_red','click_descarga','click_tienda','click_externo','herramienta'].includes(type))
    return new Response('bad', {status:400});
  if(type==='herramienta' && !['abrir','mando','polling','drift','circularidad','calibracion_inicio','calibracion_completada'].includes(String(data.label||'')))
    return new Response('bad', {status:400});
  const day = new Date().toISOString().slice(0,10);
  const key = 'stats:' + day;
  let s = {};
  try { s = JSON.parse(await env.ANALYTICS_KV.get(key) || '{}'); } catch(e) {}
  if(!s || typeof s!=='object' || Array.isArray(s)) s={};
  if(!s.total||typeof s.total!=='object')s.total={}; s.total[type] = (s.total[type]||0) + 1;
  const bump = (obj,k) => { if(k && (obj[k] !== undefined || Object.keys(obj).length < 100)) obj[k] = (obj[k]||0) + 1; };
  if(!s.pages||typeof s.pages!=='object')s.pages={}; if(type==='pageview') bump(s.pages, cleanKey(data.path||'/',80) || '/');
  if(!s.labels||typeof s.labels!=='object')s.labels={}; if(type!=='pageview' && type!=='herramienta') bump(s.labels, type+':'+cleanKey(data.label,60));
  if(type==='herramienta'){
    const tool=String(data.label||'');
    if(!['abrir','mando','polling','drift','circularidad','calibracion_inicio','calibracion_completada'].includes(tool))
      return new Response('bad', {status:400});
    if(!s.tools||typeof s.tools!=='object')s.tools={}; bump(s.tools,tool);
  }
  if(!s.countries||typeof s.countries!=='object')s.countries={}; if(type!=='herramienta') bump(s.countries, (request.cf && request.cf.country) || '??');
  if(!s.referrers||typeof s.referrers!=='object')s.referrers={}; if(type!=='herramienta') bump(s.referrers, cleanKey(data.ref||'directo',60) || 'directo');
  const hour = new Intl.DateTimeFormat('en-US',{hour:'2-digit',hour12:false,timeZone:'America/Chicago'}).format(new Date()).slice(0,2);
  if(!s.hours||typeof s.hours!=='object')s.hours={}; if(type==='pageview') bump(s.hours, hour);
  await env.ANALYTICS_KV.put(key, JSON.stringify(s), {expirationTtl: 60*60*24*400});
  return new Response('ok', {status:204});
}
async function stats(request, env) {
  const token = (request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if (!token) return Response.json({error:'sin-token'}, {status:401});
  const gh = await fetch('https://api.github.com/repos/FernandezDouglas/exboard-web', {
    headers:{Authorization:'Bearer '+token,'User-Agent':'exboard-stats'}});
  if (!gh.ok) return Response.json({error:'token-invalido'}, {status:401});
  const repo = await gh.json().catch(()=>({}));
  if (!(repo.permissions && repo.permissions.push)) return Response.json({error:'sin-permiso-admin'}, {status:403});
  if (!env.ANALYTICS_KV) return Response.json({configured:false, days:[]});
  const days = [];
  for (let i=29;i>=0;i--){
    const d = new Date(Date.now()-i*864e5).toISOString().slice(0,10);
    let s = null;
    try { s = JSON.parse(await env.ANALYTICS_KV.get('stats:'+d) || 'null'); } catch(e){}
    days.push({day:d, stats:s});
  }
  return Response.json({configured:true, days});
}

const LIVE_URLS = {TikTok:'https://www.tiktok.com/@exboard_',Twitch:'https://www.twitch.tv/exboard',Kick:'https://kick.com/exboard'};
async function tiktokState(env){
  if(!env.ANALYTICS_KV) return {on:false,until:null};
  try{ const s=JSON.parse(await env.ANALYTICS_KV.get('live:tiktok')||'null');
    if(s && s.on && s.until>Date.now()) return s;
  }catch(e){}
  return {on:false,until:null};
}
async function autoLive(env){
  // Kick (API pública) y Twitch (decapi) con caché de 60s en KV.
  if(env.ANALYTICS_KV){
    try{ const c=JSON.parse(await env.ANALYTICS_KV.get('live:cache')||'null');
      if(c && c.at>Date.now()-60000) return c.platforms; }catch(e){}
  }
  const platforms=[];
  try{
    const r=await fetch('https://kick.com/api/v2/channels/exboard',{headers:{'User-Agent':'exboard-live'}});
    if(r.ok){ const d=await r.json(); if(d && d.livestream) platforms.push('Kick'); }
  }catch(e){}
  try{
    const r=await fetch('https://decapi.me/twitch/uptime/exboard',{headers:{'User-Agent':'exboard-live'}});
    if(r.ok){ const t=(await r.text()).trim().toLowerCase();
      if(t && !t.includes('offline') && !t.includes('error')) platforms.push('Twitch'); }
  }catch(e){}
  if(env.ANALYTICS_KV) await env.ANALYTICS_KV.put('live:cache',JSON.stringify({at:Date.now(),platforms}),{expirationTtl:300});
  return platforms;
}
async function live(request, env){
  if(request.method==='GET'){
    const [tt,auto]=await Promise.all([tiktokState(env),autoLive(env)]);
    const platforms=[...(tt.on?['TikTok']:[]),...auto];
    return Response.json({live:platforms.map(p=>({platform:p,url:LIVE_URLS[p]})),
      tiktok:{on:tt.on,until:tt.until}});
  }
  if(request.method!=='POST') return Response.json({error:'metodo'}, {status:405});
  const origin=request.headers.get('Origin')||'';
  if(origin){ try{ if(new URL(origin).hostname!==new URL(request.url).hostname) return Response.json({error:'origen'},{status:403}); }catch(e){ return Response.json({error:'origen'},{status:400}); } }
  const token=(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if(!token) return Response.json({error:'sin-token'},{status:401});
  const gh=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+token,'User-Agent':'exboard-live'}});
  if(!gh.ok) return Response.json({error:'token-invalido'},{status:401});
  const user=await gh.json().catch(()=>({}));
  if(user.login!=='FernandezDouglas') return Response.json({error:'no-autorizado'},{status:403});
  if(!env.ANALYTICS_KV) return Response.json({error:'kv-no-configurado'},{status:503});
  let data={}; try{ data=await request.json(); }catch(e){}
  if(data.on){
    const until=Date.now()+4*60*60*1000;
    await env.ANALYTICS_KV.put('live:tiktok',JSON.stringify({on:true,until}),{expirationTtl:4*60*60});
    return Response.json({tiktok:{on:true,until}});
  }
  await env.ANALYTICS_KV.delete('live:tiktok');
  return Response.json({tiktok:{on:false,until:null}});
}

// Pedidos / recibos manuales ExBoarD. Solo admin: exige sesión GitHub de
// FernandezDouglas con permiso push en exboard-web. Sin pagos automáticos.
const ORDER_PRODUCTS = ['Optimización','Overclock de mandos','Otro servicio'];
const ORDER_METHODS = ['Manual','PayPal','Binance','Discord','Otro'];
const cleanText = (v,max) => String(v||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);
async function requireAdmin(request) {
  const origin = request.headers.get('Origin') || '';
  if (origin) {
    try { if (new URL(origin).hostname !== new URL(request.url).hostname) return {error:'origen',status:403}; }
    catch(e) { return {error:'origen',status:400}; }
  }
  const token = (request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if (!token) return {error:'sin-token',status:401};
  const headers = {Authorization:'Bearer '+token,'User-Agent':'exboard-orders',Accept:'application/vnd.github+json'};
  const [userRes, repoRes] = await Promise.all([
    fetch('https://api.github.com/user',{headers}),
    fetch('https://api.github.com/repos/FernandezDouglas/exboard-web',{headers})
  ]);
  if (!userRes.ok || !repoRes.ok) return {error:'token-invalido',status:401};
  const user = await userRes.json().catch(()=>({}));
  const repo = await repoRes.json().catch(()=>({}));
  if (user.login !== 'FernandezDouglas' || !(repo.permissions && repo.permissions.push))
    return {error:'no-autorizado',status:403};
  return {user:user.login};
}
function makeOrderCode() {
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes=new Uint8Array(8); crypto.getRandomValues(bytes);
  const raw=[...bytes].map(b=>alphabet[b%alphabet.length]).join('');
  return 'EXB-'+raw.slice(0,4)+'-'+raw.slice(4);
}
async function handleOrders(request, env) {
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
