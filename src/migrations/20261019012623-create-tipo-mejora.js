'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tipos_mejora', {
      tipo: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.STRING
      },
      atributo: {
        allowNull: false,
        type: Sequelize.STRING
      },
      bono: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      precio: {
        allowNull: false,
        type: Sequelize.INTEGER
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
    await queryInterface.dropTable('tipos_mejora');
  }
};