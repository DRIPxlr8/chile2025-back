require('dotenv').config();

const Koa = require('koa');
const cors = require('@koa/cors');
const bodyParser = require('koa-bodyparser');
const routes = require('./routes');
const orm = require('./models');
const logger = require('./middlewares/logger');
const manejarErrores = require('./middlewares/manejarErrores');
const rutaNoEncontrada = require('./middlewares/rutaNoEncontrada');

// Crear instancia de Koa
const app = new Koa();

app.context.orm = orm; // agregar ORM al contexto de Koa

app.use(logger);

app.use(manejarErrores);

app.use(cors({ origin: process.env.FRONTEND_URL }));

app.use(bodyParser({ enableTypes: ['json'] }));

app.use(routes.routes());

app.use(rutaNoEncontrada);

module.exports = app;
