'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('auditorias_baja_usuarios', {
      auditoria_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      administrador_id: { type: Sequelize.INTEGER, allowNull: false },
      usuario_eliminado_id: { type: Sequelize.INTEGER, allowNull: false },
      operacion: { type: Sequelize.STRING(50), allowNull: false },
      fecha: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('auditorias_baja_usuarios');
  },
};