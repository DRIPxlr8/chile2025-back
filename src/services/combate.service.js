const { BONO_TIPO, CARAS_DADO } = require('../config/reglas');

function lanzarDado() {
    return Math.floor(Math.random() * CARAS_DADO) + 1;
}

// Suma el bono de las mejoras que afectan a un atributo ('ataque' o 'defensa').
function sumarBonos(mejoras = [], atributo) {
    let total = 0;
    for (let i = 0; i < mejoras.length; i += 1) {
        if (mejoras[i].atributo === atributo) {
            total += mejoras[i].bono;
        }
    }
    return total;
}

/**
 * Resuelve un combate entre dos unidades. No consulta la base de datos ni modifica nada,
 * otro servicio aplica las consecuencias según el resultado.
 * Cada unidad se entrega como:
 *   { tipo, ataque_base, defensa_base, ventaja_contra, mejoras: [{ atributo, bono }] }
 * (los valores del tipo vienen de TipoUnidad y los de las mejoras equipadas, de TipoMejora).
 */
function resolverCombate(atacante, defensor, dado) {
    const tirar = dado || lanzarDado;

    // Ventaja de tipo: si el tipo del defensor es aquel contra el que el atacante tiene ventaja
    let bonoTipo = 0;
    if (atacante.ventaja_contra === defensor.tipo) {
        bonoTipo = BONO_TIPO;
    }

    const ataqueTotal = atacante.ataque_base + bonoTipo + sumarBonos(atacante.mejoras, 'ataque');
    const defensaTotal = defensor.defensa_base + sumarBonos(defensor.mejoras, 'defensa');

    let dados = null;
    let ganador;
    if (ataqueTotal > defensaTotal) {
        ganador = 'atacante';
    } else if (ataqueTotal < defensaTotal) {
        ganador = 'defensor';
    } else {
        // Empate: ambos lanzan un dado; si vuelven a empatar, gana el defensor
        dados = { atacante: tirar(), defensor: tirar() };
        ganador = dados.atacante > dados.defensor ? 'atacante' : 'defensor';
    }

    return {
        ataque_total: ataqueTotal,
        defensa_total: defensaTotal,
        bono_tipo: bonoTipo,
        dados, // null si no hubo empate
        ganador, // 'atacante' o 'defensor'
    };
}

module.exports = { resolverCombate };