import 'dotenv/config';
import { Sequelize } from 'sequelize';
import pg from 'pg';

const sequelize = new Sequelize(
  process.env.DB_NAME, // congreso-academico
  process.env.DB_USER, // postgres
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST, // localhost
    port: process.env.DB_PORT, // 5432
    dialect: 'postgres',
    dialectModule: pg,
    logging: false,
  }
);

export default sequelize;