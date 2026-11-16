'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('partidas', {
      partida_id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      nombre_partida: {
        allowNull: false,
        type: Sequelize.STRING(100)
      },
      estado: {
        allowNull: false,
        defaultValue: 'en_espera',
        type: Sequelize.STRING
      },
      turno_actual: {
        allowNull: false,
        defaultValue: 1,
        type: Sequelize.INTEGER
      },
      creador_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'usuarios', key: 'usuario_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      jugador_en_turno: {
        allowNull: true,
        type: Sequelize.INTEGER,
        references: { model: 'usuarios', key: 'usuario_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      ganador_id: {
        allowNull: true,
        type: Sequelize.INTEGER,
        references: { model: 'usuarios', key: 'usuario_id' },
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
    await queryInterface.dropTable('partidas');
  }
};