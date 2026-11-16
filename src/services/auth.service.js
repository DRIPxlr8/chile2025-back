const jwt = require("jsonwebtoken");
const { Usuario } = require("../models");
const AppError = require("../utils/errores");

async function verificarToken(token) {
    if (!process.env.JWT_SECRET) {
        throw new Error("Falta configurar JWT_SECRET");
    }

    if (typeof token !== "string" || !token.trim()) {
        throw new AppError(401, "token_requerido", "Debes iniciar sesión");
    }

    let datosToken;

    try {
        datosToken = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
        });
    } catch {
        throw new AppError(
            401,
            "token_invalido",
            "La sesión no es válida o ha expirado"
        );
    }

    const { usuario_id, rol, exp } = datosToken;

    if (
        !Number.isInteger(usuario_id) ||
        usuario_id <= 0 ||
        !rol ||
        !Number.isFinite(exp)
    ) {
        throw new AppError(401, "token_invalido", "La sesión no es válida");
    }

    const usuario = await Usuario.findByPk(usuario_id);

    if (!usuario || usuario.rol !== rol) {
        throw new AppError(401, "token_invalido", "La sesión no es válida");
    }

    return {
        usuario_id: usuario.usuario_id,
        rol: usuario.rol,
        exp,
    };
}

module.exports = { verificarToken };