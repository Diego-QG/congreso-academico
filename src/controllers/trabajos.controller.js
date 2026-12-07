import * as servicio from '../services/trabajos.service.js';

function manejar(fn, status = 200) {
  return async (req, res, next) => {
    try {
      const resultado = await fn(req);
      res.status(status).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}

export const listar = manejar(() => servicio.listar());

export const listarAceptados = manejar(() => servicio.listarAceptados());

export const obtener = manejar((req) => servicio.obtener(req.params.id));

export const listarMios = manejar((req) =>
  servicio.listarMios(req.usuarioId, req.query.estado));

export const obtenerMio = manejar((req) =>
  servicio.obtenerMio(req.params.id, req.usuarioId));

export const crear = manejar((req) =>
  servicio.crear(req.body, req.usuarioId).then((trabajo) => ({ trabajo })), 201);

export const actualizar = manejar((req) =>
  servicio.actualizar(req.params.id, req.body, req.usuarioId)
    .then((trabajo) => ({ trabajo })));

export const enviar = manejar((req) =>
  servicio.enviar(req.params.id, req.usuarioId).then((trabajo) => ({ trabajo })));

export async function retirar(req, res, next) {
  try {
    await servicio.retirar(req.params.id, req.usuarioId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
