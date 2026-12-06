import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import { soloComite } from '../middlewares/authorization.js';
import * as controlador from '../controllers/sesiones.controller.js';

const router = Router();

// Lectura pública: la usan el programa público y «Mi presentación»
router.get('/', controlador.listar);
router.get('/:id', controlador.obtener);

// Escritura: solo el comité
router.post('/', autenticar, soloComite, controlador.crear);
router.put('/:id', autenticar, soloComite, controlador.actualizar);
router.delete('/:id', autenticar, soloComite, controlador.eliminar);
router.put('/:id/trabajos', autenticar, soloComite, controlador.asignarTrabajos);

export default router;
