'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface) {
    const sequelize = queryInterface.sequelize;
    const ahora = new Date();

    //se hace todo dentro de una transacción para asegurar que todo se ejecute correctamente
    await sequelize.transaction(async (transaction) => {
      //primero se obtienen los ids de los usuarios demo1 y demo2
      const resultadoUsuario = await sequelize.query(
        `SELECT usuario_id, nombre_usuario FROM usuarios WHERE nombre_usuario IN ('demo1', 'demo2')`,
        { transaction }
      );
      
      const usuarios = resultadoUsuario[0];
      const demo1 = usuarios.find(usuario => usuario.nombre_usuario === 'demo1');
      const demo2 = usuarios.find(usuario => usuario.nombre_usuario === 'demo2');
      
      if (!demo1 || !demo2) {
        throw new Error('No se encontraron los usuarios demo1 y demo2');
      }

      //si la partida demo ya existe se aborta, para no duplicarla
      const resultadoExistente = await sequelize.query(
        `SELECT 1 FROM partidas WHERE nombre_partida = 'Partida demo'`,
        { transaction }
      );
      if (resultadoExistente[0].length > 0) {
        throw new Error('La partida demo ya existe, deshaz el seeder antes de volver a correrlo');
      }

      //luego se inserta la partida demo y se obtiene su id
      const resultadoPartidas = await sequelize.query(
        `INSERT INTO partidas (nombre_partida, estado, turno_actual, creador_id, jugador_en_turno, ganador_id, "createdAt", "updatedAt")
        VALUES (:nombre, 'en_progreso', 1, :creador, :creador, NULL, :ahora, :ahora) RETURNING partida_id`,
        {
          replacements: { 
            nombre: 'Partida demo',
            creador: demo1.usuario_id,
            ahora
          },
          transaction
        }
      );

      const partidas = resultadoPartidas[0];
      const partidaId = partidas[0].partida_id;
      
      //luego se insertan los jugadores en la tabla de la partida y se les asigna el oro inicial
      await queryInterface.bulkInsert('partida_jugadores', [
        {
          partida_id: partidaId,
          jugador_id: demo1.usuario_id,
          orden_turno: 1,
          oro: 2,
          "createdAt": ahora,
          "updatedAt": ahora
        },
        {
          partida_id: partidaId,
          jugador_id: demo2.usuario_id,
          orden_turno: 2,
          oro: 5,
          "createdAt": ahora,
          "updatedAt": ahora
        }
      ], { transaction  });

      //luego se insertan las unidades de cada jugador en la tabla unidades y se guardan sus ids en un objeto para luego asignarlas a las casillas correspondientes
      const disposicion = ['caballero', 'arquero', 'mago', 'caballero'];
      const unidadPorCasilla = {};

      const filasIniciales = [
        {jugadorId: demo1.usuario_id, y: 1},
        {jugadorId: demo2.usuario_id, y: 6}
      ];
      
      for (const {jugadorId, y} of filasIniciales) {
        for (let i = 0; i < disposicion.length; i++) {
          const resultadoUnidades = await sequelize.query(
            `INSERT INTO unidades (partida_id, jugador_id, tipo, "createdAt", "updatedAt")
            VALUES (:partidaId, :jugadorId, :tipo, :ahora, :ahora) RETURNING unidad_id`,
            {
              replacements: { 
                partidaId,
                jugadorId,
                tipo: disposicion[i],
                ahora
              },
              transaction
            }
          );

          const unidades = resultadoUnidades[0];
          unidadPorCasilla[`${i + 2},${y}`] = unidades[0].unidad_id;
        }
      }

      //luego se insertan las casillas en la tabla casillas
      const minas = ['3,3', '4,3', '3,4', '4,4'];
      const casillas = [];

      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          let dueno = null;

          if (y <= 1) dueno = demo1.usuario_id;
          else if (y >= 6) dueno = demo2.usuario_id;

          casillas.push({
            partida_id: partidaId,
            x,
            y,
            dueno_id: dueno,
            es_mina_oro: minas.includes(`${x},${y}`),
            unidad_id: unidadPorCasilla[`${x},${y}`] || null,
            "createdAt": ahora,
            "updatedAt": ahora
          });
        }
      }
      
      await queryInterface.bulkInsert('casillas', casillas, { transaction });

      //luego se insertan las mejoras en la tabla mejoras
      await queryInterface.bulkInsert('mejoras', [
        {
          partida_id: partidaId,
          jugador_id: demo1.usuario_id,
          tipo: 'espada_acero',
          unidad_id: null,
          "createdAt": ahora,
          "updatedAt": ahora
        }
      ], { transaction  });

      //finalmente se insertan los eventos iniciales en la tabla de crónica
      await queryInterface.bulkInsert('cronica_eventos', [
        {
          partida_id: partidaId,
          turno: 1,
          descripcion: 'Comenzó la partida, el jugador demo1 tiene el turno.',
          "createdAt": ahora,
          "updatedAt": ahora
        },
        {
          partida_id: partidaId,
          turno: 1,
          descripcion: 'demo1 compró una espada de acero',
          "createdAt": ahora,
          "updatedAt": ahora
        }
      ], { transaction });
    });
  },

  async down (queryInterface) {
    //al borrar la partida, las claves foráneas con CASCADE borran sus casillas, unidades, mejoras, crónica y participantes
    await queryInterface.bulkDelete('partidas', { nombre_partida: 'Partida demo' });
  }
};
