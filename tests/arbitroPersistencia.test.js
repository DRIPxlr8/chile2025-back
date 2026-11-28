// E5: regresión del árbitro, bloqueo y escrituras dentro de la transacción.
// Los modelos se simulan: estas pruebas no modifican PostgreSQL.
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
    sequelize, Partida, PartidaJugador, Casilla,
    Unidad, Usuario, CronicaEvento,
} = require('../src/models');
const turnos = require('../src/services/turnos.service');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
let partida;
let jugador;
let rival;

beforeEach(() => {
    jest.resetAllMocks();
    sequelize.transaction.mockImplementation((ejecutar) => ejecutar(transaction));

    partida = {
        partida_id: 4,
        estado: 'en_progreso',
        turno_actual: 1,
        jugador_en_turno: 10,
        ganador_id: null,
        update: jest.fn(async function actualizar(cambios) {
            Object.assign(this, cambios);
        }),
    };
    jugador = { jugador_id: 10, oro: 5 };
    rival = {
        jugador_id: 20,
        oro: 5,
        update: jest.fn(async function actualizar(cambios) {
            Object.assign(this, cambios);
        }),
    };

    Partida.findByPk.mockResolvedValue(partida);
    PartidaJugador.findAll.mockResolvedValue([jugador, rival]);
    const casillas = [
        { dueno_id: 10, es_mina_oro: false },
        { dueno_id: 10, es_mina_oro: false },
        { dueno_id: 20, es_mina_oro: false },
        { dueno_id: 20, es_mina_oro: true },
    ];
    Casilla.findAll.mockImplementation(async ({ where }) => (
        where.dueno_id === undefined
            ? casillas
            : casillas.filter((casilla) => casilla.dueno_id === where.dueno_id)
    ));
    Unidad.findAll.mockResolvedValue([]);
    Usuario.findByPk.mockImplementation(async (id) => ({ nombre_usuario: `Jugador${id}` }));
    CronicaEvento.create.mockResolvedValue({});
});

test('jugada válida: usa bloqueo y persiste turno, ingreso y crónica en una transacción', async () => {
    const respuesta = await turnos.pasarTurno(4, 10);

    expect(Partida.findByPk).toHaveBeenCalledWith(4, {
        transaction,
        lock: 'UPDATE',
    });
    expect(respuesta).toMatchObject({
        estado: 'en_progreso', turno_actual: 2, jugador_en_turno: 20,
    });
    expect(rival.update).toHaveBeenCalledWith({ oro: 9 }, { transaction });
    expect(partida.update).toHaveBeenCalledWith(
        { turno_actual: 2, jugador_en_turno: 20 },
        { transaction },
    );
    expect(CronicaEvento.create).toHaveBeenCalledTimes(2);
    expect(CronicaEvento.create.mock.calls.every(([, opciones]) => (
        opciones.transaction === transaction
    ))).toBe(true);
});

test('fuera de turno: 422 y sin modificaciones de oro, turno ni crónica', async () => {
    partida.jugador_en_turno = 20;
    const estadoInicial = {
        turno: partida.turno_actual,
        jugadorEnTurno: partida.jugador_en_turno,
        oro: rival.oro,
    };

    await expect(turnos.pasarTurno(4, 10)).rejects.toMatchObject({
        status: 422,
        codigo: 'fuera_de_turno',
    });

    expect(partida.turno_actual).toBe(estadoInicial.turno);
    expect(partida.jugador_en_turno).toBe(estadoInicial.jugadorEnTurno);
    expect(rival.oro).toBe(estadoInicial.oro);
    expect(partida.update).not.toHaveBeenCalled();
    expect(rival.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
});

test('partida finalizada: 422 y ningún cambio en el ganador ni la crónica', async () => {
    partida.estado = 'finalizada';
    partida.ganador_id = 10;
    partida.jugador_en_turno = null;

    await expect(turnos.pasarTurno(4, 20)).rejects.toMatchObject({
        status: 422,
        codigo: 'partida_no_en_progreso',
    });

    expect(partida.ganador_id).toBe(10);
    expect(partida.update).not.toHaveBeenCalled();
    expect(rival.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).not.toHaveBeenCalled();
});

test('rendición fuera de turno: gana el rival y se registra con la misma transacción', async () => {
    // El jugador 20 puede rendirse aunque el turno sea del jugador 10.
    const respuesta = await turnos.rendirse(4, 20);

    expect(respuesta).toMatchObject({
        estado: 'finalizada', ganador_id: 10, jugador_en_turno: null,
    });
    expect(partida.update).toHaveBeenCalledWith({
        estado: 'finalizada', ganador_id: 10, jugador_en_turno: null,
    }, { transaction });
    expect(CronicaEvento.create).toHaveBeenCalledWith(
        expect.objectContaining({ actor_id: 20, tipo_accion: 'rendicion' }),
        { transaction },
    );
});

test('fallo al guardar la crónica: se aborta la transacción completa', async () => {
    const cambiosPendientes = [];
    const eventosGuardados = [];
    let confirmada = false;
    let revertida = false;

    // Simula la semántica commit/rollback de una transacción de Sequelize.
    sequelize.transaction.mockImplementation(async (ejecutar) => {
        try {
            const resultado = await ejecutar(transaction);
            cambiosPendientes.forEach((guardar) => guardar());
            confirmada = true;
            return resultado;
        } catch (error) {
            revertida = true;
            throw error;
        }
    });

    partida.update.mockImplementation(async (cambios, opciones) => {
        expect(opciones.transaction).toBe(transaction);
        cambiosPendientes.push(() => Object.assign(partida, cambios));
    });
    rival.update.mockImplementation(async (cambios, opciones) => {
        expect(opciones.transaction).toBe(transaction);
        cambiosPendientes.push(() => Object.assign(rival, cambios));
    });
    CronicaEvento.create.mockImplementation(async (datos, opciones) => {
        expect(opciones.transaction).toBe(transaction);
        if (datos.tipo_accion === 'ingreso_oro') {
            throw new Error('Fallo simulado al guardar el ingreso');
        }
        cambiosPendientes.push(() => eventosGuardados.push(datos));
        return {};
    });

    await expect(turnos.pasarTurno(4, 10)).rejects.toThrow('Fallo simulado');
    expect(revertida).toBe(true);
    expect(confirmada).toBe(false);
    expect(partida.turno_actual).toBe(1);
    expect(partida.jugador_en_turno).toBe(10);
    expect(rival.oro).toBe(5);
    expect(eventosGuardados).toEqual([]);
});
