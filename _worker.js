// Worker de exboardgaming.com: sirve la web estática y las API.
import { handleStats } from './functions/api/stats.js';
import { handleOrders } from './functions/api/orders.js';
import { handleAdminMe } from './functions/api/admin.js';
import { handleChatbot } from './functions/api/chatbot.js';
import { handleSocial } from './functions/api/social.js';
import { onRequestGet as ratingsGet, onRequestPost as ratingsPost } from './functions/api/ratings.js';
const CSP_SITE = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://accounts.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://cloudflareinsights.com https://accounts.google.com; frame-src https://accounts.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CSP_HERRAMIENTAS = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CSP_ADMIN = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://api.github.com https://sveltia-cms-auth.douglasfernandez2025.workers.dev https://cloudflareinsights.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
function secure(resp, pathname) {
  const h = new Headers(resp.headers);
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', (pathname==='/herramientas'||pathname.startsWith('/herramientas/')) ? 'camera=(), microphone=(self), geolocation=(), payment=(), hid=(self)' : 'camera=(), microphone=(), geolocation=(), payment=(), hid=(self)');
  h.set('Content-Security-Policy', pathname.startsWith('/admin') ? CSP_ADMIN : (pathname==='/herramientas'||pathname.startsWith('/herramientas/')) ? CSP_HERRAMIENTAS : CSP_SITE);
  if (pathname.startsWith('/api/') || pathname.startsWith('/admin')) h.set('Cache-Control', 'no-store');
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
    else if (url.pathname === '/api/stats' && request.method === 'GET') resp = await handleStats(request, env);
    else if (url.pathname === '/api/admin/me' && request.method === 'GET') resp = await handleAdminMe(request, env);
    else if (url.pathname.startsWith('/api/chatbot')) { try{ resp = await handleChatbot(request, env); }catch(e){ resp = Response.json({error:'servidor'},{status:500}); } }
    else if (url.pathname.startsWith('/api/social')) { try{ resp = await handleSocial(request, env); }catch(e){ resp = Response.json({error:'servidor'},{status:500}); } }
    else if (url.pathname === '/api/ratings') { try{ resp = request.method === 'POST' ? await ratingsPost({request, env}) : await ratingsGet({request, env}); }catch(e){ resp = Response.json({error:'servidor'},{status:500}); } }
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

