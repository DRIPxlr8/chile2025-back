const { Server } = require('socket.io');
const { Partida, PartidaJugador } = require('../models');
const AppError = require('../utils/errores');
const { id } = require('../utils/validar');

function nombreSala(partidaId) {
    return `partida:${partidaId}`;
}

function errorParaAck(err) {
    if (err instanceof AppError) {
        return {
            ok: false,
            status: err.status,
            error: err.codigo,
            mensaje: err.message,
        };
    }

    console.error(err);
    return {
        ok: false,
        status: 500,
        error: 'error_interno',
        mensaje: 'Error interno del servidor',
    };
}

function iniciarSockets(server, app, verificarToken) {
    const io = new Server(server, {
        cors: { origin: process.env.FRONTEND_URL },
    });

    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            const usuario = await verificarToken(token);

            socket.data.usuario_id = usuario.usuario_id;
            socket.data.rol = usuario.rol;
            socket.data.exp = usuario.exp;

            next();
        } catch (err) {
            const { status, error, mensaje } = errorParaAck(err);
            const falla = new Error(mensaje);
            falla.data = { status, error, mensaje };
            next(falla);
        }
    });

    io.on('connection', (socket) => {
        if (socket.data.exp) {
            const msRestantes = socket.data.exp * 1000 - Date.now();
            const temporizador = setTimeout(
                () => socket.disconnect(true),
                Math.max(msRestantes, 0)
            );
            socket.on('disconnect', () => clearTimeout(temporizador));
        }

        socket.on('partida:suscribir', async (payload, ack) => {
            const responder = typeof ack === 'function' ? ack : () => { };

            try {
                const partidaId = id(
                    payload?.partida_id,
                    'partida_id'
                );

                const partida = await Partida.findByPk(partidaId);

                if (!partida) {
                    throw new AppError(
                        404,
                        'partida_no_encontrada',
                        `No existe una partida con id ${partidaId}`
                    );
                }

                const participante = await PartidaJugador.findOne({
                    where: {
                        partida_id: partidaId,
                        jugador_id: socket.data.usuario_id,
                    },
                });

                if (!participante) {
                    throw new AppError(
                        403,
                        'jugador_no_pertenece_a_partida',
                        `El jugador ${socket.data.usuario_id} no participa en la partida ${partidaId}`
                    );
                }

                if (
                    socket.data.partida_id &&
                    socket.data.partida_id !== partidaId
                ) {
                    await socket.leave(
                        nombreSala(socket.data.partida_id)
                    );
                }

                await socket.join(nombreSala(partidaId));
                socket.data.partida_id = partidaId;

                responder({ ok: true, partida_id: partidaId });
            } catch (err) {
                responder(errorParaAck(err));
            }
        });
    });

    app.on('partida:actualizada', (partidaId) => {
        io.to(nombreSala(partidaId)).emit(
            'partida:actualizada',
            { partida_id: partidaId }
        );
    });

    return io;
}

module.exports = { iniciarSockets };
