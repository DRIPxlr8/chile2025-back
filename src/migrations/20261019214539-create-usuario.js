'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('usuarios', {
      usuario_id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      nombre_usuario: {
        allowNull: false,
        unique: true,
        type: Sequelize.STRING(50)
      },
      correo: {
        allowNull: false,
        unique: true,
        type: Sequelize.STRING(200)
      },
      contrasena: {
        allowNull: false,
        type: Sequelize.STRING
      },
      rol: {
        allowNull: false,
        defaultValue: 'Jugador',
        type: Sequelize.STRING
      },
      avatar: {
        allowNull: true,
        type: Sequelize.STRING
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('usuarios');
  }
};