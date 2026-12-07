import sequelize from '../config/database.js';
import RepositoryBase from './RepositoryBase.js';
import Asignacion from '../models/asignacion.js';
import HistorialAsignacion from '../models/historialAsignacion.js';

const CAMPOS = ['id', 'trabajoId', 'revisorId', 'fecha', 'estado'];

// Las asignaciones se guardan dentro de una transacción SERIALIZABLE, y RepositoryBase
// no recibe transacción; por eso estas operaciones usan el modelo de la base directamente.
class AsignacionesRepository extends RepositoryBase {
  async listar(transaction) {
    const filas = await this.model.findAll({ attributes: CAMPOS, raw: true, transaction });
    return filas.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  }

  crear(asignaciones, transaction) {
    return this.model.bulkCreate(asignaciones, { transaction });
  }

  eliminar(id, transaction) {
    return this.model.destroy({ where: { id }, transaction });
  }

  // El número siguiente considera también las asignaciones ya retiradas,
  // para no reutilizar un id que la HU-5 pudo haber usado en una revisión.
  async siguienteNumero(transaction) {
    const actuales = await this.model.findAll({ attributes: ['id'], raw: true, transaction });
    const retiradas = await HistorialAsignacion.count({
      where: { accion: ['retirada', 'reasignada'] },
      transaction
    });
    const mayor = Math.max(0, ...actuales.map((a) => Number(a.id.slice(1))));
    return mayor + retiradas + 1;
  }
}

const repositorio = new AsignacionesRepository(Asignacion);

export const listar = (transaction) => repositorio.listar(transaction);
export const crear = (asignaciones, transaction) => repositorio.crear(asignaciones, transaction);
export const eliminar = (id, transaction) => repositorio.eliminar(id, transaction);
export const siguienteNumero = (transaction) => repositorio.siguienteNumero(transaction);

export function listarHistorial() {
  return HistorialAsignacion.findAll({ order: [['id', 'ASC']], raw: true });
}

export function registrar(eventos, transaction) {
  return HistorialAsignacion.bulkCreate(eventos, { transaction });
}

// SERIALIZABLE evita que dos peticiones simultáneas superen el máximo de revisores.
export function enTransaccion(operacion) {
  return sequelize.transaction({ isolationLevel: 'SERIALIZABLE' }, operacion);
}
