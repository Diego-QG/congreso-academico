import * as servicio from '../services/trabajos.service.js';

export async function listar(req, res) {
  res.json(await servicio.listar());
}

export async function listarAceptados(req, res) {
  res.json(await servicio.listarAceptados());
}

export async function obtener(req, res) {
  res.json(await servicio.obtener(req.params.id));
}
