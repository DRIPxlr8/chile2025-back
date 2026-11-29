module.exports = async function registroPeticiones(ctx, next) {
  const inicio = Date.now();

  try {
    await next();
  } finally {
    const ms = Date.now() - inicio;
    ctx.set('X-Response-Time', `${ms}ms`);
    // eslint-disable-next-line no-console -- Registro de peticiones del servidor.
    console.log(`${ctx.method} ${ctx.originalUrl} ${ctx.status} ${ms}ms`);
  }
};
