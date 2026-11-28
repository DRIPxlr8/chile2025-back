// E5: historial personal con datos reales y privados solo para su titular.
jest.mock('../src/models', () => ({
    PartidaJugador: { findAll: jest.fn() },
    Partida: { findAll: jest.fn() },
    Usuario: { findAll: jest.fn() },
    Casilla: { findAll: jest.fn() },
    CronicaEvento: { findAll: jest.fn() },
}));

const { PartidaJugador, Partida, Usuario, Casilla, CronicaEvento } = require('../src/models');
const historial = require('../src/services/historial.service');

beforeEach(() => {
    jest.resetAllMocks();
    PartidaJugador.findAll.mockImplementation(async ({ where }) => (
        where.jugador_id ? [{ partida_id: 7, jugador_id: 10 }] : [
            { partida_id: 7, jugador_id: 10 },
            { partida_id: 7, jugador_id: 20 },
        ]
    ));
    Partida.findAll.mockResolvedValue([{
        partida_id: 7, nombre_partida: 'Frontera', estado: 'finalizada',
        ganador_id: 10,
        createdAt: '2026-11-20T10:00:00Z', updatedAt: '2026-11-20T12:00:00Z',
    }]);
    Usuario.findAll.mockResolvedValue([{ usuario_id: 20, nombre_usuario: 'Lyria' }]);
    Casilla.findAll.mockResolvedValue([
        ...Array.from({ length: 39 }, (_, i) => ({ partida_id: 7, x: i % 8, y: Math.floor(i / 8), dueno_id: 10 })),
        ...Array.from({ length: 25 }, (_, i) => ({ partida_id: 7, x: (i + 39) % 8, y: Math.floor((i + 39) / 8), dueno_id: 20 })),
    ]);
    CronicaEvento.findAll.mockResolvedValue([
        { partida_id: 7, cronica_id: 1, turno: 1, descripcion: 'Partida creada' },
        {
            partida_id: 7, cronica_id: 2, turno: 2, descripcion: 'Arkan compró una mejora',
            actor_id: 10, tipo_accion: 'comprar_mejora',
            detalle_privado: { monto_oro: -3, tipo_mejora: 'espada_acero' },
            createdAt: '2026-11-20T11:00:00Z',
        },
        {
            partida_id: 7, cronica_id: 3, turno: 3, descripcion: 'Lyria compró una mejora',
            actor_id: 20, tipo_accion: 'comprar_mejora',
            detalle_privado: { monto_oro: -3, tipo_mejora: 'escudo_hierro' },
            createdAt: '2026-11-20T11:30:00Z',
        },
    ]);
});

test('sin partidas devuelve un arreglo vacío y no consulta datos de otras cuentas', async () => {
    PartidaJugador.findAll.mockResolvedValueOnce([]);
    expect(await historial.consultar(99)).toEqual({ partidas: [] });
    expect(PartidaJugador.findAll).toHaveBeenCalledWith({ where: { jugador_id: 99 } });
    expect(Partida.findAll).not.toHaveBeenCalled();
    expect(CronicaEvento.findAll).not.toHaveBeenCalled();
});

test('muestra victoria, oponente, fecha y 39 casillas al cierre', async () => {
    const respuesta = await historial.consultar(10);
    expect(respuesta.partidas).toHaveLength(1);
    const partida = respuesta.partidas[0];
    expect(partida).toMatchObject({
        partida_id: 7,
        nombre_partida: 'Frontera',
        resultado: 'victoria',
        fecha_inicio: '2026-11-20T10:00:00Z',
        fecha_termino: '2026-11-20T12:00:00Z',
        casillas_al_cierre: 39,
        oponente: { jugador_id: 20, nombre_usuario: 'Lyria' },
    });
    expect(Partida.findAll).toHaveBeenCalledWith({
        where: { partida_id: [7] },
        order: [['createdAt', 'DESC'], ['partida_id', 'DESC']],
    });
});

test('conserva eventos antiguos y solo muestra los detalles privados del titular', async () => {
    const { acciones } = (await historial.consultar(10)).partidas[0];
    expect(acciones).toHaveLength(3);
    expect(acciones[0]).toEqual({
        turno: 1, fecha: null, tipo_accion: null,
        descripcion: 'Partida creada', propia: false, detalle: null,
    });
    expect(acciones[1]).toMatchObject({
        tipo_accion: 'comprar_mejora', propia: true,
        detalle: { monto_oro: -3, tipo_mejora: 'espada_acero' },
    });
    expect(acciones[2]).toMatchObject({
        tipo_accion: 'comprar_mejora', propia: false, detalle: null,
    });
    expect(JSON.stringify(acciones)).not.toContain('escudo_hierro');
    expect(JSON.stringify(acciones)).not.toContain('contrasena');
    expect(CronicaEvento.findAll).toHaveBeenCalledWith({
        where: { partida_id: [7] },
        order: [['partida_id', 'ASC'], ['cronica_id', 'ASC']],
    });
});

test('desde la cuenta rival, los detalles privados se invierten y el resultado es derrota', async () => {
    PartidaJugador.findAll.mockImplementation(async ({ where }) => (
        where.jugador_id ? [{ partida_id: 7, jugador_id: 20 }] : [
            { partida_id: 7, jugador_id: 10 }, { partida_id: 7, jugador_id: 20 },
        ]
    ));
    Usuario.findAll.mockResolvedValue([{ usuario_id: 10, nombre_usuario: 'Arkan' }]);
    const partida = (await historial.consultar(20)).partidas[0];
    expect(partida.resultado).toBe('derrota');
    expect(partida.casillas_al_cierre).toBe(25);
    expect(partida.oponente.nombre_usuario).toBe('Arkan');
    expect(partida.acciones[1].detalle).toBeNull();
    expect(partida.acciones[2].detalle.tipo_mejora).toBe('escudo_hierro');
});

test('empate sin tablero completo indica puntuación no disponible, sin inventar cero', async () => {
    Partida.findAll.mockResolvedValue([{ partida_id: 7, estado: 'finalizada', ganador_id: null }]);
    Casilla.findAll.mockResolvedValue([{ partida_id: 7, dueno_id: 10 }]);
    const partida = (await historial.consultar(10)).partidas[0];
    expect(partida.resultado).toBe('empate');
    expect(partida.casillas_al_cierre).toBeNull();
    expect(partida.fecha_termino).toBeNull();
});

test('partida en progreso no inventa resultado ni puntuación, sin rival aún admite null', async () => {
    Partida.findAll.mockResolvedValue([{ partida_id: 7, estado: 'en_espera', ganador_id: null }]);
    PartidaJugador.findAll.mockImplementation(async ({ where }) => (
        where.jugador_id ? [{ partida_id: 7, jugador_id: 10 }] : [{ partida_id: 7, jugador_id: 10 }]
    ));
    const partida = (await historial.consultar(10)).partidas[0];
    expect(partida.resultado).toBeNull();
    expect(partida.fecha_termino).toBeNull();
    expect(partida.casillas_al_cierre).toBeNull();
    expect(partida.oponente).toBeNull();
    expect(Casilla.findAll).not.toHaveBeenCalled();
    expect(Usuario.findAll).not.toHaveBeenCalled();
});

test('si una membresía antigua no tiene partida, no muestra registros inexistentes', async () => {
    Partida.findAll.mockResolvedValue([]);
    expect(await historial.consultar(10)).toEqual({ partidas: [] });
    expect(CronicaEvento.findAll).not.toHaveBeenCalled();
});