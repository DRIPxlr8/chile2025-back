const { randomBytes } = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { Op } = require('sequelize');

jest.mock('../src/models', () => ({
  AuditoriaBajaUsuario: { create: jest.fn(), findAll: jest.fn() },
  CronicaEvento: { findAll: jest.fn() },
  Partida: { count: jest.fn(), findAll: jest.fn(), findByPk: jest.fn() },
  PartidaJugador: { count: jest.fn() },
  Usuario: {
    create: jest.fn(), findAll: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(),
  },
  sequelize: { transaction: jest.fn() },
}));

const app = require('../src/app');
const {
  AuditoriaBajaUsuario, CronicaEvento, Partida, PartidaJugador, Usuario, sequelize,
} = require('../src/models');

const administrador = { usuario_id: 1, rol: 'Administrador' };
const jugador = { usuario_id: 2, rol: 'Jugador' };
const otro = { usuario_id: 3, rol: 'Jugador' };
const transaccion = { LOCK: { UPDATE: 'UPDATE' } };
const api = request(app.callback());

function conSesion(solicitud, cuenta, expiresIn = '2h') {
  const token = jwt.sign(cuenta, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn });
  return solicitud.set('Authorization', `Bearer ${token}`);
}

beforeEach(() => {
  jest.resetAllMocks();
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  Usuario.findByPk.mockImplementation(async (id) => (
    [administrador, jugador, otro].find((cuenta) => cuenta.usuario_id === id)
  ));
  Usuario.findAll.mockResolvedValue([{ ...jugador, contrasena: 'hash' }]);
  Partida.count.mockResolvedValue(1);
  Partida.findByPk.mockResolvedValue({ partida_id: 4 });
  CronicaEvento.findAll.mockResolvedValue([{ turno: 3, descripcion: 'Fin del turno', detalle_privado: 'privado' }]);
  AuditoriaBajaUsuario.findAll.mockResolvedValue([]);
});

test.each([
  ['/api/usuarios', [{ usuario_id: 2, rol: 'Jugador' }]],
  ['/api/admin/resumen', { partidas_activas: 1 }],
  ['/api/admin/partidas/4/acciones', [{ turno: 3, descripcion: 'Fin del turno' }]],
  ['/api/admin/auditoria-bajas', { bajas: [], siguiente: null }],
])('%s distingue sesión ausente, jugador y administrador', async (ruta, esperado) => {
  await api.get(ruta).expect(401).expect(({ body }) => {
    expect(body.error).toBe('token_requerido');
  });
  await conSesion(api.get(ruta), jugador).expect(403).expect(({ body }) => {
    expect(body.error).toBe('sin_permiso');
  });
  expect(Partida.count).not.toHaveBeenCalled();
  expect(CronicaEvento.findAll).not.toHaveBeenCalled();
  expect(AuditoriaBajaUsuario.findAll).not.toHaveBeenCalled();
  expect(Usuario.findAll).not.toHaveBeenCalled();
  await conSesion(api.get(ruta), administrador).expect(200, esperado);
});

test('rechaza un JWT expirado y uno inválido', async () => {
  const check = ({ body }) => expect(body.error).toBe('token_invalido');
  const ruta = '/api/admin/auditoria-bajas';
  await api.get(ruta).set('Authorization', 'Bearer invalido').expect(401).expect(check);
  await conSesion(api.get(ruta), administrador, -1).expect(401).expect(check);
  expect(AuditoriaBajaUsuario.findAll).not.toHaveBeenCalled();
});

test('registra un jugador con bcrypt y no devuelve el hash', async () => {
  Usuario.findOne.mockResolvedValue(null);
  Usuario.findAll.mockResolvedValue([]);
  Usuario.create.mockImplementation(async (cuenta) => ({ ...cuenta, usuario_id: 4 }));
  const contrasena = 'clave-de-prueba';
  const payload = { nombre_usuario: 'Demo', correo: 'persona@example.test', contrasena };
  await api.post('/api/usuarios').send({ ...payload, rol: 'Administrador' }).expect(403);
  expect(Usuario.create).not.toHaveBeenCalled();
  const respuesta = await api.post('/api/usuarios').send(payload).expect(201);
  expect(respuesta.body).toMatchObject({ usuario_id: 4, rol: 'Jugador' });
  expect(respuesta.body).not.toHaveProperty('contrasena');
  const [[datos]] = Usuario.create.mock.calls;
  expect(datos.contrasena).not.toBe(contrasena);
  expect(await bcrypt.compare(contrasena, datos.contrasena)).toBe(true);
});

test('pagina la auditoría con un cursor y valida el filtro', async () => {
  const ruta = '/api/admin/auditoria-bajas';
  const primera = { auditoria_id: 7, administrador_id: 1, usuario_eliminado_id: 3 };
  const segunda = { ...primera, auditoria_id: 6, usuario_eliminado_id: 4 };
  AuditoriaBajaUsuario.findAll.mockResolvedValueOnce([primera, segunda]);
  const respuesta = await conSesion(api.get(ruta).query({ limite: 1, antes_de: 8 }), administrador)
    .expect(200, { bajas: [primera], siguiente: 7 });
  expect(respuesta.headers['cache-control']).toBe('no-store');
  expect(AuditoriaBajaUsuario.findAll).toHaveBeenCalledWith(expect.objectContaining({
    where: { auditoria_id: { [Op.lt]: 8 } },
    limit: 2,
    order: [['auditoria_id', 'DESC']],
  }));
  await conSesion(api.get(ruta).query({ limite: 0 }), administrador).expect(400);
  await conSesion(api.get(ruta).query({ antes_de: 'no-valido' }), administrador).expect(400);
  expect(AuditoriaBajaUsuario.findAll).toHaveBeenCalledTimes(1);
});

test('respeta los permisos de baja y la comprobación de partidas', async () => {
  const eliminar = jest.fn();
  Usuario.findByPk.mockImplementation(async (id) => ({
    ...[administrador, jugador, otro].find((cuenta) => cuenta.usuario_id === id),
    destroy: eliminar,
  }));
  sequelize.transaction.mockImplementation((operacion) => operacion(transaccion));
  PartidaJugador.count.mockResolvedValueOnce(1).mockResolvedValue(0);

  await conSesion(api.delete('/api/usuarios/3'), jugador).expect(403);
  expect(sequelize.transaction).not.toHaveBeenCalled();
  await conSesion(api.delete('/api/usuarios/3'), administrador).expect(409).expect(({ body }) => {
    expect(body.error).toBe('usuario_tiene_partidas');
  });
  expect(eliminar).not.toHaveBeenCalled();

  await conSesion(api.delete('/api/usuarios/2'), jugador).expect(200);
  expect(AuditoriaBajaUsuario.create).not.toHaveBeenCalled();

  await conSesion(api.delete('/api/usuarios/3'), administrador).expect(200);
  expect(eliminar).toHaveBeenCalledWith({ transaction: transaccion });
  expect(AuditoriaBajaUsuario.create).toHaveBeenCalledWith({
    administrador_id: 1,
    usuario_eliminado_id: 3,
    operacion: 'baja_usuario',
    fecha: expect.any(Date),
  }, { transaction: transaccion });
});
