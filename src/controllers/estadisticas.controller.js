const estadisticas = require('../services/estadisticas.service');

// GET /api/estadisticas/globales
async function globales(ctx) {
    ctx.status = 200;
    ctx.body = await estadisticas.obtenerEstadisticasGlobales();
}

module.exports = { globales };