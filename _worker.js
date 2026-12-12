// Worker de exboardgaming.com: sirve la web estática y las API de analíticas.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/track' && request.method === 'POST') return track(request, env);
    if (url.pathname === '/api/stats' && request.method === 'GET') return stats(request, env);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', {status:404});
  }
};
async function track(request, env) {
  if (!env.ANALYTICS_KV) return new Response('kv-not-configured', {status:204});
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
  const bump = (obj,k) => { if(k) obj[k] = (obj[k]||0) + 1; };
  s.pages = s.pages || {}; if(type==='pageview') bump(s.pages, String(data.path||'/').slice(0,80));
  s.labels = s.labels || {}; if(type!=='pageview') bump(s.labels, type+':'+String(data.label||'').slice(0,60));
  s.countries = s.countries || {}; bump(s.countries, (request.cf && request.cf.country) || '??');
  s.referrers = s.referrers || {}; bump(s.referrers, String(data.ref||'directo').slice(0,60));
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
