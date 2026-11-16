const { id } = require('../utils/validar');
const cronica = require('../services/cronica.service');

// GET /api/partidas/:partida_id/cronica
async function listar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');

    ctx.status = 200;
    ctx.body = await cronica.listarHistorial(partidaId);
}

module.exports = { listar };