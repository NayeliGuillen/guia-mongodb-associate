/* lessons-m0-m1.js — Lesson 0 (about the exam) and Module 1 (overview and document model). */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  MDB.addLessons([
    {
      id: '0.1', module: 0, title: 'Cómo es el examen',
      source: 'Exam Guide: Exam Details y Scoring · Program Guide: Retake Policy y Test Taking Rules',
      objectives: [],
      summary: 'Formato, duración, tipos de pregunta, puntuación y reglas del examen.',
      content: `
<p>El examen <strong>MongoDB Associate Developer</strong> valida que sabes usar MongoDB como base de datos de una aplicación. No exige requisitos previos, pero la guía recomienda experiencia en programación y haber completado la formación de MongoDB (o experiencia equivalente).</p>
<table class="facts">
  <tr><th>Preguntas</th><td>53 (puede haber algunas extra sin puntuación, con fines estadísticos)</td></tr>
  <tr><th>Tipos</th><td><em>Multiple Choice</em> (una respuesta correcta) y <em>Multiple Response</em> (dos o tres correctas; la pregunta lo indica)</td></tr>
  <tr><th>Tiempo</th><td>75 minutos</td></tr>
  <tr><th>Precio</th><td>150 USD</td></tr>
  <tr><th>Modalidad</th><td>En línea, supervisado (ProctorU), en inglés</td></tr>
  <tr><th>Material de consulta</th><td>No permitido</td></tr>
</table>
<p><strong>Puntuación.</strong> Es aprobado/suspenso. MongoDB no publica el porcentaje mínimo: lo calcula con análisis estadístico para cada examen. Basta con superar el porcentaje <em>global</em>; no hace falta aprobar cada dominio. Cada pregunta puntuada vale un punto y el informe final muestra tu porcentaje por dominio.</p>
<p><strong>Pesos por dominio:</strong> CRUD 51 %, Drivers 18 %, Índices 17 %, Visión general y modelo de documentos 8 %, Modelado 4 %, Herramientas 2 %. La sección de Drivers se presenta en el lenguaje que eliges al registrarte (aquí, C#).</p>
<p><strong>Reglas (Program Guide).</strong> Debes estar solo en la sala, con el escritorio despejado, un único monitor, cámara y micrófono encendidos, navegador Chrome con la extensión Guardian y sin auriculares ni teléfono. Si suspendes, hay un periodo de espera de <strong>15 días</strong> antes de repetir. Las certificaciones no caducan.</p>
<p>Esta guía sigue el mismo reparto: el <a href="#/exam">simulacro</a> usa 53 preguntas en 75 minutos y elige las preguntas según el peso de cada dominio.</p>`,
      examples: [],
      exercises: [
        {
          id: '0.1-1', type: 'choice', prompt: '¿Cuántas preguntas puntuadas y cuánto tiempo tiene el examen?',
          options: [
            { text: '53 preguntas en 75 minutos', correct: true, why: 'Es lo que indica Exam Details.' },
            { text: '60 preguntas en 90 minutos', correct: false, why: 'No coincide con la guía oficial.' },
            { text: '53 preguntas en 90 minutos', correct: false, why: 'El número es correcto, pero el tiempo es de 75 minutos.' },
            { text: '75 preguntas en 53 minutos', correct: false, why: 'Las cifras están invertidas.' },
          ],
        },
        {
          id: '0.1-2', type: 'choice', prompt: 'En una pregunta de tipo Multiple Response, ¿cuántas respuestas correctas hay?',
          options: [
            { text: 'Exactamente una', correct: false, why: 'Eso describe Multiple Choice.' },
            { text: 'Dos o tres, y la pregunta lo indica', correct: true, why: 'La guía dice que tienen dos o tres respuestas correctas y que aparece un aviso para elegir varias.' },
            { text: 'Cualquier número, sin aviso', correct: false, why: 'Siempre hay un aviso que pide elegir varias respuestas.' },
            { text: 'Todas las opciones', correct: false, why: 'No es así.' },
          ],
        },
        {
          id: '0.1-3', type: 'choice', multi: true, prompt: '¿Qué afirmaciones sobre la puntuación son correctas? (elige 2)',
          options: [
            { text: 'Solo hay que superar el porcentaje global, no el de cada dominio.', correct: true, why: 'Correcto según la sección Scoring.' },
            { text: 'MongoDB publica el porcentaje mínimo para aprobar.', correct: false, why: 'No lo publica; se decide con análisis estadístico.' },
            { text: 'Las preguntas sin puntuación no afectan a la nota.', correct: true, why: 'Son preguntas de prueba y no se identifican.' },
            { text: 'Cada dominio tiene que aprobarse por separado.', correct: false, why: 'Basta con el porcentaje global.' },
          ],
        },
        {
          id: '0.1-4', type: 'fill', prompt: 'Completa: si suspendes, debes esperar ___ días antes de repetir el examen.',
          template: 'Periodo de espera: ___ días', answers: [['15', 'quince']], caseInsensitive: true,
          explain: 'La Retake Policy establece un periodo de "cooling off" de 15 días.',
        },
      ],
    },

    // ------------------------------------------------------------------ Module 1
    {
      id: '1.1', module: 1, title: 'Tipos de datos BSON',
      source: 'Exam Guide · Section 1, objetivo 1.1',
      objectives: ['1.1'],
      summary: 'Qué es BSON y qué tipos de valor admite un documento.',
      complements: ['Operador $type en consultas y agregación'],
      content: `
<p>MongoDB guarda los documentos en <strong>BSON</strong> (<em>Binary JSON</em>): una representación binaria de documentos tipo JSON que añade tipos que JSON no tiene (fechas, enteros de distintos tamaños, decimales exactos, ObjectId, binarios…).</p>
<table class="facts">
  <tr><th>Tipo BSON</th><th>Alias</th><th>Ejemplo en mongosh</th></tr>
  <tr><td>String (UTF-8)</td><td>string</td><td><code>'Coco'</code></td></tr>
  <tr><td>32-bit integer</td><td>int</td><td><code>1994</code>, <code>NumberInt(1994)</code></td></tr>
  <tr><td>64-bit integer</td><td>long</td><td><code>NumberLong('2900000')</code></td></tr>
  <tr><td>Double (64-bit, coma flotante)</td><td>double</td><td><code>8.8</code></td></tr>
  <tr><td>Decimal128 (decimal exacto)</td><td>decimal</td><td><code>NumberDecimal('9.99')</code></td></tr>
  <tr><td>Boolean</td><td>bool</td><td><code>true</code></td></tr>
  <tr><td>Date (milisegundos desde 1970, UTC)</td><td>date</td><td><code>ISODate('1994-10-14')</code></td></tr>
  <tr><td>ObjectId (12 bytes)</td><td>objectId</td><td><code>ObjectId('573a…')</code></td></tr>
  <tr><td>Array</td><td>array</td><td><code>['Drama', 'Crime']</code></td></tr>
  <tr><td>Embedded document (Object)</td><td>object</td><td><code>{ rating: 9.3, votes: 2900000 }</code></td></tr>
  <tr><td>Null</td><td>null</td><td><code>null</code></td></tr>
  <tr><td>Binary data, Regular Expression, Timestamp, MinKey/MaxKey</td><td>binData, regex, timestamp, minKey/maxKey</td><td><code>/^The/i</code></td></tr>
</table>
<p>Ideas clave para el examen:</p>
<ul>
  <li><strong>ObjectId</strong> ocupa 12 bytes: 4 de marca de tiempo, 5 aleatorios y 3 de contador. Es el valor por defecto de <code>_id</code>.</li>
  <li>Para dinero o valores que exigen exactitud decimal, usa <strong>Decimal128</strong>; el double puede introducir errores de redondeo.</li>
  <li><strong>Date</strong> se guarda en UTC; BSON no almacena la zona horaria.</li>
  <li>No son tipos BSON: <em>char</em>, <em>set</em>, <em>map</em>, <em>tuple</em> o <em>float</em> de 32 bits. El tipo <em>undefined</em> está obsoleto.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> El operador <code>$type</code> (en consultas y en agregación) permite comprobar el tipo BSON de un campo. No aparece en la guía del examen, pero ayuda a ver los tipos en la práctica.</div>`,
      examples: [
        {
          title: 'Ver el tipo BSON de cada campo de un documento',
          code: `db.movies.aggregate([
  { $match: { title: 'Casablanca' } },
  { $project: {
      _id: 0,
      id: { $type: '$_id' },
      title: { $type: '$title' },
      year: { $type: '$year' },
      released: { $type: '$released' },
      genres: { $type: '$genres' },
      imdb: { $type: '$imdb' },
      colorized: { $type: '$colorized' }
  } }
])`,
          run: true,
        },
        {
          title: 'Un documento que combina varios tipos',
          code: `db.movies.findOne({ title: 'Coco' }, { title: 1, year: 1, released: 1, genres: 1, imdb: 1 })`,
          run: true,
        },
        {
          title: 'Precio exacto con Decimal128 (en un cluster real)',
          code: `// Decimal128 keeps exact decimal values (no binary rounding)
db.tickets.insertOne({ movie: 'Coco', price: NumberDecimal('9.99') })`,
          result: `{ acknowledged: true, insertedId: ObjectId('...') }
// price se guarda como Decimal128('9.99')`,
        },
      ],
      exercises: [
        {
          id: '1.1-1', type: 'choice', multi: true, prompt: '¿Cuáles de estos son tipos de valor que BSON soporta? (elige 3)',
          options: [
            { text: 'Decimal128', correct: true, why: 'Decimal exacto de 128 bits, ideal para importes.' },
            { text: 'ObjectId', correct: true, why: 'Identificador de 12 bytes, tipo por defecto de _id.' },
            { text: 'Date', correct: true, why: 'Fecha en milisegundos desde la época Unix, en UTC.' },
            { text: 'Char', correct: false, why: 'BSON no tiene tipo carácter: un carácter es un String.' },
            { text: 'Set', correct: false, why: 'No existe un tipo conjunto; se usa un Array.' },
          ],
        },
        {
          id: '1.1-2', type: 'choice', prompt: 'Una aplicación de taquilla guarda el precio de cada entrada y necesita exactitud decimal. ¿Qué tipo BSON conviene?',
          options: [
            { text: 'Double', correct: false, why: 'Es coma flotante binaria: 0.1 + 0.2 no da exactamente 0.3.' },
            { text: 'Decimal128', correct: true, why: 'Representa decimales de forma exacta (hasta 34 dígitos).' },
            { text: 'String', correct: false, why: 'Funciona como texto, pero no permite operar ni comparar como número.' },
            { text: '32-bit integer', correct: false, why: 'No admite decimales (salvo que guardes céntimos, que no es lo que se pregunta).' },
          ],
        },
        {
          id: '1.1-3', type: 'fill', prompt: 'Completa: un ObjectId ocupa ___ bytes y sus 4 primeros bytes son una ___.',
          template: 'ObjectId = ___ bytes; los 4 primeros bytes son una ___ (en inglés: timestamp)',
          answers: [['12', 'doce'], ['marca de tiempo', 'timestamp', 'fecha', 'marca temporal']],
          caseInsensitive: true,
          explain: 'ObjectId: 4 bytes de timestamp + 5 bytes aleatorios + 3 bytes de contador = 12 bytes.',
        },
        {
          id: '1.1-4', type: 'query',
          prompt: '<span class="tag-complement">Complemento</span> Usa <code>$type</code> para encontrar los documentos de <code>movies</code> cuyo campo <code>colorized</code> sea booleano. Devuelve solo el título, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ colorized: { $type: 'bool' } }, { title: 1, _id: 0 })`,
          mustInclude: ['$type'],
          explain: 'Solo Casablanca tiene el campo colorized; $type: "bool" (o 8) comprueba el tipo booleano.',
        },
      ],
    },
    {
      id: '1.2', module: 1, title: 'Esquema flexible: documentos de distinta forma',
      source: 'Exam Guide · Section 1, objetivo 1.2',
      objectives: ['1.2'],
      summary: 'Qué documentos pueden convivir en una misma colección.',
      complements: ['Operador $exists', 'Límite de 16 MB por documento', 'Validación de esquema ($jsonSchema)'],
      content: `
<p>MongoDB tiene un <strong>esquema flexible</strong>: los documentos de una misma colección no necesitan los mismos campos ni los mismos tipos. En <code>movies</code> conviven películas con <code>rated</code> y sin él (Metropolis), series con <code>seasons</code> y <code>episodes</code>, y un documento sin <code>imdb</code> (Project Hail Mary).</p>
<p>Por defecto, la única condición para que un documento entre en una colección es su <code>_id</code>:</p>
<ul>
  <li>Todo documento tiene <code>_id</code>. Si no lo das, el driver o el servidor añade un <strong>ObjectId</strong>.</li>
  <li><code>_id</code> es <strong>único</strong> en la colección (índice único obligatorio). Dos documentos con el mismo <code>_id</code> no pueden coexistir: el segundo insert falla con <code>E11000 duplicate key error</code>.</li>
  <li><code>_id</code> puede ser de cualquier tipo BSON salvo array (tampoco regex ni undefined): un número, un texto o un subdocumento son válidos.</li>
  <li>Un mismo campo puede tener tipos distintos en documentos distintos (por ejemplo, <code>year: 1994</code> y <code>year: '1994'</code>), aunque no es buena práctica.</li>
</ul>
<p>Pregunta típica del examen: te muestran tres documentos con forma diferente. Si sus <code>_id</code> son distintos (o no lo indican), <strong>los tres pueden coexistir</strong>.</p>
<div class="complement"><strong>Complemento.</strong> Un documento BSON no puede superar <strong>16 MB</strong>. Puedes restringir la forma de los documentos con <em>schema validation</em> (<code>$jsonSchema</code> al crear la colección); sin validación, cualquier forma es válida. El operador <code>$exists</code> encuentra documentos que tienen (o no) un campo.</div>`,
      examples: [
        {
          title: 'Documentos sin el campo rated',
          code: `db.movies.find({ rated: { $exists: false } }, { title: 1, year: 1, _id: 0 })`,
          run: true,
        },
        {
          title: 'Series y películas en la misma colección',
          code: `db.movies.find({ type: 'series' }, { title: 1, seasons: 1, episodes: 1, _id: 0 })`,
          run: true,
        },
        {
          title: 'Insertar un documento con otra forma: funciona',
          code: `db.movies.insertOne({ title: 'Short Film', duration: '12 min', tags: ['indie'] })`,
          run: true,
        },
        {
          title: 'Dos documentos con el mismo _id: no pueden coexistir',
          code: `db.movies.insertOne({ _id: ObjectId('573a1390f29313caabcd0001'), title: 'Copy' })`,
          run: true, expectError: true,
        },
      ],
      exercises: [
        {
          id: '1.2-1', type: 'choice', prompt: '¿Cuáles de estos documentos pueden guardarse en la misma colección <code>movies</code> (sin validación de esquema)?',
          code: `A: { _id: 1, title: 'Up', year: 2009 }
B: { _id: 2, title: 'Roma', languages: ['Spanish', 'Mixtec'] }
C: { _id: 3, name: 'Planet Earth', episodes: 11, type: 'series' }`,
          options: [
            { text: 'Solo A y B, porque comparten el campo title', correct: false, why: 'No hace falta compartir campos.' },
            { text: 'A, B y C', correct: true, why: 'Tienen _id distintos y MongoDB no exige una forma común.' },
            { text: 'Ninguno: todos deben tener los mismos campos', correct: false, why: 'El esquema es flexible.' },
            { text: 'Solo C, porque es el único que tiene type', correct: false, why: 'type no es obligatorio.' },
          ],
        },
        {
          id: '1.2-2', type: 'choice', prompt: '¿Qué par de documentos NO puede coexistir en una colección?',
          options: [
            { text: "{ _id: 'a1', year: 1994 } y { _id: 'a2', year: '1994' }", correct: false, why: 'El tipo de year puede variar; los _id son distintos.' },
            { text: "{ _id: 7, title: 'Up' } y { _id: 7, name: 'Cats' }", correct: true, why: 'Comparten _id: el segundo insert falla con E11000 duplicate key.' },
            { text: "{ title: 'Up' } y { title: 'Up' }", correct: false, why: 'Sin _id explícito, cada uno recibe un ObjectId distinto.' },
            { text: "{ _id: { a: 1 }, x: 1 } y { _id: { a: 2 }, x: 1 }", correct: false, why: 'Un subdocumento es un _id válido y aquí son distintos.' },
          ],
        },
        {
          id: '1.2-3', type: 'query',
          prompt: '<span class="tag-complement">Complemento</span> Encuentra los documentos que tienen el campo <code>seasons</code>. Devuelve <code>title</code> y <code>seasons</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, seasons: 1, _id: 0 })`,
          solution: `db.movies.find({ seasons: { $exists: true } }, { title: 1, seasons: 1, _id: 0 })`,
          explain: 'Solo Breaking Bad tiene seasons. { seasons: { $ne: null } } también funcionaría.',
        },
        {
          id: '1.2-4', type: 'query',
          prompt: 'Inserta en <code>movies</code> este documento, aunque su forma sea distinta a la del resto: <code>{ title: "Short Film", duration: "12 min", tags: ["indie"] }</code>.',
          starter: `db.movies.insertOne({  })`,
          solution: `db.movies.insertOne({ title: 'Short Film', duration: '12 min', tags: ['indie'] })`,
          explain: 'El insert funciona: MongoDB añade un _id (ObjectId) y acepta campos que los demás documentos no tienen.',
        },
        {
          id: '1.2-5', type: 'practice',
          prompt: 'Comprueba en mongosh que documentos de distinta forma conviven y que el _id duplicado falla.',
          load: 'guide',
          steps: [
            'Conéctate a tu cluster con mongosh y carga el dataset de la guía (ver bloque "Carga de datos").',
            'Ejecuta <code>use mdb_guide</code>.',
            'Inserta un documento con forma nueva: <code>db.movies.insertOne({ title: "Short Film", duration: "12 min" })</code>.',
            'Intenta insertar un documento con el _id de The Shawshank Redemption.',
          ],
          solution: `db.movies.insertOne({ title: 'Short Film', duration: '12 min' })
db.movies.insertOne({ _id: ObjectId('573a1390f29313caabcd0001'), title: 'Copy' })`,
          expected: `{ acknowledged: true, insertedId: ObjectId('...') }
MongoServerError: E11000 duplicate key error collection: mdb_guide.movies index: _id_ dup key: { _id: ObjectId('573a1390f29313caabcd0001') }`,
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
