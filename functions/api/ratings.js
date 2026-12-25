// Calificaciones de Descargas: estrellas 1-5 por programa, sin cuentas.
// Anti-spam: allowlist desde data/downloads.json, máximo 5 intentos/10 min
// por conexión, Turnstile verificado en servidor cuando TURNSTILE_SECRET_KEY
// está configurado, y un voto por hash IP+programa durante 365 días.
async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const slugOk = s => /^[a-z0-9-]{1,60}$/.test(s);
const slugify = name => String(name || 'programa').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '').slice(0, 60) || 'programa';

async function allowedSlugs(request, env) {
  try {
    const url = new URL('/data/downloads.json', request.url);
    const res = env.ASSETS ? await env.ASSETS.fetch(url) : await fetch(url, {cf:{cacheTtl:300}});
    if (!res.ok) return new Set();
    const data = await res.json();
    return new Set((data.items || []).map(d => slugify(d.name)));
  } catch(e) { return new Set(); }
}

const ratingHits = new Map(); const ratingsCache = new Map();
function rateLimited(env, ip) {
  const now = Date.now();
  const arr = (ratingHits.get(ip)||[]).filter(t => now-t < 600000);
  if (arr.length >= 5) { ratingHits.set(ip,arr); return true; }
  arr.push(now); ratingHits.set(ip,arr);
  if (ratingHits.size>5000) ratingHits.clear();
  return false;
}

async function turnstileOk(env, token, ip) {
  if (!env.TURNSTILE_SECRET_KEY) return true; // se activa al guardar el secreto en Pages
  if (!token) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET_KEY);
  body.append('response', token);
  body.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {method:'POST', body});
    const j = await res.json().catch(() => ({}));
    return j.success === true;
  } catch(e) { return false; }
}

export async function onRequestGet({request, env}) {
  if (!env.ANALYTICS_KV) return Response.json({configured:false, ratings:{}});
  const url = new URL(request.url);
  const slugs = (url.searchParams.get('slugs')||'').split(',').filter(slugOk).slice(0,20);
  const cacheKey = slugs.join(',');
  const cached = ratingsCache.get(cacheKey);
  if (cached && Date.now()-cached.at<300000) return Response.json(cached.payload);
  const ratings = {};
  for (const slug of slugs) {
    let r = null;
    try { r = JSON.parse(await env.ANALYTICS_KV.get('ratings:'+slug) || 'null'); } catch(e){}
    ratings[slug] = r && r.count ? {average: Math.round(r.sum/r.count*10)/10, count: r.count, dist: r.dist||[0,0,0,0,0]} : {average:0, count:0, dist:[0,0,0,0,0]};
  }
  const payload={configured:true, ratings, turnstileSiteKey: env.TURNSTILE_SITE_KEY || ''};
  if (ratingsCache.size>100) ratingsCache.clear();
  ratingsCache.set(cacheKey,{at:Date.now(),payload});
  return Response.json(payload);
}

export async function onRequestPost({request, env}) {
  if (!env.ANALYTICS_KV) return Response.json({configured:false}, {status:503});
  const origin = request.headers.get('Origin') || '';
  let sameOrigin = request.headers.get('Sec-Fetch-Site')==='same-origin';
  if (origin) { try{ sameOrigin = new URL(origin).hostname === new URL(request.url).hostname; }catch(e){ sameOrigin=false; } }
  if (!sameOrigin) return Response.json({error:'origen'}, {status:403});
  if (Number(request.headers.get('Content-Length')||0)>2048) return Response.json({error:'grande'},{status:413});
  let data = {};
  try { const raw=await request.text(); if(raw.length>2048) return Response.json({error:'grande'},{status:413}); data=JSON.parse(raw); } catch(e) { return Response.json({error:'bad'}, {status:400}); }
  const slug = String(data.slug||'');
  const stars = Number(data.stars);
  if (!slugOk(slug) || !Number.isInteger(stars) || stars < 1 || stars > 5)
    return Response.json({error:'bad'}, {status:400});
  if (!(await allowedSlugs(request, env)).has(slug))
    return Response.json({error:'programa'}, {status:400});
  const ip = request.headers.get('CF-Connecting-IP') || 'sin-ip';
  if (rateLimited(env, ip))
    return Response.json({error:'espera'}, {status:429});
  if (!(await turnstileOk(env, data.turnstileToken, ip)))
    return Response.json({error:'verificacion'}, {status:403});
  const voteKey = 'vote:' + await sha('exboard-rating:' + slug + ':' + ip);
  if (await env.ANALYTICS_KV.get(voteKey))
    return Response.json({error:'ya-votaste'}, {status:409});
  let r = {sum:0, count:0};
  try { r = JSON.parse(await env.ANALYTICS_KV.get('ratings:'+slug) || '{"sum":0,"count":0}'); } catch(e){}
  r.sum += stars; r.count += 1; r.dist = r.dist || [0,0,0,0,0]; r.dist[stars-1] = (r.dist[stars-1]||0) + 1;
  await env.ANALYTICS_KV.put('ratings:'+slug, JSON.stringify(r));
  await env.ANALYTICS_KV.put(voteKey, String(stars), {expirationTtl: 60*60*24*365}); ratingsCache.clear();
  return Response.json({configured:true, average: Math.round(r.sum/r.count*10)/10, count: r.count});
}
