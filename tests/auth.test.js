const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'secreto_prueba_jwt';

const { Usuario } = require('../src/models');

jest.mock('../src/controllers/turnos.controller', () => ({
    ...jest.requireActual('../src/controllers/turnos.controller'),
    pasarTurno: jest.fn(),
}));

const turnosController = require('../src/controllers/turnos.controller');
const app = require('../src/app');

describe('POST /api/auth/login', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('inicia sesión y devuelve un token válido para el usuario', async () => {
        const contrasena = 'clave123';
        const usuarioPrueba = {
            usuario_id: 1,
            nombre_usuario: 'JugadorPrueba',
            correo: 'jugador@prueba.com',
            contrasena: await bcrypt.hash(contrasena, 12),
            rol: 'Jugador',
        };

        const buscarUsuario = jest.spyOn(Usuario, 'findOne') //simula la búsqueda en psql
            .mockResolvedValue(usuarioPrueba);

        const respuesta = await request(app.callback())
            .post('/api/auth/login')
            .send({ correo: usuarioPrueba.correo, contrasena });

        expect(respuesta.status).toBe(200);
        expect(respuesta.body).toMatchObject({
            usuario_id: usuarioPrueba.usuario_id,
            nombre_usuario: usuarioPrueba.nombre_usuario,
            rol: usuarioPrueba.rol,
            token: expect.any(String),
        });
        expect(respuesta.body).not.toHaveProperty('contrasena');

        const payload = jwt.verify(respuesta.body.token, process.env.JWT_SECRET, {
            algorithms: ['HS256'],
        });

        expect(payload).toMatchObject({
            usuario_id: usuarioPrueba.usuario_id,
            rol: usuarioPrueba.rol,
        });
        expect(buscarUsuario).toHaveBeenCalledWith({
            where: { correo: usuarioPrueba.correo },
        });
    });

    test('rechaza una contraseña incorrecta y no devuelve un token', async () => {
        const correo = 'jugador@prueba.com';

        jest.spyOn(Usuario, 'findOne').mockResolvedValue({
            correo,
            contrasena: await bcrypt.hash('clave123', 12),
        });

        const respuesta = await request(app.callback())
            .post('/api/auth/login')
            .send({ correo, contrasena: 'claveIncorrecta' });

        expect(respuesta.status).toBe(401);
        expect(respuesta.body.error).toBe('credenciales_invalidas');
        expect(respuesta.body).not.toHaveProperty('token');
    });
});

test('rechaza pasar turno sin token antes de llamar al controlador', async () => {
    const respuesta = await request(app.callback())
        .patch('/api/partidas/1/turno');

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error).toBe('token_requerido');
    expect(turnosController.pasarTurno).not.toHaveBeenCalled();
});
