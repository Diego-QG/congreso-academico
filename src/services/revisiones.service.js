import repository from '../repositories/revisiones.repository.js';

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

  const hoy = new Date().toISOString().slice(0, 10);
  await repository.update({ estado: 'enviada', fechaEnvio: hoy }, id);

  return await repository.findOne(id);
}

const service = { guardarBorrador, enviar };

export default service;