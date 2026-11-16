# Uso de Inteligencia Artificial

## Caso de uso DRIPxlr8

### Conversaciones utilizadas

- [Conversación 1: organización de los modelos del proyecto](https://chatgpt.com/share/6ade7811-6810-83e8-833a-60762e2d3e0f)
- [Conversación 2: propuesta inicial de seeder para partidas de ejemplo](https://chatgpt.com/share/6ade77dc-fb60-83e8-abbb-742935f816ea)

### Alcance y contexto

Se utilizó ChatGPT como apoyo en dos tareas del backend del proyecto. La primera fue organizar la información de los modelos a partir de los archivos del proyecto y la segunda generar una propuesta inicial de un seeder de Sequelize para crear dos partidas de ejemplo. 

En el primer caso, la respuesta se utilizó como guía de consulta, mientras que la implementación de los modelos y las migraciones fueron realizadas de forma manual. En el segundo caso, la propuesta del seeder requirió modificaciones para ajustarse a la lógica y estructura del proyecto, por lo que no se incorporó directamente. Durante el desarrollo también se consultaron materiales del curso y documentación técnica de JavaScript, Node.js y Sequelize para resolver dudas y contrastar conceptos.

### Prompts y ajustes del estudiante sobre la salida

#### Prompt 1 (Organización de los modelos)

"A partir de los archivos adjuntos, identifica los modelos del proyecto y organiza la información de cada uno en tablas simples que sirvan como guía para implementar posteriormente el backend.

Para cada modelo, incluye sus atributos y una descripción breve de qué representa cada uno, indicando si es obligatorio, si debe ser único, qué valores puede tener y qué reglas importantes debe cumplir, únicamente cuando esa información esté definida en los documentos.

Incluye al final un apartado breve que explique cómo se relacionan los modelos entre sí, indicando qué información conecta a cada uno y las claves involucradas, de forma sencilla y fácil de entender.

Limítate exclusivamente a la información de los archivos. No agregues supuestos, recomendaciones, código ni explicaciones adicionales. Evita terminología técnica innecesaria y no utilices conceptos de asociaciones de frameworks ni nombres de métodos. Presenta la información de forma clara, directa y resumida, priorizando que sea fácil de consultar mientras se implementan los modelos y las migraciones."

**Ajustes del estudiante sobre la salida:** La respuesta se utilizó como guía para organizar y consultar la información de los modelos a partir de los archivos del proyecto. El código de los modelos no se generó a partir de la respuesta de la IA, se implementó y revisó manualmente los modelos y las migraciones, verificando que los atributos, las restricciones y las relaciones correspondieran a la documentación y a la lógica del proyecto.

#### Prompt 2. Seeder de partidas de ejemplo

"Escribe un seeder de Sequelize para crear dos partidas de ejemplo, una en espera creada por Arkan y otra en progreso entre demo1 y demo2, usando los nombres exactos de tablas y columnas del documento del proyecto.

Quiero que el código sea limpio y siga una estructura clara. Ejecuta todo dentro de una sola transacción y haz una única consulta inicial para obtener los usuarios. Usa `.find()` para obtener los IDs de Arkan, demo1 y demo2, y lanza un error si falta alguno.

Crea la partida en espera con Arkan como único jugador y su oro correspondiente, y la partida en progreso con demo1 y demo2 y el oro de ambos.

Para la partida en progreso, inserta las 8 unidades iniciales una por una y guarda sus IDs en un objeto que relacione cada unidad con sus coordenadas. Después, recorre el tablero con dos bucles `for` para construir las 64 casillas, incluyendo las cuatro minas centrales y asignando las unidades según sus coordenadas. Inserta todas las casillas juntas, sin hacer actualizaciones posteriores.

Agrega también una mejora `espada_acero` para demo1. Para revertir los datos, elimina las dos partidas de ejemplo en una sola operación, asumiendo que la base de datos tiene configurado el borrado en cascada.

No inventes campos ni modifiques el esquema. Revisa los modelos y el documento del proyecto antes de escribir el código. Entrégame solo el archivo completo del seeder, con comentarios breves y directos."

**Ajustes del estudiante sobre la salida:** La propuesta se utilizó como estructura inicial, pero no se ajustaba por completo a la lógica definida en los archivos del proyecto y contenía partes redundantes. Se revisó y modificó la implementación para adaptarla a los modelos y a las reglas existentes, especialmente en la creación de las partidas, la inserción de las unidades, la construcción del tablero y la asignación de las casillas.

### Aporte y análisis

ChatGPT ayudó a organizar la información de los modelos y proporcionó una estructura inicial para el seeder de partidas de ejemplo. Su aporte se limitó a esas dos tareas. La implementación y revisión de los modelos, las migraciones y los seeders se hicieron de forma manual, realizando los ajustes necesarios para que el código respetara los archivos y la lógica del proyecto.

La propuesta del seeder requirió modificaciones porque algunas partes no correspondían completamente a la lógica del proyecto y otras resultaban redundantes. Por ese motivo, se revisó y adaptó antes de utilizarla. Como apoyo adicional, se consultaron los materiales del curso y la documentación técnica de JavaScript, Node.js y Sequelize para comprobar conceptos y resolver dudas durante la implementación.

### Referencias utilizadas

#### Material del curso

- Video de YouTube proporcionado como material del curso: https://www.youtube.com/watch?v=_Y2Ubo_7YMM
- Video de YouTube proporcionado como material del curso: https://www.youtube.com/watch?v=bZ__u-G-uqQ
- Video de YouTube proporcionado como material del curso: https://www.youtube.com/watch?v=VivD89_ys3I

#### Documentación técnica consultada durante el desarrollo

- LenguajeJS. *CommonJS vs ESM*. https://lenguajejs.com/nodejs/fundamentos/commonjs-vs-esm/
- Sequelize. *CLI*. https://sequelize.org/docs/v7/cli/
- Sequelize. *Migrations*. https://sequelize.org/docs/v6/other-topics/migrations/
- Sequelize. *Data Types*. https://sequelize.org/docs/v7/models/data-types/
- Sequelize. *Associations*. https://sequelize.org/docs/v6/core-concepts/assocs/
- Sequelize. *Raw Queries*. https://sequelize.org/docs/v6/core-concepts/raw-queries/
- Sequelize. *Advanced Many-to-Many Associations*. https://sequelize.org/docs/v6/advanced-association-concepts/advanced-many-to-many/
- Sequelize. *Validations and Constraints*. https://sequelize.org/docs/v6/core-concepts/validations-and-constraints/
- Sequelize. *Transactions*. https://sequelize.org/docs/v6/other-topics/transactions/
- Aditya, Dev. *Understanding QueryInterface in Sequelize: A Developer's Guide*. Medium. https://dev-aditya.medium.com/understanding-queryinterface-in-sequelize-a-developers-guide-5ebe14e40249
