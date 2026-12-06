import RepositoryBase from './RepositoryBase.js';
import Revisor from '../models/revisor.js';

// Solo lectura por ahora (la HU-6 los usa como moderadores sugeridos).
const base = new RepositoryBase(Revisor);

export function listar() {
  return base.findAll();
}
