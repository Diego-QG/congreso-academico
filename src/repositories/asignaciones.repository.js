import sequelize from '../config/database.js';
import Asignacion from '../models/asignacion.js';
import HistorialAsignacion from '../models/historialAsignacion.js';

const CAMPOS = ['id', 'trabajoId', 'revisorId', 'fecha', 'estado'];

// Los ids son A1, A2…: se ordenan por el número, no como texto.
export async function listar(transaction) {
  const filas = await Asignacion.findAll({ attributes: CAMPOS, raw: true, transaction });
  return filas.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
}

export function listarHistorial() {
  return HistorialAsignacion.findAll({ order: [['id', 'ASC']], raw: true });
}

export function crear(asignaciones, transaction) {
  return Asignacion.bulkCreate(asignaciones, { transaction });
}

export function eliminar(id, transaction) {
  return Asignacion.destroy({ where: { id }, transaction });
}

export function registrar(eventos, transaction) {
  return HistorialAsignacion.bulkCreate(eventos, { transaction });
}

// El número siguiente considera también las asignaciones ya retiradas,
// para no reutilizar un id que la HU-5 pudo haber usado en una revisión.
export async function siguienteNumero(transaction) {
  const actuales = await Asignacion.findAll({ attributes: ['id'], raw: true, transaction });
  const retiradas = await HistorialAsignacion.count({
    where: { accion: ['retirada', 'reasignada'] },
    transaction
  });
  const mayor = Math.max(0, ...actuales.map((a) => Number(a.id.slice(1))));
  return mayor + retiradas + 1;
}

// SERIALIZABLE evita que dos peticiones simultáneas superen el máximo de revisores.
export function enTransaccion(operacion) {
  return sequelize.transaction({ isolationLevel: 'SERIALIZABLE' }, operacion);
}
