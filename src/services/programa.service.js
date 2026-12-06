import * as repositorio from '../repositories/programa.repository.js';
import * as sesionesRepositorio from '../repositories/sesiones.repository.js';
import { conflictosDeSala } from './sesiones.reglas.js';

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

// Fecha de hoy en Lima (AAAA-MM-DD). Vercel corre en UTC.
function hoyEnLima() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
}

function aProgramaPublico(programa) {
  const { createdAt, updatedAt, ...datos } = programa.toJSON();
  return datos;
}

export async function obtenerModelo() {
  const programa = await repositorio.obtener();
  if (!programa) {
    throw crearError(500, 'PROGRAM_NOT_FOUND', 'El programa no está configurado.');
  }
  return programa;
}

export async function obtener() {
  return aProgramaPublico(await obtenerModelo());
}

// Publica o retira el programa. Solo se publica si hay sesiones y ninguna
// comparte sala, día y horario con otra.
export async function cambiarPublicacion(datos) {
  if (typeof datos?.publicado !== 'boolean') {
    throw crearError(400, 'INVALID_DATA', 'Indique si el programa se publica (true) o se retira (false).');
  }

  const programa = await obtenerModelo();

  if (datos.publicado) {
    const sesiones = await sesionesRepositorio.listarHorarios();
    if (sesiones.length === 0) {
      throw crearError(409, 'NO_SESSIONS', 'Cree al menos una sesión para publicar el programa.');
    }
    if (conflictosDeSala(sesiones).length > 0) {
      throw crearError(409, 'ROOM_CONFLICT', 'Resuelva los solapamientos de sala para publicar.');
    }
  }

  await repositorio.actualizar({
    publicado: datos.publicado,
    fechaPublicacion: datos.publicado ? hoyEnLima() : programa.fechaPublicacion
  });

  return obtener();
}
