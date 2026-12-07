import seed from '../../data/seed.json';
import { apiRequest } from '../../shared/api';
import { getAccessToken } from '../../shared/cuentaServicio';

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


// Revisiones y dictámenes: ahora se leen y se guardan en el backend (HU-5).
// El token se manda para cuando las rutas pidan sesión.
function pedir(ruta, opciones = {}) {
  return apiRequest(ruta, { ...opciones, token: getAccessToken() });
}

export function cargarRevisiones() {
  return pedir('/revisiones');
}

export function cargarDictamenes() {
  return pedir('/dictamenes');
}

// Borrador -> PUT /revisiones/:id · Enviada -> POST /revisiones/:id/enviar
export function guardarRevisionEnApi(revision) {
  const datos = {
    puntajes: revision.puntajes,
    comentarioAutor: revision.comentarioAutor,
    observacionComite: revision.observacionComite,
    recomendacion: revision.recomendacion,
  };
  if (revision.estado === 'enviada') {
    return pedir('/revisiones/' + revision.id + '/enviar', { method: 'POST', body: datos });
  }
  return pedir('/revisiones/' + revision.id, { method: 'PUT', body: datos });
}

// PUT /revisiones/trabajo/:trabajoId/dictamen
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
