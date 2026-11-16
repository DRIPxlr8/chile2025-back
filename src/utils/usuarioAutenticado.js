const AppError = require('./errores');

// El ID de quien actúa viene del JWT verificado por el middleware autenticar.
function jugadorAutenticado(ctx) {
    const fuentes = [ctx.request.body || {}, ctx.query || {}];
    for (const datos of fuentes) {
        if (Object.prototype.hasOwnProperty.call(datos, 'jugador_id') ||
            Object.prototype.hasOwnProperty.call(datos, 'solicitante_id')) {
            throw new AppError(400, 'solicitud_invalida', 'No envíes jugador_id ni solicitante_id: se obtienen de la sesión');
        }
    }

    const usuarioId = ctx.state.user?.usuario_id;
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        throw new AppError(401, 'token_invalido', 'Debes iniciar sesión');
    }
    return usuarioId;
}

module.exports = { jugadorAutenticado };