const { sequelize, Partida, PartidaJugador, Casilla, Unidad, Usuario } = require('../models');
const AppError = require('../utils/errores');
const { ESTADOS_PARTIDA, ORO_POR_CASILLA, ORO_POR_MINA, CADA_CUANTOS_TURNOS, MAX_TURNOS } = require('../config/reglas');
const cierre = require('./cierre.service');
const eventos = require('./eventos.service');
const cronica = require('./cronica.service');

// Comprueba pertenencia y estado, pero no turno: rendirse está permitido sin tenerlo.
async function validarParticipante(partidaId, jugadorId, transaction) {
    const partida = await Partida.findByPk(partidaId, {
        transaction,
        lock: transaction?.LOCK?.UPDATE || (transaction ? 'UPDATE' : undefined),
    });
    if (!partida) {
        throw new AppError(
            404,
            'partida_no_encontrada',
            `No existe una partida con id ${partidaId}`
        );
    }
    const participantes = await PartidaJugador.findAll({
        where: { partida_id: partidaId },
        transaction,
    });
    const jugador = participantes.find((p) => p.jugador_id === jugadorId);
    const rival = participantes.find((p) => p.jugador_id !== jugadorId);
    if (!jugador) {
        throw new AppError(
            403,
            'jugador_no_pertenece_a_partida',
            `El jugador ${jugadorId} no participa en la partida ${partidaId}`
        );
    }
    if (partida.estado !== ESTADOS_PARTIDA.EN_PROGRESO || !rival) {
        throw new AppError(
            422,
            'partida_no_en_progreso',
            `La partida ${partidaId} no está en progreso`
        );
    }
    return { partida, jugador, rival };
}

async function validarJugada(partidaId, jugadorId, transaction) {
    const contexto = await validarParticipante(partidaId, jugadorId, transaction);
    if (contexto.partida.jugador_en_turno !== jugadorId) {
        throw new AppError(422, 'fuera_de_turno', `No es el turno del jugador ${jugadorId}`);
    }
    return contexto;
}

async function calcularIngreso(partidaId, jugadorId, transaction) {
    const casillas = await Casilla.findAll({
        where: { partida_id: partidaId, dueno_id: jugadorId }, transaction,
    });
    let ingreso = 0;
    for (const casilla of casillas) {
        ingreso += ORO_POR_CASILLA;
        if (casilla.es_mina_oro) ingreso += ORO_POR_MINA;
    }
    return ingreso;
}

// Esta función compartida se usa al pasar, mover, reclutar y equipar.
// Todas las lecturas y escrituras permanecen en la transacción iniciada por B1.
async function cambiarTurno(partida, rival, transaction) {
    const partidaId = partida.partida_id;
    const participantes = await PartidaJugador.findAll({ where: { partida_id: partidaId }, transaction });

    // 1. Victoria inmediata por conquista o pérdida de todo el territorio.
    let resultado = await cierre.revisarVictoria(partidaId, participantes, transaction);
    if (resultado) {
        await cierre.finalizarPartida(partida, resultado, transaction);
        return;
    }

    // 2. Al cerrar los turnos 5, 10, 15... se sortea un evento fortuito.
    if (partida.turno_actual % CADA_CUANTOS_TURNOS === 0) {
        await eventos.resolverEvento(partida, participantes, transaction);
        resultado = await cierre.revisarVictoria(partidaId, participantes, transaction);
        if (resultado) {
            await cierre.finalizarPartida(partida, resultado, transaction);
            return;
        }
    }

    // 3. Turno 40: comparar territorio y luego oro; empate si persiste la igualdad.
    if (partida.turno_actual >= MAX_TURNOS) {
        resultado = await cierre.desempatarAlLimite(partidaId, participantes, transaction);
        await cierre.finalizarPartida(partida, resultado, transaction);
        return;
    }

    // 4. Si no terminó, dar ingreso y pasar el turno al rival.
    const entrante = participantes.find((p) => p.jugador_id === rival.jugador_id);
    const ingreso = await calcularIngreso(partidaId, rival.jugador_id, transaction);
    const magos = await Unidad.findAll({
        where: { partida_id: partidaId, jugador_id: rival.jugador_id, tipo: 'mago' }, transaction,
    });
    const bonoMagos = eventos.calcularBonoMagos(magos.length);
    const oroRestante = entrante.oro + ingreso + bonoMagos;
    await entrante.update({ oro: oroRestante }, { transaction });
    await partida.update({
        turno_actual: partida.turno_actual + 1,
        jugador_en_turno: rival.jugador_id,
    }, { transaction });
    const usuario = await Usuario.findByPk(rival.jugador_id, { transaction });
    const textoMagos = bonoMagos > 0 ? ' y recibió un bono de magos' : '';
    await cronica.registrar(partidaId, partida.turno_actual,
        `${usuario.nombre_usuario} comenzó su turno y recibió ingresos por territorio${textoMagos}`,
        transaction, {
            actorId: rival.jugador_id,
            tipoAccion: 'ingreso_oro',
            detallePrivado: {
                monto_oro: ingreso + bonoMagos,
                ingreso_territorio: ingreso,
                bono_magos: bonoMagos,
                oro_restante: oroRestante,
            },
        });
}

function resumenTurno(partida) {
    return {
        partida_id: partida.partida_id,
        estado: partida.estado,
        turno_actual: partida.turno_actual,
        jugador_en_turno: partida.jugador_en_turno,
        ganador_id: partida.ganador_id,
    };
}

async function pasarTurno(partidaId, jugadorId) {
    return sequelize.transaction(async (transaction) => {
        const { partida, rival } = await validarJugada(partidaId, jugadorId, transaction);
        const usuario = await Usuario.findByPk(jugadorId, { transaction });
        await cronica.registrar(partidaId, partida.turno_actual,
            `${usuario.nombre_usuario} pasó el turno`, transaction,
            { actorId: jugadorId, tipoAccion: 'pasar_turno' });
        await cambiarTurno(partida, rival, transaction);
        return resumenTurno(partida);
    });
}

async function rendirse(partidaId, jugadorId) {
    return sequelize.transaction(async (transaction) => {
        const { partida, rival } = await validarParticipante(partidaId, jugadorId, transaction);
        await partida.update({
            estado: ESTADOS_PARTIDA.FINALIZADA,
            ganador_id: rival.jugador_id,
            jugador_en_turno: null,
        }, { transaction });
        const usuario = await Usuario.findByPk(jugadorId, { transaction });
        await cronica.registrar(partida.partida_id, partida.turno_actual,
            `${usuario.nombre_usuario} se rindió`, transaction,
            { actorId: jugadorId, tipoAccion: 'rendicion' });
        return resumenTurno(partida);
    });
}

module.exports = { validarParticipante, validarJugada, cambiarTurno, resumenTurno, pasarTurno, rendirse };