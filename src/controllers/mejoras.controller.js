const { id, texto } = require('../utils/validar');
const mejoras = require('../services/mejoras.service');
const { jugadorAutenticado } = require('../utils/usuarioAutenticado');
const { avisarPartida } = require('../utils/avisarPartida');

// GET /api/tipos-mejora
async function catalogo(ctx) {
    ctx.body = await mejoras.obtenerCatalogo();
    ctx.status = 200;
}

// GET /api/partidas/:partida_id/mejoras?jugador_id=12
async function listar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    ctx.set('Cache-Control', 'no-store');
    ctx.body = await mejoras.listarVisibles(partidaId, jugadorId);
    ctx.status = 200;
}

// POST /api/partidas/:partida_id/mejoras { "jugador_id": 12, "tipo_mejora": "espada_acero" }
async function comprar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    const tipoMejora = texto(ctx.request.body?.tipo_mejora, 'tipo_mejora');
    ctx.body = await mejoras.comprar(partidaId, jugadorId, tipoMejora);
    ctx.status = 201;
    avisarPartida(ctx, partidaId);
}

// PUT /api/partidas/:partida_id/unidades/:unidad_id/mejoras/:mejora_id { "jugador_id": 12 }
async function equipar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const unidadId = id(ctx.params.unidad_id, 'unidad_id');
    const mejoraId = id(ctx.params.mejora_id, 'mejora_id');
    const jugadorId = jugadorAutenticado(ctx);
    ctx.body = await mejoras.equipar(partidaId, jugadorId, unidadId, mejoraId);
    ctx.status = 200;
    avisarPartida(ctx, partidaId);
}

module.exports = { catalogo, listar, comprar, equipar };