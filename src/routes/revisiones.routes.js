import express from 'express';
import controller from '../controllers/revisiones.controller.js';

const router = express.Router();

router.get('/revisor/:revisorId', controller.findByRevisor);
router.get('/:id', controller.findOne);
router.put('/:id', controller.guardarBorrador);

export default router;