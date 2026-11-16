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
