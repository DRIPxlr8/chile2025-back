const casillas = require('../services/casillas.service');
const AppError = require('../utils/errores');
const { id, coordenadaDeRuta } = require('../utils/validar');

// undefined (no se envía) y null (dejar vacío) pasan tal cual. Si viene un valor, debe ser un id
function idONulo(valor, campo) {
  return valor === undefined || valor === null ? valor : id(valor, campo);
}

// GET /api/partidas/:partida_id/casillas
async function listar(ctx) {
  ctx.status = 200;
  ctx.body = await casillas.listar(id(ctx.params.partida_id, 'partida_id'));
}

// GET /api/partidas/:partida_id/casillas/:x/:y
async function consultar(ctx) {
  const partidaId = id(ctx.params.partida_id, 'partida_id');
  const { x, y } = coordenadaDeRuta(ctx.params.x, ctx.params.y);
  ctx.status = 200;
  ctx.body = await casillas.consultar(partidaId, x, y);
}

// PATCH /api/partidas/:partida_id/casillas/:x/:y (mantenimiento)
async function actualizar(ctx) {
  const partidaId = id(ctx.params.partida_id, 'partida_id');
  const { x, y } = coordenadaDeRuta(ctx.params.x, ctx.params.y);
  const { dueno_id: duenoId, unidad_id: unidadId } = ctx.request.body;
  if (duenoId === undefined && unidadId === undefined) {
    throw new AppError(400, 'solicitud_invalida', 'Debes enviar dueno_id y/o unidad_id (null para dejarlos vacíos)');
  }
  ctx.status = 200;
  ctx.body = await casillas.actualizar(partidaId, x, y, {
    dueno_id: idONulo(duenoId, 'dueno_id'),
    unidad_id: idONulo(unidadId, 'unidad_id'),
  });
  ctx.app.emit('partida:actualizada', partidaId);
}

module.exports = { listar, consultar, actualizar };
