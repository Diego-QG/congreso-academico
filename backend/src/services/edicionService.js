import datosEdicion from '../data/datos-edicion.json' with { type: 'json' };
import * as repo from '../repositories/edicionRepository.js';
import * as trabajosRepo from '../repositories/trabajos.repository.js';
import Revision from '../models/revision.js';

// Se usa solo si la tabla de ediciones está vacía (la misma edición que carga preparar.js).
const EDICION_POR_DEFECTO = datosEdicion.edicion;

const SIGUIENTE_ESTADO = {
  'En preparación': 'Recepción abierta',
  'Recepción abierta': 'En revisión',
  'En revisión': 'Resultados publicados'
};

const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function exigirObjeto(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw crearError(400, 'INVALID_DATA', 'Los datos enviados no son válidos.');
  }
}

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function fechaValida(valor) {
  return REGEX_FECHA.test(valor) && !Number.isNaN(new Date(valor).getTime());
}

/* ---------- Serializadores ---------- */

function serializarEdicion(e) {
  return {
    id: e.id,
    nombre: e.nombre,
    anio: e.anio,
    sede: e.sede,
    descripcion: e.descripcion || '',
    estado: e.estado,
    cronograma: {
      recepcion: { fecha: e.fechaRecepcion, hora: e.horaRecepcion },
      revision: { fecha: e.fechaRevision, hora: e.horaRevision },
      resultados: { fecha: e.fechaResultados, hora: e.horaResultados }
    }
  };
}

export async function obtenerEdicionActual() {
  return repo.obtenerOCrearEdicion(EDICION_POR_DEFECTO);
}

async function ejesConConteo(listaEjes, edicionId) {
  return Promise.all(listaEjes.map(async (eje) => ({
    ...eje.toJSON(),
    trabajos: await trabajosRepo.contarPorEje(edicionId, eje.nombre)
  })));
}

/* ---------- Edición ---------- */

export async function obtenerEdicionCompleta() {
  const edicion = await obtenerEdicionActual();
  const [listaEjes, listaTipos, listaCriterios] = await Promise.all([
    repo.ejes.listar(edicion.id),
    repo.tipos.listar(edicion.id),
    repo.criterios.listar(edicion.id)
  ]);

  return {
    ...serializarEdicion(edicion),
    ejes: await ejesConConteo(listaEjes, edicion.id),
    tipos: listaTipos,
    criterios: listaCriterios
  };
}

export async function actualizarEdicion(datos) {
  exigirObjeto(datos);
  const nombre = texto(datos.nombre);
  const anio = texto(datos.anio);
  const sede = texto(datos.sede);
  const descripcion = texto(datos.descripcion);

  if (!nombre || !sede) {
    throw crearError(400, 'REQUIRED_FIELDS', 'Complete el nombre y la sede.');
  }
  if (!/^\d{4}$/.test(anio)) {
    throw crearError(400, 'INVALID_YEAR', 'El año no es válido.');
  }

  const edicion = await obtenerEdicionActual();
  await edicion.update({ nombre, anio, sede, descripcion });
  return serializarEdicion(edicion);
}

export async function avanzarEstado() {
  const edicion = await obtenerEdicionActual();
  const siguiente = SIGUIENTE_ESTADO[edicion.estado];

  if (!siguiente) {
    throw crearError(409, 'STATE_FINAL', 'La edición ya tiene los resultados publicados.');
  }

  if (edicion.estado === 'En preparación') {
    const [nEjes, nTipos, nCriterios] = await Promise.all([
      repo.ejes.contar(edicion.id),
      repo.tipos.contar(edicion.id, { admite: true }),
      repo.criterios.contar(edicion.id)
    ]);
    if (!nEjes || !nTipos || !nCriterios) {
      throw crearError(
        409,
        'EDITION_INCOMPLETE',
        'Defina al menos un eje, un tipo de trabajo admitido y un criterio antes de abrir la recepción.'
      );
    }
  }

  await edicion.update({ estado: siguiente });
  return serializarEdicion(edicion);
}

/* ---------- Fechas límite ---------- */

export async function obtenerFechas() {
  const edicion = await obtenerEdicionActual();
  return serializarEdicion(edicion).cronograma;
}

export async function actualizarFechas(datos) {
  exigirObjeto(datos);
  const etapas = ['recepcion', 'revision', 'resultados'];

  for (const etapa of etapas) {
    const { fecha, hora } = datos[etapa] || {};
    if (!fechaValida(fecha) || !REGEX_HORA.test(hora || '')) {
      throw crearError(400, 'INVALID_DATE', `La fecha u hora de "${etapa}" no es válida.`);
    }
  }

  const momento = (e) => new Date(`${datos[e].fecha}T${datos[e].hora}:00`).getTime();
  if (!(momento('recepcion') < momento('revision')
    && momento('revision') < momento('resultados'))) {
    throw crearError(
      400,
      'INVALID_ORDER',
      'Las fechas deben seguir el orden: recepción, revisión y resultados.'
    );
  }

  const edicion = await obtenerEdicionActual();
  await edicion.update({
    fechaRecepcion: datos.recepcion.fecha, horaRecepcion: datos.recepcion.hora,
    fechaRevision: datos.revision.fecha, horaRevision: datos.revision.hora,
    fechaResultados: datos.resultados.fecha, horaResultados: datos.resultados.hora
  });
  return serializarEdicion(edicion).cronograma;
}

/* ---------- Catálogos: ejes, tipos, criterios ---------- */

const ENTIDADES = {
  ejes: {
    repo: repo.ejes,
    etiqueta: 'eje temático',
    limpiar(d) {
      const nombre = texto(d.nombre);
      if (!nombre) throw crearError(400, 'REQUIRED_FIELDS', 'Ingrese el nombre del eje.');
      return { nombre, descripcion: texto(d.descripcion), responsable: texto(d.responsable) };
    }
  },
  tipos: {
    repo: repo.tipos,
    etiqueta: 'tipo de trabajo',
    limpiar(d) {
      const nombre = texto(d.nombre);
      if (!nombre) throw crearError(400, 'REQUIRED_FIELDS', 'Ingrese el nombre del tipo.');
      const admite = d.admite === true;
      const maximo = Number(d.maximo ?? 0);
      if (!Number.isInteger(maximo) || maximo < 0) {
        throw crearError(400, 'INVALID_MAX', 'El máximo debe ser un entero mayor o igual a 0.');
      }
      if (admite && maximo < 1) {
        throw crearError(400, 'INVALID_MAX', 'Un tipo admitido debe tener un máximo de al menos 1.');
      }
      return {
        nombre,
        extension: texto(d.extension),
        formato: texto(d.formato),
        admite,
        maximo: admite ? maximo : 0
      };
    }
  },
  criterios: {
    repo: repo.criterios,
    etiqueta: 'criterio',
    limpiar(d) {
      const nombre = texto(d.nombre);
      const peso = Number(d.peso);
      if (!nombre) throw crearError(400, 'REQUIRED_FIELDS', 'Ingrese el nombre del criterio.');
      if (!Number.isInteger(peso) || peso < 1 || peso > 100) {
        throw crearError(400, 'INVALID_WEIGHT', 'El peso debe ser un entero entre 1 y 100.');
      }
      return { nombre, descripcion: texto(d.descripcion), peso };
    }
  }
};

function entidad(clave) {
  return ENTIDADES[clave];
}

async function exigirCriteriosEditables(clave, edicion) {
  if (clave === 'criterios'
    && ['En revisión', 'Resultados publicados'].includes(edicion.estado)) {
    throw crearError(
      409,
      'CRITERIA_LOCKED',
      'Los criterios no se pueden modificar una vez iniciada la revisión.'
    );
  }
  // Las revisiones guardan sus puntajes por id de criterio: si ya existen,
  // crear, cambiar o borrar un criterio dejaría puntajes desalineados.
  if (clave === 'criterios' && (await Revision.count()) > 0) {
    throw crearError(
      409,
      'CRITERIA_LOCKED',
      'Los criterios no se pueden modificar porque ya hay revisiones registradas.'
    );
  }
}

export async function listarCatalogo(clave) {
  const edicion = await obtenerEdicionActual();
  const lista = await entidad(clave).repo.listar(edicion.id);
  return clave === 'ejes'
    ? ejesConConteo(lista, edicion.id)
    : lista;
}

export async function crearEnCatalogo(clave, datos) {
  exigirObjeto(datos);
  const e = entidad(clave);
  const edicion = await obtenerEdicionActual();
  await exigirCriteriosEditables(clave, edicion);
  return e.repo.crear({ ...e.limpiar(datos), edicionId: edicion.id });
}

export async function actualizarEnCatalogo(clave, id, datos) {
  exigirObjeto(datos);
  const e = entidad(clave);
  const edicion = await obtenerEdicionActual();
  await exigirCriteriosEditables(clave, edicion);

  const registro = await e.repo.buscar(id, edicion.id);
  if (!registro) {
    throw crearError(404, 'NOT_FOUND', `No se encontró el ${e.etiqueta}.`);
  }
  await registro.update(e.limpiar(datos));
  return registro;
}

export async function eliminarDeCatalogo(clave, id) {
  const e = entidad(clave);
  const edicion = await obtenerEdicionActual();
  await exigirCriteriosEditables(clave, edicion);

  const registro = await e.repo.buscar(id, edicion.id);
  if (!registro) {
    throw crearError(404, 'NOT_FOUND', `No se encontró el ${e.etiqueta}.`);
  }
  // Un eje o un tipo que ya usan trabajos no se puede borrar: quedarían huérfanos.
  const contar = { ejes: trabajosRepo.contarPorEje, tipos: trabajosRepo.contarPorTipo }[clave];
  if (contar && (await contar(edicion.id, registro.nombre)) > 0) {
    throw crearError(409, 'IN_USE', `No se puede eliminar el ${e.etiqueta}: hay trabajos registrados con él.`);
  }
  await registro.destroy();
  return { mensaje: 'Eliminado correctamente.' };
}