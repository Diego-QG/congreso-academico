import RepositoryBase from './RepositoryBase.js';
import Programa from '../models/programa.js';

// El programa es una sola fila (id = 1).
const ID_PROGRAMA = 1;
const base = new RepositoryBase(Programa);

export function obtener() {
  return base.findOne(ID_PROGRAMA);
}

export function actualizar(datos) {
  return base.update(datos, ID_PROGRAMA);
}
