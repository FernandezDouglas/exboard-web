// Comentarios sociales + estrellas del blog Noticias.
// Leer es público. Comentar/responder/reaccionar/calificar exige ID token
// de Google verificado en servidor (aud = GOOGLE_CLIENT_ID del Worker).
// Persistencia en KV SOCIAL_KV (namespace propio; en test debe ser uno de
// prueba, nunca el de producción). Sin KV o sin GOOGLE_CLIENT_ID la API
// responde configured:false y la web lo muestra sin romperse.
// Moderación: token GitHub del admin (requireAdmin) para ocultar/borrar.
import { requireAdmin } from './_auth.js';

const slugOk = s => /^[a-z0-9-]{1,80}$/.test(s);
const json = (obj, status=200) => Response.json(obj, {status});
async function sha(text){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function originOk(request){
  const origin = request.headers.get('Origin') || '';
  if(!origin) return true;
  try{ return new URL(origin).hostname === new URL(request.url).hostname; }catch(e){ return false; }
}
async function allowedSlugs(request, env){
  try{
    const url = new URL('/data/blog.json', request.url);
    const res = env.ASSETS ? await env.ASSETS.fetch(url) : await fetch(url);
    if(!res.ok) return new Set();
    const data = await res.json();
    return new Set((data.posts||[]).map(p=>p.slug).filter(slugOk));
  }catch(e){ return new Set(); }
}
const b64url = s => {
  s = s.replace(/-/g,'+').replace(/_/g,'/');
  while(s.length % 4) s += '=';
  return Uint8Array.from(atob(s), c=>c.charCodeAt(0));
};
async function verifyGoogle(request, env){
  if(!env.GOOGLE_CLIENT_ID) return {error:'oauth-no-configurado', status:503};
  const token = (request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  const parts = token.split('.');
  if(parts.length !== 3) return {error:'login-requerido', status:401};
  let head, payload;
  try{
    head = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  }catch(e){ return {error:'login-invalido', status:401}; }
  if(head.alg !== 'RS256' || !head.kid) return {error:'login-invalido', status:401};
  if(!['accounts.google.com','https://accounts.google.com'].includes(payload.iss))
    return {error:'login-invalido', status:401};
  if(payload.aud !== env.GOOGLE_CLIENT_ID) return {error:'login-invalido', status:401};
  if(!payload.exp || payload.exp * 1000 < Date.now()) return {error:'login-vencido', status:401};
  if(!payload.sub) return {error:'login-invalido', status:401};
  try{
    const certsRes = await fetch('https://www.googleapis.com/oauth2/v3/certs');
    if(!certsRes.ok) return {error:'login-invalido', status:401};
    const certs = await certsRes.json();
    const jwk = (certs.keys||[]).find(k=>k.kid===head.kid);
    if(!jwk) return {error:'login-invalido', status:401};
    const key = await crypto.subtle.importKey('jwk', jwk,
      {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'}, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key,
      b64url(parts[2]), new TextEncoder().encode(parts[0]+'.'+parts[1]));
    if(!ok) return {error:'login-invalido', status:401};
  }catch(e){ return {error:'login-invalido', status:401}; }
  return {user:{
    hash: await sha('exboard-google:' + payload.sub),
    name: String(payload.name || 'Gamer').slice(0,60),
    picture: /^https:\/\//.test(payload.picture||'') ? String(payload.picture).slice(0,300) : ''
  }};
}
async function loadDoc(env, slug){
  let doc = null;
  try{ doc = JSON.parse(await env.SOCIAL_KV.get('social:post:'+slug) || 'null'); }catch(e){}
  if(!doc || typeof doc !== 'object') doc = {};
  if(!Array.isArray(doc.comments)) doc.comments = [];
  if(!doc.ratings || typeof doc.ratings !== 'object') doc.ratings = {sum:0,count:0,votes:{}};
  if(!doc.ratings.votes) doc.ratings.votes = {};
  return doc;
}
const socialCache = new Map();
const saveDoc = async (env, slug, doc) => { socialCache.delete(slug); return env.SOCIAL_KV.put('social:post:'+slug, JSON.stringify(doc)); };
function publicComment(c){
  const reactions = {};
  for(const [k,v] of Object.entries(c.reactions||{})) reactions[k] = Array.isArray(v) ? v.length : 0;
  return {id:c.id, parentId:c.parentId||null, name:c.name, picture:c.picture||'',
    text:c.text, at:c.at, reactions};
}
function ratingOut(doc){
  const r = doc.ratings;
  return {average: r.count ? Math.round(r.sum/r.count*10)/10 : 0, count: r.count||0};
}
const hasLink = t => /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|gg|me|co|xyz|top|link|site|online)\b|t\.me\/|wa\.me\/|discord\.gg\/)/i.test(t);

export async function handleSocial(request, env){
  const url = new URL(request.url);
  const path = url.pathname;
  const kv = !!env.SOCIAL_KV;
  const oauth = !!env.GOOGLE_CLIENT_ID;

  if(path === '/api/social/config' && request.method === 'GET')
    return json({configured: kv && oauth, kvConfigured: kv, oauthConfigured: oauth,
      googleClientId: oauth ? env.GOOGLE_CLIENT_ID : ''});

  if(!originOk(request)) return json({error:'origen'}, 403);

  if(path === '/api/social' && request.method === 'GET'){
    const slug = url.searchParams.get('slug') || '';
    if(!slugOk(slug)) return json({error:'bad'}, 400);
    if(!kv) return json({configured:false, kvConfigured:false, oauthConfigured:oauth,
      rating:{average:0,count:0}, comments:[]});
    const cached = socialCache.get(slug);
    if (cached && Date.now()-cached.at<30000) return json(cached.payload);
    const doc = await loadDoc(env, slug);
    const comments = doc.comments.filter(c=>!c.hidden)
      .sort((a,b)=>a.at-b.at).slice(-200).map(publicComment);
    const payload = {configured: oauth, kvConfigured:true, oauthConfigured:oauth,
      rating: ratingOut(doc), comments};
    if (socialCache.size>100) socialCache.clear();
    socialCache.set(slug,{at:Date.now(),payload});
    return json(payload);
  }

  if(request.method !== 'POST' && request.method !== 'DELETE')
    return json({error:'metodo'}, 405);
  if (Number(request.headers.get('Content-Length')||0)>4096) return json({error:'grande'},413);
  let data = {};
  try{ const raw=await request.text(); if(raw.length>4096) return json({error:'grande'},413); data=JSON.parse(raw); }catch(e){}
  const slug = String(data.slug||'');
  if(!slugOk(slug)) return json({error:'bad'}, 400);
  if(!(await allowedSlugs(request, env)).has(slug)) return json({error:'noticia'}, 400);
  if(!kv) return json({error:'kv-no-configurado', configured:false}, 503);
  const doc = await loadDoc(env, slug);

  // Moderación del admin (GitHub FernandezDouglas), sin login de Google.
  if(path === '/api/social/moderate'){
    const auth = await requireAdmin(request);
    if(auth.error) return json({error:auth.error}, auth.status);
    const c = doc.comments.find(x=>x.id===String(data.id||''));
    if(!c) return json({error:'no-existe'}, 404);
    if(data.action === 'delete')
      doc.comments = doc.comments.filter(x=>x.id!==c.id && x.parentId!==c.id);
    else if(data.action === 'hide') c.hidden = true;
    else if(data.action === 'show') c.hidden = false;
    else return json({error:'accion'}, 400);
    await saveDoc(env, slug, doc);
    return json({ok:true});
  }

  // Participar exige login con Google.
  const auth = await verifyGoogle(request, env);
  if(auth.error) return json({error:auth.error}, auth.status);
  const user = auth.user;
  const now = Date.now();

  if(path === '/api/social/comment'){
    const text = String(data.text||'').replace(/\s+/g,' ').trim().slice(0,500);
    if(text.length < 2) return json({error:'texto-corto'}, 400);
    if(hasLink(text)) return json({error:'sin-enlaces'}, 400);
    const mine = doc.comments.filter(c=>c.userHash===user.hash);
    if(mine.some(c=>now-c.at < 10000)) return json({error:'espera'}, 429);
    if(mine.filter(c=>now-c.at < 600000).length >= 5) return json({error:'limite'}, 429);
    let parentId = null;
    if(data.parentId){
      const parent = doc.comments.find(c=>c.id===String(data.parentId) && !c.hidden);
      if(!parent) return json({error:'padre'}, 400);
      parentId = parent.parentId || parent.id; // un solo nivel de respuestas
    }
    const comment = {id: crypto.randomUUID(), parentId, userHash:user.hash,
      name:user.name, picture:user.picture, text, at:now, hidden:false,
      reactions:{like:[],fire:[]}};
    doc.comments.push(comment);
    if(doc.comments.length > 1000) doc.comments = doc.comments.slice(-1000);
    await saveDoc(env, slug, doc);
    return json({ok:true, comment: publicComment(comment)});
  }

  if(path === '/api/social/reaction'){
    const reaction = String(data.reaction||'');
    if(!['like','fire'].includes(reaction)) return json({error:'reaccion'}, 400);
    const c = doc.comments.find(x=>x.id===String(data.id||'') && !x.hidden);
    if(!c) return json({error:'no-existe'}, 404);
    c.reactions = c.reactions || {like:[],fire:[]};
    const arr = c.reactions[reaction] = Array.isArray(c.reactions[reaction]) ? c.reactions[reaction] : [];
    const i = arr.indexOf(user.hash);
    if(i >= 0) arr.splice(i,1); else arr.push(user.hash);
    await saveDoc(env, slug, doc);
    return json({ok:true, comment: publicComment(c)});
  }

  if(path === '/api/social/rating'){
    const stars = Number(data.stars);
    if(!Number.isInteger(stars) || stars < 1 || stars > 5) return json({error:'bad'}, 400);
    const prev = doc.ratings.votes[user.hash];
    if(prev){ doc.ratings.sum += stars - prev; }
    else { doc.ratings.sum += stars; doc.ratings.count += 1; }
    doc.ratings.votes[user.hash] = stars;
    await saveDoc(env, slug, doc);
    return json({ok:true, rating: ratingOut(doc), myStars: stars});
  }

  return json({error:'ruta'}, 404);
}
