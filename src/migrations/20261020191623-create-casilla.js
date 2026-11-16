'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('casillas', {
      casilla_id: {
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
      x: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      y: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      dueno_id: {
        allowNull: true,
        type: Sequelize.INTEGER,
        references: { model: 'usuarios', key: 'usuario_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      es_mina_oro: {
        allowNull: false,
        defaultValue: false,
        type: Sequelize.BOOLEAN
      },
      unidad_id: {
        allowNull: true,
        unique: true,
        type: Sequelize.INTEGER,
        references: { model: 'unidades', key: 'unidad_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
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
    await queryInterface.addConstraint('casillas', {
      fields: ['partida_id', 'x', 'y'],
      type: 'unique',
      name: 'casillas_partida_x_y_unico'
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('casillas');
  }
};