import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// Revisores de la edición. Los asigna la HU-4, evalúan en la HU-5 y la HU-6
// los sugiere como moderadores. usuarioId los enlaza con su cuenta (HU-1).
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
  },
  // Cuenta (tabla usuarios) del revisor: así la HU-5 sabe qué asignaciones son "mías".
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    unique: true
  }
}, {
  tableName: 'revisores',
  timestamps: true,
  underscored: true
});

export default Revisor;
