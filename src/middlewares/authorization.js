import { buscarPorId } from '../repositories/usuarios.repository.js';

// Se usa después de "autenticar". El rol se lee de la base de datos,
// así un cambio de rol se aplica de inmediato.
export async function soloComite(req, res, next) {
  const usuario = await buscarPorId(req.usuarioId);

  if (usuario?.rolParticipacion !== 'comite') {
    return res.status(403).json({
      code: 'FORBIDDEN',
      error: 'Solo el comité puede gestionar las asignaciones.'
    });
  }
  return next();
}
