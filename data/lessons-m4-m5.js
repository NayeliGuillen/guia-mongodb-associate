/* lessons-m4-m5.js — Module 4 (Data modeling) and Module 5 (Tools). */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  MDB.addLessons([
    {
      id: '4.1', module: 4, title: 'Embeber o referenciar',
      source: 'Exam Guide · Section 4, objetivo 4.1',
      objectives: ['4.1'],
      summary: 'Padre, dos colecciones hijas y el usuario: qué embeber y qué enlazar.',
      content: `
<p>Principio de modelado de MongoDB: <strong>los datos que se leen juntos se guardan juntos</strong>. El modelo se diseña a partir de las consultas de la aplicación.</p>
<table class="facts">
  <tr><th>Embeber (subdocumento o array dentro del padre)</th><th>Referenciar (guardar el <code>_id</code> en otra colección)</th></tr>
  <tr><td>Relación 1:1 o 1:pocos</td><td>Relación 1:muchos con crecimiento sin límite, o muchos:muchos</td></tr>
  <tr><td>El hijo se lee casi siempre con el padre</td><td>El hijo se consulta por separado o lo comparten varios padres</td></tr>
  <tr><td>El hijo no tiene sentido fuera del padre</td><td>El hijo es una entidad propia (usuarios, productos…)</td></tr>
  <tr><td>Una sola lectura; actualización atómica del documento</td><td>Documentos pequeños; sin duplicar datos que cambian</td></tr>
</table>
<p><strong>En el dataset de la guía:</strong></p>
<ul>
  <li><code>movies</code> es el padre.</li>
  <li><code>reviews</code> está <strong>embebido</strong>: son pocas por película y se muestran siempre con ella.</li>
  <li><code>comments</code> está <strong>referenciado</strong> (<code>comments.movie_id</code> → <code>movies._id</code>): pueden ser miles por película y crecer sin límite.</li>
  <li>El <strong>usuario</strong> es una entidad independiente que escribe en muchas películas: va en su propia colección y se referencia (aquí cada comentario copia <code>name</code> y <code>email</code>, una duplicación aceptable si esos datos casi no cambian).</li>
</ul>
<p>Leer datos referenciados exige una segunda consulta o un <code>$lookup</code>.</p>`,
      examples: [
        { title: 'Datos embebidos: una sola consulta', code: `db.movies.findOne({ title: 'Coco' }, { title: 1, reviews: 1, _id: 0 })`, run: true },
        { title: 'Datos referenciados: consulta por movie_id', code: `db.comments.find({ movie_id: ObjectId('573a1390f29313caabcd0017') }, { name: 1, text: 1, _id: 0 })`, run: true },
        {
          title: 'O bien un $lookup',
          code: `db.movies.aggregate([
  { $match: { title: 'Coco' } },
  { $lookup: { from: 'comments', localField: '_id', foreignField: 'movie_id', as: 'comments' } },
  { $project: { title: 1, n: { $size: '$comments' }, _id: 0 } }
])`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '4.1-1', type: 'choice', prompt: 'Una app de cine tiene <strong>películas</strong> (padre), sus <strong>3 a 5 reseñas destacadas</strong>, que se muestran siempre con la película, sus <strong>comentarios</strong> (pueden ser miles) y los <strong>usuarios</strong> que escriben. ¿Qué modelo es el adecuado?',
          options: [
            { text: 'Embeber reseñas y comentarios en la película; embeber el usuario en cada comentario', correct: false, why: 'Los comentarios crecen sin límite y el usuario es una entidad propia.' },
            { text: 'Embeber las reseñas destacadas; referenciar comentarios (con movie_id) y usuarios (con user_id)', correct: true, why: 'Pocas y leídas juntas → embeber; muchas o independientes → referenciar.' },
            { text: 'Referenciarlo todo, cada entidad en su colección', correct: false, why: 'Las reseñas destacadas se leen siempre con la película: separarlas obliga a un $lookup innecesario.' },
            { text: 'Una colección por película con todos sus datos', correct: false, why: 'Una colección por entidad es un antipatrón (demasiadas colecciones).' },
          ],
        },
        {
          id: '4.1-2', type: 'choice', prompt: 'Cada usuario tiene como máximo 2 direcciones de envío, que se muestran siempre en su perfil. ¿Cómo se modelan?',
          options: [
            { text: 'Embebidas en el documento del usuario', correct: true, why: 'Relación 1:pocos, leída siempre con el padre.' },
            { text: 'En una colección addresses con user_id', correct: false, why: 'Obligaría a otra consulta para algo que se lee siempre junto.' },
            { text: 'Una colección por cada usuario', correct: false, why: 'Es un antipatrón.' },
            { text: 'En un campo de texto con las dos direcciones concatenadas', correct: false, why: 'Pierdes la estructura para consultar.' },
          ],
        },
        {
          id: '4.1-3', type: 'query', prompt: 'Los comentarios están referenciados. Obtén los comentarios de Coco (su <code>_id</code> es <code>ObjectId("573a1390f29313caabcd0017")</code>), devolviendo solo <code>name</code> y <code>text</code>, sin <code>_id</code>.',
          starter: `db.comments.find({  }, { name: 1, text: 1, _id: 0 })`,
          solution: `db.comments.find({ movie_id: ObjectId('573a1390f29313caabcd0017') }, { name: 1, text: 1, _id: 0 })`,
        },
        {
          id: '4.1-4', type: 'choice', prompt: '¿Cuál es el principio general de modelado de MongoDB?',
          options: [
            { text: 'Normalizar siempre, como en una base de datos relacional', correct: false, why: 'MongoDB favorece agrupar lo que se lee junto.' },
            { text: 'Los datos que se leen juntos se guardan juntos', correct: true, why: 'El modelo parte de los patrones de acceso de la aplicación.' },
            { text: 'Un documento por cada campo', correct: false, why: 'No tiene sentido.' },
            { text: 'Embeber siempre todo en un único documento', correct: false, why: 'Lleva a documentos enormes y arrays sin límite.' },
          ],
        },
      ],
    },
    {
      id: '4.2', module: 4, title: 'Antipatrones de modelado',
      source: 'Exam Guide · Section 4, objetivo 4.2',
      objectives: ['4.2'],
      summary: 'Los diseños que MongoDB considera antipatrones.',
      content: `
<p>Antipatrones de esquema que conviene reconocer:</p>
<ul>
  <li><strong>Arrays sin límite (massive / unbounded arrays)</strong>: un array que crece indefinidamente (todos los comentarios dentro de la película). Infla el documento, puede acercarse al límite de 16 MB y vuelve lentos los índices multikey.</li>
  <li><strong>Documentos inflados (bloated documents)</strong>: guardar en un documento muchos datos que casi nunca se leen junto con el resto; ocupan memoria en cada lectura.</li>
  <li><strong>Demasiadas colecciones</strong>: por ejemplo, una colección por usuario o por día. Cada colección e índice consume recursos.</li>
  <li><strong>Índices innecesarios</strong>: índices que ninguna consulta usa o que son redundantes (<code>{ a: 1 }</code> cuando ya existe <code>{ a: 1, b: 1 }</code>).</li>
  <li><strong>Separar datos que se leen juntos</strong>: obliga a hacer <code>$lookup</code> o varias consultas en cada lectura.</li>
  <li><strong>Consultas que no distinguen mayúsculas sin un índice adecuado</strong>: regex con <code>/i</code> sin un índice con <em>collation</em>.</li>
</ul>`,
      examples: [
        {
          title: 'Antipatrón: array sin límite',
          code: `// Anti-pattern: every comment embedded in the movie (unbounded growth)
{ _id: 1, title: 'Coco', comments: [ { name: 'Ana', text: '...' }, /* ... thousands ... */ ] }

// Better: comments in their own collection, referencing the movie
{ _id: ObjectId('...'), movie_id: 1, name: 'Ana', text: '...' }`,
          result: 'El documento de la película se mantiene pequeño y los comentarios se paginan con find({ movie_id: 1 }).sort({ date: -1 }).limit(20).',
        },
        {
          title: 'Antipatrón: una colección por usuario',
          code: `// Anti-pattern
db.comments_ana.insertOne({ ... })
db.comments_luis.insertOne({ ... })

// Better: one collection with a field (and an index on it)
db.comments.insertOne({ user: 'ana', ... })
db.comments.createIndex({ user: 1 })`,
          result: 'Una sola colección con un índice escala mejor que miles de colecciones pequeñas.',
        },
      ],
      exercises: [
        {
          id: '4.2-1', type: 'choice', multi: true, prompt: '¿Cuáles son antipatrones de modelado? (elige 2)',
          options: [
            { text: 'Guardar todos los comentarios de una película en un array dentro del documento de la película', correct: true, why: 'Array sin límite.' },
            { text: 'Crear una colección distinta para cada usuario', correct: true, why: 'Demasiadas colecciones.' },
            { text: 'Embeber las 2 direcciones de un usuario', correct: false, why: 'Es una relación 1:pocos leída junta.' },
            { text: 'Indexar los campos por los que filtran las consultas frecuentes', correct: false, why: 'Es una buena práctica.' },
          ],
        },
        {
          id: '4.2-2', type: 'choice', prompt: 'Un documento <code>products</code> guarda la descripción, el precio y 5 MB de histórico de precios que solo se usa en un informe mensual. La página del producto lo lee miles de veces al día. ¿Qué antipatrón es?',
          options: [
            { text: 'Documento inflado (bloated document)', correct: true, why: 'Carga en cada lectura datos que casi nunca se usan; mejor moverlos a otra colección.' },
            { text: 'Demasiadas colecciones', correct: false, why: 'Solo hay una colección.' },
            { text: 'Índices innecesarios', correct: false, why: 'No se habla de índices.' },
            { text: 'No es un antipatrón', correct: false, why: 'Desperdicia memoria y ancho de banda en cada lectura.' },
          ],
        },
        {
          id: '4.2-3', type: 'choice', prompt: 'Para mostrar un pedido, la aplicación siempre hace tres <code>$lookup</code> a colecciones con datos que nunca se consultan por separado. ¿Qué antipatrón es?',
          options: [
            { text: 'Separar datos que se leen juntos', correct: true, why: 'Si siempre se leen con el pedido, conviene embeberlos.' },
            { text: 'Array sin límite', correct: false, why: 'No hay arrays creciendo.' },
            { text: 'Documento inflado', correct: false, why: 'El problema es el contrario: datos repartidos.' },
            { text: 'Ninguno: $lookup es la forma recomendada de leer siempre', correct: false, why: '$lookup es útil, pero usarlo en cada lectura indica un modelo mejorable.' },
          ],
        },
        {
          id: '4.2-4', type: 'choice', prompt: 'Existen los índices <code>{ email: 1 }</code> y <code>{ email: 1, date: -1 }</code>. ¿Qué ocurre con el primero?',
          options: [
            { text: 'Es redundante: el compuesto ya sirve a las consultas por email (es su prefijo)', correct: true, why: 'Es un índice innecesario: ralentiza las escrituras sin aportar nada.' },
            { text: 'Es imprescindible para buscar por email', correct: false, why: 'El índice compuesto también sirve para email solo.' },
            { text: 'Hace más rápidas las escrituras', correct: false, why: 'Cada índice extra las hace más lentas.' },
            { text: 'MongoDB lo borra automáticamente', correct: false, why: 'MongoDB nunca borra índices por su cuenta.' },
          ],
        },
      ],
    },
    {
      id: '5.1', module: 5, title: 'Atlas: Sample Dataset y Data Explorer',
      source: 'Exam Guide · Section 5, objetivo 5.1',
      objectives: ['5.1'],
      summary: 'Cargar los datos de ejemplo en Atlas y buscar documentos con Data Explorer.',
      complements: ['MongoDB Compass y mongosh como alternativas'],
      content: `
<p><strong>Cargar el Sample Dataset</strong></p>
<ol>
  <li>Entra en Atlas y abre el proyecto con tu cluster (el gratuito M0 sirve).</li>
  <li>En la tarjeta del cluster, abre el menú <strong>…</strong> y elige <strong>Load Sample Dataset</strong> (o el botón <em>Load sample data</em> si el cluster está vacío).</li>
  <li>Confirma. En unos minutos aparecen las bases de datos <code>sample_mflix</code>, <code>sample_airbnb</code>, <code>sample_analytics</code>, <code>sample_supplies</code>…</li>
</ol>
<p><strong>Data Explorer</strong></p>
<ol>
  <li>Pulsa <strong>Browse Collections</strong> en el cluster (o entra en <em>Data Explorer</em> desde el menú lateral).</li>
  <li>Elige la base de datos y la colección, por ejemplo <code>sample_mflix</code> → <code>movies</code>.</li>
  <li>Escribe un filtro JSON en la barra <strong>Filter</strong>, por ejemplo <code>{ title: 'The Great Train Robbery' }</code>, y pulsa <strong>Apply</strong>.</li>
  <li>El primer documento del resultado aparece arriba. También puedes indicar <em>Project</em>, <em>Sort</em> y <em>Limit</em> en <em>Options</em>.</li>
</ol>
<p>Sin filtro, Data Explorer muestra los documentos en su orden natural; el primero es el que devolvería <code>findOne()</code>.</p>
<div class="complement"><strong>Complemento.</strong> Lo mismo se puede hacer con <strong>MongoDB Compass</strong> (interfaz de escritorio) o con <strong>mongosh</strong>: <code>use sample_mflix</code> y <code>db.movies.findOne({ title: 'The Great Train Robbery' })</code>.</div>`,
      examples: [
        {
          title: 'Equivalente en mongosh del filtro de Data Explorer',
          code: `use sample_mflix
db.movies.findOne({ title: 'The Great Train Robbery' }, { title: 1, year: 1, directors: 1, _id: 0 })`,
          result: `{ title: 'The Great Train Robbery', year: 1903, directors: [ 'Edwin S. Porter' ] }`,
        },
        { title: 'El primer documento de una colección (dataset de la guía)', code: `db.movies.findOne()`, run: true },
      ],
      exercises: [
        {
          id: '5.1-1', type: 'choice', prompt: '¿Dónde se carga el Sample Dataset en Atlas?',
          options: [
            { text: 'En el menú … de la tarjeta del cluster → Load Sample Dataset', correct: true, why: 'También aparece como botón en un cluster vacío.' },
            { text: 'Con el comando mongosh db.loadSampleData()', correct: false, why: 'Ese comando no existe.' },
            { text: 'Descargando un fichero desde Compass', correct: false, why: 'El dataset se carga desde Atlas.' },
            { text: 'En la pestaña Atlas Search', correct: false, why: 'Allí se crean índices de búsqueda.' },
          ],
        },
        {
          id: '5.1-2', type: 'choice', prompt: 'En Data Explorer, ¿cómo encuentras el documento de la película "The Great Train Robbery" en sample_mflix.movies?',
          options: [
            { text: "Escribiendo { title: 'The Great Train Robbery' } en la barra Filter y pulsando Apply", correct: true, why: 'Data Explorer acepta filtros en sintaxis de consulta de MongoDB.' },
            { text: 'Escribiendo SELECT * FROM movies WHERE title = ...', correct: false, why: 'MongoDB no usa SQL.' },
            { text: "Escribiendo db.movies.find() en la barra Filter", correct: false, why: 'La barra Filter solo admite el documento de filtro.' },
            { text: 'No se puede: hay que usar mongosh', correct: false, why: 'Data Explorer permite filtrar.' },
          ],
        },
        {
          id: '5.1-3', type: 'query', prompt: 'En el dataset de la guía, obtén el <strong>primer documento</strong> de <code>movies</code> (orden natural), igual que lo mostraría Data Explorer sin filtro.',
          starter: `db.movies.`,
          solution: `db.movies.findOne()`,
          method: 'findOne',
          explain: 'findOne() sin filtro devuelve el primer documento en orden natural.',
        },
        {
          id: '5.1-4', type: 'practice', prompt: 'Carga el Sample Dataset y encuentra con Data Explorer el documento de "The Great Train Robbery".',
          load: 'sample',
          steps: [
            'Crea (o abre) un cluster en Atlas.',
            'En el menú … del cluster, elige <strong>Load Sample Dataset</strong> y espera a que termine.',
            'Pulsa <strong>Browse Collections</strong> y elige <code>sample_mflix</code> → <code>movies</code>.',
            "En <strong>Filter</strong> escribe <code>{ title: 'The Great Train Robbery' }</code> y pulsa <strong>Apply</strong>.",
            'Revisa el primer documento del resultado.',
          ],
          solution: `Filter: { title: 'The Great Train Robbery' }`,
          expected: `Primer documento: title 'The Great Train Robbery', year 1903, directors [ 'Edwin S. Porter' ], genres que incluyen 'Western'.`,
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
