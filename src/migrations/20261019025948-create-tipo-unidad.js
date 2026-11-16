'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tipos_unidad', {
      tipo: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.STRING
      },
      ataque_base: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      defensa_base: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      ventaja_contra: {
        allowNull: false,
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
    await queryInterface.dropTable('tipos_unidad');
  }
};