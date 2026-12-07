import * as repositorio from '../repositories/sesiones.repository.js';
import * as trabajosRepositorio from '../repositories/trabajos.repository.js';
import { obtenerModelo as obtenerPrograma } from './programa.service.js';
import { DURACION_TRABAJO, aMinutos, capacidadDeSesion, seSolapan } from './sesiones.reglas.js';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}
const invalido = (message) => crearError(400, 'INVALID_DATA', message);
const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

// Forma del contrato de datos: "trabajos" es la lista de ids en orden de exposición.
function aSesionPublica(sesion) {
  const { items = [], createdAt, updatedAt, ...datos } = sesion.toJSON();
  return {
    ...datos,
    trabajos: [...items].sort((a, b) => a.posicion - b.posicion).map((i) => i.trabajoId)
  };
}

function validarId(id) {
  const numero = Number(id);
  if (!Number.isInteger(numero) || numero < 1) {
    throw crearError(404, 'SESSION_NOT_FOUND', 'No se encontró la sesión.');
  }
  return numero;
}

async function buscar(id) {
  const sesion = await repositorio.buscarPorId(validarId(id));
  if (!sesion) {
    throw crearError(404, 'SESSION_NOT_FOUND', 'No se encontró la sesión.');
  }
  return sesion;
}

// Mismas reglas que features/programa/validaciones.js del frontend: el servidor
// las repite porque no debe confiar solo en lo que envía el navegador.
async function validarSesion(datos, idActual = null) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw invalido('Los datos enviados no son válidos.');
  }

  const sesion = {
    nombre: texto(datos.nombre),
    eje: texto(datos.eje),
    fecha: texto(datos.fecha),
    horaInicio: texto(datos.horaInicio),
    horaFin: texto(datos.horaFin),
    sala: texto(datos.sala),
    moderador: texto(datos.moderador)
  };

  if (!sesion.nombre || !sesion.eje || !sesion.fecha || !sesion.sala || !sesion.moderador) {
    throw crearError(400, 'REQUIRED_FIELDS', 'Complete nombre, eje, fecha, sala y moderador.');
  }
  if (sesion.nombre.length > 80 || sesion.moderador.length > 120) {
    throw invalido('El nombre o el moderador son demasiado largos.');
  }

  const programa = await obtenerPrograma();
  if (!programa.dias.includes(sesion.fecha)) {
    throw invalido('La fecha debe ser uno de los días del congreso.');
  }
  if (!programa.salas.includes(sesion.sala)) {
    throw invalido('La sala no existe.');
  }
  if (!HORA.test(sesion.horaInicio) || !HORA.test(sesion.horaFin)) {
    throw invalido('Ingrese la hora de inicio y de fin en formato HH:MM.');
  }
  if (aMinutos(sesion.horaFin) <= aMinutos(sesion.horaInicio)) {
    throw invalido('La hora de fin debe ser posterior a la de inicio.');
  }
  if (capacidadDeSesion(sesion) < 1) {
    throw invalido(`La sesión debe durar al menos ${DURACION_TRABAJO} minutos (un trabajo).`);
  }

  // Dos sesiones no pueden usar la misma sala el mismo día con horarios cruzados
  const otras = await repositorio.listarHorarios();
  const choque = otras.find((otra) => seSolapan({ ...sesion, id: idActual }, otra));
  if (choque) {
    throw crearError(
      409,
      'ROOM_CONFLICT',
      `La sala ${sesion.sala} ya está ocupada por «${choque.nombre}» de ${choque.horaInicio} a ${choque.horaFin}.`
    );
  }

  return sesion;
}

export async function listar() {
  const sesiones = await repositorio.listar();
  return sesiones.map(aSesionPublica);
}

export async function obtener(id) {
  return aSesionPublica(await buscar(id));
}

export async function crear(datos) {
  const sesion = await validarSesion(datos);
  const creada = await repositorio.crear(sesion);
  if (!creada) throw new Error('No se pudo crear la sesión.');
  return obtener(creada.id);
}

export async function actualizar(id, datos) {
  const actual = await buscar(id);
  const cambios = await validarSesion(datos, actual.id);

  // Si se acorta el horario, no puede quedar con más trabajos de los que caben
  const capacidad = capacidadDeSesion(cambios);
  if (actual.items.length > capacidad) {
    throw crearError(
      409,
      'CAPACITY_EXCEEDED',
      `Con este horario solo caben ${capacidad} trabajos y la sesión ya tiene ${actual.items.length}. Quite trabajos antes de acortarla.`
    );
  }

  await repositorio.actualizar(actual.id, cambios);
  return obtener(actual.id);
}

// Sus trabajos vuelven a quedar sin sesión (las filas de sesion_trabajos se borran en cascada).
export async function eliminar(id) {
  const sesion = await buscar(id);
  await repositorio.eliminar(sesion.id);
  return aSesionPublica(sesion);
}

// Reemplaza la lista de trabajos de la sesión. El orden del arreglo es el
// orden de exposición (posición 0, 1, 2…).
export async function asignarTrabajos(id, datos) {
  const sesion = await buscar(id);
  const trabajos = datos?.trabajos;

  if (!Array.isArray(trabajos) || trabajos.some((t) => typeof t !== 'string')) {
    throw invalido('Envíe "trabajos" como una lista de ids de trabajos.');
  }
  if (new Set(trabajos).size !== trabajos.length) {
    throw invalido('Un trabajo no puede repetirse en la sesión.');
  }

  const capacidad = capacidadDeSesion(sesion);
  if (trabajos.length > capacidad) {
    throw crearError(409, 'CAPACITY_EXCEEDED', `La sesión solo admite ${capacidad} trabajos.`);
  }

  if (trabajos.length > 0) {
    // Solo trabajos con dictamen de aceptación publicado (HU-5)
    const aceptados = new Set((await trabajosRepositorio.listarAceptados(trabajos)).map((t) => t.id));
    const noAceptado = trabajos.find((t) => !aceptados.has(t));
    if (noAceptado) {
      throw crearError(409, 'WORK_NOT_ACCEPTED', `El trabajo ${noAceptado} no tiene dictamen de aceptación.`);
    }

    // Un trabajo está en una sola sesión
    const enOtra = (await repositorio.buscarUbicaciones(trabajos)).find((u) => u.sesionId !== sesion.id);
    if (enOtra) {
      throw crearError(
        409,
        'WORK_IN_OTHER_SESSION',
        `El trabajo ${enOtra.trabajoId} ya está en la sesión «${enOtra.Sesion.nombre}».`
      );
    }
  }

  await repositorio.reemplazarTrabajos(sesion.id, trabajos);
  return obtener(sesion.id);
}
