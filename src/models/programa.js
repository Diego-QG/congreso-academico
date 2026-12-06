import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-6 · Estado y configuración del programa (una sola fila, id = 1).
// Días del congreso, salas y jornada salen de aquí y no del código del frontend.
const Programa = sequelize.define('Programa', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true
  },
  publicado: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  fechaPublicacion: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  // ['2026-11-12', '2026-11-13']
  dias: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  // ['A-101', 'B-201', 'C-305']
  salas: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  jornadaInicio: {
    type: DataTypes.STRING(5),
    allowNull: false,
    defaultValue: '08:00'
  },
  jornadaFin: {
    type: DataTypes.STRING(5),
    allowNull: false,
    defaultValue: '19:00'
  }
}, {
  tableName: 'programa',
  timestamps: true,
  underscored: true
});

export default Programa;
