const dotenv = require('dotenv');

dotenv.config();

const puerto = Number(process.env.DB_PORT || 5432);

const renderDatabase = process.env.RENDER_DATABASE_URL;
if (renderDatabase) {
  const url = new URL(renderDatabase);
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol)
    || !/^dpg-[a-z0-9-]+$/.test(url.hostname)
    || url.search
  ) {
    throw new Error('RENDER_DATABASE_URL debe ser la URL interna de Render');
  }
}

if (process.env.NODE_ENV === 'production' && !renderDatabase && !process.env.DB_SSL_CA) {
  throw new Error('DB_SSL_CA es obligatorio en producción');
}

const certificadoCA = process.env.DB_SSL_CA
  ? process.env.DB_SSL_CA.replace(/\\n/g, '\n')
  : undefined;

module.exports = {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: puerto,
    dialect: 'postgres',
  },
  test: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: `${process.env.DB_NAME}_test`,
    host: process.env.DB_HOST,
    port: puerto,
    dialect: 'postgres',
  },
  production: renderDatabase ? {
    use_env_variable: 'RENDER_DATABASE_URL',
    dialect: 'postgres',
    seederStorage: 'sequelize',
  } : {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: puerto,
    dialect: 'postgres',
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: true,
        ca: certificadoCA,
      },
    },
  },
};
