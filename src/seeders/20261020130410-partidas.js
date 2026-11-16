'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface) {
    const ahora = new Date();
    const resultados = await queryInterface.sequelize.query(
      "SELECT usuario_id FROM usuarios WHERE nombre_usuario = 'Arkan'",
      { type: queryInterface.sequelize.QueryTypes.SELECT } //de esta forma quitamos los metadatos para quedarnos solo con los resultados de la consulta
    );

    const arkan = resultados[0]; //obtenemos el primer resultado, que es el usuario Arkan 

    await queryInterface.bulkInsert('partidas', [
      {
        nombre_partida: 'La última frontera',
        estado: 'en_espera',
        turno_actual: 1,
        creador_id: arkan.usuario_id,
        jugador_en_turno: null,
        ganador_id: null,
        createdAt: ahora,
        updatedAt: ahora
      }
    ]);
  },

  async down (queryInterface) {
    await queryInterface.bulkDelete('partidas', null, {});
  }
};
