const { sequelize, Usuario, Partida, PartidaJugador, Casilla, Unidad, Mejora, CronicaEvento } = require('../models');
const AppError = require('../utils/errores');
const { ORO_INICIAL } = require('../config/reglas');
const cronica = require('./cronica.service');
const tablero = require('./tablero.service');

const ESTADOS = ['en_espera', 'en_progreso', 'finalizada'];
const ROL_ADMIN = 'Administrador';

async function buscarUsuario(usuarioId, transaction) {
    const usuario = await Usuario.findByPk(usuarioId, { transaction });
    if (!usuario) throw new AppError(404, 'usuario_no_encontrado', `No existe un usuario con id ${usuarioId}`);
    return usuario;
}

async function buscarPartida(partidaId, transaction) {
    const partida = await Partida.findByPk(partidaId, { transaction });
    if (!partida) throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);
    return partida;
}

// No se permite participar en dos partidas activas al mismo tiempo.
async function exigirSinPartidaActiva(jugadorId, transaction) {
    const participaciones = await PartidaJugador.findAll({ where: { jugador_id: jugadorId }, transaction });
    for (const participacion of participaciones) {
        const partida = await Partida.findByPk(participacion.partida_id, { transaction });
        if (partida && (partida.estado === 'en_espera' || partida.estado === 'en_progreso')) {
            throw new AppError(409, 'jugador_ya_tiene_partida_activa',
                `El jugador ${jugadorId} ya tiene la partida ${partida.partida_id} activa`,
                { partida_id: partida.partida_id });
        }
    }
}

async function crear(jugadorId, nombrePartida) {
    return sequelize.transaction(async (transaction) => {
        const usuario = await buscarUsuario(jugadorId, transaction);
        await exigirSinPartidaActiva(jugadorId, transaction);

        const partida = await Partida.create({
            nombre_partida: nombrePartida, estado: 'en_espera', turno_actual: 1, creador_id: jugadorId,
        }, { transaction });
        await PartidaJugador.create({
            partida_id: partida.partida_id, jugador_id: jugadorId, orden_turno: 1, oro: ORO_INICIAL,
        }, { transaction });
        await cronica.registrar(partida.partida_id, 1,
            `${usuario.nombre_usuario} creó la partida "${nombrePartida}"`, transaction,
            { actorId: jugadorId, tipoAccion: 'crear_partida' });

        return { partida_id: partida.partida_id, estado: partida.estado, creador_id: jugadorId };
    });
}

async function listar(estado) {
    const partidas = await Partida.findAll({ where: estado ? { estado } : {}, order: [['partida_id', 'DESC']] });
    const usuarios = await Usuario.findAll();
    return partidas.map((p) => {
        const creador = usuarios.find((u) => u.usuario_id === p.creador_id);
        return {
            partida_id: p.partida_id,
            nombre_partida: p.nombre_partida,
            estado: p.estado,
            creador_id: p.creador_id,
            nombre_creador: creador ? creador.nombre_usuario : null,
        };
    });
}

async function obtener(partidaId) {
    const partida = await buscarPartida(partidaId);
    return {
        partida_id: partida.partida_id,
        nombre_partida: partida.nombre_partida,
        estado: partida.estado,
        turno_actual: partida.turno_actual,
        jugador_en_turno: partida.jugador_en_turno,
        creador_id: partida.creador_id,
        ganador_id: partida.ganador_id,
    };
}

async function cancelar(partidaId, solicitanteId) {
    return sequelize.transaction(async (transaction) => {
        const partida = await buscarPartida(partidaId, transaction);
        const solicitante = await buscarUsuario(solicitanteId, transaction);

        if (solicitante.rol !== ROL_ADMIN) {
            if (partida.creador_id !== solicitanteId) {
                throw new AppError(403, 'sin_permiso', 'Solo el creador o un administrador puede eliminar esta partida');
            }
            if (partida.estado !== 'en_espera') {
                throw new AppError(409, 'partida_no_esta_en_espera', 'Solo se puede cancelar una partida que está en espera');
            }
        }

        const donde = { where: { partida_id: partidaId }, transaction };
        await Casilla.destroy(donde);
        await Mejora.destroy(donde);
        await Unidad.destroy(donde);
        await CronicaEvento.destroy(donde);
        await PartidaJugador.destroy(donde);
        await partida.destroy({ transaction });
        return { partida_id: partidaId, eliminado: true };
    });
}

async function unirse(partidaId, jugadorId) {
    return sequelize.transaction(async (transaction) => {
        const partida = await buscarPartida(partidaId, transaction);
        const usuario = await buscarUsuario(jugadorId, transaction);

        const participantes = await PartidaJugador.findAll({ where: { partida_id: partidaId }, transaction });
        if (participantes.length >= 2) {
            throw new AppError(409, 'partida_llena', `La partida ${partidaId} ya tiene dos jugadores`);
        }
        if (partida.estado !== 'en_espera') {
            throw new AppError(409, 'partida_no_esta_en_espera', `La partida ${partidaId} no está en espera`);
        }
        await exigirSinPartidaActiva(jugadorId, transaction);

        await PartidaJugador.create({
            partida_id: partidaId, jugador_id: jugadorId, orden_turno: 2, oro: ORO_INICIAL,
        }, { transaction });
        const { primerJugadorId } = await tablero.prepararPartida(partida, transaction);
        await partida.update({
            estado: 'en_progreso', turno_actual: 1, jugador_en_turno: primerJugadorId,
        }, { transaction });

        const creador = await buscarUsuario(primerJugadorId, transaction);
        await cronica.registrar(partidaId, 1,
            `${usuario.nombre_usuario} se unió y la partida comenzó. Turno de ${creador.nombre_usuario}`,
            transaction, { actorId: jugadorId, tipoAccion: 'unirse_partida' });

        return {
            partida_id: partidaId,
            estado: partida.estado,
            turno_actual: partida.turno_actual,
            jugador_en_turno: partida.jugador_en_turno,
        };
    });
}

module.exports = { ESTADOS, crear, listar, obtener, cancelar, unirse };