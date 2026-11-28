const usuarios = require('../services/usuarios.service');
const AppError = require('../utils/errores');
const { id, texto, correo, opcion, faltante } = require('../utils/validar');

const ROLES = ['Jugador', 'Administrador'];

// POST /api/usuarios : 201
async function registrar(ctx) {
    const { nombre_usuario, correo: email, contrasena, avatar, rol, codigo_admin } = ctx.request.body;
    ctx.status = 201;
    ctx.body = await usuarios.registrar({
        nombre_usuario: texto(nombre_usuario, 'nombre_usuario', { max: 50 }),
        correo: correo(email),
        contrasena: texto(contrasena, 'contrasena', { min: 6, max: 100, recortar: false }),
        avatar: faltante(avatar) ? null : texto(avatar, 'avatar', { max: 500 }),
        rol: faltante(rol) ? 'Jugador' : opcion(rol, 'rol', ROLES),
        codigo_admin,
    });
}

// POST /api/auth/login : 200
async function login(ctx) {
    const { correo: email, contrasena } = ctx.request.body;
    const correoNormalizado = texto(email, 'correo', { max: 254 }).toLowerCase();
    const clave = texto(contrasena, 'contrasena', { max: 100, recortar: false });
    ctx.status = 200;
    ctx.body = await usuarios.login(correoNormalizado, clave);
}

// GET /api/usuarios
async function listar(ctx) {
    ctx.status = 200;
    ctx.body = await usuarios.listar();
}

// GET /api/usuarios/:usuario_id
async function obtener(ctx) {
    const usuarioId = id(ctx.params.usuario_id, 'usuario_id');
    const usuarioActual = ctx.state.user;

    if (usuarioActual.usuario_id !== usuarioId && usuarioActual.rol !== 'Administrador') {
        throw new AppError(403, 'sin_permiso', 'No tienes permiso para consultar este perfil');
    }

    ctx.status = 200;
    ctx.body = await usuarios.obtener(usuarioId);
}

// PATCH /api/usuarios/:usuario_id (el rol no se modifica)
async function actualizar(ctx) {
    const usuarioId = id(ctx.params.usuario_id, 'usuario_id');

    if (ctx.state.user.usuario_id !== usuarioId) {
        throw new AppError(403, 'sin_permiso', 'Solo puedes editar tu propio perfil');
    }

    const { nombre_usuario, correo: email, contrasena, avatar } = ctx.request.body;

    const cambios = {};
    if (nombre_usuario !== undefined) cambios.nombre_usuario = texto(nombre_usuario, 'nombre_usuario', { max: 50 });
    if (email !== undefined) cambios.correo = correo(email);
    if (contrasena !== undefined) cambios.contrasena = texto(contrasena, 'contrasena', { min: 6, max: 100, recortar: false });
    if (avatar !== undefined) cambios.avatar = avatar === null ? null : texto(avatar, 'avatar', { max: 500 });

    if (Object.keys(cambios).length === 0) {
        throw new AppError(400, 'solicitud_invalida', 'Debes enviar al menos un campo a modificar: nombre_usuario, correo, contrasena o avatar');
    }
    ctx.status = 200;
    ctx.body = await usuarios.actualizar(usuarioId, cambios);
}

// DELETE /api/usuarios/:usuario_id : 200
async function eliminar(ctx) {
    const usuarioId = id(ctx.params.usuario_id, 'usuario_id');
    const usuarioActual = ctx.state.user;

    if (usuarioActual.usuario_id !== usuarioId && usuarioActual.rol !== 'Administrador') {
        throw new AppError(403, 'sin_permiso', 'No tienes permiso para eliminar esta cuenta');
    }

    ctx.status = 200;
    ctx.body = await usuarios.eliminar(usuarioId, usuarioActual);
}

module.exports = { registrar, login, listar, obtener, actualizar, eliminar };