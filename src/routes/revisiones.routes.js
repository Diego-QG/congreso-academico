import express from 'express';
import controller from '../controllers/revisiones.controller.js';
import { autenticar } from '../middlewares/auth.js';
import { soloComite } from '../middlewares/authorization.js';
import { identificarRevisor } from '../middlewares/revisor.js';

const router = express.Router();

// Todas piden sesión. El revisor solo ve y edita sus propias revisiones;
// el comité ve todas, el consolidado y registra el dictamen.
router.use(autenticar, identificarRevisor);

router.get('/', controller.findAll);
router.get('/revisor/:revisorId', controller.findByRevisor);
router.get('/trabajo/:trabajoId/consolidado', soloComite, controller.consolidado);
router.get('/trabajo/:trabajoId/dictamen', controller.obtenerDictamen);
router.put('/trabajo/:trabajoId/dictamen', soloComite, controller.guardarDictamen);
router.get('/:id', controller.findOne);
router.put('/:id', controller.guardarBorrador);
router.post('/:id/enviar', controller.enviar);

export default router;
