// Calificaciones de Descargas: estrellas 1-5 por programa, sin cuentas.
// Guarda agregados en el mismo KV de analíticas (ANALYTICS_KV).
// Anti-spam básico: un voto por navegador (localStorage en el cliente) +
// hash anónimo de IP+programa en el servidor (no se guarda la IP).
async function hashVote(ip, slug) {
  const data = new TextEncoder().encode('exboard-rating:' + slug + ':' + ip);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const slugOk = s => /^[a-z0-9-]{1,60}$/.test(s);

export async function onRequestGet({request, env}) {
  if (!env.ANALYTICS_KV) return Response.json({configured:false, ratings:{}});
  const url = new URL(request.url);
  const slugs = (url.searchParams.get('slugs')||'').split(',').filter(slugOk).slice(0,20);
  const ratings = {};
  for (const slug of slugs) {
    let r = null;
    try { r = JSON.parse(await env.ANALYTICS_KV.get('ratings:'+slug) || 'null'); } catch(e){}
    ratings[slug] = r && r.count ? {average: Math.round(r.sum/r.count*10)/10, count: r.count, dist: r.dist||[0,0,0,0,0]} : {average:0, count:0, dist:[0,0,0,0,0]};
  }
  return Response.json({configured:true, ratings});
}

export async function onRequestPost({request, env}) {
  if (!env.ANALYTICS_KV) return Response.json({configured:false}, {status:503});
  const origin = request.headers.get('Origin') || '';
  if (origin && new URL(origin).hostname !== new URL(request.url).hostname)
    return Response.json({error:'origen'}, {status:403});
  let data = {};
  try { data = await request.json(); } catch(e) { return Response.json({error:'bad'}, {status:400}); }
  const slug = String(data.slug||'');
  const stars = Number(data.stars);
  if (!slugOk(slug) || !Number.isInteger(stars) || stars < 1 || stars > 5)
    return Response.json({error:'bad'}, {status:400});
  const ip = request.headers.get('CF-Connecting-IP') || 'sin-ip';
  const voteKey = 'vote:' + await hashVote(ip, slug);
  if (await env.ANALYTICS_KV.get(voteKey))
    return Response.json({error:'ya-votaste'}, {status:409});
  let r = {sum:0, count:0};
  try { r = JSON.parse(await env.ANALYTICS_KV.get('ratings:'+slug) || '{"sum":0,"count":0}'); } catch(e){}
  r.sum += stars; r.count += 1; r.dist = r.dist || [0,0,0,0,0]; r.dist[stars-1] = (r.dist[stars-1]||0) + 1;
  await env.ANALYTICS_KV.put('ratings:'+slug, JSON.stringify(r));
  await env.ANALYTICS_KV.put(voteKey, String(stars), {expirationTtl: 60*60*24*365});
  return Response.json({configured:true, average: Math.round(r.sum/r.count*10)/10, count: r.count});
}
