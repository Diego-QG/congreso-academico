import * as repositorio from '../repositories/dictamenes.repository.js';

// Lista para el comité. El registro y la publicación están en revisiones.service.js (HU-5).
export async function listar(req, res) {
  const dictamenes = await repositorio.listar();
  res.json(dictamenes.map(({ dataValues: { createdAt, updatedAt, ...d } }) => d));
}
