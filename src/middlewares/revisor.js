import { buscarPorId } from '../repositories/usuarios.repository.js';
import { buscarPorUsuario } from '../repositories/revisores.repository.js';

// Se usa después de "autenticar" en las rutas de la HU-5. Deja en la petición:
// - req.esComite: si la cuenta es del comité (el rol se lee de la base).
// - req.revisor: el revisor enlazado a la cuenta, o null si no es revisor.
export async function identificarRevisor(req, res, next) {
  const [usuario, revisor] = await Promise.all([
    buscarPorId(req.usuarioId),
    buscarPorUsuario(req.usuarioId)
  ]);
  req.esComite = usuario?.rolParticipacion === 'comite';
  req.revisor = revisor;
  next();
}
