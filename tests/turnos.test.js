// Pruebas B1: turnos válidos y acciones fuera de turno.
// Los modelos están simulados para no escribir en la base de desarrollo.
jest.mock('../src/models', () => ({
    sequelize: { transaction: jest.fn() },
    Partida: { findByPk: jest.fn() },
    PartidaJugador: { findAll: jest.fn() },
    Casilla: { findAll: jest.fn() },
    Unidad: { findAll: jest.fn() },
    Usuario: { findByPk: jest.fn() },
    CronicaEvento: { create: jest.fn() },
}));

const { sequelize, Partida, PartidaJugador, Casilla, Unidad, Usuario, CronicaEvento } = require('../src/models');
const turnos = require('../src/services/turnos.service');

let partida;
let rival;

beforeEach(() => {
    jest.resetAllMocks();
    const transaction = { id: 'transaccion-de-prueba' };
    sequelize.transaction.mockImplementation((operacion) => operacion(transaction));

    partida = {
        partida_id: 4,
        estado: 'en_progreso',
        turno_actual: 1,
        jugador_en_turno: 10,
        ganador_id: null,
        update: jest.fn(async function (cambios) { Object.assign(this, cambios); }),
    };
    const jugador = { jugador_id: 10, oro: 5 };
    rival = {
        jugador_id: 20,
        oro: 5,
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
        where.dueno_id === undefined ? casillas : casillas.filter((c) => c.dueno_id === where.dueno_id));
    Unidad.findAll.mockResolvedValue([]);
    Usuario.findByPk.mockImplementation(async (id) => ({ nombre_usuario: `jugador${id}` }));
    CronicaEvento.create.mockResolvedValue({});
});

test('pasar el turno válido abona oro y guarda turno y crónica en la transacción', async () => {
    const respuesta = await turnos.pasarTurno(4, 10);

    // Dos casillas dan 2 de oro y una mina da 2 adicionales.
    expect(rival.update).toHaveBeenCalledWith({ oro: 9 }, { transaction: { id: 'transaccion-de-prueba' } });
    expect(partida.update).toHaveBeenCalledWith(
        { turno_actual: 2, jugador_en_turno: 20 },
        { transaction: { id: 'transaccion-de-prueba' } },
    );
    expect(CronicaEvento.create).toHaveBeenCalledTimes(2);
    expect(respuesta).toEqual({
        partida_id: 4,
        estado: 'en_progreso',
        turno_actual: 2,
        jugador_en_turno: 20,
        ganador_id: null,
    });
});

test('pasar el turno fuera de turno responde 422 sin mutaciones', async () => {
    partida.jugador_en_turno = 20;

    await expect(turnos.pasarTurno(4, 10)).rejects.toMatchObject({
        status: 422,
        codigo: 'fuera_de_turno',
    });
    expect(partida.update).not.toHaveBeenCalled();
    expect(rival.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
});