// Pruebas HTTP de GET /api/estadisticas/globales (Koa + Supertest).
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');

jest.mock('../src/models', () => ({
    Usuario: { findByPk: jest.fn() },
    Partida: { findAll: jest.fn() },
    PartidaJugador: {},
}));

jest.mock('../src/utils/avisarPartida', () => ({
    avisarPartida: jest.fn(),
}));

const { Usuario, Partida } = require('../src/models');
const app = require('../src/app');

function token(usuarioId) {
    return jwt.sign(
        { usuario_id: usuarioId, rol: 'Jugador' },
        process.env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '2h' }
    );
}

function participante(id, nombre) {
    return {
        jugador_id: id,
        jugador: { usuario_id: id, nombre_usuario: nombre },
    };
}

function crearPartida(partidaId, estado, ganadorId, jugadorA, jugadorB) {
    return {
        partida_id: partidaId,
        estado,
        ganador_id: ganadorId,
        participantes: [jugadorA, jugadorB],
    };
}

// El doble respeta where.estado: si el servicio deja de filtrar, devuelve todas.
function simularPartidas(partidas) {
    Partida.findAll.mockImplementation(async ({ where } = {}) =>
        partidas.filter((partida) =>
            where?.estado === undefined || partida.estado === where.estado)
    );
}

function consultarGlobales(usuarioId) {
    return request(app.callback())
        .get('/api/estadisticas/globales')
        .set('Authorization', `Bearer ${token(usuarioId)}`);
}

function nombres(respuesta) {
    return respuesta.body.clasificacion.map((fila) => fila.nombre_usuario);
}

beforeEach(() => {
    jest.clearAllMocks();

    Usuario.findByPk.mockImplementation(async (id) => ({
        usuario_id: id,
        rol: 'Jugador',
        nombre_usuario: `J${id}`,
    }));
    simularPartidas([]);
});

test('clasificacion: solo cuenta partidas finalizadas y calcula victorias, empates y derrotas', async () => {
    const j1 = participante(1, 'J1');
    const j2 = participante(2, 'J2');
    simularPartidas([
        crearPartida(1, 'finalizada', 1, j1, j2),
        crearPartida(2, 'finalizada', null, j1, j2),
        crearPartida(3, 'en_progreso', null, j1, j2),
    ]);

    const respuesta = await consultarGlobales(1);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
        partidas_finalizadas: 2,
        clasificacion: [
            {
                jugador_id: 1,
                nombre_usuario: 'J1',
                partidas_jugadas: 2,
                victorias: 1,
                empates: 1,
                derrotas: 0,
                porcentaje_victorias: 50,
            },
            {
                jugador_id: 2,
                nombre_usuario: 'J2',
                partidas_jugadas: 2,
                victorias: 0,
                empates: 1,
                derrotas: 1,
                porcentaje_victorias: 0,
            },
        ],
    });
    expect(Partida.findAll).toHaveBeenCalledTimes(1);
    expect(Partida.findAll.mock.calls[0][0].where).toEqual({ estado: 'finalizada' });
});

test('sin partidas finalizadas: HTTP 200 con clasificacion vacia', async () => {
    const respuesta = await consultarGlobales(1);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ partidas_finalizadas: 0, clasificacion: [] });
});

test('sin token: HTTP 401 y no consulta partidas', async () => {
    const respuesta = await request(app.callback())
        .get('/api/estadisticas/globales');

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error).toBe('token_requerido');
    expect(Partida.findAll).not.toHaveBeenCalled();
});

test('con igual numero de victorias, va primero quien tiene mayor proporcion', async () => {
    const j1 = participante(1, 'J1');
    const j2 = participante(2, 'J2');
    const j3 = participante(3, 'J3');
    // J1: 1 victoria en 2 partidas (50 %). J2: 1 victoria en 1 partida (100 %).
    simularPartidas([
        crearPartida(1, 'finalizada', 2, j2, j3),
        crearPartida(2, 'finalizada', 1, j1, j3),
        crearPartida(3, 'finalizada', null, j1, j3),
    ]);

    const respuesta = await consultarGlobales(1);

    expect(respuesta.status).toBe(200);
    expect(nombres(respuesta)).toEqual(['J2', 'J1', 'J3']);
});

test('con igual numero de victorias y proporcion, se ordena por nombre de usuario', async () => {
    const j1 = participante(1, 'J1');
    const j3 = participante(3, 'J3');
    const j4 = participante(4, 'J4');
    // J3 aparece primero en los datos, pero J1 debe ir antes por nombre.
    simularPartidas([
        crearPartida(1, 'finalizada', 3, j3, j4),
        crearPartida(2, 'finalizada', 1, j1, j4),
    ]);

    const respuesta = await consultarGlobales(1);

    expect(respuesta.status).toBe(200);
    expect(nombres(respuesta)).toEqual(['J1', 'J3', 'J4']);
});

test('porcentajes distintos que se redondean igual mantienen el orden por proporcion', async () => {
    const j1 = participante(1, 'J1');
    const j2 = participante(2, 'J2');
    const j3 = participante(3, 'J3');
    const j4 = participante(4, 'J4');

    const partidas = [crearPartida(1, 'finalizada', 2, j2, j3)];
    for (let id = 2; id <= 200; id += 1) {
        partidas.push(crearPartida(id, 'finalizada', null, j2, j3));
    }
    partidas.push(crearPartida(201, 'finalizada', 1, j1, j4));
    for (let id = 202; id <= 401; id += 1) {
        partidas.push(crearPartida(id, 'finalizada', null, j1, j4));
    }
    simularPartidas(partidas);

    const respuesta = await consultarGlobales(1);

    expect(respuesta.status).toBe(200);
    const { clasificacion } = respuesta.body;
    const filaJ2 = clasificacion.find((fila) => fila.jugador_id === 2);
    const filaJ1 = clasificacion.find((fila) => fila.jugador_id === 1);
    expect(filaJ2).toMatchObject({ partidas_jugadas: 200, victorias: 1, porcentaje_victorias: 0.5 });
    expect(filaJ1).toMatchObject({ partidas_jugadas: 201, victorias: 1, porcentaje_victorias: 0.5 });
    expect(clasificacion.indexOf(filaJ2)).toBeLessThan(clasificacion.indexOf(filaJ1));
});
test('mas victorias tienen prioridad sobre un mayor porcentaje', async () => {
    const j1 = participante(1, 'J1');
    const j2 = participante(2, 'J2');
    const j3 = participante(3, 'J3');
    simularPartidas([
        crearPartida(1, 'finalizada', 1, j1, j3),
        crearPartida(2, 'finalizada', 1, j1, j3),
        crearPartida(3, 'finalizada', 2, j1, j2),
    ]);

    const respuesta = await consultarGlobales(1);

    expect(respuesta.status).toBe(200);
    expect(nombres(respuesta)).toEqual(['J1', 'J2', 'J3']);
});