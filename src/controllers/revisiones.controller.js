import repository from '../repositories/revisiones.repository.js';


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

const controller = { findOne, findByRevisor };

export default controller;