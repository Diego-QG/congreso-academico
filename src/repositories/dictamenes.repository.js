import RepositoryBase from './RepositoryBase.js';
import Dictamen from '../models/dictamen.js';

// Solo lectura por ahora; la HU-5 agregará el registro de dictámenes.
const base = new RepositoryBase(Dictamen);

export function listar() {
  return base.findAll();
}

// Un solo dictamen por trabajo.
export async function buscarPorTrabajo(trabajoId) {
  return await Dictamen.findOne({ where: { trabajoId: trabajoId } });
}

export function crear(datos) {
  return base.create(datos);
}

export function actualizar(datos, id) {
  return base.update(datos, id);
}