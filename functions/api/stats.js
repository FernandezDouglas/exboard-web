// Devuelve estadísticas de los últimos 30 días. Protegido: exige el token
// admin de Douglas (el mismo del panel) y lo valida contra GitHub.
export async function onRequestGet({request, env}) {
  const token = (request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if (!token) return Response.json({error:'sin-token'}, {status:401});
  const gh = await fetch('https://api.github.com/repos/FernandezDouglas/exboard-web', {
    headers:{Authorization:'Bearer '+token,'User-Agent':'exboard-stats'}
  });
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
