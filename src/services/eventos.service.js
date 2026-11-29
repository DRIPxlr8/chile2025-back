const {
  Casilla, Unidad, Mejora, Usuario,
} = require('../models');
const {
  PROBABILIDAD_EVENTO,
  ORO_BENDICION,
  MAX_CASILLAS_INCURSION,
  PROBABILIDAD_MAGO,
  MAX_BONO_MAGOS,
} = require('../config/reglas');
const cronica = require('./cronica.service');

// Una tirada independiente por mago que siga vivo (una fila en unidades).
function calcularBonoMagos(cantidadMagos, azar = Math.random) {
  let bono = 0;
  for (let i = 0; i < cantidadMagos; i += 1) {
    if (azar() < PROBABILIDAD_MAGO && bono < MAX_BONO_MAGOS) bono += 1;
  }
  return bono;
}

// Selecciona 1 o 2 casillas distintas del participante, si las tiene.
async function aplicarIncursion(partidaId, jugadorId, transaction, azar) {
  const candidatas = await Casilla.findAll({
    where: { partida_id: partidaId, dueno_id: jugadorId },
    transaction,
  });
  const cantidad = Math.min(candidatas.length, Math.floor(azar() * MAX_CASILLAS_INCURSION) + 1);

  /* eslint-disable no-await-in-loop -- Respeta el orden de las FK. */
  for (let i = 0; i < cantidad; i += 1) {
    const indice = Math.floor(azar() * candidatas.length);
    const casilla = candidatas.splice(indice, 1)[0]; // impide repetir la casilla
    if (casilla.unidad_id !== null) {
      await Mejora.destroy({ where: { unidad_id: casilla.unidad_id }, transaction });
      const unidadId = casilla.unidad_id;
      await casilla.update({ unidad_id: null, dueno_id: null }, { transaction });
      await Unidad.destroy({ where: { unidad_id: unidadId, partida_id: partidaId }, transaction });
    } else {
      await casilla.update({ dueno_id: null }, { transaction });
    }
  }
  /* eslint-enable no-await-in-loop */
  return cantidad;
}

// Solo se llama después de cerrar un turno múltiplo de 5.
async function resolverEvento(partida, participantes, transaction, azar = Math.random) {
  if (azar() >= PROBABILIDAD_EVENTO) return null;

  if (azar() < 0.5) {
    let totalCasillas = 0;
    /* eslint-disable no-restricted-syntax, no-await-in-loop -- Orden de las tiradas. */
    for (const jugador of participantes) {
      totalCasillas += await aplicarIncursion(
        partida.partida_id,
        jugador.jugador_id,
        transaction,
        azar,
      );
    }
    /* eslint-enable no-restricted-syntax, no-await-in-loop */
    await cronica.registrar(
      partida.partida_id,
      partida.turno_actual,
      `Evento fortuito: una incursión neutralizó ${totalCasillas} casillas`,
      transaction,
      { tipoAccion: 'evento_incursion' },
    );
    return 'incursion';
  }

  // Mantener el aviso compartido y registrar un ingreso privado para cada beneficiario.
  await cronica.registrar(
    partida.partida_id,
    partida.turno_actual,
    'Evento fortuito: una bendición otorgó recursos a ambos jugadores',
    transaction,
    { tipoAccion: 'evento_bendicion' },
  );
  /* eslint-disable no-restricted-syntax, no-await-in-loop -- Orden de los ingresos. */
  for (const jugador of participantes) {
    const oroRestante = jugador.oro + ORO_BENDICION;
    await jugador.update({ oro: oroRestante }, { transaction });
    const usuario = await Usuario.findByPk(jugador.jugador_id, { transaction });
    await cronica.registrar(
      partida.partida_id,
      partida.turno_actual,
      `${usuario.nombre_usuario} recibió recursos por la bendición`,
      transaction,
      {
        actorId: jugador.jugador_id,
        tipoAccion: 'ingreso_bendicion',
        detallePrivado: { monto_oro: ORO_BENDICION, oro_restante: oroRestante },
      },
    );
  }
  /* eslint-enable no-restricted-syntax, no-await-in-loop */
  return 'bendicion';
}

module.exports = { calcularBonoMagos, resolverEvento };
