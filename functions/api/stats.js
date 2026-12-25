// Estadísticas últimos 30 días. Solo FernandezDouglas con permiso push.
import { requireAdmin } from './_auth.js';
let statsCache={at:0,payload:null};
export async function handleStats(request, env) {
  const auth = await requireAdmin(request);
  if (auth.error) return Response.json({error:auth.error},{status:auth.status});
  if (!env.ANALYTICS_KV) return Response.json({configured:false, days:[]});
  if (statsCache.payload && Date.now()-statsCache.at<300000) return Response.json(statsCache.payload);
  const days = [];
  for (let i=29;i>=0;i--){
    const d = new Date(Date.now()-i*864e5).toISOString().slice(0,10);
    let s = null;
    try { s = JSON.parse(await env.ANALYTICS_KV.get('stats:'+d) || 'null'); } catch(e){}
    days.push({day:d, stats:s});
  }
  statsCache={at:Date.now(),payload:{configured:true, days}};
  return Response.json(statsCache.payload);
}
export async function onRequestGet({request, env}) { return handleStats(request, env); }
