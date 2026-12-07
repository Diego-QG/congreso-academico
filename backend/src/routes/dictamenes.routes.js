import { Router } from 'express';
import * as controlador from '../controllers/dictamenes.controller.js';
import { autenticar } from '../middlewares/auth.js';
import { soloComite } from '../middlewares/authorization.js';

const router = Router();

// La lista completa (con borradores) es solo para el comité. El autor ve el
// dictamen publicado de su trabajo en GET /revisiones/trabajo/:id/dictamen.
router.get('/', autenticar, soloComite, controlador.listar);

export default router;
