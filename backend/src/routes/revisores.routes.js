import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import * as controlador from '../controllers/revisores.controller.js';

const router = Router();

router.get('/', controlador.listar);
router.get('/yo', autenticar, controlador.obtenerMio);

export default router;
