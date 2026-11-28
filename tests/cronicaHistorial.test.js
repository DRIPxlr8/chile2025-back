// Pruebas E5: la ampliación de crónica no rompe los eventos de E4.
jest.mock('../src/models', () => ({
    Partida: { findByPk: jest.fn() },
    CronicaEvento: { create: jest.fn(), findAll: jest.fn() },
}));

const { Partida, CronicaEvento } = require('../src/models');
const cronica = require('../src/services/cronica.service');

beforeEach(() => {
    jest.resetAllMocks();
});

test('un evento antiguo se guarda sin actor ni detalle privado', async () => {
    const transaction = { id: 't1' };
    CronicaEvento.create.mockResolvedValue({});

    await cronica.registrar(4, 2, 'El jugador pasó turno', transaction);

    expect(CronicaEvento.create).toHaveBeenCalledWith({
        partida_id: 4,
        turno: 2,
        descripcion: 'El jugador pasó turno',
        actor_id: null,
        tipo_accion: null,
        detalle_privado: null,
    }, { transaction });
});

test('el evento nuevo guarda actor y detalle privado en la misma transacción', async () => {
    const transaction = { id: 't2' };
    const detalle = { monto_oro: -3, tipo_mejora: 'espada_acero' };
    CronicaEvento.create.mockResolvedValue({});

    await cronica.registrar(4, 3, 'Jugador compró una mejora', transaction, {
        actorId: 12,
        tipoAccion: 'comprar_mejora',
        detallePrivado: detalle,
    });

    expect(CronicaEvento.create).toHaveBeenCalledWith({
        partida_id: 4,
        turno: 3,
        descripcion: 'Jugador compró una mejora',
        actor_id: 12,
        tipo_accion: 'comprar_mejora',
        detalle_privado: detalle,
    }, { transaction });
});

test('el historial público no revela los metadatos privados ni en filas nuevas ni antiguas', async () => {
    Partida.findByPk.mockResolvedValue({ partida_id: 4 });
    CronicaEvento.findAll.mockResolvedValue([
        { cronica_id: 1, turno: 1, descripcion: 'Partida creada' },
        {
            cronica_id: 2, turno: 2, descripcion: 'Compró una mejora',
            actor_id: 12,
            tipo_accion: 'comprar_mejora',
            detalle_privado: { monto_oro: -3, tipo_mejora: 'espada_acero' },
        },
    ]);

    const historial = await cronica.listarHistorial(4);

    expect(historial).toEqual([
        { turno: 1, descripcion: 'Partida creada' },
        { turno: 2, descripcion: 'Compró una mejora' },
    ]);
    expect(CronicaEvento.findAll).toHaveBeenCalledWith({
        where: { partida_id: 4 },
        order: [['cronica_id', 'ASC']],
    });
});

test('los eventos recientes tampoco incluyen datos privados', async () => {
    CronicaEvento.findAll.mockResolvedValue([
        {
            turno: 3, descripcion: 'Compró una mejora',
            actor_id: 12, detalle_privado: { tipo_mejora: 'espada_acero' },
        },
    ]);

    const recientes = await cronica.listarRecientes(4);
    expect(recientes).toEqual([{ turno: 3, descripcion: 'Compró una mejora' }]);
});