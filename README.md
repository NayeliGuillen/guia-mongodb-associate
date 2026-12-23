# Guía de estudio interactiva: MongoDB Associate Developer (C#)

Guía en HTML, CSS y JavaScript (sin frameworks ni dependencias) que cubre el temario oficial del examen **MongoDB Associate Developer**. Trae ejemplos ejecutables, ejercicios que se corrigen al instante y un simulacro con el reparto real de preguntas.

Fuentes: *MongoDB Associate Developer Exam Guide* (sección *Exam Study Guide*) y *MongoDB Certification Program Guide 2026*. Cada lección cita la sección de la que sale. Lo que no está en esas guías aparece marcado como **Complemento**.

## Cómo abrir la guía

1. Abre `index.html` con doble clic. Funciona con `file://`, sin servidor ni conexión a internet.
2. El progreso y el tema claro u oscuro se guardan en el `localStorage` del navegador. Para empezar de cero, pulsa **Reiniciar progreso** en el menú lateral o en la página de inicio.

Navegadores probados: Chrome (escritorio y vista móvil). Cualquier navegador moderno debería funcionar.

## Qué incluye

| Sección | Ruta | Descripción |
|---|---|---|
| Lecciones | `#/lesson/<id>` | 38 lecciones: la 0 (cómo es el examen) y una o más por cada objetivo de los 6 dominios. |
| Simulacro | `#/exam` | 53 preguntas en 75 minutos (o 20 en 28). Las preguntas se eligen al azar según el peso de cada dominio: 4, 27, 9, 2, 1 y 10. Al final muestra la nota por dominio y el repaso de los fallos. |
| Tarjetas de repaso | `#/cards` | Preguntas del banco en formato de tarjeta: piensas la respuesta, le das la vuelta (clic o barra espaciadora) y marcas las que ya dominas. Se pueden filtrar por dominio. |
| Consola | `#/console` | Ejecuta comandos de mongosh sobre el dataset simulado. |
| Dataset | `#/dataset` | Esquema y documentos del dataset, y descarga del script de carga para mongosh. |
| Complementos | `#/complements` | Lista de los temas que no están en la guía oficial. |
| Pruebas | `#/tests` | Ejecuta `js/tests.js` en el navegador. |

Cada lección tiene una explicación breve, de 2 a 4 ejemplos con su resultado y de 3 a 5 ejercicios de estos tipos:

- **Opción múltiple** (`choice`): se corrige al instante y explica por qué cada opción es correcta o incorrecta.
- **Completar código** (`fill`).
- **Escribe la consulta** (`query`): tu comando de mongosh se ejecuta sobre el dataset simulado y se compara con la solución. Se comparan los documentos devueltos o, si el comando escribe, el estado final de la colección. Tiene pistas progresivas: método, operadores y estructura de la solución.
- **Práctica** (`practice`): pasos para Atlas, mongosh o una aplicación C#, con el comando de carga de datos, la solución y el resultado esperado.

Al resolver ejercicios aparecen avisos de ánimo; al completar una lección hay confeti y un acceso directo a la siguiente. La página de inicio muestra el progreso global y un botón para continuar donde lo dejaste.

## Guardar el progreso en Firebase (opcional)

Por defecto el progreso se guarda solo en el `localStorage` del navegador. Si configuras Firebase, aparece el botón 👤 en la barra superior para **iniciar sesión con Google**. Con la sesión iniciada, los ejercicios completados, las tarjetas dominadas, los simulacros y la última lección se guardan en Firestore, en el documento `users/{uid}`, y se sincronizan entre dispositivos.

Cómo funciona:

- El progreso local se mantiene: la guía sigue funcionando sin conexión, y la sincronización se pone al día al volver.
- Al iniciar sesión se combinan los datos del dispositivo y los de la nube; no se pierde lo hecho en ninguno de los dos.
- Si pulsas **Reiniciar progreso** con la sesión iniciada, el reinicio se aplica también en los demás dispositivos.
- El SDK de Firebase se descarga desde el CDN de Google solo si hay configuración. Con `file://` no hay sincronización (Firebase Authentication necesita `http` o `https`): usa la versión publicada.

Pasos para activarlo:

1. En https://console.firebase.google.com crea un proyecto (Google Analytics no hace falta).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable**, y guarda.
3. En **Authentication → Settings → Authorized domains**, añade el dominio donde está publicada la guía, por ejemplo `nayeliguillen.github.io`.
4. **Build → Firestore Database → Create database**, en modo producción y en la región que prefieras.
5. En **Firestore → Rules**, pega el contenido de `firestore.rules` y pulsa **Publish**. Estas reglas permiten que cada persona lea y escriba solo su propio documento.
6. En **Project settings → General → Your apps**, crea una app **Web** (`</>`) y copia el objeto `firebaseConfig`.
7. Pégalo en `js/firebase-config.js`, sustituyendo `MDB.firebaseConfig = null;`.

Los valores de `firebaseConfig` identifican el proyecto y no son secretos: la seguridad la dan Firebase Authentication y las reglas de Firestore.

## Estructura

```
index.html            Página única: carga todos los scripts
manifest.webmanifest  Nombre e íconos para instalar la guía en la pantalla de inicio
img/                  Ícono de la guía (SVG) y sus versiones PNG para pestaña, iPhone y Android
css/styles.css        Estilos, tema claro y oscuro, diseño responsive
js/bson.js            ObjectId, orden de tipos BSON, igualdad, clonado, impresión estilo mongosh
js/parser.js          Parser de JSON flexible y de comandos mongosh (sin eval ni new Function)
js/engine.js          Evaluador: consultas, proyección, sort/skip/limit, escrituras, upsert,
                      findAndModify, índices, explain simplificado y etapas de agregación
js/exam.js            Simulacro de examen
js/app.js             Interfaz: rutas, menú lateral y buscador, lecciones, ejercicios, progreso
js/sync.js            Sincronización opcional del progreso con Firebase (Auth + Firestore)
js/firebase-config.js Configuración de Firebase (null = solo localStorage)
firestore.rules       Reglas de seguridad de Firestore para el progreso
js/tests.js           Pruebas (navegador: #/tests · Node: node js/tests.js)
data/modules.js       Dominios, pesos y objetivos del examen
data/dataset.js       Dataset compartido: movies (40) y comments (30), inspirado en sample_mflix
data/lessons-*.js     Lecciones por módulo
data/questions.js     Banco de preguntas del simulacro
data/mongosh-load.js  Script para cargar el dataset en un MongoDB real (no lo carga el navegador)
```

Los datos están en archivos `.js` y no en `.json`. Así se cargan con `<script>` y la guía funciona con `file://`, sin `fetch()`.

## El dataset

La base de datos `mdb_guide` tiene dos colecciones:

- `movies`: 38 películas y 2 series. Campos: `title`, `year`, `runtime`, `released`, `rated`, `genres`, `directors`, `cast`, `languages`, `countries`, `type`, `imdb`, `awards`, `reviews` y `num_mflix_comments`. Algunos documentos tienen campos de más o de menos, para practicar el esquema flexible.
- `comments`: comentarios que referencian a `movies` mediante `movie_id`. Uno apunta a una película que no existe, para ver el comportamiento de `$lookup`.

Las valoraciones, votos y premios son aproximados. El campo `reviews` (array de subdocumentos) no existe en `sample_mflix`: se añadió para practicar `$elemMatch`.

Para cargarlo en Atlas o en un servidor local:

```
mongosh "<tu cadena de conexión>" --file data/mongosh-load.js
```

El script también se descarga desde la página **Dataset** o desde cualquier ejercicio práctico.

## El evaluador

`js/engine.js` simula MongoDB en memoria. Analiza tus comandos con un parser propio que acepta claves sin comillas, comillas simples, comas finales, comentarios, `ObjectId()`, `ISODate()` y regex. Nunca usa `eval()`.

Soporta:

- **Consultas:** `$eq $ne $gt $gte $lt $lte $in $nin $and $or $nor $not $exists $type $size $all $elemMatch $regex $expr`, con la semántica de arrays y dot notation de MongoDB.
- **Proyecciones:** inclusión, exclusión, `_id`, `$slice` y `$elemMatch`. Da los mismos errores que MongoDB al mezclar inclusión y exclusión.
- **Cursores:** `sort`, `skip`, `limit`, `toArray`, `count`, `next` y `explain` simplificado.
- **CRUD:** `insertOne/Many`, `updateOne/Many`, `replaceOne`, `deleteOne/Many`, `findOneAndUpdate/Replace/Delete`, `findAndModify`, `countDocuments`, `estimatedDocumentCount` y `distinct`, con `upsert`. Operadores de actualización: `$set $unset $inc $mul $min $max $rename $push $addToSet $pull $pullAll $pop $currentDate $setOnInsert`.
- **Agregación:** `$match $group $project $set/$addFields $unset $sort $limit $skip $count $unwind $lookup $out $replaceRoot $replaceWith $sortByCount $facet`, con los acumuladores y expresiones más comunes.
- **Índices:** `createIndex`, `getIndexes`, `dropIndex(es)`, `hideIndex`, `createSearchIndex` y `getSearchIndexes`.

No soporta `$search` ni `$searchMeta` (Atlas Search solo se ejecuta en Atlas), operadores posicionales en updates, transacciones ni `forEach`/`map` con funciones. En esos casos la guía avisa de que la operación no está soportada y muestra la solución. Un operador mal escrito (por ejemplo `$gtt`) da el mismo error que daría MongoDB.

## Pruebas

```
node js/tests.js
```

O abre `index.html#/tests` en el navegador. Las pruebas comprueban:

- Que cada objetivo del temario tiene su lección y sus ejercicios.
- La estructura de cada lección: de 2 a 4 ejemplos y de 3 a 5 ejercicios.
- Que el evaluador acepta la solución de cada ejercicio de consulta y rechaza el código inicial.
- Que el resultado de cada solución coincide con un **oráculo independiente**, escrito en JavaScript plano sobre el dataset (sin usar el evaluador).
- Que los ejemplos ejecutables funcionan y que los marcados como error fallan.
- Que las verificaciones de los ejercicios prácticos coinciden con su resultado esperado.
- La coherencia del banco de preguntas y que hay preguntas suficientes por dominio.
- La semántica clave del motor.
- En Node, además: que `index.html` carga todos los scripts y que `data/mongosh-load.js` está sincronizado con el dataset.

## Cómo añadir contenido

### Una lección

Añade un objeto en el archivo `data/lessons-*.js` de su módulo (o crea un archivo nuevo y añádelo a `index.html` y a `SCRIPT_FILES` en `js/tests.js`):

```js
MDB.addLessons([{
  id: '2.18',                       // unique id, also used in the URL
  module: 2,                        // module id from data/modules.js
  title: 'Título de la lección',
  source: 'Exam Guide · Section 2, objetivo 2.x',
  objectives: ['2.x'],              // objective ids from data/modules.js
  summary: 'Una línea para el buscador.',
  complements: ['Tema que no está en la guía oficial'],   // optional
  content: `<p>Explicación en HTML. <div class="complement"><strong>Complemento.</strong> ...</div></p>`,
  examples: [
    { title: 'Ejemplo ejecutable', code: `db.movies.find({ year: 1994 })`, run: true },
    { title: 'Ejemplo que debe fallar', code: `db.movies.find({}, { a: 1, b: 0 })`, run: true, expectError: true },
    { title: 'Ejemplo en C#', lang: 'csharp', code: `movies.Find(m => m.Year == 1994).ToList();`, result: 'Texto del resultado' },
  ],
  exercises: [ /* 3 to 5 exercises, see below */ ],
}]);
```

### Ejercicios

```js
// Multiple choice (multi: true when 2 or 3 options are correct)
{ id: '2.18-1', type: 'choice', prompt: '¿...?', code: 'optional snippet',
  options: [{ text: '...', correct: true, why: 'Por qué es correcta' }, { text: '...', correct: false, why: '...' }] }

// Fill in the code: one "___" per blank, one list of accepted answers per blank
{ id: '2.18-2', type: 'fill', prompt: '...', template: "db.movies.___({ title: 'Jaws' })",
  answers: [['findOne']], explain: '...', caseInsensitive: false }

// Write the query: compared with the solution on fresh copies of the dataset
{ id: '2.18-3', type: 'query', prompt: '...', starter: 'db.movies.find({  })',
  solution: "db.movies.find({ year: 1994 }, { title: 1, _id: 0 })",
  alternatives: [],          // other valid solutions (optional)
  setup: [],                 // commands executed before (optional), e.g. createIndex
  ordered: true,             // force ordered comparison (default: only when there is a sort)
  method: 'findOne',         // require a method (optional)
  mustInclude: ['$elemMatch'], // require an operator in the text (optional)
  explain: '...' }

// Practice in Atlas / mongosh / C#
{ id: '2.18-4', type: 'practice', prompt: '...', load: 'guide' /* or 'sample' or 'none' */,
  steps: ['Paso 1', 'Paso 2'], solution: '...', expected: '...', lang: 'csharp',
  runCheck: true,            // the solution runs in the evaluator (optional)
  verify: { command: 'db.movies.countDocuments({})', includes: ['40'] } } // optional
```

Al añadir un ejercicio `query`, añade también su oráculo en la función `oracles()` de `js/tests.js`: una función que calcula el resultado esperado con JavaScript plano. La prueba falla si falta el oráculo.

### Una pregunta del simulacro

Añádela en `data/questions.js`:

```js
{ id: 'q2-57', module: 2, objective: '2.20', multi: false,
  prompt: '¿...?', code: 'optional snippet',
  options: [{ text: '...', correct: true, why: '...' }, { text: '...', correct: false, why: '...' }] }
```

Además del banco, el simulacro usa como preguntas los ejercicios de opción múltiple de todas las lecciones.

## Temas marcados como Complemento

- 1.1: operador `$type`.
- 1.2: `$exists`, límite de 16 MB por documento, validación de esquema.
- 2.1: opción `ordered` de `insertMany`.
- 2.3: `$nin`.
- 2.4: `$all` y `$size`.
- 2.7: `$inc`, `$push`, `$unset`.
- 2.8: `$setOnInsert`.
- 2.9: `findOneAndDelete` y `findOneAndReplace`.
- 2.10: `drop()` frente a `deleteMany({})`.
- 2.11: `skip()`.
- 2.12: `$slice`.
- 2.14: `compound`, `fuzzy`, `searchScore`.
- 2.15: `$sort`, `$limit`, `$project`, `$set`, `$unwind`, `$count`.
- 2.16: `$lookup` con pipeline.
- 2.17: `$merge`.
- 3.1: regla ESR.
- 3.5: `hideIndex()`.
- 5.1: Compass y mongosh.
- 6.1: convenciones de nombres.
- 6.3: singleton en ASP.NET Core.
- 6.8: `EmptyPipelineDefinition`.
- 6.9: LINQ con `AsQueryable()`.
- El `explain()` del evaluador.
