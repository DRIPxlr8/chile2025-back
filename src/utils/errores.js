class AppError extends Error {
  /**
     * @param {number} status Estado HTTP (400, 403, 404, 409, 422...)
     * @param {string} codigo Código de error del protocolo (ej. 'fuera_de_turno')
     * @param {string} mensaje Texto descriptivo para el usuario
     * @param {object} [extra] Campos adicionales de la respuesta, como detalle o partida_id.
     */
  constructor(status, codigo, mensaje, extra = {}) {
    super(mensaje);
    this.name = 'AppError';
    this.status = status;
    this.codigo = codigo;
    this.extra = extra;
  }

  toJSON() {
    return { error: this.codigo, mensaje: this.message, ...this.extra };
  }
}

module.exports = AppError;
