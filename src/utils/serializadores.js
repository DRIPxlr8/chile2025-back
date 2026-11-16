/** Usuario visible nunca incluye la contraseña ni otros campos internos. */
function usuarioPublico(usuario) {
    return {
        usuario_id: usuario.usuario_id,
        nombre_usuario: usuario.nombre_usuario,
        correo: usuario.correo,
        rol: usuario.rol,
    };
}

/** Casilla visible con coordenadas, dueño (id del usuario, o null si es neutral), mina y unidad que la ocupa (o null). */
function casillaPublica(casilla) {
    return {
        x: casilla.x,
        y: casilla.y,
        dueno_id: casilla.dueno_id,
        es_mina_oro: casilla.es_mina_oro,
        unidad_id: casilla.unidad_id,
    };
}

/** Tablero completo serializando cada casilla. */
function tableroPublico(casillas) {
    return casillas.map(casillaPublica);
}

function mejoraPublica(mejora, tipoMejora) {
    return {
        mejora_id: mejora.mejora_id,
        tipo: mejora.tipo,
        bono: tipoMejora.bono,
        unidad_id: mejora.unidad_id,
    };
}

/** La posición sale de la casilla que ocupa la unidad, y las estadísticas base del catálogo de tipos. */
function unidadPublica(unidad, casilla, tipoUnidad, mejorasEquipadas) {
    return {
        unidad_id: unidad.unidad_id,
        jugador_id: unidad.jugador_id,
        tipo: unidad.tipo,
        casilla: casilla ? { x: casilla.x, y: casilla.y } : null,
        ataque_base: tipoUnidad.ataque_base,
        defensa_base: tipoUnidad.defensa_base,
        mejoras_equipadas: mejorasEquipadas.map((m) => m.mejora_id),
    };
}

/** Rival muestra solo id, nombre y orden de turno. Sin oro ni inventario. */
function rivalPublico(participante, usuario) {
    return {
        jugador_id: participante.jugador_id,
        nombre_usuario: usuario ? usuario.nombre_usuario : null,
        orden_turno: participante.orden_turno,
    };
}

function eventoPublico(evento) {
    return { turno: evento.turno, descripcion: evento.descripcion };
}

module.exports = { usuarioPublico, casillaPublica, tableroPublico, mejoraPublica, unidadPublica, rivalPublico, eventoPublico };