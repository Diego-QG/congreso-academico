import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as usuariosRepository from '../repositories/usuarios.repository.js';
import * as revisoresRepository from '../repositories/revisores.repository.js';
import { createHash, randomBytes } from 'node:crypto';

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

export async function registrarUsuario(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw crearError(400, 'INVALID_DATA', 'Los datos enviados no son válidos.');
  }

  const nombres = typeof datos.nombres === 'string' ? datos.nombres.trim() : '';
  const apellidos = typeof datos.apellidos === 'string' ? datos.apellidos.trim() : '';
  const email = typeof datos.email === 'string'
    ? datos.email.trim().toLowerCase()
    : '';
  const institucion = typeof datos.institucion === 'string'
    ? datos.institucion.trim()
    : '';
  const rolParticipacion = datos.rolParticipacion;
  const password = datos.password;

  if (!nombres || !apellidos || !institucion) {
    throw crearError(400, 'REQUIRED_FIELDS', 'Complete los datos obligatorios.');
  }

  if (!/^[^\s@]+@aloe\.ulima\.edu\.pe$/i.test(email)) {
    throw crearError(400, 'INVALID_EMAIL', 'Use un correo @aloe.ulima.edu.pe válido.');
  }

  if (!['autor', 'revisor', 'ambos'].includes(rolParticipacion)) {
    throw crearError(400, 'INVALID_ROLE', 'El rol de participación no es válido.');
  }

  if (typeof password !== 'string'
    || password.length < 8
    || !/[A-Z]/.test(password)
    || !/\d/.test(password)) {
    throw crearError(
      400,
      'INVALID_PASSWORD',
      'La contraseña debe tener 8 caracteres, una mayúscula y un número.'
    );
  }

  if (datos.aceptaBases !== true) {
    throw crearError(400, 'TERMS_REQUIRED', 'Debe aceptar las bases para registrarse.');
  }

  const usuarioExistente = await usuariosRepository.buscarPorEmail(email);
  if (usuarioExistente) {
    throw crearError(409, 'EMAIL_TAKEN', 'Ya existe una cuenta con ese correo.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  let usuario;
  try {
    usuario = await usuariosRepository.crearUsuario({
      nombres,
      apellidos,
      email,
      institucion,
      rolParticipacion,
      carrera: datos.carrera || null,
      codigoAlumno: datos.codigoAlumno || null,
      lineasInteres: [],
      passwordHash,
      aceptaBases: true
    });
  } catch (error) {
    // Dos registros simultáneos con el mismo correo: lo detiene la restricción única.
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw crearError(409, 'EMAIL_TAKEN', 'Ya existe una cuenta con ese correo.');
    }
    throw error;
  }

  // Quien se registra como revisor (o ambos) queda en la tabla de revisores,
  // enlazado a su cuenta: así el comité puede asignarle trabajos (HU-4) y él
  // ve su bandeja al iniciar sesión (HU-5).
  if (rolParticipacion === 'revisor' || rolParticipacion === 'ambos') {
    await crearRevisorParaCuenta(usuario);
  }

  const usuarioPublico = usuario.toJSON();
  delete usuarioPublico.passwordHash;
  delete usuarioPublico.tokenRecuperacionHash;
  delete usuarioPublico.tokenRecuperacionVence;

  return { usuario: usuarioPublico };
}

async function crearRevisorParaCuenta(usuario) {
  const datos = {
    nombre: `${usuario.nombres} ${usuario.apellidos}`,
    inst: usuario.institucion,
    lineas: usuario.lineasInteres || [],
    usuarioId: usuario.id
  };
  // Si dos registros toman el mismo id a la vez, se reintenta con el siguiente.
  for (let intento = 0; intento < 3; intento++) {
    try {
      return await revisoresRepository.crear({ id: await revisoresRepository.siguienteId(), ...datos });
    } catch (error) {
      if (error.name !== 'SequelizeUniqueConstraintError') throw error;
    }
  }
  throw crearError(409, 'CONCURRENT_CHANGE', 'No se pudo registrar al revisor. Intente de nuevo.');
}

export async function iniciarSesion(datos) {
  const email = typeof datos?.email === 'string'
    ? datos.email.trim().toLowerCase()
    : '';
  const password = datos?.password;

  if (!email || typeof password !== 'string' || !password) {
    throw crearError(400, 'REQUIRED_FIELDS', 'Ingrese correo y contraseña.');
  }

  const usuario = await usuariosRepository.buscarPorEmail(email);
  const passwordCorrecta = usuario
    ? await bcrypt.compare(password, usuario.passwordHash)
    : false;

  if (!passwordCorrecta) {
    throw crearError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.');
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('Falta configurar JWT_SECRET en .env.');
  }

  const token = jwt.sign(
    { sub: String(usuario.id), rol: usuario.rolParticipacion },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  const usuarioPublico = usuario.toJSON();
  delete usuarioPublico.passwordHash;
  delete usuarioPublico.tokenRecuperacionHash;
  delete usuarioPublico.tokenRecuperacionVence;

  return { usuario: usuarioPublico, token };
}

export async function obtenerMiPerfil(usuarioId) {
  const usuario = await usuariosRepository.buscarPorId(usuarioId);

  if (!usuario) {
    throw crearError(404, 'USER_NOT_FOUND', 'No se encontró la cuenta.');
  }

  const usuarioPublico = usuario.toJSON();
  delete usuarioPublico.passwordHash;
  delete usuarioPublico.tokenRecuperacionHash;
  delete usuarioPublico.tokenRecuperacionVence;

  return usuarioPublico;
}

export async function actualizarMiPerfil(usuarioId, datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw crearError(400, 'INVALID_DATA', 'Los datos enviados no son válidos.');
  }

  const nombres = typeof datos.nombres === 'string' ? datos.nombres.trim() : '';
  const apellidos = typeof datos.apellidos === 'string' ? datos.apellidos.trim() : '';
  const institucion = typeof datos.institucion === 'string'
    ? datos.institucion.trim()
    : '';

  if (!nombres || !apellidos || !institucion) {
    throw crearError(400, 'REQUIRED_FIELDS', 'Complete nombres, apellidos e institución.');
  }

  const usuario = await usuariosRepository.buscarPorId(usuarioId);

  if (!usuario) {
    throw crearError(404, 'USER_NOT_FOUND', 'No se encontró la cuenta.');
  }

  let lineasInteres = usuario.lineasInteres;

  if (datos.lineasInteres !== undefined) {
    if (!Array.isArray(datos.lineasInteres)
      || datos.lineasInteres.some((linea) => typeof linea !== 'string')) {
      throw crearError(400, 'INVALID_INTERESTS', 'Las líneas de interés no son válidas.');
    }

    lineasInteres = datos.lineasInteres
      .map((linea) => linea.trim())
      .filter(Boolean);
  }

  await usuario.update({
    nombres,
    apellidos,
    institucion,
    lineasInteres
  });

  const usuarioPublico = usuario.toJSON();
  delete usuarioPublico.passwordHash;
  delete usuarioPublico.tokenRecuperacionHash;
  delete usuarioPublico.tokenRecuperacionVence;

  return usuarioPublico;
}

export async function cambiarMiContrasena(usuarioId, datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw crearError(400, 'INVALID_DATA', 'Los datos enviados no son válidos.');
  }

  const passwordActual = datos.passwordActual;
  const passwordNueva = datos.passwordNueva;

  if (typeof passwordActual !== 'string' || !passwordActual
    || typeof passwordNueva !== 'string' || !passwordNueva) {
    throw crearError(400, 'REQUIRED_FIELDS', 'Ingrese ambas contraseñas.');
  }

  if (passwordNueva.length < 8
    || !/[A-Z]/.test(passwordNueva)
    || !/\d/.test(passwordNueva)) {
    throw crearError(
      400,
      'INVALID_PASSWORD',
      'La nueva contraseña debe tener 8 caracteres, una mayúscula y un número.'
    );
  }

  const usuario = await usuariosRepository.buscarPorId(usuarioId);

  if (!usuario) {
    throw crearError(404, 'USER_NOT_FOUND', 'No se encontró la cuenta.');
  }

  const passwordActualCorrecta = await bcrypt.compare(
    passwordActual,
    usuario.passwordHash
  );

  if (!passwordActualCorrecta) {
    throw crearError(401, 'INVALID_CURRENT_PASSWORD', 'La contraseña actual no es correcta.');
  }

  const passwordNuevaIgual = await bcrypt.compare(
    passwordNueva,
    usuario.passwordHash
  );

  if (passwordNuevaIgual) {
    throw crearError(
      400,
      'PASSWORD_UNCHANGED',
      'La nueva contraseña debe ser diferente a la actual.'
    );
  }

  const passwordHash = await bcrypt.hash(passwordNueva, 12);
  await usuario.update({ passwordHash });

  return { mensaje: 'La contraseña se actualizó correctamente.' };
}

export async function solicitarRecuperacionContrasena(datos) {
  const email = typeof datos?.email === 'string'
    ? datos.email.trim().toLowerCase()
    : '';

  if (!/^[^\s@]+@aloe\.ulima\.edu\.pe$/i.test(email)) {
    throw crearError(400, 'INVALID_EMAIL', 'Ingrese un correo institucional válido.');
  }

  const usuario = await usuariosRepository.buscarPorEmail(email);

  if (usuario) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const vence = new Date(Date.now() + 30 * 60 * 1000);

    await usuario.update({
      tokenRecuperacionHash: tokenHash,
      tokenRecuperacionVence: vence
    });

    // Todavía no se envía correo. En local el enlace sale en la terminal; en Vercel
    // solo si se activa MOSTRAR_ENLACE_RECUPERACION (queda en los Runtime Logs).
    if (process.env.NODE_ENV !== 'production'
      || process.env.MOSTRAR_ENLACE_RECUPERACION === 'true') {
      const enlace = new URL(
        '/recuperar-contrasena',
        process.env.FRONTEND_URL || 'http://localhost:5173'
      );
      enlace.searchParams.set('token', token);

      console.info(`[Recuperación - sin correo real] ${enlace.toString()}`);
    }
  }

  return {
    mensaje: 'Si el correo está registrado, aparecerán instrucciones de recuperación.'
  };
}

export async function restablecerContrasena(datos) {
  const token = typeof datos?.token === 'string' ? datos.token.trim() : '';
  const passwordNueva = datos?.passwordNueva;

  if (!token || typeof passwordNueva !== 'string') {
    throw crearError(400, 'REQUIRED_FIELDS', 'Faltan el token o la nueva contraseña.');
  }

  if (passwordNueva.length < 8
    || !/[A-Z]/.test(passwordNueva)
    || !/\d/.test(passwordNueva)) {
    throw crearError(
      400,
      'INVALID_PASSWORD',
      'La contraseña debe tener 8 caracteres, una mayúscula y un número.'
    );
  }

  const tokenHash = createHash('sha256').update(token).digest('hex');
  const usuario = await usuariosRepository.buscarPorTokenRecuperacion(tokenHash);

  if (!usuario
    || !usuario.tokenRecuperacionVence
    || new Date(usuario.tokenRecuperacionVence).getTime() <= Date.now()) {
    throw crearError(400, 'INVALID_TOKEN', 'El enlace no es válido o ya venció.');
  }

  const passwordHash = await bcrypt.hash(passwordNueva, 12);

  await usuario.update({
    passwordHash,
    tokenRecuperacionHash: null,
    tokenRecuperacionVence: null
  });

  return { mensaje: 'La contraseña se restableció correctamente.' };
}