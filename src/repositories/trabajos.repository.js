import { Op } from 'sequelize';
import { Trabajo, Dictamen } from '../models/relaciones.js';
import EjeTematico from '../models/ejeTematico.js';
import TipoTrabajo from '../models/tipoTrabajo.js';

const DECISIONES_ACEPTADAS = ['aceptado', 'aceptado_con_observaciones'];
const SIN_FECHAS = {
  exclude: ['createdAt', 'updatedAt', 'autorUsuarioId', 'edicionId']
};

function incluirDictamenPublicado() {
  return {
    model: Dictamen,
    as: 'dictamen',
    required: false,
    attributes: ['decision', 'estado', 'fecha']
  };
}

export function listar() {
  return Trabajo.findAll({
    attributes: SIN_FECHAS,
    where: { estado: { [Op.ne]: 'Borrador' } },
    order: [['codigo', 'ASC']]
  });
}

export function buscarPorId(id) {
  return Trabajo.findByPk(id, { attributes: SIN_FECHAS });
}

export function listarMios(autorUsuarioId) {
  return Trabajo.findAll({
    where: { autorUsuarioId },
    attributes: SIN_FECHAS,
    include: [incluirDictamenPublicado()],
    order: [['updatedAt', 'DESC'], ['codigo', 'ASC']]
  });
}

export function buscarMio(id, autorUsuarioId) {
  return Trabajo.findOne({
    where: { id, autorUsuarioId },
    attributes: SIN_FECHAS,
    include: [incluirDictamenPublicado()]
  });
}

export function buscarEje(edicionId, nombre) {
  return EjeTematico.findOne({ where: { edicionId, nombre } });
}

export function buscarTipoAdmitido(edicionId, nombre) {
  return TipoTrabajo.findOne({ where: { edicionId, nombre, admite: true } });
}

export function contarPorEje(edicionId, nombre) {
  return Trabajo.count({
    where: {
      eje: nombre,
      [Op.or]: [{ edicionId }, { edicionId: null }]
    }
  });
}

export function crear(datos) {
  return Trabajo.create(datos);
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
