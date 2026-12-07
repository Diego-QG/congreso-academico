import * as repositorio from '../repositories/dictamenes.repository.js';

// Solo lectura por ahora: la HU-5 agregará el registro de dictámenes con sus reglas.
export async function listar(req, res) {
  const dictamenes = await repositorio.listar();
  res.json(dictamenes.map(({ dataValues: { createdAt, updatedAt, ...d } }) => d));
}
