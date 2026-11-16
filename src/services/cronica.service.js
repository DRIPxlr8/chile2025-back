const { Partida, CronicaEvento } = require('../models');
const AppError = require('../utils/errores');
const { EVENTOS_RECIENTES } = require('../config/reglas');
const { eventoPublico } = require('../utils/serializadores');

// Guarda un evento asociado a un turno. Solo lo llaman los servicios del juego
// (turnos, unidades, mejoras, partidas). No existe una ruta pública para crear eventos.
// La crónica es pública, donde la descripción no debe incluir el oro, ni el inventario del rival, ni qué mejora se compró.
async function registrar(partidaId, turno, descripcion, transaction) {
    return CronicaEvento.create({ partida_id: partidaId, turno, descripcion }, { transaction });
}

// Historial completo, del evento más antiguo al más nuevo.
async function listarHistorial(partidaId) {
    const partida = await Partida.findByPk(partidaId);
    if (!partida) {
        throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);
    }

    const eventos = await CronicaEvento.findAll({
        where: { partida_id: partidaId },
        order: [['cronica_id', 'ASC']],
    });
    return eventos.map(eventoPublico);
}

// Últimos eventos para el estado general, también del más antiguo al más nuevo.
// El estado de la partida ya debe comprobar que la partida existe.
async function listarRecientes(partidaId) {
    const eventos = await CronicaEvento.findAll({
        where: { partida_id: partidaId },
        order: [['cronica_id', 'DESC']],
        limit: EVENTOS_RECIENTES,
    });
    return eventos.reverse().map(eventoPublico);
}

module.exports = { registrar, listarHistorial, listarRecientes };