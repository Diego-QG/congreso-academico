import sequelize from './database.js';
import Asignacion from '../models/asignacion.js';
import HistorialAsignacion from '../models/historialAsignacion.js';
import bcrypt from 'bcryptjs';
import Usuario from '../models/usuario.js';
import datos from '../data/datos-iniciales.json' with { type: 'json' };
import '../models/edicion.js';
import '../models/ejeTematico.js';
import '../models/tipoTrabajo.js';
import '../models/criterioEvaluacion.js';
import Revision from '../models/revision.js';
import datosRevisiones from '../data/datos-revisiones.json' with { type: 'json' };
import { Trabajo, Dictamen, Revisor, Sesion, SesionTrabajo, Programa } from '../models/relaciones.js';
import datosPrograma from '../data/datos-programa.json' with { type: 'json' };

// Crea las tablas que falten y, la primera vez, carga las asignaciones de ejemplo.
export async function prepararBaseDeDatos({ borrar = false } = {}) {
  await sequelize.sync({ force: borrar });

  const hayDatos = await Asignacion.count() > 0 || await HistorialAsignacion.count() > 0;
  if (!hayDatos) {
    await Asignacion.bulkCreate(datos.asignaciones, { ignoreDuplicates: true });
  }

  await cargarDatosPrograma();
  await cargarCuentasDemo();
  await cargarRevisiones();
}

// HU-5: la primera vez carga las revisiones de ejemplo (las mismas del seed del front).
async function cargarRevisiones() {
  if (await Revision.count() === 0) {
    await Revision.bulkCreate(datosRevisiones.revisiones, { ignoreDuplicates: true });
  }
}

// HU-6: la primera vez carga trabajos, revisores, dictámenes, sesiones y el programa.
async function cargarDatosPrograma() {
  if (await Trabajo.count() === 0) {
    await Trabajo.bulkCreate(datos.trabajos, { ignoreDuplicates: true });
  }
  if (await Revisor.count() === 0) {
    await Revisor.bulkCreate(datos.revisores, { ignoreDuplicates: true });
  }
  if (await Dictamen.count() === 0) {
    await Dictamen.bulkCreate(datosPrograma.dictamenes, { ignoreDuplicates: true });
  }
  if (await Programa.count() === 0) {
    await Programa.create(datosPrograma.programa);
    for (const { trabajos, ...sesion } of datosPrograma.sesiones) {
      const creada = await Sesion.create(sesion);
      await SesionTrabajo.bulkCreate(
        trabajos.map((trabajoId, posicion) => ({ sesionId: creada.id, trabajoId, posicion }))
      );
    }
  }
}

// Cuentas de demostración con rol real en la base de datos, para poder
// entrar como comité o como revisor sin editar la base a mano.
// Se pueden cambiar con las variables de entorno COMITE_EMAIL, COMITE_PASSWORD,
// REVISOR_EMAIL y REVISOR_PASSWORD. Solo se crean si todavía no existen.
async function cargarCuentasDemo() {
  const cuentas = [
    {
      email: process.env.COMITE_EMAIL || 'comite@congreso.demo',
      password: process.env.COMITE_PASSWORD || 'Comite2026!',
      nombres: 'Comité',
      apellidos: 'Demostración',
      rolParticipacion: 'comite'
    },
    {
      email: process.env.REVISOR_EMAIL || 'revisor@congreso.demo',
      password: process.env.REVISOR_PASSWORD || 'Revisor2026!',
      nombres: 'Revisor',
      apellidos: 'Demostración',
      rolParticipacion: 'revisor'
    }
  ];

  for (const { password, ...cuenta } of cuentas) {
    const existe = await Usuario.findOne({ where: { email: cuenta.email } });
    if (existe) continue;
    await Usuario.create({
      ...cuenta,
      institucion: 'Universidad de Lima',
      lineasInteres: [],
      passwordHash: await bcrypt.hash(password, 12),
      aceptaBases: true,
      emailVerificado: true
    });
  }
}
