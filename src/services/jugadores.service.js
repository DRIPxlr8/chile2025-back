const { Partida, PartidaJugador, Mejora } = require('../models');
const AppError = require('../utils/errores');

async function buscarPartida(partidaId) {
    const partida = await Partida.findByPk(partidaId);
    if (!partida) throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);
    return partida;
}

// Fila del jugador en la partida, o null si no participa
async function buscarParticipante(partidaId, jugadorId) {
    return PartidaJugador.findOne({ where: { partida_id: partidaId, jugador_id: jugadorId } });
}

// Objeto "Mi estado" oro, orden de turno e inventario (mejoras sin equipar) privado.
async function miEstado(participante) {
    const inventario = await Mejora.findAll({
        where: { partida_id: participante.partida_id, jugador_id: participante.jugador_id, unidad_id: null },
        order: [['mejora_id', 'ASC']],
    });
    return {
        jugador_id: participante.jugador_id,
        oro: participante.oro,
        orden_turno: participante.orden_turno,
        inventario_mejoras: inventario.map((m) => m.mejora_id),
    };
}

// solo el propio jugador puede ver su oro y su inventario
async function consultar(partidaId, jugadorId, solicitanteId) {
    await buscarPartida(partidaId);
    if (solicitanteId !== jugadorId) {
        throw new AppError(403, 'recurso_privado', 'El oro y el inventario de otro jugador son privados');
    }
    const participante = await buscarParticipante(partidaId, jugadorId);
    if (!participante) {
        throw new AppError(403, 'jugador_no_pertenece_a_partida', `El jugador ${jugadorId} no participa en la partida ${partidaId}`);
    }
    return miEstado(participante);
}

module.exports = { consultar };