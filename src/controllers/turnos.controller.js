const { id } = require('../utils/validar');
const AppError = require('../utils/errores');
const turnos = require('../services/turnos.service');
const { jugadorAutenticado } = require('../utils/usuarioAutenticado');
const { avisarPartida } = require('../utils/avisarPartida');

// PATCH /api/partidas/:partida_id/turno { "jugador_id": 12 }
async function pasarTurno(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    ctx.body = await turnos.pasarTurno(partidaId, jugadorId);
    ctx.status = 200;
    avisarPartida(ctx, partidaId);
}

// POST /api/partidas/:partida_id/rendicion { "jugador_id": 12, "confirmado": true }
async function rendirse(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    if (ctx.request.body?.confirmado !== true) {
        throw new AppError(400, 'solicitud_invalida', 'Debes confirmar la rendición con confirmado: true', {
            campos: [{ campo: 'confirmado', mensaje: 'Debe ser true' }],
        });
    }
    ctx.body = await turnos.rendirse(partidaId, jugadorId);
    ctx.status = 200;
    avisarPartida(ctx, partidaId);
}

module.exports = { pasarTurno, rendirse };