const { Partida, PartidaJugador } = require('../models');
const AppError = require('../utils/errores');
const { id } = require('../utils/validar');

async function soloParticipante(ctx, next, permitirEnEspera = false) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const partida = await Partida.findByPk(partidaId);

    if (!partida) {
        throw new AppError(404, 'partida_no_encontrada', 'La partida no existe');
    }

    if (permitirEnEspera && partida.estado === 'en_espera') { //cualquier usuario autenticado puede consultar el detalle de una partida en espera
        await next();
        return;
    }

    const participante = await PartidaJugador.findOne({
        where: {
            partida_id: partidaId,
            jugador_id: ctx.state.user.usuario_id,
        },
    });

    if (!participante) {
        throw new AppError(403, 'jugador_no_pertenece_a_partida', 'No participas en esta partida');
    }

    await next();
}

async function verDetallePartida(ctx, next) { //para verificar si el usuario es participante de la partida antes de obtenerla
    await soloParticipante(ctx, next, true);
}

module.exports = { soloParticipante, verDetallePartida };