import sequelize from '../config/database.js';
import Edicion from '../models/edicion.js';
import EjeTematico from '../models/ejeTematico.js';
import TipoTrabajo from '../models/tipoTrabajo.js';
import CriterioEvaluacion from '../models/criterioEvaluacion.js';
import { cargarEdicion } from '../config/preparar.js';

async function migrar() {
  try {
    await sequelize.authenticate();

    await Edicion.sync();
    await EjeTematico.sync();
    await TipoTrabajo.sync();
    await CriterioEvaluacion.sync();

    // Datos iniciales (solo si la tabla de ediciones está vacía)
    // Mismos datos que carga preparar.js al arrancar el servidor.
    await cargarEdicion();

    console.log('Migración de edición completada.');
  } catch (error) {
    console.error('Error en la migración de edición:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

migrar();