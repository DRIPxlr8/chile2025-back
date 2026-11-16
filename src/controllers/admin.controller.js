const { Partida } = require('../models');

async function resumen(ctx) {
    const partidasActivas = await Partida.count({
        where: { estado: 'en_progreso' }
    });

    ctx.body = { partidas_activas: partidasActivas };
}

module.exports = { resumen };