const { id, texto, coordenada } = require('../utils/validar');
const unidades = require('../services/unidades.service');
const { jugadorAutenticado } = require('../utils/usuarioAutenticado');
const { avisarPartida } = require('../utils/avisarPartida');

// GET /api/partidas/:partida_id/unidades
async function listar(ctx) {
    ctx.body = await unidades.listar(id(ctx.params.partida_id, 'partida_id'));
    ctx.status = 200;
}

// GET /api/partidas/:partida_id/unidades/:unidad_id
async function consultar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const unidadId = id(ctx.params.unidad_id, 'unidad_id');
    ctx.body = await unidades.consultar(partidaId, unidadId);
    ctx.status = 200;
}

// POST /api/partidas/:partida_id/unidades
// { "jugador_id": 12, "tipo_unidad": "arquero", "casilla_destino": { "x": 2, "y": 6 } }
async function reclutar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    const tipoUnidad = texto(ctx.request.body?.tipo_unidad, 'tipo_unidad');
    const destino = coordenada(ctx.request.body?.casilla_destino, 'casilla_destino');
    ctx.body = await unidades.reclutar(partidaId, jugadorId, tipoUnidad, destino);
    ctx.status = 201;
    avisarPartida(ctx, partidaId);
}

// PATCH /api/partidas/:partida_id/unidades/:unidad_id
// { "jugador_id": 12, "casilla_destino": { "x": 3, "y": 5 } }
async function mover(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const unidadId = id(ctx.params.unidad_id, 'unidad_id');
    const jugadorId = jugadorAutenticado(ctx);
    const destino = coordenada(ctx.request.body?.casilla_destino, 'casilla_destino');
    ctx.body = await unidades.mover(partidaId, jugadorId, unidadId, destino);
    ctx.status = 200;
    avisarPartida(ctx, partidaId);
}

module.exports = { listar, consultar, reclutar, mover };