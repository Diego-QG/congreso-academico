import * as servicio from '../services/programa.service.js';

export async function obtener(req, res) {
  res.json(await servicio.obtener());
}

export async function cambiarPublicacion(req, res) {
  res.json(await servicio.cambiarPublicacion(req.body));
}
