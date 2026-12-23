/* lessons-m3.js — Module 3 (Indexes). */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  MDB.addLessons([
    {
      id: '3.1', module: 3, title: 'Índices simples y compuestos frente al COLLSCAN',
      source: 'Exam Guide · Section 3, objetivo 3.1',
      objectives: ['3.1'],
      summary: 'Elegir el índice que evita recorrer toda la colección.',
      complements: ['Regla ESR (Equality, Sort, Range)'],
      content: `
<p>Sin un índice adecuado, MongoDB hace un <strong>COLLSCAN</strong>: lee todos los documentos de la colección para ver cuáles cumplen el filtro. Con un índice hace un <strong>IXSCAN</strong>: recorre solo las entradas del índice que interesan.</p>
<ul>
  <li><strong>Índice de un campo</strong>: <code>db.movies.createIndex({ rated: 1 })</code>. Sirve para filtros y ordenaciones por ese campo. Para un solo campo, el sentido (1 o -1) da igual.</li>
  <li><strong>Índice compuesto</strong>: <code>db.movies.createIndex({ rated: 1, year: 1 })</code>. El orden de los campos importa: sirve a consultas que usan un <strong>prefijo</strong> del índice (<code>rated</code>, o <code>rated</code> + <code>year</code>), pero no a las que filtran solo por <code>year</code>.</li>
  <li>Para un filtro con igualdad y rango (<code>{ rated: 'R', year: { $gt: 2000 } }</code>), pon primero el campo de igualdad y después el de rango.</li>
  <li>El nombre por defecto se forma con campos y sentidos: <code>rated_1_year_1</code>.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> Regla <strong>ESR</strong> para índices compuestos: primero los campos de <em>Equality</em>, después los de <em>Sort</em> y al final los de <em>Range</em>.</div>
<p class="note">El evaluador incluye un <code>explain()</code> simplificado (Complemento) para ver si la consulta usa COLLSCAN o IXSCAN.</p>`,
      examples: [
        { title: 'Sin índice: COLLSCAN', code: `db.movies.find({ rated: 'PG-13' }).explain()`, run: true },
        {
          title: 'Con índice: IXSCAN',
          code: `db.movies.createIndex({ rated: 1 })
db.movies.find({ rated: 'PG-13' }).explain()`,
          run: true,
        },
        {
          title: 'Índice compuesto para igualdad + rango',
          code: `db.movies.createIndex({ rated: 1, year: 1 })
db.movies.find({ rated: 'R', year: { $gt: 2000 } }).explain()`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '3.1-1', type: 'query', prompt: "La consulta <code>db.movies.find({ rated: 'PG-13' })</code> hace COLLSCAN. Crea el índice de un campo que la mejora.",
          starter: `db.movies.createIndex({  })`,
          solution: `db.movies.createIndex({ rated: 1 })`,
          alternatives: [`db.movies.createIndex({ rated: -1 })`],
        },
        {
          id: '3.1-2', type: 'query', prompt: "Crea el índice compuesto que mejor sirve a <code>db.movies.find({ rated: 'R', year: { $gt: 2000 } })</code> (primero el campo de igualdad).",
          starter: `db.movies.createIndex({  })`,
          solution: `db.movies.createIndex({ rated: 1, year: 1 })`,
          alternatives: [`db.movies.createIndex({ rated: 1, year: -1 })`],
        },
        {
          id: '3.1-3', type: 'choice', prompt: "¿Qué índice mejora <code>db.movies.find({ 'imdb.rating': { $gte: 9 } })</code>?",
          options: [
            { text: "{ 'imdb.rating': 1 }", correct: true, why: 'Un índice sobre el campo anidado, con dot notation.' },
            { text: '{ imdb: 1 }', correct: false, why: 'Indexa el subdocumento completo; no sirve a un rango sobre imdb.rating.' },
            { text: '{ rating: 1 }', correct: false, why: 'No existe un campo rating en la raíz del documento.' },
            { text: "{ title: 1, 'imdb.rating': 1 }", correct: false, why: 'El filtro no usa title, que es el prefijo del índice.' },
          ],
        },
        {
          id: '3.1-4', type: 'choice', prompt: 'Existe el índice <code>{ rated: 1, year: 1 }</code>. ¿Qué consulta <strong>no</strong> puede usarlo para filtrar?',
          options: [
            { text: "find({ rated: 'R' })", correct: false, why: 'rated es el prefijo del índice.' },
            { text: "find({ rated: 'R', year: 1994 })", correct: false, why: 'Usa los dos campos del índice.' },
            { text: 'find({ year: 1994 })', correct: true, why: 'year no es prefijo del índice: hace falta un índice que empiece por year.' },
            { text: "find({ year: 1994, rated: 'R' })", correct: false, why: 'El orden de los campos en el filtro no importa.' },
          ],
        },
        {
          id: '3.1-5', type: 'practice', prompt: 'Compara en mongosh el plan de una consulta antes y después de crear el índice.',
          load: 'guide',
          steps: [
            'Carga el dataset de la guía y ejecuta <code>use mdb_guide</code>.',
            "Ejecuta <code>db.movies.find({ rated: 'PG-13' }).explain('executionStats')</code> y anota <code>winningPlan.stage</code> y <code>totalDocsExamined</code>.",
            'Crea el índice <code>{ rated: 1 }</code>.',
            'Repite el explain y compara.',
          ],
          solution: `db.movies.createIndex({ rated: 1 })
db.movies.find({ rated: 'PG-13' }).explain('executionStats')`,
          runCheck: true,
          expected: `Antes: winningPlan.stage = 'COLLSCAN', totalDocsExamined = 40
Después: winningPlan FETCH → IXSCAN (indexName 'rated_1'), totalKeysExamined = totalDocsExamined = nReturned = 12`,
          verify: { command: `db.movies.countDocuments({ rated: 'PG-13' })`, includes: ['12'] },
        },
      ],
    },
    {
      id: '3.2', module: 3, title: 'Índices multikey sobre arrays',
      source: 'Exam Guide · Section 3, objetivo 3.2',
      objectives: ['3.2'],
      summary: 'Índices sobre campos array y sus limitaciones.',
      content: `
<ul>
  <li>Al indexar un campo que contiene arrays, MongoDB crea automáticamente un índice <strong>multikey</strong>: una entrada por cada elemento del array. No hay una sintaxis especial: <code>db.movies.createIndex({ cast: 1 })</code>.</li>
  <li>Ese índice sirve a igualdades sobre el array (<code>{ cast: 'Tom Hanks' }</code>), a <code>$in</code>, <code>$elemMatch</code> y a campos de arrays de subdocumentos (<code>{ 'reviews.user': 1 }</code>).</li>
  <li>En el plan de ejecución aparece <code>isMultiKey: true</code>.</li>
  <li>Un índice compuesto puede incluir <strong>como máximo un campo array por documento</strong>: <code>{ genres: 1, cast: 1 }</code> falla con <code>cannot index parallel arrays</code>, porque ambos son arrays en el mismo documento.</li>
  <li>Combinar un array con campos escalares sí es válido: <code>{ genres: 1, year: 1 }</code>.</li>
</ul>`,
      examples: [
        {
          title: 'Índice multikey sobre cast',
          code: `db.movies.createIndex({ cast: 1 })
db.movies.find({ cast: 'Tom Hanks' }, { title: 1, _id: 0 }).explain()`,
          run: true,
        },
        { title: 'Dos arrays en un índice compuesto: error', code: `db.movies.createIndex({ genres: 1, cast: 1 })`, run: true, expectError: true },
        { title: 'Array + escalar: válido', code: `db.movies.createIndex({ genres: 1, year: 1 })`, run: true },
      ],
      exercises: [
        {
          id: '3.2-1', type: 'query', prompt: "La consulta <code>db.movies.find({ cast: 'Tom Hanks' })</code> hace COLLSCAN. Crea el índice que la mejora.",
          starter: `db.movies.createIndex({  })`,
          solution: `db.movies.createIndex({ cast: 1 })`,
          alternatives: [`db.movies.createIndex({ cast: -1 })`],
        },
        {
          id: '3.2-2', type: 'choice', prompt: '¿Cómo se crea un índice multikey sobre el array <code>genres</code>?',
          options: [
            { text: 'db.movies.createIndex({ genres: 1 })', correct: true, why: 'MongoDB lo convierte en multikey al detectar arrays.' },
            { text: "db.movies.createIndex({ genres: 'multikey' })", correct: false, why: "'multikey' no es un tipo de índice válido." },
            { text: 'db.movies.createIndex({ genres: 1 }, { multikey: true })', correct: false, why: 'No existe esa opción: es automático.' },
            { text: "db.movies.createIndex({ 'genres.$': 1 })", correct: false, why: 'No es la sintaxis de un índice.' },
          ],
        },
        {
          id: '3.2-3', type: 'choice', prompt: '¿Qué ocurre con <code>db.movies.createIndex({ genres: 1, cast: 1 })</code>?',
          options: [
            { text: 'Se crea un índice multikey compuesto', correct: false, why: 'No se permite indexar dos arrays del mismo documento.' },
            { text: 'Falla con "cannot index parallel arrays"', correct: true, why: 'genres y cast son arrays en los mismos documentos.' },
            { text: 'Se crean dos índices separados', correct: false, why: 'createIndex no divide el índice.' },
            { text: 'Se indexa solo genres', correct: false, why: 'La operación falla entera.' },
          ],
        },
        {
          id: '3.2-4', type: 'query', prompt: "Crea el índice compuesto que mejor sirve a <code>db.movies.find({ genres: 'Drama', year: { $gte: 2000 } })</code> (igualdad primero).",
          starter: `db.movies.createIndex({  })`,
          solution: `db.movies.createIndex({ genres: 1, year: 1 })`,
          alternatives: [`db.movies.createIndex({ genres: 1, year: -1 })`],
        },
      ],
    },
    {
      id: '3.3', module: 3, title: 'Índices para ordenar por dos campos',
      source: 'Exam Guide · Section 3, objetivo 3.3',
      objectives: ['3.3'],
      summary: 'Qué índice compuesto evita el sort en memoria.',
      content: `
<p>Una consulta sin filtro con <code>sort</code> sobre dos campos, por ejemplo <code>db.movies.find().sort({ year: -1, title: 1 })</code>, sin índice hace COLLSCAN y además una etapa <strong>SORT</strong> en memoria.</p>
<ul>
  <li>Un índice compuesto con <strong>los mismos campos, en el mismo orden</strong>, permite leer los documentos ya ordenados: <code>{ year: -1, title: 1 }</code>.</li>
  <li>El índice también sirve al orden <strong>inverso completo</strong>: <code>{ year: -1, title: 1 }</code> sirve a <code>sort({ year: 1, title: -1 })</code>.</li>
  <li>No sirve si solo se invierte uno de los campos: <code>{ year: 1, title: 1 }</code> no sirve a <code>sort({ year: -1, title: 1 })</code>.</li>
  <li>El orden de los campos también importa: <code>{ title: 1, year: -1 }</code> no sirve a <code>sort({ year: -1, title: 1 })</code>.</li>
</ul>`,
      examples: [
        { title: 'Sort sin índice: COLLSCAN + SORT', code: `db.movies.find({}).sort({ year: -1, title: 1 }).explain()`, run: true },
        {
          title: 'Con el índice adecuado: sin SORT',
          code: `db.movies.createIndex({ year: -1, title: 1 })
db.movies.find({}).sort({ year: -1, title: 1 }).explain()`,
          run: true,
        },
        {
          title: 'El mismo índice sirve al orden inverso',
          code: `db.movies.createIndex({ year: -1, title: 1 })
db.movies.find({}).sort({ year: 1, title: -1 }).explain()`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '3.3-1', type: 'query', prompt: 'Crea el índice que evita el sort en memoria de <code>db.movies.find().sort({ year: -1, title: 1 })</code>.',
          starter: `db.movies.createIndex({  })`,
          solution: `db.movies.createIndex({ year: -1, title: 1 })`,
          alternatives: [`db.movies.createIndex({ year: 1, title: -1 })`],
        },
        {
          id: '3.3-2', type: 'choice', multi: true, prompt: '¿Qué índices sirven a <code>sort({ year: 1, title: 1 })</code>? (elige 2)',
          options: [
            { text: '{ year: 1, title: 1 }', correct: true, why: 'Mismos campos, orden y sentido.' },
            { text: '{ year: -1, title: -1 }', correct: true, why: 'Es el inverso completo: se recorre al revés.' },
            { text: '{ year: 1, title: -1 }', correct: false, why: 'Solo se invierte uno de los campos.' },
            { text: '{ title: 1, year: 1 }', correct: false, why: 'Los campos están en otro orden.' },
          ],
        },
        {
          id: '3.3-3', type: 'choice', prompt: 'En el explain de <code>find().sort({ year: -1, title: 1 })</code> aparece una etapa <code>SORT</code> encima de un <code>COLLSCAN</code>. ¿Qué significa?',
          options: [
            { text: 'Que ningún índice sirve al orden y MongoDB ordena en memoria', correct: true, why: 'SORT indica una ordenación en memoria (limitada en tamaño y costosa).' },
            { text: 'Que la consulta usa el índice de _id para ordenar', correct: false, why: 'Usaría IXSCAN, no COLLSCAN.' },
            { text: 'Que el resultado está desordenado', correct: false, why: 'El resultado sí está ordenado.' },
            { text: 'Que la consulta es óptima', correct: false, why: 'Un índice { year: -1, title: 1 } evitaría ambas etapas.' },
          ],
        },
        {
          id: '3.3-4', type: 'fill', prompt: 'Completa el índice que sirve a <code>sort({ rated: 1, runtime: -1 })</code>.',
          template: 'db.movies.createIndex({ rated: ___, runtime: ___ })', answers: [['1'], ['-1']],
          explain: 'El inverso completo { rated: -1, runtime: 1 } también serviría.',
        },
      ],
    },
    {
      id: '3.4', module: 3, title: 'Cuántos índices tiene una colección',
      source: 'Exam Guide · Section 3, objetivo 3.4',
      objectives: ['3.4'],
      summary: 'getIndexes y el índice obligatorio de _id.',
      content: `
<ul>
  <li><code>db.coleccion.getIndexes()</code> devuelve un array con cada índice: <code>key</code>, <code>name</code> y opciones.</li>
  <li>Toda colección tiene el índice <code>_id_</code> sobre <code>{ _id: 1 }</code>, creado automáticamente. No se puede borrar.</li>
  <li>Llamar a <code>createIndex</code> con las mismas claves de un índice existente no crea otro: devuelve el nombre del que ya existe.</li>
  <li><code>{ year: 1 }</code> y <code>{ year: -1 }</code> son índices distintos, igual que <code>{ a: 1, b: 1 }</code> y <code>{ b: 1, a: 1 }</code>.</li>
</ul>
<p>Para contar: suma 1 (el de <code>_id</code>) a los índices distintos que se hayan creado.</p>`,
      examples: [
        { title: 'Colección recién cargada', code: `db.movies.getIndexes()`, run: true },
        {
          title: 'Después de crear dos índices (uno repetido)',
          code: `db.movies.createIndex({ year: 1 })
db.movies.createIndex({ title: 1, year: 1 })
db.movies.createIndex({ year: 1 })
db.movies.getIndexes()`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '3.4-1', type: 'choice', prompt: 'En una colección nueva se ejecuta lo siguiente. ¿Cuántos índices tiene al final?',
          code: `db.tickets.insertOne({ movie: 'Coco', seat: 'A1' })
db.tickets.createIndex({ movie: 1 })
db.tickets.createIndex({ movie: 1, seat: 1 })
db.tickets.createIndex({ movie: 1 })`,
          options: [
            { text: '2', correct: false, why: 'Falta el índice de _id.' },
            { text: '3', correct: true, why: '_id_, movie_1 y movie_1_seat_1; el último createIndex repite uno existente.' },
            { text: '4', correct: false, why: 'Repetir las mismas claves no crea un índice nuevo.' },
            { text: '1', correct: false, why: 'Los createIndex sí crean índices.' },
          ],
        },
        {
          id: '3.4-2', type: 'query', prompt: 'Ya se han creado algunos índices en <code>movies</code>. Lístalos todos para contarlos.',
          setup: [`db.movies.createIndex({ rated: 1 })`, `db.movies.createIndex({ year: -1, title: 1 })`],
          starter: `db.movies.`,
          solution: `db.movies.getIndexes()`,
          method: 'getIndexes',
          explain: 'Hay 3 índices: _id_, rated_1 y year_-1_title_1.',
        },
        {
          id: '3.4-3', type: 'choice', prompt: '¿Cuántos índices tiene una colección recién creada con un <code>insertOne</code>?',
          options: [
            { text: '0', correct: false, why: 'El índice de _id se crea siempre.' },
            { text: '1', correct: true, why: 'El índice único _id_.' },
            { text: '1 por cada campo del documento', correct: false, why: 'MongoDB no indexa los campos automáticamente.' },
            { text: '2', correct: false, why: 'Solo existe el de _id.' },
          ],
        },
        {
          id: '3.4-4', type: 'fill', prompt: 'Completa el método que lista los índices.',
          template: 'db.movies.___()', answers: [['getIndexes']],
          explain: 'getIndexes() devuelve un documento por índice.',
        },
      ],
    },
    {
      id: '3.5', module: 3, title: 'Ventajas, costos y borrado de índices',
      source: 'Exam Guide · Section 3, objetivo 3.5',
      objectives: ['3.5'],
      summary: 'Qué ganas y qué pagas con cada índice, y qué pasa al borrarlo.',
      complements: ['hideIndex() para probar antes de borrar'],
      content: `
<p><strong>Ventajas:</strong> lecturas más rápidas (menos documentos examinados), ordenaciones sin SORT en memoria y restricciones de unicidad (<code>{ unique: true }</code>).</p>
<p><strong>Costos:</strong></p>
<ul>
  <li>Cada <strong>escritura</strong> (insert, update de campos indexados, delete) también actualiza los índices: más índices significa escrituras más lentas.</li>
  <li>Ocupan <strong>espacio en disco</strong> y, para ser eficaces, deben caber en <strong>memoria RAM</strong> (working set).</li>
  <li>Los índices que ninguna consulta usa solo añaden costo.</li>
</ul>
<p><strong>Borrar un índice</strong> (<code>db.movies.dropIndex('rated_1')</code> o <code>dropIndex({ rated: 1 })</code>) acelera las escrituras y libera espacio, pero las consultas que lo usaban vuelven a hacer COLLSCAN (o a usar otro índice peor): devuelven los mismos resultados, pero tardan más y consumen más recursos. El índice <code>_id_</code> no se puede borrar.</p>
<div class="complement"><strong>Complemento.</strong> <code>db.movies.hideIndex('rated_1')</code> oculta un índice al planificador sin borrarlo. Así compruebas el impacto y, si algo va mal, lo recuperas con <code>unhideIndex</code> sin reconstruirlo.</div>`,
      examples: [
        {
          title: 'Borrar un índice por nombre',
          code: `db.movies.createIndex({ rated: 1 })
db.movies.dropIndex('rated_1')`,
          run: true,
        },
        {
          title: 'Después de borrar, la consulta vuelve al COLLSCAN',
          code: `db.movies.createIndex({ rated: 1 })
db.movies.dropIndex({ rated: 1 })
db.movies.find({ rated: 'G' }).explain()`,
          run: true,
        },
        { title: 'El índice de _id no se puede borrar', code: `db.movies.dropIndex('_id_')`, run: true, expectError: true },
      ],
      exercises: [
        {
          id: '3.5-1', type: 'choice', multi: true, prompt: '¿Qué afirmaciones sobre los índices son correctas? (elige 3)',
          options: [
            { text: 'Aceleran las consultas que filtran u ordenan por los campos indexados.', correct: true, why: 'Evitan el COLLSCAN y el SORT en memoria.' },
            { text: 'Hacen más lentas las escrituras.', correct: true, why: 'Cada insert, update o delete también modifica los índices.' },
            { text: 'Consumen espacio en disco y memoria.', correct: true, why: 'Idealmente deben caber en RAM.' },
            { text: 'Aceleran los inserts.', correct: false, why: 'Los inserts tienen más trabajo con cada índice.' },
            { text: 'Cuantos más índices, mejor rendimiento general.', correct: false, why: 'Los índices sin uso solo añaden costo.' },
          ],
        },
        {
          id: '3.5-2', type: 'choice', prompt: 'Se borra el índice <code>{ rated: 1 }</code>, que usaba una consulta muy frecuente. ¿Qué ocurre?',
          options: [
            { text: 'La consulta devuelve menos resultados', correct: false, why: 'Los resultados no cambian, solo el plan.' },
            { text: 'La consulta sigue funcionando, pero hace COLLSCAN y es más lenta', correct: true, why: 'Sin índice debe examinar todos los documentos.' },
            { text: 'La consulta falla con un error', correct: false, why: 'Los índices no son obligatorios para consultar.' },
            { text: 'MongoDB recrea el índice automáticamente', correct: false, why: 'Hay que recrearlo a mano.' },
          ],
        },
        {
          id: '3.5-3', type: 'query', prompt: 'La colección tiene los índices <code>year_1</code> y <code>rated_1</code>. Borra el índice <code>year_1</code>, que ya no usa ninguna consulta.',
          setup: [`db.movies.createIndex({ year: 1 })`, `db.movies.createIndex({ rated: 1 })`],
          starter: `db.movies.dropIndex(  )`,
          solution: `db.movies.dropIndex('year_1')`,
          alternatives: [`db.movies.dropIndex({ year: 1 })`],
        },
        {
          id: '3.5-4', type: 'query', prompt: '<span class="tag-complement">Complemento</span> Antes de borrar <code>rated_1</code>, ocúltalo al planificador para comprobar el impacto.',
          setup: [`db.movies.createIndex({ rated: 1 })`],
          starter: `db.movies.`,
          solution: `db.movies.hideIndex('rated_1')`,
          alternatives: [`db.movies.hideIndex({ rated: 1 })`],
        },
      ],
    },
    {
      id: '3.6', module: 3, title: 'Leer explain(): señales de un problema de rendimiento',
      source: 'Exam Guide · Section 3, objetivo 3.6',
      objectives: ['3.6'],
      summary: 'COLLSCAN, IXSCAN, SORT y la relación entre documentos examinados y devueltos.',
      content: `
<p><code>cursor.explain('executionStats')</code> muestra el plan elegido (<code>queryPlanner.winningPlan</code>) y estadísticas de ejecución (<code>executionStats</code>).</p>
<table class="facts">
  <tr><th>Señal</th><th>Interpretación</th></tr>
  <tr><td><code>stage: 'COLLSCAN'</code></td><td>No se usó índice: se leyó toda la colección. Posible problema.</td></tr>
  <tr><td><code>stage: 'IXSCAN'</code> (bajo <code>FETCH</code>)</td><td>Se usó el índice <code>indexName</code>.</td></tr>
  <tr><td><code>stage: 'SORT'</code></td><td>Ordenación en memoria: ningún índice sirve al <code>sort</code>.</td></tr>
  <tr><td><code>totalDocsExamined</code> mucho mayor que <code>nReturned</code></td><td>Se leen muchos documentos para devolver pocos: falta un índice (o es poco selectivo).</td></tr>
  <tr><td><code>totalKeysExamined</code> ≈ <code>totalDocsExamined</code> ≈ <code>nReturned</code></td><td>Plan eficiente.</td></tr>
  <tr><td><code>totalKeysExamined: 0</code> con COLLSCAN</td><td>Confirma que no hay índice para esa consulta.</td></tr>
</table>
<p>En un plan con COLLSCAN, <code>totalDocsExamined</code> es igual al número de documentos de la colección.</p>`,
      examples: [
        { title: 'Plan con COLLSCAN', code: `db.movies.find({ runtime: { $gt: 170 } }).explain('executionStats')`, run: true },
        {
          title: 'Plan con IXSCAN tras crear el índice',
          code: `db.movies.createIndex({ runtime: 1 })
db.movies.find({ runtime: { $gt: 170 } }).explain('executionStats')`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '3.6-1', type: 'choice', prompt: '¿Qué indica este fragmento de explain?',
          code: `winningPlan: { stage: 'COLLSCAN', filter: { runtime: { $gt: 170 } } },
executionStats: { nReturned: 4, totalKeysExamined: 0, totalDocsExamined: 40 }`,
          options: [
            { text: 'La consulta usa un índice sobre runtime', correct: false, why: 'COLLSCAN y totalKeysExamined: 0 indican que no hay índice.' },
            { text: 'No hay índice para la consulta: se examinan 40 documentos para devolver 4', correct: true, why: 'Un índice { runtime: 1 } lo resolvería.' },
            { text: 'La consulta es óptima', correct: false, why: 'Examina 10 veces más documentos de los que devuelve.' },
            { text: 'Faltan documentos en la colección', correct: false, why: 'El plan no dice nada de eso.' },
          ],
        },
        {
          id: '3.6-2', type: 'choice', prompt: '¿Qué plan es el más eficiente para una consulta que devuelve 4 documentos?',
          options: [
            { text: 'COLLSCAN, totalDocsExamined: 40', correct: false, why: 'Lee toda la colección.' },
            { text: 'IXSCAN, totalKeysExamined: 4, totalDocsExamined: 4', correct: true, why: 'Examina exactamente lo que devuelve.' },
            { text: 'IXSCAN, totalKeysExamined: 40, totalDocsExamined: 40', correct: false, why: 'Usa un índice poco selectivo: examina todo.' },
            { text: 'SORT sobre COLLSCAN, totalDocsExamined: 40', correct: false, why: 'Sin índice y con ordenación en memoria.' },
          ],
        },
        {
          id: '3.6-3', type: 'query', prompt: 'Crea el índice para que <code>db.movies.find({ runtime: { $gt: 170 } })</code> use IXSCAN en lugar de COLLSCAN.',
          starter: `db.movies.createIndex({  })`,
          solution: `db.movies.createIndex({ runtime: 1 })`,
          alternatives: [`db.movies.createIndex({ runtime: -1 })`],
        },
        {
          id: '3.6-4', type: 'choice', multi: true, prompt: '¿Qué salidas de explain indican un posible problema de rendimiento? (elige 2)',
          options: [
            { text: "winningPlan.stage: 'COLLSCAN' en una colección grande", correct: true, why: 'No se usa índice.' },
            { text: 'totalDocsExamined: 100000 con nReturned: 12', correct: true, why: 'Se leen muchos más documentos de los que se devuelven.' },
            { text: "inputStage.stage: 'IXSCAN' con totalDocsExamined igual a nReturned", correct: false, why: 'Es el plan ideal.' },
            { text: 'executionSuccess: true', correct: false, why: 'Solo indica que la consulta terminó sin error.' },
          ],
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
