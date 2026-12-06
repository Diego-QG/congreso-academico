import { Op } from 'sequelize';
import RepositoryBase from './RepositoryBase.js';
import { Trabajo, Dictamen } from '../models/relaciones.js';

const base = new RepositoryBase(Trabajo);
const DECISIONES_ACEPTADAS = ['aceptado', 'aceptado_con_observaciones'];
const SIN_FECHAS = { exclude: ['createdAt', 'updatedAt'] };

export function listar() {
  return Trabajo.findAll({ attributes: SIN_FECHAS, order: [['codigo', 'ASC']] });
}

export function buscarPorId(id) {
  return base.findOne(id);
}

// Trabajos con dictamen de aceptación publicado (no borrador).
// required: true hace un INNER JOIN con dictamenes.
// Si se pasan ids, filtra solo esos trabajos.
export function listarAceptados(ids) {
  return Trabajo.findAll({
    attributes: SIN_FECHAS,
    where: ids ? { id: ids } : undefined,
    include: [{
      model: Dictamen,
      as: 'dictamen',
      required: true,
      attributes: [],
      where: {
        decision: DECISIONES_ACEPTADAS,
        estado: { [Op.ne]: 'borrador' }
      }
    }],
    order: [['codigo', 'ASC']]
  });
}
