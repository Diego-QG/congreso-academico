import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-5 · Revisión y dictamen (Diego). Un solo dictamen por trabajo.
// La HU-6 lo lee para saber qué trabajos fueron aceptados.
const Dictamen = sequelize.define('Dictamen', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  trabajoId: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true
  },
  // aceptado · aceptado_con_observaciones · rechazado
  decision: {
    type: DataTypes.STRING(30),
    allowNull: false
  },
  retroalimentacion: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: ''
  },
  fecha: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  // publicado · borrador
  estado: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'publicado'
  }
}, {
  tableName: 'dictamenes',
  timestamps: true,
  underscored: true
});

export default Dictamen;
