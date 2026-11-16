const { Partida, Casilla, Unidad, PartidaJugador } = require('../models');
const AppError = require('../utils/errores');
const { casillaPublica, tableroPublico } = require('../utils/serializadores');

async function buscarPartida(partidaId) {
    const partida = await Partida.findByPk(partidaId);
    if (!partida) throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);
    return partida;
}

async function buscarCasilla(partidaId, x, y) {
    const casilla = await Casilla.findOne({ where: { partida_id: partidaId, x, y } });
    if (!casilla) {
        throw new AppError(404, 'casilla_no_encontrada', `No existe la casilla (${x},${y}) en la partida ${partidaId}`);
    }
    return casilla;
}

// La posición de una unidad se guarda en la casilla (casilla.unidad_id): null significa casilla vacía
async function unidadEnCasilla(casilla) {
    if (casilla.unidad_id === null) return null;
    return Unidad.findByPk(casilla.unidad_id);
}

// todas las casillas de la partida
async function listar(partidaId) {
    await buscarPartida(partidaId);
    const casillas = await Casilla.findAll({ where: { partida_id: partidaId }, order: [['y', 'ASC'], ['x', 'ASC']] });
    return tableroPublico(casillas);
}

// una casilla
async function consultar(partidaId, x, y) {
    await buscarPartida(partidaId);
    return casillaPublica(await buscarCasilla(partidaId, x, y));
}

/**
 * dueno_id: id de un jugador de la partida, o null para dejarla neutral
 * unidad_id: coloca esa unidad en la casilla (deja vacía la que ocupaba), o null para vaciar la casilla
 * dueno_id y unidad_id son independientes entre sí.
 */
async function actualizar(partidaId, x, y, { dueno_id, unidad_id }) {
    await buscarPartida(partidaId);
    const casilla = await buscarCasilla(partidaId, x, y);

    // Primero se valida todo, después se escribe
    if (dueno_id !== undefined && dueno_id !== null) {
        const participante = await PartidaJugador.findOne({ where: { partida_id: partidaId, jugador_id: dueno_id } });
        if (!participante) {
            throw new AppError(400, 'solicitud_invalida', `El jugador ${dueno_id} no participa en la partida ${partidaId}`, {
                campos: [{ campo: 'dueno_id', mensaje: 'No participa en la partida' }],
            });
        }
    }
    let unidad = null;
    if (unidad_id !== undefined && unidad_id !== null) {
        unidad = await Unidad.findOne({ where: { unidad_id, partida_id: partidaId } });
        if (!unidad) {
            throw new AppError(404, 'unidad_no_encontrada', `No existe una unidad con id ${unidad_id} en la partida ${partidaId}`);
        }
        if (casilla.unidad_id !== null && casilla.unidad_id !== unidad.unidad_id) {
            throw new AppError(409, 'casilla_ocupada', `La casilla (${x},${y}) ya tiene otra unidad`);
        }
    }

    if (dueno_id !== undefined) casilla.dueno_id = dueno_id;
    if (unidad_id === null) casilla.unidad_id = null;
    if (unidad !== null && casilla.unidad_id !== unidad.unidad_id) {
        // Una unidad ocupa una sola casilla, se deja vacía la anterior antes de asignar la nueva
        await Casilla.update({ unidad_id: null }, { where: { partida_id: partidaId, unidad_id: unidad.unidad_id } });
        casilla.unidad_id = unidad.unidad_id;
    }
    await casilla.save();
    return casillaPublica(casilla);
}

module.exports = { buscarCasilla, unidadEnCasilla, listar, consultar, actualizar };