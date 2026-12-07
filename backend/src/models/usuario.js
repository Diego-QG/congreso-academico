import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Usuario = sequelize.define('Usuario', {
  nombres: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellidos: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true
  },
  institucion: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  rolParticipacion: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  carrera: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  codigoAlumno: {
    type: DataTypes.STRING(30),
    allowNull: true
  },
  lineasInteres: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  passwordHash: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  aceptaBases: {
    type: DataTypes.BOOLEAN,
    allowNull: false
  },
  emailVerificado: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  tokenRecuperacionHash: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  tokenRecuperacionVence: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'usuarios',
  timestamps: true,
  underscored: true
});

export default Usuario;