const { Op } = require('sequelize');
const { AuditoriaBajaUsuario, Partida } = require('../models');
const { entero, id } = require('../utils/validar');

async function resumen(ctx) {
  const partidasActivas = await Partida.count({
    where: { estado: 'en_progreso' },
  });

  ctx.body = { partidas_activas: partidasActivas };
}

async function listarBajas(ctx) {
  const { limite, antes_de: antesDe } = ctx.query;
  const tamano = limite === undefined ? 25 : entero(limite, 'limite', { min: 1, max: 100 });
  const where = antesDe === undefined
    ? {}
    : { auditoria_id: { [Op.lt]: id(antesDe, 'antes_de') } };
  const registros = await AuditoriaBajaUsuario.findAll({
    attributes: ['auditoria_id', 'administrador_id', 'usuario_eliminado_id', 'operacion', 'fecha'],
    where,
    order: [['auditoria_id', 'DESC']],
    limit: tamano + 1,
  });
  const bajas = registros.slice(0, tamano);

  ctx.set('Cache-Control', 'no-store');
  ctx.body = {
    bajas,
    siguiente: registros.length > tamano ? bajas.at(-1).auditoria_id : null,
  };
}

module.exports = { resumen, listarBajas };
