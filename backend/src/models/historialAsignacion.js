import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const HistorialAsignacion = sequelize.define('HistorialAsignacion', {
  accion: { type: DataTypes.STRING(12), allowNull: false }, // asignada · retirada · reasignada
  trabajoId: { type: DataTypes.STRING(10), allowNull: false },
  revisorId: { type: DataTypes.STRING(10), allowNull: false },
  nuevoId: { type: DataTypes.STRING(10) },
  motivo: { type: DataTypes.TEXT },
  fecha: { type: DataTypes.DATEONLY, allowNull: false }
}, {
  tableName: 'historial_asignaciones',
  underscored: true
});

export default HistorialAsignacion;
