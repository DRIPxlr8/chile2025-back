// E5: los ingresos de turno deben conservar monto real, actor y transacción.
jest.mock('../src/models', () => ({
    sequelize: { transaction: jest.fn() },
    Partida: { findByPk: jest.fn() },
    PartidaJugador: { findAll: jest.fn() },
    Casilla: { findAll: jest.fn() },
    Unidad: { findAll: jest.fn() },
    Usuario: { findByPk: jest.fn() },
    CronicaEvento: { create: jest.fn() },
}));

const {
    sequelize, Partida, PartidaJugador, Casilla, Unidad, Usuario, CronicaEvento,
} = require('../src/models');
const turnos = require('../src/services/turnos.service');

const transaction = { id: 'test-ingreso' };
let partida;
let jugador;
let rival;

beforeEach(() => {
    jest.restoreAllMocks();
    jest.resetAllMocks();
    sequelize.transaction.mockImplementation((ejecutar) => ejecutar(transaction));
    partida = {
        partida_id: 5, estado: 'en_progreso', turno_actual: 1,
        jugador_en_turno: 10, ganador_id: null,
        update: jest.fn(async function (cambios) { Object.assign(this, cambios); }),
    };
    jugador = { jugador_id: 10, oro: 5 };
    rival = {
        jugador_id: 20, oro: 7,
        update: jest.fn(async function (cambios) { Object.assign(this, cambios); }),
    };
    Partida.findByPk.mockResolvedValue(partida);
    PartidaJugador.findAll.mockResolvedValue([jugador, rival]);
    const casillas = [
        { dueno_id: 10, es_mina_oro: false },
        { dueno_id: 10, es_mina_oro: false },
        { dueno_id: 20, es_mina_oro: false },
        { dueno_id: 20, es_mina_oro: true },
    ];
    Casilla.findAll.mockImplementation(async ({ where }) =>
        (where.dueno_id === undefined ? casillas : casillas.filter((c) => c.dueno_id === where.dueno_id)));
    Unidad.findAll.mockResolvedValue([]);
    Usuario.findByPk.mockImplementation(async (id) => ({ nombre_usuario: `Jugador${id}` }));
    CronicaEvento.create.mockResolvedValue({});
});

afterEach(() => jest.restoreAllMocks());

test('ingreso: 2 casillas, una mina y dos magos suman exactamente 6 de oro', async () => {
    Unidad.findAll.mockResolvedValue([{ tipo: 'mago' }, { tipo: 'mago' }]);
    jest.spyOn(Math, 'random').mockReturnValue(0.01);
    await turnos.pasarTurno(5, 10);
    const eventos = CronicaEvento.create.mock.calls.map(([datos]) => datos);
    expect(eventos.map((e) => e.tipo_accion)).toEqual(['pasar_turno', 'ingreso_oro']);
    expect(eventos[1]).toMatchObject({
        actor_id: 20,
        detalle_privado: {
            monto_oro: 6, ingreso_territorio: 4, bono_magos: 2, oro_restante: 13,
        },
    });
    expect(rival.oro).toBe(13);
    expect(CronicaEvento.create.mock.calls.every(([, opciones]) => opciones.transaction === transaction)).toBe(true);
    expect(rival.update.mock.invocationCallOrder[0])
        .toBeLessThan(CronicaEvento.create.mock.invocationCallOrder[1]);
});

test('sin bono de magos: monto coincide con las casillas y minas', async () => {
    await turnos.pasarTurno(5, 10);
    const ingreso = CronicaEvento.create.mock.calls[1][0];
    expect(ingreso.detalle_privado).toEqual({
        monto_oro: 4, ingreso_territorio: 4, bono_magos: 0, oro_restante: 11,
    });
});

test('fuera de turno no guarda ingresos ni altera el oro', async () => {
    partida.jugador_en_turno = 20;
    await expect(turnos.pasarTurno(5, 10)).rejects.toMatchObject({ status: 422 });
    expect(rival.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
});