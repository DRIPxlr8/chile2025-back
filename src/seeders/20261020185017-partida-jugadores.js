'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const ahora = new Date();
    const partidas = await queryInterface.sequelize.query(
      "SELECT partida_id FROM partidas WHERE nombre_partida = 'La última frontera'",
      { type: Sequelize.QueryTypes.SELECT }
    );
    const usuarios = await queryInterface.sequelize.query(
      "SELECT usuario_id FROM usuarios WHERE nombre_usuario = 'Arkan'",
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    const partidaId = partidas[0];
    const usuarioId = usuarios[0];

    await queryInterface.bulkInsert('partida_jugadores', [
      {
        partida_id: partidaId.partida_id,
        jugador_id: usuarioId.usuario_id,
        orden_turno: 1,
        oro: 5,
        createdAt: ahora,
        updatedAt: ahora
      }
    ]);
  },

  async down (queryInterface) {
    await queryInterface.bulkDelete('partida_jugadores', null, {});
  }
};
