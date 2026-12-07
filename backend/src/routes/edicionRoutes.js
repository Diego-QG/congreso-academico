import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import * as usuariosRepository from '../repositories/usuarios.repository.js';
import {
  obtenerEdicionController,
  actualizarEdicionController,
  avanzarEstadoController,
  obtenerFechasController,
  actualizarFechasController,
  listarController,
  crearController,
  actualizarController,
  eliminarController
} from '../controllers/edicionController.js';

// Solo el comité puede modificar la configuración.
async function soloComite(req, res, next) {
  try {
    const usuario = await usuariosRepository.buscarPorId(req.usuarioId);
    if (!usuario || usuario.rolParticipacion !== 'comite') {
      const error = new Error('No tiene permisos para esta acción.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      return next(error);
    }
    next();
  } catch (error) {
    next(error);
  }
}

const router = Router();

router.get('/', autenticar, obtenerEdicionController);
router.put('/', autenticar, soloComite, actualizarEdicionController);
router.put('/estado', autenticar, soloComite, avanzarEstadoController);

router.get('/fechas', autenticar, obtenerFechasController);
router.put('/fechas', autenticar, soloComite, actualizarFechasController);

for (const clave of ['ejes', 'tipos', 'criterios']) {
  router.get(`/${clave}`, autenticar, listarController(clave));
  router.post(`/${clave}`, autenticar, soloComite, crearController(clave));
  router.put(`/${clave}/:id`, autenticar, soloComite, actualizarController(clave));
  router.delete(`/${clave}/:id`, autenticar, soloComite, eliminarController(clave));
}

export default router;