import * as repositorio from '../repositories/revisores.repository.js';

export async function listar(req, res) {
  const revisores = await repositorio.listar();
  res.json(revisores.map(({ dataValues: { createdAt, updatedAt, ...r } }) => r));
}

// GET /revisores/yo -> el revisor enlazado a la cuenta con sesión (HU-5).
export async function obtenerMio(req, res) {
  const revisor = await repositorio.buscarPorUsuario(req.usuarioId);
  if (!revisor) {
    return res.status(404).json({ code: 'NOT_A_REVIEWER', error: 'Su cuenta no está registrada como revisor.' });
  }
  const { createdAt, updatedAt, ...datos } = revisor.toJSON();
  return res.json(datos);
}
