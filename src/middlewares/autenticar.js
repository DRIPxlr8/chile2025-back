const { verificarToken } = require("../services/auth.service");

const autenticar = async (ctx, next) => {
    const authorization = ctx.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];

    const usuario = await verificarToken(token);
    ctx.state.user = usuario;

    await next();
};

module.exports = { autenticar };