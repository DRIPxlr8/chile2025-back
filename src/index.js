const http = require('http');
const dotenv = require('dotenv');
const app = require('./app');
const db = require('./models');
const { verificarToken } = require('./services/auth.service');
const { iniciarSockets } = require('./sockets');

dotenv.config();

if (!process.env.JWT_SECRET?.trim()) {
  // eslint-disable-next-line no-console -- Registro operativo del servidor.
  console.error('Falta configurar JWT_SECRET');
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

db.sequelize
  .authenticate()
  .then(() => {
    // eslint-disable-next-line no-console -- Registro operativo del servidor.
    console.log('Connection to the database has been established successfully.');

    const server = http.createServer(app.callback());
    iniciarSockets(server, app, verificarToken);

    server.listen(PORT, () => {
      // eslint-disable-next-line no-console -- Registro operativo del servidor.
      console.log(`Listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    // eslint-disable-next-line no-console -- Registro operativo del servidor.
    console.error('Unable to connect to the database:', err);
    process.exit(1);
  });
