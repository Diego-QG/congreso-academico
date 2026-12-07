import repository from '../repositories/revisiones.repository.js';
import service from '../services/revisiones.service.js';


// GET /revisiones/:id
const findOne = async (req, res) => {
  const id = req.params.id;
  const revision = await repository.findOne(id);

  if (revision === null) {
    return res.status(404).json({ code: 'NOT_FOUND', error: 'No existe la revisión ' + id + '.' });
  }
  return res.status(200).json(revision);
};

// GET /revisiones/revisor/:revisorId
const findByRevisor = async (req, res) => {
  const revisorId = req.params.revisorId;
  const revisiones = await repository.findByRevisor(revisorId);
  return res.status(200).json(revisiones);
};

// PUT /revisiones/:id -> guarda el borrador. Las reglas están en el servicio.
const guardarBorrador = async (req, res) => {
  const revision = await service.guardarBorrador(req.params.id, req.body);
  return res.status(200).json(revision);
};

// POST /revisiones/:id/enviar -> envía la revisión (ya no se puede cambiar).
const enviar = async (req, res) => {
  const revision = await service.enviar(req.params.id, req.body);
  return res.status(200).json(revision);
};

// GET /revisiones/trabajo/:trabajoId/consolidado -> resumen de las revisiones de un trabajo.
const consolidado = async (req, res) => {
  const resultado = await service.consolidado(req.params.trabajoId);
  return res.status(200).json(resultado);
};

const controller = { findOne, findByRevisor, guardarBorrador, enviar, consolidado };

export default controller;