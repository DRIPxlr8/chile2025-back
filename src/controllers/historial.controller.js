const historial = require('../services/historial.service');
const { jugadorAutenticado } = require('../utils/usuarioAutenticado');

// GET /api/me/historial. No acepta IDs de otros usuarios en la solicitud.
async function consultar(ctx) {
    const usuarioId = jugadorAutenticado(ctx);
    ctx.set('Cache-Control', 'no-store');
    ctx.body = await historial.consultar(usuarioId);
    ctx.status = 200;
}

module.exports = { consultar };