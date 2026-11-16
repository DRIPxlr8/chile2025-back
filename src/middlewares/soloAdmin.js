const AppError = require('../utils/errores');

async function soloAdmin(ctx, next) {
    if (ctx.state.user?.rol !== 'Administrador') {
        throw new AppError(403, 'sin_permiso', 'Se requiere el rol Administrador');
    }
    await next();
}

module.exports = { soloAdmin };