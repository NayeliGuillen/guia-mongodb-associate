/* lessons-m2-agg.js — Module 2 (CRUD), lessons 2.14 to 2.17: Atlas Search and aggregation. */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  MDB.addLessons([
    {
      id: '2.14', module: 2, title: 'Atlas Search: índice de búsqueda y $search',
      source: 'Exam Guide · Section 2, objetivos 2.18 y 2.19',
      objectives: ['2.18', '2.19'],
      summary: 'Definir un índice de búsqueda y escribir consultas $search.',
      complements: ['Operador compound y fuzzy', 'Puntuación con $meta: "searchScore"'],
      content: `
<p><strong>Atlas Search</strong> añade búsqueda de texto completo (basada en Apache Lucene) a un cluster de Atlas. Necesita un <strong>índice de búsqueda</strong>, que es distinto de un índice normal creado con <code>createIndex</code>.</p>
<p><strong>Definir el índice (2.18).</strong> Desde la interfaz de Atlas (pestaña <em>Atlas Search</em>), con la API o desde mongosh:</p>
<pre class="inline">// dynamic mapping: indexes every field with a supported type
db.movies.createSearchIndex('default', { mappings: { dynamic: true } })

// static mapping: only the listed fields
db.movies.createSearchIndex('titleIndex', {
  mappings: { dynamic: false, fields: { title: { type: 'string' } } }
})</pre>
<ul>
  <li>Si no indicas nombre, el índice se llama <code>default</code>.</li>
  <li><code>dynamic: true</code> indexa automáticamente todos los campos; con <code>dynamic: false</code> defines los campos en <code>fields</code>.</li>
  <li><code>db.movies.getSearchIndexes()</code> lista los índices de búsqueda.</li>
</ul>
<p><strong>Consultar (2.19).</strong> <code>$search</code> es una etapa de agregación y debe ser la <strong>primera</strong> del pipeline:</p>
<pre class="inline">db.movies.aggregate([
  { $search: {
      index: 'default',                          // optional if the index is "default"
      text: { query: 'dark knight', path: 'title' }
  } },
  { $limit: 5 },
  { $project: { title: 1, _id: 0 } }
])</pre>
<ul>
  <li><code>text</code> busca términos analizados (sin distinguir mayúsculas) en el campo o campos de <code>path</code> (puede ser un array: <code>['title', 'plot']</code>).</li>
  <li>Los resultados vienen ordenados por relevancia.</li>
  <li><code>$search</code> no funciona con <code>find()</code> ni fuera de la primera posición del pipeline.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>compound</code> combina cláusulas <code>must</code>, <code>should</code>, <code>mustNot</code> y <code>filter</code>; <code>text.fuzzy</code> tolera errores tipográficos; <code>{ $meta: 'searchScore' }</code> en un <code>$project</code> muestra la puntuación de relevancia.</div>
<p class="note">El evaluador de esta guía guarda los índices de búsqueda que crees, pero <strong>no ejecuta</strong> <code>$search</code>: practica las consultas en Atlas (ver el ejercicio práctico).</p>`,
      examples: [
        { title: 'Crear un índice de búsqueda dinámico', code: `db.movies.createSearchIndex('default', { mappings: { dynamic: true } })`, run: true },
        {
          title: 'Ver los índices de búsqueda',
          code: `db.movies.createSearchIndex('default', { mappings: { dynamic: true } })
db.movies.getSearchIndexes()`,
          run: true,
        },
        {
          title: 'Consulta $search (en Atlas, con sample_mflix)',
          code: `db.movies.aggregate([
  { $search: { text: { query: 'space', path: ['title', 'plot'] } } },
  { $limit: 3 },
  { $project: { title: 1, score: { $meta: 'searchScore' }, _id: 0 } }
])`,
          result: `[
  { title: '...', score: 4.1 },
  { title: '...', score: 3.9 },
  { title: '...', score: 3.7 }
]
// Los títulos y puntuaciones dependen de los datos de tu cluster.`,
        },
      ],
      exercises: [
        {
          id: '2.14-1', type: 'query', prompt: 'Crea en <code>movies</code> un índice de búsqueda llamado <code>default</code> con mapeo dinámico.',
          starter: `db.movies.createSearchIndex(  )`,
          solution: `db.movies.createSearchIndex('default', { mappings: { dynamic: true } })`,
          explain: "También es válido db.movies.createSearchIndex({ name: 'default', definition: { mappings: { dynamic: true } } }).",
        },
        {
          id: '2.14-2', type: 'query', prompt: 'Crea un índice de búsqueda llamado <code>titleIndex</code> con mapeo <strong>estático</strong> que solo indexe el campo <code>title</code> como <code>string</code>.',
          starter: `db.movies.createSearchIndex('titleIndex', {  })`,
          solution: `db.movies.createSearchIndex('titleIndex', { mappings: { dynamic: false, fields: { title: { type: 'string' } } } })`,
        },
        {
          id: '2.14-3', type: 'choice', prompt: 'Existe un índice de búsqueda <code>default</code> en <code>movies</code>. ¿Qué consulta busca la palabra "matrix" en el título?',
          options: [
            { text: "db.movies.aggregate([ { $search: { text: { query: 'matrix', path: 'title' } } } ])", correct: true, why: '$search es la primera etapa y text recibe query y path.' },
            { text: "db.movies.find({ $search: { text: { query: 'matrix', path: 'title' } } })", correct: false, why: '$search es una etapa de agregación, no un operador de find.' },
            { text: "db.movies.aggregate([ { $match: { title: 'matrix' } }, { $search: { text: { query: 'matrix', path: 'title' } } } ])", correct: false, why: '$search debe ser la primera etapa del pipeline.' },
            { text: "db.movies.aggregate([ { $search: { query: 'matrix', path: 'title' } } ])", correct: false, why: 'Falta el operador (text, autocomplete, compound...).' },
          ],
        },
        {
          id: '2.14-4', type: 'fill', prompt: 'Completa la consulta $search para buscar "nolan" en el campo directors.',
          template: "{ $search: { text: { ___: 'nolan', ___: 'directors' } } }", answers: [['query'], ['path']],
          explain: 'El operador text necesita query (qué buscar) y path (dónde buscar).',
        },
        {
          id: '2.14-5', type: 'practice', prompt: 'Crea un índice de Atlas Search sobre sample_mflix.movies y ejecuta una búsqueda de texto.',
          load: 'sample',
          steps: [
            'En Atlas, carga el Sample Dataset (ver lección 5.1).',
            'Abre <em>Atlas Search</em> → <em>Create Search Index</em> → <em>Visual Editor</em>, base de datos <code>sample_mflix</code>, colección <code>movies</code>, nombre <code>default</code>, mapeo dinámico. O bien, en mongosh: <code>use sample_mflix</code> y el comando de la solución.',
            'Espera a que el estado del índice sea <code>READY</code> (<code>db.movies.getSearchIndexes()</code>).',
            'Ejecuta la búsqueda de la solución.',
          ],
          solution: `use sample_mflix
db.movies.createSearchIndex('default', { mappings: { dynamic: true } })
db.movies.aggregate([
  { $search: { text: { query: 'train robbery', path: 'title' } } },
  { $limit: 3 },
  { $project: { title: 1, year: 1, _id: 0 } }
])`,
          expected: `[
  { title: 'The Great Train Robbery', year: 1903 },
  ...
]
// El orden exacto depende de la puntuación de relevancia.`,
        },
      ],
    },
    {
      id: '2.15', module: 2, title: 'Agregación: $match y $group',
      source: 'Exam Guide · Section 2, objetivo 2.20',
      objectives: ['2.20'],
      summary: 'Pipelines, filtrado con $match y agrupación con acumuladores.',
      complements: ['Etapas $sort, $limit, $project, $set, $unwind y $count en pipelines'],
      content: `
<p>Un <strong>pipeline de agregación</strong> es un array de etapas; cada etapa recibe los documentos de la anterior: <code>db.movies.aggregate([ etapa1, etapa2, ... ])</code>.</p>
<p><strong>$match</strong> filtra con la misma sintaxis que <code>find</code>. Conviene ponerlo al principio, para reducir documentos (y poder usar índices).</p>
<p><strong>$group</strong> agrupa por la expresión de <code>_id</code> y calcula acumuladores:</p>
<pre class="inline">{ $group: {
    _id: '$rated',                         // group key ("$" = field value)
    total: { $sum: 1 },                    // count documents
    avgRuntime: { $avg: '$runtime' },
    best: { $max: '$imdb.rating' },
    titles: { $push: '$title' }            // array with every value
} }</pre>
<ul>
  <li><code>_id: null</code> agrupa toda la colección en un único documento.</li>
  <li><code>_id</code> puede ser un documento: <code>{ _id: { type: '$type', rated: '$rated' } }</code>.</li>
  <li>Acumuladores: <code>$sum</code>, <code>$avg</code>, <code>$min</code>, <code>$max</code>, <code>$first</code>, <code>$last</code>, <code>$push</code>, <code>$addToSet</code> (valores únicos) y <code>$count</code>.</li>
  <li>Los documentos sin el campo de agrupación forman el grupo <code>_id: null</code>.</li>
  <li>El orden de salida de <code>$group</code> no está garantizado: añade <code>$sort</code> si lo necesitas.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> Otras etapas habituales: <code>$sort</code>, <code>$limit</code>, <code>$skip</code>, <code>$project</code>, <code>$set</code>/<code>$addFields</code> (añadir campos calculados), <code>$unwind</code> (un documento por elemento de un array) y <code>$count</code>.</div>`,
      examples: [
        {
          title: 'Películas por clasificación',
          code: `db.movies.aggregate([
  { $match: { type: 'movie' } },
  { $group: { _id: '$rated', total: { $sum: 1 } } },
  { $sort: { total: -1 } }
])`,
          run: true,
        },
        {
          title: 'Estadísticas de toda la colección (_id: null)',
          code: `db.movies.aggregate([
  { $group: { _id: null, avgRuntime: { $avg: '$runtime' }, maxRating: { $max: '$imdb.rating' }, total: { $sum: 1 } } }
])`,
          run: true,
        },
        {
          title: 'Títulos por año con $push',
          code: `db.movies.aggregate([
  { $match: { year: { $in: [1994, 2014] } } },
  { $group: { _id: '$year', titles: { $push: '$title' } } },
  { $sort: { _id: 1 } }
])`,
          run: true,
        },
        {
          title: 'Complemento: $unwind para contar por género',
          code: `db.movies.aggregate([
  { $unwind: '$genres' },
  { $group: { _id: '$genres', total: { $sum: 1 } } },
  { $sort: { total: -1, _id: 1 } },
  { $limit: 5 }
])`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '2.15-1', type: 'query', prompt: 'Agrupa los documentos por <code>type</code> y calcula cuántos hay de cada uno en un campo <code>total</code>.',
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([ { $group: { _id: '$type', total: { $sum: 1 } } } ])`,
        },
        {
          id: '2.15-2', type: 'query', prompt: "Para las películas de Christopher Nolan (<code>directors</code>), calcula la media de <code>runtime</code> en un único documento con <code>_id: null</code> y el campo <code>avgRuntime</code>.",
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([
  { $match: { directors: 'Christopher Nolan' } },
  { $group: { _id: null, avgRuntime: { $avg: '$runtime' } } }
])`,
        },
        {
          id: '2.15-3', type: 'choice', prompt: '¿Cuál es la salida de este pipeline?',
          code: `// Input
{ title: 'A', rated: 'PG', runtime: 100 }
{ title: 'B', rated: 'R',  runtime: 120 }
{ title: 'C', rated: 'PG', runtime: 80 }
{ title: 'D',              runtime: 90 }

db.films.aggregate([
  { $match: { runtime: { $gte: 90 } } },
  { $group: { _id: '$rated', n: { $sum: 1 } } }
])`,
          options: [
            { text: "{ _id: 'PG', n: 1 }, { _id: 'R', n: 1 }, { _id: null, n: 1 }", correct: true, why: 'C (80) queda fuera; D no tiene rated y forma el grupo null.' },
            { text: "{ _id: 'PG', n: 2 }, { _id: 'R', n: 1 }", correct: false, why: '$match elimina C antes de agrupar, y D cuenta en el grupo null.' },
            { text: "{ _id: 'PG', n: 1 }, { _id: 'R', n: 1 }", correct: false, why: 'D no se descarta: va al grupo _id: null.' },
            { text: "{ rated: 'PG', n: 1 }, { rated: 'R', n: 1 }, { rated: null, n: 1 }", correct: false, why: 'La clave de grupo siempre se llama _id.' },
          ],
        },
        {
          id: '2.15-4', type: 'query', prompt: 'Para los años 1994 y 2014, agrupa por <code>year</code> y guarda en <code>titles</code> el array de títulos. Ordena por <code>_id</code> ascendente.',
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([
  { $match: { year: { $in: [1994, 2014] } } },
  { $group: { _id: '$year', titles: { $push: '$title' } } },
  { $sort: { _id: 1 } }
])`,
        },
        {
          id: '2.15-5', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Con <code>$unwind</code> y <code>$group</code>, cuenta cuántas películas hay por idioma (<code>languages</code>) en un campo <code>total</code>. Ordena por <code>total</code> descendente y, en caso de empate, por <code>_id</code> ascendente. Devuelve solo los 3 primeros.',
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([
  { $unwind: '$languages' },
  { $group: { _id: '$languages', total: { $sum: 1 } } },
  { $sort: { total: -1, _id: 1 } },
  { $limit: 3 }
])`,
        },
      ],
    },
    {
      id: '2.16', module: 2, title: 'Agregación: $lookup',
      source: 'Exam Guide · Section 2, objetivo 2.21',
      objectives: ['2.21'],
      summary: 'Unir colecciones con $lookup (left outer join).',
      complements: ['$lookup con pipeline'],
      content: `
<p><code>$lookup</code> hace un <em>left outer join</em> con otra colección de la misma base de datos:</p>
<pre class="inline">{ $lookup: {
    from: 'comments',          // collection to join
    localField: '_id',         // field in the input documents
    foreignField: 'movie_id',  // field in "from" documents
    as: 'movieComments'        // new array field
} }</pre>
<ul>
  <li>Añade a cada documento un campo <strong>array</strong> (<code>as</code>) con todos los documentos de <code>from</code> que coinciden.</li>
  <li>Si no hay coincidencias, el array queda <strong>vacío</strong> (<code>[]</code>): el documento de entrada no desaparece.</li>
  <li>Si el nombre de <code>as</code> ya existe, se sobrescribe.</li>
  <li>Si <code>localField</code> es un array, se compara cada elemento.</li>
  <li>Suele combinarse con <code>$match</code> antes (para unir menos documentos), y con <code>$project</code> o <code>$unwind</code> después.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> La forma con <code>let</code> y <code>pipeline</code> permite condiciones de unión más complejas y filtrar los documentos unidos.</div>`,
      examples: [
        {
          title: 'Una película con sus comentarios',
          code: `db.movies.aggregate([
  { $match: { title: 'Coco' } },
  { $lookup: { from: 'comments', localField: '_id', foreignField: 'movie_id', as: 'movieComments' } },
  { $project: { title: 1, 'movieComments.name': 1, 'movieComments.text': 1, _id: 0 } }
])`,
          run: true,
        },
        {
          title: 'Sin coincidencias: array vacío',
          code: `db.movies.aggregate([
  { $match: { title: 'Up' } },
  { $lookup: { from: 'comments', localField: '_id', foreignField: 'movie_id', as: 'movieComments' } },
  { $project: { title: 1, movieComments: 1, _id: 0 } }
])`,
          run: true,
        },
        {
          title: 'Desde comments hacia movies',
          code: `db.comments.aggregate([
  { $match: { name: 'Camila Ortiz' } },
  { $lookup: { from: 'movies', localField: 'movie_id', foreignField: '_id', as: 'movie' } },
  { $project: { text: 1, 'movie.title': 1, _id: 0 } }
])`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '2.16-1', type: 'query', prompt: 'Para la película <code>Oppenheimer</code>, añade un array <code>movieComments</code> con sus comentarios (<code>comments.movie_id</code> referencia a <code>movies._id</code>). Proyecta solo <code>title</code> y <code>movieComments</code>, sin <code>_id</code>.',
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([
  { $match: { title: 'Oppenheimer' } },
  { $lookup: { from: 'comments', localField: '_id', foreignField: 'movie_id', as: 'movieComments' } },
  { $project: { title: 1, movieComments: 1, _id: 0 } }
])`,
        },
        {
          id: '2.16-2', type: 'choice', prompt: 'Up no tiene comentarios. ¿Qué devuelve el $lookup de movies a comments para Up?',
          options: [
            { text: 'El documento de Up con movieComments: []', correct: true, why: 'Es un left outer join: el documento se conserva con un array vacío.' },
            { text: 'Nada: Up desaparece del resultado', correct: false, why: 'Eso sería un inner join; $lookup conserva los documentos de entrada.' },
            { text: 'El documento de Up con movieComments: null', correct: false, why: 'El campo es siempre un array.' },
            { text: 'Un error porque no hay coincidencias', correct: false, why: 'No coincidir no es un error.' },
          ],
        },
        {
          id: '2.16-3', type: 'query', prompt: "Partiendo de <code>comments</code>, para los comentarios de <code>Sofía Ramírez</code> (campo <code>name</code>) añade un array <code>movie</code> con la película correspondiente. Proyecta <code>text</code> y <code>movie.title</code>, sin <code>_id</code>.",
          starter: `db.comments.aggregate([

])`,
          solution: `db.comments.aggregate([
  { $match: { name: 'Sofía Ramírez' } },
  { $lookup: { from: 'movies', localField: 'movie_id', foreignField: '_id', as: 'movie' } },
  { $project: { text: 1, 'movie.title': 1, _id: 0 } }
])`,
        },
        {
          id: '2.16-4', type: 'choice', prompt: 'El último comentario de la colección tiene un <code>movie_id</code> que no existe en <code>movies</code>. Tras un $lookup desde comments con <code>as: "movie"</code>, ¿qué contiene <code>movie</code> para ese comentario?',
          options: [
            { text: '[] (array vacío)', correct: true, why: 'El comentario se conserva y el array no tiene elementos.' },
            { text: 'null', correct: false, why: '$lookup siempre produce un array.' },
            { text: 'El comentario se elimina del resultado', correct: false, why: '$lookup no filtra los documentos de entrada.' },
            { text: '{ }', correct: false, why: 'No es un documento vacío, es un array vacío.' },
          ],
        },
      ],
    },
    {
      id: '2.17', module: 2, title: 'Agregación: $out',
      source: 'Exam Guide · Section 2, objetivo 2.22',
      objectives: ['2.22'],
      summary: 'Guardar el resultado de un pipeline en una colección.',
      complements: ['$merge como alternativa a $out'],
      content: `
<p><code>$out</code> escribe el resultado del pipeline en una colección:</p>
<pre class="inline">db.movies.aggregate([
  { $match: { 'imdb.rating': { $gte: 9 } } },
  { $project: { title: 1, rating: '$imdb.rating' } },
  { $out: 'top_movies' }        // or { $out: { db: 'reports', coll: 'top_movies' } }
])</pre>
<ul>
  <li>Debe ser la <strong>última</strong> etapa del pipeline.</li>
  <li>Si la colección destino no existe, la crea; si existe, la <strong>reemplaza por completo</strong> (los documentos anteriores desaparecen).</li>
  <li>El <code>aggregate</code> no devuelve documentos al cliente: el resultado queda en la colección.</li>
  <li>Los documentos conservan su <code>_id</code>; si dos resultados tienen el mismo <code>_id</code>, la operación falla.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>$merge</code> también escribe en una colección, pero puede combinar el resultado con los documentos existentes (insertar, reemplazar o fusionar) en lugar de reemplazar la colección entera.</div>`,
      examples: [
        {
          title: '$out no devuelve documentos',
          code: `db.movies.aggregate([
  { $match: { 'imdb.rating': { $gte: 9 } } },
  { $project: { title: 1, rating: '$imdb.rating' } },
  { $out: 'top_movies' }
])`,
          run: true,
        },
        {
          title: 'Consultar la colección creada',
          code: `db.movies.aggregate([
  { $match: { 'imdb.rating': { $gte: 9 } } },
  { $project: { title: 1, rating: '$imdb.rating', _id: 0 } },
  { $out: 'top_movies' }
])
db.top_movies.find({}, { _id: 0 })`,
          run: true,
        },
        { title: 'Error: $out no es la última etapa', code: `db.movies.aggregate([ { $out: 'x' }, { $limit: 1 } ])`, run: true, expectError: true },
      ],
      exercises: [
        {
          id: '2.17-1', type: 'query', prompt: "Guarda en la colección <code>movies_by_rated</code> un documento por cada valor de <code>rated</code>, con el número de documentos en <code>total</code> (agrupa con <code>_id: '$rated'</code>).",
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([
  { $group: { _id: '$rated', total: { $sum: 1 } } },
  { $out: 'movies_by_rated' }
])`,
          mustInclude: ['$out'],
        },
        {
          id: '2.17-2', type: 'choice', prompt: 'La colección <code>top_movies</code> ya tiene 10 documentos. Ejecutas un pipeline que termina en <code>{ $out: "top_movies" }</code> y produce 4 documentos. ¿Cuántos documentos tiene después <code>top_movies</code>?',
          options: [
            { text: '14', correct: false, why: '$out no añade: reemplaza la colección.' },
            { text: '4', correct: true, why: 'La colección se reemplaza por completo con el resultado.' },
            { text: '10', correct: false, why: 'Sí escribe en la colección existente.' },
            { text: 'Da error porque la colección ya existe', correct: false, why: '$out sobrescribe colecciones existentes.' },
          ],
        },
        {
          id: '2.17-3', type: 'choice', prompt: '¿Qué devuelve al cliente <code>db.movies.aggregate([ { $match: { year: 1994 } }, { $out: "movies1994" } ])</code>?',
          options: [
            { text: 'Los 4 documentos de 1994', correct: false, why: 'Con $out el resultado se escribe en la colección, no se devuelve.' },
            { text: 'Ningún documento (cursor vacío)', correct: true, why: 'Los documentos quedan en movies1994.' },
            { text: '{ nInserted: 4 }', correct: false, why: 'aggregate no devuelve un resumen de escritura.' },
            { text: 'Un error porque movies1994 no existe', correct: false, why: '$out crea la colección si no existe.' },
          ],
        },
        {
          id: '2.17-4', type: 'choice', prompt: '¿Qué pipeline es <strong>inválido</strong>?',
          options: [
            { text: "[ { $match: { year: 1994 } }, { $out: 'a' } ]", correct: false, why: 'Válido: $out es la última etapa.' },
            { text: "[ { $out: 'a' }, { $match: { year: 1994 } } ]", correct: true, why: '$out solo puede ser la última etapa.' },
            { text: "[ { $group: { _id: '$year' } }, { $out: { db: 'reports', coll: 'years' } } ]", correct: false, why: 'Válido: $out acepta otra base de datos.' },
            { text: "[ { $out: 'a' } ]", correct: false, why: 'Válido: copia la colección entera.' },
          ],
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
