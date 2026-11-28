const { sequelize, Partida, PartidaJugador, Unidad, Mejora, TipoMejora, Usuario } = require('../models');
const AppError = require('../utils/errores');
const { MAX_MEJORAS_EQUIPADAS } = require('../config/reglas');
const { mejoraPublica } = require('../utils/serializadores');
const { validarJugada, cambiarTurno, resumenTurno } = require('./turnos.service');
const cronica = require('./cronica.service');

function equipamientoInvalido(detalle, mensaje) {
    return new AppError(422, 'equipamiento_invalido', mensaje, { detalle });
}

function buscar(lista, campo, valor) {
    for (let i = 0; i < lista.length; i += 1) {
        if (lista[i][campo] === valor) {
            return lista[i];
        }
    }
    return null;
}

// Catálogo de mejoras disponibles, tal como está en la tabla de tipos.
async function obtenerCatalogo() {
    const tipos = await TipoMejora.findAll({ order: [['tipo', 'ASC']] });
    const catalogo = [];
    for (let i = 0; i < tipos.length; i += 1) {
        catalogo.push({
            tipo: tipos[i].tipo,
            atributo: tipos[i].atributo,
            bono: tipos[i].bono,
            precio: tipos[i].precio,
        });
    }
    return catalogo;
}

// Mejoras visibles para un jugador son equipadas de ambos (son públicas, porque la unidad
// está en el tablero) y las sin equipar propias. El inventario del rival nunca se incluye.
async function listarVisibles(partidaId, jugadorId) {
    const partida = await Partida.findByPk(partidaId);
    if (!partida) {
        throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);
    }
    const participante = await PartidaJugador.findOne({
        where: { partida_id: partidaId, jugador_id: jugadorId },
    });
    if (!participante) {
        throw new AppError(403, 'jugador_no_pertenece_a_partida', `El jugador ${jugadorId} no participa en la partida ${partidaId}`);
    }

    const tipos = await TipoMejora.findAll();
    const mejoras = await Mejora.findAll({
        where: { partida_id: partidaId },
        order: [['mejora_id', 'ASC']],
    });

    const visibles = [];
    for (let i = 0; i < mejoras.length; i += 1) {
        if (mejoras[i].unidad_id !== null || mejoras[i].jugador_id === jugadorId) {
            visibles.push(mejoraPublica(mejoras[i], buscar(tipos, 'tipo', mejoras[i].tipo)));
        }
    }
    return visibles;
}

// Comprar exige turno propio y oro suficiente, pero no consume la acción del turno.
async function comprar(partidaId, jugadorId, tipoMejora) {
    return sequelize.transaction(async (transaction) => {
        const { partida, jugador } = await validarJugada(partidaId, jugadorId, transaction);

        const tipo = await TipoMejora.findByPk(tipoMejora, { transaction });
        if (!tipo) {
            const validos = (await TipoMejora.findAll({ transaction })).map((t) => t.tipo).join(', ');
            throw new AppError(400, 'solicitud_invalida', `El tipo de mejora no existe. Permitidos: ${validos}`, {
                campos: [{ campo: 'tipo_mejora', mensaje: `Valores permitidos: ${validos}` }],
            });
        }
        if (jugador.oro < tipo.precio) {
            throw new AppError(422, 'oro_insuficiente', `La mejora cuesta ${tipo.precio} de oro y el jugador tiene ${jugador.oro}`);
        }

        const mejora = await Mejora.create({
            partida_id: partidaId,
            jugador_id: jugadorId,
            tipo: tipo.tipo,
            unidad_id: null,
        }, { transaction });
        const oroRestante = jugador.oro - tipo.precio;
        await PartidaJugador.update(
            { oro: oroRestante },
            { where: { partida_id: partidaId, jugador_id: jugadorId }, transaction },
        );

        // La crónica es pública y no indica qué mejora se compró
        const usuario = await Usuario.findByPk(jugadorId, { transaction });
        await cronica.registrar(partidaId, partida.turno_actual, `${usuario.nombre_usuario} compró una mejora`,
            transaction, {
                actorId: jugadorId,
                tipoAccion: 'comprar_mejora',
                detallePrivado: {
                    monto_oro: -tipo.precio,
                    tipo_mejora: tipo.tipo,
                    mejora_id: mejora.mejora_id,
                    oro_restante: oroRestante,
                },
            });

        return {
            partida_id: partida.partida_id,
            mejora_creada: mejoraPublica(mejora, tipo),
            oro_restante: oroRestante,
        };
    });
}
// Para equipar la mejora debe estar libre, y la unidad y la mejora deben ser del jugador.
// La unidad no puede superar el máximo de mejoras. Registra en la crónica y finaliza el turno.
async function equipar(partidaId, jugadorId, unidadId, mejoraId) {
    return sequelize.transaction(async (transaction) => {
        const { partida, rival } = await validarJugada(partidaId, jugadorId, transaction);

        const unidad = await Unidad.findByPk(unidadId, { transaction });
        if (!unidad || unidad.partida_id !== partidaId) {
            throw new AppError(404, 'unidad_no_encontrada', `No existe una unidad con id ${unidadId} en la partida ${partidaId}`);
        }
        if (unidad.jugador_id !== jugadorId) {
            throw equipamientoInvalido('unidad_ajena', `La unidad ${unidadId} no pertenece al jugador ${jugadorId}`);
        }

        const mejora = await Mejora.findByPk(mejoraId, { transaction });
        if (!mejora || mejora.partida_id !== partidaId) {
            throw new AppError(404, 'mejora_no_encontrada', `No existe una mejora con id ${mejoraId} en la partida ${partidaId}`);
        }
        if (mejora.jugador_id !== jugadorId) {
            throw equipamientoInvalido('mejora_ajena', `La mejora ${mejoraId} no pertenece al jugador ${jugadorId}`);
        }
        if (mejora.unidad_id !== null) {
            throw equipamientoInvalido('mejora_ya_equipada', `La mejora ${mejoraId} ya está equipada`);
        }

        const equipadas = await Mejora.findAll({
            where: { unidad_id: unidad.unidad_id },
            order: [['mejora_id', 'ASC']],
            transaction,
        });
        if (equipadas.length >= MAX_MEJORAS_EQUIPADAS) {
            throw new AppError(422, 'limite_mejoras_equipadas', `La unidad ya tiene el máximo de ${MAX_MEJORAS_EQUIPADAS} mejoras`);
        }

        await mejora.update({ unidad_id: unidad.unidad_id }, { transaction });

        const usuario = await Usuario.findByPk(jugadorId, { transaction });
        await cronica.registrar(
            partidaId,
            partida.turno_actual,
            `${usuario.nombre_usuario} equipó una mejora a un ${unidad.tipo}`,
            transaction,
            {
                actorId: jugadorId,
                tipoAccion: 'equipar_mejora',
                detallePrivado: {
                    unidad_id: unidadId,
                    mejora_id: mejoraId,
                    tipo_mejora: mejora.tipo,
                },
            },
        );
        await cambiarTurno(partida, rival, transaction);

        const ids = [];
        for (let i = 0; i < equipadas.length; i += 1) {
            ids.push(equipadas[i].mejora_id);
        }
        ids.push(mejora.mejora_id);
        ids.sort((a, b) => a - b);

        return {
            ...resumenTurno(partida),
            unidad_actualizada: { unidad_id: unidad.unidad_id, mejoras_equipadas: ids },
        };
    });
}
module.exports = { obtenerCatalogo, listarVisibles, comprar, equipar };