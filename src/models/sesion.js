import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// HU-6 · Programa del congreso (Sacha)
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

const Sesion = sequelize.define('Sesion', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(80),
    allowNull: false
  },
  eje: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  // AAAA-MM-DD (DATEONLY devuelve el texto tal cual, sin zona horaria)
  fecha: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  // HH:MM como texto: el frontend calcula con ese formato
  horaInicio: {
    type: DataTypes.STRING(5),
    allowNull: false,
    validate: { is: HORA }
  },
  horaFin: {
    type: DataTypes.STRING(5),
    allowNull: false,
    validate: { is: HORA }
  },
  sala: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  moderador: {
    type: DataTypes.STRING(120),
    allowNull: false
  }
}, {
  tableName: 'sesiones',
  timestamps: true,
  underscored: true
});

export default Sesion;
