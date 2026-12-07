import RepositoryBase from './RepositoryBase.js';
import Revision from '../models/revision.js';
import CriterioEvaluacion from '../models/criterioEvaluacion.js';
import { Asignacion } from '../models/relaciones.js';

const base = new RepositoryBase(Revision);

// Cada revisión trae la fecha límite y el estado de su asignación (HU-4):
// el revisor no tiene acceso a /asignaciones, que es del comité.
const conAsignacion = {
  include: [{ model: Asignacion, as: 'asignacion', attributes: ['id', 'fecha', 'estado'] }],
  order: [['id', 'ASC']]
};

async function findAll() {
  return await Revision.findAll(conAsignacion);
}

// Las revisiones de un revisor
async function findByRevisor(revisorId) {
  return await Revision.findAll({ ...conAsignacion, where: { revisorId: revisorId } });
}

// Las revisiones de un trabajo
async function findByTrabajo(trabajoId) {
  return await Revision.findAll({
    where: { trabajoId: trabajoId },
    order: [['id', 'ASC']]
  });
}

// Los criterios con su peso
async function findCriterios() {
  return await CriterioEvaluacion.findAll({ order: [['id', 'ASC']] });
}

const repository = {
  findAll,
  findOne: (id) => base.findOne(id),
  create: (payload) => base.create(payload),
  update: (payload, id) => base.update(payload, id),
  findByRevisor,
  findByTrabajo,
  findCriterios
};

export default repository;