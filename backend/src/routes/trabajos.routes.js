import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import * as controlador from '../controllers/trabajos.controller.js';

const router = Router();

router.get('/mis-trabajos', autenticar, controlador.listarMios);
router.get('/mis-trabajos/:id', autenticar, controlador.obtenerMio);
router.post('/', autenticar, controlador.crear);
router.patch('/:id', autenticar, controlador.actualizar);
router.post('/:id/enviar', autenticar, controlador.enviar);
router.delete('/:id', autenticar, controlador.retirar);

router.get('/', controlador.listar);

// Esta ruta fija va antes de /:id para que aceptados no se tome como un ID.
router.get('/aceptados', controlador.listarAceptados);
router.get('/:id', controlador.obtener);

export default router;
