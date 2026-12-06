import RepositoryBase from './RepositoryBase.js';
import Dictamen from '../models/dictamen.js';

// Solo lectura por ahora; la HU-5 agregará el registro de dictámenes.
const base = new RepositoryBase(Dictamen);

export function listar() {
  return base.findAll();
}
