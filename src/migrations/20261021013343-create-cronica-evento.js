'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('cronica_eventos', {
      cronica_id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      partida_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'partidas', key: 'partida_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      turno: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      descripcion: {
        allowNull: false,
        type: Sequelize.TEXT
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
    await queryInterface.dropTable('cronica_eventos');
  }
};