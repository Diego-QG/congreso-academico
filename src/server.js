import 'dotenv/config';
import app from './app.js';
import sequelize from './config/database.js';

const port = Number(process.env.PORT || 3000);

try {
  await sequelize.authenticate();
  console.log('Base de datos SQLite conectada.');

  app.listen(port, () => {
    console.log(`Servidor listo en http://localhost:${port}`);
  });
} catch (error) {
  console.error('No se pudo conectar a la base de datos:', error);
  process.exit(1);
}
