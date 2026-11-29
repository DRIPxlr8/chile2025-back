const { Casilla, Unidad, PartidaJugador } = require('../models');
const AppError = require('../utils/errores');
const {
  TAMANO_TABLERO, MINAS_ORO, FILAS, DESPLIEGUE_INICIAL,
} = require('../config/reglas');

const clave = (x, y) => `${x},${y}`;

/** Fila jugador_id dueño: la fila de despliegue y la fila trasera de cada jugador. */
function duenoPorFila(jugadorPorOrden) {
  const dueno = {};
  Object.entries(FILAS).forEach(([orden, { despliegue, trasera }]) => {
    dueno[despliegue] = jugadorPorOrden[orden];
    dueno[trasera] = jugadorPorOrden[orden];
  });
  return dueno;
}

async function prepararPartida(partida, transaction) {
  const partidaId = partida.partida_id;

  const yaPreparada = await Casilla.findOne({ where: { partida_id: partidaId }, transaction });
  if (yaPreparada) {
    throw new AppError(409, 'partida_ya_preparada', `La partida ${partidaId} ya tiene su tablero`);
  }

  const participantes = await PartidaJugador.findAll({
    where: { partida_id: partidaId }, transaction,
  });
  const jugadorPorOrden = {};
  participantes.forEach((p) => { jugadorPorOrden[p.orden_turno] = p.jugador_id; });
  if (participantes.length !== 2 || !jugadorPorOrden[1] || !jugadorPorOrden[2]) {
    throw new AppError(409, 'partida_incompleta', `La partida ${partidaId} necesita dos jugadores para prepararse`);
  }

  // Unidades iniciales se crean primero porque las casillas las referencian
  const unidadEn = {}; // "x,y" unidad_id
  let unidades = 0;
  /* eslint-disable no-restricted-syntax, no-await-in-loop -- Inserciones ordenadas. */
  for (const orden of [1, 2]) {
    const y = FILAS[orden].despliegue;
    for (const { x, tipo } of DESPLIEGUE_INICIAL) {
      const unidad = await Unidad.create({
        partida_id: partidaId, jugador_id: jugadorPorOrden[orden], tipo,
      }, { transaction });
      unidadEn[clave(x, y)] = unidad.unidad_id;
      unidades += 1;
    }
  }

  // Las 64 casillas
  const dueno = duenoPorFila(jugadorPorOrden);
  let casillas = 0;
  for (let y = 0; y < TAMANO_TABLERO; y += 1) {
    for (let x = 0; x < TAMANO_TABLERO; x += 1) {
      await Casilla.create({
        partida_id: partidaId,
        x,
        y,
        dueno_id: dueno[y] || null,
        es_mina_oro: MINAS_ORO.some((mina) => mina.x === x && mina.y === y),
        unidad_id: unidadEn[clave(x, y)] || null,
      }, { transaction });
      casillas += 1;
    }
  }

  /* eslint-enable no-restricted-syntax, no-await-in-loop */
  return { primerJugadorId: jugadorPorOrden[1], casillas, unidades };
}

module.exports = { prepararPartida };
