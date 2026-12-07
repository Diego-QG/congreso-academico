import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Edicion = sequelize.define('Edicion', {
  nombre: { type: DataTypes.STRING(200), allowNull: false },
  anio: { type: DataTypes.STRING(4), allowNull: false },
  sede: { type: DataTypes.STRING(255), allowNull: false },
  descripcion: { type: DataTypes.TEXT, allowNull: true },
  estado: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: 'En preparación'
  },
  fechaRecepcion: { type: DataTypes.DATEONLY, allowNull: true },
  horaRecepcion: { type: DataTypes.STRING(5), allowNull: true },
  fechaRevision: { type: DataTypes.DATEONLY, allowNull: true },
  horaRevision: { type: DataTypes.STRING(5), allowNull: true },
  fechaResultados: { type: DataTypes.DATEONLY, allowNull: true },
  horaResultados: { type: DataTypes.STRING(5), allowNull: true }
}, {
  tableName: 'ediciones',
  timestamps: true,
  underscored: true
});

export default Edicion;