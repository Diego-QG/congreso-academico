import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-3 · Envío de trabajos (Carlos).
// Por ahora el API solo los lee (la HU-6 los necesita para armar el programa).
// El id conserva el formato del contrato de datos (T031, T042…) porque las
// asignaciones y revisiones ya lo usan.
const Trabajo = sequelize.define('Trabajo', {
  id: {
    type: DataTypes.STRING(10),
    primaryKey: true
  },
  codigo: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true
  },
  titulo: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  eje: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  tipo: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  estado: {
    type: DataTypes.STRING(30),
    allowNull: false
  },
  // { nombre, inst }
  autor: {
    type: DataTypes.JSON,
    allowNull: false
  },
  // [{ nombre, inst, revisorId? }]
  coautores: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  }
}, {
  tableName: 'trabajos',
  timestamps: true,
  underscored: true
});

export default Trabajo;
