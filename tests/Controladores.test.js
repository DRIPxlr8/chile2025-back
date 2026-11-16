// Pruebas B1 para el contrato A3: el actor proviene del JWT y no del body/query.
// Se simulan los servicios para comprobar los argumentos que reciben los controladores.
jest.mock('../src/services/partidas.service', () => ({
    crear: jest.fn(), unirse: jest.fn(), cancelar: jest.fn(),
}));
jest.mock('../src/services/estado.service', () => ({ consultarEstado: jest.fn() }));
jest.mock('../src/services/jugadores.service', () => ({ consultar: jest.fn() }));
jest.mock('../src/services/turnos.service', () => ({ pasarTurno: jest.fn(), rendirse: jest.fn() }));
jest.mock('../src/services/unidades.service', () => ({ reclutar: jest.fn(), mover: jest.fn() }));
jest.mock('../src/services/mejoras.service', () => ({
    comprar: jest.fn(), equipar: jest.fn(), listarVisibles: jest.fn(),
}));
jest.mock('../src/utils/avisarPartida', () => ({ avisarPartida: jest.fn() }));

const partidasServicio = require('../src/services/partidas.service');
const estadoServicio = require('../src/services/estado.service');
const jugadoresServicio = require('../src/services/jugadores.service');
const turnosServicio = require('../src/services/turnos.service');
const unidadesServicio = require('../src/services/unidades.service');
const mejorasServicio = require('../src/services/mejoras.service');

const partidas = require('../src/controllers/partidas.controller');
const jugadores = require('../src/controllers/jugadores.controller');
const turnos = require('../src/controllers/turnos.controller');
const unidades = require('../src/controllers/unidades.controller');
const mejoras = require('../src/controllers/mejoras.controller');

function contexto({ body = {}, query = {}, params = {}, usuarioId = 17 } = {}) {
    return {
        request: { body },
        query,
        params,
        state: { user: { usuario_id: usuarioId, rol: 'Jugador' } },
        set: jest.fn(),
    };
}

beforeEach(() => jest.clearAllMocks());

test('crear partida usa el usuario del JWT sin jugador_id en el body', async () => {
    partidasServicio.crear.mockResolvedValue({ partida_id: 5 });
    const ctx = contexto({ body: { nombre_partida: 'Partida de prueba' } });

    await partidas.crear(ctx);

    expect(partidasServicio.crear).toHaveBeenCalledWith(17, 'Partida de prueba');
    expect(ctx.status).toBe(201);
});

test('unirse toma el actor del JWT y mantiene partida_id de la URL', async () => {
    partidasServicio.unirse.mockResolvedValue({ partida_id: 5 });
    const ctx = contexto({ params: { partida_id: '5' } });

    await partidas.unirse(ctx);

    expect(partidasServicio.unirse).toHaveBeenCalledWith(5, 17);
    expect(ctx.status).toBe(201);
});

test('consultar estado usa el JWT sin query jugador_id', async () => {
    estadoServicio.consultarEstado.mockResolvedValue({ partida_id: 5 });
    const ctx = contexto({ params: { partida_id: '5' } });

    await partidas.estado(ctx);

    expect(estadoServicio.consultarEstado).toHaveBeenCalledWith(5, 17);
    expect(ctx.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
});

test('jugador_id de la ruta identifica el recurso, no reemplaza al solicitante', async () => {
    jugadoresServicio.consultar.mockResolvedValue({ jugador_id: 23 });
    const ctx = contexto({ params: { partida_id: '5', jugador_id: '23' } });

    await jugadores.consultar(ctx);

    expect(jugadoresServicio.consultar).toHaveBeenCalledWith(5, 23, 17);
});

test('pasar turno usa el usuario autenticado sin ID en el body', async () => {
    turnosServicio.pasarTurno.mockResolvedValue({ turno_actual: 2 });
    const ctx = contexto({ params: { partida_id: '5' } });

    await turnos.pasarTurno(ctx);

    expect(turnosServicio.pasarTurno).toHaveBeenCalledWith(5, 17);
});

test('mover unidad conserva unidad_id de la URL y actor del JWT', async () => {
    unidadesServicio.mover.mockResolvedValue({});
    const ctx = contexto({
        params: { partida_id: '5', unidad_id: '9' },
        body: { casilla_destino: { x: 2, y: 3 } },
    });

    await unidades.mover(ctx);

    expect(unidadesServicio.mover).toHaveBeenCalledWith(5, 17, 9, { x: 2, y: 3 });
});

test('equipar mejora conserva los IDs de recursos de la URL', async () => {
    mejorasServicio.equipar.mockResolvedValue({});
    const ctx = contexto({
        params: { partida_id: '5', unidad_id: '9', mejora_id: '12' },
    });

    await mejoras.equipar(ctx);

    expect(mejorasServicio.equipar).toHaveBeenCalledWith(5, 17, 9, 12);
});

test('comprar mejora usa el JWT y solamente tipo_mejora en el body', async () => {
    mejorasServicio.comprar.mockResolvedValue({});
    const ctx = contexto({
        params: { partida_id: '5' }, body: { tipo_mejora: 'espada_acero' },
    });

    await mejoras.comprar(ctx);

    expect(mejorasServicio.comprar).toHaveBeenCalledWith(5, 17, 'espada_acero');
});

test('rechaza jugador_id del body para impedir suplantación', async () => {
    const ctx = contexto({
        body: { nombre_partida: 'Prueba', jugador_id: 99 },
    });

    await expect(partidas.crear(ctx)).rejects.toMatchObject({
        status: 400, codigo: 'solicitud_invalida',
    });
    expect(partidasServicio.crear).not.toHaveBeenCalled();
});

test('rechaza solicitante_id y jugador_id antiguos en la query', async () => {
    const ctx = contexto({
        params: { partida_id: '5', jugador_id: '17' },
        query: { solicitante_id: '99' },
    });

    await expect(jugadores.consultar(ctx)).rejects.toMatchObject({
        status: 400, codigo: 'solicitud_invalida',
    });
    expect(jugadoresServicio.consultar).not.toHaveBeenCalled();

    const estadoCtx = contexto({ params: { partida_id: '5' }, query: { jugador_id: '99' } });
    await expect(partidas.estado(estadoCtx)).rejects.toMatchObject({
        status: 400, codigo: 'solicitud_invalida',
    });
    expect(estadoServicio.consultarEstado).not.toHaveBeenCalled();
});

test('un controlador protegido rechaza la ausencia de usuario autenticado', async () => {
    const ctx = contexto({ params: { partida_id: '5' } });
    ctx.state.user = undefined;

    await expect(turnos.pasarTurno(ctx)).rejects.toMatchObject({
        status: 401, codigo: 'token_invalido',
    });
    expect(turnosServicio.pasarTurno).not.toHaveBeenCalled();
});