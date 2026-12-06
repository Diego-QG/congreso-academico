import * as servicio from '../services/asignaciones.service.js';

// Express 5 envía al errorHandler los errores de las funciones async.
export async function listar(req, res) {
  res.json(await servicio.listar());
}

export async function historial(req, res) {
  res.json(await servicio.historial());
}

export async function asignar(req, res) {
  res.status(201).json(await servicio.asignar(req.body));
}

export async function reasignar(req, res) {
  res.json(await servicio.reasignar(req.params.id, req.body));
}

export async function retirar(req, res) {
  await servicio.retirar(req.params.id, req.body);
  res.json({ mensaje: 'Revisor retirado.' });
}
