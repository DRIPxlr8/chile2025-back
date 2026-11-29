const bcrypt = require('bcrypt');

const SALT_ROUNDS = 12;

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const ahora = new Date();

    const usuariosDemo = [
      {
        nombre_usuario: 'admin', correo: 'admin@reino.cl', contrasena: 'admin123', rol: 'Administrador', avatar: null, createdAt: ahora, updatedAt: ahora,
      },
      {
        nombre_usuario: 'Arkan', correo: 'arkan@reino.cl', contrasena: '123456', rol: 'Jugador', avatar: null, createdAt: ahora, updatedAt: ahora,
      },
      {
        nombre_usuario: 'Lyria', correo: 'lyria@reino.cl', contrasena: '123456', rol: 'Jugador', avatar: null, createdAt: ahora, updatedAt: ahora,
      },
      {
        nombre_usuario: 'demo1', correo: 'demo1@reino.cl', contrasena: '123456', rol: 'Jugador', avatar: null, createdAt: ahora, updatedAt: ahora,
      },
      {
        nombre_usuario: 'demo2', correo: 'demo2@reino.cl', contrasena: '123456', rol: 'Jugador', avatar: null, createdAt: ahora, updatedAt: ahora,
      },
      {
        nombre_usuario: 'baja_demo',
        correo: 'baja.demo@reino.cl',
        contrasena: '123456',
        rol: 'Jugador',
        avatar: null,
        createdAt: ahora,
        updatedAt: ahora,
      },
    ];

    const usuariosConHash = await Promise.all(
      usuariosDemo.map(async (usuario) => ({
        ...usuario,
        contrasena: await bcrypt.hash(usuario.contrasena, SALT_ROUNDS),
      })),
    );

    await queryInterface.bulkInsert('usuarios', usuariosConHash);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('usuarios', null, {});
  },
};
