import {
  actualizarMiPerfil,
  cambiarMiContrasena,
  iniciarSesion,
  obtenerMiPerfil,
  registrarUsuario,
  restablecerContrasena,
  solicitarRecuperacionContrasena
} from '../services/usuarios.service.js';

export async function registrar(req, res, next) {
  try {
    const usuario = await registrarUsuario(req.body);
    res.status(201).json({ usuario });
  } catch (error) {
    next(error);
  }
}

export async function iniciarSesionController(req, res, next) {
  try {
    const resultado = await iniciarSesion(req.body);
    res.json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function obtenerMiPerfilController(req, res, next) {
  try {
    const usuario = await obtenerMiPerfil(req.usuarioId);
    res.json({ usuario });
  } catch (error) {
    next(error);
  }
}

export async function actualizarMiPerfilController(req, res, next) {
  try {
    const usuario = await actualizarMiPerfil(req.usuarioId, req.body);
    res.json({ usuario });
  } catch (error) {
    next(error);
  }
}

export async function cambiarMiContrasenaController(req, res, next) {
  try {
    const resultado = await cambiarMiContrasena(req.usuarioId, req.body);
    res.json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function solicitarRecuperacionController(req, res, next) {
  try {
    const resultado = await solicitarRecuperacionContrasena(req.body);
    res.json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function restablecerContrasenaController(req, res, next) {
  try {
    const resultado = await restablecerContrasena(req.body);
    res.json(resultado);
  } catch (error) {
    next(error);
  }
}