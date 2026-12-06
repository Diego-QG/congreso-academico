import sequelize from './database.js';
import Asignacion from '../models/asignacion.js';
import HistorialAsignacion from '../models/historialAsignacion.js';
import '../models/usuario.js';
import datos from '../data/datos-iniciales.json' with { type: 'json' };
import '../models/edicion.js';
import '../models/ejeTematico.js';
import '../models/tipoTrabajo.js';
import '../models/criterioEvaluacion.js';

// Crea las tablas que falten y, la primera vez, carga las asignaciones de ejemplo.
export async function prepararBaseDeDatos({ borrar = false } = {}) {
  await sequelize.sync({ force: borrar });

  const hayDatos = await Asignacion.count() > 0 || await HistorialAsignacion.count() > 0;
  if (!hayDatos) {
    await Asignacion.bulkCreate(datos.asignaciones, { ignoreDuplicates: true });
  }
}
