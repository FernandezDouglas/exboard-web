// Recibe eventos anónimos y los agrega por día en KV (binding ANALYTICS_KV).
// No guarda IP ni datos personales; país viene de Cloudflare (request.cf).
export async function onRequestPost({request, env}) {
  if (!env.ANALYTICS_KV) return new Response('kv-not-configured', {status: 204});
  let data = {};
  try { data = await request.json(); } catch(e) { return new Response('bad', {status:400}); }
  const type = String(data.type||'').slice(0,30);
  if (!['pageview','click_red','click_descarga','click_tienda','click_externo'].includes(type))
    return new Response('bad', {status:400});
  const day = new Date().toISOString().slice(0,10);
  const key = 'stats:' + day;
  let stats = {};
  try { stats = JSON.parse(await env.ANALYTICS_KV.get(key) || '{}'); } catch(e) {}
  stats.total = stats.total || {};
  stats.total[type] = (stats.total[type]||0) + 1;
  const bump = (obj, k) => { if(!k) return; obj[k] = (obj[k]||0) + 1; };
  stats.pages = stats.pages || {}; if(type==='pageview') bump(stats.pages, String(data.path||'/').slice(0,80));
  stats.labels = stats.labels || {}; if(type!=='pageview') bump(stats.labels, type+':'+String(data.label||'').slice(0,60));
  stats.countries = stats.countries || {}; bump(stats.countries, (request.cf && request.cf.country) || '??');
  stats.referrers = stats.referrers || {}; bump(stats.referrers, String(data.ref||'directo').slice(0,60));
  const hour = new Intl.DateTimeFormat('en-US',{hour:'2-digit',hour12:false,timeZone:'America/Chicago'}).format(new Date()).slice(0,2);
  stats.hours = stats.hours || {}; if(type==='pageview') bump(stats.hours, hour);
  await env.ANALYTICS_KV.put(key, JSON.stringify(stats), {expirationTtl: 60*60*24*400});
  return new Response('ok', {status:204});
}
