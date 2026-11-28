// E5: los detalles del historial usan los valores de las jugadas reales.
jest.mock('../src/models', () => ({
    sequelize: { transaction: jest.fn() },
    Partida: { findByPk: jest.fn() },
    PartidaJugador: { update: jest.fn(), findOne: jest.fn() },
    Casilla: { findOne: jest.fn(), findAll: jest.fn() },
    Unidad: { create: jest.fn(), findByPk: jest.fn() },
    Mejora: { create: jest.fn(), findAll: jest.fn(), findByPk: jest.fn(), destroy: jest.fn() },
    TipoMejora: { findByPk: jest.fn(), findAll: jest.fn() },
    TipoUnidad: { findByPk: jest.fn(), findAll: jest.fn() },
    Usuario: { findByPk: jest.fn() },
}));
jest.mock('../src/services/turnos.service', () => ({
    validarJugada: jest.fn(),
    cambiarTurno: jest.fn(),
    resumenTurno: jest.fn(),
}));
jest.mock('../src/services/cronica.service', () => ({ registrar: jest.fn() }));
jest.mock('../src/services/combate.service', () => ({ resolverCombate: jest.fn() }));

const {
    sequelize, PartidaJugador, Casilla, Unidad, Mejora, TipoMejora, TipoUnidad, Usuario,
} = require('../src/models');
const turnos = require('../src/services/turnos.service');
const cronica = require('../src/services/cronica.service');
const combate = require('../src/services/combate.service');
const mejoras = require('../src/services/mejoras.service');
const unidades = require('../src/services/unidades.service');
const eventos = require('../src/services/eventos.service');

const transaction = { id: 'prueba-b2' };
let partida;
let jugador;
let rival;
let origen;
let destino;
let unidad;

function casilla(x, y, dueno_id, unidad_id = null) {
    return {
        x, y, dueno_id, unidad_id,
        update: jest.fn(async function (cambios) { Object.assign(this, cambios); }),
    };
}

beforeEach(() => {
    jest.resetAllMocks();
    sequelize.transaction.mockImplementation((ejecutar) => ejecutar(transaction));
    partida = { partida_id: 4, turno_actual: 2, estado: 'en_progreso' };
    jugador = {
        jugador_id: 10, oro: 20,
        update: jest.fn(async function (cambios) { Object.assign(this, cambios); }),
    };
    rival = {
        jugador_id: 20, oro: 11,
        update: jest.fn(async function (cambios) { Object.assign(this, cambios); }),
    };
    turnoMock();
    Usuario.findByPk.mockImplementation(async (id) => ({ nombre_usuario: `Jugador${id}` }));
    PartidaJugador.findOne.mockResolvedValue(jugador);
    PartidaJugador.update.mockResolvedValue([1]);
    Mejora.findAll.mockResolvedValue([]);
    origen = casilla(1, 1, 10, 33);
    destino = casilla(1, 2, null);
    Casilla.findOne.mockImplementation(async ({ where }) => (
        where.unidad_id !== undefined ? origen : destino
    ));
    unidad = { unidad_id: 33, partida_id: 4, jugador_id: 10, tipo: 'caballero' };
    Unidad.findByPk.mockResolvedValue(unidad);
    TipoUnidad.findByPk.mockResolvedValue({ tipo: 'caballero' });
    TipoMejora.findByPk.mockResolvedValue({ tipo: 'escudo_hierro', precio: 7, bono: 2 });
    Mejora.create.mockResolvedValue({ mejora_id: 90, tipo: 'escudo_hierro', unidad_id: null });
    Unidad.create.mockResolvedValue({ unidad_id: 40, tipo: 'caballero' });
});

function turnoMock() {
    turnos.validarJugada.mockResolvedValue({ partida, jugador, rival });
    turnos.resumenTurno.mockReturnValue({ partida_id: 4, estado: 'en_progreso' });
}

function detalleDe(tipo) {
    const llamada = cronica.registrar.mock.calls.find((args) => args[4]?.tipoAccion === tipo);
    expect(llamada).toBeDefined();
    expect(llamada[3]).toBe(transaction);
    expect(llamada[4].actorId).toBe(10);
    return llamada[4].detallePrivado;
}

test('compra: guarda el precio real del catálogo y el saldo en la misma transacción', async () => {
    await mejoras.comprar(4, 10, 'escudo_hierro');
    expect(PartidaJugador.update).toHaveBeenCalledWith(
        { oro: 13 }, { where: { partida_id: 4, jugador_id: 10 }, transaction },
    );
    expect(detalleDe('comprar_mejora')).toEqual({
        monto_oro: -7, tipo_mejora: 'escudo_hierro', mejora_id: 90, oro_restante: 13,
    });
    expect(PartidaJugador.update.mock.invocationCallOrder[0])
        .toBeLessThan(cronica.registrar.mock.invocationCallOrder[0]);
});

test('compra sin oro: responde 422 y no crea movimientos de historial', async () => {
    jugador.oro = 1;
    await expect(mejoras.comprar(4, 10, 'escudo_hierro')).rejects.toMatchObject({ status: 422 });
    expect(Mejora.create).not.toHaveBeenCalled();
    expect(cronica.registrar).not.toHaveBeenCalled();
});

test('reclutamiento: registra costo, unidad, posición y oro restante', async () => {
    destino = casilla(2, 3, 10);
    await unidades.reclutar(4, 10, 'caballero', { x: 2, y: 3 });
    expect(detalleDe('reclutar_unidad')).toEqual({
        monto_oro: -5, tipo_unidad: 'caballero', unidad_id: 40,
        casilla: { x: 2, y: 3 }, oro_restante: 15,
    });
    expect(PartidaJugador.update).toHaveBeenCalledWith(
        { oro: 15 }, { where: { partida_id: 4, jugador_id: 10 }, transaction },
    );
});

test('conquista: registra coordenadas y dueño anterior sin perder ese valor al actualizar', async () => {
    destino.dueno_id = 20;
    await unidades.mover(4, 10, 33, { x: 1, y: 2 });
    expect(destino.dueno_id).toBe(10);
    expect(detalleDe('conquistar_casilla')).toEqual({
        unidad_id: 33, origen: { x: 1, y: 1 }, destino: { x: 1, y: 2 }, dueno_anterior_id: 20,
    });
});

test('reposicionamiento propio: conserva el tipo mover_unidad', async () => {
    destino.dueno_id = 10;
    await unidades.mover(4, 10, 33, { x: 1, y: 2 });
    expect(detalleDe('mover_unidad').dueno_anterior_id).toBe(10);
});

test.each([
    ['atacante', 'victoria', 44],
    ['defensor', 'derrota', null],
])('combate con ganador %s: registra el resultado real', async (ganador, resultado, perdida) => {
    destino.dueno_id = 20;
    destino.unidad_id = 44;
    const defensor = {
        unidad_id: 44, partida_id: 4, jugador_id: 20, tipo: 'arquero',
        destroy: jest.fn(),
    };
    Unidad.findByPk.mockImplementation(async (id) => (id === 33 ? unidad : defensor));
    TipoUnidad.findByPk.mockImplementation(async (tipo) => ({
        tipo, ataque_base: 3, defensa_base: 2, ventaja_contra: 'arquero',
    }));
    combate.resolverCombate.mockReturnValue({ ganador });
    await unidades.mover(4, 10, 33, { x: 1, y: 2 });
    const detalle = detalleDe('combate');
    expect(detalle).toEqual({
        unidad_id: 33, unidad_rival_id: 44,
        origen: { x: 1, y: 1 }, destino: { x: 1, y: 2 },
        resultado, unidad_perdida_id: perdida,
    });
});

test('equipar una mejora: conserva los identificadores de la acción', async () => {
    const mejora = {
        mejora_id: 90, partida_id: 4, jugador_id: 10, unidad_id: null, tipo: 'escudo_hierro',
        update: jest.fn(),
    };
    Mejora.findByPk.mockResolvedValue(mejora);
    await mejoras.equipar(4, 10, 33, 90);
    expect(detalleDe('equipar_mejora')).toEqual({
        unidad_id: 33, mejora_id: 90, tipo_mejora: 'escudo_hierro',
    });
});

test('bendición: mantiene el aviso público y registra los +3 privados de cada jugador', async () => {
    const azar = jest.fn().mockReturnValueOnce(0.1).mockReturnValueOnce(0.8);
    await eventos.resolverEvento(partida, [jugador, rival], transaction, azar);
    expect(jugador.oro).toBe(23);
    expect(rival.oro).toBe(14);
    expect(cronica.registrar).toHaveBeenCalledTimes(3);
    const [publico, primero, segundo] = cronica.registrar.mock.calls;
    expect(publico[4]).toEqual({ tipoAccion: 'evento_bendicion' });
    expect(primero[4]).toEqual({
        actorId: 10, tipoAccion: 'ingreso_bendicion',
        detallePrivado: { monto_oro: 3, oro_restante: 23 },
    });
    expect(segundo[4]).toEqual({
        actorId: 20, tipoAccion: 'ingreso_bendicion',
        detallePrivado: { monto_oro: 3, oro_restante: 14 },
    });
    expect(cronica.registrar.mock.calls.every((args) => args[3] === transaction)).toBe(true);
});