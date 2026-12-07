import * as trabajosRepositorio from '../repositories/trabajos.repository.js';
import * as usuariosRepositorio from '../repositories/usuarios.repository.js';
import { obtenerEdicionActual } from './edicionService.js';
import {
  datosTrabajoPublicos,
  estadoVisible,
  normalizarDatosTrabajo,
  normalizarEstadoFiltro,
  recepcionVigente,
  validarTrabajoCompleto
} from './trabajos.reglas.js';

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function resumenRecepcion(edicion) {
  return {
    abierta: recepcionVigente(edicion),
    fechaLimite: edicion.fechaRecepcion,
    horaLimite: edicion.horaRecepcion
  };
}

function datosEditables(trabajo) {
  return {
    titulo: trabajo.titulo,
    resumen: trabajo.resumen,
    eje: trabajo.eje,
    tipo: trabajo.tipo,
    palabrasClave: trabajo.palabrasClave,
    documentoUrl: trabajo.documentoUrl,
    coautores: trabajo.coautores,
    autorCorrespondencia: trabajo.autorCorrespondencia
  };
}

function serializarTrabajo(trabajo, edicion) {
  const datos = trabajo.toJSON();
  delete datos.autorUsuarioId;
  delete datos.edicionId;
  delete datos.dictamen;
  datos.estado = estadoVisible(trabajo, edicion);
  return datos;
}

async function exigirRecepcionAbierta() {
  const edicion = await obtenerEdicionActual();
  if (!recepcionVigente(edicion)) {
    throw crearError(
      409,
      'RECEPCION_CERRADA',
      `La recepción está cerrada. Fecha límite: ${edicion.fechaRecepcion || 'no definida'} ${edicion.horaRecepcion || ''}`.trim()
    );
  }
  return edicion;
}

async function exigirAutor(usuarioId) {
  const usuario = await usuariosRepositorio.buscarPorId(usuarioId);
  if (!usuario || !['autor', 'ambos'].includes(usuario.rolParticipacion)) {
    throw crearError(403, 'FORBIDDEN', 'Solo una cuenta con rol de autor puede enviar trabajos.');
  }
  return usuario;
}

async function buscarTrabajoPropio(id, usuarioId) {
  const trabajo = await trabajosRepositorio.buscarMio(id, usuarioId);
  if (!trabajo) {
    throw crearError(404, 'WORK_NOT_FOUND', 'No se encontró el trabajo.');
  }
  return trabajo;
}

async function validarCatalogo(datos, edicionId) {
  if (!await trabajosRepositorio.buscarEje(edicionId, datos.eje)) {
    throw crearError(400, 'INVALID_AXIS', 'Seleccione un eje temático válido para esta edición.');
  }
  if (!await trabajosRepositorio.buscarTipoAdmitido(edicionId, datos.tipo)) {
    throw crearError(400, 'INVALID_TYPE', 'Seleccione un tipo de trabajo admitido para esta edición.');
  }
}

export async function listar() {
  const trabajos = await trabajosRepositorio.listar();
  return trabajos.map(datosTrabajoPublicos);
}

// Los únicos trabajos que pueden entrar al programa (HU-6).
export async function listarAceptados() {
  const trabajos = await trabajosRepositorio.listarAceptados();
  return trabajos.map(datosTrabajoPublicos);
}

export async function obtener(id) {
  const trabajo = await trabajosRepositorio.buscarPorId(id);
  if (!trabajo || trabajo.estado === 'Borrador') {
    throw crearError(404, 'WORK_NOT_FOUND', 'No se encontró el trabajo.');
  }
  const { createdAt, updatedAt, ...datos } = datosTrabajoPublicos(trabajo);
  return datos;
}

export async function listarMios(usuarioId, estadoFiltro) {
  const edicion = await obtenerEdicionActual();
  const estado = normalizarEstadoFiltro(estadoFiltro);
  const trabajos = await trabajosRepositorio.listarMios(usuarioId);
  const resultado = trabajos
    .map((trabajo) => serializarTrabajo(trabajo, edicion))
    .filter((trabajo) => !estado || trabajo.estado === estado);

  return {
    trabajos: resultado,
    recepcion: resumenRecepcion(edicion)
  };
}

export async function obtenerMio(id, usuarioId) {
  const edicion = await obtenerEdicionActual();
  const trabajo = await buscarTrabajoPropio(id, usuarioId);
  return serializarTrabajo(trabajo, edicion);
}

export async function crear(datos, usuarioId) {
  const edicion = await exigirRecepcionAbierta();
  const usuario = await exigirAutor(usuarioId);
  const campos = normalizarDatosTrabajo(datos);
  const autor = {
    nombre: `${usuario.nombres} ${usuario.apellidos}`.trim(),
    email: usuario.email,
    inst: usuario.institucion
  };

  // Código correlativo (TRB-2026-064). Si dos envíos llegan a la vez y chocan,
  // la restricción unique lo rechaza y se intenta con el número siguiente.
  for (let intento = 0; intento < 5; intento += 1) {
    const numero = await trabajosRepositorio.siguienteNumero(edicion.anio);
    const sufijo = String(numero + intento).padStart(3, '0');
    try {
      const trabajo = await trabajosRepositorio.crear({
        ...campos,
        id: `T${sufijo}`,
        codigo: `TRB-${edicion.anio}-${sufijo}`,
        estado: 'Borrador',
        autor,
        autorUsuarioId: usuario.id,
        edicionId: edicion.id
      });
      return serializarTrabajo(trabajo, edicion);
    } catch (error) {
      if (error.name !== 'SequelizeUniqueConstraintError' || intento === 4) {
        throw error;
      }
    }
  }
}

export async function actualizar(id, datos, usuarioId) {
  const edicion = await exigirRecepcionAbierta();
  const trabajo = await buscarTrabajoPropio(id, usuarioId);
  if (!['Borrador', 'Enviado'].includes(trabajo.estado)) {
    throw crearError(409, 'WORK_LOCKED', 'El trabajo ya no se puede editar.');
  }
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)
    || Object.keys(datos).length === 0) {
    throw crearError(400, 'INVALID_DATA', 'Indique al menos un campo para actualizar.');
  }

  const campos = normalizarDatosTrabajo(datos, datosEditables(trabajo));
  await trabajo.update({
    ...campos,
    estado: 'Borrador'
  });
  return serializarTrabajo(trabajo, edicion);
}

export async function enviar(id, usuarioId) {
  const edicion = await exigirRecepcionAbierta();
  const trabajo = await buscarTrabajoPropio(id, usuarioId);
  if (!['Borrador', 'Enviado'].includes(trabajo.estado)) {
    throw crearError(409, 'WORK_LOCKED', 'El trabajo ya no se puede enviar.');
  }

  const campos = normalizarDatosTrabajo(datosEditables(trabajo));
  validarTrabajoCompleto(campos);
  await validarCatalogo(campos, edicion.id);
  await trabajo.update({ estado: 'Enviado' });
  return serializarTrabajo(trabajo, edicion);
}

export async function retirar(id, usuarioId) {
  await exigirRecepcionAbierta();
  const trabajo = await buscarTrabajoPropio(id, usuarioId);
  if (!['Borrador', 'Enviado'].includes(trabajo.estado)) {
    throw crearError(409, 'WORK_LOCKED', 'El trabajo ya no se puede retirar.');
  }

  await trabajo.destroy();
}
