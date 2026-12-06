import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// Nombres de campos según docs/contrato-datos.md (los usa la HU-5).
const Asignacion = sequelize.define('Asignacion', {
  id: { type: DataTypes.STRING(10), primaryKey: true },
  trabajoId: { type: DataTypes.STRING(10), allowNull: false },
  revisorId: { type: DataTypes.STRING(10), allowNull: false },
  fecha: { type: DataTypes.DATEONLY, allowNull: false },
  estado: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'pendiente' }
}, {
  tableName: 'asignaciones',
  underscored: true,
  // Un revisor no puede estar dos veces en el mismo trabajo.
  indexes: [{ unique: true, fields: ['trabajo_id', 'revisor_id'] }]
});

export default Asignacion;
