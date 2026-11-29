const Router = require('@koa/router');
const partidas = require('../controllers/partidas.controller');
const usuarios = require('../controllers/usuarios.controller');
const jugadores = require('../controllers/jugadores.controller');
const casillas = require('../controllers/casillas.controller');
const turnos = require('../controllers/turnos.controller');
const cronica = require('../controllers/cronica.controller');
const historial = require('../controllers/historial.controller');
const unidades = require('../controllers/unidades.controller');
const mejoras = require('../controllers/mejoras.controller');
const estadisticas = require('../controllers/estadisticas.controller');
const { autenticar } = require('../middlewares/autenticar');
const { soloAdmin } = require('../middlewares/soloAdmin');
const admin = require('../controllers/admin.controller');
const { soloParticipante, verDetallePartida } = require('../middlewares/soloParticipante');

const router = new Router({ prefix: '/api' });

router.get('/disponible', (ctx) => { ctx.status = 200; ctx.body = { estado: 'ok' }; });
router.get('/me/historial', autenticar, historial.consultar);
router.post('/partidas', autenticar, partidas.crear); // 201
router.get('/partidas', autenticar, partidas.listar); // ?estado=en_espera
router.get('/partidas/:partida_id', autenticar, verDetallePartida, partidas.obtener);
router.delete('/partidas/:partida_id', autenticar, partidas.cancelar); // ?jugador_id=
router.post('/partidas/:partida_id/jugadores', autenticar, partidas.unirse); // 201

router.post('/usuarios', usuarios.registrar);
router.post('/auth/login', usuarios.login);
router.get('/usuarios', autenticar, soloAdmin, usuarios.listar);
router.get('/usuarios/:usuario_id', autenticar, usuarios.obtener);
router.patch('/usuarios/:usuario_id', autenticar, usuarios.actualizar);
router.delete('/usuarios/:usuario_id', autenticar, usuarios.eliminar);

router.get('/partidas/:partida_id/jugadores/:jugador_id', autenticar, jugadores.consultar);
router.get('/partidas/:partida_id/estado', autenticar, partidas.estado); // ?jugador_id=

router.get('/partidas/:partida_id/casillas', autenticar, soloParticipante, casillas.listar);
router.get('/partidas/:partida_id/casillas/:x/:y', autenticar, soloParticipante, casillas.consultar);

router.patch('/partidas/:partida_id/turno', autenticar, turnos.pasarTurno);
router.post('/partidas/:partida_id/rendicion', autenticar, turnos.rendirse);

router.get('/partidas/:partida_id/cronica', autenticar, soloParticipante, cronica.listar);

router.get('/partidas/:partida_id/unidades', autenticar, soloParticipante, unidades.listar);
router.get('/partidas/:partida_id/unidades/:unidad_id', autenticar, soloParticipante, unidades.consultar);
router.post('/partidas/:partida_id/unidades', autenticar, unidades.reclutar); // 201
router.patch('/partidas/:partida_id/unidades/:unidad_id', autenticar, unidades.mover);

router.get('/tipos-mejora', autenticar, mejoras.catalogo);
router.get('/partidas/:partida_id/mejoras', autenticar, mejoras.listar); // ?jugador_id=
router.post('/partidas/:partida_id/mejoras', autenticar, mejoras.comprar); // 201
router.put('/partidas/:partida_id/unidades/:unidad_id/mejoras/:mejora_id', autenticar, mejoras.equipar);

router.get('/estadisticas/globales', autenticar, estadisticas.globales);

router.get('/admin/resumen', autenticar, soloAdmin, admin.resumen);
router.get('/admin/auditoria-bajas', autenticar, soloAdmin, admin.listarBajas);
router.get('/admin/partidas/:partida_id/acciones', autenticar, soloAdmin, cronica.listar);

module.exports = router;
