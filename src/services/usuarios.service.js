const { sequelize, Usuario, PartidaJugador, AuditoriaBajaUsuario } = require('../models');
const AppError = require('../utils/errores');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const ROL_ADMIN = 'Administrador';
const SALT_ROUNDS = 12; // cantidad de rondas para el hash de la contraseña

// se agrega la validacion de los 72 bytes de longituda para asegurar que la contraseña no exceda el limite de bcrypt
const validarLongitudContrasena = (contrasena) => {
    if (Buffer.byteLength(contrasena, "utf8") > 72) {
        throw new AppError(
            400,
            "solicitud_invalida",
            "La contraseña no puede superar los 72 bytes."
        );
    }
};


// Nunca incluye la contraseña
function serializar(usuario) {
    return {
        usuario_id: usuario.usuario_id,
        nombre_usuario: usuario.nombre_usuario,
        correo: usuario.correo,
        rol: usuario.rol,
    };
}

async function buscarUsuario(usuarioId, opciones) {
    const usuario = await Usuario.findByPk(usuarioId, opciones);
    if (!usuario) throw new AppError(404, 'usuario_no_encontrado', `No existe un usuario con id ${usuarioId}`);
    return usuario;
}

// 409 antes de insertar (la restricción única de la BD queda como respaldo).
// idActual: al modificar un usuario, su propio registro no cuenta como duplicado.
async function verificarUnicidad({ correo, nombre_usuario }, idActual = null) {
    if (correo !== undefined) {
        const existente = await Usuario.findOne({ where: { correo } });
        if (existente && existente.usuario_id !== idActual) {
            throw new AppError(409, 'correo_ya_registrado', 'El correo ya está registrado');
        }
    }
    if (nombre_usuario !== undefined) {
        // El nombre no distingue mayúsculas: "Arkan" y "arkan" cuentan como el mismo nombre
        const usuarios = await Usuario.findAll();
        const repetido = usuarios.find(
            (u) => u.nombre_usuario.toLowerCase() === nombre_usuario.toLowerCase() && u.usuario_id !== idActual,
        );
        if (repetido) throw new AppError(409, 'nombre_usuario_ya_registrado', 'El nombre de usuario ya está en uso');
    }
}

// registrar. El código de administrador se valida contra CODIGO_ADMIN del .env
async function registrar({ nombre_usuario, correo, contrasena, avatar, rol, codigo_admin }) {
    validarLongitudContrasena(contrasena);

    if (rol === ROL_ADMIN && (!process.env.CODIGO_ADMIN || codigo_admin !== process.env.CODIGO_ADMIN)) {
        throw new AppError(403, 'codigo_admin_invalido', 'El código de administrador es incorrecto');
    }
    await verificarUnicidad({ correo, nombre_usuario });

    const hashPassword = await bcrypt.hash(contrasena, SALT_ROUNDS);
    const usuario = await Usuario.create({
        nombre_usuario,
        correo,
        contrasena: hashPassword,
        avatar,
        rol,
    });
    return serializar(usuario);
}

// login
async function login(correo, contrasena) {
    validarLongitudContrasena(contrasena);
    const usuario = await Usuario.findOne({ where: { correo } });
    if (!usuario || !(await bcrypt.compare(contrasena, usuario.contrasena))) {
        throw new AppError(401, 'credenciales_invalidas', 'Correo o contraseña incorrectos');
    }

    const token = jwt.sign(
        { usuario_id: usuario.usuario_id, rol: usuario.rol },
        process.env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '2h' },
    );

    return {
        usuario_id: usuario.usuario_id,
        nombre_usuario: usuario.nombre_usuario,
        rol: usuario.rol,
        token,
    };
}

async function listar() {
    const usuarios = await Usuario.findAll({ order: [['usuario_id', 'ASC']] });
    return usuarios.map(serializar);
}

async function obtener(usuarioId) {
    return serializar(await buscarUsuario(usuarioId));
}

// actualización parcial. El rol no se puede cambiar
async function actualizar(usuarioId, { nombre_usuario, correo, contrasena, avatar }) {
    const usuario = await buscarUsuario(usuarioId);
    const cambios = {};
    if (nombre_usuario !== undefined) cambios.nombre_usuario = nombre_usuario;
    if (correo !== undefined) cambios.correo = correo;
    if (contrasena !== undefined) {
        validarLongitudContrasena(contrasena);
        cambios.contrasena = await bcrypt.hash(contrasena, SALT_ROUNDS);
    }
    if (avatar !== undefined) cambios.avatar = avatar;

    await verificarUnicidad({ correo, nombre_usuario }, usuario.usuario_id);
    await usuario.update(cambios); // aquí corren las validaciones del modelo
    return serializar(usuario);
}

// no se elimina un usuario que participa (o creó) partidas: el creador también es participante
async function eliminar(usuarioId, usuarioActual) {
    return sequelize.transaction(async (transaction) => {
        const usuario = await buscarUsuario(usuarioId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        const cantidadPartidas = await PartidaJugador.count({
            where: { jugador_id: usuario.usuario_id },
            transaction,
        });

        if (cantidadPartidas > 0) {
            throw new AppError(
                409,
                'usuario_tiene_partidas',
                `El usuario ${usuarioId} tiene partidas asociadas y no puede eliminarse`,
                { cantidad_partidas: cantidadPartidas },
            );
        }

        await usuario.destroy({ transaction });

        if (usuarioActual.rol === ROL_ADMIN) {
            await AuditoriaBajaUsuario.create({
                administrador_id: usuarioActual.usuario_id,
                usuario_eliminado_id: usuarioId,
                operacion: 'baja_usuario',
                fecha: new Date(),
            }, { transaction });
        }

        return { usuario_id: usuarioId, eliminado: true };
    });
}

module.exports = { registrar, login, listar, obtener, actualizar, eliminar };