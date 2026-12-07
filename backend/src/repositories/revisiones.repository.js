import RepositoryBase from './RepositoryBase.js';
import Revision from '../models/revision.js';
import CriterioEvaluacion from '../models/criterioEvaluacion.js';

const base = new RepositoryBase(Revision);

// Las revisiones de un revisor
async function findByRevisor(revisorId) {
  return await Revision.findAll({
    where: { revisorId: revisorId },
    order: [['id', 'ASC']]
  });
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
  findAll: () => base.findAll(),
  findOne: (id) => base.findOne(id),
  create: (payload) => base.create(payload),
  update: (payload, id) => base.update(payload, id),
  findByRevisor,
  findByTrabajo,
  findCriterios
};

export default repository;