// Worker de exboardgaming.com: sirve la web estática y las API de analíticas.
const CSP_SITE = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CSP_ADMIN = "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://api.github.com https://sveltia-cms-auth.douglasfernandez2025.workers.dev https://cloudflareinsights.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
function secure(resp, pathname) {
  const h = new Headers(resp.headers);
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), hid=(self)');
  h.set('Content-Security-Policy', pathname.startsWith('/admin') ? CSP_ADMIN : CSP_SITE);
  if (pathname.startsWith('/api/')) h.set('Cache-Control', 'no-store');
  return new Response(resp.body, {status: resp.status, statusText: resp.statusText, headers: h});
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    let resp;
    if (url.pathname === '/api/track' && request.method === 'POST') resp = await track(request, env);
    else if (url.pathname === '/api/stats' && request.method === 'GET') resp = await stats(request, env);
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
  if (!['pageview','click_red','click_descarga','click_tienda','click_externo'].includes(type))
    return new Response('bad', {status:400});
  const day = new Date().toISOString().slice(0,10);
  const key = 'stats:' + day;
  let s = {};
  try { s = JSON.parse(await env.ANALYTICS_KV.get(key) || '{}'); } catch(e) {}
  s.total = s.total || {}; s.total[type] = (s.total[type]||0) + 1;
  const bump = (obj,k) => { if(k && (obj[k] !== undefined || Object.keys(obj).length < 100)) obj[k] = (obj[k]||0) + 1; };
  s.pages = s.pages || {}; if(type==='pageview') bump(s.pages, cleanKey(data.path||'/',80) || '/');
  s.labels = s.labels || {}; if(type!=='pageview') bump(s.labels, type+':'+cleanKey(data.label,60));
  s.countries = s.countries || {}; bump(s.countries, (request.cf && request.cf.country) || '??');
  s.referrers = s.referrers || {}; bump(s.referrers, cleanKey(data.ref||'directo',60) || 'directo');
  const hour = new Intl.DateTimeFormat('en-US',{hour:'2-digit',hour12:false,timeZone:'America/Chicago'}).format(new Date()).slice(0,2);
  s.hours = s.hours || {}; if(type==='pageview') bump(s.hours, hour);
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
