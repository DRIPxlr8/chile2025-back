const jugadores = require('../services/jugadores.service');
const { id } = require('../utils/validar');
const { jugadorAutenticado } = require('../utils/usuarioAutenticado');

// La ruta tiene el ID del recurso consultado, pero el solicitante viene del JWT.
async function consultar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = id(ctx.params.jugador_id, 'jugador_id');
    const solicitanteId = jugadorAutenticado(ctx);
    ctx.set('Cache-Control', 'no-store');
    ctx.body = await jugadores.consultar(partidaId, jugadorId, solicitanteId);
    ctx.status = 200;
}

module.exports = { consultar };