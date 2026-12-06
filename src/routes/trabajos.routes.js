import { Router } from 'express';
import * as controlador from '../controllers/trabajos.controller.js';

const router = Router();

router.get('/', controlador.listar);
router.get('/aceptados', controlador.listarAceptados); // antes de /:id
router.get('/:id', controlador.obtener);

export default router;
