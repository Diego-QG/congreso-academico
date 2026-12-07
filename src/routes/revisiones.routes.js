import express from 'express';
import controller from '../controllers/revisiones.controller.js';

const router = express.Router();

router.get('/', controller.findAll);
router.get('/revisor/:revisorId', controller.findByRevisor);
router.get('/:id', controller.findOne);
router.put('/:id', controller.guardarBorrador);
router.post('/:id/enviar', controller.enviar);
router.get('/trabajo/:trabajoId/consolidado', controller.consolidado);
router.get('/trabajo/:trabajoId/dictamen', controller.obtenerDictamen);
router.put('/trabajo/:trabajoId/dictamen', controller.guardarDictamen);

export default router;