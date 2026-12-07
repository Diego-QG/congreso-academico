import seed from '../../data/seed.json';

const CLAVE_REVISIONES = 'congreso.revisiones';
const CLAVE_DICTAMENES = 'congreso.dictamenes';

// Temporal: se leerá de la sesión cuando el backend relacione cada cuenta con su revisor.
export const REVISOR_ACTUAL = 'R5';


export function obtenerCriterios() {
  return seed.edicion.criterios;
}

export function obtenerTrabajo(trabajoId) {
  return seed.trabajos.find((t) => t.id === trabajoId);
}

export function obtenerAsignacion(asignacionId) {
  return seed.asignaciones.find((a) => a.id === asignacionId);
}

export function obtenerAsignacionesDeRevisor(revisorId) {
  return seed.asignaciones.filter((a) => a.revisorId === revisorId);
}

export function obtenerAsignacionesDeTrabajo(trabajoId) {
  return seed.asignaciones.filter((a) => a.trabajoId === trabajoId);
}

export function obtenerRevisor(revisorId) {
  return seed.revisores.find((r) => r.id === revisorId);
}


function leer(clave, valorInicial) {
  try {
    const guardado = localStorage.getItem(clave);
    if (guardado) return JSON.parse(guardado);
  } catch {
    // Sin acceso al almacenamiento (modo privado) o dato dañado: se usan los datos iniciales.
  }
  return valorInicial;
}

function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Si no se puede guardar, los cambios siguen en memoria hasta recargar la página.
  }
}

export function obtenerRevisiones() {
  return leer(CLAVE_REVISIONES, seed.revisiones);
}

export function guardarRevisiones(revisiones) {
  guardar(CLAVE_REVISIONES, revisiones);
}

export function obtenerDictamenes() {
  return leer(CLAVE_DICTAMENES, seed.dictamenes);
}

export function guardarDictamenes(dictamenes) {
  guardar(CLAVE_DICTAMENES, dictamenes);
}