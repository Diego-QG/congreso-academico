import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-4 · Asignación de revisiones (Alonso).
// La HU-6 los usa como lista de moderadores sugeridos.
const Revisor = sequelize.define('Revisor', {
  id: {
    type: DataTypes.STRING(10),
    primaryKey: true
  },
  nombre: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  inst: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  lineas: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  }
}, {
  tableName: 'revisores',
  timestamps: true,
  underscored: true
});

export default Revisor;
