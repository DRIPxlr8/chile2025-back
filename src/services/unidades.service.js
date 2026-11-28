const {
    sequelize,
    Partida,
    PartidaJugador,
    Casilla,
    Unidad,
    Mejora,
    TipoUnidad,
    TipoMejora,
    Usuario,
} = require('../models');
const AppError = require('../utils/errores');
const { COSTO_RECLUTAR, TAMANO_TABLERO } = require('../config/reglas');
const { unidadPublica } = require('../utils/serializadores');
const { validarJugada, cambiarTurno, resumenTurno } = require('./turnos.service');
const cronica = require('./cronica.service');
const { resolverCombate } = require('./combate.service');

function reclutamientoInvalido(detalle, mensaje) {
    return new AppError(422, 'reclutamiento_invalido', mensaje, { detalle });
}

function movimientoInvalido(detalle, mensaje) {
    return new AppError(422, 'movimiento_invalido', mensaje, { detalle });
}

function dentroDelTablero(coordenadas) {
    return (
        coordenadas.x >= 0 && coordenadas.x < TAMANO_TABLERO
        && coordenadas.y >= 0 && coordenadas.y < TAMANO_TABLERO
    );
}

// Busca en una lista el primer elemento cuyo campo coincide con el valor.
function buscar(lista, campo, valor) {
    for (let i = 0; i < lista.length; i += 1) {
        if (lista[i][campo] === valor) {
            return lista[i];
        }
    }
    return null;
}

async function nombreDe(jugadorId, transaction) {
    const usuario = await Usuario.findByPk(jugadorId, { transaction });
    return usuario.nombre_usuario;
}

// Estado privado del jugador oro, orden de turno e inventario (mejoras sin equipar).
async function armarMiEstado(partidaId, jugadorId, transaction) {
    const participante = await PartidaJugador.findOne({
        where: { partida_id: partidaId, jugador_id: jugadorId },
        transaction,
    });
    const sinEquipar = await Mejora.findAll({
        where: { partida_id: partidaId, jugador_id: jugadorId, unidad_id: null },
        transaction,
    });
    const inventario = [];
    for (let i = 0; i < sinEquipar.length; i += 1) {
        inventario.push(sinEquipar[i].mejora_id);
    }
    return {
        jugador_id: jugadorId,
        oro: participante.oro,
        orden_turno: participante.orden_turno,
        inventario_mejoras: inventario,
    };
}

// Datos de una unidad para combatir valores de su tipo y bonos de sus mejoras equipadas.
async function armarCombatiente(unidad, transaction) {
    const tipo = await TipoUnidad.findByPk(unidad.tipo, { transaction });
    const equipadas = await Mejora.findAll({ where: { unidad_id: unidad.unidad_id }, transaction });
    const mejoras = [];
    for (let i = 0; i < equipadas.length; i += 1) {
        const tipoMejora = await TipoMejora.findByPk(equipadas[i].tipo, { transaction });
        mejoras.push({ atributo: tipoMejora.atributo, bono: tipoMejora.bono });
    }
    return {
        tipo: tipo.tipo,
        ataque_base: tipo.ataque_base,
        defensa_base: tipo.defensa_base,
        ventaja_contra: tipo.ventaja_contra,
        mejoras,
    };
}

// Elimina una unidad junto con sus mejoras y libera su casilla.
async function destruirUnidad(unidad, transaction) {
    const casilla = await Casilla.findOne({
        where: { partida_id: unidad.partida_id, unidad_id: unidad.unidad_id },
        transaction,
    });
    if (casilla) {
        await casilla.update({ unidad_id: null }, { transaction });
    }
    await Mejora.destroy({ where: { unidad_id: unidad.unidad_id }, transaction });
    await unidad.destroy({ transaction });
}

// Pone la unidad en la casilla de destino y la deja como propia.
// Primero se libera el origen, casillas.unidad_id es único y no puede repetirse.
async function ocuparCasilla(unidad, origen, destino, transaction) {
    await origen.update({ unidad_id: null }, { transaction });
    await destino.update({ unidad_id: unidad.unidad_id, dueno_id: unidad.jugador_id }, { transaction });
}

// Unidades de una partida con su casilla actual y sus mejoras equipadas (datos públicos).
async function cargarUnidadesPublicas(partidaId) {
    const partida = await Partida.findByPk(partidaId);
    if (!partida) {
        throw new AppError(404, 'partida_no_encontrada', `No existe una partida con id ${partidaId}`);
    }

    const unidades = await Unidad.findAll({
        where: { partida_id: partidaId },
        order: [['unidad_id', 'ASC']],
    });
    const casillas = await Casilla.findAll({ where: { partida_id: partidaId } });
    const tipos = await TipoUnidad.findAll();
    const mejoras = await Mejora.findAll({ where: { partida_id: partidaId } });

    const resultado = [];
    for (let i = 0; i < unidades.length; i += 1) {
        const unidad = unidades[i];
        const equipadas = [];
        for (let j = 0; j < mejoras.length; j += 1) {
            if (mejoras[j].unidad_id === unidad.unidad_id) {
                equipadas.push(mejoras[j]);
            }
        }
        resultado.push(
            unidadPublica(
                unidad,
                buscar(casillas, 'unidad_id', unidad.unidad_id),
                buscar(tipos, 'tipo', unidad.tipo),
                equipadas,
            ),
        );
    }
    return resultado;
}

async function listar(partidaId) {
    return cargarUnidadesPublicas(partidaId);
}

async function consultar(partidaId, unidadId) {
    const unidades = await cargarUnidadesPublicas(partidaId);
    const unidad = buscar(unidades, 'unidad_id', unidadId);
    if (!unidad) {
        throw new AppError(404, 'unidad_no_encontrada', `No existe una unidad con id ${unidadId} en la partida ${partidaId}`);
    }
    return unidad;
}

// Reclutar: partida en progreso, turno propio, tipo válido, casilla dentro del tablero,
// propia y vacía, y oro suficiente.
async function reclutar(partidaId, jugadorId, tipoUnidad, coordenadas) {
    return sequelize.transaction(async (transaction) => {
        const { partida, jugador, rival } = await validarJugada(partidaId, jugadorId, transaction);

        const tipo = await TipoUnidad.findByPk(tipoUnidad, { transaction });
        if (!tipo) {
            const validos = (await TipoUnidad.findAll({ transaction })).map((t) => t.tipo).join(', ');
            throw new AppError(400, 'solicitud_invalida', `El tipo de unidad no existe. Permitidos: ${validos}`, {
                campos: [{ campo: 'tipo_unidad', mensaje: `Valores permitidos: ${validos}` }],
            });
        }

        if (!dentroDelTablero(coordenadas)) {
            throw reclutamientoInvalido('fuera_de_tablero', `La casilla (${coordenadas.x},${coordenadas.y}) está fuera del tablero`);
        }
        const casilla = await Casilla.findOne({
            where: { partida_id: partidaId, x: coordenadas.x, y: coordenadas.y },
            transaction,
        });
        if (!casilla) {
            throw new AppError(404, 'casilla_no_encontrada', `No existe la casilla (${coordenadas.x},${coordenadas.y}) en la partida ${partidaId}`);
        }
        if (casilla.dueno_id !== jugadorId) {
            throw reclutamientoInvalido('casilla_no_propia', 'Solo se puede reclutar en una casilla propia');
        }
        if (casilla.unidad_id !== null) {
            throw reclutamientoInvalido('casilla_ocupada', 'La casilla ya tiene una unidad');
        }
        if (jugador.oro < COSTO_RECLUTAR) {
            throw reclutamientoInvalido('oro_insuficiente', `Reclutar cuesta ${COSTO_RECLUTAR} de oro y el jugador tiene ${jugador.oro}`);
        }

        const unidad = await Unidad.create({
            partida_id: partidaId,
            jugador_id: jugadorId,
            tipo: tipo.tipo,
        }, { transaction });
        await casilla.update({ unidad_id: unidad.unidad_id }, { transaction });
        await PartidaJugador.update(
            { oro: jugador.oro - COSTO_RECLUTAR },
            { where: { partida_id: partidaId, jugador_id: jugadorId }, transaction },
        );

        const nombre = await nombreDe(jugadorId, transaction);
        await cronica.registrar(partidaId, partida.turno_actual, `${nombre} reclutó un ${tipo.tipo}`,
            transaction, {
                actorId: jugadorId,
                tipoAccion: 'reclutar_unidad',
                detallePrivado: {
                    monto_oro: -COSTO_RECLUTAR,
                    tipo_unidad: tipo.tipo,
                    unidad_id: unidad.unidad_id,
                    casilla: { x: casilla.x, y: casilla.y },
                    oro_restante: jugador.oro - COSTO_RECLUTAR,
                },
            });
        await cambiarTurno(partida, rival, transaction);

        return {
            ...resumenTurno(partida),
            unidad_creada: {
                unidad_id: unidad.unidad_id,
                tipo: tipo.tipo,
                casilla: { x: casilla.x, y: casilla.y },
            },
            mi_estado: await armarMiEstado(partidaId, jugadorId, transaction),
        };
    });
}
// Mover o atacar a una casilla vecina (arriba, abajo, izquierda o derecha):
//  - neutral o rival sin unidad se conquista
//  - propia sin unidad se reposiciona
//  - con unidad rival hay combate
async function mover(partidaId, jugadorId, unidadId, coordenadas) {
    return sequelize.transaction(async (transaction) => {
        const { partida, rival } = await validarJugada(partidaId, jugadorId, transaction);

        const unidad = await Unidad.findByPk(unidadId, { transaction });
        if (!unidad || unidad.partida_id !== partidaId) {
            throw new AppError(404, 'unidad_no_encontrada', `No existe una unidad con id ${unidadId} en la partida ${partidaId}`);
        }
        if (unidad.jugador_id !== jugadorId) {
            throw movimientoInvalido('unidad_ajena', `La unidad ${unidadId} no pertenece al jugador ${jugadorId}`);
        }

        const origen = await Casilla.findOne({
            where: { partida_id: partidaId, unidad_id: unidad.unidad_id },
            transaction,
        });
        if (!origen) {
            throw new AppError(409, 'unidad_sin_casilla', `La unidad ${unidadId} no está en ninguna casilla`);
        }

        if (!dentroDelTablero(coordenadas)) {
            throw movimientoInvalido('fuera_de_tablero', `La casilla (${coordenadas.x},${coordenadas.y}) está fuera del tablero`);
        }
        const destino = await Casilla.findOne({
            where: { partida_id: partidaId, x: coordenadas.x, y: coordenadas.y },
            transaction,
        });
        if (!destino) {
            throw new AppError(404, 'casilla_no_encontrada', `No existe la casilla (${coordenadas.x},${coordenadas.y}) en la partida ${partidaId}`);
        }

        const distancia = Math.abs(origen.x - destino.x) + Math.abs(origen.y - destino.y);
        if (distancia !== 1) {
            throw movimientoInvalido('no_adyacente', 'El destino debe ser una casilla vecina (arriba, abajo, izquierda o derecha)');
        }

        const nombre = await nombreDe(jugadorId, transaction);
        let resultadoCombate = { hubo_combate: false };

        if (destino.unidad_id === null) {
            let descripcion = `${nombre} conquistó una casilla neutral`;
            if (destino.dueno_id === jugadorId) {
                descripcion = `${nombre} reposicionó una unidad`;
            } else if (destino.dueno_id !== null) {
                descripcion = `${nombre} conquistó una casilla rival sin defensa`;
            }
            const duenoAnterior = destino.dueno_id;
            const tipoAccion = duenoAnterior === jugadorId ? 'mover_unidad' : 'conquistar_casilla';
            await ocuparCasilla(unidad, origen, destino, transaction);
            await cronica.registrar(partidaId, partida.turno_actual, descripcion,
                transaction, {
                    actorId: jugadorId,
                    tipoAccion,
                    detallePrivado: {
                        unidad_id: unidadId,
                        origen: { x: origen.x, y: origen.y },
                        destino: { x: destino.x, y: destino.y },
                        dueno_anterior_id: duenoAnterior,
                    },
                });
        } else {
            const defensor = await Unidad.findByPk(destino.unidad_id, { transaction });
            if (defensor.jugador_id === jugadorId) {
                throw movimientoInvalido('destino_ocupado_por_unidad_propia', 'Ya hay una unidad propia en la casilla destino');
            }

            const combate = resolverCombate(
                await armarCombatiente(unidad, transaction),
                await armarCombatiente(defensor, transaction),
            );
            const nombreRival = await nombreDe(defensor.jugador_id, transaction);

            if (combate.ganador === 'atacante') {
                // La unidad derrotada se elimina con sus mejoras y el atacante ocupa la casilla
                await destruirUnidad(defensor, transaction);
                await ocuparCasilla(unidad, origen, destino, transaction);
                await cronica.registrar(
                    partidaId,
                    partida.turno_actual,
                    `${nombre} derrotó a un ${defensor.tipo} de ${nombreRival} en combate`,
                    transaction,
                    {
                        actorId: jugadorId,
                        tipoAccion: 'combate',
                        detallePrivado: {
                            unidad_id: unidadId,
                            unidad_rival_id: defensor.unidad_id,
                            origen: { x: origen.x, y: origen.y },
                            destino: { x: destino.x, y: destino.y },
                            resultado: 'victoria',
                            unidad_perdida_id: defensor.unidad_id,
                        },
                    },
                );
                resultadoCombate = {
                    hubo_combate: true,
                    ganador_id: jugadorId,
                    unidad_perdida_id: defensor.unidad_id,
                };
            } else {
                // Si el atacante pierde, su unidad no muere y se queda donde estaba
                await cronica.registrar(
                    partidaId,
                    partida.turno_actual,
                    `Un ${unidad.tipo} de ${nombre} atacó a ${nombreRival} y fue rechazado`,
                    transaction,
                    {
                        actorId: jugadorId,
                        tipoAccion: 'combate',
                        detallePrivado: {
                            unidad_id: unidadId,
                            unidad_rival_id: defensor.unidad_id,
                            origen: { x: origen.x, y: origen.y },
                            destino: { x: destino.x, y: destino.y },
                            resultado: 'derrota',
                            unidad_perdida_id: null,
                        },
                    },
                );
                resultadoCombate = {
                    hubo_combate: true,
                    ganador_id: defensor.jugador_id,
                    unidad_perdida_id: null,
                };
            }
        }

        await cambiarTurno(partida, rival, transaction);

        return {
            ...resumenTurno(partida),
            resultado_combate: resultadoCombate,
            mi_estado: await armarMiEstado(partidaId, jugadorId, transaction),
        };
    });
}
module.exports = { listar, consultar, reclutar, mover };