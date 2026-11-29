const NOMBRE = 'Partida demo finalizada';

module.exports = {
  async up(queryInterface) {
    const { sequelize } = queryInterface;
    const { SELECT } = sequelize.QueryTypes;
    await sequelize.transaction(async (transaction) => {
      const opciones = { type: SELECT, transaction };
      const [plantilla] = await sequelize.query(
        `SELECT partida_id, creador_id FROM partidas
         WHERE nombre_partida = 'Partida demo' ORDER BY partida_id LIMIT 1`,
        opciones,
      );
      if (!plantilla) throw new Error('Carga la partida demo antes de la partida finalizada.');

      const [yaCreada] = await sequelize.query(
        'SELECT partida_id FROM partidas WHERE nombre_partida = :nombre LIMIT 1',
        { ...opciones, replacements: { nombre: NOMBRE } },
      );
      if (yaCreada) return;

      const ahora = new Date();
      const [[nueva]] = await sequelize.query(
        `INSERT INTO partidas
           (nombre_partida, estado, turno_actual, creador_id, ganador_id, "createdAt", "updatedAt")
         VALUES (:nombre, 'finalizada', 2, :ganador, :ganador, :ahora, :ahora)
         RETURNING partida_id`,
        { transaction, replacements: { nombre: NOMBRE, ganador: plantilla.creador_id, ahora } },
      );
      const replacements = { partida: nueva.partida_id, plantilla: plantilla.partida_id, ahora };
      await sequelize.query(
        `INSERT INTO partida_jugadores (partida_id, jugador_id, orden_turno, oro, "createdAt", "updatedAt")
         SELECT :partida, jugador_id, orden_turno, oro, :ahora, :ahora
         FROM partida_jugadores WHERE partida_id = :plantilla`,
        { transaction, replacements },
      );
      await sequelize.query(
        `INSERT INTO casillas (partida_id, x, y, dueno_id, es_mina_oro, "createdAt", "updatedAt")
         SELECT :partida, x, y, dueno_id, es_mina_oro, :ahora, :ahora
         FROM casillas WHERE partida_id = :plantilla`,
        { transaction, replacements },
      );
      await queryInterface.bulkInsert('cronica_eventos', [{
        partida_id: nueva.partida_id,
        turno: 2,
        descripcion: 'demo1 ganó la partida de demostración por rendición del rival.',
        tipo_accion: 'resultado_partida',
        createdAt: ahora,
        updatedAt: ahora,
      }], { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('partidas', { nombre_partida: NOMBRE, estado: 'finalizada' });
  },
};
