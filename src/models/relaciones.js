// Relaciones de la HU-6 y de los datos que lee (trabajos, dictámenes).
// Las demás historias pueden agregar aquí sus asociaciones.
import Trabajo from './trabajo.js';
import Dictamen from './dictamen.js';
import Revisor from './revisor.js';
import Sesion from './sesion.js';
import SesionTrabajo from './sesionTrabajo.js';
import Programa from './programa.js';

// Trabajo 1 --- 1 Dictamen
// Sesion  1 --- N SesionTrabajo N --- 1 Trabajo   (Sesion N --- M Trabajo)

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

export { Trabajo, Dictamen, Revisor, Sesion, SesionTrabajo, Programa };
