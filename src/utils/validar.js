const AppError = require('./errores');
const { TAMANO_TABLERO } = require('../config/reglas');

const ENTERO_MAX = 2147483647;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorCampo(campo, problema) {
    return new AppError(400, 'solicitud_invalida', `Campo "${campo}": ${problema}`, {
        campos: [{ campo, mensaje: problema }],
    });
}

function faltante(valor) {
    return valor === undefined || valor === null || valor === '';
}

function requerido(valor, campo) {
    if (faltante(valor)) throw errorCampo(campo, 'es obligatorio');
    return valor;
}

function entero(valor, campo, { min = -ENTERO_MAX, max = ENTERO_MAX } = {}) {
    requerido(valor, campo);
    const esNumeroValido = typeof valor === 'number' && Number.isInteger(valor);
    const esTextoEntero = typeof valor === 'string' && /^-?\d+$/.test(valor.trim());
    if (!esNumeroValido && !esTextoEntero) throw errorCampo(campo, 'debe ser un número entero');
    const n = Number(valor);
    if (n < min || n > max) throw errorCampo(campo, `debe estar entre ${min} y ${max}`);
    return n;
}

function id(valor, campo) {
    return entero(valor, campo, { min: 1 });
}

function texto(valor, campo, { min = 1, max = 100, recortar = true } = {}) {
    requerido(valor, campo);
    if (typeof valor !== 'string') throw errorCampo(campo, 'debe ser texto');
    const limpio = recortar ? valor.trim() : valor;
    if (limpio.length < min) {
        throw errorCampo(campo, min === 1 ? 'no puede estar vacío' : `debe tener al menos ${min} caracteres`);
    }
    if (limpio.length > max) throw errorCampo(campo, `debe tener como máximo ${max} caracteres`);
    return limpio;
}

function correo(valor, campo = 'correo') {
    const c = texto(valor, campo, { max: 200 });
    if (!REGEX_CORREO.test(c)) throw errorCampo(campo, 'no tiene un formato de correo válido');
    return c.toLowerCase();
}

/** true o false (por ejemplo `confirmado`). */
function booleano(valor, campo) {
    requerido(valor, campo);
    if (typeof valor !== 'boolean') throw errorCampo(campo, 'debe ser true o false');
    return valor;
}

function coordenada(valor, campo = 'casilla_destino') {
    requerido(valor, campo);
    if (typeof valor !== 'object' || Array.isArray(valor)) throw errorCampo(campo, 'debe ser un objeto { x, y }');
    return { x: entero(valor.x, `${campo}.x`), y: entero(valor.y, `${campo}.y`) };
}

function coordenadaDeRuta(x, y) {
    const max = TAMANO_TABLERO - 1;
    const nx = /^\d+$/.test(x) ? Number(x) : NaN;
    const ny = /^\d+$/.test(y) ? Number(y) : NaN;
    if (!(nx >= 0 && nx <= max && ny >= 0 && ny <= max)) {
        throw new AppError(400, 'coordenadas_invalidas', `x e y deben ser enteros entre 0 y ${max}`, {
            campos: [{ campo: 'x,y', mensaje: `Deben estar entre 0 y ${max}` }],
        });
    }
    return { x: nx, y: ny };
}

function opcion(valor, campo, permitidos) {
    requerido(valor, campo);
    if (!permitidos.includes(valor)) {
        throw errorCampo(campo, `valor no permitido. Permitidos: ${permitidos.join(', ')}`);
    }
    return valor;
}

module.exports = { faltante, requerido, entero, id, texto, correo, booleano, coordenada, coordenadaDeRuta, opcion };