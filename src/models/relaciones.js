// Relaciones de la HU-6 y de los datos que lee (trabajos, dictámenes).
// Las demás historias pueden agregar aquí sus asociaciones.
import Trabajo from './trabajo.js';
import Dictamen from './dictamen.js';
import Revisor from './revisor.js';
import Sesion from './sesion.js';
import SesionTrabajo from './sesionTrabajo.js';
import Programa from './programa.js';
import Usuario from './usuario.js';
import Edicion from './edicion.js';
import Asignacion from './asignacion.js';
import HistorialAsignacion from './historialAsignacion.js';
import Revision from './revision.js';

// Trabajo 1 --- 1 Dictamen
// Sesion  1 --- N SesionTrabajo N --- 1 Trabajo   (Sesion N --- M Trabajo)
// Usuario 1 --- N Trabajo; Edicion 1 --- N Trabajo

Usuario.hasMany(Trabajo, { foreignKey: 'autorUsuarioId', as: 'trabajos', onDelete: 'SET NULL' });

Trabajo.belongsTo(Usuario, { foreignKey: 'autorUsuarioId', as: 'cuentaAutor', onDelete: 'SET NULL'});

Edicion.hasMany(Trabajo, { foreignKey: 'edicionId', as: 'trabajos', onDelete: 'SET NULL'});
Trabajo.belongsTo(Edicion, { foreignKey: 'edicionId', as: 'edicion', onDelete: 'SET NULL' });

Trabajo.hasOne(Dictamen, { foreignKey: 'trabajoId', as: 'dictamen', onDelete: 'CASCADE' });
Dictamen.belongsTo(Trabajo, { foreignKey: 'trabajoId' });

Sesion.hasMany(SesionTrabajo, { foreignKey: 'sesionId', as: 'items', onDelete: 'CASCADE' });
SesionTrabajo.belongsTo(Sesion, { foreignKey: 'sesionId', onDelete: 'CASCADE' });

Trabajo.hasOne(SesionTrabajo, { foreignKey: 'trabajoId', as: 'ubicacion', onDelete: 'CASCADE' });
SesionTrabajo.belongsTo(Trabajo, { foreignKey: 'trabajoId', as: 'trabajo' });

Sesion.belongsToMany(Trabajo, {
  through: SesionTrabajo,
  foreignKey: 'sesionId',
  otherKey: 'trabajoId',
  as: 'trabajos'
});
Trabajo.belongsToMany(Sesion, {
  through: SesionTrabajo,
  foreignKey: 'trabajoId',
  otherKey: 'sesionId',
  as: 'sesiones'
});

// HU-4: Trabajo 1 --- N Asignacion N --- 1 Revisor; el historial guarda quién y qué trabajo.
// constraints:false: las asignaciones de ejemplo se cargan antes que trabajos y revisores,
// así que la relación se declara en Sequelize pero no se impone como llave foránea en la BD.
Trabajo.hasMany(Asignacion, { foreignKey: 'trabajoId', as: 'asignaciones', constraints: false });
Asignacion.belongsTo(Trabajo, { foreignKey: 'trabajoId', as: 'trabajo', constraints: false });
Revisor.hasMany(Asignacion, { foreignKey: 'revisorId', as: 'asignaciones', constraints: false });
Asignacion.belongsTo(Revisor, { foreignKey: 'revisorId', as: 'revisor', constraints: false });
HistorialAsignacion.belongsTo(Trabajo, { foreignKey: 'trabajoId', as: 'trabajo', constraints: false });
HistorialAsignacion.belongsTo(Revisor, { foreignKey: 'revisorId', as: 'revisor', constraints: false });

// Usuario 1 --- 1 Revisor: la cuenta con la que el revisor inicia sesión (HU-1 → HU-5).
Usuario.hasOne(Revisor, { foreignKey: 'usuarioId', as: 'revisor', onDelete: 'SET NULL' });
Revisor.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'cuenta', onDelete: 'SET NULL' });

// HU-5: una revisión por asignación.
Asignacion.hasOne(Revision, { foreignKey: 'asignacionId', sourceKey: 'id', as: 'revision', constraints: false });
Revision.belongsTo(Asignacion, { foreignKey: 'asignacionId', targetKey: 'id', as: 'asignacion', constraints: false });

export { Revision, Asignacion, HistorialAsignacion, Trabajo, Dictamen, Revisor, Sesion, SesionTrabajo, Programa, Usuario, Edicion };
