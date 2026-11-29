/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('partida_jugadores', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      partida_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'partidas', key: 'partida_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      jugador_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: 'usuarios', key: 'usuario_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      orden_turno: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      oro: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
    await queryInterface.addConstraint('partida_jugadores', { // un jugador no puede estar dos veces en la misma partida
      fields: ['partida_id', 'jugador_id'],
      type: 'unique',
      name: 'partida_jugadores_partida_jugador_unico',
    });
    await queryInterface.addConstraint('partida_jugadores', { // dentro de una partida no pueden existir dos jugadores con el mismo orden
      fields: ['partida_id', 'orden_turno'],
      type: 'unique',
      name: 'partida_jugadores_partida_orden_unico',
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('partida_jugadores');
  },
};
