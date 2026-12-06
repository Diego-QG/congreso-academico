import { Router } from 'express';
import * as controlador from '../controllers/dictamenes.controller.js';

const router = Router();

router.get('/', controlador.listar);

export default router;
