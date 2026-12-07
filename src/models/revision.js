import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// Una revisión por asignación
const Revision = sequelize.define('Revision', {
  id: {
    type: DataTypes.STRING(15),
    primaryKey: true
  },
  asignacionId: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true
  },
  trabajoId: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  revisorId: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  // borrador
  estado: {
    type: DataTypes.STRING(10),
    allowNull: false,
    defaultValue: 'borrador'
  },
  // Lista con un elemento por criterio
  puntajes: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  comentarioAutor: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: ''
  },
  observacionComite: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: ''
  },
  // acepta
  recomendacion: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: ''
  },
  fechaEnvio: {
    type: DataTypes.DATEONLY,
    allowNull: true
  }
}, {
  tableName: 'revisiones',
  underscored: true
});

export default Revision;