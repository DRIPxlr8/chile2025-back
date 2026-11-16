'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('unidades', {
      unidad_id: {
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
      jugador_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'usuarios', key: 'usuario_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      tipo: {
        allowNull: false,
        type: Sequelize.STRING,
        references: { model: 'tipos_unidad', key: 'tipo' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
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
    await queryInterface.dropTable('unidades');
  }
};