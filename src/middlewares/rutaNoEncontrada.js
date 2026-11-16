const AppError = require('../utils/errores');
module.exports = async function rutaNoEncontrada(ctx) {
    throw new AppError(404, 'ruta_no_encontrada', `No existe la ruta ${ctx.method} ${ctx.path}`, {
        metodo: ctx.method,
        ruta: ctx.path,
    });
};