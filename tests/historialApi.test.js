// E5: endpoint de historial privado (JWT y rechazo de ID enviado por cliente).
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');

process.env.JWT_SECRET = randomBytes(32).toString('hex');

jest.mock('../src/models', () => ({
    Usuario: { findByPk: jest.fn() },
}));
jest.mock('../src/services/historial.service', () => ({ consultar: jest.fn() }));

const { Usuario } = require('../src/models');
const historial = require('../src/services/historial.service');
const app = require('../src/app');

function token(id) {
    return jwt.sign({ usuario_id: id, rol: 'Jugador' }, process.env.JWT_SECRET, {
        algorithm: 'HS256', expiresIn: '2h',
    });
}

beforeEach(() => {
    jest.clearAllMocks();
    Usuario.findByPk.mockImplementation(async (id) => ({ usuario_id: id, rol: 'Jugador' }));
    historial.consultar.mockResolvedValue({ partidas: [] });
});

test('sin token responde 401 sin consultar historial', async () => {
    const res = await request(app.callback()).get('/api/me/historial');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('token_requerido');
    expect(historial.consultar).not.toHaveBeenCalled();
});

test('token válido devuelve 200 y consulta el ID del JWT con no-store', async () => {
    const res = await request(app.callback())
        .get('/api/me/historial')
        .set('Authorization', `Bearer ${token(10)}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ partidas: [] });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(historial.consultar).toHaveBeenCalledWith(10);
});

test('no permite elegir el actor con jugador_id en query', async () => {
    const res = await request(app.callback())
        .get('/api/me/historial?jugador_id=20')
        .set('Authorization', `Bearer ${token(10)}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('solicitud_invalida');
    expect(historial.consultar).not.toHaveBeenCalled();
});

test('JWT inválido responde 401', async () => {
    const res = await request(app.callback())
        .get('/api/me/historial')
        .set('Authorization', 'Bearer token-falso');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('token_invalido');
    expect(historial.consultar).not.toHaveBeenCalled();
});