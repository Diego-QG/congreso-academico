import { apiRequest } from '../../shared/api';
import { getAccessToken } from '../../shared/cuentaServicio';
import { establecerConfiguracionEdicion } from './constantes';

function pedir(ruta, opciones = {}) {
  const token = getAccessToken();
  if (!token) {
    return Promise.reject(new Error('Inicie sesión con una cuenta de comité para gestionar las asignaciones.'));
  }
  return apiRequest(`/asignaciones${ruta}`, { ...opciones, token });
}

// Trabajos, revisores y la configuración de la edición (ejes, tipos y cierre de la
// revisión, HU-2) también salen del API: la pantalla no guarda listas propias.
export async function cargarAsignaciones() {
  const [asignaciones, historial, trabajos, revisores, ejes, tipos, fechas] = await Promise.all([
    pedir(''),
    pedir('/historial'),
    apiRequest('/trabajos'),
    apiRequest('/revisores'),
    apiRequest('/edicion/ejes'),
    apiRequest('/edicion/tipos'),
    apiRequest('/edicion/fechas')
  ]);
  establecerConfiguracionEdicion({
    cierre: fechas.cronograma.revision.fecha,
    ejes: ejes.items.map((e) => e.nombre),
    tipos: tipos.items.map((t) => t.nombre)
  });
  return { asignaciones, historial, trabajos, revisores };
}

export const crearAsignaciones = (datos) => pedir('', { method: 'POST', body: datos });

export const reasignarRevision = (id, datos) => pedir(`/${id}/reasignar`, { method: 'PUT', body: datos });

export const retirarRevisor = (id, motivo) => pedir(`/${id}`, { method: 'DELETE', body: { motivo } });
