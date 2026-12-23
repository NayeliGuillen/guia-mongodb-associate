/* lessons-m2-crud.js — Module 2 (CRUD), lessons 2.1 to 2.13. */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  MDB.addLessons([
    {
      id: '2.1', module: 2, title: 'Insertar documentos: insertOne e insertMany',
      source: 'Exam Guide · Section 2, objetivo 2.1',
      objectives: ['2.1'],
      summary: 'Comandos de inserción bien y mal formados.',
      complements: ['Opción ordered de insertMany'],
      content: `
<p>Para crear documentos se usan dos métodos:</p>
<ul>
  <li><code>db.coleccion.insertOne(documento)</code>: recibe <strong>un documento</strong> y devuelve <code>{ acknowledged, insertedId }</code>.</li>
  <li><code>db.coleccion.insertMany([doc1, doc2, ...])</code>: recibe <strong>un array</strong> de documentos y devuelve <code>{ acknowledged, insertedIds }</code>.</li>
</ul>
<p>Si un documento no trae <code>_id</code>, se le asigna un ObjectId. Si la colección no existe, el primer insert la crea.</p>
<p>Errores típicos que el examen te pide detectar:</p>
<ul>
  <li>Pasar un array a <code>insertOne</code> o un documento suelto (o varios argumentos) a <code>insertMany</code>.</li>
  <li>Sintaxis inválida: texto sin comillas (<code>title: Wall-E</code>), llaves o corchetes sin cerrar, comas que faltan.</li>
  <li>Nombres de campo que empiezan por <code>$</code> en el documento.</li>
  <li>Un <code>_id</code> que ya existe: <code>E11000 duplicate key error</code>.</li>
  <li><code>insert()</code> es un método antiguo que mongosh ya no recomienda: usa insertOne o insertMany.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>insertMany</code> es <em>ordered</em> por defecto: se detiene en el primer error y conserva los documentos ya insertados. Con <code>{ ordered: false }</code> sigue insertando los demás y al final informa de los errores.</div>`,
      examples: [
        { title: 'Insertar un documento', code: `db.movies.insertOne({ title: 'Wall-E', year: 2008, genres: ['Animation', 'Family'] })`, run: true },
        {
          title: 'Insertar varios documentos',
          code: `db.comments.insertMany([
  { name: 'Ana', movie_id: ObjectId('573a1390f29313caabcd0018'), text: 'Me encantó' },
  { name: 'Luis', movie_id: ObjectId('573a1390f29313caabcd0018'), text: 'Muy emotiva' }
])`,
          run: true,
        },
        { title: 'Error: insertOne con un array', code: `db.movies.insertOne([{ title: 'Up' }, { title: 'Coco' }])`, run: true, expectError: true },
        {
          title: 'Error: _id duplicado en insertMany (ordered)',
          code: `db.movies.insertMany([
  { _id: 1, title: 'A' },
  { _id: 1, title: 'B' },
  { _id: 2, title: 'C' }
])`,
          run: true, expectError: true,
        },
      ],
      exercises: [
        {
          id: '2.1-1', type: 'choice', multi: true, prompt: '¿Qué comandos de inserción están bien formados? (elige 2)',
          options: [
            { text: "db.movies.insertOne({ title: 'Wall-E', year: 2008 })", correct: true, why: 'Un documento válido como único argumento.' },
            { text: "db.movies.insertMany([{ title: 'Up' }, { title: 'Coco' }])", correct: true, why: 'insertMany recibe un array de documentos.' },
            { text: "db.movies.insertOne([{ title: 'Up' }, { title: 'Coco' }])", correct: false, why: 'insertOne espera un documento, no un array.' },
            { text: "db.movies.insertMany({ title: 'Up' }, { title: 'Coco' })", correct: false, why: 'Los documentos deben ir dentro de un array: insertMany([ ... ]).' },
            { text: 'db.movies.insertOne({ title: Wall-E, year: 2008 })', correct: false, why: 'Wall-E no está entre comillas: es un error de sintaxis.' },
          ],
        },
        {
          id: '2.1-2', type: 'query',
          prompt: 'Inserta en <code>movies</code> la película <code>{ title: "Wall-E", year: 2008, genres: ["Animation", "Family"], rated: "G" }</code>.',
          starter: `db.movies.insertOne({  })`,
          solution: `db.movies.insertOne({ title: 'Wall-E', year: 2008, genres: ['Animation', 'Family'], rated: 'G' })`,
          explain: 'insertOne con un único documento. El _id se genera automáticamente.',
        },
        {
          id: '2.1-3', type: 'query',
          prompt: 'Inserta en <code>comments</code>, con un solo comando, estos dos documentos: <code>{ name: "Ana", movie_id: ObjectId("573a1390f29313caabcd0018"), text: "Me encantó" }</code> y <code>{ name: "Luis", movie_id: ObjectId("573a1390f29313caabcd0018"), text: "Muy emotiva" }</code>.',
          starter: `db.comments.insertMany([

])`,
          solution: `db.comments.insertMany([
  { name: 'Ana', movie_id: ObjectId('573a1390f29313caabcd0018'), text: 'Me encantó' },
  { name: 'Luis', movie_id: ObjectId('573a1390f29313caabcd0018'), text: 'Muy emotiva' }
])`,
          method: 'insertMany',
          explain: 'insertMany recibe un array; cada documento recibe su propio ObjectId.',
        },
        {
          id: '2.1-4', type: 'choice', prompt: '<span class="tag-complement">Complemento</span> ¿Cuántos documentos quedan insertados tras este comando en una colección vacía?',
          code: `db.test.insertMany([ { _id: 1 }, { _id: 1 }, { _id: 2 } ])`,
          options: [
            { text: '0: la operación se cancela entera', correct: false, why: 'insertMany no es una transacción: lo insertado antes del error se queda.' },
            { text: '1: se detiene en el primer error', correct: true, why: 'Por defecto es ordered: inserta { _id: 1 }, falla en el duplicado y no sigue.' },
            { text: '2: salta el duplicado y sigue', correct: false, why: 'Eso ocurre solo con { ordered: false }.' },
            { text: '3', correct: false, why: 'El _id duplicado nunca se inserta.' },
          ],
        },
        {
          id: '2.1-5', type: 'fill', prompt: 'Completa el método para insertar varios documentos de una vez.',
          template: "db.movies.___([ { title: 'Up' }, { title: 'Coco' } ])", answers: [['insertMany']],
          explain: 'insertMany recibe un array de documentos.',
        },
      ],
    },
    {
      id: '2.2', module: 2, title: 'Buscar por igualdad: find y findOne',
      source: 'Exam Guide · Section 2, objetivo 2.8',
      objectives: ['2.8'],
      summary: 'Filtros de igualdad simple, campos anidados y diferencias entre find y findOne.',
      content: `
<p>Un filtro de igualdad tiene la forma <code>{ campo: valor }</code> (equivale a <code>{ campo: { $eq: valor } }</code>).</p>
<ul>
  <li><code>find(filtro, proyección)</code> devuelve un <strong>cursor</strong> con todos los documentos que cumplen el filtro. <code>find()</code> o <code>find({})</code> devuelven todos.</li>
  <li><code>findOne(filtro, proyección)</code> devuelve <strong>el primer documento</strong> que cumple el filtro, o <code>null</code> si no hay ninguno.</li>
  <li>Para un campo de un subdocumento usa <em>dot notation</em> entre comillas: <code>{ 'imdb.rating': 9.3 }</code>.</li>
  <li>Comparar un subdocumento entero (<code>{ imdb: { rating: 9.3, votes: 2900000 } }</code>) exige los <strong>mismos campos, valores y orden</strong>. Por eso suele ser mejor la dot notation.</li>
  <li>La igualdad distingue mayúsculas y minúsculas y tipos: <code>{ year: '1994' }</code> no encuentra <code>year: 1994</code>.</li>
</ul>`,
      examples: [
        { title: 'findOne por título', code: `db.movies.findOne({ title: 'Jaws' }, { title: 1, year: 1, directors: 1 })`, run: true },
        { title: 'find por igualdad', code: `db.movies.find({ rated: 'G' }, { title: 1, _id: 0 })`, run: true },
        { title: 'Campo anidado con dot notation', code: `db.movies.find({ 'imdb.rating': 9.3 }, { title: 1, imdb: 1, _id: 0 })`, run: true },
        { title: 'Subdocumento con los campos en otro orden: no coincide', code: `db.movies.find({ imdb: { votes: 2900000, rating: 9.3 } })`, run: true },
      ],
      exercises: [
        {
          id: '2.2-1', type: 'query', prompt: 'Obtén un único documento: la película con título <code>Coco</code>. Devuelve <code>title</code> y <code>year</code>, sin <code>_id</code>.',
          starter: `db.movies.findOne({  }, { title: 1, year: 1, _id: 0 })`,
          solution: `db.movies.findOne({ title: 'Coco' }, { title: 1, year: 1, _id: 0 })`,
          method: 'findOne',
          explain: 'findOne devuelve directamente el documento (no un cursor).',
        },
        {
          id: '2.2-2', type: 'query', prompt: 'Encuentra las películas con clasificación <code>rated</code> igual a <code>"G"</code>. Devuelve solo <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ rated: 'G' }, { title: 1, _id: 0 })`,
        },
        {
          id: '2.2-3', type: 'query', prompt: 'Encuentra los documentos cuyo <code>imdb.rating</code> sea exactamente <code>8.5</code>. Devuelve <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ 'imdb.rating': 8.5 }, { title: 1, _id: 0 })`,
          explain: 'Con dot notation la clave debe ir entre comillas en JavaScript.',
        },
        {
          id: '2.2-4', type: 'choice', prompt: "El documento de The Shawshank Redemption tiene <code>imdb: { rating: 9.3, votes: 2900000 }</code>. ¿Qué filtro lo encuentra?",
          options: [
            { text: '{ imdb: { votes: 2900000, rating: 9.3 } }', correct: false, why: 'La igualdad de subdocumento exige el mismo orden de campos.' },
            { text: '{ imdb: { rating: 9.3 } }', correct: false, why: 'Exige que el subdocumento sea exactamente { rating: 9.3 }; le falta votes.' },
            { text: "{ 'imdb.rating': 9.3 }", correct: true, why: 'La dot notation compara solo el campo anidado.' },
            { text: '{ imdb.rating: 9.3 }', correct: false, why: 'En JavaScript una clave con punto debe ir entre comillas.' },
          ],
        },
        {
          id: '2.2-5', type: 'fill', prompt: 'Completa para obtener un solo documento (o null).',
          template: "db.movies.___({ title: 'Jaws' })", answers: [['findOne']],
          explain: 'findOne devuelve el primer documento que coincide o null.',
        },
      ],
    },
    {
      id: '2.3', module: 2, title: 'Operadores de comparación e $in',
      source: 'Exam Guide · Section 2, objetivos 2.10 y 2.11',
      objectives: ['2.10', '2.11'],
      summary: '$eq, $ne, $gt, $gte, $lt, $lte e $in.',
      complements: ['Operador $nin'],
      content: `
<table class="facts">
  <tr><th>Operador</th><th>Significado</th><th>Ejemplo</th></tr>
  <tr><td><code>$eq</code></td><td>igual a</td><td><code>{ year: { $eq: 1994 } }</code></td></tr>
  <tr><td><code>$ne</code></td><td>distinto de</td><td><code>{ rated: { $ne: 'R' } }</code></td></tr>
  <tr><td><code>$gt</code> / <code>$gte</code></td><td>mayor / mayor o igual</td><td><code>{ runtime: { $gt: 150 } }</code></td></tr>
  <tr><td><code>$lt</code> / <code>$lte</code></td><td>menor / menor o igual</td><td><code>{ year: { $lte: 1950 } }</code></td></tr>
  <tr><td><code>$in</code></td><td>igual a alguno de la lista</td><td><code>{ rated: { $in: ['G', 'PG'] } }</code></td></tr>
</table>
<ul>
  <li>Un rango se escribe en el mismo campo: <code>{ year: { $gte: 2000, $lt: 2010 } }</code>.</li>
  <li><code>$ne</code> también devuelve los documentos que <strong>no tienen</strong> el campo (Metropolis no tiene <code>rated</code>).</li>
  <li><code>$gt</code>, <code>$lt</code>… solo comparan valores del mismo tipo: <code>{ rated: { $gt: '' } }</code> no devuelve los documentos sin <code>rated</code>.</li>
  <li><code>$in</code> recibe siempre un <strong>array</strong>; si el campo es un array, basta con que un elemento esté en la lista.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>$nin</code> es lo contrario de <code>$in</code>: el valor no está en la lista (también incluye documentos sin el campo).</div>`,
      examples: [
        { title: 'Mayor que', code: `db.movies.find({ runtime: { $gt: 170 } }, { title: 1, runtime: 1, _id: 0 })`, run: true },
        { title: 'Rango en el mismo campo', code: `db.movies.find({ year: { $gte: 1990, $lt: 1995 } }, { title: 1, year: 1, _id: 0 })`, run: true },
        { title: '$in con una lista de valores', code: `db.movies.find({ rated: { $in: ['G', 'TV-G'] } }, { title: 1, rated: 1, _id: 0 })`, run: true },
        { title: '$ne incluye documentos sin el campo', code: `db.movies.find({ rated: { $ne: 'R' }, year: { $lt: 1950 } }, { title: 1, rated: 1, _id: 0 })`, run: true },
      ],
      exercises: [
        {
          id: '2.3-1', type: 'query', prompt: 'Encuentra los documentos con <code>runtime</code> mayor que 160. Devuelve <code>title</code> y <code>runtime</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, runtime: 1, _id: 0 })`,
          solution: `db.movies.find({ runtime: { $gt: 160 } }, { title: 1, runtime: 1, _id: 0 })`,
        },
        {
          id: '2.3-2', type: 'query', prompt: 'Encuentra las películas estrenadas entre 2000 y 2009, ambos incluidos (campo <code>year</code>). Devuelve <code>title</code> y <code>year</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, year: 1, _id: 0 })`,
          solution: `db.movies.find({ year: { $gte: 2000, $lte: 2009 } }, { title: 1, year: 1, _id: 0 })`,
          explain: 'Ambos operadores van en el mismo objeto del campo year.',
        },
        {
          id: '2.3-3', type: 'query', prompt: 'Con <code>$in</code>, encuentra las películas con <code>rated</code> igual a <code>"G"</code> o <code>"PG"</code>. Devuelve <code>title</code> y <code>rated</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, rated: 1, _id: 0 })`,
          solution: `db.movies.find({ rated: { $in: ['G', 'PG'] } }, { title: 1, rated: 1, _id: 0 })`,
          mustInclude: ['$in'],
        },
        {
          id: '2.3-4', type: 'choice', prompt: '¿Qué filtro devuelve Metropolis, que <strong>no tiene</strong> el campo <code>rated</code>?',
          options: [
            { text: "{ rated: { $ne: 'R' } }", correct: true, why: '$ne incluye los documentos que no tienen el campo.' },
            { text: "{ rated: { $in: ['G', 'PG', 'PG-13'] } }", correct: false, why: 'Un campo inexistente no está en la lista (salvo que la lista incluya null).' },
            { text: "{ rated: { $gt: '' } }", correct: false, why: 'Los operadores de comparación no comparan un campo que no existe con un texto.' },
            { text: "{ rated: { $exists: true } }", correct: false, why: 'Pide justo lo contrario: que el campo exista.' },
          ],
        },
        {
          id: '2.3-5', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Con <code>$nin</code>, encuentra los documentos cuyo array <code>languages</code> no contenga <code>"English"</code>. Devuelve <code>title</code> y <code>languages</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, languages: 1, _id: 0 })`,
          solution: `db.movies.find({ languages: { $nin: ['English'] } }, { title: 1, languages: 1, _id: 0 })`,
          explain: "Equivale a { languages: { $ne: 'English' } }: ningún elemento del array puede ser 'English'.",
        },
      ],
    },
    {
      id: '2.4', module: 2, title: 'Consultas sobre arrays: igualdad y $elemMatch',
      source: 'Exam Guide · Section 2, objetivos 2.9 y 2.12',
      objectives: ['2.9', '2.12'],
      summary: 'Igualdad sobre campos array, arrays de subdocumentos y $elemMatch.',
      complements: ['Operadores $all y $size'],
      content: `
<p><strong>Igualdad sobre un campo array (2.9)</strong></p>
<ul>
  <li><code>{ genres: 'Drama' }</code>: coincide si el array <strong>contiene</strong> ese elemento.</li>
  <li><code>{ genres: ['Crime', 'Drama'] }</code>: coincide solo si el array es <strong>exactamente</strong> ese, con los mismos elementos en el mismo orden.</li>
  <li><code>{ 'genres.0': 'Drama' }</code>: compara la posición 0 del array.</li>
</ul>
<p><strong>Arrays de subdocumentos y $elemMatch (2.12)</strong></p>
<p>Cada película tiene <code>reviews: [{ user, score, platform }]</code>. Con dot notation, cada condición puede cumplirse en un elemento <em>distinto</em>:</p>
<pre class="inline">{ 'reviews.score': { $gte: 9 }, 'reviews.platform': 'web' }
// a document matches if SOME review has score >= 9
// and SOME (maybe another) review has platform 'web'</pre>
<p><code>$elemMatch</code> exige que <strong>un mismo elemento</strong> cumpla todas las condiciones:</p>
<pre class="inline">{ reviews: { $elemMatch: { score: { $gte: 9 }, platform: 'web' } } }</pre>
<p>También sirve con arrays de valores simples: <code>{ scores: { $elemMatch: { $gte: 80, $lt: 85 } } }</code> exige que un mismo número esté en el rango.</p>
<div class="complement"><strong>Complemento.</strong> <code>$all</code> exige que el array contenga todos los valores indicados, en cualquier orden: <code>{ genres: { $all: ['Animation', 'Comedy'] } }</code>. <code>$size</code> compara la longitud del array: <code>{ directors: { $size: 2 } }</code>.</div>`,
      examples: [
        { title: 'El array contiene un valor', code: `db.movies.find({ genres: 'Animation' }, { title: 1, genres: 1, _id: 0 })`, run: true },
        { title: 'El array es exactamente ese', code: `db.movies.find({ genres: ['Crime', 'Drama'] }, { title: 1, genres: 1, _id: 0 })`, run: true },
        { title: 'Dot notation: condiciones en elementos distintos', code: `db.movies.countDocuments({ 'reviews.score': { $gte: 9 }, 'reviews.platform': 'web' })`, run: true },
        { title: '$elemMatch: condiciones en el mismo elemento', code: `db.movies.countDocuments({ reviews: { $elemMatch: { score: { $gte: 9 }, platform: 'web' } } })`, run: true },
      ],
      exercises: [
        {
          id: '2.4-1', type: 'choice', prompt: "¿Qué documentos devuelve <code>db.movies.find({ genres: ['Drama'] })</code>?",
          options: [
            { text: 'Todos los que incluyen Drama entre sus géneros', correct: false, why: "Eso sería { genres: 'Drama' } (sin corchetes)." },
            { text: "Solo aquellos cuyo array genres es exactamente ['Drama']", correct: true, why: 'Comparar con un array exige el array completo y en el mismo orden (The Shawshank Redemption y Roma).' },
            { text: 'Los que tienen Drama en la primera posición', correct: false, why: "Eso sería { 'genres.0': 'Drama' }." },
            { text: 'Ninguno: es un error de sintaxis', correct: false, why: 'Es un filtro válido.' },
          ],
        },
        {
          id: '2.4-2', type: 'query', prompt: 'Encuentra los documentos cuyo array <code>genres</code> sea exactamente <code>["Crime", "Drama"]</code>. Devuelve <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ genres: ['Crime', 'Drama'] }, { title: 1, _id: 0 })`,
        },
        {
          id: '2.4-3', type: 'query', prompt: 'Encuentra las películas con al menos una review que tenga, <strong>a la vez</strong>, <code>score</code> mayor o igual que 9 y <code>platform</code> igual a <code>"mobile"</code>. Devuelve <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ reviews: { $elemMatch: { score: { $gte: 9 }, platform: 'mobile' } } }, { title: 1, _id: 0 })`,
          mustInclude: ['$elemMatch'],
          explain: 'Sin $elemMatch, la puntuación y la plataforma podrían venir de reviews distintas.',
        },
        {
          id: '2.4-4', type: 'choice', prompt: "Alien tiene <code>reviews: [{ user: 'luis', score: 9, platform: 'web' }, { user: 'ana', score: 3, platform: 'mobile' }]</code>. ¿Qué filtro lo devuelve?",
          options: [
            { text: "{ 'reviews.score': { $lt: 5 }, 'reviews.platform': 'web' }", correct: true, why: 'Cada condición puede cumplirse en una review distinta: 3 < 5 (ana) y platform web (luis).' },
            { text: "{ reviews: { $elemMatch: { score: { $lt: 5 }, platform: 'web' } } }", correct: false, why: 'Ninguna review tiene a la vez score < 5 y platform web.' },
            { text: "{ reviews: { score: 3, platform: 'web' } }", correct: false, why: 'Busca un elemento idéntico a { score: 3, platform: "web" }.' },
            { text: "{ 'reviews.platform': 'tv' }", correct: false, why: 'Ninguna review es de tv.' },
          ],
        },
        {
          id: '2.4-5', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Con <code>$all</code>, encuentra los documentos cuyo <code>genres</code> contenga tanto <code>"Animation"</code> como <code>"Comedy"</code>. Devuelve <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ genres: { $all: ['Animation', 'Comedy'] } }, { title: 1, _id: 0 })`,
          mustInclude: ['$all'],
        },
      ],
    },
    {
      id: '2.5', module: 2, title: 'Operadores lógicos',
      source: 'Exam Guide · Section 2, objetivo 2.13',
      objectives: ['2.13'],
      summary: 'AND implícito, $and, $or, $nor y $not.',
      content: `
<ul>
  <li><strong>AND implícito</strong>: varias condiciones en el mismo filtro se combinan con AND: <code>{ year: 1994, rated: 'R' }</code>.</li>
  <li><code>$and: [ {...}, {...} ]</code>: AND explícito. Es necesario cuando repites el mismo operador o campo, por ejemplo para combinar dos <code>$or</code>, porque un objeto JavaScript no puede tener dos claves iguales (la segunda pisaría a la primera).</li>
  <li><code>$or: [ {...}, {...} ]</code>: al menos una condición se cumple.</li>
  <li><code>$nor: [ {...}, {...} ]</code>: ninguna se cumple (incluye documentos sin esos campos).</li>
  <li><code>$not</code> va dentro de un campo y niega un operador: <code>{ 'imdb.rating': { $not: { $gte: 8 } } }</code>. Devuelve también los documentos <strong>sin</strong> el campo.</li>
  <li><code>$and</code>, <code>$or</code> y <code>$nor</code> reciben un <strong>array</strong> no vacío de expresiones.</li>
</ul>`,
      examples: [
        { title: 'AND implícito', code: `db.movies.find({ year: 1994, rated: 'R' }, { title: 1, _id: 0 })`, run: true },
        { title: '$or', code: `db.movies.find({ $or: [ { year: { $lt: 1950 } }, { 'imdb.rating': { $lt: 5 } } ] }, { title: 1, year: 1, _id: 0 })`, run: true },
        {
          title: '$and para combinar dos $or',
          code: `db.movies.find({
  $and: [
    { $or: [ { directors: 'Christopher Nolan' }, { directors: 'Denis Villeneuve' } ] },
    { $or: [ { year: { $gte: 2020 } }, { runtime: { $lt: 150 } } ] }
  ]
}, { title: 1, year: 1, runtime: 1, _id: 0 })`,
          run: true,
        },
        { title: '$nor', code: `db.movies.find({ $nor: [ { countries: 'USA' }, { countries: 'UK' } ] }, { title: 1, countries: 1, _id: 0 })`, run: true },
      ],
      exercises: [
        {
          id: '2.5-1', type: 'query', prompt: 'Encuentra los documentos estrenados antes de 1950 <strong>o</strong> con <code>imdb.rating</code> menor que 5. Devuelve <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ $or: [ { year: { $lt: 1950 } }, { 'imdb.rating': { $lt: 5 } } ] }, { title: 1, _id: 0 })`,
          mustInclude: ['$or'],
        },
        {
          id: '2.5-2', type: 'query', prompt: 'Encuentra los documentos cuyo <code>genres</code> incluya <code>"Sci-Fi"</code> o <code>"Fantasy"</code>, <strong>y</strong> cuyo <code>rated</code> sea <code>"PG"</code> o <code>"PG-13"</code>. Usa <code>$and</code> con dos <code>$or</code>. Devuelve <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({ $and: [

] }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ $and: [
  { $or: [ { genres: 'Sci-Fi' }, { genres: 'Fantasy' } ] },
  { $or: [ { rated: 'PG' }, { rated: 'PG-13' } ] }
] }, { title: 1, _id: 0 })`,
          explain: "Una alternativa equivalente: { genres: { $in: ['Sci-Fi', 'Fantasy'] }, rated: { $in: ['PG', 'PG-13'] } }.",
        },
        {
          id: '2.5-3', type: 'choice', multi: true, prompt: "¿Qué filtros equivalen a <code>{ year: 1994, rated: 'R' }</code>? (elige 2)",
          options: [
            { text: "{ $and: [ { year: 1994 }, { rated: 'R' } ] }", correct: true, why: 'Es el AND explícito de las dos condiciones.' },
            { text: "{ $or: [ { year: 1994 }, { rated: 'R' } ] }", correct: false, why: 'Basta con que se cumpla una.' },
            { text: "{ year: { $eq: 1994 }, rated: { $eq: 'R' } }", correct: true, why: '$eq es la forma explícita de la igualdad.' },
            { text: "{ $nor: [ { year: 1994 }, { rated: 'R' } ] }", correct: false, why: 'Exige que no se cumpla ninguna.' },
          ],
        },
        {
          id: '2.5-4', type: 'choice', prompt: '¿Por qué este filtro no hace lo que parece en mongosh?',
          code: `db.movies.find({
  $or: [ { genres: 'Sci-Fi' }, { genres: 'Fantasy' } ],
  $or: [ { rated: 'PG' }, { rated: 'PG-13' } ]
})`,
          options: [
            { text: 'Porque $or no admite arrays', correct: false, why: '$or siempre recibe un array.' },
            { text: 'Porque la segunda clave $or sustituye a la primera y solo se aplica el filtro de rated', correct: true, why: 'En un objeto JavaScript no puede haber claves repetidas: hay que envolverlas en $and.' },
            { text: 'Porque MongoDB combina los dos $or con OR', correct: false, why: 'La primera condición ni siquiera llega al servidor.' },
            { text: 'Funciona correctamente', correct: false, why: 'Se pierde la primera condición.' },
          ],
        },
        {
          id: '2.5-5', type: 'query', prompt: "Con <code>$not</code>, encuentra los documentos cuyo <code>imdb.rating</code> <strong>no</strong> sea mayor o igual que 8 (incluidos los que no tienen rating). Devuelve <code>title</code>, sin <code>_id</code>.",
          starter: `db.movies.find({  }, { title: 1, _id: 0 })`,
          solution: `db.movies.find({ 'imdb.rating': { $not: { $gte: 8 } } }, { title: 1, _id: 0 })`,
          mustInclude: ['$not'],
          explain: 'A diferencia de { $lt: 8 }, $not también devuelve Project Hail Mary, que no tiene imdb.',
        },
      ],
    },
    {
      id: '2.6', module: 2, title: 'Reemplazar un documento completo',
      source: 'Exam Guide · Section 2, objetivo 2.2',
      objectives: ['2.2'],
      summary: 'replaceOne: qué devuelve y cómo queda el documento.',
      content: `
<p>Cuando la actualización es <strong>un documento completo sin operadores</strong>, se reemplaza el documento entero con <code>replaceOne(filtro, reemplazo, opciones)</code>.</p>
<ul>
  <li>Se sustituye el <strong>primer</strong> documento que cumple el filtro.</li>
  <li>El documento resultante tiene <strong>solo</strong> los campos del reemplazo, más el mismo <code>_id</code>. Los demás campos desaparecen.</li>
  <li>El <code>_id</code> es inmutable: si el reemplazo trae un <code>_id</code> distinto, la operación falla.</li>
  <li>El reemplazo no puede contener operadores (<code>$set</code>…). Al revés, <code>updateOne</code>/<code>updateMany</code> <strong>exigen</strong> operadores: pasarles un documento sin ellos da <code>Update document requires atomic operators</code>.</li>
  <li>Salida: <code>{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 }</code>. Si nada coincide, <code>matchedCount</code> y <code>modifiedCount</code> son 0.</li>
</ul>`,
      examples: [
        { title: 'Reemplazar Cats', code: `db.movies.replaceOne({ title: 'Cats' }, { title: 'Cats', year: 2019, status: 'archived' })`, run: true },
        {
          title: 'Cómo queda el documento',
          code: `db.movies.replaceOne({ title: 'Cats' }, { title: 'Cats', year: 2019, status: 'archived' })
db.movies.findOne({ title: 'Cats' })`,
          run: true,
        },
        { title: 'Error: updateOne sin operadores', code: `db.movies.updateOne({ title: 'Cats' }, { title: 'Cats', status: 'archived' })`, run: true, expectError: true },
        { title: 'Ningún documento coincide', code: `db.movies.replaceOne({ title: 'Nope' }, { title: 'Nope' })`, run: true },
      ],
      exercises: [
        {
          id: '2.6-1', type: 'choice', prompt: '¿Cómo queda el documento después de este comando?',
          code: `// Before
{ _id: 40, title: 'Cats', year: 2019, rated: 'PG', imdb: { rating: 2.8 } }

db.movies.replaceOne({ title: 'Cats' }, { title: 'Cats', status: 'archived' })`,
          options: [
            { text: "{ _id: 40, title: 'Cats', year: 2019, rated: 'PG', imdb: { rating: 2.8 }, status: 'archived' }", correct: false, why: 'Eso haría $set; replaceOne descarta los campos que no están en el reemplazo.' },
            { text: "{ _id: 40, title: 'Cats', status: 'archived' }", correct: true, why: 'Quedan los campos del reemplazo y el mismo _id.' },
            { text: "{ title: 'Cats', status: 'archived' }", correct: false, why: 'El _id se conserva siempre.' },
            { text: 'Da error porque faltan campos', correct: false, why: 'No hay esquema obligatorio.' },
          ],
        },
        {
          id: '2.6-2', type: 'query', prompt: 'Reemplaza el documento de <code>Cats</code> por <code>{ title: "Cats", year: 2019, status: "archived" }</code>.',
          starter: `db.movies.replaceOne({  }, {  })`,
          solution: `db.movies.replaceOne({ title: 'Cats' }, { title: 'Cats', year: 2019, status: 'archived' })`,
        },
        {
          id: '2.6-3', type: 'choice', prompt: "¿Qué devuelve <code>db.movies.replaceOne({ title: 'Nope' }, { title: 'Nope' })</code> si no existe ninguna película con ese título?",
          options: [
            { text: '{ acknowledged: true, insertedId: null, matchedCount: 0, modifiedCount: 0, upsertedCount: 0 }', correct: true, why: 'Sin upsert, si nada coincide no cambia nada.' },
            { text: '{ acknowledged: true, insertedId: ObjectId(...), upsertedCount: 1 }', correct: false, why: 'Solo insertaría con { upsert: true }.' },
            { text: 'Un error "document not found"', correct: false, why: 'No coincidir no es un error.' },
            { text: 'null', correct: false, why: 'replaceOne siempre devuelve un resultado de escritura.' },
          ],
        },
        {
          id: '2.6-4', type: 'choice', prompt: "¿Qué ocurre con <code>db.movies.replaceOne({ title: 'Up' }, { _id: 999, title: 'Up' })</code>?",
          options: [
            { text: 'Se cambia el _id a 999', correct: false, why: 'El _id no se puede modificar.' },
            { text: 'Falla porque el _id es inmutable', correct: true, why: 'El reemplazo no puede alterar el _id del documento.' },
            { text: 'Se inserta un documento nuevo con _id 999', correct: false, why: 'replaceOne no inserta sin upsert.' },
            { text: 'Se ignora el _id del reemplazo', correct: false, why: 'MongoDB devuelve un error.' },
          ],
        },
      ],
    },
    {
      id: '2.7', module: 2, title: 'Actualizar con $set (uno y varios documentos)',
      source: 'Exam Guide · Section 2, objetivos 2.3 y 2.5',
      objectives: ['2.3', '2.5'],
      summary: 'updateOne y updateMany con $set; matchedCount y modifiedCount.',
      complements: ['Operadores $inc, $push y $unset'],
      content: `
<ul>
  <li><code>updateOne(filtro, { $set: {...} })</code> modifica el <strong>primer</strong> documento que coincide; <code>updateMany</code>, <strong>todos</strong>.</li>
  <li><code>$set</code> cambia el valor de un campo o lo <strong>crea</strong> si no existe. El resto del documento se mantiene.</li>
  <li>Con dot notation cambias un campo anidado sin tocar sus hermanos: <code>{ $set: { 'imdb.rating': 8.1 } }</code>. En cambio, <code>{ $set: { imdb: { rating: 8.1 } } }</code> sustituye el subdocumento completo y elimina <code>votes</code>.</li>
  <li>Salida: <code>{ acknowledged, insertedId: null, matchedCount, modifiedCount, upsertedCount }</code>. Si el valor ya era el mismo, el documento coincide pero no se modifica (<code>modifiedCount: 0</code>).</li>
</ul>
<div class="complement"><strong>Complemento.</strong> Otros operadores de actualización habituales: <code>$inc</code> (suma), <code>$unset</code> (elimina un campo), <code>$push</code> (añade al final de un array) y <code>$pull</code> (quita elementos de un array).</div>`,
      examples: [
        { title: 'updateOne con $set en un campo anidado', code: `db.movies.updateOne({ title: 'Dune' }, { $set: { 'imdb.rating': 8.1 } })`, run: true },
        { title: 'updateMany', code: `db.movies.updateMany({ year: { $lt: 1980 } }, { $set: { classic: true } })`, run: true },
        {
          title: 'modifiedCount 0 si el valor no cambia',
          code: `db.movies.updateOne({ title: 'Coco' }, { $set: { rated: 'PG' } })`,
          run: true,
        },
        { title: 'Complemento: $inc y $push', code: `db.movies.updateOne({ title: 'Up' }, { $inc: { 'awards.wins': 1 }, $push: { reviews: { user: 'ana', score: 8, platform: 'web' } } })`, run: true },
      ],
      exercises: [
        {
          id: '2.7-1', type: 'query', prompt: 'Cambia a <code>8.1</code> el <code>imdb.rating</code> de <code>Dune</code>, sin perder <code>imdb.votes</code>.',
          starter: `db.movies.updateOne({  }, {  })`,
          solution: `db.movies.updateOne({ title: 'Dune' }, { $set: { 'imdb.rating': 8.1 } })`,
          explain: "Con { $set: { imdb: { rating: 8.1 } } } perderías votes: compruébalo.",
        },
        {
          id: '2.7-2', type: 'query', prompt: 'Añade el campo <code>classic: true</code> a todos los documentos con <code>year</code> menor que 1980.',
          starter: `db.movies.updateMany({  }, {  })`,
          solution: `db.movies.updateMany({ year: { $lt: 1980 } }, { $set: { classic: true } })`,
          method: 'updateMany',
        },
        {
          id: '2.7-3', type: 'choice', prompt: "Dune tiene <code>imdb: { rating: 8.0, votes: 850000 }</code>. ¿Cómo queda tras <code>updateOne({ title: 'Dune' }, { $set: { imdb: { rating: 8.1 } } })</code>?",
          options: [
            { text: 'imdb: { rating: 8.1, votes: 850000 }', correct: false, why: 'Eso se consigue con dot notation: imdb.rating.' },
            { text: 'imdb: { rating: 8.1 }', correct: true, why: '$set sobre imdb sustituye el subdocumento entero.' },
            { text: 'Da error porque imdb ya existe', correct: false, why: '$set sobrescribe sin problema.' },
            { text: 'imdb: [ { rating: 8.0, votes: 850000 }, { rating: 8.1 } ]', correct: false, why: '$set no crea arrays.' },
          ],
        },
        {
          id: '2.7-4', type: 'choice', prompt: "Hay 2 películas con <code>rated: 'G'</code>. Ejecutas dos veces <code>db.movies.updateMany({ rated: 'G' }, { $set: { family: true } })</code>. ¿Qué devuelve la segunda ejecución?",
          options: [
            { text: 'matchedCount: 2, modifiedCount: 2', correct: false, why: 'Esa es la salida de la primera ejecución.' },
            { text: 'matchedCount: 2, modifiedCount: 0', correct: true, why: 'Los documentos coinciden, pero family ya valía true: no hay cambios.' },
            { text: 'matchedCount: 0, modifiedCount: 0', correct: false, why: 'El filtro sigue coincidiendo con 2 documentos.' },
            { text: 'Un error por campo duplicado', correct: false, why: '$set no falla si el campo existe.' },
          ],
        },
        {
          id: '2.7-5', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Con <code>$push</code>, añade a <code>Up</code> la review <code>{ user: "ana", score: 8, platform: "web" }</code> (Up todavía no tiene el campo <code>reviews</code>).',
          starter: `db.movies.updateOne({ title: 'Up' }, {  })`,
          solution: `db.movies.updateOne({ title: 'Up' }, { $push: { reviews: { user: 'ana', score: 8, platform: 'web' } } })`,
          mustInclude: ['$push'],
          explain: 'Si el array no existe, $push lo crea con ese elemento.',
        },
      ],
    },
    {
      id: '2.8', module: 2, title: 'Upsert: actualizar o insertar',
      source: 'Exam Guide · Section 2, objetivo 2.4',
      objectives: ['2.4'],
      summary: 'La opción upsert en updateOne, updateMany y replaceOne.',
      complements: ['Operador $setOnInsert'],
      content: `
<p>Con <code>{ upsert: true }</code> como tercer argumento:</p>
<ul>
  <li>Si algún documento coincide con el filtro, se actualiza con normalidad.</li>
  <li>Si <strong>ninguno coincide</strong>, se <strong>inserta</strong> un documento nuevo, formado por los campos de igualdad del filtro más los cambios de la actualización.</li>
  <li>La salida incluye <code>upsertedCount: 1</code> y el <code>upsertedId</code> del documento creado.</li>
  <li>Funciona con <code>updateOne</code>, <code>updateMany</code>, <code>replaceOne</code> y <code>findOneAndUpdate</code>.</li>
</ul>
<pre class="inline">db.movies.updateOne(
  { title: 'Wall-E' },          // filter: who to update
  { $set: { year: 2008 } },     // changes
  { upsert: true }              // insert if nothing matches
)</pre>
<div class="complement"><strong>Complemento.</strong> <code>$setOnInsert</code> solo asigna sus campos cuando el upsert inserta un documento nuevo; si encuentra uno, los ignora.</div>`,
      examples: [
        { title: 'Upsert que inserta', code: `db.movies.updateOne({ title: 'Wall-E' }, { $set: { year: 2008, rated: 'G' } }, { upsert: true })`, run: true },
        {
          title: 'El documento insertado',
          code: `db.movies.updateOne({ title: 'Wall-E' }, { $set: { year: 2008, rated: 'G' } }, { upsert: true })
db.movies.findOne({ title: 'Wall-E' })`,
          run: true,
        },
        { title: 'Upsert que encuentra el documento: solo actualiza', code: `db.movies.updateOne({ title: 'Coco' }, { $set: { rated: 'PG' } }, { upsert: true })`, run: true },
      ],
      exercises: [
        {
          id: '2.8-1', type: 'query', prompt: 'Actualiza la película <code>Wall-E</code> para que tenga <code>year: 2008</code> y <code>rated: "G"</code>. Si no existe, debe crearse.',
          starter: `db.movies.updateOne({  }, {  }, {  })`,
          solution: `db.movies.updateOne({ title: 'Wall-E' }, { $set: { year: 2008, rated: 'G' } }, { upsert: true })`,
          mustInclude: ['upsert'],
        },
        {
          id: '2.8-2', type: 'choice', prompt: "No existe ninguna película titulada Wall-E. ¿Qué documento crea este comando?",
          code: `db.movies.updateOne(
  { title: 'Wall-E', year: 2008 },
  { $set: { rated: 'G' } },
  { upsert: true }
)`,
          options: [
            { text: "{ _id: ObjectId(...), rated: 'G' }", correct: false, why: 'También se copian los campos de igualdad del filtro.' },
            { text: "{ _id: ObjectId(...), title: 'Wall-E', year: 2008, rated: 'G' }", correct: true, why: 'Igualdades del filtro + $set + un _id nuevo.' },
            { text: 'Ninguno: updateOne nunca inserta', correct: false, why: 'Con upsert: true sí inserta.' },
            { text: "{ title: 'Wall-E', year: 2008 }", correct: false, why: 'Falta rated y el _id.' },
          ],
        },
        {
          id: '2.8-3', type: 'fill', prompt: 'Completa la opción para que el documento se cree si no existe.',
          template: "db.movies.updateOne({ title: 'Wall-E' }, { $set: { year: 2008 } }, { ___: true })", answers: [['upsert']],
          explain: 'La opción se llama upsert (update + insert).',
        },
        {
          id: '2.8-4', type: 'choice', prompt: "¿Qué devuelve <code>db.movies.updateOne({ title: 'Coco' }, { $set: { rated: 'G' } }, { upsert: true })</code>, si Coco existe con rated 'PG'?",
          options: [
            { text: 'matchedCount: 1, modifiedCount: 1, upsertedCount: 0', correct: true, why: 'Coco existe: se actualiza y no se inserta nada.' },
            { text: 'matchedCount: 0, modifiedCount: 0, upsertedCount: 1', correct: false, why: 'Solo inserta si nada coincide.' },
            { text: 'matchedCount: 1, modifiedCount: 1, upsertedCount: 1', correct: false, why: 'No actualiza e inserta a la vez.' },
            { text: 'Un error por documento duplicado', correct: false, why: 'No se intenta ningún insert.' },
          ],
        },
      ],
    },
    {
      id: '2.9', module: 2, title: 'findAndModify y la concurrencia',
      source: 'Exam Guide · Section 2, objetivo 2.6',
      objectives: ['2.6'],
      summary: 'findOneAndUpdate / findAndModify: devolución del documento y operaciones simultáneas.',
      complements: ['findOneAndDelete y findOneAndReplace'],
      content: `
<p><code>findAndModify</code> busca un documento, lo modifica (o lo borra) y lo <strong>devuelve</strong>, todo en una operación <strong>atómica</strong>. En mongosh hay dos formas:</p>
<pre class="inline">db.movies.findOneAndUpdate(filter, update, { sort, projection, upsert, returnDocument: 'after' })
db.movies.findAndModify({ query, sort, update, new: true, upsert, remove, fields })</pre>
<ul>
  <li>Por defecto devuelve el documento <strong>antes</strong> del cambio. Para el documento modificado usa <code>returnDocument: 'after'</code> (findOneAndUpdate) o <code>new: true</code> (findAndModify).</li>
  <li>Si varios documentos coinciden, modifica solo uno: el primero según <code>sort</code>.</li>
  <li>Si nada coincide, devuelve <code>null</code> (o inserta, con <code>upsert: true</code>).</li>
</ul>
<p><strong>Concurrencia.</strong> Las escrituras sobre un mismo documento son atómicas y se ejecutan una tras otra. Si dos clientes lanzan a la vez un <code>findAndModify</code> sobre el mismo documento:</p>
<ul>
  <li>Con un <code>$inc</code>, se aplican los dos incrementos; cada cliente recibe un valor distinto.</li>
  <li>Si el filtro excluye documentos ya modificados (p. ej. <code>{ status: 'free' }</code> → <code>$set: { status: 'taken' }</code>), solo el primero consigue el documento; el segundo recibe otro que cumpla el filtro o <code>null</code>.</li>
</ul>
<p>Hacer <code>find</code> y después <code>update</code> por separado no es atómico: otro cliente puede modificar el documento entre las dos operaciones.</p>
<div class="complement"><strong>Complemento.</strong> <code>findOneAndDelete(filtro)</code> borra y devuelve un documento; <code>findOneAndReplace(filtro, reemplazo)</code> lo reemplaza y devuelve.</div>`,
      examples: [
        { title: 'Por defecto devuelve el documento anterior', code: `db.movies.findOneAndUpdate({ title: 'Coco' }, { $inc: { num_mflix_comments: 1 } }, { projection: { title: 1, num_mflix_comments: 1, _id: 0 } })`, run: true },
        { title: "returnDocument: 'after' devuelve el modificado", code: `db.movies.findOneAndUpdate({ title: 'Coco' }, { $inc: { num_mflix_comments: 1 } }, { projection: { title: 1, num_mflix_comments: 1, _id: 0 }, returnDocument: 'after' })`, run: true },
        {
          title: 'Dos clientes seguidos sobre el mismo documento (simulación)',
          code: `db.movies.findAndModify({ query: { title: 'Coco' }, update: { $inc: { num_mflix_comments: 1 } }, new: true, fields: { num_mflix_comments: 1, _id: 0 } })
db.movies.findAndModify({ query: { title: 'Coco' }, update: { $inc: { num_mflix_comments: 1 } }, new: true, fields: { num_mflix_comments: 1, _id: 0 } })`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '2.9-1', type: 'query', prompt: "Incrementa en 1 el <code>num_mflix_comments</code> de <code>Coco</code> y devuelve el documento <strong>ya modificado</strong>, con solo <code>title</code> y <code>num_mflix_comments</code> (sin <code>_id</code>).",
          starter: `db.movies.findOneAndUpdate({  }, {  }, {  })`,
          solution: `db.movies.findOneAndUpdate({ title: 'Coco' }, { $inc: { num_mflix_comments: 1 } }, { projection: { title: 1, num_mflix_comments: 1, _id: 0 }, returnDocument: 'after' })`,
          explain: "También vale findAndModify({ query: ..., update: ..., new: true, fields: ... }).",
        },
        {
          id: '2.9-2', type: 'choice', prompt: 'Coco tiene <code>num_mflix_comments: 3</code>. Dos clientes ejecutan <strong>a la vez</strong> el comando siguiente. ¿Qué ocurre?',
          code: `db.movies.findAndModify({
  query: { title: 'Coco' },
  update: { $inc: { num_mflix_comments: 1 } },
  new: true
})`,
          options: [
            { text: 'Ambos reciben 4 y el valor final es 4', correct: false, why: 'Las escrituras sobre un documento no se pisan: se aplican las dos.' },
            { text: 'Uno recibe 4, el otro 5, y el valor final es 5', correct: true, why: 'Se ejecutan una tras otra de forma atómica; cada uno ve su propio resultado.' },
            { text: 'Uno de los dos recibe un error de concurrencia', correct: false, why: 'MongoDB no rechaza la segunda operación.' },
            { text: 'Ambos reciben 3 y el valor final es 5', correct: false, why: 'Con new: true se devuelve el documento modificado.' },
          ],
        },
        {
          id: '2.9-3', type: 'choice', prompt: "¿Qué devuelve <code>db.movies.findOneAndUpdate({ title: 'Up' }, { $set: { rated: 'G' } })</code> (Up tenía rated 'PG')?",
          options: [
            { text: "El documento de Up con rated: 'PG'", correct: true, why: 'Sin returnDocument: "after", devuelve el documento anterior al cambio.' },
            { text: "El documento de Up con rated: 'G'", correct: false, why: 'Solo con returnDocument: "after" (o new: true en findAndModify).' },
            { text: '{ matchedCount: 1, modifiedCount: 1 }', correct: false, why: 'Eso devuelve updateOne, no findOneAndUpdate.' },
            { text: 'null', correct: false, why: 'null solo si ningún documento coincide.' },
          ],
        },
        {
          id: '2.9-4', type: 'choice', prompt: 'La colección <code>tickets</code> tiene un único documento con <code>status: "free"</code>. Dos clientes ejecutan a la vez <code>db.tickets.findOneAndUpdate({ status: "free" }, { $set: { status: "taken" } })</code>. ¿Cuál es el resultado?',
          options: [
            { text: 'Los dos reciben el mismo ticket', correct: false, why: 'La operación es atómica: el segundo ya no ve el ticket como free.' },
            { text: 'Uno recibe el ticket y el otro recibe null', correct: true, why: 'Tras la primera operación ningún documento cumple status: "free".' },
            { text: 'Los dos reciben null', correct: false, why: 'El primero sí encuentra el ticket.' },
            { text: 'Se crean dos tickets tomados', correct: false, why: 'No hay upsert ni inserción.' },
          ],
        },
        {
          id: '2.9-5', type: 'query', prompt: "Con <code>findAndModify</code>, marca con <code>flagged: true</code> la película con <strong>menor</strong> <code>imdb.rating</code> (entre las que tienen rating) y devuelve el documento modificado con solo <code>title</code> y <code>flagged</code> (sin <code>_id</code>).",
          starter: `db.movies.findAndModify({
  query: {  },
  sort: {  },
  update: {  },
  new: true,
  fields: { title: 1, flagged: 1, _id: 0 }
})`,
          solution: `db.movies.findAndModify({
  query: { 'imdb.rating': { $exists: true } },
  sort: { 'imdb.rating': 1 },
  update: { $set: { flagged: true } },
  new: true,
  fields: { title: 1, flagged: 1, _id: 0 }
})`,
          explain: 'sort decide qué documento se modifica cuando varios cumplen el filtro.',
        },
      ],
    },
    {
      id: '2.10', module: 2, title: 'Borrar documentos',
      source: 'Exam Guide · Section 2, objetivo 2.7',
      objectives: ['2.7'],
      summary: 'deleteOne y deleteMany.',
      complements: ['drop() frente a deleteMany({})'],
      content: `
<ul>
  <li><code>deleteOne(filtro)</code> borra el <strong>primer</strong> documento que coincide.</li>
  <li><code>deleteMany(filtro)</code> borra <strong>todos</strong> los que coinciden.</li>
  <li><code>deleteMany({})</code> vacía la colección, pero la colección y sus índices siguen existiendo.</li>
  <li>Salida: <code>{ acknowledged: true, deletedCount: n }</code>.</li>
  <li>Para borrar un documento concreto, lo más seguro es filtrar por <code>_id</code>.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>db.coleccion.drop()</code> elimina la colección entera, incluidos sus índices. <code>remove()</code> es un método antiguo; usa deleteOne/deleteMany.</div>`,
      examples: [
        { title: 'deleteOne', code: `db.movies.deleteOne({ title: 'Cats' })`, run: true },
        { title: 'deleteMany', code: `db.comments.deleteMany({ email: 'luis.mendez@example.com' })`, run: true },
        { title: 'deleteOne con un filtro que coincide con varios', code: `db.movies.deleteOne({ rated: 'R' })`, run: true },
      ],
      exercises: [
        {
          id: '2.10-1', type: 'query', prompt: 'Borra todos los comentarios con <code>email</code> igual a <code>"luis.mendez@example.com"</code>.',
          starter: `db.comments.deleteMany({  })`,
          solution: `db.comments.deleteMany({ email: 'luis.mendez@example.com' })`,
        },
        {
          id: '2.10-2', type: 'query', prompt: 'Borra la película con título <code>Cats</code>.',
          starter: `db.movies.deleteOne({  })`,
          solution: `db.movies.deleteOne({ title: 'Cats' })`,
        },
        {
          id: '2.10-3', type: 'choice', prompt: "Hay 15 películas con <code>rated: 'R'</code>. ¿Cuántas borra <code>db.movies.deleteOne({ rated: 'R' })</code>?",
          options: [
            { text: '0, porque el filtro es ambiguo', correct: false, why: 'No es un error que coincidan varios.' },
            { text: '1', correct: true, why: 'deleteOne borra solo el primer documento que coincide.' },
            { text: '15', correct: false, why: 'Eso haría deleteMany.' },
            { text: 'Da error', correct: false, why: 'Es un comando válido.' },
          ],
        },
        {
          id: '2.10-4', type: 'choice', prompt: '¿Qué diferencia hay entre <code>db.comments.deleteMany({})</code> y <code>db.comments.drop()</code>?',
          options: [
            { text: 'Ninguna', correct: false, why: 'drop elimina también la colección y sus índices.' },
            { text: 'deleteMany({}) borra los documentos pero conserva la colección y sus índices; drop() elimina la colección entera', correct: true, why: 'drop es un Complemento: no aparece en la guía del examen.' },
            { text: 'deleteMany({}) no borra nada porque el filtro está vacío', correct: false, why: 'Un filtro vacío coincide con todos los documentos.' },
            { text: 'drop() solo borra los índices', correct: false, why: 'Borra la colección completa.' },
          ],
        },
        {
          id: '2.10-5', type: 'fill', prompt: 'Completa para borrar todos los comentarios de la película Coco.',
          template: "db.comments.___({ movie_id: ObjectId('573a1390f29313caabcd0017') })", answers: [['deleteMany']],
          explain: 'Coco tiene varios comentarios: deleteMany los borra todos.',
        },
      ],
    },
    {
      id: '2.11', module: 2, title: 'Ordenar y limitar: sort y limit',
      source: 'Exam Guide · Section 2, objetivo 2.14',
      objectives: ['2.14'],
      summary: 'Orden de los resultados, límites y orden de aplicación.',
      complements: ['skip() para paginar'],
      content: `
<ul>
  <li><code>sort({ campo: 1 })</code> ordena ascendente; <code>-1</code>, descendente. Con varios campos, el segundo desempata al primero: <code>sort({ year: -1, title: 1 })</code>.</li>
  <li><code>limit(n)</code> devuelve como máximo <em>n</em> documentos.</li>
  <li>El servidor aplica siempre <strong>sort → skip → limit</strong>, en ese orden, aunque en el código escribas <code>.limit(2).sort(...)</code>.</li>
  <li>En orden ascendente, los documentos sin el campo (o con null) van <strong>primero</strong>.</li>
  <li>Las cadenas se comparan por código de carácter: las mayúsculas van antes que las minúsculas.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>skip(n)</code> omite los <em>n</em> primeros resultados. Para paginar: <code>skip((pagina - 1) * tamaño).limit(tamaño)</code>, siempre con un <code>sort</code> estable.</div>`,
      examples: [
        { title: 'Las 3 mejor valoradas', code: `db.movies.find({}, { title: 1, 'imdb.rating': 1, _id: 0 }).sort({ 'imdb.rating': -1 }).limit(3)`, run: true },
        { title: 'Orden por dos campos', code: `db.movies.find({ year: { $gte: 2017 } }, { title: 1, year: 1, _id: 0 }).sort({ year: -1, title: 1 })`, run: true },
        { title: 'limit antes que sort en el código: el resultado es el mismo', code: `db.movies.find({ year: 1994 }, { title: 1, _id: 0 }).limit(2).sort({ title: 1 })`, run: true },
        { title: 'Complemento: skip para la página 2', code: `db.movies.find({}, { title: 1, _id: 0 }).sort({ title: 1 }).skip(5).limit(5)`, run: true },
      ],
      exercises: [
        {
          id: '2.11-1', type: 'query', prompt: 'Devuelve los 3 documentos con mayor <code>imdb.rating</code>, de mayor a menor. Proyecta <code>title</code> e <code>imdb.rating</code>, sin <code>_id</code>.',
          starter: `db.movies.find({}, { title: 1, 'imdb.rating': 1, _id: 0 })`,
          solution: `db.movies.find({}, { title: 1, 'imdb.rating': 1, _id: 0 }).sort({ 'imdb.rating': -1 }).limit(3)`,
        },
        {
          id: '2.11-2', type: 'query', prompt: 'Devuelve los 2 documentos con menor <code>runtime</code>, de menor a mayor. Proyecta <code>title</code> y <code>runtime</code>, sin <code>_id</code>.',
          starter: `db.movies.find({}, { title: 1, runtime: 1, _id: 0 })`,
          solution: `db.movies.find({}, { title: 1, runtime: 1, _id: 0 }).sort({ runtime: 1 }).limit(2)`,
        },
        {
          id: '2.11-3', type: 'choice', prompt: 'Las películas de 1994 son The Shawshank Redemption, Pulp Fiction, Forrest Gump y The Lion King. ¿Qué devuelve este comando?',
          code: `db.movies.find({ year: 1994 }, { title: 1, _id: 0 }).limit(2).sort({ title: 1 })`,
          options: [
            { text: 'The Shawshank Redemption y Pulp Fiction (los 2 primeros insertados, ordenados)', correct: false, why: 'El orden en el código no importa: primero se ordena y luego se limita.' },
            { text: 'Forrest Gump y Pulp Fiction', correct: true, why: 'Se ordenan los 4 por título y se toman los 2 primeros.' },
            { text: 'The Lion King y The Shawshank Redemption', correct: false, why: 'Esos son los 2 últimos en orden ascendente.' },
            { text: 'Un error: sort debe ir antes que limit', correct: false, why: 'El orden de los métodos del cursor es libre.' },
          ],
        },
        {
          id: '2.11-4', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Ordena todas las películas por <code>title</code> ascendente y devuelve la <strong>página 2</strong> con 5 resultados por página. Proyecta solo <code>title</code>, sin <code>_id</code>.',
          starter: `db.movies.find({}, { title: 1, _id: 0 })`,
          solution: `db.movies.find({}, { title: 1, _id: 0 }).sort({ title: 1 }).skip(5).limit(5)`,
        },
        {
          id: '2.11-5', type: 'choice', prompt: 'Ordenas con <code>sort({ rated: 1 })</code>. ¿Dónde aparece Metropolis, que no tiene el campo <code>rated</code>?',
          options: [
            { text: 'Al principio', correct: true, why: 'Un campo inexistente se trata como null, que es menor que cualquier cadena.' },
            { text: 'Al final', correct: false, why: 'Eso ocurriría en orden descendente.' },
            { text: 'No aparece', correct: false, why: 'sort no filtra documentos.' },
            { text: 'Da error', correct: false, why: 'Ordenar por un campo que falta en algunos documentos es válido.' },
          ],
        },
      ],
    },
    {
      id: '2.12', module: 2, title: 'Proyecciones',
      source: 'Exam Guide · Section 2, objetivo 2.15',
      objectives: ['2.15'],
      summary: 'Inclusión, exclusión, _id y proyecciones inválidas.',
      complements: ['$slice en proyecciones'],
      content: `
<p>La proyección es el segundo argumento de <code>find</code>/<code>findOne</code> y decide qué campos se devuelven.</p>
<ul>
  <li><strong>Inclusión</strong>: <code>{ title: 1, year: 1 }</code> devuelve solo esos campos y el <code>_id</code>.</li>
  <li><strong>Exclusión</strong>: <code>{ reviews: 0, cast: 0 }</code> devuelve todo menos esos campos.</li>
  <li>El <code>_id</code> se incluye siempre, salvo que pongas <code>_id: 0</code>. Es el <strong>único</strong> campo que puede excluirse en una proyección de inclusión.</li>
  <li><strong>No se pueden mezclar</strong> inclusiones y exclusiones: <code>{ title: 1, year: 0 }</code> da <code>Cannot do exclusion on field year in inclusion projection</code>.</li>
  <li>Dot notation para campos anidados: <code>{ 'imdb.rating': 1 }</code> devuelve <code>imdb: { rating: ... }</code>.</li>
  <li>Tampoco se puede proyectar a la vez un campo y uno de sus subcampos: <code>{ imdb: 1, 'imdb.rating': 1 }</code> da <code>Path collision</code>.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> <code>{ cast: { $slice: 2 } }</code> devuelve solo los 2 primeros elementos del array.</div>`,
      examples: [
        { title: 'Inclusión sin _id', code: `db.movies.find({ year: 1972 }, { title: 1, year: 1, _id: 0 })`, run: true },
        { title: 'Campo anidado', code: `db.movies.find({ year: 1972 }, { title: 1, 'imdb.rating': 1 })`, run: true },
        { title: 'Exclusión', code: `db.movies.findOne({ title: 'Up' }, { cast: 0, directors: 0, languages: 0, countries: 0, released: 0 })`, run: true },
        { title: 'Proyección inválida', code: `db.movies.find({}, { title: 1, year: 0 })`, run: true, expectError: true },
      ],
      exercises: [
        {
          id: '2.12-1', type: 'choice', prompt: '¿Qué proyección es <strong>incorrecta</strong>?',
          options: [
            { text: '{ title: 1, _id: 0 }', correct: false, why: 'Es correcta: _id es la excepción permitida.' },
            { text: '{ reviews: 0, cast: 0 }', correct: false, why: 'Es correcta: solo exclusiones.' },
            { text: '{ title: 1, year: 0 }', correct: true, why: 'Mezcla inclusión y exclusión en campos distintos de _id.' },
            { text: "{ 'imdb.rating': 1 }", correct: false, why: 'Es correcta: dot notation sobre un campo anidado.' },
          ],
        },
        {
          id: '2.12-2', type: 'query', prompt: 'Para las películas de 1972, devuelve <code>title</code> e <code>imdb.rating</code> (solo ese subcampo), sin <code>_id</code>.',
          starter: `db.movies.find({ year: 1972 }, {  })`,
          solution: `db.movies.find({ year: 1972 }, { title: 1, 'imdb.rating': 1, _id: 0 })`,
        },
        {
          id: '2.12-3', type: 'query', prompt: 'Devuelve el documento de <code>Coco</code> completo excepto los campos <code>reviews</code> y <code>cast</code>.',
          starter: `db.movies.find({ title: 'Coco' }, {  })`,
          solution: `db.movies.find({ title: 'Coco' }, { reviews: 0, cast: 0 })`,
        },
        {
          id: '2.12-4', type: 'fill', prompt: 'Completa para devolver solo el título, sin el identificador.',
          template: "db.movies.find({}, { title: 1, ___: 0 })", answers: [['_id']],
          explain: '_id se incluye por defecto y es el único campo que puede excluirse en una inclusión.',
        },
        {
          id: '2.12-5', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Devuelve el <code>title</code> de Coco y solo los 2 primeros elementos de <code>cast</code>, sin <code>_id</code>.',
          starter: `db.movies.find({ title: 'Coco' }, {  })`,
          solution: `db.movies.find({ title: 'Coco' }, { title: 1, cast: { $slice: 2 }, _id: 0 })`,
          mustInclude: ['$slice'],
        },
      ],
    },
    {
      id: '2.13', module: 2, title: 'Cursores y conteo de documentos',
      source: 'Exam Guide · Section 2, objetivos 2.16 y 2.17',
      objectives: ['2.16', '2.17'],
      summary: 'Recorrer un cursor completo y contar con countDocuments, estimatedDocumentCount y $count.',
      content: `
<p><strong>Cursores (2.16).</strong> <code>find()</code> no devuelve los documentos, sino un <strong>cursor</strong> que los trae por lotes. En mongosh se muestran los 20 primeros y escribes <code>it</code> para ver más.</p>
<ul>
  <li><code>cursor.toArray()</code> recorre el cursor completo y devuelve <strong>todos</strong> los documentos en un array (en memoria).</li>
  <li>También puedes iterar: <code>cursor.forEach(...)</code>, o <code>while (cursor.hasNext()) cursor.next()</code>.</li>
  <li><code>next()</code> devuelve solo el siguiente documento.</li>
  <li>En el driver de C#: <code>ToList()</code> / <code>ToListAsync()</code>, o recorrer el cursor con <code>foreach</code>.</li>
</ul>
<p><strong>Contar (2.17).</strong></p>
<ul>
  <li><code>db.coleccion.countDocuments(filtro)</code>: cuenta exacta de los documentos que cumplen el filtro.</li>
  <li><code>db.coleccion.estimatedDocumentCount()</code>: total de la colección a partir de los metadatos; es rápido y <strong>no acepta filtro</strong>.</li>
  <li>Etapa <code>{ $count: 'nombre' }</code> en un pipeline: devuelve <code>{ nombre: n }</code>.</li>
  <li><code>count()</code> y <code>cursor.count()</code> están obsoletos.</li>
</ul>`,
      examples: [
        { title: 'Todos los resultados con toArray()', code: `db.movies.find({ directors: 'Christopher Nolan' }, { title: 1, _id: 0 }).toArray()`, run: true },
        { title: 'countDocuments con filtro', code: `db.movies.countDocuments({ genres: 'Animation' })`, run: true },
        { title: 'estimatedDocumentCount', code: `db.movies.estimatedDocumentCount()`, run: true },
        { title: 'Etapa $count', code: `db.movies.aggregate([ { $match: { year: { $gte: 2010 } } }, { $count: 'since2010' } ])`, run: true },
      ],
      exercises: [
        {
          id: '2.13-1', type: 'query', prompt: 'Cuenta con <code>countDocuments</code> cuántos documentos tienen <code>"Sci-Fi"</code> en <code>genres</code>.',
          starter: `db.movies.countDocuments({  })`,
          solution: `db.movies.countDocuments({ genres: 'Sci-Fi' })`,
          method: 'countDocuments',
        },
        {
          id: '2.13-2', type: 'query', prompt: 'Obtén el número total de documentos de <code>comments</code> usando los metadatos de la colección (sin filtro).',
          starter: `db.comments.`,
          solution: `db.comments.estimatedDocumentCount()`,
          method: 'estimatedDocumentCount',
        },
        {
          id: '2.13-3', type: 'choice', prompt: '¿Qué método del cursor devuelve <strong>todos</strong> los resultados de <code>db.movies.find({ year: 1994 })</code>?',
          options: [
            { text: 'toArray()', correct: true, why: 'Recorre el cursor completo y devuelve un array con todos los documentos.' },
            { text: 'next()', correct: false, why: 'Devuelve solo el siguiente documento.' },
            { text: 'limit(0)', correct: false, why: 'Devuelve otro cursor (limit 0 = sin límite), no los documentos.' },
            { text: 'pretty()', correct: false, why: 'Solo afecta al formato de impresión.' },
          ],
        },
        {
          id: '2.13-4', type: 'query', prompt: "Con un pipeline, cuenta las películas con <code>rated: 'PG-13'</code>. El resultado debe ser <code>{ total: n }</code>.",
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([ { $match: { rated: 'PG-13' } }, { $count: 'total' } ])`,
          mustInclude: ['$count'],
        },
        {
          id: '2.13-5', type: 'choice', multi: true, prompt: '¿Qué expresiones cuentan los documentos con <code>year: 1994</code>? (elige 2)',
          options: [
            { text: 'db.movies.countDocuments({ year: 1994 })', correct: true, why: 'Cuenta exacta con filtro.' },
            { text: "db.movies.aggregate([ { $match: { year: 1994 } }, { $count: 'n' } ])", correct: true, why: 'Devuelve { n: 4 }.' },
            { text: 'db.movies.estimatedDocumentCount({ year: 1994 })', correct: false, why: 'estimatedDocumentCount no acepta filtro: cuenta toda la colección.' },
            { text: 'db.movies.find({ year: 1994 }).toArray', correct: false, why: 'Sin paréntesis no se ejecuta, y además devolvería documentos, no un número.' },
          ],
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
