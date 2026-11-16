const partidas = require('../services/partidas.service');
const estadoJuego = require('../services/estado.service');
const { id, texto, opcion, faltante } = require('../utils/validar');
const { jugadorAutenticado } = require('../utils/usuarioAutenticado');
const { avisarPartida } = require('../utils/avisarPartida');

// POST /api/partidas -> 201
async function crear(ctx) {
    const jugadorId = jugadorAutenticado(ctx);
    const nombre = texto(ctx.request.body?.nombre_partida, 'nombre_partida');
    ctx.body = await partidas.crear(jugadorId, nombre);
    ctx.status = 201;
}

// GET /api/partidas?estado=en_espera
async function listar(ctx) {
    const { estado } = ctx.query;
    ctx.body = await partidas.listar(faltante(estado) ? undefined : opcion(estado, 'estado', partidas.ESTADOS));
    ctx.status = 200;
}

// GET /api/partidas/:partida_id
async function obtener(ctx) {
    ctx.body = await partidas.obtener(id(ctx.params.partida_id, 'partida_id'));
    ctx.status = 200;
}
// GET /api/partidas/:partida_id/estado?jugador_id=12
async function estado(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    ctx.set('Cache-Control', 'no-store');
    ctx.body = await estadoJuego.consultarEstado(partidaId, jugadorId);
    ctx.status = 200;
}

// DELETE /api/partidas/:partida_id?jugador_id=12
async function cancelar(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const solicitanteId = jugadorAutenticado(ctx);
    ctx.body = await partidas.cancelar(partidaId, solicitanteId);
    ctx.status = 200;
    avisarPartida(ctx, partidaId);
}

// POST /api/partidas/:partida_id/jugadores  { "jugador_id": 18 } -> 201
async function unirse(ctx) {
    const partidaId = id(ctx.params.partida_id, 'partida_id');
    const jugadorId = jugadorAutenticado(ctx);
    ctx.body = await partidas.unirse(partidaId, jugadorId);
    ctx.status = 201;
    avisarPartida(ctx, partidaId);
}

module.exports = { crear, listar, obtener, estado, cancelar, unirse };