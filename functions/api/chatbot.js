// Aprendizaje controlado del bot EX.
// Público: consultar respuestas aprobadas y dejar preguntas desconocidas.
// Admin (solo FernandezDouglas): revisar, aprobar o rechazar. Nada se
// publica sin aprobación. No se guardan nombre, correo ni IP visible.
import { requireAdmin } from './_auth.js';

const clean = (v, max) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const normalize = s => clean(s, 300).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function sameOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return true;
  try { return new URL(origin).hostname === new URL(request.url).hostname; } catch (e) { return false; }
}
function hasPersonalData(q) {
  return /(https?:\/\/|www\.|\b[\w.+-]+@[\w-]+\.[\w.]+\b)/i.test(q) ||
    /(?:\+?\d[\s().-]*){7,}\d/.test(q) ||
    /\b\d{6,}\b/.test(q);
}
async function listByPrefix(env, prefix) {
  const listed = await env.ANALYTICS_KV.list({ prefix, limit: 1000 });
  const items = [];
  for (const key of listed.keys) {
    try { const item = JSON.parse(await env.ANALYTICS_KV.get(key.name) || 'null'); if (item && item.id) items.push(item); } catch (e) {}
  }
  return items;
}

export async function handleChatbot(request, env) {
  if (!env.ANALYTICS_KV) return Response.json({ error: 'kv-no-configurado' }, { status: 503 });
  const path = new URL(request.url).pathname;

  // Respuestas aprobadas: públicas, solo lectura.
  if (path === '/api/chatbot/approved' && request.method === 'GET') {
    const approved = await listByPrefix(env, 'chatbot:approved:');
    approved.sort((a, b) => String(b.approvedAt).localeCompare(String(a.approvedAt)));
    return Response.json({ approved: approved.map(a => ({ id: a.id, question: a.question, answer: a.answer, keywords: a.keywords || [] })) });
  }

  // Pregunta desconocida: pública con anti-spam y privacidad.
  if (path === '/api/chatbot/question' && request.method === 'POST') {
    if (!sameOrigin(request)) return Response.json({ error: 'origen' }, { status: 403 });
    let data = {}; try { data = await request.json(); } catch (e) { return Response.json({ error: 'json' }, { status: 400 }); }
    const question = clean(data.question, 240);
    const norm = normalize(question);
    if (question.length < 3 || norm.length < 3) return Response.json({ error: 'pregunta-corta' }, { status: 400 });
    if (hasPersonalData(question)) return Response.json({ error: 'datos-personales' }, { status: 400 });
    const id = (await sha('exbot:' + norm)).slice(0, 24);
    const approvedRaw = await env.ANALYTICS_KV.get('chatbot:approved:' + id);
    if (approvedRaw) {
      try { const a = JSON.parse(approvedRaw); return Response.json({ status: 'approved', answer: a.answer }); } catch (e) {}
    }
    // Límite por conexión: máximo 5 preguntas nuevas por hora.
    // La IP solo se usa como hash con caducidad; nunca se guarda visible.
    const ip = request.headers.get('CF-Connecting-IP') || 'sin-ip';
    const hour = new Date().toISOString().slice(0, 13);
    const rlKey = 'chatbot:rl:' + (await sha('exbot-rl:' + ip + ':' + hour)).slice(0, 32);
    const rl = Number(await env.ANALYTICS_KV.get(rlKey) || 0);
    if (rl >= 5) return Response.json({ error: 'limite' }, { status: 429 });
    const key = 'chatbot:pending:' + id;
    let item = null;
    try { item = JSON.parse(await env.ANALYTICS_KV.get(key) || 'null'); } catch (e) {}
    if (!item) {
      const pending = await env.ANALYTICS_KV.list({ prefix: 'chatbot:pending:', limit: 200 });
      if (pending.keys.length >= 200) return Response.json({ error: 'cola-llena' }, { status: 429 });
      item = { id, question, normalized: norm, count: 0, firstAt: new Date().toISOString() };
    }
    item.count = (item.count || 0) + 1;
    item.lastAt = new Date().toISOString();
    await env.ANALYTICS_KV.put(key, JSON.stringify(item), { expirationTtl: 60 * 60 * 24 * 90 });
    await env.ANALYTICS_KV.put(rlKey, String(rl + 1), { expirationTtl: 60 * 60 });
    return Response.json({ status: 'pending' }, { status: 202 });
  }

  // Administración: solo Douglas con su GitHub.
  if (path === '/api/chatbot/admin') {
    const auth = await requireAdmin(request);
    if (auth.error) return Response.json({ error: auth.error }, { status: auth.status });
    if (request.method === 'GET') {
      const [pending, approved] = await Promise.all([
        listByPrefix(env, 'chatbot:pending:'),
        listByPrefix(env, 'chatbot:approved:')
      ]);
      pending.sort((a, b) => (b.count - a.count) || String(b.lastAt).localeCompare(String(a.lastAt)));
      approved.sort((a, b) => String(b.approvedAt).localeCompare(String(a.approvedAt)));
      return Response.json({ pending, approved });
    }
    if (request.method !== 'POST') return Response.json({ error: 'metodo' }, { status: 405 });
    let data = {}; try { data = await request.json(); } catch (e) { return Response.json({ error: 'json' }, { status: 400 }); }
    const action = String(data.action || '');
    const id = clean(data.id, 24);
    if (!/^[a-f0-9]{24}$/.test(id)) return Response.json({ error: 'id-invalido' }, { status: 400 });
    if (action === 'reject') {
      await env.ANALYTICS_KV.delete('chatbot:pending:' + id);
      return Response.json({ ok: true });
    }
    if (action === 'delete-approved') {
      await env.ANALYTICS_KV.delete('chatbot:approved:' + id);
      return Response.json({ ok: true });
    }
    if (action === 'approve') {
      let item = null;
      try { item = JSON.parse(await env.ANALYTICS_KV.get('chatbot:pending:' + id) || 'null'); } catch (e) {}
      if (!item) return Response.json({ error: 'no-encontrada' }, { status: 404 });
      const answer = clean(data.answer, 600);
      if (answer.length < 2) return Response.json({ error: 'respuesta-vacia' }, { status: 400 });
      if (hasPersonalData(answer)) return Response.json({ error: 'datos-personales' }, { status: 400 });
      const keywords = String(data.keywords || '').split(',').map(k => clean(k, 60)).filter(Boolean).slice(0, 12);
      const approved = {
        id, question: item.question, normalized: item.normalized, answer,
        keywords: keywords.length ? keywords : [item.question],
        count: item.count || 1, approvedAt: new Date().toISOString(), approvedBy: auth.user
      };
      await env.ANALYTICS_KV.put('chatbot:approved:' + id, JSON.stringify(approved));
      await env.ANALYTICS_KV.delete('chatbot:pending:' + id);
      return Response.json({ ok: true, approved });
    }
    return Response.json({ error: 'accion-invalida' }, { status: 400 });
  }

  return Response.json({ error: 'no-encontrado' }, { status: 404 });
}
export async function onRequest({ request, env }) {
  try { return await handleChatbot(request, env); }
  catch (e) { return Response.json({ error: 'servidor' }, { status: 500 }); }
}
