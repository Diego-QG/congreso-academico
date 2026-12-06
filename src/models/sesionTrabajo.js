import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-6 · Tabla intermedia entre sesiones y trabajos (como orden_detalles en clase).
// "posicion" guarda el orden de exposición. trabajoId es único: un trabajo
// solo puede estar en una sesión.
const SesionTrabajo = sequelize.define('SesionTrabajo', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sesionId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  trabajoId: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true
  },
  posicion: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'sesion_trabajos',
  timestamps: false,
  underscored: true,
  // Índice explícito: belongsToMany (relaciones.js) redefine trabajoId y
  // quitaría el "unique" de la columna.
  indexes: [{ unique: true, fields: ['trabajo_id'] }]
});

export default SesionTrabajo;
