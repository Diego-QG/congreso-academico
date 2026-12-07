import sequelize from '../config/database.js';
import repository from '../repositories/revisiones.repository.js';
import * as dictamenes from '../repositories/dictamenes.repository.js';
import { Asignacion, Trabajo, Dictamen } from '../models/relaciones.js';

// Fecha de hoy en Lima (AAAA-MM-DD); Vercel corre en UTC.
function hoyEnLima() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
}

function crearError(statusCode, code, mensaje) {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

// Busca la revisión y revisa que todavía se pueda cambiar.
async function buscarEditable(id) {
  const revision = await repository.findOne(id);

  if (revision === null) {
    throw crearError(404, 'NOT_FOUND', 'No existe la revisión ' + id + '.');
  }
  if (revision.estado === 'enviada') {
    throw crearError(409, 'ALREADY_SENT', 'La revisión ya fue enviada y no se puede modificar.');
  }
  return revision;
}

// Cada puntaje debe ser null (aún sin calificar) o un número de 0 a 20.
function validarPuntajes(puntajes) {
  if (!Array.isArray(puntajes)) {
    throw crearError(400, 'INVALID_DATA', 'Los puntajes deben ser una lista.');
  }
  for (const p of puntajes) {
    if (p.puntaje === null) continue;
    if (typeof p.puntaje !== 'number' || p.puntaje < 0 || p.puntaje > 20) {
      throw crearError(400, 'INVALID_SCORE', 'El puntaje del criterio ' + p.criterioId + ' debe estar entre 0 y 20.');
    }
  }
}

// PUT /revisiones/:id
async function guardarBorrador(id, datos) {
  await buscarEditable(id);
  validarPuntajes(datos.puntajes);

  await repository.update({
    puntajes: datos.puntajes,
    comentarioAutor: datos.comentarioAutor,
    observacionComite: datos.observacionComite,
    recomendacion: datos.recomendacion
  }, id);

  return await repository.findOne(id);
}

const RECOMENDACIONES = ['aceptar', 'aceptar_con_observaciones', 'rechazar'];

// POST /revisiones/:id/enviar -> guarda lo que llegó y, si está completo, la envía.
// Una vez enviada ya no se puede cambiar.
async function enviar(id, datos) {
  const revision = await guardarBorrador(id, datos);

  if (revision.puntajes.length === 0 || revision.puntajes.some((p) => p.puntaje === null)) {
    throw crearError(400, 'INCOMPLETE', 'Falta calificar todos los criterios.');
  }
  if (!revision.comentarioAutor || revision.comentarioAutor.trim() === '') {
    throw crearError(400, 'INCOMPLETE', 'Falta el comentario para el autor.');
  }
  if (!RECOMENDACIONES.includes(revision.recomendacion)) {
    throw crearError(400, 'INCOMPLETE', 'Falta elegir la recomendación.');
  }

  // La revisión enviada marca su asignación como entregada (la ve la HU-4).
  await sequelize.transaction(async (transaction) => {
    await revision.update({ estado: 'enviada', fechaEnvio: hoyEnLima() }, { transaction });
    await Asignacion.update({ estado: 'entregada' }, { where: { id: revision.asignacionId }, transaction });
  });

  return await repository.findOne(id);
}

// Puntaje de una revisión: promedio ponderado de sus criterios.
// suma(puntaje × peso) / suma(pesos). Resultado de 0 a 20, con un decimal.
function calcularPuntaje(puntajes, criterios) {
  let suma = 0;
  let sumaPesos = 0;
  for (const p of puntajes) {
    const criterio = criterios.find((c) => c.id === p.criterioId);
    if (criterio === undefined || p.puntaje === null) continue;
    suma = suma + p.puntaje * criterio.peso;
    sumaPesos = sumaPesos + criterio.peso;
  }
  if (sumaPesos === 0) return null;
  return Math.round((suma / sumaPesos) * 10) / 10;
}

// GET /revisiones/trabajo/:trabajoId/consolidado
async function consolidado(trabajoId) {
  const revisiones = await repository.findByTrabajo(trabajoId);
  if (revisiones.length === 0) {
    throw crearError(404, 'NOT_FOUND', 'El trabajo ' + trabajoId + ' no tiene revisiones.');
  }
  const criterios = await repository.findCriterios();

  const detalle = revisiones.map((r) => ({
    id: r.id,
    revisorId: r.revisorId,
    estado: r.estado,
    puntaje: r.estado === 'enviada' ? calcularPuntaje(r.puntajes, criterios) : null,
    recomendacion: r.recomendacion,
    comentarioAutor: r.comentarioAutor,
    observacionComite: r.observacionComite
  }));

  const enviadas = detalle.filter((r) => r.estado === 'enviada' && r.puntaje !== null);
  let promedio = null;
  if (enviadas.length > 0) {
    const suma = enviadas.reduce((total, r) => total + r.puntaje, 0);
    promedio = Math.round((suma / enviadas.length) * 10) / 10;
  }

  return {
    trabajoId: trabajoId,
    asignadas: revisiones.length,
    enviadas: enviadas.length,
    promedio: promedio,
    puedeDecidir: enviadas.length >= 2,
    revisiones: detalle
  };
}

const DECISIONES = ['aceptado', 'rechazado'];

// GET /revisiones/trabajo/:trabajoId/dictamen -> el dictamen del trabajo, si ya existe.
// El comité ve cualquier dictamen; el autor, solo el de su trabajo y ya publicado.
async function obtenerDictamen(trabajoId, { usuarioId, esComite } = {}) {
  const dictamen = await dictamenes.buscarPorTrabajo(trabajoId);
  if (dictamen !== null && !esComite) {
    const trabajo = await Trabajo.findByPk(trabajoId, { attributes: ['autorUsuarioId'] });
    const esAutor = trabajo !== null && String(trabajo.autorUsuarioId) === String(usuarioId);
    if (!esAutor || dictamen.estado !== 'publicado') {
      throw crearError(404, 'NOT_FOUND', 'El trabajo ' + trabajoId + ' todavía no tiene dictamen publicado.');
    }
  }
  if (dictamen === null) {
    throw crearError(404, 'NOT_FOUND', 'El trabajo ' + trabajoId + ' todavía no tiene dictamen.');
  }
  return dictamen;
}

// PUT /revisiones/trabajo/:trabajoId/dictamen -> el comité guarda su decisión.
async function guardarDictamen(trabajoId, datos) {
  const resumen = await consolidado(trabajoId);
  if (!resumen.puedeDecidir) {
    throw crearError(409, 'NOT_ENOUGH_REVIEWS', 'Se necesitan al menos 2 revisiones enviadas para decidir.');
  }
  if (!DECISIONES.includes(datos.decision)) {
    throw crearError(400, 'INVALID_DATA', 'La decisión debe ser aceptado o rechazado.');
  }
  if (!datos.retroalimentacion || datos.retroalimentacion.trim() === '') {
    throw crearError(400, 'INVALID_DATA', 'Falta la retroalimentación para el autor.');
  }

  const actual = await dictamenes.buscarPorTrabajo(trabajoId);
  if (actual !== null && actual.estado === 'publicado') {
    throw crearError(409, 'ALREADY_PUBLISHED', 'El dictamen ya fue publicado y no se puede cambiar.');
  }

  const nuevo = {
    trabajoId: trabajoId,
    decision: datos.decision,
    retroalimentacion: datos.retroalimentacion.trim(),
    fecha: hoyEnLima(),
    estado: datos.publicar === true ? 'publicado' : 'borrador'
  };

  // Al publicar, el trabajo pasa a Aceptado o Rechazado en la misma transacción:
  // así lo ven el autor (HU-3), las asignaciones (HU-4) y el programa (HU-6).
  await sequelize.transaction(async (transaction) => {
    if (actual === null) {
      await Dictamen.create(nuevo, { transaction });
    } else {
      await Dictamen.update(nuevo, { where: { id: actual.id }, transaction });
    }
    if (nuevo.estado === 'publicado') {
      const estadoTrabajo = nuevo.decision === 'rechazado' ? 'Rechazado' : 'Aceptado';
      await Trabajo.update({ estado: estadoTrabajo }, { where: { id: trabajoId }, transaction });
    }
  });
  return await dictamenes.buscarPorTrabajo(trabajoId);
}

const service = { guardarBorrador, enviar, consolidado, obtenerDictamen, guardarDictamen };

export default service;