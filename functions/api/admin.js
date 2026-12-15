// Verificación de sesión del panel: solo FernandezDouglas con permiso push.
import { requireAdmin } from './_auth.js';
export async function handleAdminMe(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return Response.json({error:auth.error},{status:auth.status});
  return Response.json({ok:true,user:auth.user});
}
