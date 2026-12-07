import { apiRequest } from '../../shared/api';
import { getAccessToken } from '../../shared/cuentaServicio';

function pedir(ruta, opciones = {}) {
  const token = getAccessToken();
  if (!token) {
    return Promise.reject(new Error('Inicie sesión con una cuenta de comité para gestionar las asignaciones.'));
  }
  return apiRequest(`/asignaciones${ruta}`, { ...opciones, token });
}

// Trabajos y revisores también salen del API: la pantalla no guarda listas propias.
export async function cargarAsignaciones() {
  const [asignaciones, historial, trabajos, revisores] = await Promise.all([
    pedir(''),
    pedir('/historial'),
    apiRequest('/trabajos'),
    apiRequest('/revisores')
  ]);
  return { asignaciones, historial, trabajos, revisores };
}

export const crearAsignaciones = (datos) => pedir('', { method: 'POST', body: datos });

export const reasignarRevision = (id, datos) => pedir(`/${id}/reasignar`, { method: 'PUT', body: datos });

export const retirarRevisor = (id, motivo) => pedir(`/${id}`, { method: 'DELETE', body: { motivo } });
