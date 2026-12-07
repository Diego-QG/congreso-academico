import repository from '../repositories/revisiones.repository.js';
import service from '../services/revisiones.service.js';

function prohibido(res) {
  return res.status(403).json({ code: 'FORBIDDEN', error: 'No tiene permiso para ver o modificar esta revisión.' });
}

// El comité ve cualquier revisión; un revisor, solo las suyas.
function puedeVer(req, revision) {
  return req.esComite || (req.revisor !== null && revision.revisorId === req.revisor.id);
}

// GET /revisiones -> todas las revisiones (las usa el front para la bandeja y el consolidado).
const findAll = async (req, res) => {
  if (req.esComite) {
    return res.status(200).json(await repository.findAll());
  }
  if (req.revisor) {
    return res.status(200).json(await repository.findByRevisor(req.revisor.id));
  }
  return prohibido(res);
};

// GET /revisiones/:id
const findOne = async (req, res) => {
  const id = req.params.id;
  const revision = await repository.findOne(id);

  if (revision === null) {
    return res.status(404).json({ code: 'NOT_FOUND', error: 'No existe la revisión ' + id + '.' });
  }
  if (!puedeVer(req, revision)) return prohibido(res);
  return res.status(200).json(revision);
};

// GET /revisiones/revisor/:revisorId
const findByRevisor = async (req, res) => {
  const revisorId = req.params.revisorId;
  if (!req.esComite && req.revisor?.id !== revisorId) return prohibido(res);
  const revisiones = await repository.findByRevisor(revisorId);
  return res.status(200).json(revisiones);
};

// PUT /revisiones/:id -> guarda el borrador. Las reglas están en el servicio.
const guardarBorrador = async (req, res) => {
  const actual = await repository.findOne(req.params.id);
  if (actual !== null && req.revisor?.id !== actual.revisorId) return prohibido(res);
  const revision = await service.guardarBorrador(req.params.id, req.body);
  return res.status(200).json(revision);
};

// POST /revisiones/:id/enviar -> envía la revisión (ya no se puede cambiar).
const enviar = async (req, res) => {
  const actual = await repository.findOne(req.params.id);
  if (actual !== null && req.revisor?.id !== actual.revisorId) return prohibido(res);
  const revision = await service.enviar(req.params.id, req.body);
  return res.status(200).json(revision);
};

// GET /revisiones/trabajo/:trabajoId/consolidado -> resumen de las revisiones de un trabajo.
const consolidado = async (req, res) => {
  const resultado = await service.consolidado(req.params.trabajoId);
  return res.status(200).json(resultado);
};

// GET /revisiones/trabajo/:trabajoId/dictamen
const obtenerDictamen = async (req, res) => {
  const dictamen = await service.obtenerDictamen(req.params.trabajoId, {
    usuarioId: req.usuarioId,
    esComite: req.esComite
  });
  return res.status(200).json(dictamen);
};

// PUT /revisiones/trabajo/:trabajoId/dictamen
const guardarDictamen = async (req, res) => {
  const dictamen = await service.guardarDictamen(req.params.trabajoId, req.body);
  return res.status(200).json(dictamen);
};

const controller = { findAll, findOne, findByRevisor, guardarBorrador, enviar, consolidado, obtenerDictamen, guardarDictamen };

export default controller;