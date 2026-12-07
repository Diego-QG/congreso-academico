import RepositoryBase from './RepositoryBase.js';
import Usuario from '../models/usuario.js';

// Las operaciones básicas vienen de RepositoryBase; aquí solo las búsquedas propias de la cuenta.
class UsuariosRepository extends RepositoryBase {
  buscarPorEmail(email) {
    return this.model.findOne({ where: { email } });
  }

  buscarPorId(id) {
    return this.model.findByPk(id);
  }

  buscarPorTokenRecuperacion(tokenHash) {
    return this.model.findOne({ where: { tokenRecuperacionHash: tokenHash } });
  }

  // create() de la base captura el error; aquí se deja subir para responder 409 si el correo ya existe.
  crearUsuario(datos) {
    return this.model.create(datos);
  }
}

const repositorio = new UsuariosRepository(Usuario);

export const buscarPorEmail = (email) => repositorio.buscarPorEmail(email);
export const buscarPorId = (id) => repositorio.buscarPorId(id);
export const buscarPorTokenRecuperacion = (tokenHash) => repositorio.buscarPorTokenRecuperacion(tokenHash);
export const crearUsuario = (datos) => repositorio.crearUsuario(datos);
