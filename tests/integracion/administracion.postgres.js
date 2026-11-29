const { randomBytes } = require('node:crypto');
const bcrypt = require('bcrypt');
const request = require('supertest');

const app = require('../../src/app');
const { AuditoriaBajaUsuario, Usuario, sequelize } = require('../../src/models');

const contrasena = 'solo-prueba-postgres';
let cuentas = [];
let api;

beforeAll(async () => {
  if (!sequelize.config.database.endsWith('_test')) {
    throw new Error('Selecciona una base local de pruebas con sufijo _test.');
  }
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  sequelize.options.logging = false;
  await sequelize.authenticate();
  api = request(app.callback());
  const marca = randomBytes(6).toString('hex');
  const hash = await bcrypt.hash(contrasena, 4);
  cuentas = await Usuario.bulkCreate(['admin', 'baja', 'rollback'].map((nombre) => ({
    nombre_usuario: `${nombre}_${marca}`,
    correo: `${nombre}_${marca}@example.test`,
    rol: nombre === 'admin' ? 'Administrador' : 'Jugador',
    contrasena: hash,
  })), { returning: true });
});

afterAll(async () => {
  try {
    if (cuentas.length) {
      const ids = cuentas.map((cuenta) => cuenta.usuario_id);
      await AuditoriaBajaUsuario.destroy({ where: { administrador_id: ids[0] } });
      await Usuario.destroy({ where: { usuario_id: ids } });
    }
  } finally {
    await sequelize.close();
  }
});

test('la baja persiste y una inserción fallida revierte el borrado', async () => {
  const [actor, baja, rollback] = cuentas;
  const login = await api.post('/api/auth/login').send({ correo: actor.correo, contrasena }).expect(200);
  const auth = `Bearer ${login.body.token}`;
  await api.delete(`/api/usuarios/${baja.usuario_id}`).set('Authorization', auth).expect(200);
  expect(await Usuario.findByPk(baja.usuario_id)).toBeNull();
  const lectura = await api.get('/api/admin/auditoria-bajas').set('Authorization', auth).expect(200);
  expect(lectura.body.bajas).toContainEqual(expect.objectContaining({
    administrador_id: actor.usuario_id,
    usuario_eliminado_id: baja.usuario_id,
    operacion: 'baja_usuario',
    fecha: expect.any(String),
  }));

  const crear = AuditoriaBajaUsuario.create.bind(AuditoriaBajaUsuario);
  const falla = jest.spyOn(AuditoriaBajaUsuario, 'create').mockImplementationOnce((datos, opciones) => (
    crear({ ...datos, fecha: null }, { ...opciones, validate: false })
  ));
  const registroError = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await api.delete(`/api/usuarios/${rollback.usuario_id}`).set('Authorization', auth).expect(500);
  } finally {
    falla.mockRestore();
    registroError.mockRestore();
  }
  expect(await Usuario.findByPk(rollback.usuario_id)).not.toBeNull();
  expect(await AuditoriaBajaUsuario.count({ where: { usuario_eliminado_id: rollback.usuario_id } }))
    .toBe(0);
});
