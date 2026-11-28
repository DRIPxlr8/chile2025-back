// B4: pruebas HTTP del arbitro (Koa + Supertest).
// La base de datos se simula para no modificar partidas reales.
const request = require('supertest');
const jwt = require('jsonwebtoken');

// Se genera una clave solo durante las pruebas, nunca se usa en producción.
process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');

jest.mock('../src/models', () => ({
    sequelize: { transaction: jest.fn() },
    Usuario: { findByPk: jest.fn() },
    Partida: { findByPk: jest.fn() },
    PartidaJugador: { findAll: jest.fn() },
    Casilla: { findAll: jest.fn() },
    Unidad: { findAll: jest.fn() },
    Mejora: { destroy: jest.fn() },
    CronicaEvento: { create: jest.fn() },
}));

jest.mock('../src/utils/avisarPartida', () => ({
    avisarPartida: jest.fn(),
}));

const {
    sequelize, Usuario, Partida, PartidaJugador,
    Casilla, Unidad, CronicaEvento,
} = require('../src/models');
const { avisarPartida } = require('../src/utils/avisarPartida');
const app = require('../src/app');

const transaction = { id: 'transaccion-b4' };
let partida;
let jugadorA;
let jugadorB;

function token(usuarioId) {
    return jwt.sign(
        { usuario_id: usuarioId, rol: 'Jugador' },
        process.env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '2h' }
    );
}

beforeEach(() => {
    jest.clearAllMocks();

    sequelize.transaction.mockImplementation((operacion) => operacion(transaction));

    partida = {
        partida_id: 7,
        estado: 'en_progreso',
        turno_actual: 1,
        jugador_en_turno: 10,
        ganador_id: null,
        update: jest.fn(async function (cambios) {
            Object.assign(this, cambios);
        }),
    };

    jugadorA = { jugador_id: 10, oro: 5 };
    jugadorB = {
        jugador_id: 20,
        oro: 5,
        update: jest.fn(async function (cambios) {
            Object.assign(this, cambios);
        }),
    };

    Usuario.findByPk.mockImplementation(async (id) => ({
        usuario_id: id,
        rol: 'Jugador',
        nombre_usuario: `jugador${id}`,
    }));
    Partida.findByPk.mockResolvedValue(partida);
    PartidaJugador.findAll.mockResolvedValue([jugadorA, jugadorB]);

    // Dos casillas para cada jugador; la segunda del rival tiene mina.
    const casillas = [
        { dueno_id: 10, es_mina_oro: false },
        { dueno_id: 10, es_mina_oro: false },
        { dueno_id: 20, es_mina_oro: false },
        { dueno_id: 20, es_mina_oro: true },
    ];
    Casilla.findAll.mockImplementation(async ({ where }) =>
        where.dueno_id === undefined
            ? casillas
            : casillas.filter((casilla) => casilla.dueno_id === where.dueno_id)
    );
    Unidad.findAll.mockResolvedValue([]);
    CronicaEvento.create.mockResolvedValue({});
});

test('jugada valida: HTTP 200, alterna el turno y registra los cambios', async () => {
    const respuesta = await request(app.callback())
        .patch('/api/partidas/7/turno')
        .set('Authorization', `Bearer ${token(10)}`)
        .send({});

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({
        partida_id: 7,
        estado: 'en_progreso',
        turno_actual: 2,
        jugador_en_turno: 20,
        ganador_id: null,
    });
    expect(jugadorB.update).toHaveBeenCalledWith(
        { oro: 9 }, { transaction }
    );
    expect(partida.update).toHaveBeenCalledWith(
        { turno_actual: 2, jugador_en_turno: 20 }, { transaction }
    );
    expect(CronicaEvento.create).toHaveBeenCalledTimes(2);
    expect(CronicaEvento.create).toHaveBeenCalledWith(
        expect.objectContaining({ partida_id: 7 }), { transaction }
    );
    expect(avisarPartida).toHaveBeenCalledTimes(1);
});

test('fuera de turno: HTTP 422 y no modifica partida, oro ni cronica', async () => {
    const respuesta = await request(app.callback())
        .patch('/api/partidas/7/turno')
        .set('Authorization', `Bearer ${token(20)}`)
        .send({});

    expect(respuesta.status).toBe(422);
    expect(respuesta.body.error).toBe('fuera_de_turno');
    expect(partida.update).not.toHaveBeenCalled();
    expect(jugadorB.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
    expect(avisarPartida).not.toHaveBeenCalled();
});

test('sin token: HTTP 401 y no se ejecuta la jugada', async () => {
    const respuesta = await request(app.callback())
        .patch('/api/partidas/7/turno')
        .send({});

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error).toBe('token_requerido');
    expect(sequelize.transaction).not.toHaveBeenCalled();
    expect(partida.update).not.toHaveBeenCalled();
});

test('no acepta jugador_id antiguo en el body: HTTP 400', async () => {
    const respuesta = await request(app.callback())
        .patch('/api/partidas/7/turno')
        .set('Authorization', `Bearer ${token(10)}`)
        .send({ jugador_id: 20 });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error).toBe('solicitud_invalida');
    expect(sequelize.transaction).not.toHaveBeenCalled();
    expect(partida.update).not.toHaveBeenCalled();
});

test('jugador que no participa: HTTP 403 sin cambios', async () => {
    const respuesta = await request(app.callback())
        .patch('/api/partidas/7/turno')
        .set('Authorization', `Bearer ${token(30)}`)
        .send({});

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error).toBe('jugador_no_pertenece_a_partida');
    expect(partida.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
});

test('partida finalizada: HTTP 422 sin cambiar el resultado', async () => {
    partida.estado = 'finalizada';
    partida.ganador_id = 10;
    partida.jugador_en_turno = null;

    const respuesta = await request(app.callback())
        .patch('/api/partidas/7/turno')
        .set('Authorization', `Bearer ${token(10)}`)
        .send({});

    expect(respuesta.status).toBe(422);
    expect(respuesta.body.error).toBe('partida_no_en_progreso');
    expect(partida.ganador_id).toBe(10);
    expect(partida.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
});

test('las partidas 7 y 8 mantienen turnos, oro y crónicas independientes', async () => {
    function fila(datos) {
        return {
            ...datos,
            update: jest.fn(async function (cambios) {
                Object.assign(this, cambios);
            }),
        };
    }

    function sala(id, primero, segundo) {
        return {
            partida: fila({
                partida_id: id,
                estado: 'en_progreso',
                turno_actual: 1,
                jugador_en_turno: primero,
                ganador_id: null,
            }),
            jugadores: [primero, segundo].map((jugador_id) => fila({ jugador_id, oro: 5 })),
            casillas: [
                { dueno_id: primero, es_mina_oro: false },
                { dueno_id: segundo, es_mina_oro: true },
                { dueno_id: segundo, es_mina_oro: false },
            ],
        };
    }

    const salas = {
        7: sala(7, 10, 20),
        8: sala(8, 30, 40),
    };

    Partida.findByPk.mockImplementation(async (id) => salas[id].partida);
    PartidaJugador.findAll.mockImplementation(async ({ where }) => {
        return salas[where.partida_id].jugadores;
    });
    Casilla.findAll.mockImplementation(async ({ where }) => {
        const casillas = salas[where.partida_id].casillas;
        if (where.dueno_id === undefined) return casillas;
        return casillas.filter((casilla) => casilla.dueno_id === where.dueno_id);
    });

    function pasar(id, jugador) {
        return request(app.callback())
            .patch(`/api/partidas/${id}/turno`)
            .set('Authorization', `Bearer ${token(jugador)}`)
            .send({});
    }

    function estado(id) {
        const { partida: juego, jugadores } = salas[id];
        return [juego.turno_actual, juego.jugador_en_turno, ...jugadores.map((j) => j.oro)];
    }

    function idsCronica() {
        return CronicaEvento.create.mock.calls.map(([evento]) => evento.partida_id);
    }

    // El jugador 10 pasa en la partida 7. La partida 8 conserva su estado inicial.
    const enP = await pasar(7, 10);

    expect(enP.status).toBe(200);
    expect(enP.body).toMatchObject({
        partida_id: 7,
        estado: 'en_progreso',
        turno_actual: 2,
        jugador_en_turno: 20,
        ganador_id: null,
    });
    expect(salas[7].partida.update).toHaveBeenCalledWith(
        { turno_actual: 2, jugador_en_turno: 20 }, { transaction }
    );
    expect(salas[7].jugadores[1].update).toHaveBeenCalledWith({ oro: 9 }, { transaction });
    expect(salas[8].partida.update).not.toHaveBeenCalled();
    for (const jugador of salas[8].jugadores) {
        expect(jugador.update).not.toHaveBeenCalled();
    }
    expect(estado(7)).toEqual([2, 20, 5, 9]);
    expect(estado(8)).toEqual([1, 30, 5, 5]);
    expect(idsCronica()).toEqual([7, 7]);
    expect(avisarPartida).toHaveBeenNthCalledWith(1, expect.anything(), 7);

    // El jugador 30 pasa en la partida 8. La partida 7 conserva su estado anterior.
    const enQ = await pasar(8, 30);

    expect(enQ.status).toBe(200);
    expect(enQ.body).toMatchObject({
        partida_id: 8,
        estado: 'en_progreso',
        turno_actual: 2,
        jugador_en_turno: 40,
        ganador_id: null,
    });
    expect(salas[8].partida.update).toHaveBeenCalledWith(
        { turno_actual: 2, jugador_en_turno: 40 }, { transaction }
    );
    expect(salas[8].jugadores[1].update).toHaveBeenCalledWith({ oro: 9 }, { transaction });
    expect(salas[7].partida.update).toHaveBeenCalledTimes(1);
    expect(salas[7].jugadores[0].update).not.toHaveBeenCalled();
    expect(salas[7].jugadores[1].update).toHaveBeenCalledTimes(1);
    expect(estado(8)).toEqual([2, 40, 5, 9]);
    expect(estado(7)).toEqual([2, 20, 5, 9]);
    expect(idsCronica()).toEqual([7, 7, 8, 8]);
    expect(avisarPartida).toHaveBeenNthCalledWith(2, expect.anything(), 8);
    expect(avisarPartida).toHaveBeenCalledTimes(2);
});
