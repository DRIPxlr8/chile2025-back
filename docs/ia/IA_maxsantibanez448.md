# Uso de Inteligencia Artificial

## Caso de uso maxsantibanez448

### [Link a la conversación](https://claude.ai/share/4a72e440-d859-4579-8203-6752758a91d4)

### Alcance y contexto

Se utilizó Claude (Claude Sonnet 5.5 y Opus 5.5 en parte de la conversación) como herramienta de apoyo para desarrollar el backend de la API de Scopper construida con Koa, Sequelize y PostgreSQL. Se trabajó en una misma conversación con 29 prompts, cada uno enfocado en un archivo particular de la configuración base, manejo de errores, validaciones, usuarios, partidas, tablero, turnos, crónica, combate, unidades y mejoras.

Cada salida se revisó y se adaptó al modelo de datos del proyecto, al protocolo de la entrega y al nivel visto en el curso antes de incorporarla al repositorio. El código final del repositorio corresponde a esas versiones adaptadas y no a las salidas originales de la IA.

### Prompts y ajustes del estudiante sobre la salida

#### Prompt 1 (package.json):

"Estoy preparando la base del backend. Crea un package.json con las dependencias necesarias para Koa, router, CORS, body parser, Sequelize, PostgreSQL y variables de entorno. Incluye comandos simples para ejecutar el servidor en desarrollo."

**Ajustes del estudiante sobre la salida:** "La propuesta ubicaba el código en src/; se reorganizó en carpetas (routes/, controllers/, models/, migrations/, etc.) según lo que usa sequelize-cli por defecto. También se actualizaron las rutas al repositorio y se usaron las últimas versiones de las dependencias."

#### Prompt 2 (Router inicial):

"Crea el router inicial con prefijo /api. Por ahora agrega una ruta de verificación que responda que la API está disponible y deja una estructura simple para incorporar recursos en las siguientes tareas."

**Ajustes del estudiante sobre la salida:** "Se cambió la ruta '/salud' por '/disponible' y el body de la respuesta pasó a ser simplemente ctx.body = { estado: 'ok' }. Se eliminaron por ahora la entrada única de acciones y la lista de recursos."

#### Prompt 3 (Variables de entorno):

"Prepara un archivo de ejemplo para las variables de entorno. Debe mostrar los datos necesarios para PostgreSQL, el puerto del servidor, la URL del frontend permitida y un código de administrador, sin incluir valores privados."

**Ajustes del estudiante sobre la salida:** "Se cambió el usuario de la base de datos a postgres y su nombre a scopper_dev. CORS_ORIGIN pasó a FRONTEND_URL y ADMIN_CODE a CODIGO_ADMIN, con nombres en español y valores más simples que instrucciones como cambia_este_codigo."

#### Prompt 4 (Configuración de app.js):

"Configura la aplicación Koa para comenzar a recibir solicitudes. Carga las variables de entorno, habilita CORS para la URL configurada del frontend, procesa cuerpos JSON y conecta el logger con el router. Mantén el orden preparado para agregar después los middlewares de errores."

**Ajustes del estudiante sobre la salida:** "Se reemplazó require('./config/env') por require('dotenv').config() como primera línea, y env.CORS_ORIGIN pasó a process.env.FRONTEND_URL, igual que en el .env.example."

#### Prompt 5 (Logger):

"Agrega un middleware de registro para cada solicitud. Debe calcular su duración, guardar el resultado en X-Response-Time y mostrar método, URL, estado y tiempo en consola. No lo muestres cuando el entorno sea de pruebas."

**Ajustes del estudiante sobre la salida:** "Se cambió el cálculo del tiempo de hrtime a Date.now y se quitó el require de config y la condición env.NODE_ENV !== 'test', porque en esta entrega no hay pruebas automáticas."

#### Prompt 6 (Inicio del servidor):

"Crea el archivo que inicia la aplicación. Antes de abrir el puerto, comprueba la conexión de Sequelize con PostgreSQL. Si la conexión falla, informa el error y termina el proceso, si funciona, inicia la API utilizando el puerto definido en el entorno o uno local por defecto."

**Ajustes del estudiante sobre la salida:** "Se lee el .env antes de cargar los modelos y se usa process.env.PORT en lugar de tener un archivo env.js."

#### Prompt 7 (Errores controlados):

"Crea una utilidad para construir errores controlados. Debe recibir estado HTTP, código de error, mensaje y datos adicionales opcionales, de forma que los servicios puedan responder siempre con una estructura similar."

**Ajustes del estudiante sobre la salida:** "Se simplificó el constructor y se añadió un mensaje para la explicación del error."

#### Prompt 8 (Middleware de errores):

"Implementa el middleware que transforma errores en respuestas JSON. Debe reconocer los errores propios de la aplicación, validaciones de Sequelize, conflictos por campos únicos y errores no controlados. Para los errores internos, conserva el detalle en consola y devuelve un mensaje seguro al cliente."

**Ajustes del estudiante sobre la salida:** "Todas las ramas ahora devuelven mensaje además del código, como pide el criterio de errores descriptivos. Las tres respuestas 400 usan el mismo código, solicitud_invalida, y la lista de detalles se llama campos, igual que en el catálogo. La rama de AppError reutiliza toJSON(). En el error 500 se agregó console.error(err) para que el detalle quede en la consola del servidor y el cliente reciba solo un mensaje genérico. Se cambió la importación al archivo errores en lugar de AppError."

#### Prompt 9 (Ruta no encontrada):

"Agrega un middleware para detectar rutas inexistentes después de que termine el router. Si una solicitud no fue atendida, responde con un 404 que indique claramente el método y la ruta solicitados."

**Ajustes del estudiante sobre la salida:** "El tercer parámetro de AppError ahora es un mensaje de texto y los datos de método y ruta pasaron al cuarto. Antes se le pasaba un objeto como mensaje, que con la firma corregida daba \"[object Object]\" y perdía los datos adicionales. Además, el require apunta a ../utils/errores, el nombre real del archivo. El resultado es una respuesta { error, mensaje, metodo, ruta } completa, con un texto descriptivo del 404."

#### Prompt 10 (Funciones de validación):

"Prepara funciones reutilizables para leer ids enteros, exigir campos obligatorios, validar textos y comprobar coordenadas { x, y }. Cuando un dato sea inválido, genera un error de solicitud que permita identificar el campo y el problema."

**Ajustes del estudiante sobre la salida:** "errorCampo ahora recibe (campo, problema) y arma un 400 solicitud_invalida con un mensaje en español y la lista campos, como en el catálogo; reemplaza a los códigos campo_requerido y campo_invalido, que no están en el protocolo. entero e id aceptan un rango opcional (min, max) y siempre rechazan lo que excede el INTEGER de PostgreSQL; id queda como entero con min: 1. En texto y correo los mensajes de error son legibles y el correo admite hasta 254 caracteres, igual que el modelo. coordenada solo valida la forma, y que esté dentro del tablero lo decide el service con un 422; para las coordenadas de la ruta (/casillas/:x/:y) se agregó coordenadaDeRuta, que responde 400 coordenadas_invalidas. Se agregó la función booleano para confirmar la rendición y en opcion el mensaje lista los valores permitidos."

#### Prompt 11 (Integración de middlewares en app.js):

"Integra el manejo de errores y el middleware de rutas no encontradas en app.js. Ordénalos de forma que puedan interceptar errores de JSON, controladores y rutas antes de enviar la respuesta final."

**Ajustes del estudiante sobre la salida:** "Se quitó require('./config/env') y se agregó require('dotenv').config() como primera línea. env.CORS_ORIGIN pasó a process.env.FRONTEND_URL, el mismo nombre del .env.example."

#### Prompt 12 (Ciclo de vida de una partida):

"Implementa el primer ciclo de vida de una partida: crear, listar, consultar y cancelar. Al crear una partida, déjala en en_espera, registra al creador como primer participante con el oro inicial y agrega una entrada a la crónica. El listado puede filtrar por estado y debe mostrar datos básicos del creador. La cancelación solo queda disponible para el creador mientras espera, salvo que quien la solicite sea administrador."

**Ajustes del estudiante sobre la salida:** "En partidas.service.js se renombraron elementos como nombre_partida, partida_id, PartidaJugador y creador_id, y se usó el catálogo de errores (sin_permiso, partida_no_esta_en_espera). Todos los errores llevan un mensaje descriptivo, turno_actual parte en 1 y crear recibe los datos ya validados desde el controlador. Se quitaron las transacciones, el bloqueo de filas y el uso de Map y Set, para quedar al nivel del curso, y las respuestas de listar y obtener volvieron al formato del protocolo (creador_id y nombre_creador). cancelar permite que el administrador elimine una partida en cualquier estado y borra también casillas, unidades y mejoras; el creador solo puede cancelar mientras está en espera. En cronica.service.js se dejó una sola función, registrar(partidaId, turno, descripcion), que reemplaza la firma original; listar la crónica y obtener las últimas entradas se agregaron después. En partidas.controller.js los controladores validan la forma de la entrada con id, texto, opcion y faltante de utils/validar.js, se agregó el controlador de crear, el parámetro de ruta se llama partida_id, cancelar toma al solicitante solo de la query (?jugador_id=) y cada controlador fija su ctx.status de forma explícita (201 al crear, 200 en el resto). En las rutas se reemplazó el controlador de acciones por rutas REST: POST /partidas, GET /partidas, GET /partidas/:partida_id y DELETE /partidas/:partida_id. GET /partidas/:partida_id devuelve los datos públicos de la partida, y el estado completo quedó en su propia ruta, GET /partidas/:partida_id/estado."

#### Prompt 13 (Servicio de usuarios):

"Desarrolla la lógica de usuarios. El servicio debe registrar usuarios, iniciar sesión, listar, consultar, actualizar y eliminar. Al registrar, normaliza el correo, evita nombres o correos repetidos y asigna el rol Jugador si no se indica otro; si alguien solicita ser Administrador, valida un código contra la configuración del servidor. Las respuestas no deben incluir contraseñas, y la eliminación debe rechazarse si el usuario creó una partida o participa en una."

**Ajustes del estudiante sobre la salida:** "Los nombres de modelos y campos se cambiaron a usuario_id, contrasena, avatar y PartidaJugador. Se quitaron crypto, fn, col, where y config/env, que no se vieron en clase; el código de administrador se compara con CODIGO_ADMIN del .env y el nombre sin distinguir mayúsculas se mantiene con findAll y toLowerCase(). El login ahora devuelve rol, los errores llevan mensaje, eliminar devuelve { usuario_id, eliminado: true } y usa los códigos usuario_tiene_partidas y sin_cambio. Las validaciones de formato y la contraseña sin recortar se movieron al controlador."

#### Prompt 14 (Controlador de usuarios):

"Crea el controlador de usuarios para recibir solicitudes de registro, login, listado, detalle, actualización y eliminación. Valida aquí los campos requeridos y sus tipos básicos, pero deja las decisiones sobre credenciales, duplicados, roles y eliminación dentro del servicio."

**Ajustes del estudiante sobre la salida:** "Se eliminaron cuerpo, tomar, exigirTexto y opcionalTexto, porque texto, correo y opcion de validar.js ya validan, recortan y limitan el largo, y desestructurar el body ya descarta los campos no permitidos. El correo se normaliza, el rol se valida y recibe 'Jugador' por defecto, y la contraseña exige 6 caracteres sin recortarse. Los errores usan solicitud_invalida y el AppError corregido, ctx.params.id pasó a usuario_id, actualizar sin campos responde 400 y eliminar responde 200 con { usuario_id, eliminado: true }."

#### Prompt 15 (Reglas del juego):

"Centraliza las reglas fijas que utilizará el juego. Incluye tamaño de tablero, oro inicial, costos, ingresos, límite de mejoras, tipos y posiciones de despliegue, minas y valores de combate. Estos datos deben quedar disponibles para los servicios sin duplicarse en otros archivos."

**Ajustes del estudiante sobre la salida:** "Se eliminaron TIPOS_UNIDAD, TIPOS_MEJORA, EFECTOS_MEJORA y COSTO_MEJORA: las estadísticas de las unidades y el precio y el bono de las mejoras están en las tablas tipos_unidad y tipos_mejora de la base de datos, y tenerlas también aquí dejaba dos fuentes que podían contradecirse. Se corrigieron dos \"supuestos\" que contradecían las decisiones del proyecto: las minas pasaron a las cuatro casillas centrales (3,3), (4,3), (3,4) y (4,4), y el despliegue de ocho unidades por fila volvió a cuatro unidades en las columnas 2 a 5 (caballero, arquero, mago, caballero), con cada valor marcado con su fuente. Se quitaron Object.freeze y las comprobaciones al arrancar con verificar(), que no se han visto en clase, y el export quedó como un objeto simple. Se agregó UMBRAL_VICTORIA (60 %), que se pide dejar documentado como constante aunque no se implemente en E3."

#### Prompt 16 (Preparación del tablero):

"Crea el servicio encargado de preparar una partida al completarse sus dos participantes. Genera las 64 casillas, asigna las filas iniciales de cada jugador, deja el resto neutral, marca las minas centrales y ubica las unidades de inicio en las posiciones indicadas por las reglas. La posición de cada unidad debe relacionarse desde la casilla, no guardarse dos veces."

**Ajustes del estudiante sobre la salida:** "En tablero.service.js los dueños ahora son ids de usuario (dueno_id) y los participantes salen de PartidaJugador. Las unidades se crean primero y las casillas después referencian a su unidad con unidad_id, y las estadísticas ya no se copian a la unidad porque salen del catálogo. Se leen DESPLIEGUE_INICIAL como objetos { x, tipo } y las minas desde MINAS_ORO, importados de ../config/reglas, y se quitaron la transacción, bulkCreate, count, Map, Object.fromEntries y flatMap. Los errores partida_ya_preparada y partida_incompleta llevan mensaje descriptivo, y la función recibe solo la partida y devuelve primerJugadorId y los totales creados. En casillas.service.js desaparecen t y el parámetro de la transacción, las coordenadas se guardan como x e y, el error 404 lleva mensaje y unidadEnCasilla ahora recibe la casilla (no su id) y lee casilla.unidad_id, porque en este modelo la posición vive en la casilla."

#### Prompt 17 (Unirse a una partida):

"Añade la operación para que un segundo jugador se una. Comprueba que la partida exista, siga esperando, no esté llena y que ese jugador no tenga otra partida activa. Cuando todo sea válido, crea su participación, genera el tablero, cambia el estado a en_progreso, deja al creador en turno y registra el comienzo de la partida."

**Ajustes del estudiante sobre la salida:** "Se quitaron la transacción, el bloqueo de fila y las validaciones internas: la función recibe los dos ids ya validados y usa los nombres estandarizados (PartidaJugador, partida_id, jugador_id, jugador_en_turno). Todos los errores llevan mensaje, count pasó a findAll(...).length y primero se comprueba que la partida y el usuario existan, luego que no esté llena y después su estado. El tablero se prepara con prepararPartida(partida), que devuelve primerJugadorId, y la crónica ahora usa cronica.registrar(partidaId, 1, texto), con los nombres de los dos jugadores tomados de los usuarios ya cargados."

#### Prompt 18 (Acción de unirse):

"Agrega la acción para unirse a una partida. Recibe jugador_id desde el cuerpo, valida que sea un id válido y devuelve una respuesta de creación cuando la partida quede iniciada."

**Ajustes del estudiante sobre la salida:** "Se quitó la comprobación del cuerpo y con ella AppError y cuerpo_invalido, porque id(...) ya responde 400 con un mensaje descriptivo. El parámetro pasó de ctx.params.id a ctx.params.partida_id, el comentario de la ruta ahora es la decidida (POST /api/partidas/:partida_id/jugadores) y la llamada usa el servicio importado (partidas.unirse(partidaId, jugadorId)) con los dos ids ya validados. El status se asigna antes del body, igual que en el resto de los controladores, y el module.exports suma unirse junto a crear."

#### Prompt 19 (Serializadores públicos):

"Define funciones para devolver datos públicos de forma segura. Un usuario debe incluir solo sus datos visibles, sin contraseña; una casilla debe mostrar coordenadas, dueño, estado de mina y unidad asociada."

**Ajustes del estudiante sobre la salida:** "Los nombres pasaron al modelo JSON propuesto con usuario.usuario_id, y en la casilla x, y, dueno_id y unidad_id. La clave dueño_id se corrigió a dueno_id, sin ñ. Se eliminaron los mapas usuarioPorEstado y unidadPorCasilla, y con ellos Map, ??, ?. y Boolean(...), porque ya no hay que traducir entre EstadoJugador, usuario y unidad. tableroPublico solo recibe las casillas, y el comentario de usuarioPublico habla de la contraseña sin nombrar el campo del otro modelo. Se mantuvo la lista blanca, que es la parte que protege la privacidad."

#### Prompt 20 (Estado de la partida):

"Construye la respuesta de estado de partida vista por un jugador. Debe reunir el tablero, las unidades con su casilla actual, las mejoras visibles, el turno, los eventos recientes y el estado propio. El jugador puede ver su oro e inventario; del rival solo debe ver datos públicos como id, nombre y orden de turno, sin revelar oro ni mejoras guardadas."

**Ajustes del estudiante sobre la salida:** "Todos los campos se estandarizaron a los de otros archivos. bono, ataque_base y defensa_base ahora se leen de los catálogos, y la posición de cada unidad sale de la casilla que la contiene. Se quitaron usuarioPorEstado, Map, ??, ?. y las consultas por lista de ids, y las mejoras se piden todas por partida_id y se separan con filter. EVENTOS_RECIENTES pasó a reglas.js, los errores llevan mensaje y la validación de los ids quedó para el controlador. mi_estado se arma sin depender de jugadorService, y las unidades sin casilla devuelven casilla: null en vez de romper el estado."

#### Prompt 21 (Estado privado y mantenimiento de oro):

"Implementa la consulta del estado individual de un jugador dentro de una partida. Solo el propio jugador puede solicitar su oro, orden de turno e inventario. Incluye una operación de mantenimiento para actualizar el oro, comprobando antes que el jugador pertenezca a la partida."

**Ajustes del estudiante sobre la salida:** "El servicio ya no usa transacción, bloqueo ni funciones de archivos externos. Define buscarParticipante y miEstado con el modelo coherente al proyecto, y ambas operaciones reciben ids ya validados. Los errores llevan mensaje y usan los códigos del catálogo (recurso_privado, jugador_no_encontrado), y el oro negativo se rechaza con entero(..., { min: 0 }). consultar ahora usa solicitante_id y :jugador_id, y actualizarOro responde con \"Mi estado\" sin pedir un administrador. El controlador lee :partida_id, valida con id y entero sin revisar el cuerpo a mano, y asigna el status antes del body."

#### Prompt 22 (Acción de estado de partida):

"Agrega la acción que consulta el estado completo de una partida. Obtén jugador_id desde query string y úsalo para pedir al servicio una vista acorde al jugador solicitante."

**Ajustes del estudiante sobre la salida:** "Se corrigió el parámetro de la ruta (ctx.params.partida_id) y los dos ids se validan en el controlador con id(...), así que un jugador_id ausente o no numérico responde 400 con el campo nombrado en el mensaje. La llamada usa el servicio real (estado.service.js) con consultarEstado(partidaId, jugadorId), y el status se asigna antes del body. El export recupera crear, que faltaba, y se mantuvo el encabezado Cache-Control: no-store."

#### Prompt 23 (Casillas):

"Desarrolla las operaciones de casillas para listar, consultar y actualizar por mantenimiento. Antes de devolver una casilla, valida que las coordenadas estén dentro del tablero y que la partida exista. Al cambiar dueño o unidad, verifica que ambos recursos correspondan a la partida y evita que una unidad aparezca en más de una casilla. Una casilla puede tener dueño aunque no tenga unidad."

**Ajustes del estudiante sobre la salida:** "En casillas.service.js la propuesta se adaptó al modelo de datos del proyecto, donde la casilla guarda sus coordenadas (x, y), su dueño (dueno_id, el id del usuario) y la unidad que la ocupa (unidad_id); se eliminaron los mapas auxiliares y se reemplazaron las transacciones y el bloqueo de filas por validaciones previas. Primero se comprueba que la partida, el jugador dueño y la unidad existan y que el destino no esté ocupado, y recién después se escribe, de modo que una petición rechazada no deja cambios a medias. Al colocar una unidad en una casilla se libera la que ocupaba antes, y dueno_id o unidad_id pueden enviarse como null para dejar la casilla neutral o vacía. En el controlador y las rutas el parámetro pasó a partida_id y las coordenadas se validan con una función propia que responde 400 coordenadas_invalidas si no son enteros entre 0 y 7. La clave se escribe dueno_id sin ñ, para evitar problemas de codificación en las claves JSON y en la base de datos; el cambio queda registrado en la tabla de cambios al protocolo del README. Se eliminó la comprobación manual del cuerpo, porque la validación de campos ya responde con un mensaje que nombra el campo faltante. No se exige un administrador para modificar casillas: el enunciado de la Entrega 3 acepta una autenticación básica y deja la protección de rutas para la Entrega 4, por lo que enviar un administrador_id en el cuerpo no daría una garantía real. Los errores usan el catálogo de la API (400, 404 y 409) con un mensaje descriptivo en cada caso, en vez de códigos nuevos."

#### Prompt 24 (Lógica de turnos):

"Crea la lógica compartida para validar jugadas y cambiar de turno. Una acción solo puede continuar si la partida está en progreso, el jugador participa y le corresponde jugar. Al finalizar un turno, pasa al otro participante, aumenta el contador global y entrega oro según las casillas propias y las minas controladas; registra ese ingreso en la crónica."

**Ajustes del estudiante sobre la salida:** "Se adaptó la propuesta inicial al modelo de datos del proyecto: el jugador en turno se guarda como jugador_en_turno (id del usuario), las casillas indican su dueño con dueno_id y la participación es PartidaJugador. El ingreso de oro se calcula solo con las casillas de la partida en curso, para que el territorio de partidas anteriores del mismo jugador no se cuente. Se eliminaron las transacciones, el bloqueo de filas y las dependencias de otros archivos, y los errores usan el catálogo de la API con mensaje descriptivo. Como mejora, la validación de la jugada comprueba primero que el jugador participe, así un usuario ajeno no puede averiguar el estado de una partida que no es suya. Se conservó la separación en funciones (validarJugada, avanzarTurno, respuestaTurno), porque evita repetir lógica en las acciones que consumen turno."

#### Prompt 25 (Pasar turno y rendición):

"Incorpora la rendición de un participante. Debe finalizar la partida, establecer al rival como ganador y guardar una entrada en la crónica. La rendición no necesita esperar el turno del jugador.
Añade las acciones para pasar turno y rendirse. Pasar turno recibe el jugador que ejecuta la acción. Rendirse debe recibir además una confirmación explícita antes de delegar al servicio."

**Ajustes del estudiante sobre la salida:** "En el servicio de turnos, la propuesta ya seguía el modelo de datos del proyecto, así que se conservó su diseño. La comprobación de participación se separa de la del turno para que la rendición pueda hacerse en cualquier momento, y se verifica primero que el jugador participe, para no revelar el estado de partidas ajenas. Se corrigió la importación de la clase de errores, que al desestructurarse quedaba indefinida y habría provocado un error interno en cada validación, y se alinearon los errores con el catálogo documentado de la API con jugador_no_pertenece_a_partida y 422 para una partida que no está en progreso, ambos con un mensaje que indica la partida o el jugador. El registro de la crónica se centralizó en su servicio, para que haya un solo lugar que defina cómo se guardan los eventos. Se mantuvo el cálculo del oro con solo las casillas de la partida en curso. En el controlador y las rutas se corrigió la importación de la clase de errores y los nombres de los módulos, que siguen el patrón del resto del proyecto (turnos.service, turnos.controller). La lista campos del error de confirmación usa la misma forma de objeto { campo, mensaje } que las demás respuestas 400, de modo que el front las lea todas igual, y el estado de la respuesta se asigna antes del cuerpo, como en los demás controladores. Se conservó la exigencia de confirmación para rendirse, por ser una acción irreversible."

#### Prompt 26 (Crónica):

"Crea el servicio de crónica de cada partida. Debe guardar una descripción asociada al turno, devolver el historial completo en orden cronológico y permitir obtener solo los eventos recientes que se mostrarán en el estado general. Los servicios del juego deben ser quienes registren los eventos, no una ruta pública.
Agrega la acción que entrega la crónica de una partida. Valida el id recibido y devuelve los eventos ordenados por el servicio.
Registra GET /partidas/:partida_id/cronica"

**Ajustes del estudiante sobre la salida:** "Se corrigió la importación de la clase de errores, que al desestructurarse quedaba indefinida y habría convertido el primer 404 en un error interno. Se mantuvo el nombre registrar que ya usan los servicios de partidas y turnos, para no romper esas llamadas, y se reutilizó el serializador eventoPublico existente en lugar de duplicarlo. Como mejora, el estado de la partida pasó a obtener sus eventos recientes desde este servicio, de modo que la lógica de la crónica (orden y cantidad) vive en un solo lugar y la consulta no se repite. El mensaje del 404 incluye el id de la partida, y el controlador sigue el mismo patrón que el resto (validar, delegar al servicio, asignar el estado antes del cuerpo). Se conservó el principio de que la crónica es pública, ya que solo expone el turno y la descripción, y los textos no revelan oro, inventario ni qué mejora se compró."

#### Prompt 27 (Combate):

"Crea una función independiente para resolver un combate entre dos unidades. Calcula ataque y defensa usando tipo de unidad, ventaja de tipo y mejoras equipadas. Si los valores empatan, ambos lanzan un dado de seis caras, si el empate continúa, gana el defensor. Devuelve los valores calculados y el resultado para que otro servicio aplique sus consecuencias."

**Ajustes del estudiante sobre la salida:** "Se conservó el diseño de la función de combate propuesta, que no accede a la base de datos y devuelve solo el resultado del enfrentamiento, para que el servicio de unidades aplique las consecuencias. Se verificó que el ataque suma la base, el bono por ventaja de tipo y las espadas del atacante, que la defensa suma la base y los escudos del defensor, y que un empate exacto se resuelve con un dado para cada bando (el defensor gana si vuelven a empatar). Como mejora de robustez, la suma de bonos acepta una unidad sin lista de mejoras, para que un dato omitido no cause un error difícil de rastrear."

#### Prompt 28 (Unidades):

"Implementa la lógica de unidades: listado, detalle, reclutamiento, movimiento, ataque y eliminación de mantenimiento. Reclutar requiere una partida activa, turno propio, oro suficiente, tipo válido y una casilla propia y vacía. El movimiento solo admite casillas vecinas en las cuatro direcciones: una neutral se conquista, una propia vacía permite reposicionarse y una rival inicia un combate. Después de una acción válida, actualiza las casillas, registra la crónica y cambia el turno; si una unidad es destruida, elimina también sus mejoras.
Crea el controlador de unidades. Debe recibir solicitudes para listar, consultar, reclutar, mover o eliminar, validando ids, tipo de unidad y coordenadas antes de llamar al servicio. No traslades al controlador las reglas sobre turnos, propiedad, distancia o combate.
Agrega las rutas de unidades dentro de una partida para listado, detalle, reclutamiento, movimiento o ataque y eliminación."

**Ajustes del estudiante sobre la salida:** "Se partió de una propuesta bien estructurada, con funciones auxiliares pequeñas para armar los combatientes, destruir unidades y ocupar casillas (liberando el origen antes por la restricción de unicidad), y se conservó ese diseño. Se corrigió la importación de la clase de errores, que al desestructurarse quedaba indefinida y habría convertido cada error en un fallo interno. Se agregó la comprobación de que las coordenadas estén dentro del tablero antes de buscar la casilla, de modo que reclutar o mover fuera del tablero responde 422 con el detalle fuera_de_tablero y no un 404, tal como pide el catálogo de errores. Los demás detalles se alinearon con ese catálogo (no_adyacente, unidad_ajena, destino_ocupado_por_unidad_propia) y los mensajes indican qué falló. Un tipo de unidad inexistente responde 400 con los valores permitidos. Para que las respuestas sean uniformes, mi_estado se devuelve siempre al mover, la unidad pública se arma con el serializador compartido y la eliminación responde 200 con el id eliminado, igual que el resto de los DELETE. Se verificaron los dos resultados del combate: si gana el atacante, la unidad rival se elimina con sus mejoras y ocupa la casilla; si pierde, nadie muere y el atacante conserva su posición, y en ambos casos se consume el turno."

#### Prompt 29 (Mejoras y recursos del jugador):

"Implementa el catálogo, compra, visibilidad y equipamiento de mejoras. Los tipos, precios y bonos deben obtenerse desde los modelos disponibles, no quedar escritos dentro del servicio. Comprar una mejora requiere oro y turno propio, pero no consume la acción; equipar requiere que la mejora siga libre, que unidad y mejora pertenezcan al jugador y que la unidad no alcance el límite de mejoras. El equipamiento debe registrarse en la crónica y finalizar el turno.
Crea el controlador para consultar el catálogo, listar mejoras visibles, comprar y equipar. Incluye también las operaciones ya definidas para consultar o actualizar recursos individuales de un jugador, validando los parámetros que lleguen desde ruta, query y cuerpo.
Agrega las rutas de catálogo, listado, compra y equipamiento de mejoras, además de las rutas necesarias para consultar o actualizar recursos del jugador dentro de una partida."

**Ajustes del estudiante sobre la salida:** "Se conservó el diseño de la propuesta, que ya separaba bien las reglas: el bono de una mejora se obtiene del catálogo y no de la mejora, la crónica no revela qué se compró y el listado nunca incluye el inventario del rival. Se corrigió la importación de la clase de errores, que al desestructurarse quedaba indefinida y habría convertido cada error en un fallo interno, y se alinearon los códigos con el catálogo documentado (jugador_no_pertenece_a_partida, unidad_ajena, mejora_ajena, mejora_ya_equipada). Un tipo de mejora inexistente responde 400 con los valores permitidos, igual que el tipo de unidad al reclutar, y los mensajes indican el precio y el oro del jugador, o el id de la unidad o la mejora involucrada. Para evitar duplicar estructuras se reutilizó el serializador compartido de mejoras, tanto en el listado como en la compra. Se verificó que comprar no consume el turno y que equipar sí lo hace, y que la sexta mejora de una unidad se rechaza."

### Aporte y análisis

En los 29 casos se revisó la salida entregada por la IA y se hicieron ajustes propios antes de incorporarla al proyecto. Los ajustes más frecuentes fueron: adaptar los nombres de modelos, campos y parámetros a los del proyecto (usuario_id, partida_id, dueno_id, unidad_id, PartidaJugador); alinear los errores con el catálogo de la API, con código y mensaje descriptivo; y simplificar el código al nivel visto en el curso, quitando transacciones, bloqueo de filas, Map, Set, Object.freeze y el uso de `?.` y `??`. También se corrigió en varias salidas la importación de AppError, que al desestructurarse quedaba indefinida y habría provocado errores internos.

Además, se tomaron decisiones de diseño como mantener las estadísticas de unidades y mejoras solo en las tablas del catálogo, dejar la posición de cada unidad únicamente en la casilla, calcular el ingreso de oro solo con las casillas de la partida en curso, permitir la rendición fuera de turno y no exigir administrador en la modificación de casillas, por tratarse de una entrega con autenticación básica. La IA se utilizó como apoyo para obtener una primera estructura de cada parte como la revisión, la adaptación al repositorio y la verificación del comportamiento fueron trabajo propio.
