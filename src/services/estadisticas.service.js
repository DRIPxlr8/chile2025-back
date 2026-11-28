const { Partida, PartidaJugador, Usuario } = require('../models');
const { ESTADOS_PARTIDA } = require('../config/reglas');

function redondearUnDecimal(valor) {
    return Math.round(valor * 10) / 10;
}

function crearFila(participante) {
    return {
        jugador_id: participante.jugador_id,
        nombre_usuario: participante.jugador.nombre_usuario,
        partidas_jugadas: 0,
        victorias: 0,
        empates: 0,
        derrotas: 0,
    };
}

async function obtenerEstadisticasGlobales() {
    const partidas = await Partida.findAll({
        where: { estado: ESTADOS_PARTIDA.FINALIZADA },
        attributes: ['partida_id', 'ganador_id'],
        include: [{
            model: PartidaJugador,
            as: 'participantes',
            attributes: ['jugador_id'],
            include: [{
                model: Usuario,
                as: 'jugador',
                attributes: ['usuario_id', 'nombre_usuario'],
            }],
        }],
    });

    const filas = new Map();

    for (const partida of partidas) {
        for (const participante of partida.participantes) {
            if (!filas.has(participante.jugador_id)) {
                filas.set(participante.jugador_id, crearFila(participante));
            }

            const fila = filas.get(participante.jugador_id);
            fila.partidas_jugadas += 1;

            if (partida.ganador_id === null) {
                fila.empates += 1;
            } else if (partida.ganador_id === participante.jugador_id) {
                fila.victorias += 1;
            } else {
                fila.derrotas += 1;
            }
        }
    }

    const clasificacion = Array.from(filas.values());

    clasificacion.sort((a, b) => {
        if (b.victorias !== a.victorias) return b.victorias - a.victorias;

        const diferencia = b.victorias / b.partidas_jugadas - a.victorias / a.partidas_jugadas;
        if (diferencia !== 0) return diferencia;

        return a.nombre_usuario.localeCompare(b.nombre_usuario);
    });

    return {
        partidas_finalizadas: partidas.length,
        clasificacion: clasificacion.map((fila) => ({
            ...fila,
            porcentaje_victorias: redondearUnDecimal((100 * fila.victorias) / fila.partidas_jugadas),
        })),
    };
}

module.exports = { obtenerEstadisticasGlobales };