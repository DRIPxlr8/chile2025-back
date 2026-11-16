const AppError = require('../utils/errores');

const CODIGOS_UNICOS = {
    correo: 'correo_ya_registrado',
    nombre_usuario: 'nombre_usuario_ya_registrado',
    orden_turno: 'partida_llena',
};

function traducir(err) {
    if (err instanceof AppError) {
        return { status: err.status, body: err.toJSON() };
    }

    if (err.name === 'SequelizeUniqueConstraintError') {
        const campos = Object.keys(err.fields || {});
        const campo = campos.find((c) => CODIGOS_UNICOS[c]);
        return {
            status: 409,
            body: {
                error: campo ? CODIGOS_UNICOS[campo] : 'registro_duplicado',
                mensaje: 'Ya existe un registro con esos datos',
            },
        };
    }

    if (err.name === 'SequelizeValidationError') {
        const campos = (err.errors || []).map((e) => ({ campo: e.path, mensaje: e.message }));
        return {
            status: 400,
            body: { error: 'solicitud_invalida', mensaje: 'Los datos no cumplen las validaciones', campos },
        };
    }

    if (err.name === 'SequelizeForeignKeyConstraintError') {
        console.error('ERROR DE CLAVE FORÁNEA:', {
            tabla: err.table,
            restriccion: err.parent?.constraint,
            detalle: err.parent?.detail,
            codigo: err.parent?.code
        });

        return {
            status: 409,
            body: {
                error: 'recurso_en_uso',
                mensaje: 'La operación afecta a datos relacionados'
            },
        };
    }

    // JSON malformado: koa-bodyparser lanza un SyntaxError con status 400 (sin `type` ni `expose`)
    if (err.name === 'SyntaxError' && err.status === 400) {
        return {
            status: 400,
            body: { error: 'solicitud_invalida', mensaje: 'El cuerpo de la solicitud no es un JSON válido' },
        };
    }
    // Otros errores 4xx del body parser (por ejemplo, un cuerpo demasiado grande)
    if (err.status >= 400 && err.status < 500) {
        return {
            status: err.status,
            body: { error: 'solicitud_invalida', mensaje: 'La solicitud no es válida' },
        };
    }

    console.error(err);
    return {
        status: 500,
        body: { error: 'error_interno', mensaje: 'Error interno del servidor' },
    };
}

module.exports = async function manejarErrores(ctx, next) {
    try {
        await next();
    } catch (err) {
        const { status, body } = traducir(err);
        ctx.status = status;
        ctx.body = body;
    }
};