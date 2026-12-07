import { apiRequest } from '../../shared/api';
import { getAccessToken } from '../../shared/cuentaServicio';

// HU-3 · Envío de trabajos. Todas las operaciones del autor van con el token de la sesión.
function comoAutor(opciones = {}) {
  return { ...opciones, token: getAccessToken() };
}

// ---- Trabajos del autor ----

// { trabajos: [...], recepcion: { abierta, fechaLimite, horaLimite } }
export function obtenerMisTrabajos() {
  return apiRequest('/trabajos/mis-trabajos', comoAutor());
}

export function obtenerMiTrabajo(id) {
  return apiRequest(`/trabajos/mis-trabajos/${encodeURIComponent(id)}`, comoAutor());
}

export async function crearTrabajo(datos) {
  const respuesta = await apiRequest('/trabajos', comoAutor({ method: 'POST', body: datos }));
  return respuesta.trabajo;
}

export async function actualizarTrabajo(id, datos) {
  const respuesta = await apiRequest(
    `/trabajos/${encodeURIComponent(id)}`,
    comoAutor({ method: 'PATCH', body: datos })
  );
  return respuesta.trabajo;
}

export async function enviarTrabajo(id) {
  const respuesta = await apiRequest(
    `/trabajos/${encodeURIComponent(id)}/enviar`,
    comoAutor({ method: 'POST' })
  );
  return respuesta.trabajo;
}

// DELETE responde 204 sin cuerpo: apiRequest lo trataría como error, por eso se llama a fetch aparte.
export async function retirarTrabajo(id) {
  const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3005').replace(/\/+$/, '');
  let respuesta;
  try {
    respuesta = await fetch(`${base}/trabajos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json', Authorization: `Bearer ${getAccessToken()}` },
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Inténtelo nuevamente.');
  }
  if (!respuesta.ok) {
    const data = await respuesta.json().catch(() => null);
    const error = new Error(data?.error || 'No se pudo retirar el trabajo.');
    error.code = data?.code;
    throw error;
  }
}

// ---- Configuración de la edición ----

export async function obtenerEjes() {
  const { items } = await apiRequest('/edicion/ejes', comoAutor());
  return items;
}

// Solo los tipos que la edición admite.
export async function obtenerTipos() {
  const { items } = await apiRequest('/edicion/tipos', comoAutor());
  return items.filter((tipo) => tipo.admite !== false);
}

export async function obtenerCriterios() {
  const { items } = await apiRequest('/edicion/criterios', comoAutor());
  return items;
}

// { estado, cronograma: { recepcion: {fecha, hora}, revision: {...}, resultados: {...} }, ... }
export function obtenerEdicion() {
  return apiRequest('/edicion', comoAutor());
}

// La recepción está abierta si la edición lo indica y el plazo no venció (misma regla que el backend).
export function recepcionAbierta(edicion, ahora = Date.now()) {
  const limite = instanteLimite(edicion?.cronograma?.recepcion);
  return edicion?.estado === 'Recepción abierta' && Boolean(limite) && ahora <= limite.getTime();
}

// Dictamen del comité (HU-5). 404 = todavía no hay dictamen. Solo se muestra si está publicado.
export async function obtenerDictamenPublicado(trabajoId) {
  try {
    const dictamen = await apiRequest(
      `/revisiones/trabajo/${encodeURIComponent(trabajoId)}/dictamen`,
      comoAutor()
    );
    return dictamen?.estado === 'publicado' ? dictamen : null;
  } catch (error) {
    if (error.code === 'NOT_FOUND') return null;
    throw error;
  }
}

// ---- Conversión entre el API y los formularios ----

// API { nombre, email, inst } -> pantalla { nombre, correo, institucion }
export function coautorDesdeApi(coautor) {
  return {
    nombre: coautor?.nombre || '',
    correo: (coautor?.email || coautor?.correo || '').toLowerCase(),
    institucion: coautor?.inst || coautor?.institucion || '',
  };
}

// pantalla -> cuerpo que acepta el API
export function coautorParaApi(coautor) {
  return { nombre: coautor.nombre, email: coautor.correo, institucion: coautor.institucion };
}

// Autor principal + coautores, con el formato de pantalla.
export function autoresDeTrabajo(trabajo) {
  return [
    trabajo?.autor ? coautorDesdeApi(trabajo.autor) : null,
    ...(Array.isArray(trabajo?.coautores) ? trabajo.coautores.map(coautorDesdeApi) : []),
  ].filter((autor) => autor && autor.nombre);
}

// Correo del autor de correspondencia (por defecto, el autor principal).
export function correoCorrespondencia(trabajo) {
  return (trabajo?.autorCorrespondencia || trabajo?.autor?.email || '').toLowerCase();
}

// ---- Fechas ----

// Instante de cierre de una etapa del cronograma (hora de Lima).
export function instanteLimite(etapa) {
  if (!etapa?.fecha) return null;
  const valor = new Date(`${etapa.fecha}T${etapa.hora || '23:59'}:00-05:00`);
  return Number.isNaN(valor.getTime()) ? null : valor;
}

// '2026-12-20' -> '20/12/2026'
export function fechaCorta(fecha) {
  if (!fecha) return '';
  const [anio, mes, dia] = String(fecha).slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
}

// Fecha y hora legibles de un timestamp ISO del API.
export function fechaLegible(fecha, incluirHora = false) {
  if (!fecha) return '';
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return '';
  const opciones = incluirHora
    ? { dateStyle: 'short', timeStyle: 'short' }
    : { dateStyle: 'short' };
  return new Intl.DateTimeFormat('es-PE', opciones).format(valor);
}

// 'Faltan 12 días · 04:11 h' hasta el límite indicado (null si ya pasó).
export function cuentaRegresiva(etapa, separador = '·', ahora = Date.now()) {
  const limite = instanteLimite(etapa);
  if (!limite) return null;
  const restante = limite.getTime() - ahora;
  if (restante <= 0) return null;
  const minutos = Math.floor(restante / 60000);
  const dias = Math.floor(minutos / 1440);
  const horas = Math.floor((minutos % 1440) / 60);
  const mins = minutos % 60;
  const hh = String(horas).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  return `${dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`} ${separador} ${hh}:${mm} h`;
}

// Días completos hasta una fecha del cronograma (para la etapa de revisión).
export function diasRestantes(etapa, ahora = Date.now()) {
  const limite = instanteLimite(etapa);
  if (!limite) return null;
  return Math.max(0, Math.ceil((limite.getTime() - ahora) / 86400000));
}
