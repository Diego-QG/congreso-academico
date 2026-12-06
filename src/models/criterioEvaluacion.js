import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const CriterioEvaluacion = sequelize.define('CriterioEvaluacion', {
  edicionId: { type: DataTypes.INTEGER, allowNull: false },
  nombre: { type: DataTypes.STRING(150), allowNull: false },
  descripcion: { type: DataTypes.TEXT, allowNull: true },
  peso: { type: DataTypes.INTEGER, allowNull: false }
}, {
  tableName: 'criterios_evaluacion',
  timestamps: true,
  underscored: true
});

export default CriterioEvaluacion;