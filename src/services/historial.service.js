const { Partida, PartidaJugador, Usuario, Casilla, CronicaEvento } = require('../models');

// Solo se consultan partidas en las que participa el usuario autenticado.
// La puntuacion de una partida finalizada es la cantidad de casillas propias al cierre.
function obtenerResultado(partida, usuarioId) {
    if (partida.estado !== 'finalizada') return null;
    if (partida.ganador_id === null) return 'empate';
    return partida.ganador_id === usuarioId ? 'victoria' : 'derrota';
}

function casillasAlCierre(partida, casillas, usuarioId) {
    if (partida.estado !== 'finalizada') return null;
    // Algunas partidas antiguas pueden no conservar el tablero completo.
    if (casillas.length !== 64) return null;
    return casillas.filter((casilla) => casilla.dueno_id === usuarioId).length;
}

function accionVisible(evento, usuarioId) {
    const propia = evento.actor_id === usuarioId;
    return {
        turno: evento.turno,
        fecha: evento.createdAt ?? null,
        tipo_accion: evento.tipo_accion ?? null,
        descripcion: evento.descripcion,
        propia,
        // El detalle de otra persona nunca sale del servidor.
        detalle: propia ? (evento.detalle_privado ?? null) : null,
    };
}

// GET /api/me/historial: partidas, resultados y acciones visibles del titular.
async function consultar(usuarioId) {
    const membresias = await PartidaJugador.findAll({ where: { jugador_id: usuarioId } });
    if (membresias.length === 0) return { partidas: [] };

    const ids = [...new Set(membresias.map((m) => m.partida_id))];
    const partidas = await Partida.findAll({
        where: { partida_id: ids },
        order: [['createdAt', 'DESC'], ['partida_id', 'DESC']],
    });
    if (partidas.length === 0) return { partidas: [] };

    const participantes = await PartidaJugador.findAll({ where: { partida_id: ids } });
    const rivalesIds = [...new Set(participantes
        .filter((p) => p.jugador_id !== usuarioId)
        .map((p) => p.jugador_id))];
    const rivales = rivalesIds.length > 0
        ? await Usuario.findAll({ where: { usuario_id: rivalesIds } })
        : [];

    const finalizadasIds = partidas
        .filter((p) => p.estado === 'finalizada')
        .map((p) => p.partida_id);
    const casillas = finalizadasIds.length > 0
        ? await Casilla.findAll({ where: { partida_id: finalizadasIds } })
        : [];
    const eventos = await CronicaEvento.findAll({
        where: { partida_id: partidas.map((p) => p.partida_id) },
        order: [['partida_id', 'ASC'], ['cronica_id', 'ASC']],
    });

    return {
        partidas: partidas.map((partida) => {
            const rival = participantes.find((p) =>
                p.partida_id === partida.partida_id && p.jugador_id !== usuarioId);
            const usuarioRival = rival
                ? rivales.find((u) => u.usuario_id === rival.jugador_id)
                : null;
            const territorio = casillas.filter((c) => c.partida_id === partida.partida_id);
            const acciones = eventos
                .filter((e) => e.partida_id === partida.partida_id)
                .map((e) => accionVisible(e, usuarioId));

            return {
                partida_id: partida.partida_id,
                nombre_partida: partida.nombre_partida,
                estado: partida.estado,
                fecha_inicio: partida.createdAt ?? null,
                fecha_termino: partida.estado === 'finalizada' ? (partida.updatedAt ?? null) : null,
                oponente: rival ? {
                    jugador_id: rival.jugador_id,
                    nombre_usuario: usuarioRival ? usuarioRival.nombre_usuario : null,
                } : null,
                resultado: obtenerResultado(partida, usuarioId),
                casillas_al_cierre: casillasAlCierre(partida, territorio, usuarioId),
                acciones,
            };
        }),
    };
}

module.exports = { consultar };