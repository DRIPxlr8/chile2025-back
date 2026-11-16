const {
    Partida,
    PartidaJugador,
    Casilla,
    Unidad,
    Mejora,
    Usuario,
    TipoUnidad,
    TipoMejora,
} = require('../models');
const AppError = require('../utils/errores');
const cronica = require('./cronica.service');
const {
    tableroPublico,
    unidadPublica,
    mejoraPublica,
    rivalPublico,
} = require('../utils/serializadores');

// Estado completo de la partida visto por jugadorId.
async function consultarEstado(partidaId, jugadorId) {
    const partida = await Partida.findByPk(partidaId);
    if (!partida) throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);

    const participantes = await PartidaJugador.findAll({
        where: { partida_id: partidaId },
        order: [['orden_turno', 'ASC']],
    });
    const mio = participantes.find((p) => p.jugador_id === jugadorId);
    if (!mio) {
        throw new AppError(403, 'jugador_no_pertenece_a_partida', `El jugador ${jugadorId} no participa en la partida ${partidaId}`);
    }
    const rival = participantes.find((p) => p.jugador_id !== jugadorId);

    // Tablero y unidades (cada unidad se ubica por la casilla que la contiene)
    const casillas = await Casilla.findAll({ where: { partida_id: partidaId }, order: [['y', 'ASC'], ['x', 'ASC']] });
    const unidades = await Unidad.findAll({ where: { partida_id: partidaId }, order: [['unidad_id', 'ASC']] });
    const tiposUnidad = await TipoUnidad.findAll();
    const tiposMejora = await TipoMejora.findAll();

    // Mejoras visibles son las equipadas de ambos jugadores y el inventario propio.
    const mejoras = await Mejora.findAll({ where: { partida_id: partidaId }, order: [['mejora_id', 'ASC']] });
    const equipadas = mejoras.filter((m) => m.unidad_id !== null);
    const inventario = mejoras.filter((m) => m.unidad_id === null && m.jugador_id === jugadorId);

    const usuarioRival = rival ? await Usuario.findByPk(rival.jugador_id) : null;

    return {
        partida_id: partida.partida_id,
        estado: partida.estado,
        turno_actual: partida.turno_actual,
        jugador_en_turno: partida.jugador_en_turno,
        ganador_id: partida.ganador_id,
        tablero: tableroPublico(casillas),
        unidades: unidades.map((u) =>
            unidadPublica(
                u,
                casillas.find((c) => c.unidad_id === u.unidad_id),
                tiposUnidad.find((t) => t.tipo === u.tipo),
                equipadas.filter((m) => m.unidad_id === u.unidad_id),
            ),
        ),
        mejoras: equipadas.concat(inventario).map((m) => mejoraPublica(m, tiposMejora.find((t) => t.tipo === m.tipo))),
        mi_estado: {
            jugador_id: mio.jugador_id,
            oro: mio.oro,
            orden_turno: mio.orden_turno,
            inventario_mejoras: inventario.map((m) => m.mejora_id),
        },
        estado_oponente: rival ? rivalPublico(rival, usuarioRival) : null,
        cronica: await cronica.listarRecientes(partidaId),
    };
}

module.exports = { consultarEstado };