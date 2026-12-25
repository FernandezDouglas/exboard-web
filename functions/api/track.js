// Ruta Pages heredada: delega en el mismo buffer agrupado del Worker.
import { handleTrack } from './track-buffer.js';
export async function onRequestPost({request, env, waitUntil}) {
  return handleTrack(request, env, waitUntil ? {waitUntil} : null);
}
