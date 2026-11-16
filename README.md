# Scopper

IIC2513 Tecnologías y Aplicaciones Web - 2do semestre 2026

Scopper es un juego de conquista territorial por turnos para dos jugadores, sobre un tablero de 8x8. Cada jugador maneja caballeros, arqueros y magos, conquista casillas, junta oro con el territorio que controla, compra mejoras y pelea contra las unidades del rival.

Este repositorio es el backend, una API REST hecha con Node.js, Koa, PostgreSQL y Sequelize. El cliente, hecho en React, está en el repositorio del frontend y usa esta API.

**Integrantes:** Maximiliano Santibáñez, Vicente San Juan y Tomás Vergara

**Repositorios:** [Backend](https://github.com/IIC2513/Chile2015-Backend-S2-26-2) · [Frontend](https://github.com/IIC2513/Chile2015-Frontend-S2-26-2)

## Cómo correr el proyecto

Se necesita Node.js, npm y PostgreSQL instalados.

```bash
git clone https://github.com/IIC2513/Chile2015-Backend-S2-26-2.git
cd Chile2015-Backend-S2-26-2
npm install
cp .env.example .env
createdb scopper_dev
npm run db:reset
npm run dev
```

Antes de levantar el servidor hay que completar el `.env` (más abajo se explica cada variable) y la base creada con `createdb` debe llamarse igual que `DB_NAME`. El servidor queda en `http://localhost:3000/api`, y para comprobar que funciona se puede abrir `http://localhost:3000/api/disponible`, que responde `{"estado":"ok"}`.

Estos son los scripts disponibles.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta el servidor y lo reinicia al guardar cambios |
| `npm start` | Levanta el servidor sin reinicio automático |
| `npm run db:migrate` | Crea las tablas |
| `npm run db:seed` | Carga los datos de prueba |
| `npm run db:reset` | Borra todo, crea las tablas de nuevo y carga los datos de prueba |

`db:reset` borra todos los datos de la base del `.env`, así que hay que usarlo solo con una base de desarrollo. Los seeders no se pueden correr dos veces seguidas porque fallan por claves duplicadas, y por eso para volver al estado inicial se usa siempre `db:reset`.

### Variables de entorno

El `.env` no se sube al repositorio. `.env.example` es la plantilla.

| Variable | Para qué sirve |
|---|---|
| `PORT` | Puerto del servidor (3000) |
| `FRONTEND_URL` | Origen del frontend que permite CORS (`http://localhost:5173`) |
| `CODIGO_ADMIN` | Código que debe enviar quien se registra como administrador. Solo lo conoce el servidor |
| `DB_HOST`, `DB_PORT` | Dónde está PostgreSQL (`localhost`, `5432`) |
| `DB_NAME` | Nombre de la base (`scopper_dev`) |
| `DB_USER`, `DB_PASSWORD` | Credenciales de PostgreSQL |

## Cómo está organizado el código

```
src/
  routes/         Une cada método y URL con un controlador
  controllers/    Leen la solicitud y arman la respuesta
  services/       Reglas del juego y consultas a la base
  models/         Modelos de Sequelize, con asociaciones y validaciones
  migrations/     Creación de las tablas
  seeders/        Datos de prueba
  middlewares/    Registro de peticiones, errores y ruta no encontrada
  utils/          Errores, validación de entradas y formato de respuestas
  config/         Conexión a la base y reglas fijas del juego
docs/postman/     Colección de Postman y su environment
docs/ia/          Declaraciones de uso de IA
```

Las reglas fijas (tamaño del tablero, oro inicial, costo de reclutar, ingresos) están en `src/config/reglas.js`. En cambio, las estadísticas de las unidades y el precio y bono de las mejoras no están en el código, se leen de la base de datos.

## Base de datos

| Tabla | Qué guarda |
|---|---|
| `usuarios` | Jugadores y administradores |
| `partidas` | Nombre, estado, turno actual, creador, jugador en turno y ganador |
| `partida_jugadores` | Quién juega cada partida, su orden de turno y su oro (privado) |
| `casillas` | Las 64 casillas de cada partida, con dueño, mina de oro y unidad |
| `unidades` | Unidades de cada jugador en una partida |
| `mejoras` | Mejoras de un jugador, equipadas en una unidad o en su inventario |
| `cronica_eventos` | Historial de acciones de la partida |
| `tipos_unidad` | Catálogo de caballero, arquero y mago, con su ataque y defensa base y el tipo contra el que cada uno tiene ventaja |
| `tipos_mejora` | Catálogo de espada de acero y escudo de hierro, con bono y precio |

Algunas decisiones del modelo que vale la pena conocer.

- La posición de una unidad no se guarda en `unidades`, se saca de la casilla que la ocupa.
- En una casilla el dueño y la unidad son independientes, o sea que una casilla puede tener dueño y estar vacía.
- Si se borra una partida se borra todo lo que depende de ella (casillas, unidades, mejoras, crónica y participantes). Un usuario con partidas no se puede borrar, y si se borra una unidad su casilla queda vacía y sus mejoras se eliminan.
- Hay restricciones de unicidad en `nombre_usuario`, `correo`, en la pareja partida y jugador, en la pareja partida y orden de turno, y en la posición de cada casilla dentro de una partida.

Las validaciones están en los modelos. Un usuario necesita un nombre de 3 a 50 caracteres (letras, números y `_`), un correo válido y una contraseña de al menos 6 caracteres. Las coordenadas de una casilla van de 0 a 7, el oro no puede ser negativo, y los estados de una partida son `en_espera`, `en_progreso` o `finalizada`.

Para no filtrar información, cuando una respuesta incluye al rival no se manda su oro ni su inventario, y ninguna respuesta incluye una contraseña. Los endpoints de usuarios sí devuelven el correo y el rol.

Las migraciones también se pueden manejar directamente con `npx sequelize-cli db:migrate`, `db:migrate:status` y `db:migrate:undo:all`.

## Datos de prueba

Los seeders dejan cargados los catálogos de unidades y mejoras, cinco usuarios y dos partidas.

| `usuario_id` | Usuario | Correo | Contraseña | Rol |
|---|---|---|---|---|
| 1 | `admin` | `admin@reino.cl` | `admin123` | Administrador |
| 2 | `Arkan` | `arkan@reino.cl` | `123456` | Jugador |
| 3 | `Lyria` | `lyria@reino.cl` | `123456` | Jugador |
| 4 | `demo1` | `demo1@reino.cl` | `123456` | Jugador |
| 5 | `demo2` | `demo2@reino.cl` | `123456` | Jugador |

Las contraseñas están en texto plano porque en esta entrega la autenticación es básica.

La partida **"La última frontera"** está en espera y la creó Arkan, así que Lyria puede unirse. La partida **"Partida demo"** ya está en progreso entre `demo1` y `demo2`, con `demo1` en turno. Cada uno tiene 4 unidades en su lado del tablero, hay minas de oro en las cuatro casillas centrales, `demo1` tiene 2 de oro y una espada en su inventario, y `demo2` tiene 5 de oro. Sirve para probar la API sin tener que armar una partida desde cero.

## API

Todas las rutas parten con `/api`. Se trabaja con JSON, con nombres en `snake_case` y sin `ñ`. Las rutas de una partida llevan su `:partida_id`, y el jugador que actúa se identifica con `jugador_id`, en el cuerpo o en la query.

### Endpoints

**Usuarios y sesión**

| Método | Ruta | Qué hace | Éxito |
|---|---|---|---|
| POST | `/usuarios` | Registra un usuario (`nombre_usuario`, `correo`, `contrasena`, y opcionalmente `avatar`, `rol` y `codigo_admin`) | 201 |
| POST | `/auth/login` | Inicia sesión (`correo`, `contrasena`) y devuelve `usuario_id`, `nombre_usuario` y `rol` | 200 |
| GET | `/usuarios` | Lista los usuarios | 200 |
| GET | `/usuarios/:usuario_id` | Consulta un usuario | 200 |
| PATCH | `/usuarios/:usuario_id` | Modifica nombre, correo, contraseña o avatar (el rol no cambia) | 200 |
| DELETE | `/usuarios/:usuario_id` | Elimina un usuario que no tenga partidas | 200 |

**Partidas**

| Método | Ruta | Qué hace | Éxito |
|---|---|---|---|
| POST | `/partidas` | Crea una partida en espera (`jugador_id`, `nombre_partida`) | 201 |
| GET | `/partidas` | Lista las partidas, con filtro opcional `?estado=` | 200 |
| GET | `/partidas/:partida_id` | Datos públicos de una partida | 200 |
| DELETE | `/partidas/:partida_id?jugador_id=` | Cancela una partida en espera (su creador) o elimina cualquiera (administrador) | 200 |
| POST | `/partidas/:partida_id/jugadores` | El segundo jugador se une, se genera el tablero y la partida pasa a en progreso | 201 |
| GET | `/partidas/:partida_id/estado?jugador_id=` | Estado de la partida visto por un jugador | 200 |
| PATCH | `/partidas/:partida_id/turno` | Pasa el turno | 200 |
| POST | `/partidas/:partida_id/rendicion` | Rendirse (`confirmado: true`), gana el rival | 200 |
| GET | `/partidas/:partida_id/cronica` | Historial completo de la partida | 200 |

**Casillas y unidades**

| Método | Ruta | Qué hace | Éxito |
|---|---|---|---|
| GET | `/partidas/:partida_id/casillas` | Lista las 64 casillas | 200 |
| GET | `/partidas/:partida_id/casillas/:x/:y` | Consulta una casilla | 200 |
| PATCH | `/partidas/:partida_id/casillas/:x/:y` | Cambia el dueño o la unidad de una casilla (mantenimiento) | 200 |
| GET | `/partidas/:partida_id/unidades` | Lista las unidades con su casilla, estadísticas y mejoras | 200 |
| GET | `/partidas/:partida_id/unidades/:unidad_id` | Consulta una unidad | 200 |
| POST | `/partidas/:partida_id/unidades` | Recluta una unidad (`tipo_unidad`, `casilla_destino`) y consume el turno | 201 |
| PATCH | `/partidas/:partida_id/unidades/:unidad_id` | Mueve o ataca (`casilla_destino`) y consume el turno | 200 |
| DELETE | `/partidas/:partida_id/unidades/:unidad_id` | Elimina una unidad y sus mejoras (mantenimiento) | 200 |

**Mejoras y oro**

| Método | Ruta | Qué hace | Éxito |
|---|---|---|---|
| GET | `/tipos-mejora` | Catálogo de mejoras | 200 |
| GET | `/partidas/:partida_id/mejoras?jugador_id=` | Mejoras visibles para un jugador | 200 |
| POST | `/partidas/:partida_id/mejoras` | Compra una mejora (`tipo_mejora`) sin consumir el turno | 201 |
| PUT | `/partidas/:partida_id/unidades/:unidad_id/mejoras/:mejora_id` | Equipa una mejora a una unidad propia y consume el turno | 200 |
| GET | `/partidas/:partida_id/jugadores/:jugador_id?solicitante_id=` | Oro e inventario de un jugador, que solo puede ver él mismo | 200 |
| PATCH | `/partidas/:partida_id/jugadores/:jugador_id` | Fija el oro de un jugador (mantenimiento) | 200 |

Además, `GET /disponible` responde `{"estado":"ok"}`. Los endpoints marcados como mantenimiento modifican datos sin aplicar las reglas del juego, y en la próxima entrega se van a restringir con autenticación.

### Reglas del juego

- **Turnos.** Mover, reclutar, equipar y pasar el turno terminan el turno. Comprar una mejora exige tener el turno, pero no lo gasta. Rendirse se puede en cualquier momento.
- **Oro.** Cada jugador parte con 5. Al empezar su turno recibe 1 por cada casilla propia y 2 más por cada mina de oro propia. Reclutar cuesta 5 y cada mejora cuesta 3.
- **Movimiento.** Una unidad se mueve a una casilla vecina (arriba, abajo, izquierda o derecha). Si la casilla es neutral o rival y está vacía, se conquista. Si es propia y está vacía, la unidad solo se reposiciona. Si hay una unidad rival, se combate.
- **Combate.** El ataque suma la base de la unidad, 2 por ventaja de tipo (caballero sobre arquero, arquero sobre mago y mago sobre caballero) y las espadas equipadas. La defensa suma la base y los escudos. Si hay empate, cada bando lanza un dado y gana el mayor, y si se repite el empate gana el defensor. Cuando gana el atacante, la unidad rival desaparece con sus mejoras y él ocupa la casilla. Cuando pierde, nadie muere y se queda donde estaba.
- **Mejoras.** Son permanentes, y cada unidad puede llevar hasta 5.
- **Privacidad.** El oro y el inventario nunca se le muestran al rival, y la crónica es pública pero no dice qué mejora se compró.
- **Crónica.** Cada acción queda registrada y se puede ver con `GET /partidas/:partida_id/cronica`.

### Errores

Todos los errores responden `{ "error": "codigo", "mensaje": "texto" }`. Los de validación (400) agregan `campos` con el problema de cada campo, y los de reglas del juego (422) agregan `detalle`.

| Estado | Código | Cuándo ocurre |
|---|---|---|
| 400 | `solicitud_invalida` | JSON malformado, campos faltantes o inválidos, o tipo de unidad o mejora que no existe |
| 400 | `coordenadas_invalidas` | Coordenadas fuera de 0 a 7 |
| 401 | `credenciales_invalidas` | Correo o contraseña incorrectos |
| 403 | `fuera_de_turno` | El jugador actúa sin tener el turno |
| 403 | `jugador_no_pertenece_a_partida` | El jugador no participa en esa partida |
| 403 | `recurso_privado` | Se pide el oro o el inventario de otro jugador |
| 403 | `sin_permiso` | Eliminar una partida ajena sin ser administrador |
| 403 | `codigo_admin_invalido` | Código de administrador incorrecto |
| 404 | `partida_no_encontrada`, `usuario_no_encontrado`, `unidad_no_encontrada`, `mejora_no_encontrada`, `casilla_no_encontrada`, `jugador_no_encontrado`, `ruta_no_encontrada` | El recurso o la ruta no existe |
| 409 | `correo_ya_registrado`, `nombre_usuario_ya_registrado` | Esos datos ya están en uso |
| 409 | `jugador_ya_tiene_partida_activa` | El jugador ya tiene una partida en espera o en progreso |
| 409 | `partida_llena`, `partida_no_esta_en_espera` | Unirse a una partida llena, o cancelar o unirse a una que ya no está en espera |
| 409 | `usuario_tiene_partidas`, `casilla_ocupada`, `unidad_sin_casilla`, `recurso_en_uso`, `registro_duplicado` | Conflictos al eliminar o modificar datos |
| 422 | `reclutamiento_invalido`, `movimiento_invalido`, `equipamiento_invalido` | No se cumple una regla, y `detalle` explica cuál (por ejemplo `fuera_de_tablero`, `no_adyacente` u `oro_insuficiente`) |
| 422 | `limite_mejoras_equipadas`, `oro_insuficiente`, `partida_no_en_progreso` | Regla de juego incumplida |
| 500 | `error_interno` | Error no controlado |

## Postman

En `docs/postman/` están la colección `Scopper API E3.postman_collection.json` y el environment `Scopper local.postman_environment.json`. La colección tiene 71 peticiones ordenadas en carpetas, cada una con su descripción, tests y un ejemplo de respuesta, y la carpeta de errores cubre los errores más frecuentes de cada grupo (400, 401, 403, 404, 409 y 422).

Para usarla hay que importar ambos archivos, definir `codigo_admin` en el environment con el mismo valor que `CODIGO_ADMIN` del `.env`, dejar la base en su estado inicial con `npm run db:reset`, levantar el servidor y ejecutar la colección completa, en orden, con el Collection Runner. Los ids se guardan solos en variables, así que las carpetas dependen unas de otras y no sirven por separado.

## Flujo para simular una partida

Este es el orden para recorrer un ciclo de juego, y corresponde a las primeras carpetas de la colección. Lo que va entre llaves sale de las respuestas anteriores.

| N.º | Petición | Cuerpo o parámetros | Resultado |
|---|---|---|---|
| 1 | `POST /usuarios` | `{ "nombre_usuario": "Arkan1", "correo": "arkan1@reino.cl", "contrasena": "secreto1" }` | 201, con el `usuario_id` del jugador 1 |
| 2 | `POST /usuarios` | `{ "nombre_usuario": "Lyria1", "correo": "lyria1@reino.cl", "contrasena": "secreto1" }` | 201, con el `usuario_id` del jugador 2 |
| 3 | `POST /auth/login` | `{ "correo": "arkan1@reino.cl", "contrasena": "secreto1" }` | 200, con `usuario_id`, `nombre_usuario` y `rol` |
| 4 | `POST /partidas` | `{ "jugador_id": {J1}, "nombre_partida": "La batalla del valle" }` | 201, con el `partida_id`, y la partida queda en espera |
| 5 | `GET /partidas?estado=en_espera` | | 200, aparece la partida |
| 6 | `POST /partidas/{P}/jugadores` | `{ "jugador_id": {J2} }` | 201, la partida pasa a en progreso y empieza el jugador 1 |
| 7 | `GET /partidas/{P}/estado?jugador_id={J1}` | | 200, con 64 casillas y 8 unidades. Se copia el `unidad_id` de la unidad en (3,1) |
| 8 | `POST /partidas/{P}/mejoras` | `{ "jugador_id": {J1}, "tipo_mejora": "espada_acero" }` | 201, con 2 de oro restante. No cambia el turno y se copia el `mejora_id` |
| 9 | `PATCH /partidas/{P}/unidades/{U}` | `{ "jugador_id": {J1}, "casilla_destino": { "x": 3, "y": 2 } }` | 200, conquista una casilla neutral y pasa el turno al jugador 2 |
| 10 | `GET /partidas/{P}/cronica` | | 200, una entrada por cada acción |
| 11 | `PATCH /partidas/{P}/turno` | `{ "jugador_id": {J2} }` | 200, vuelve el turno al jugador 1 y recibe su oro |
| 12 | `GET /partidas/{P}/estado?jugador_id={J2}` | | 200, y `estado_oponente` viene sin oro ni inventario |
| 13 | `PUT /partidas/{P}/unidades/{U}/mejoras/{M}` | `{ "jugador_id": {J1} }` | 200, la espada queda equipada y pasa el turno al jugador 2 |
| 14 | `POST /partidas/{P}/unidades` | `{ "jugador_id": {J2}, "tipo_unidad": "arquero", "casilla_destino": { "x": 0, "y": 7 } }` | 201, nueva unidad que descuenta 5 de oro |
| 15 | `POST /partidas/{P}/rendicion` | `{ "jugador_id": {J2}, "confirmado": true }` | 200, la partida termina y gana el jugador 1 |

Algunos errores que conviene probar son una partida que no existe (404), una acción fuera de turno (403), un movimiento fuera del tablero (422), reclutar sin oro (422), un correo repetido (409) y un cuerpo vacío o JSON malformado (400). Están todos en la carpeta "06 Errores esperados" de la colección.

## Frontend

El cliente está hecho con React y Vite. Para correrlo hay que tener el backend levantado y luego hacer lo siguiente.

```bash
git clone https://github.com/IIC2513/Chile2015-Frontend-S2-26-2.git
cd Chile2015-Frontend-S2-26-2
npm install
cp .env.example .env
npm run dev
```

Se abre en `http://localhost:5173`, que es el valor de `FRONTEND_URL` del backend. Su `.env` tiene una sola variable, `VITE_API_URL`, con la dirección de la API (por defecto `http://localhost:3000/api`).

**Conexión con la API.** Todo está en `src/services/api.js` y usa `fetch`, sin Axios. Una función común arma las URLs, agrega el header JSON, maneja las respuestas vacías y, si algo falla, rescata el mensaje que mandó el servidor y el código HTTP para que cada vista pueda reaccionar. Ya no quedan datos de prueba locales, todo lo que se ve viene de la base de datos real.

**Nombres de campos.** En la interfaz se mantienen nombres cómodos, pero al hablar con la API se usan los del contrato. Por ejemplo, los formularios guardan `contraseña` pero la envían como `contrasena`, y las casillas usan `dueno_id` para saber si son neutrales, propias o enemigas. Los datos del rival vienen en `estado_oponente`.

**Sesión y rutas protegidas.** Al iniciar sesión se guardan `usuario_id`, `nombre_usuario` y `rol` en `localStorage` (clave `scopper_usuario`), y se recuperan al recargar la página. `RutaProtegida` manda a `/login` a quien no tenga sesión, y protege rutas como `/partidas` y `/juego`. La Navbar cambia sus opciones según haya o no una sesión.

**Carga y errores.** Cada vista maneja sus propios estados de carga, para que algo lento no bloquee toda la pantalla. Los botones se deshabilitan mientras se procesa una acción, y los errores de la API se muestran con claridad. Si algo secundario falla, como el catálogo de mejoras, el resto del tablero sigue funcionando.

**Código de administrador.** Antes estaba en una variable `VITE_CODIGO_ADMIN` en el frontend, pero esas variables quedan visibles en el navegador. Ahora el cliente solo lo envía al registrarse y lo valida el servidor.

## Cambios respecto de las Entregas 1 y 2

En el modelo de datos.

- Cambiamos `dueño_id` por `dueno_id` y `contraseña` por `contrasena` para evitar la ñ en columnas y claves JSON.
- Agregamos las tablas `tipos_unidad` y `tipos_mejora`, para no repetir ataque, defensa, bono y precio en cada fila.
- `rol` y `estado` son texto validado en el modelo, en vez de `ENUM` de PostgreSQL.

En el protocolo y los endpoints.

| Cambio | Motivo |
|---|---|
| La acción deja de ir en el cuerpo (`accion`) y pasa a la ruta y al método HTTP, y el id de la partida va en la URL | Diseño REST con CRUD, como pide el enunciado |
| Unirse a una partida, reclutar y comprar una mejora responden 201 (antes 200) | Un POST que crea un recurso responde 201 |
| El login devuelve también `rol` | El cliente necesita distinguir al administrador |
| Se usa solo `estado_oponente` (antes aparecía también `estado_rival`), e incluye `nombre_usuario` | Un único nombre y un dato que la interfaz muestra |
| Todos los errores llevan `mensaje`, y los de validación agregan `campos` | Mensajes descriptivos |
| Se agregaron errores para recursos inexistentes, movimientos fuera del tablero, rutas no encontradas, datos privados y límite de mejoras | El protocolo no los cubría |
| El registro acepta `rol` y `codigo_admin`, validado por el servidor con `CODIGO_ADMIN` | El código ya no puede quedar visible en el cliente |
| Endpoints nuevos de CRUD para usuarios, partidas, casillas, unidades y oro de un jugador | El enunciado pide CRUD completo |
| La victoria al 60 % del tablero (39 casillas) no se implementa y queda como constante | No era parte de lo pedido. Seguimos la Entrega 2, ya que la 1 decía 80 % |
| Las mejoras equipadas son permanentes y no se pueden quitar ni cambiar | Simplificación, porque el protocolo solo define cómo equiparlas |
| Si el atacante pierde un combate, su unidad no muere y se queda donde estaba | El protocolo permitía que muriera la atacante |
| Comprar una mejora exige tener el turno pero no lo consume | Coherencia con el resto de las acciones |
| Reclutar y mover devuelven siempre `mi_estado` | El cliente actualiza su panel sin otra consulta |
| Los DELETE responden 200 con `{ id, eliminado: true }` | Respuesta uniforme |
| Rendirse exige `confirmado: true` | Es una acción irreversible |
| `GET /estado` trae los últimos 20 eventos de la crónica, y el historial completo está en `GET /cronica` | Respuesta más liviana |

## Decisiones y limitaciones

- La autenticación es básica, como pide esta entrega. Las contraseñas están en texto plano, no hay tokens y el jugador se identifica con su `jugador_id`, así que cualquiera que conozca ese id puede actuar como ese jugador. El hash de contraseñas y el JWT quedan para la Entrega 4.
- Un jugador solo puede estar en una partida en espera o en progreso a la vez. Lo valida el servicio, no la base de datos.
- El frontend no ofrece un botón para cancelar una partida en espera, aunque la API sí lo permite (`DELETE /partidas/:partida_id`).
- No usamos transacciones, así que dos solicitudes del mismo jugador que lleguen exactamente al mismo tiempo podrían aplicarse ambas. La unión de dos jugadores a la vez sí está protegida, y quien llega segundo recibe `partida_llena`.
- Quedan fuera por ahora la victoria automática, los eventos aleatorios, los límites de tiempo, el bono del mago y el panel de administración.

## Uso de Inteligencia Artificial

La declaración de cada integrante está en [`docs/ia/`](docs/ia/).
