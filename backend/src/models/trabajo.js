import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-3 · Envío de trabajos (Carlos).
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
    allowNull: true
  },
  resumen: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  palabrasClave: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  documentoUrl: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  eje: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  tipo: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  estado: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: 'Borrador'
  },
  autorUsuarioId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  edicionId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  autor: {
    type: DataTypes.JSON,
    allowNull: false
  },
  coautores: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  // Correo del autor de correspondencia (el autor principal o un coautor)
  autorCorrespondencia: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
}, {
  tableName: 'trabajos',
  timestamps: true,
  underscored: true
});

export default Trabajo;
