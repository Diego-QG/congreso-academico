import { apiRequest } from '../../shared/api';
import { getAccessToken, getCurrentParticipant } from '../../shared/cuentaServicio';

// HU-5: todo se lee del backend. El Provider llama a cargarDatosRevision() y guarda
// lo que llega en esta caché; las pantallas la consultan con las funciones de abajo
// (solo después de que el Provider terminó de cargar).
let datos = {
  criterios: [],
  trabajos: [],
  revisores: [],
  revisiones: [],
  revisorActual: null,
};

function pedir(ruta, opciones = {}) {
  return apiRequest(ruta, { ...opciones, token: getAccessToken() });
}

// El revisor enlazado a la cuenta con sesión (404 si la cuenta no es de un revisor).
async function cargarRevisorActual() {
  try {
    return await pedir('/revisores/yo');
  } catch (error) {
    if (error.status === 404 || error.code === 'NOT_A_REVIEWER') return null;
    throw error;
  }
}

// Trae en paralelo todo lo que usan la bandeja, la evaluación y el consolidado.
// Sin sesión no se pide nada: esas pantallas son del revisor y del comité.
export async function cargarDatosRevision() {
  const rol = getCurrentParticipant()?.rolParticipacion;
  const esComite = rol === 'comite';
  const esRevisor = rol === 'revisor' || rol === 'ambos';
  // Sin sesión, o con una cuenta que no es de comité ni de revisor (autor), estas
  // pantallas no aplican y el API respondería 401/403: no se pide nada.
  if (!getAccessToken() || (!esComite && !esRevisor)) {
    datos = { criterios: [], trabajos: [], revisores: [], revisiones: [], revisorActual: null, cierreRevision: '' };
    return { revisiones: [], dictamenes: [] };
  }
  const [revisiones, dictamenes, criterios, trabajos, revisores, revisorActual, fechas] = await Promise.all([
    pedir('/revisiones'),
    esComite ? pedir('/dictamenes') : [],
    pedir('/edicion/criterios'),
    pedir('/trabajos'),
    pedir('/revisores'),
    esRevisor ? cargarRevisorActual() : null,
    pedir('/edicion/fechas'),
  ]);
  datos = {
    criterios: criterios.items ?? criterios, trabajos, revisores, revisiones, revisorActual,
    cierreRevision: fechas.cronograma.revision.fecha,
  };
  return { revisiones, dictamenes };
}

// Mantiene la caché al día cuando el Provider guarda una revisión.
export function actualizarRevisionEnCache(revision) {
  const existe = datos.revisiones.some((r) => r.id === revision.id);
  datos.revisiones = existe
    ? datos.revisiones.map((r) => (r.id === revision.id ? { ...r, ...revision } : r))
    : [...datos.revisiones, revision];
}

export function obtenerCriterios() {
  return datos.criterios;
}

export function obtenerTrabajo(trabajoId) {
  return datos.trabajos.find((t) => t.id === trabajoId);
}

export function obtenerRevisor(revisorId) {
  return datos.revisores.find((r) => r.id === revisorId);
}

// Revisor de la cuenta con sesión, o null.
export function obtenerRevisorActual() {
  return datos.revisorActual;
}

// Cada revisión trae su asignación (HU-4): id, fecha límite y estado.
function aAsignacion(revision) {
  return {
    id: revision.asignacionId,
    trabajoId: revision.trabajoId,
    revisorId: revision.revisorId,
    fecha: revision.asignacion?.fecha ?? null,
    estado: revision.asignacion?.estado ?? (revision.estado === 'enviada' ? 'entregada' : 'pendiente'),
  };
}

export function obtenerAsignacion(asignacionId) {
  const revision = datos.revisiones.find((r) => r.asignacionId === asignacionId);
  return revision ? aAsignacion(revision) : undefined;
}

export function obtenerAsignacionesDeRevisor(revisorId) {
  return datos.revisiones.filter((r) => r.revisorId === revisorId).map(aAsignacion);
}

export function obtenerAsignacionesDeTrabajo(trabajoId) {
  return datos.revisiones.filter((r) => r.trabajoId === trabajoId).map(aAsignacion);
}

// Borrador -> PUT /revisiones/:id · Enviada -> POST /revisiones/:id/enviar
export function guardarRevisionEnApi(revision) {
  const cuerpo = {
    puntajes: revision.puntajes,
    comentarioAutor: revision.comentarioAutor,
    observacionComite: revision.observacionComite,
    recomendacion: revision.recomendacion,
  };
  if (revision.estado === 'enviada') {
    return pedir('/revisiones/' + revision.id + '/enviar', { method: 'POST', body: cuerpo });
  }
  return pedir('/revisiones/' + revision.id, { method: 'PUT', body: cuerpo });
}

// PUT /revisiones/trabajo/:trabajoId/dictamen (solo comité). Al publicarlo, el
// backend también cambia el estado del trabajo a Aceptado o Rechazado.
export function guardarDictamenEnApi(dictamen) {
  return pedir('/revisiones/trabajo/' + dictamen.trabajoId + '/dictamen', {
    method: 'PUT',
    body: {
      decision: dictamen.decision,
      retroalimentacion: dictamen.retroalimentacion,
      publicar: dictamen.estado === 'publicado',
    },
  });
}

// Cierre de la etapa de revisión configurado por el comité (HU-2).
export function obtenerCierreRevision() {
  return datos.cierreRevision;
}
