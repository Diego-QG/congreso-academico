import RepositoryBase from './RepositoryBase.js';
import Revisor from '../models/revisor.js';

const base = new RepositoryBase(Revisor);

export function listar() {
  return base.findAll();
}

export function buscarPorUsuario(usuarioId) {
  return Revisor.findOne({ where: { usuarioId } });
}

// Siguiente id con el formato R1, R2, R3…
export async function siguienteId(transaction) {
  const filas = await Revisor.findAll({ attributes: ['id'], raw: true, transaction });
  const mayor = Math.max(0, ...filas.map((r) => Number(r.id.slice(1)) || 0));
  return `R${mayor + 1}`;
}

export function crear(datos, transaction) {
  return Revisor.create(datos, { transaction });
}

export function enlazarCuenta(revisorId, usuarioId) {
  return Revisor.update({ usuarioId }, { where: { id: revisorId } });
}
