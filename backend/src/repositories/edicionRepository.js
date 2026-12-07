import Edicion from '../models/edicion.js';
import EjeTematico from '../models/ejeTematico.js';
import TipoTrabajo from '../models/tipoTrabajo.js';
import CriterioEvaluacion from '../models/criterioEvaluacion.js';

export async function obtenerOCrearEdicion(valoresIniciales) {
  const existente = await Edicion.findOne({ order: [['id', 'ASC']] });
  if (existente) return existente;
  return Edicion.create(valoresIniciales);
}

function crudPorEdicion(Modelo) {
  return {
    listar: (edicionId) =>
      Modelo.findAll({ where: { edicionId }, order: [['id', 'ASC']] }),
    buscar: (id, edicionId) =>
      Modelo.findOne({ where: { id, edicionId } }),
    crear: (datos) => Modelo.create(datos),
    contar: (edicionId, where = {}) =>
      Modelo.count({ where: { edicionId, ...where } })
  };
}

export const ejes = crudPorEdicion(EjeTematico);
export const tipos = crudPorEdicion(TipoTrabajo);
export const criterios = crudPorEdicion(CriterioEvaluacion);