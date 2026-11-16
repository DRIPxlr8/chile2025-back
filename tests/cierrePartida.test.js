// Pruebas B2: el cierre conserva todos los cambios dentro de la transacción.
jest.mock('../src/models', () => ({
    sequelize: { transaction: jest.fn() },
    Partida: { findByPk: jest.fn() },
    PartidaJugador: { findAll: jest.fn() },
    Casilla: { findAll: jest.fn() },
    Unidad: { findAll: jest.fn(), destroy: jest.fn() },
    Mejora: { destroy: jest.fn() },
    Usuario: { findByPk: jest.fn() },
    CronicaEvento: { create: jest.fn() },
}));

const { sequelize, Partida, PartidaJugador, Casilla, Unidad, Mejora, Usuario, CronicaEvento } = require('../src/models');
const turnos = require('../src/services/turnos.service');
const eventos = require('../src/services/eventos.service');

let partida;
let primero;
let segundo;
let casillas;
let unidades;
const transaction = { id: 'transaccion-b2' };

function nuevaCasilla(dueno_id, unidad_id = null, es_mina_oro = false) {
    return {
        dueno_id, unidad_id, es_mina_oro,
        update: jest.fn(async function (cambios, opciones) {
            expect(opciones).toEqual({ transaction });
            Object.assign(this, cambios);
        }),
    };
}

function crearTablero(a, b) {
    casillas = [];
    for (let i = 0; i < a; i += 1) casillas.push(nuevaCasilla(10));
    for (let i = 0; i < b; i += 1) casillas.push(nuevaCasilla(20));
    while (casillas.length < 64) casillas.push(nuevaCasilla(null));
}

beforeEach(() => {
    jest.restoreAllMocks();
    jest.resetAllMocks();
    sequelize.transaction.mockImplementation((ejecutar) => ejecutar(transaction));
    partida = {
        partida_id: 9,
        estado: 'en_progreso',
        turno_actual: 1,
        jugador_en_turno: 10,
        ganador_id: null,
        update: jest.fn(async function (cambios, opciones) {
            expect(opciones).toEqual({ transaction });
            Object.assign(this, cambios);
        }),
    };
    primero = {
        jugador_id: 10, oro: 5,
        update: jest.fn(async function (cambios, opciones) {
            expect(opciones).toEqual({ transaction });
            Object.assign(this, cambios);
        }),
    };
    segundo = {
        jugador_id: 20, oro: 5,
        update: jest.fn(async function (cambios, opciones) {
            expect(opciones).toEqual({ transaction });
            Object.assign(this, cambios);
        }),
    };
    crearTablero(16, 16);
    unidades = [];
    Partida.findByPk.mockResolvedValue(partida);
    PartidaJugador.findAll.mockImplementation(async () => [primero, segundo]);
    Casilla.findAll.mockImplementation(async ({ where }) =>
        casillas.filter((c) => where.dueno_id === undefined || c.dueno_id === where.dueno_id));
    Unidad.findAll.mockImplementation(async ({ where }) =>
        unidades.filter((u) => u.jugador_id === where.jugador_id && u.tipo === where.tipo));
    Unidad.destroy.mockResolvedValue(1);
    Mejora.destroy.mockResolvedValue(1);
    Usuario.findByPk.mockImplementation(async (id) => ({ nombre_usuario: `Jugador${id}` }));
    CronicaEvento.create.mockResolvedValue({});
});

afterEach(() => jest.restoreAllMocks());

test('victoria inmediata al conquistar 39 casillas, sin dar otro ingreso', async () => {
    crearTablero(39, 15);
    const resultado = await turnos.pasarTurno(9, 10);
    expect(resultado).toMatchObject({ estado: 'finalizada', ganador_id: 10, jugador_en_turno: null, turno_actual: 1 });
    expect(segundo.update).not.toHaveBeenCalled();
    expect(CronicaEvento.create).toHaveBeenCalledWith(
        expect.objectContaining({ descripcion: expect.stringContaining('ganó la partida') }),
        { transaction },
    );
});

test('derrota automática si el rival se queda sin ninguna casilla', async () => {
    crearTablero(20, 0);
    const resultado = await turnos.pasarTurno(9, 10);
    expect(resultado).toMatchObject({ estado: 'finalizada', ganador_id: 10, turno_actual: 1 });
});

test('turno 5 con bendición: +3 de oro a cada uno y luego ingreso al entrante', async () => {
    partida.turno_actual = 5;
    jest.spyOn(Math, 'random').mockReturnValueOnce(0.1).mockReturnValueOnce(0.8).mockReturnValue(0.9);
    await turnos.pasarTurno(9, 10);
    expect(primero.oro).toBe(8);
    expect(segundo.oro).toBe(24); // 5 inicial + 3 bendición + 16 casillas
    expect(partida.turno_actual).toBe(6);
    expect(partida.jugador_en_turno).toBe(20);
});

test('la incursión neutraliza casillas y elimina unidad y mejoras equipadas', async () => {
    partida.turno_actual = 5;
    casillas[0].unidad_id = 123;
    jest.spyOn(Math, 'random').mockReturnValue(0); // evento, incursión, una casilla
    await turnos.pasarTurno(9, 10);
    expect(casillas[0].dueno_id).toBeNull();
    expect(casillas[0].unidad_id).toBeNull();
    expect(Mejora.destroy).toHaveBeenCalledWith({ where: { unidad_id: 123 }, transaction });
    expect(Unidad.destroy).toHaveBeenCalledWith({ where: { unidad_id: 123, partida_id: 9 }, transaction });
    expect(partida.estado).toBe('en_progreso');
});

test('una incursión que deja sin territorio a ambos termina en empate', async () => {
    partida.turno_actual = 5;
    crearTablero(1, 1);
    jest.spyOn(Math, 'random').mockReturnValue(0.1);
    const resultado = await turnos.pasarTurno(9, 10);
    expect(resultado).toMatchObject({ estado: 'finalizada', ganador_id: null, jugador_en_turno: null, turno_actual: 5 });
});

test('turno 40: gana quien tiene más casillas y no se crea turno 41', async () => {
    partida.turno_actual = 40;
    crearTablero(20, 16);
    jest.spyOn(Math, 'random').mockReturnValue(0.9); // no hay evento
    const resultado = await turnos.pasarTurno(9, 10);
    expect(resultado).toMatchObject({ estado: 'finalizada', ganador_id: 10, turno_actual: 40, jugador_en_turno: null });
});

test('turno 40: empate territorial se resuelve por oro', async () => {
    partida.turno_actual = 40;
    segundo.oro = 10;
    jest.spyOn(Math, 'random').mockReturnValue(0.9);
    const resultado = await turnos.pasarTurno(9, 10);
    expect(resultado.ganador_id).toBe(20);
    expect(segundo.update).not.toHaveBeenCalled(); // no ingreso en partida terminada
});

test('turno 40: casillas y oro iguales producen empate', async () => {
    partida.turno_actual = 40;
    jest.spyOn(Math, 'random').mockReturnValue(0.9);
    const resultado = await turnos.pasarTurno(9, 10);
    expect(resultado).toMatchObject({ estado: 'finalizada', ganador_id: null, jugador_en_turno: null, turno_actual: 40 });
});

test('magos vivos: una tirada por mago, con máximo de tres de oro', async () => {
    expect(eventos.calcularBonoMagos(5, () => 0.01)).toBe(3);
    expect(eventos.calcularBonoMagos(5, () => 0.8)).toBe(0);
    unidades = [
        { jugador_id: 20, tipo: 'mago' },
        { jugador_id: 20, tipo: 'mago' },
    ];
    jest.spyOn(Math, 'random').mockReturnValue(0.1);
    await turnos.pasarTurno(9, 10);
    expect(segundo.oro).toBe(23); // 5 inicial + 16 casillas + 2 magos
});

test('no se sortean eventos en turnos que no son múltiplos de cinco', async () => {
    partida.turno_actual = 4;
    jest.spyOn(Math, 'random').mockReturnValue(0.1);
    await turnos.pasarTurno(9, 10);
    expect(CronicaEvento.create).toHaveBeenCalledTimes(2); // pasar + ingreso; sin evento
    expect(partida.turno_actual).toBe(5);
});