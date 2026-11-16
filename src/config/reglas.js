// tablero
const TAMANO_TABLERO = 8; // coordenadas 0..7, origen (0,0) arriba a la izquierda
const TOTAL_CASILLAS = TAMANO_TABLERO * TAMANO_TABLERO;

// Minas de oro en las cuatro casillas centrales
const MINAS_ORO = [
    { x: 3, y: 3 },
    { x: 4, y: 3 },
    { x: 3, y: 4 },
    { x: 4, y: 4 },
];

// Inicial jugadores
// Filas según orden de turno. La fila trasera es territorio propio, vacía al inicio.
const FILAS = {
    1: { despliegue: 1, trasera: 0 },
    2: { despliegue: 6, trasera: 7 },
};

// Unidades iniciales de cada jugador, sobre su fila de despliegue, igual para ambos
const DESPLIEGUE_INICIAL = [
    { x: 2, tipo: 'caballero' },
    { x: 3, tipo: 'arquero' },
    { x: 4, tipo: 'mago' },
    { x: 5, tipo: 'caballero' },
];

// Economía
const ORO_INICIAL = 5;
const COSTO_RECLUTAR = 5;
const ORO_POR_CASILLA = 1;
const ORO_POR_MINA = 2;

// Mejoras y combate
const MAX_MEJORAS_EQUIPADAS = 5; // la sexta se rechaza con limite_mejoras_equipadas
const BONO_TIPO = 2; // bono de ataque por ventaja de tipo, solo durante el combate
const CARAS_DADO = 6; // dado de desempate: en empate exacto, cada bando suma una tirada

// Victoria
const UMBRAL_VICTORIA = 0.6; // 60 % de las casillas (39 de 64)

// Cierre, eventos y magos 
const MAX_TURNOS = 40;
const CADA_CUANTOS_TURNOS = 5;
const PROBABILIDAD_EVENTO = 0.30;
const ORO_BENDICION = 3;
const MAX_CASILLAS_INCURSION = 2;
const PROBABILIDAD_MAGO = 0.20;
const MAX_BONO_MAGOS = 3;

// Estados partida
const ESTADOS_PARTIDA = {
    EN_ESPERA: 'en_espera',
    EN_PROGRESO: 'en_progreso',
    FINALIZADA: 'finalizada',
};

const EVENTOS_RECIENTES = 20; // cuántas entradas de la crónica se envían en el estado

const ROL_JUGADOR = 'Jugador';
const ROL_ADMIN = 'Administrador';
const ROLES = [ROL_JUGADOR, ROL_ADMIN];

module.exports = {
    TAMANO_TABLERO,
    TOTAL_CASILLAS,
    MINAS_ORO,
    FILAS,
    DESPLIEGUE_INICIAL,
    ORO_INICIAL,
    COSTO_RECLUTAR,
    ORO_POR_CASILLA,
    ORO_POR_MINA,
    MAX_MEJORAS_EQUIPADAS,
    BONO_TIPO,
    CARAS_DADO,
    UMBRAL_VICTORIA,
    MAX_TURNOS,
    CADA_CUANTOS_TURNOS,
    PROBABILIDAD_EVENTO,
    ORO_BENDICION,
    MAX_CASILLAS_INCURSION,
    PROBABILIDAD_MAGO,
    MAX_BONO_MAGOS,
    ESTADOS_PARTIDA,
    EVENTOS_RECIENTES,
    ROL_JUGADOR,
    ROL_ADMIN,
    ROLES,
};