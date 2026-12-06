import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const TipoTrabajo = sequelize.define('TipoTrabajo', {
  edicionId: { type: DataTypes.INTEGER, allowNull: false },
  nombre: { type: DataTypes.STRING(100), allowNull: false },
  extension: { type: DataTypes.STRING(100), allowNull: true },
  formato: { type: DataTypes.STRING(100), allowNull: true },
  admite: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  maximo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }
}, {
  tableName: 'tipos_trabajo',
  timestamps: true,
  underscored: true
});

export default TipoTrabajo;