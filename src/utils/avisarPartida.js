// La acción ya fue confirmada en PostgreSQL cuando se llama esta función.
// Un problema en un listener WebSocket no debe convertirla en error HTTP 500.
function avisarPartida(ctx, partidaId) {
  try {
    ctx.app.emit('partida:actualizada', partidaId);
  } catch (error) {
    // eslint-disable-next-line no-console -- Registro operativo del servidor.
    console.error('No se pudo avisar la actualización de partida:', error);
  }
}

module.exports = { avisarPartida };
