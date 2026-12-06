import * as servicio from '../services/sesiones.service.js';

// Express 5 envía al errorHandler los errores de las funciones async.
export async function listar(req, res) {
  res.json(await servicio.listar());
}

export async function obtener(req, res) {
  res.json(await servicio.obtener(req.params.id));
}

export async function crear(req, res) {
  res.status(201).json(await servicio.crear(req.body));
}

export async function actualizar(req, res) {
  res.json(await servicio.actualizar(req.params.id, req.body));
}

export async function eliminar(req, res) {
  res.json(await servicio.eliminar(req.params.id));
}

export async function asignarTrabajos(req, res) {
  res.json(await servicio.asignarTrabajos(req.params.id, req.body));
}
