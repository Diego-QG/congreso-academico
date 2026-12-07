import * as repositorio from '../repositories/asignaciones.repository.js';
import { Trabajo, Revisor, Revision } from '../models/relaciones.js';
import CriterioEvaluacion from '../models/criterioEvaluacion.js';
import { obtenerEdicionActual } from './edicionService.js';

// "Hoy" es la fecha real en Lima, y el cierre de la revisión viene de la
// configuración de la edición (HU-2): nada de fechas escritas en el código.
function hoyEnLima() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
}
async function cierreRevision() {
  const edicion = await obtenerEdicionActual();
  return edicion.fechaRevision;
}
const MIN_REV = 2;
const MAX_REV = 3;
// Trabajos que ya no admiten revisores.
const ESTADOS_CERRADOS = ['Borrador', 'Aceptado', 'Rechazado'];

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}
const invalido = (message) => crearError(400, 'INVALID_DATA', message);

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');
const listaDeIds = (valor) => (
  Array.isArray(valor) && valor.length > 0 && valor.every((v) => typeof v === 'string')
    ? [...new Set(valor)]
    : null
);

// Los trabajos (HU-3) y los revisores se leen de sus tablas en la base de datos.
async function buscarTrabajo(id) {
  const trabajo = await Trabajo.findByPk(id);
  if (!trabajo) throw invalido(`El trabajo ${id} no existe.`);
  return trabajo.toJSON();
}
async function buscarRevisor(id) {
  const revisor = typeof id === 'string' ? await Revisor.findByPk(id) : null;
  if (!revisor) throw invalido('El revisor seleccionado no existe.');
  return revisor.toJSON();
}

async function validarFecha(fecha) {
  const f = texto(fecha);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(Date.parse(f))) {
    throw invalido('Ingrese la fecha límite de la revisión.');
  }
  const hoy = hoyEnLima();
  const cierre = await cierreRevision();
  if (f < hoy || f > cierre) {
    throw invalido(`La fecha límite debe estar entre ${hoy} y ${cierre}.`);
  }
  return f;
}

// HU-5: cada asignación nueva tiene su revisión en borrador, con un puntaje
// vacío por criterio, para que el revisor la vea en su bandeja.
async function crearRevisiones(asignaciones, transaction) {
  const criterios = await CriterioEvaluacion.findAll({ attributes: ['id'], order: [['id', 'ASC']], transaction });
  const puntajes = criterios.map((c) => ({ criterioId: c.id, puntaje: null, comentario: '' }));
  await Revision.bulkCreate(asignaciones.map((a) => ({
    id: `REV-${a.id}`, asignacionId: a.id, trabajoId: a.trabajoId, revisorId: a.revisorId,
    estado: 'borrador', puntajes
  })), { transaction });
}

// Al recibir su primer revisor, un trabajo enviado pasa a "En revisión" (HU-3).
async function marcarEnRevision(trabajoIds, transaction) {
  await Trabajo.update({ estado: 'En revisión' }, { where: { id: trabajoIds, estado: 'Enviado' }, transaction });
}

// Una revisión que aún no se envía se borra junto con su asignación.
async function borrarRevisionPendiente(asignacionId, transaction) {
  await Revision.destroy({ where: { asignacionId, estado: 'borrador' }, transaction });
}

function validarMotivo(motivo) {
  const m = texto(motivo);
  if (m.length < 10) throw invalido('Describa el motivo con al menos 10 caracteres.');
  return m;
}

/** Autoría o coautoría bloquea; misma institución exige justificación. */
function validarConflicto(trabajo, revisor, justificacion) {
  const personas = [trabajo.autor, ...trabajo.coautores];
  if (personas.some((p) => p.revisorId === revisor.id)) {
    throw crearError(409, 'CONFLICT_AUTHOR', 'No es posible asignar a un autor o coautor del trabajo.');
  }
  if (personas.some((p) => p.inst === revisor.inst) && texto(justificacion).length < 10) {
    throw invalido(`${revisor.nombre} es de la misma institución: se requiere justificación.`);
  }
}

async function conTransaccion(operacion) {
  try {
    return await repositorio.enTransaccion(operacion);
  } catch (error) {
    // 40001 = dos cambios simultáneos; índice único = revisor repetido.
    if (error.parent?.code === '40001' || error.name === 'SequelizeUniqueConstraintError') {
      throw crearError(409, 'CONCURRENT_CHANGE', 'Otra persona modificó las asignaciones. Actualice la página.');
    }
    throw error;
  }
}

function buscarModificable(asignaciones, id) {
  const asignacion = asignaciones.find((a) => a.id === id);
  if (!asignacion) throw crearError(404, 'NOT_FOUND', 'No se encontró la asignación.');
  if (asignacion.estado === 'entregada') {
    throw crearError(409, 'ALREADY_DELIVERED', 'Una revisión entregada no se puede modificar.');
  }
  return asignacion;
}

export const listar = () => repositorio.listar();
export const historial = () => repositorio.listarHistorial();

export async function asignar(cuerpo) {
  const trabajoIds = listaDeIds(cuerpo?.trabajoIds);
  const revisorIds = listaDeIds(cuerpo?.revisorIds);
  if (!trabajoIds || !revisorIds) throw invalido('Seleccione trabajos y revisores.');

  const fecha = await validarFecha(cuerpo.fecha);
  const hoy = hoyEnLima();
  const justificacion = texto(cuerpo.justificacion);
  const trabajos = await Promise.all(trabajoIds.map(buscarTrabajo));
  const revisores = await Promise.all(revisorIds.map(buscarRevisor));

  return conTransaccion(async (t) => {
    const actuales = await repositorio.listar(t);
    let numero = await repositorio.siguienteNumero(t);
    const nuevas = [];

    for (const trabajo of trabajos) {
      if (ESTADOS_CERRADOS.includes(trabajo.estado)) {
        throw invalido(`El trabajo ${trabajo.codigo} no admite revisores (${trabajo.estado}).`);
      }
      const propias = actuales.filter((a) => a.trabajoId === trabajo.id);
      const agregar = revisores.filter((r) => !propias.some((a) => a.revisorId === r.id));
      const total = propias.length + agregar.length;

      if (!agregar.length || total < MIN_REV || total > MAX_REV) {
        throw invalido(`El trabajo ${trabajo.codigo} debe quedar con ${MIN_REV} o ${MAX_REV} revisores.`);
      }
      for (const revisor of agregar) {
        validarConflicto(trabajo, revisor, justificacion);
        nuevas.push({
          id: `A${numero++}`, trabajoId: trabajo.id, revisorId: revisor.id, fecha, estado: 'pendiente'
        });
      }
    }

    await repositorio.crear(nuevas, t);
    await crearRevisiones(nuevas, t);
    await marcarEnRevision(trabajos.map((trabajo) => trabajo.id), t);
    await repositorio.registrar(nuevas.map((a) => ({
      accion: 'asignada', trabajoId: a.trabajoId, revisorId: a.revisorId,
      motivo: justificacion || null, fecha: hoy
    })), t);

    return nuevas;
  });
}

export async function reasignar(id, cuerpo) {
  const revisor = await buscarRevisor(cuerpo?.nuevoId);
  const fecha = await validarFecha(cuerpo.fecha);
  const hoy = hoyEnLima();
  const motivo = validarMotivo(cuerpo.motivo);
  const justificacion = texto(cuerpo.justificacion);

  return conTransaccion(async (t) => {
    const actuales = await repositorio.listar(t);
    const anterior = buscarModificable(actuales, id);

    if (actuales.some((a) => a.trabajoId === anterior.trabajoId && a.revisorId === revisor.id)) {
      throw invalido('Ese revisor ya está asignado a este trabajo.');
    }
    validarConflicto(await buscarTrabajo(anterior.trabajoId), revisor, justificacion);

    const nueva = {
      id: `A${await repositorio.siguienteNumero(t)}`,
      trabajoId: anterior.trabajoId, revisorId: revisor.id, fecha, estado: 'pendiente'
    };
    await borrarRevisionPendiente(id, t);
    await repositorio.eliminar(id, t);
    await repositorio.crear([nueva], t);
    await crearRevisiones([nueva], t);
    await repositorio.registrar([{
      accion: 'reasignada', trabajoId: anterior.trabajoId, revisorId: anterior.revisorId,
      nuevoId: revisor.id, fecha: hoy,
      motivo: justificacion ? `${motivo} Justificación de misma institución: ${justificacion}` : motivo
    }], t);

    return nueva;
  });
}

export async function retirar(id, cuerpo) {
  const motivo = validarMotivo(cuerpo?.motivo);

  return conTransaccion(async (t) => {
    const asignacion = buscarModificable(await repositorio.listar(t), id);
    await borrarRevisionPendiente(id, t);
    await repositorio.eliminar(id, t);
    await repositorio.registrar([{
      accion: 'retirada', trabajoId: asignacion.trabajoId, revisorId: asignacion.revisorId,
      motivo, fecha: hoyEnLima()
    }], t);
  });
}
