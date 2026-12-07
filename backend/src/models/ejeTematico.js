import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const EjeTematico = sequelize.define('EjeTematico', {
  edicionId: { type: DataTypes.INTEGER, allowNull: false },
  nombre: { type: DataTypes.STRING(150), allowNull: false },
  descripcion: { type: DataTypes.TEXT, allowNull: true },
  responsable: { type: DataTypes.STRING(150), allowNull: true }
}, {
  tableName: 'ejes_tematicos',
  timestamps: true,
  underscored: true
});

export default EjeTematico;