// Autorización admin compartida: solo FernandezDouglas con permiso push.
export async function requireAdmin(request) {
  const origin = request.headers.get('Origin') || '';
  if (origin) {
    try { if (new URL(origin).hostname !== new URL(request.url).hostname) return {error:'origen',status:403}; }
    catch(e) { return {error:'origen',status:400}; }
  }
  const token = (request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if (!token) return {error:'sin-token',status:401};
  const headers = {Authorization:'Bearer '+token,'User-Agent':'exboard-admin',Accept:'application/vnd.github+json'};
  const [userRes, repoRes] = await Promise.all([
    fetch('https://api.github.com/user',{headers}),
    fetch('https://api.github.com/repos/FernandezDouglas/exboard-web',{headers})
  ]);
  if (!userRes.ok || !repoRes.ok) return {error:'token-invalido',status:401};
  const user = await userRes.json().catch(()=>({}));
  const repo = await repoRes.json().catch(()=>({}));
  if (user.login !== 'FernandezDouglas' || !(repo.permissions && repo.permissions.push))
    return {error:'no-autorizado',status:403};
  return {user:user.login};
}
