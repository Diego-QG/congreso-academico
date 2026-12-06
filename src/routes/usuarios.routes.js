import { Router } from 'express';
import { autenticar } from '../middlewares/auth.js';
import {
  actualizarMiPerfilController,
  cambiarMiContrasenaController,
  iniciarSesionController,
  obtenerMiPerfilController,
  registrar,
  restablecerContrasenaController,
  solicitarRecuperacionController
} from '../controllers/usuarios.controller.js';

const router = Router();

router.post('/register', registrar);
router.post('/login', iniciarSesionController);
router.get('/me', autenticar, obtenerMiPerfilController);
router.put('/me', autenticar, actualizarMiPerfilController);
router.put('/me/password', autenticar, cambiarMiContrasenaController);
router.post('/password-recovery', solicitarRecuperacionController);
router.post('/password-recovery/reset', restablecerContrasenaController);

export default router;