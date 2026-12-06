import * as service from '../services/edicionService.js';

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

export const obtenerEdicionController = manejar(() => service.obtenerEdicionCompleta());
export const actualizarEdicionController = manejar((req) =>
  service.actualizarEdicion(req.body).then((edicion) => ({ edicion })));
export const avanzarEstadoController = manejar(() =>
  service.avanzarEstado().then((edicion) => ({ edicion })));

export const obtenerFechasController = manejar(() =>
  service.obtenerFechas().then((cronograma) => ({ cronograma })));
export const actualizarFechasController = manejar((req) =>
  service.actualizarFechas(req.body).then((cronograma) => ({ cronograma })));

// clave: 'ejes' | 'tipos' | 'criterios'
export const listarController = (clave) =>
  manejar((req) => service.listarCatalogo(clave).then((items) => ({ items })));
export const crearController = (clave) =>
  manejar((req) => service.crearEnCatalogo(clave, req.body).then((item) => ({ item })), 201);
export const actualizarController = (clave) =>
  manejar((req) =>
    service.actualizarEnCatalogo(clave, req.params.id, req.body).then((item) => ({ item })));
export const eliminarController = (clave) =>
  manejar((req) => service.eliminarDeCatalogo(clave, req.params.id));