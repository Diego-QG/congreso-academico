import { apiRequest } from '../../shared/api';
import { getAccessToken } from '../../shared/cuentaServicio';

// HU-2 · Configuración de la edición. Todo se lee y se guarda en el backend.
// Las lecturas son públicas (las usa también la página de inicio); si hay sesión,
// igual se envía el token. Las escrituras son solo del comité.
function pedir(ruta, opciones = {}) {
  return apiRequest(ruta, { ...opciones, token: getAccessToken() });
}

// ---- Edición ----

// { id, nombre, anio, sede, descripcion, estado, cronograma, ejes, tipos, criterios }
export function obtenerEdicion() {
  return pedir('/edicion');
}

export async function actualizarEdicion(datos) {
  const { edicion } = await pedir('/edicion', { method: 'PUT', body: datos });
  return edicion;
}

export async function avanzarEstado() {
  const { edicion } = await pedir('/edicion/estado', { method: 'PUT' });
  return edicion;
}

// ---- Fechas límite ----

export async function obtenerFechas() {
  const { cronograma } = await pedir('/edicion/fechas');
  return cronograma;
}

export async function actualizarFechas(cronograma) {
  const respuesta = await pedir('/edicion/fechas', { method: 'PUT', body: cronograma });
  return respuesta.cronograma;
}

// ---- Catálogos: 'ejes' | 'tipos' | 'criterios' ----

export async function listar(catalogo) {
  const { items } = await pedir(`/edicion/${catalogo}`);
  return items;
}

export async function crear(catalogo, datos) {
  const { item } = await pedir(`/edicion/${catalogo}`, { method: 'POST', body: datos });
  return item;
}

export async function actualizar(catalogo, id, datos) {
  const { item } = await pedir(`/edicion/${catalogo}/${id}`, { method: 'PUT', body: datos });
  return item;
}

export function eliminar(catalogo, id) {
  return pedir(`/edicion/${catalogo}/${id}`, { method: 'DELETE' });
}

// ---- Datos de otras historias para los resúmenes ----

export function obtenerTrabajos() {
  return pedir('/trabajos');
}

export function obtenerRevisores() {
  return pedir('/revisores');
}

// Mensaje claro para los errores de permisos; el resto viene del backend.
// apiRequest no expone el estado HTTP; se reconoce la sesión vencida o sin
// permisos por el código de error del backend (middlewares auth/authorization).
const SIN_SESION = ['UNAUTHENTICATED', 'INVALID_TOKEN'];

export function mensajeDeError(error) {
  if (error.status === 401 || SIN_SESION.includes(error.code)) {
    return 'Su sesión venció o no ha iniciado sesión. Inicie sesión con una cuenta del comité.';
  }
  if (error.status === 403 || error.code === 'FORBIDDEN') {
    return 'Solo una cuenta del comité puede hacer este cambio.';
  }
  return error.message;
}
