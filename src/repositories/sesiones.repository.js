import sequelize from '../config/database.js';
import RepositoryBase from './RepositoryBase.js';
import { Sesion, SesionTrabajo } from '../models/relaciones.js';

// CRUD básico con el RepositoryBase de clase; las consultas con relaciones,
// aparte (igual que ordenes.service.js en la práctica).
const base = new RepositoryBase(Sesion);

// Cada sesión trae sus filas de sesion_trabajos en orden de exposición.
const conTrabajos = {
  include: [{ model: SesionTrabajo, as: 'items', attributes: ['trabajoId', 'posicion'] }],
  order: [
    ['fecha', 'ASC'],
    ['horaInicio', 'ASC'],
    ['sala', 'ASC'],
    [{ model: SesionTrabajo, as: 'items' }, 'posicion', 'ASC']
  ]
};

export function listar() {
  return Sesion.findAll(conTrabajos);
}

export function buscarPorId(id) {
  return Sesion.findByPk(id, conTrabajos);
}

// Para validar cruces de sala: solo los datos de horario
export function listarHorarios() {
  return Sesion.findAll({
    attributes: ['id', 'nombre', 'fecha', 'horaInicio', 'horaFin', 'sala'],
    raw: true
  });
}

export function crear(datos) {
  return base.create(datos);
}

export function actualizar(id, datos) {
  return base.update(datos, id);
}

// La fila de sesion_trabajos se borra en cascada (ON DELETE CASCADE).
export function eliminar(id) {
  return base.remove(id);
}

// Sesión donde está un trabajo (un trabajo solo puede estar en una).
export function buscarUbicaciones(trabajoIds) {
  return SesionTrabajo.findAll({
    where: { trabajoId: trabajoIds },
    include: [{ model: Sesion, attributes: ['id', 'nombre'] }]
  });
}

// Reemplaza la lista de trabajos de la sesión en una transacción:
// si algo falla, no queda la sesión a medias.
export function reemplazarTrabajos(sesionId, trabajoIds) {
  return sequelize.transaction(async (transaction) => {
    await SesionTrabajo.destroy({ where: { sesionId }, transaction });
    await SesionTrabajo.bulkCreate(
      trabajoIds.map((trabajoId, posicion) => ({ sesionId, trabajoId, posicion })),
      { transaction }
    );
  });
}
