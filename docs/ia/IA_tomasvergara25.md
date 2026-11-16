# Uso de Inteligencia Artificial

## Caso de uso tomasvergara25

### [Link a la conversación](https://chatgpt.com/share/6ade45b5-eb18-83e9-98fd-0510da937443)

### Alcance y contexto

Se utilizó ChatGPT como herramienta de apoyo para conectar el frontend del proyecto Scopper con el backend (Koa y PostgreSQL) en la tercera entrega. Se trabajó en un mismo chat con prompts relacionados con la capa de servicios con `fetch`, la autenticación, el manejo de sesión, la gestión de partidas, la carga del tablero, las acciones del juego y los estados de carga y error de las vistas.

Al inicio de la conversación se entregó a la IA un archivo comprimido (.zip) con el repositorio del frontend, el repositorio del backend, la pauta de la entrega (E3 WEB EDITADA.pdf) y los archivos de la Entrega 1 con la propuesta del juego. Con ese contexto se realizaron consultas sobre cómo reemplazar los datos simulados (mocks) por solicitudes HTTP reales, cómo organizar el código en cada archivo y cómo manejar los estados de la interfaz. En dos momentos se pegó en el chat el código actual de `Tablero.jsx` y `Acciones.jsx` para que las sugerencias se ajustaran a la estructura existente.

Las respuestas de la IA se usaron como apoyo para comprender conceptos, evaluar alternativas de implementación y obtener ejemplos de código, que luego se revisaron, adaptaron e integraron al proyecto.

### Prompts y ajustes del estudiante sobre la salida

#### Prompt 1 (Capa de servicios con variable de entorno):

"Te estoy proporcionando un archivo ZIP que contiene todos los archivos y recursos necesarios para analizar mi proyecto y desarrollar las tareas de la tercera entrega [...] A partir de esto quiero que me digas como podría Crear capa services con fetch/axios y URL base por variable de entorno en el repositorio del frontend"

**Ajustes del estudiante sobre la salida:** "Se utilizó la propuesta de separar las solicitudes HTTP en una capa de servicios con `fetch` y una URL base configurada mediante una variable de entorno de Vite. La estructura sugerida se adaptó a la organización del repositorio, y no se incorporó Axios, ya que `fetch` cumplía con lo exigido en la pauta."

#### Prompt 2 (Registro e inicio de sesión con la API):

"como puedo conectar el registro e inicio de sesion a una api en el front?"

**Ajustes del estudiante sobre la salida:** "La IA propuso reemplazar la validación de credenciales mediante usuarios simulados por solicitudes al backend, utilizando los endpoints de registro e inicio de sesión. A partir de esta propuesta, adapté Login.jsx, LoginForm.jsx y RegisterForm.jsx para utilizar las funciones de la capa de servicios, ajusté los nombres de los campos enviados a los que espera el backend y mantuve las validaciones necesarias de los formularios. También incorporé el envío del código de administrador al servidor cuando se registra una cuenta con ese rol, dejando su validación bajo la responsabilidad del backend."

#### Prompt 3 (Sesión activa):

"como puedo mantener la sesion activa en el frontend?" y "y se puede manejar todo desde App.jsx ?"

**Ajustes del estudiante sobre la salida:** "La IA explicó la diferencia entre persistir el estado visual de la sesión y autenticar realmente ante el servidor, y propuso guardar al usuario en `localStorage` y centralizar el manejo en `App.jsx`. Se adaptó esta idea a la estructura del proyecto, procurando modificar `App.jsx` solo en lo necesario."

#### Prompt 4 (Listado de partidas):

"como podría listar las partidas disponibles desde la api?"

**Ajustes del estudiante sobre la salida:** "Se utilizó el patrón de servicio, estados de carga y error y renderizado del listado para reemplazar las partidas simuladas por las obtenidas desde la API. Los nombres de los campos y los estados de las partidas se ajustaron a la respuesta real del backend."

#### Prompt 5 (Crear partida y unirse):

"Como puedo hacer que desde el interfaz se pueda crear una partida y unirse a ella, desde el frontend?"

**Ajustes del estudiante sobre la salida:** "Se conectaron los botones de creación y unión a una partida con las funciones del servicio de partidas. Se adaptaron los identificadores del usuario y la navegación hacia el tablero a las rutas y datos que ya existían en el proyecto."

#### Prompt 6 (Botón de rendirse):

"como puedo manejar la situación para agregar la opción de un boton de rendirse al momento de mostrar las partidas en curso, en la lista de partidas?"

**Ajustes del estudiante sobre la salida:** "La IA propuso incorporar un botón para rendirse desde la interfaz, solicitar confirmación y enviar la petición al endpoint correspondiente del backend. A partir de esta propuesta, adapté la vista de partidas para incorporar la acción de rendirse y, posteriormente, agregué la opción de volver a una partida en curso. Con esto busqué diferenciar una salida accidental de la pantalla del juego de una rendición voluntaria, evitando que el jugador tuviera que finalizar la partida solo para recuperar el acceso."


#### Prompt 7 (Carga del tablero):

"cual es la mejor forma de cargar el tablero desde la api en frontend?"

**Ajustes del estudiante sobre la salida:** "La IA propuso consultar el estado oficial de la partida mediante la API, utilizando el identificador de la partida y el del usuario activo, y distribuir los datos entre los componentes correspondientes. A partir de esta propuesta, adapté Tablero.jsx para obtener el estado de la partida y la crónica desde el backend, y modifiqué Casillas.jsx, Casilla.jsx, Panel.jsx y Cronica.jsx para recibir y mostrar los datos obtenidos. De esta manera, reemplacé la dependencia de los datos simulados en estas vistas por información proveniente de la API y añadí el manejo de errores durante la carga."

#### Prompt 8 (Organización por archivos):

"como puedo hacer todos los cambios dejando cada información en su respectuvo archivo, es decir lo de panel en panel.jsx y lo mismo con los otros, tratando de cambiar lo minimo App.jsx ?"

**Ajustes del estudiante sobre la salida:** "La IA propuso mantener una separación de responsabilidades entre la capa de servicios, las páginas y los componentes, procurando limitar los cambios en App.jsx. A partir de esta propuesta, organicé las solicitudes HTTP en los servicios, mantuve en App.jsx el manejo de las rutas y la sesión, y adapté los componentes para que cada uno se encargara de presentar los datos que recibe. Asimismo, mantuve en Tablero.jsx la coordinación de la carga del estado de la partida, la crónica y las acciones del juego."

#### Prompt 9 (Acciones, compra de mejoras y cambio de turno):

"ahora como podría estructurar para conectar acciones, compra de mejoras y cambio de turno a la API ?" y luego "pero como podría implementarlo si actualmente mis archivo de Tablero.jsx tiene lo siguiente: [código de Tablero.jsx]"

**Ajustes del estudiante sobre la salida:** "La IA propuso que Tablero.jsx coordinara las operaciones, las ejecutara mediante funciones de servicio y volviera a consultar el estado de la partida después de cada una. A partir de esta propuesta, adapté Tablero.jsx y Acciones.jsx para conectar las acciones del juego con la API, incluyendo el movimiento de unidades, el reclutamiento, la compra y el equipamiento de mejoras, el cambio de turno y la rendición. También ajusté los datos enviados y las rutas utilizadas tomando como referencia los contratos disponibles en el backend, de modo que los cambios del tablero y del panel dependieran de las respuestas del servidor y no de simulaciones locales."

#### Prompt 10 (Estados de carga y error):

"y ahora como puedo agregar los estados de carga y de error en las vistas ?"

**Ajustes del estudiante sobre la salida:** "Se aplicó la recomendación de diferenciar la carga inicial de la partida, la actualización de datos y los errores de las acciones, de modo que un error al ejecutar una acción no reemplace el tablero ya cargado. Se agregaron mensajes de carga, error y estado vacío en las vistas correspondientes."

#### Prompt 11 (Estados en Acciones.jsx):

"y como podría incorporarlo en Acciones.jsx?" y luego "estaría bien organizar de esta forma Acciones.jsx: [código de Acciones.jsx]"

**Ajustes del estudiante sobre la salida:** "La IA revisó la estructura propuesta y sugirió mantener los estados `procesando` y `cargandoCatalogo` como propiedades independientes, y agregar propiedades para mostrar errores y mensajes de éxito de las acciones. Se conservó la estructura del componente y se incorporaron estas mejoras sin alterar el diseño existente."

### Aporte y análisis

Se diseñó la organización de los archivos del frontend, se conectaron el registro, el inicio de sesión, el listado y la gestión de partidas, el tablero y las acciones del juego con la API, y se incorporaron los estados de carga y error en las vistas. La IA se utilizó principalmente como herramienta de apoyo para comprender cómo estructurar la comunicación entre el frontend y el backend, evaluar alternativas de implementación y obtener ejemplos de código.

Además, se usó para revisar la organización de componentes ya desarrollados, como `Tablero.jsx` y `Acciones.jsx`, y para identificar mejoras en el manejo de errores y estados. En todos los casos, el código entregado fue revisado y modificado antes de incorporarlo al proyecto final. Se verificó que los endpoints, los nombres de los campos y las reglas del juego coincidieran con la implementación real del backend y con los requerimientos de la entrega.
