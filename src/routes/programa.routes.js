import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import { soloComite } from '../middlewares/authorization.js';
import * as controlador from '../controllers/programa.controller.js';

const router = Router();

router.get('/', controlador.obtener);
// PATCH porque solo cambia una parte del recurso (publicado y su fecha)
router.patch('/', autenticar, soloComite, controlador.cambiarPublicacion);

export default router;
