const { Casilla, Usuario } = require('../models');
const { ESTADOS_PARTIDA, TOTAL_CASILLAS, UMBRAL_VICTORIA } = require('../config/reglas');
const cronica = require('./cronica.service');

// Contamos las casillas en PostgreSQL dentro de la transacción de la jugada.
async function contarTerritorio(partidaId, participantes, transaction) {
    const casillas = await Casilla.findAll({ where: { partida_id: partidaId }, transaction });
    const conteos = {};
    for (const jugador of participantes) conteos[jugador.jugador_id] = 0;
    for (const casilla of casillas) {
        if (Object.prototype.hasOwnProperty.call(conteos, casilla.dueno_id)) {
            conteos[casilla.dueno_id] += 1;
        }
    }
    return conteos;
}

// Devuelve null cuando la partida debe continuar.
async function revisarVictoria(partidaId, participantes, transaction) {
    const territorio = await contarTerritorio(partidaId, participantes, transaction);
    const [primero, segundo] = participantes;
    const a = territorio[primero.jugador_id];
    const b = territorio[segundo.jugador_id];
    const objetivo = Math.ceil(TOTAL_CASILLAS * UMBRAL_VICTORIA); // 39 de 64

    if (a === 0 && b === 0) {
        return { ganadorId: null, motivo: 'ambos jugadores perdieron todo su territorio' };
    }
    if (a >= objetivo) return { ganadorId: primero.jugador_id, motivo: `conquistar ${objetivo} casillas` };
    if (b >= objetivo) return { ganadorId: segundo.jugador_id, motivo: `conquistar ${objetivo} casillas` };
    if (a === 0) return { ganadorId: segundo.jugador_id, motivo: 'el rival se quedó sin territorio' };
    if (b === 0) return { ganadorId: primero.jugador_id, motivo: 'el rival se quedó sin territorio' };
    return null;
}

// Se utiliza solo al cerrar el turno 40 y después de un posible evento.
async function desempatarAlLimite(partidaId, participantes, transaction) {
    const territorio = await contarTerritorio(partidaId, participantes, transaction);
    const [primero, segundo] = participantes;
    const a = territorio[primero.jugador_id];
    const b = territorio[segundo.jugador_id];

    if (a !== b) {
        return {
            ganadorId: a > b ? primero.jugador_id : segundo.jugador_id,
            motivo: 'tener más casillas al finalizar el turno 40',
        };
    }
    if (primero.oro !== segundo.oro) {
        return {
            ganadorId: primero.oro > segundo.oro ? primero.jugador_id : segundo.jugador_id,
            motivo: 'desempatar por oro al finalizar el turno 40',
        };
    }
    return { ganadorId: null, motivo: 'igualdad en casillas y oro al finalizar el turno 40' };
}

// Al finalizar, se conserva el turno de cierre y no hay jugador activo.
async function finalizarPartida(partida, resultado, transaction) {
    await partida.update({
        estado: ESTADOS_PARTIDA.FINALIZADA,
        ganador_id: resultado.ganadorId,
        jugador_en_turno: null,
    }, { transaction });

    let descripcion;
    if (resultado.ganadorId === null) {
        descripcion = `La partida terminó en empate: ${resultado.motivo}`;
    } else {
        const ganador = await Usuario.findByPk(resultado.ganadorId, { transaction });
        descripcion = `${ganador.nombre_usuario} ganó la partida por ${resultado.motivo}`;
    }
    await cronica.registrar(partida.partida_id, partida.turno_actual, descripcion,
        transaction, { tipoAccion: 'resultado_partida' });
}

module.exports = { contarTerritorio, revisarVictoria, desempatarAlLimite, finalizarPartida };