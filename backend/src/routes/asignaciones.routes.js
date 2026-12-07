import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import { soloComite } from '../middlewares/authorization.js';
import * as controlador from '../controllers/asignaciones.controller.js';

const router = Router();

router.use(autenticar, soloComite);

router.get('/', controlador.listar);
router.get('/historial', controlador.historial);
router.post('/', controlador.asignar);
router.put('/:id/reasignar', controlador.reasignar);
router.delete('/:id', controlador.retirar);

export default router;
