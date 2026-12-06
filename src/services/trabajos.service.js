import * as repositorio from '../repositories/trabajos.repository.js';

export async function listar() {
  return repositorio.listar();
}

// Los únicos trabajos que pueden entrar al programa (HU-6).
export async function listarAceptados() {
  return repositorio.listarAceptados();
}

export async function obtener(id) {
  const trabajo = await repositorio.buscarPorId(id);
  if (!trabajo) {
    const error = new Error('No se encontró el trabajo.');
    error.statusCode = 404;
    error.code = 'WORK_NOT_FOUND';
    throw error;
  }
  const { createdAt, updatedAt, ...datos } = trabajo.toJSON();
  return datos;
}
