import Usuario from '../models/usuario.js';

export function buscarPorEmail(email) {
  return Usuario.findOne({ where: { email } });
}

export function buscarPorId(id) {
  return Usuario.findByPk(id);
}

export function buscarPorTokenRecuperacion(tokenHash) {
  return Usuario.findOne({
    where: { tokenRecuperacionHash: tokenHash }
  });
}

export function crearUsuario(datos) {
  return Usuario.create(datos);
}