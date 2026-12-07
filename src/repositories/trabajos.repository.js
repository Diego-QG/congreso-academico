import { Op } from 'sequelize';
import { Trabajo, Dictamen } from '../models/relaciones.js';
import EjeTematico from '../models/ejeTematico.js';
import TipoTrabajo from '../models/tipoTrabajo.js';

const DECISIONES_ACEPTADAS = ['aceptado', 'aceptado_con_observaciones'];
const SIN_FECHAS = {
  exclude: ['createdAt', 'updatedAt', 'autorUsuarioId', 'edicionId']
};
// Para el propio autor: incluye fechas de creación y último guardado.
const DEL_AUTOR = {
  exclude: ['autorUsuarioId', 'edicionId']
};

function incluirDictamenPublicado() {
  return {
    model: Dictamen,
    as: 'dictamen',
    required: false,
    attributes: ['decision', 'estado', 'fecha']
  };
}

export function listar() {
  return Trabajo.findAll({
    attributes: SIN_FECHAS,
    where: { estado: { [Op.ne]: 'Borrador' } },
    order: [['codigo', 'ASC']]
  });
}

export function buscarPorId(id) {
  return Trabajo.findByPk(id, { attributes: SIN_FECHAS });
}

export function listarMios(autorUsuarioId) {
  return Trabajo.findAll({
    where: { autorUsuarioId },
    attributes: DEL_AUTOR,
    include: [incluirDictamenPublicado()],
    order: [['updatedAt', 'DESC'], ['codigo', 'ASC']]
  });
}

export function buscarMio(id, autorUsuarioId) {
  return Trabajo.findOne({
    where: { id, autorUsuarioId },
    attributes: DEL_AUTOR,
    include: [incluirDictamenPublicado()]
  });
}

export function buscarEje(edicionId, nombre) {
  return EjeTematico.findOne({ where: { edicionId, nombre } });
}

export function buscarTipoAdmitido(edicionId, nombre) {
  return TipoTrabajo.findOne({ where: { edicionId, nombre, admite: true } });
}

export function contarPorEje(edicionId, nombre) {
  return Trabajo.count({
    where: {
      eje: nombre,
      [Op.or]: [{ edicionId }, { edicionId: null }]
    }
  });
}

export function contarPorTipo(edicionId, nombre) {
  return Trabajo.count({
    where: {
      tipo: nombre,
      [Op.or]: [{ edicionId }, { edicionId: null }]
    }
  });
}

// Siguiente número correlativo de la edición (TRB-2026-063 → 64). Los códigos
// del seed tienen tres dígitos; se ignoran los que no son numéricos.
export async function siguienteNumero(anio) {
  const trabajos = await Trabajo.findAll({ attributes: ['codigo'] });
  const prefijo = `TRB-${anio}-`;
  const numeros = trabajos
    .map((t) => t.codigo)
    .filter((codigo) => codigo.startsWith(prefijo))
    .map((codigo) => Number(codigo.slice(prefijo.length)))
    .filter((n) => Number.isInteger(n) && n < 100_000);
  return Math.max(0, ...numeros) + 1;
}

export function crear(datos) {
  return Trabajo.create(datos);
}

// Trabajos con dictamen de aceptación publicado (no borrador).
// required: true hace un INNER JOIN con dictamenes.
// Si se pasan ids, filtra solo esos trabajos.
export function listarAceptados(ids) {
  return Trabajo.findAll({
    attributes: SIN_FECHAS,
    where: ids ? { id: ids } : undefined,
    include: [{
      model: Dictamen,
      as: 'dictamen',
      required: true,
      attributes: [],
      where: {
        decision: DECISIONES_ACEPTADAS,
        estado: { [Op.ne]: 'borrador' }
      }
    }],
    order: [['codigo', 'ASC']]
  });
}
