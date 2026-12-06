import 'dotenv/config';
import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';

import { prepararBaseDeDatos } from './src/config/preparar.js';
import usuariosRouter from './src/routes/usuarios.routes.js';
import asignacionesRouter from './src/routes/asignaciones.routes.js';
import errorHandler from './src/middlewares/errorHandler.js';
import edicionRouter from './src/routes/edicionRoutes.js';

const app = express();

app.use(bodyParser.json());
// Sin FRONTEND_URL acepta cualquier origen; con ella, solo el del front.
const origen = process.env.FRONTEND_URL?.replace(/\/+$/, '');
app.use(cors(origen ? { origin: origen } : undefined));

// En Vercel no corre un servidor propio (index.js), así que las tablas se
// verifican aquí, una sola vez por instancia, antes de atender la petición.
let baseLista;
app.use(async (req, res, next) => {
  baseLista ??= prepararBaseDeDatos().catch((error) => {
    baseLista = undefined; // para reintentar en la siguiente petición
    throw error;
  });
  await baseLista;
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'OK' });
});

app.use('/usuarios', usuariosRouter);
app.use('/asignaciones', asignacionesRouter);
app.use('/edicion', edicionRouter);
app.use(errorHandler);

export default app;
