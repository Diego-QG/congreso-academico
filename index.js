import app from './app.js';
import sequelize from './src/config/database.js';

async function main() {
  try {
    // "npm run init" borra y vuelve a crear las tablas.
    await sequelize.sync({ force: process.argv[2] === 'init' });

    const PORT = process.env.PORT || 3005;

    app.listen(PORT, () => {
      console.log('Aplicación corriendo en el puerto ' + PORT);
    });
  } catch (error) {
    console.error(error);
  }
}

// En Vercel solo se exporta la app; no se abre un puerto.
if (!process.env.VERCEL) {
  main();
}

export default app;
