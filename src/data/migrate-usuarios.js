import 'dotenv/config';
import sequelize from '../config/database.js';
import '../models/usuario.js';

try {
  await sequelize.sync();
  console.log('Tabla de usuarios creada o verificada.');
} catch (error) {
  console.error('No se pudo crear la tabla de usuarios:', error);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}