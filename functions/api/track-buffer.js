// Estadísticas agrupadas: los eventos se acumulan en memoria del Worker y
// se escriben en KV como máximo cada 2 horas (cron + primer evento tras el
// plazo). Si el isolate muere antes, se pierde ese bloque: es el intercambio
// aceptado para no agotar el KV gratuito. Nunca se guarda IP ni sesión en KV.
const FLUSH_MS = 2 * 60 * 60 * 1000;
const MAX_EVENTS = 10000, MAX_KEYS = 100, MAX_SEEN = 5000, MAX_IPS = 5000;
const TYPES = new Set(['pageview','click_red','click_descarga','click_tienda','click_externo','herramienta']);
const TOOLS = new Set(['abrir','mando','polling','drift','circularidad','calibracion_inicio','calibracion_completada']);
let buffer = new Map(); // day -> aggregate
let bufferSince = 0, bufferEvents = 0, flushing = null;
const seen = new Map(); // sid|path -> expiry (solo memoria)
const ipHits = new Map(); // ip -> [timestamps] (solo memoria, nunca KV/logs)

const cleanKey = (v, max) => {
  const k = String(v || '').replace(/[^\w\-.:/ áéíóúñÁÉÍÓÚÑ]/g, '').slice(0, max).trim();
  return ['__proto__','constructor','prototype'].includes(k) ? '' : k;
};
function bump(obj, k, n = 1) {
  if (!k || k === '__proto__' || k === 'constructor' || k === 'prototype') return;
  if (obj[k] === undefined && Object.keys(obj).length >= MAX_KEYS) return;
  obj[k] = (Number(obj[k]) || 0) + n;
}
function emptyStats(){ return {total:{},pages:{},labels:{},tools:{},countries:{},referrers:{},hours:{}}; }
function mergeInto(dst, src){
  for (const section of Object.keys(emptyStats())) {
    if (!dst[section] || typeof dst[section] !== 'object' || Array.isArray(dst[section])) dst[section] = {};
    for (const [k,v] of Object.entries(src[section] || {})) bump(dst[section], cleanKey(k,80), Number(v)||0);
  }
  return dst;
}
function prune(map, now){
  if (map.size < MAX_SEEN) return;
  for (const [k,exp] of map) if (exp < now) map.delete(k);
  while (map.size >= MAX_SEEN) map.delete(map.keys().next().value);
}
function rateOk(ip, now){
  let arr = (ipHits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= 60) { ipHits.set(ip, arr); return false; }
  arr.push(now); ipHits.set(ip, arr);
  if (ipHits.size > MAX_IPS) for (const k of ipHits.keys()) { ipHits.delete(k); if (ipHits.size <= MAX_IPS) break; }
  return true;
}
export async function flushStats(env){
  if (!env.ANALYTICS_KV || !buffer.size) return;
  if (flushing) return flushing;
  const pending = buffer, events = bufferEvents;
  buffer = new Map(); bufferEvents = 0; bufferSince = 0;
  flushing = (async () => {
    try {
      for (const [day, agg] of pending) {
        let current = {};
        try { current = JSON.parse(await env.ANALYTICS_KV.get('stats:'+day) || '{}'); } catch(e) {}
        if (!current || typeof current !== 'object' || Array.isArray(current)) current = {};
        mergeInto(current, agg);
        await env.ANALYTICS_KV.put('stats:'+day, JSON.stringify(current), {expirationTtl: 60*60*24*400});
      }
    } catch(e) {
      // Reencolar solo si no entró un bloque nuevo enorme; stats no tumba la web.
      if (bufferEvents + events <= MAX_EVENTS) {
        for (const [day, agg] of pending) mergeInto(buffer.get(day) || buffer.set(day, emptyStats()).get(day), agg);
        bufferEvents += events; if (!bufferSince) bufferSince = Date.now();
      }
    } finally { flushing = null; }
  })();
  return flushing;
}
export async function handleTrack(request, env, ctx){
  const url = new URL(request.url);
  const origin = request.headers.get('Origin') || '';
  const fetchSite = request.headers.get('Sec-Fetch-Site') || '';
  let sameOrigin = fetchSite === 'same-origin';
  if (origin) { try { sameOrigin = new URL(origin).hostname === url.hostname; } catch(e) { sameOrigin = false; } }
  if (!sameOrigin) return new Response('bad', {status:403});
  if (!(request.headers.get('Content-Type')||'').includes('application/json')) return new Response('bad', {status:415});
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > 2048) return new Response('bad', {status:413});
  const now = Date.now();
  const ip = request.headers.get('CF-Connecting-IP') || 'sin-ip';
  if (!rateOk(ip, now)) return new Response('espera', {status:429, headers:{'Retry-After':'60'}});
  let raw = '';
  try { raw = await request.text(); } catch(e) { return new Response('bad', {status:400}); }
  if (raw.length > 2048) return new Response('bad', {status:413});
  let data; try { data = JSON.parse(raw); } catch(e) { return new Response('bad', {status:400}); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return new Response('bad', {status:400});
  const type = String(data.type || '');
  if (!TYPES.has(type)) return new Response('bad', {status:400});
  if (type === 'herramienta' && !TOOLS.has(String(data.label||''))) return new Response('bad', {status:400});
  const path = cleanKey(data.path || '/', 80) || '/';
  if (!path.startsWith('/')) return new Response('bad', {status:400});
  // Una visita por sesión y página también en servidor (recargas/ping no cuentan).
  if (type === 'pageview') {
    const sid = String(data.sid || '');
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(sid)) return new Response('bad', {status:400});
    const key = sid + '|' + path;
    if ((seen.get(key) || 0) > now) return new Response(null, {status:204});
    prune(seen, now); seen.set(key, now + FLUSH_MS);
  }
  if (bufferEvents >= MAX_EVENTS) return new Response(null, {status:204}); // descarta stats, no rompe web
  const day = new Date(now).toISOString().slice(0,10);
  if (!buffer.has(day)) buffer.set(day, emptyStats());
  const s = buffer.get(day);
  bump(s.total, type);
  if (type === 'pageview') bump(s.pages, path);
  if (type !== 'pageview' && type !== 'herramienta') bump(s.labels, type + ':' + (cleanKey(data.label,60)||'otro'));
  if (type === 'herramienta') bump(s.tools, String(data.label));
  if (type !== 'herramienta') {
    bump(s.countries, cleanKey((request.cf && request.cf.country) || 'XX', 4) || 'XX');
    bump(s.referrers, cleanKey(data.ref || 'directo',60) || 'directo');
  }
  if (type === 'pageview') {
    const hour = new Intl.DateTimeFormat('en-US',{hour:'2-digit',hour12:false,timeZone:'America/Chicago'}).format(new Date(now)).slice(0,2);
    bump(s.hours, hour);
  }
  if (!bufferSince) bufferSince = now;
  bufferEvents++;
  if (now - bufferSince >= FLUSH_MS) {
    const p = flushStats(env);
    if (ctx && ctx.waitUntil) ctx.waitUntil(p); else await p;
  }
  return new Response(null, {status:204});
}
