import * as repositorio from '../repositories/revisores.repository.js';

export async function listar(req, res) {
  const revisores = await repositorio.listar();
  res.json(revisores.map(({ dataValues: { createdAt, updatedAt, ...r } }) => r));
}
