/*
 * questions.js — Exam simulator question bank. The simulator also adds the multiple-choice
 * exercises of every lesson to this pool.
 * Format: { id, module, objective, multi?, prompt, code?, options: [{ text, correct, why }] }
 */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  MDB.addQuestions([
    // ------------------------------------------------------------ Module 1 (8%)
    {
      id: 'q1-01', module: 1, objective: '1.1', prompt: '¿Cuál de estos <strong>no</strong> es un tipo BSON?',
      options: [
        { text: 'Set', correct: true, why: 'BSON no tiene conjuntos: se usan arrays.' },
        { text: '64-bit integer (long)', correct: false, why: 'Es un tipo BSON.' },
        { text: 'Decimal128', correct: false, why: 'Es un tipo BSON para decimales exactos.' },
        { text: 'Timestamp', correct: false, why: 'Es un tipo BSON de uso interno.' },
      ],
    },
    {
      id: 'q1-02', module: 1, objective: '1.1', prompt: 'Si insertas un documento sin <code>_id</code>, ¿de qué tipo es el <code>_id</code> que se añade?',
      options: [
        { text: 'ObjectId', correct: true, why: 'Es el valor por defecto de _id.' },
        { text: '32-bit integer autoincremental', correct: false, why: 'MongoDB no genera enteros autoincrementales.' },
        { text: 'String con un UUID', correct: false, why: 'No es el tipo por defecto.' },
        { text: 'Timestamp', correct: false, why: 'Timestamp es un tipo interno, no el _id por defecto.' },
      ],
    },
    {
      id: 'q1-03', module: 1, objective: '1.1', prompt: '¿Cómo almacena BSON un valor de tipo Date?',
      options: [
        { text: 'Como un entero de 64 bits con los milisegundos desde el 1 de enero de 1970, en UTC', correct: true, why: 'No guarda zona horaria.' },
        { text: 'Como una cadena ISO 8601 con zona horaria', correct: false, why: 'ISODate() solo es la forma de escribirlo en mongosh.' },
        { text: 'Como segundos desde 1970 en hora local', correct: false, why: 'Son milisegundos y en UTC.' },
        { text: 'Como un documento { day, month, year }', correct: false, why: 'Es un tipo escalar.' },
      ],
    },
    {
      id: 'q1-04', module: 1, objective: '1.1', multi: true, prompt: '¿Qué valores pueden guardarse como tipos BSON? (elige 2)',
      options: [
        { text: "/^Star/i (expresión regular)", correct: true, why: 'Regular Expression es un tipo BSON.' },
        { text: "NumberDecimal('19.99')", correct: true, why: 'Decimal128.' },
        { text: "Un carácter 'a' de tipo char", correct: false, why: 'No existe el tipo char; sería un String.' },
        { text: 'Una tupla (1, 2)', correct: false, why: 'No existe el tipo tupla; se usaría un array.' },
      ],
    },
    {
      id: 'q1-05', module: 1, objective: '1.1', prompt: '¿Qué tipo BSON tiene el campo <code>imdb</code> en <code>{ imdb: { rating: 8.8, votes: 2500000 } }</code>?',
      options: [
        { text: 'Object (embedded document)', correct: true, why: 'Un subdocumento es de tipo object.' },
        { text: 'Array', correct: false, why: 'Un array usa corchetes.' },
        { text: 'String', correct: false, why: 'No está entre comillas.' },
        { text: 'Binary data', correct: false, why: 'No es un binario.' },
      ],
    },
    {
      id: 'q1-06', module: 1, objective: '1.1', prompt: 'En mongosh insertas <code>{ rating: 8.8 }</code>. ¿De qué tipo se guarda <code>rating</code>?',
      options: [
        { text: 'Double', correct: true, why: 'Los números con decimales de JavaScript se guardan como double.' },
        { text: 'Decimal128', correct: false, why: 'Hay que pedirlo con NumberDecimal().' },
        { text: '32-bit integer', correct: false, why: 'Tiene decimales.' },
        { text: 'String', correct: false, why: 'No está entre comillas.' },
      ],
    },
    {
      id: 'q1-07', module: 1, objective: '1.1', prompt: '¿Qué ventaja tiene BSON frente a JSON?',
      options: [
        { text: 'Es binario y añade tipos como Date, ObjectId, Decimal128 y enteros de 32 y 64 bits', correct: true, why: 'JSON solo tiene string, number, boolean, null, array y object.' },
        { text: 'Es texto legible por humanos', correct: false, why: 'BSON es binario.' },
        { text: 'No admite documentos anidados', correct: false, why: 'Sí los admite.' },
        { text: 'Obliga a definir un esquema', correct: false, why: 'No exige esquema.' },
      ],
    },
    {
      id: 'q1-08', module: 1, objective: '1.2', prompt: '¿Pueden estar estos tres documentos en la misma colección?',
      code: `{ _id: 1, title: 'Up', year: 2009 }
{ _id: 2, title: 'Roma', year: '2018' }
{ _id: 3, name: 'Planet Earth', seasons: 1, cast: ['David Attenborough'] }`,
      options: [
        { text: 'Sí, los tres', correct: true, why: 'Tienen _id distintos; el esquema es flexible y year puede variar de tipo.' },
        { text: 'No, porque year tiene tipos distintos', correct: false, why: 'Sin validación, un campo puede tener tipos distintos.' },
        { text: 'No, porque el tercero no tiene title', correct: false, why: 'No hay campos obligatorios salvo _id.' },
        { text: 'Solo los dos primeros', correct: false, why: 'El tercero también es válido.' },
      ],
    },
    {
      id: 'q1-09', module: 1, objective: '1.2', prompt: '¿Qué documento <strong>no</strong> puede insertarse en una colección?',
      options: [
        { text: "{ _id: [1, 2], title: 'x' }", correct: true, why: '_id no puede ser un array.' },
        { text: "{ _id: { year: 1994, n: 1 }, title: 'x' }", correct: false, why: 'Un subdocumento es un _id válido.' },
        { text: "{ _id: 'tt0111161', title: 'x' }", correct: false, why: 'Un string es un _id válido.' },
        { text: "{ title: 'x' }", correct: false, why: 'Se le asigna un ObjectId.' },
      ],
    },
    {
      id: 'q1-10', module: 1, objective: '1.2', multi: true, prompt: '¿Qué afirmaciones sobre el modelo de documentos son correctas? (elige 2)',
      options: [
        { text: 'Los documentos de una colección pueden tener campos distintos', correct: true, why: 'El esquema es flexible.' },
        { text: 'Un mismo campo puede tener tipos distintos en documentos distintos', correct: true, why: 'Salvo que haya validación de esquema.' },
        { text: 'Todos los documentos deben tener los mismos campos', correct: false, why: 'No es necesario.' },
        { text: 'Hay que declarar el esquema antes de insertar', correct: false, why: 'Las colecciones se crean al insertar.' },
      ],
    },
    {
      id: 'q1-11', module: 1, objective: '1.2', prompt: '¿Qué combinación de documentos puede coexistir en una colección?',
      code: `A: { _id: 'm1', title: 'Up' }
B: { _id: ObjectId('573a1390f29313caabcd0018'), name: 'Up', runtime: 96 }
C: { _id: 'm1', rating: 8.3 }`,
      options: [
        { text: 'A con B, o B con C, pero no A con C', correct: true, why: 'A y C comparten _id.' },
        { text: 'Los tres', correct: false, why: 'A y C tienen el mismo _id.' },
        { text: 'Solo A y C, porque sus _id son strings', correct: false, why: 'Precisamente por ser iguales no pueden coexistir.' },
        { text: 'Ninguna, porque los campos son distintos', correct: false, why: 'Los campos pueden ser distintos.' },
      ],
    },
    {
      id: 'q1-12', module: 1, objective: '1.2', prompt: 'Una colección no tiene validación de esquema. Insertas <code>{ title: "Coco", year: 2017 }</code> dos veces. ¿Qué ocurre?',
      options: [
        { text: 'Se insertan dos documentos con distinto ObjectId', correct: true, why: 'Cada insert sin _id genera uno nuevo.' },
        { text: 'El segundo falla por duplicado', correct: false, why: 'Solo _id es único por defecto.' },
        { text: 'El segundo reemplaza al primero', correct: false, why: 'insert nunca reemplaza.' },
        { text: 'Se fusionan en un documento', correct: false, why: 'MongoDB no fusiona documentos.' },
      ],
    },

    // ------------------------------------------------------------ Module 2 (51%)
    {
      id: 'q2-01', module: 2, objective: '2.1', prompt: 'Debes insertar una película con título, un array de géneros y un subdocumento imdb. ¿Qué comando es correcto?',
      options: [
        { text: "db.movies.insertOne({ title: 'Up', genres: ['Animation', 'Comedy'], imdb: { rating: 8.3 } })", correct: true, why: 'Documento bien formado con array y subdocumento.' },
        { text: "db.movies.insertOne({ title: 'Up', genres: 'Animation', 'Comedy', imdb: { rating: 8.3 } })", correct: false, why: "'Comedy' queda suelto: los géneros deben ir entre corchetes." },
        { text: "db.movies.insertOne(title: 'Up', genres: ['Animation'])", correct: false, why: 'Faltan las llaves del documento.' },
        { text: "db.movies.insertOne({ title: 'Up', imdb: rating: 8.3 })", correct: false, why: 'El subdocumento necesita llaves.' },
      ],
    },
    {
      id: 'q2-02', module: 2, objective: '2.1', multi: true, prompt: '¿Qué comandos están <strong>mal formados</strong>? (elige 2)',
      options: [
        { text: "db.movies.insertMany({ title: 'A' })", correct: true, why: 'insertMany necesita un array.' },
        { text: "db.movies.insertOne([{ title: 'A' }])", correct: true, why: 'insertOne necesita un documento, no un array.' },
        { text: "db.movies.insertMany([{ title: 'A' }])", correct: false, why: 'Un array con un documento es válido.' },
        { text: "db.movies.insertOne({ title: 'A', tags: [] })", correct: false, why: 'Un array vacío es un valor válido.' },
      ],
    },
    {
      id: 'q2-03', module: 2, objective: '2.1', prompt: '¿Qué devuelve <code>db.movies.insertOne({ title: "Soul" })</code>?',
      options: [
        { text: "{ acknowledged: true, insertedId: ObjectId('...') }", correct: true, why: 'Devuelve el _id generado.' },
        { text: "{ acknowledged: true, insertedIds: { '0': ObjectId('...') } }", correct: false, why: 'insertedIds lo devuelve insertMany.' },
        { text: "{ title: 'Soul' }", correct: false, why: 'No devuelve el documento.' },
        { text: '1', correct: false, why: 'Devuelve un documento de resultado.' },
      ],
    },
    {
      id: 'q2-04', module: 2, objective: '2.2', prompt: '¿Cómo queda el documento tras este comando?',
      code: `// Before
{ _id: 1, title: 'Up', year: 2009, rated: 'PG' }

db.movies.replaceOne({ _id: 1 }, { title: 'Up', runtime: 96 })`,
      options: [
        { text: "{ _id: 1, title: 'Up', runtime: 96 }", correct: true, why: 'El reemplazo sustituye todos los campos salvo _id.' },
        { text: "{ _id: 1, title: 'Up', year: 2009, rated: 'PG', runtime: 96 }", correct: false, why: 'Eso haría $set.' },
        { text: "{ title: 'Up', runtime: 96 }", correct: false, why: 'El _id se conserva.' },
        { text: 'No cambia: falta $set', correct: false, why: 'replaceOne no usa operadores.' },
      ],
    },
    {
      id: 'q2-05', module: 2, objective: '2.2', prompt: "¿Qué ocurre con <code>db.movies.updateOne({ _id: 1 }, { title: 'Up', runtime: 96 })</code>?",
      options: [
        { text: 'Falla: updateOne exige operadores de actualización', correct: true, why: 'Para reemplazar se usa replaceOne.' },
        { text: 'Reemplaza el documento', correct: false, why: 'mongosh rechaza un update sin operadores.' },
        { text: 'Añade title y runtime', correct: false, why: 'Para eso hace falta $set.' },
        { text: 'Inserta un documento nuevo', correct: false, why: 'No hay upsert.' },
      ],
    },
    {
      id: 'q2-06', module: 2, objective: '2.2', prompt: "Tres documentos tienen <code>rated: 'G'</code>. ¿Qué devuelve <code>db.movies.replaceOne({ rated: 'G' }, { title: 'X' })</code>?",
      options: [
        { text: 'matchedCount: 1, modifiedCount: 1', correct: true, why: 'replaceOne solo reemplaza el primer documento que coincide.' },
        { text: 'matchedCount: 3, modifiedCount: 3', correct: false, why: 'No existe un replaceMany.' },
        { text: 'matchedCount: 3, modifiedCount: 1', correct: false, why: 'matchedCount cuenta solo el documento afectado.' },
        { text: 'Un error porque coinciden varios', correct: false, why: 'No es un error.' },
      ],
    },
    {
      id: 'q2-07', module: 2, objective: '2.3', prompt: '¿Cómo queda el documento y qué devuelve la operación?',
      code: `// Before
{ _id: 1, title: 'Up' }

db.movies.updateOne({ _id: 1 }, { $set: { year: 2009 } })`,
      options: [
        { text: "{ _id: 1, title: 'Up', year: 2009 } y matchedCount: 1, modifiedCount: 1", correct: true, why: '$set crea el campo y mantiene el resto.' },
        { text: "{ _id: 1, year: 2009 } y modifiedCount: 1", correct: false, why: '$set no borra los demás campos.' },
        { text: "Sin cambios: year no existía", correct: false, why: '$set crea campos inexistentes.' },
        { text: "{ _id: 1, title: 'Up', year: 2009 } y upsertedCount: 1", correct: false, why: 'No hubo upsert.' },
      ],
    },
    {
      id: 'q2-08', module: 2, objective: '2.3', prompt: "El documento es <code>{ _id: 7, title: 'Soul' }</code>. ¿Cómo queda tras <code>updateOne({ _id: 7 }, { $set: { 'imdb.rating': 8.0 } })</code>?",
      options: [
        { text: "{ _id: 7, title: 'Soul', imdb: { rating: 8 } }", correct: true, why: 'La dot notation crea el subdocumento que falta.' },
        { text: "{ _id: 7, title: 'Soul', 'imdb.rating': 8 }", correct: false, why: 'El punto indica anidamiento, no forma parte del nombre.' },
        { text: 'Error: imdb no existe', correct: false, why: '$set crea la ruta.' },
        { text: "{ _id: 7, imdb: { rating: 8 } }", correct: false, why: 'title se mantiene.' },
      ],
    },
    {
      id: 'q2-09', module: 2, objective: '2.3', prompt: "Coco ya tiene <code>rated: 'PG'</code>. ¿Qué devuelve <code>db.movies.updateOne({ title: 'Coco' }, { $set: { rated: 'PG' } })</code>?",
      options: [
        { text: 'matchedCount: 1, modifiedCount: 0', correct: true, why: 'Coincide, pero el valor no cambia.' },
        { text: 'matchedCount: 1, modifiedCount: 1', correct: false, why: 'No hay modificación real.' },
        { text: 'matchedCount: 0, modifiedCount: 0', correct: false, why: 'El filtro sí coincide.' },
        { text: 'Un error por valor repetido', correct: false, why: 'No es un error.' },
      ],
    },
    {
      id: 'q2-10', module: 2, objective: '2.4', prompt: 'Debes poner <code>imdb.rating: 8.4</code> a la película "Wall-E" y crearla si no existe. ¿Qué comando usas?',
      options: [
        { text: "db.movies.updateOne({ title: 'Wall-E' }, { $set: { 'imdb.rating': 8.4 } }, { upsert: true })", correct: true, why: 'upsert va en el tercer argumento.' },
        { text: "db.movies.updateOne({ title: 'Wall-E', upsert: true }, { $set: { 'imdb.rating': 8.4 } })", correct: false, why: 'upsert no es parte del filtro.' },
        { text: "db.movies.updateOne({ title: 'Wall-E' }, { $set: { 'imdb.rating': 8.4 } })", correct: false, why: 'Sin upsert no inserta.' },
        { text: "db.movies.insertOne({ title: 'Wall-E', 'imdb.rating': 8.4 }, { upsert: true })", correct: false, why: 'insertOne no hace upsert y la dot notation no es válida en un insert.' },
      ],
    },
    {
      id: 'q2-11', module: 2, objective: '2.4', prompt: 'Un updateOne con <code>{ upsert: true }</code> no encuentra ningún documento. ¿Qué devuelve?',
      options: [
        { text: "matchedCount: 0, modifiedCount: 0, upsertedCount: 1 y upsertedId", correct: true, why: 'Se inserta un documento nuevo.' },
        { text: 'matchedCount: 1, modifiedCount: 1', correct: false, why: 'No había documento que coincidiera.' },
        { text: 'matchedCount: 0, modifiedCount: 0, upsertedCount: 0', correct: false, why: 'Con upsert se inserta.' },
        { text: 'Un error document not found', correct: false, why: 'No es un error.' },
      ],
    },
    {
      id: 'q2-12', module: 2, objective: '2.4', prompt: "No existe ningún documento con <code>title: 'Soul'</code>. ¿Qué crea <code>db.movies.replaceOne({ title: 'Soul' }, { title: 'Soul', year: 2020 }, { upsert: true })</code>?",
      options: [
        { text: "{ _id: ObjectId(...), title: 'Soul', year: 2020 }", correct: true, why: 'Inserta el documento de reemplazo con un _id nuevo.' },
        { text: 'Nada: replaceOne no admite upsert', correct: false, why: 'Sí lo admite.' },
        { text: "{ title: 'Soul' }", correct: false, why: 'Usa el documento de reemplazo completo.' },
        { text: 'Un error porque falta $set', correct: false, why: 'replaceOne no usa operadores.' },
      ],
    },
    {
      id: 'q2-13', module: 2, objective: '2.5', prompt: "Debes marcar con <code>adult: true</code> todas las películas con <code>rated: 'R'</code>. ¿Qué expresión es correcta?",
      options: [
        { text: "db.movies.updateMany({ rated: 'R' }, { $set: { adult: true } })", correct: true, why: 'updateMany afecta a todos los que coinciden.' },
        { text: "db.movies.updateOne({ rated: 'R' }, { $set: { adult: true } })", correct: false, why: 'Solo el primero.' },
        { text: "db.movies.updateMany({ rated: 'R' }, { adult: true })", correct: false, why: 'Falta el operador $set.' },
        { text: "db.movies.updateMany({ $set: { adult: true } }, { rated: 'R' })", correct: false, why: 'Filtro y actualización están invertidos.' },
      ],
    },
    {
      id: 'q2-14', module: 2, objective: '2.5', prompt: '¿Qué expresión incrementa en 1 el campo <code>views</code> de <strong>todos</strong> los documentos?',
      options: [
        { text: 'db.movies.updateMany({}, { $inc: { views: 1 } })', correct: true, why: 'Filtro vacío = todos los documentos.' },
        { text: 'db.movies.updateOne({}, { $inc: { views: 1 } })', correct: false, why: 'Solo el primero.' },
        { text: 'db.movies.updateMany({ $inc: { views: 1 } })', correct: false, why: 'Falta el filtro.' },
        { text: 'db.movies.updateMany({}, { views: views + 1 })', correct: false, why: 'No es una sintaxis válida.' },
      ],
    },
    {
      id: 'q2-15', module: 2, objective: '2.5', prompt: 'Un updateMany con <code>$set: { featured: true }</code> coincide con 15 documentos; 3 ya tenían <code>featured: true</code>. ¿Qué devuelve?',
      options: [
        { text: 'matchedCount: 15, modifiedCount: 12', correct: true, why: 'Los 3 que ya tenían el valor no se modifican.' },
        { text: 'matchedCount: 12, modifiedCount: 12', correct: false, why: 'matchedCount cuenta todos los que cumplen el filtro.' },
        { text: 'matchedCount: 15, modifiedCount: 15', correct: false, why: 'Tres no cambian.' },
        { text: 'matchedCount: 15, modifiedCount: 3', correct: false, why: 'Está al revés.' },
      ],
    },
    {
      id: 'q2-16', module: 2, objective: '2.6', prompt: 'La cola <code>jobs</code> tiene 2 documentos con <code>status: "pending"</code>. Dos workers ejecutan a la vez <code>db.jobs.findOneAndUpdate({ status: "pending" }, { $set: { status: "running" } }, { sort: { created: 1 } })</code>. ¿Qué ocurre?',
      options: [
        { text: 'Cada worker recibe un job distinto y no quedan jobs pending', correct: true, why: 'Cada operación es atómica: el segundo ya no ve el primero como pending.' },
        { text: 'Los dos reciben el mismo job', correct: false, why: 'Eso ocurriría con find + update separados.' },
        { text: 'Uno recibe un error de bloqueo', correct: false, why: 'MongoDB serializa las escrituras sobre el documento.' },
        { text: 'Los dos reciben null', correct: false, why: 'Hay jobs disponibles.' },
      ],
    },
    {
      id: 'q2-17', module: 2, objective: '2.6', prompt: "El documento es <code>{ _id: 1, stock: 5 }</code>. ¿Qué devuelve <code>db.items.findAndModify({ query: { _id: 1 }, update: { $inc: { stock: -1 } } })</code>?",
      options: [
        { text: '{ _id: 1, stock: 5 }', correct: true, why: 'Sin new: true devuelve el documento anterior.' },
        { text: '{ _id: 1, stock: 4 }', correct: false, why: 'Solo con new: true.' },
        { text: '{ acknowledged: true, modifiedCount: 1 }', correct: false, why: 'findAndModify devuelve el documento.' },
        { text: 'null', correct: false, why: 'El documento existe.' },
      ],
    },
    {
      id: 'q2-18', module: 2, objective: '2.6', prompt: "No existe ningún documento con <code>_id: 'seq'</code>. ¿Qué devuelve <code>db.counters.findOneAndUpdate({ _id: 'seq' }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' })</code>?",
      options: [
        { text: "{ _id: 'seq', n: 1 }", correct: true, why: 'Inserta el documento y, con after, lo devuelve.' },
        { text: 'null', correct: false, why: 'Devolvería null con returnDocument: "before".' },
        { text: "{ _id: 'seq', n: 0 }", correct: false, why: '$inc sobre un campo inexistente lo crea con el incremento.' },
        { text: 'Un error porque n no existe', correct: false, why: '$inc crea el campo.' },
      ],
    },
    {
      id: 'q2-19', module: 2, objective: '2.6', prompt: "El contador vale <code>{ _id: 'seq', n: 41 }</code>. Tres clientes ejecutan a la vez <code>findAndModify({ query: { _id: 'seq' }, update: { $inc: { n: 1 } }, new: true })</code>. ¿Qué reciben?",
      options: [
        { text: 'Los valores 42, 43 y 44 (uno cada cliente) y el contador termina en 44', correct: true, why: 'Las operaciones se aplican de una en una sobre el documento.' },
        { text: 'Los tres reciben 42 y el contador termina en 42', correct: false, why: 'No se pierden incrementos.' },
        { text: 'Los tres reciben 44', correct: false, why: 'Cada uno ve el estado tras su propio incremento.' },
        { text: 'Dos de ellos reciben un error', correct: false, why: 'No hay errores de concurrencia.' },
      ],
    },
    {
      id: 'q2-20', module: 2, objective: '2.7', prompt: "Debes borrar el comentario con <code>_id</code> <code>ObjectId('5a9427648b0beebeb6950001')</code>. ¿Qué expresión usas?",
      options: [
        { text: "db.comments.deleteOne({ _id: ObjectId('5a9427648b0beebeb6950001') })", correct: true, why: 'Filtra por el _id con su tipo ObjectId.' },
        { text: "db.comments.deleteOne({ _id: '5a9427648b0beebeb6950001' })", correct: false, why: 'Un string no es igual a un ObjectId.' },
        { text: "db.comments.delete(ObjectId('5a9427648b0beebeb6950001'))", correct: false, why: 'No existe delete().' },
        { text: "db.comments.deleteMany()", correct: false, why: 'Sin filtro no es válido, y {} borraría todos.' },
      ],
    },
    {
      id: 'q2-21', module: 2, objective: '2.7', prompt: 'En el dataset de la guía, solo Casablanca (1942) y Metropolis (1927) son anteriores a 1950. ¿Qué devuelve <code>db.movies.deleteMany({ year: { $lt: 1950 } })</code>?',
      options: [
        { text: '{ acknowledged: true, deletedCount: 2 }', correct: true, why: 'Borra todos los que cumplen el filtro.' },
        { text: '{ acknowledged: true, deletedCount: 1 }', correct: false, why: 'Eso haría deleteOne.' },
        { text: '{ acknowledged: true, deletedCount: 0 }', correct: false, why: 'Hay dos que coinciden.' },
        { text: 'Los documentos borrados', correct: false, why: 'deleteMany devuelve un resumen.' },
      ],
    },
    {
      id: 'q2-22', module: 2, objective: '2.7', prompt: 'Quieres eliminar todos los documentos de <code>comments</code> pero mantener la colección y sus índices. ¿Qué usas?',
      options: [
        { text: 'db.comments.deleteMany({})', correct: true, why: 'Borra todos los documentos y conserva la colección.' },
        { text: 'db.comments.drop()', correct: false, why: 'Elimina también la colección y los índices.' },
        { text: 'db.comments.deleteOne({})', correct: false, why: 'Solo borra uno.' },
        { text: 'db.comments.remove()', correct: false, why: 'Es un método antiguo y no recomendado.' },
      ],
    },
    {
      id: 'q2-23', module: 2, objective: '2.8', prompt: 'Debes buscar la película cuyo título es exactamente "Jaws". ¿Qué expresión es correcta?',
      options: [
        { text: "db.movies.find({ title: 'Jaws' })", correct: true, why: 'Igualdad simple { campo: valor }.' },
        { text: "db.movies.find({ title = 'Jaws' })", correct: false, why: 'Se usan dos puntos, no un igual.' },
        { text: "db.movies.find('title', 'Jaws')", correct: false, why: 'El filtro es un documento.' },
        { text: "db.movies.find({ $title: 'Jaws' })", correct: false, why: 'Los campos no llevan $.' },
      ],
    },
    {
      id: 'q2-24', module: 2, objective: '2.8', prompt: "¿Qué devuelve <code>db.movies.findOne({ title: 'Nope' })</code> si no existe esa película?",
      options: [
        { text: 'null', correct: true, why: 'findOne devuelve null si nada coincide.' },
        { text: 'Un cursor vacío', correct: false, why: 'Eso devolvería find.' },
        { text: '{}', correct: false, why: 'No devuelve un documento vacío.' },
        { text: 'Un error', correct: false, why: 'No coincidir no es un error.' },
      ],
    },
    {
      id: 'q2-25', module: 2, objective: '2.9', prompt: "¿Qué documentos devuelve <code>db.c.find({ tags: 'a' })</code>?",
      code: `A: { tags: ['a', 'b'] }
B: { tags: ['b', 'a'] }
C: { tags: ['a'] }
D: { tags: 'a' }
E: { tags: ['b'] }`,
      options: [
        { text: 'A, B, C y D', correct: true, why: 'Coinciden los arrays que contienen "a" y el valor escalar "a".' },
        { text: 'Solo D', correct: false, why: 'Los arrays que contienen el valor también coinciden.' },
        { text: 'A, B y C', correct: false, why: 'D también es igual a "a".' },
        { text: 'Solo C', correct: false, why: 'No hace falta que el array sea exactamente ["a"].' },
      ],
    },
    {
      id: 'q2-26', module: 2, objective: '2.9', prompt: "Con los mismos documentos, ¿qué devuelve <code>db.c.find({ tags: ['a', 'b'] })</code>?",
      code: `A: { tags: ['a', 'b'] }
B: { tags: ['b', 'a'] }
C: { tags: ['a'] }
D: { tags: 'a' }`,
      options: [
        { text: 'Solo A', correct: true, why: 'Comparar con un array exige el array exacto y en el mismo orden.' },
        { text: 'A y B', correct: false, why: 'B tiene otro orden.' },
        { text: 'A, B y C', correct: false, why: 'C no tiene "b".' },
        { text: 'Ninguno', correct: false, why: 'A coincide.' },
      ],
    },
    {
      id: 'q2-27', module: 2, objective: '2.9', prompt: "¿Qué devuelve <code>db.movies.find({ 'genres.0': 'Drama' })</code>?",
      options: [
        { text: 'Los documentos cuyo primer género es Drama', correct: true, why: 'genres.0 es la posición 0 del array.' },
        { text: 'Los documentos que tienen Drama en cualquier posición', correct: false, why: "Eso sería { genres: 'Drama' }." },
        { text: 'Los documentos con un único género', correct: false, why: 'No compara la longitud.' },
        { text: 'Un error de sintaxis', correct: false, why: 'Es válido.' },
      ],
    },
    {
      id: 'q2-28', module: 2, objective: '2.10', prompt: '¿Qué documentos devuelve <code>db.c.find({ score: { $gt: 5, $lt: 10 } })</code>?',
      code: `A: { score: 5 }
B: { score: 7 }
C: { score: 10 }
D: { score: [3, 12] }`,
      options: [
        { text: 'B y D', correct: true, why: 'Sin $elemMatch, en un array cada condición puede cumplirla un elemento distinto (12 > 5 y 3 < 10).' },
        { text: 'Solo B', correct: false, why: 'D también coincide por la semántica de arrays.' },
        { text: 'A, B y C', correct: false, why: '$gt y $lt son estrictos.' },
        { text: 'B y C', correct: false, why: '10 no es menor que 10.' },
      ],
    },
    {
      id: 'q2-29', module: 2, objective: '2.10', prompt: "¿Qué filtro devuelve las películas con <code>runtime</code> entre 90 y 120 minutos, ambos incluidos?",
      options: [
        { text: '{ runtime: { $gte: 90, $lte: 120 } }', correct: true, why: 'Rango cerrado en el mismo campo.' },
        { text: '{ runtime: { $gt: 90, $lt: 120 } }', correct: false, why: 'Excluye 90 y 120.' },
        { text: '{ runtime: { $gte: 90 }, runtime: { $lte: 120 } }', correct: false, why: 'La clave repetida pisa a la primera.' },
        { text: '{ $gte: { runtime: 90 }, $lte: { runtime: 120 } }', correct: false, why: 'Los operadores van dentro del campo.' },
      ],
    },
    {
      id: 'q2-30', module: 2, objective: '2.10', prompt: "¿Qué documentos devuelve <code>db.c.find({ qty: { $ne: 20 } })</code>?",
      code: `A: { qty: 20 }
B: { qty: 15 }
C: { item: 'x' }
D: { qty: null }`,
      options: [
        { text: 'B, C y D', correct: true, why: '$ne incluye los documentos sin el campo o con null.' },
        { text: 'Solo B', correct: false, why: 'C y D tampoco tienen qty igual a 20.' },
        { text: 'B y D', correct: false, why: 'C, sin qty, también coincide.' },
        { text: 'A', correct: false, why: 'A es el único excluido.' },
      ],
    },
    {
      id: 'q2-31', module: 2, objective: '2.11', prompt: "¿Qué documentos devuelve <code>db.movies.find({ rated: { $in: ['G', 'PG'] } })</code>?",
      code: `A: { title: 'Toy Story', rated: 'G' }
B: { title: 'Coco', rated: 'PG' }
C: { title: 'Dune', rated: 'PG-13' }
D: { title: 'Metropolis' }`,
      options: [
        { text: 'A y B', correct: true, why: '$in compara con cada valor de la lista (igualdad exacta).' },
        { text: 'A, B y C', correct: false, why: "'PG-13' no es igual a 'PG'." },
        { text: 'A, B y D', correct: false, why: 'Un campo inexistente no está en la lista.' },
        { text: 'Solo A', correct: false, why: 'B también coincide.' },
      ],
    },
    {
      id: 'q2-32', module: 2, objective: '2.11', prompt: "¿Qué hace <code>{ genres: { $in: ['Horror', 'Western'] } }</code> si <code>genres</code> es un array?",
      options: [
        { text: 'Devuelve los documentos cuyo array contiene Horror o Western', correct: true, why: 'Basta con que un elemento esté en la lista.' },
        { text: 'Devuelve los documentos cuyo array es exactamente ["Horror", "Western"]', correct: false, why: 'Eso sería igualdad con un array.' },
        { text: 'Exige que contenga los dos', correct: false, why: 'Eso sería $all.' },
        { text: 'Da error porque genres es un array', correct: false, why: '$in funciona con arrays.' },
      ],
    },
    {
      id: 'q2-33', module: 2, objective: '2.11', prompt: "¿Qué filtro equivale a <code>{ year: { $in: [1994, 2014] } }</code>?",
      options: [
        { text: '{ $or: [ { year: 1994 }, { year: 2014 } ] }', correct: true, why: '$in sobre un campo equivale a un $or de igualdades.' },
        { text: '{ $and: [ { year: 1994 }, { year: 2014 } ] }', correct: false, why: 'Un escalar no puede valer las dos cosas.' },
        { text: '{ year: { $gte: 1994, $lte: 2014 } }', correct: false, why: 'Es un rango, no dos valores.' },
        { text: '{ year: [1994, 2014] }', correct: false, why: 'Compara con un array exacto.' },
      ],
    },
    {
      id: 'q2-34', module: 2, objective: '2.12', prompt: '¿Qué documentos devuelve el siguiente filtro?',
      code: `A: { results: [ { product: 'abc', score: 10 }, { product: 'xyz', score: 5 } ] }
B: { results: [ { product: 'xyz', score: 9 } ] }
C: { results: [ { product: 'abc', score: 8 }, { product: 'xyz', score: 7 } ] }

db.c.find({ results: { $elemMatch: { product: 'xyz', score: { $gte: 8 } } } })`,
      options: [
        { text: 'Solo B', correct: true, why: 'Solo B tiene un elemento con product xyz y score >= 8 a la vez.' },
        { text: 'A y B', correct: false, why: 'En A, el elemento xyz tiene score 5.' },
        { text: 'A, B y C', correct: false, why: '$elemMatch exige ambas condiciones en el mismo elemento.' },
        { text: 'B y C', correct: false, why: 'En C, xyz tiene score 7.' },
      ],
    },
    {
      id: 'q2-35', module: 2, objective: '2.12', prompt: '¿Qué documentos devuelve <code>db.c.find({ scores: { $elemMatch: { $gte: 80, $lt: 85 } } })</code>?',
      code: `A: { scores: [82, 90] }
B: { scores: [70, 90] }
C: { scores: [85] }`,
      options: [
        { text: 'Solo A', correct: true, why: '82 cumple las dos condiciones a la vez.' },
        { text: 'A y B', correct: false, why: 'En B ningún número está entre 80 y 85.' },
        { text: 'A y C', correct: false, why: '85 no es menor que 85.' },
        { text: 'A, B y C', correct: false, why: 'Sin $elemMatch, B coincidiría (90 >= 80 y 70 < 85).' },
      ],
    },
    {
      id: 'q2-36', module: 2, objective: '2.12', multi: true, prompt: 'Un documento tiene <code>reviews: [ { user: "ana", score: 3 }, { user: "luis", score: 9 } ]</code>. ¿Qué filtros lo devuelven? (elige 2)',
      options: [
        { text: "{ 'reviews.user': 'ana', 'reviews.score': { $gte: 8 } }", correct: true, why: 'Cada condición la cumple un elemento distinto.' },
        { text: "{ reviews: { $elemMatch: { user: 'luis', score: { $gte: 8 } } } }", correct: true, why: 'El elemento de luis cumple las dos condiciones.' },
        { text: "{ reviews: { $elemMatch: { user: 'ana', score: { $gte: 8 } } } }", correct: false, why: 'La review de ana tiene score 3.' },
        { text: "{ reviews: { user: 'ana' } }", correct: false, why: 'Busca un elemento idéntico a { user: "ana" }.' },
      ],
    },
    {
      id: 'q2-37', module: 2, objective: '2.13', prompt: "¿Qué significa <code>{ c: 3, $or: [ { a: 1 }, { b: 2 } ] }</code>?",
      options: [
        { text: 'c = 3 AND (a = 1 OR b = 2)', correct: true, why: 'Las claves de nivel superior se combinan con AND.' },
        { text: 'c = 3 OR a = 1 OR b = 2', correct: false, why: 'c no está dentro del $or.' },
        { text: '(c = 3 AND a = 1) OR b = 2', correct: false, why: 'El AND implícito se aplica al $or completo.' },
        { text: 'Es inválido: $or debe ir solo', correct: false, why: 'Se puede combinar con otros campos.' },
      ],
    },
    {
      id: 'q2-38', module: 2, objective: '2.13', prompt: "¿Qué documentos devuelve <code>db.c.find({ $nor: [ { price: 1.99 }, { sale: true } ] })</code>?",
      code: `A: { price: 1.99, sale: false }
B: { price: 2.99, sale: false }
C: { price: 2.99 }
D: { sale: true }`,
      options: [
        { text: 'B y C', correct: true, why: 'Ni price es 1.99 ni sale es true; los campos ausentes cuentan como "no se cumple".' },
        { text: 'Solo B', correct: false, why: 'C no tiene sale, así que tampoco cumple sale: true.' },
        { text: 'A y D', correct: false, why: 'Son justo los excluidos.' },
        { text: 'B, C y D', correct: false, why: 'D tiene sale: true.' },
      ],
    },
    {
      id: 'q2-39', module: 2, objective: '2.13', prompt: '¿Qué documentos devuelve este filtro?',
      code: `A: { qty: 5,  sale: true }
B: { qty: 60, price: 3 }
C: { qty: 30, sale: true }
D: { qty: 70, price: 9 }

db.c.find({ $and: [
  { $or: [ { qty: { $lt: 10 } }, { qty: { $gt: 50 } } ] },
  { $or: [ { sale: true }, { price: { $lt: 5 } } ] }
] })`,
      options: [
        { text: 'A y B', correct: true, why: 'A: qty < 10 y sale. B: qty > 50 y price < 5. C falla el primer $or y D el segundo.' },
        { text: 'A, B y D', correct: false, why: 'D tiene price 9 y no tiene sale.' },
        { text: 'A, B y C', correct: false, why: 'C tiene qty 30.' },
        { text: 'Solo A', correct: false, why: 'B también cumple ambos.' },
      ],
    },
    {
      id: 'q2-40', module: 2, objective: '2.14', prompt: '¿Qué devuelve el comando?',
      code: `{ title: 'A', year: 2001 }
{ title: 'B', year: 2010 }
{ title: 'C', year: 1999 }
{ title: 'D', year: 2015 }

db.c.find({}, { title: 1, _id: 0 }).sort({ year: -1 }).limit(2)`,
      options: [
        { text: "{ title: 'D' }, { title: 'B' }", correct: true, why: 'Los dos años más altos, de mayor a menor.' },
        { text: "{ title: 'C' }, { title: 'A' }", correct: false, why: 'Eso sería sort({ year: 1 }).' },
        { text: "{ title: 'A' }, { title: 'B' }", correct: false, why: 'limit se aplica después de ordenar.' },
        { text: "{ title: 'B' }, { title: 'D' }", correct: false, why: 'El orden es descendente.' },
      ],
    },
    {
      id: 'q2-41', module: 2, objective: '2.14', prompt: 'Con <code>sort({ a: 1, b: -1 })</code>, ¿en qué orden salen estos documentos?',
      code: `X: { a: 2, b: 1 }
Y: { a: 1, b: 1 }
Z: { a: 1, b: 5 }`,
      options: [
        { text: 'Z, Y, X', correct: true, why: 'Primero por a ascendente; entre los a = 1, b descendente.' },
        { text: 'Y, Z, X', correct: false, why: 'b es descendente.' },
        { text: 'X, Z, Y', correct: false, why: 'a es ascendente.' },
        { text: 'X, Y, Z', correct: false, why: 'No es el orden de inserción.' },
      ],
    },
    {
      id: 'q2-42', module: 2, objective: '2.15', prompt: '¿Qué proyección es <strong>incorrecta</strong>?',
      options: [
        { text: "{ title: 1, 'imdb.rating': 0 }", correct: true, why: 'Mezcla inclusión y exclusión.' },
        { text: "{ title: 1, 'imdb.rating': 1, _id: 0 }", correct: false, why: 'Inclusiones y _id: 0 es válido.' },
        { text: '{ cast: 0, reviews: 0 }', correct: false, why: 'Solo exclusiones.' },
        { text: '{ _id: 0 }', correct: false, why: 'Excluye solo _id.' },
      ],
    },
    {
      id: 'q2-43', module: 2, objective: '2.15', prompt: "¿Qué devuelve <code>db.movies.find({ title: 'Up' }, { title: 1, year: 1 })</code>?",
      options: [
        { text: "{ _id: ObjectId(...), title: 'Up', year: 2009 }", correct: true, why: '_id se incluye salvo que pongas _id: 0.' },
        { text: "{ title: 'Up', year: 2009 }", correct: false, why: 'Falta excluir el _id explícitamente.' },
        { text: 'El documento completo', correct: false, why: 'La proyección limita los campos.' },
        { text: 'Un error por no excluir _id', correct: false, why: 'Es válido.' },
      ],
    },
    {
      id: 'q2-44', module: 2, objective: '2.16', multi: true, prompt: 'En mongosh, ¿cómo obtienes <strong>todos</strong> los documentos de un cursor con miles de resultados? (elige 2)',
      options: [
        { text: 'cursor.toArray()', correct: true, why: 'Devuelve todos en un array.' },
        { text: 'Recorrerlo con cursor.forEach(...) o con while (cursor.hasNext()) cursor.next()', correct: true, why: 'Iterar el cursor hasta el final.' },
        { text: 'cursor.next()', correct: false, why: 'Solo devuelve un documento.' },
        { text: 'Mostrar el cursor una vez en la consola', correct: false, why: 'mongosh muestra solo el primer lote de 20 (hay que escribir it).' },
      ],
    },
    {
      id: 'q2-45', module: 2, objective: '2.17', multi: true, prompt: '¿Qué expresiones cuentan las películas posteriores al año 2000? (elige 2)',
      options: [
        { text: 'db.movies.countDocuments({ year: { $gt: 2000 } })', correct: true, why: 'Conteo exacto con filtro.' },
        { text: "db.movies.aggregate([ { $match: { year: { $gt: 2000 } } }, { $count: 'total' } ])", correct: true, why: 'Pipeline con $count.' },
        { text: 'db.movies.estimatedDocumentCount({ year: { $gt: 2000 } })', correct: false, why: 'No acepta filtro.' },
        { text: 'db.movies.find({ year: { $gt: 2000 } }).length', correct: false, why: 'Un cursor no tiene la propiedad length.' },
      ],
    },
    {
      id: 'q2-46', module: 2, objective: '2.17', prompt: '¿Qué caracteriza a <code>estimatedDocumentCount()</code>?',
      options: [
        { text: 'Usa los metadatos de la colección: es rápido, cuenta toda la colección y no acepta filtro', correct: true, why: 'Para filtrar se usa countDocuments.' },
        { text: 'Cuenta exactamente los documentos que cumplen un filtro', correct: false, why: 'Eso es countDocuments.' },
        { text: 'Recorre todos los documentos uno a uno', correct: false, why: 'Lee los metadatos.' },
        { text: 'Solo funciona en Atlas', correct: false, why: 'Funciona en cualquier despliegue.' },
      ],
    },
    {
      id: 'q2-47', module: 2, objective: '2.18', prompt: '¿Qué comando define un índice de Atlas Search con mapeo dinámico sobre <code>movies</code>?',
      options: [
        { text: "db.movies.createSearchIndex('default', { mappings: { dynamic: true } })", correct: true, why: 'createSearchIndex(nombre, definición).' },
        { text: "db.movies.createIndex({ title: 'search' })", correct: false, why: "'search' no es un tipo de índice." },
        { text: "db.movies.createIndex({ title: 'text' })", correct: false, why: 'Crea un índice de texto clásico, no de Atlas Search.' },
        { text: 'db.movies.createSearchIndex({ title: 1 })', correct: false, why: 'La definición necesita mappings.' },
      ],
    },
    {
      id: 'q2-48', module: 2, objective: '2.18', prompt: '¿Qué definición indexa <strong>solo</strong> el campo <code>plot</code> como texto?',
      options: [
        { text: "{ mappings: { dynamic: false, fields: { plot: { type: 'string' } } } }", correct: true, why: 'Mapeo estático con el campo listado.' },
        { text: '{ mappings: { dynamic: true } }', correct: false, why: 'Indexa todos los campos.' },
        { text: '{ plot: 1 }', correct: false, why: 'Es la sintaxis de un índice normal.' },
        { text: "{ mappings: { fields: ['plot'] } }", correct: false, why: 'fields es un documento con un tipo por campo.' },
      ],
    },
    {
      id: 'q2-49', module: 2, objective: '2.19', prompt: 'Quieres buscar "love" en los campos title y plot con el índice <code>default</code>. ¿Qué etapa es correcta?',
      options: [
        { text: "{ $search: { text: { query: 'love', path: ['title', 'plot'] } } }", correct: true, why: 'path admite un array de campos.' },
        { text: "{ $match: { $search: 'love' } }", correct: false, why: '$search es una etapa, no un operador de $match.' },
        { text: "{ $search: { text: 'love', fields: ['title', 'plot'] } }", correct: false, why: 'text recibe query y path.' },
        { text: "{ $text: { $search: 'love' } }", correct: false, why: 'Es el operador del índice de texto clásico, no Atlas Search.' },
      ],
    },
    {
      id: 'q2-50', module: 2, objective: '2.19', prompt: '¿Dónde debe ir la etapa <code>$search</code> en un pipeline?',
      options: [
        { text: 'Siempre la primera', correct: true, why: 'Atlas Search exige que $search sea la primera etapa.' },
        { text: 'Siempre la última', correct: false, why: 'La última puede ser $out o $merge.' },
        { text: 'Después de $match', correct: false, why: 'Debe ir antes que cualquier otra.' },
        { text: 'En cualquier posición', correct: false, why: 'Solo la primera.' },
      ],
    },
    {
      id: 'q2-51', module: 2, objective: '2.20', prompt: '¿Cuál es la salida de este pipeline?',
      code: `{ item: 'a', qty: 2, store: 'N' }
{ item: 'b', qty: 5, store: 'S' }
{ item: 'c', qty: 1, store: 'N' }
{ item: 'd', qty: 4, store: 'N' }

db.sales.aggregate([
  { $match: { qty: { $gte: 2 } } },
  { $group: { _id: '$store', total: { $sum: '$qty' } } }
])`,
      options: [
        { text: "{ _id: 'N', total: 6 }, { _id: 'S', total: 5 }", correct: true, why: 'c (qty 1) se filtra; N suma 2 + 4.' },
        { text: "{ _id: 'N', total: 7 }, { _id: 'S', total: 5 }", correct: false, why: 'c queda fuera por el $match.' },
        { text: "{ _id: 'N', total: 2 }, { _id: 'S', total: 1 }", correct: false, why: '$sum: "$qty" suma cantidades, no cuenta documentos.' },
        { text: "{ store: 'N', total: 6 }, { store: 'S', total: 5 }", correct: false, why: 'La clave del grupo se llama _id.' },
      ],
    },
    {
      id: 'q2-52', module: 2, objective: '2.20', prompt: '¿Qué devuelve <code>db.c.aggregate([ { $group: { _id: null, avg: { $avg: "$price" } } } ])</code> sobre los precios 10, 20 y 30?',
      options: [
        { text: '{ _id: null, avg: 20 }', correct: true, why: '_id: null agrupa toda la colección.' },
        { text: '{ avg: 20 }', correct: false, why: 'El documento incluye _id: null.' },
        { text: 'Tres documentos, uno por precio', correct: false, why: 'Hay un único grupo.' },
        { text: '{ _id: null, avg: 60 }', correct: false, why: '60 sería la suma.' },
      ],
    },
    {
      id: 'q2-53', module: 2, objective: '2.21', prompt: '¿Qué devuelve este pipeline?',
      code: `// orders
{ _id: 1, item: 'pen' }
{ _id: 2, item: 'cup' }
// inventory
{ sku: 'pen', stock: 10 }
{ sku: 'pen', stock: 4 }

db.orders.aggregate([
  { $lookup: { from: 'inventory', localField: 'item', foreignField: 'sku', as: 'stock' } }
])`,
      options: [
        { text: "{ _id: 1, item: 'pen', stock: [ {...10}, {...4} ] } y { _id: 2, item: 'cup', stock: [] }", correct: true, why: 'Left outer join: cup se conserva con un array vacío.' },
        { text: "Solo { _id: 1, item: 'pen', stock: [ ... ] }", correct: false, why: '$lookup no elimina documentos sin coincidencias.' },
        { text: "{ _id: 1, item: 'pen', stock: { sku: 'pen', stock: 10 } } y { _id: 2, item: 'cup', stock: null }", correct: false, why: 'as siempre es un array.' },
        { text: 'Dos documentos para pen (uno por coincidencia) y uno para cup', correct: false, why: 'Eso haría un $unwind posterior.' },
      ],
    },
    {
      id: 'q2-54', module: 2, objective: '2.21', prompt: 'En un <code>$lookup</code>, el <code>localField</code> es un array <code>[1, 3]</code>. ¿Con qué documentos de <code>from</code> se une?',
      options: [
        { text: 'Con los que tienen foreignField igual a 1 o a 3', correct: true, why: 'Cada elemento del array se compara por separado.' },
        { text: 'Solo con los que tienen foreignField igual a [1, 3]', correct: false, why: 'Se compara elemento a elemento.' },
        { text: 'Con ninguno: localField no puede ser un array', correct: false, why: 'Se admite un array.' },
        { text: 'Con todos los documentos de from', correct: false, why: 'Solo con los que coinciden.' },
      ],
    },
    {
      id: 'q2-55', module: 2, objective: '2.22', prompt: '¿Qué efecto tiene <code>db.movies.aggregate([ { $match: { year: 1994 } }, { $out: "movies1994" } ])</code> si <code>movies1994</code> ya tenía documentos?',
      options: [
        { text: 'movies1994 queda con solo las películas de 1994; los documentos anteriores desaparecen', correct: true, why: '$out reemplaza la colección destino.' },
        { text: 'Se añaden las películas de 1994 a las existentes', correct: false, why: 'Eso se parecería a $merge.' },
        { text: 'Falla porque la colección existe', correct: false, why: '$out sobrescribe.' },
        { text: 'Devuelve los documentos y no modifica nada', correct: false, why: 'Escribe en movies1994 y no devuelve documentos.' },
      ],
    },
    {
      id: 'q2-56', module: 2, objective: '2.22', prompt: '¿Cómo se escribe el resultado en la colección <code>yearly</code> de otra base de datos llamada <code>reports</code>?',
      options: [
        { text: "{ $out: { db: 'reports', coll: 'yearly' } }", correct: true, why: '$out acepta un documento con db y coll.' },
        { text: "{ $out: 'reports.yearly' }", correct: false, why: 'Crearía una colección llamada "reports.yearly" en la base de datos actual.' },
        { text: "{ $out: ['reports', 'yearly'] }", correct: false, why: 'No acepta un array.' },
        { text: "{ $into: { db: 'reports', coll: 'yearly' } }", correct: false, why: '$into no existe.' },
      ],
    },

    // ------------------------------------------------------------ Module 3 (17%)
    {
      id: 'q3-01', module: 3, objective: '3.1', prompt: "<code>db.movies.find({ year: 1994, rated: 'R' })</code> hace COLLSCAN. ¿Qué índice la mejora?",
      options: [
        { text: '{ year: 1, rated: 1 }', correct: true, why: 'Cubre los dos campos de igualdad del filtro.' },
        { text: '{ title: 1 }', correct: false, why: 'El filtro no usa title.' },
        { text: "{ year: 'text' }", correct: false, why: 'Un índice de texto no sirve para igualdad numérica.' },
        { text: '{ runtime: 1, year: 1 }', correct: false, why: 'Empieza por runtime, que no está en el filtro.' },
      ],
    },
    {
      id: 'q3-02', module: 3, objective: '3.1', prompt: "¿Cuál es el mejor índice para <code>find({ rated: 'R', year: { $gte: 2000 } })</code>?",
      options: [
        { text: '{ rated: 1, year: 1 }', correct: true, why: 'Igualdad primero y rango después: el recorrido del índice es más estrecho.' },
        { text: '{ year: 1, rated: 1 }', correct: false, why: 'Funciona, pero con el rango primero examina más claves.' },
        { text: '{ rated: 1 }', correct: false, why: 'Mejora, pero no resuelve el rango sobre year.' },
        { text: '{ _id: 1 }', correct: false, why: 'No sirve a este filtro.' },
      ],
    },
    {
      id: 'q3-03', module: 3, objective: '3.1', multi: true, prompt: 'Existe el índice <code>{ a: 1, b: 1, c: 1 }</code>. ¿Qué filtros pueden usarlo? (elige 2)',
      options: [
        { text: '{ a: 5 }', correct: true, why: 'a es prefijo.' },
        { text: '{ a: 5, b: 2 }', correct: true, why: 'a, b es prefijo.' },
        { text: '{ b: 2, c: 3 }', correct: false, why: 'Falta el prefijo a.' },
        { text: '{ c: 3 }', correct: false, why: 'c no es prefijo.' },
      ],
    },
    {
      id: 'q3-04', module: 3, objective: '3.1', prompt: '¿El índice <code>{ runtime: -1 }</code> sirve a <code>find({ runtime: { $gt: 120 } }).sort({ runtime: 1 })</code>?',
      options: [
        { text: 'Sí: en un índice de un campo el sentido da igual, se puede recorrer al revés', correct: true, why: 'Sirve al filtro y al orden en ambos sentidos.' },
        { text: 'No: el sentido debe coincidir', correct: false, why: 'Solo importa en índices compuestos.' },
        { text: 'Solo para el filtro, no para el sort', correct: false, why: 'También sirve al sort.' },
        { text: 'Solo si se añade hint()', correct: false, why: 'El planificador lo elige solo.' },
      ],
    },
    {
      id: 'q3-05', module: 3, objective: '3.2', prompt: "<code>db.movies.find({ genres: 'Drama' })</code> hace COLLSCAN y <code>genres</code> es un array. ¿Qué índice la mejora?",
      options: [
        { text: '{ genres: 1 }', correct: true, why: 'Se convierte en multikey automáticamente.' },
        { text: "{ 'genres.$': 1 }", correct: false, why: 'No es una sintaxis válida de índice.' },
        { text: "{ genres: 'multikey' }", correct: false, why: 'No existe ese tipo.' },
        { text: 'No se pueden indexar arrays', correct: false, why: 'Sí se puede.' },
      ],
    },
    {
      id: 'q3-06', module: 3, objective: '3.2', prompt: "¿Qué índice mejora <code>find({ 'reviews.user': 'ana' })</code>, donde reviews es un array de subdocumentos?",
      options: [
        { text: "{ 'reviews.user': 1 }", correct: true, why: 'Índice multikey sobre el campo de los subdocumentos.' },
        { text: '{ reviews: 1 }', correct: false, why: 'Indexa los subdocumentos completos.' },
        { text: '{ user: 1 }', correct: false, why: 'user no está en la raíz.' },
        { text: "{ reviews: 'user' }", correct: false, why: 'No es una sintaxis válida.' },
      ],
    },
    {
      id: 'q3-07', module: 3, objective: '3.2', prompt: 'En documentos donde <code>genres</code> y <code>languages</code> son arrays, ¿qué ocurre con <code>createIndex({ genres: 1, languages: 1 })</code>?',
      options: [
        { text: 'Falla: un índice compuesto no puede indexar dos arrays del mismo documento', correct: true, why: 'Error "cannot index parallel arrays".' },
        { text: 'Se crea un índice multikey doble', correct: false, why: 'No está permitido.' },
        { text: 'Indexa solo el primer campo', correct: false, why: 'Falla entero.' },
        { text: 'Se crea, pero no se usa', correct: false, why: 'Ni siquiera se crea.' },
      ],
    },
    {
      id: 'q3-08', module: 3, objective: '3.3', prompt: '¿Qué índice evita el sort en memoria de <code>db.movies.find().sort({ released: -1, title: 1 })</code>?',
      options: [
        { text: '{ released: -1, title: 1 }', correct: true, why: 'Mismos campos, orden y sentidos.' },
        { text: '{ released: -1, title: -1 }', correct: false, why: 'Solo coincide un sentido.' },
        { text: '{ title: 1, released: -1 }', correct: false, why: 'Los campos están en otro orden.' },
        { text: '{ released: 1 }', correct: false, why: 'No cubre el segundo campo.' },
      ],
    },
    {
      id: 'q3-09', module: 3, objective: '3.3', multi: true, prompt: '¿Qué índices sirven a <code>sort({ a: -1, b: 1 })</code>? (elige 2)',
      options: [
        { text: '{ a: -1, b: 1 }', correct: true, why: 'Coincide exactamente.' },
        { text: '{ a: 1, b: -1 }', correct: true, why: 'Es el inverso completo.' },
        { text: '{ a: 1, b: 1 }', correct: false, why: 'Solo coincide b.' },
        { text: '{ b: 1, a: -1 }', correct: false, why: 'Orden de campos distinto.' },
      ],
    },
    {
      id: 'q3-10', module: 3, objective: '3.3', prompt: 'Solo existe <code>{ year: 1 }</code>. ¿Es suficiente para <code>find().sort({ year: 1, title: 1 })</code>?',
      options: [
        { text: 'No del todo: hace falta un índice compuesto { year: 1, title: 1 } para evitar la ordenación en memoria', correct: true, why: 'El índice simple no ordena por title dentro de cada año.' },
        { text: 'Sí, el índice ordena por todos los campos', correct: false, why: 'Solo ordena por year.' },
        { text: 'Sí, si se crea también { title: 1 }', correct: false, why: 'Dos índices simples no sustituyen a uno compuesto para un sort.' },
        { text: 'No se puede ordenar por dos campos', correct: false, why: 'Sí se puede.' },
      ],
    },
    {
      id: 'q3-11', module: 3, objective: '3.4', prompt: '¿Cuántos índices tiene la colección según esta salida?',
      code: `[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  { v: 2, key: { rated: 1 }, name: 'rated_1' },
  { v: 2, key: { year: -1, title: 1 }, name: 'year_-1_title_1' },
  { v: 2, key: { cast: 1 }, name: 'cast_1' }
]`,
      options: [
        { text: '4', correct: true, why: 'Cada elemento del array es un índice, incluido _id_.' },
        { text: '3', correct: false, why: 'El de _id también cuenta.' },
        { text: '5', correct: false, why: 'year_-1_title_1 es un solo índice compuesto.' },
        { text: '2', correct: false, why: 'Hay cuatro entradas.' },
      ],
    },
    {
      id: 'q3-12', module: 3, objective: '3.4', prompt: 'En una colección nueva se ejecutan <code>createIndex({ a: 1 })</code>, <code>createIndex({ a: -1 })</code> y <code>createIndex({ a: 1 })</code>. ¿Cuántos índices hay?',
      options: [
        { text: '3', correct: true, why: '_id_, a_1 y a_-1; el tercer comando repite a_1.' },
        { text: '4', correct: false, why: 'El repetido no crea otro índice.' },
        { text: '2', correct: false, why: 'a_1 y a_-1 son distintos.' },
        { text: '1', correct: false, why: 'Se crean índices nuevos.' },
      ],
    },
    {
      id: 'q3-13', module: 3, objective: '3.4', prompt: 'Una colección tiene 5 índices. Ejecutas <code>db.movies.dropIndexes()</code>. ¿Cuántos quedan?',
      options: [
        { text: '1 (el de _id)', correct: true, why: 'dropIndexes borra todos menos _id_.' },
        { text: '0', correct: false, why: '_id_ no se puede borrar.' },
        { text: '5', correct: false, why: 'Sí borra los demás.' },
        { text: '4', correct: false, why: 'Borra todos los que no son _id_.' },
      ],
    },
    {
      id: 'q3-14', module: 3, objective: '3.5', multi: true, prompt: '¿Qué costos tienen los índices? (elige 2)',
      options: [
        { text: 'Escrituras más lentas, porque cada insert, update o delete actualiza los índices', correct: true, why: 'Más índices = más trabajo por escritura.' },
        { text: 'Espacio en disco y en memoria', correct: true, why: 'Deben caber en RAM para ser eficientes.' },
        { text: 'Lecturas más lentas', correct: false, why: 'Aceleran las lecturas que los usan.' },
        { text: 'Pérdida de datos al borrarlos', correct: false, why: 'Borrar un índice no borra documentos.' },
      ],
    },
    {
      id: 'q3-15', module: 3, objective: '3.5', prompt: '¿Qué consecuencia tiene borrar un índice que usan las consultas más frecuentes?',
      options: [
        { text: 'Las consultas devuelven lo mismo, pero hacen COLLSCAN: más lentas y con más carga', correct: true, why: 'El índice solo afecta al rendimiento.' },
        { text: 'Las consultas dejan de funcionar', correct: false, why: 'No necesitan el índice para funcionar.' },
        { text: 'Las escrituras se vuelven más lentas', correct: false, why: 'Al contrario: se aceleran.' },
        { text: 'Se borran los documentos indexados', correct: false, why: 'Los documentos no se tocan.' },
      ],
    },
    {
      id: 'q3-16', module: 3, objective: '3.5', prompt: 'Una colección recibe muchísimas escrituras y tiene 15 índices, varios sin usar. ¿Qué conviene hacer?',
      options: [
        { text: 'Eliminar los índices que ninguna consulta usa', correct: true, why: 'Solo añaden costo a cada escritura.' },
        { text: 'Añadir más índices para acelerar las escrituras', correct: false, why: 'Los índices ralentizan las escrituras.' },
        { text: 'Indexar todos los campos', correct: false, why: 'Empeora las escrituras y el uso de memoria.' },
        { text: 'Nada: los índices no afectan a las escrituras', correct: false, why: 'Sí las afectan.' },
      ],
    },
    {
      id: 'q3-17', module: 3, objective: '3.5', prompt: '¿Por qué no se indexan todos los campos de una colección?',
      options: [
        { text: 'Porque cada índice ralentiza las escrituras y consume memoria, y solo aporta si alguna consulta lo usa', correct: true, why: 'Hay que equilibrar lecturas y escrituras.' },
        { text: 'Porque MongoDB solo permite 3 índices por colección', correct: false, why: 'El límite es 64.' },
        { text: 'Porque los índices hacen las lecturas más lentas', correct: false, why: 'Las aceleran.' },
        { text: 'Porque los índices no funcionan con strings', correct: false, why: 'Sí funcionan.' },
      ],
    },
    {
      id: 'q3-18', module: 3, objective: '3.6', prompt: '¿Qué indica <code>winningPlan: { stage: "COLLSCAN" }</code> en el explain de una consulta frecuente sobre una colección grande?',
      options: [
        { text: 'Que no se usa ningún índice: es un posible problema de rendimiento', correct: true, why: 'Se lee la colección entera.' },
        { text: 'Que la consulta usa el índice de la colección', correct: false, why: 'Eso sería IXSCAN.' },
        { text: 'Que la consulta está en caché', correct: false, why: 'No indica caché.' },
        { text: 'Que la colección está compactada', correct: false, why: 'No tiene relación.' },
      ],
    },
    {
      id: 'q3-19', module: 3, objective: '3.6', prompt: 'Un explain muestra <code>IXSCAN</code>, <code>totalKeysExamined: 9000</code>, <code>totalDocsExamined: 9000</code> y <code>nReturned: 10</code>. ¿Qué sugiere?',
      options: [
        { text: 'Que el índice es poco selectivo para esta consulta: conviene un índice que cubra más campos del filtro', correct: true, why: 'Se examinan 900 veces más documentos de los que se devuelven.' },
        { text: 'Que el plan es óptimo', correct: false, why: 'La proporción es mala.' },
        { text: 'Que no hay índice', correct: false, why: 'Sí hay: IXSCAN.' },
        { text: 'Que hay que borrar el índice', correct: false, why: 'Sin índice sería peor (COLLSCAN).' },
      ],
    },
    {
      id: 'q3-20', module: 3, objective: '3.6', prompt: '¿Qué significa una etapa <code>SORT</code> en el plan de ejecución?',
      options: [
        { text: 'Que MongoDB ordena los resultados en memoria porque ningún índice sirve al sort', correct: true, why: 'Es costoso y tiene un límite de memoria.' },
        { text: 'Que el índice ya devuelve los resultados ordenados', correct: false, why: 'En ese caso no aparece SORT.' },
        { text: 'Que el resultado no está ordenado', correct: false, why: 'Sí lo está.' },
        { text: 'Que la consulta usa $sort en un pipeline', correct: false, why: 'También aparece en find().sort().' },
      ],
    },
    {
      id: 'q3-21', module: 3, objective: '3.6', prompt: '¿Qué variante de explain muestra <code>nReturned</code>, <code>totalKeysExamined</code> y <code>totalDocsExamined</code>?',
      options: [
        { text: "explain('executionStats')", correct: true, why: 'Ejecuta la consulta y añade estadísticas.' },
        { text: "explain('queryPlanner')", correct: false, why: 'Solo muestra el plan elegido, sin ejecutar.' },
        { text: 'explain(false)', correct: false, why: 'Equivale a queryPlanner.' },
        { text: 'stats()', correct: false, why: 'Son estadísticas de la colección, no de la consulta.' },
      ],
    },
    {
      id: 'q3-22', module: 3, objective: '3.6', multi: true, prompt: '¿Qué datos de explain confirman que una consulta <strong>usa</strong> un índice? (elige 2)',
      options: [
        { text: "Una etapa 'IXSCAN' en winningPlan", correct: true, why: 'Recorre un índice.' },
        { text: 'indexName con el nombre del índice', correct: true, why: 'Aparece en la etapa IXSCAN.' },
        { text: 'totalKeysExamined: 0', correct: false, why: 'Indica que no se examinó ningún índice.' },
        { text: "stage: 'COLLSCAN'", correct: false, why: 'Indica un recorrido completo.' },
      ],
    },

    // ------------------------------------------------------------ Module 4 (4%)
    {
      id: 'q4-01', module: 4, objective: '4.1', prompt: 'Un blog tiene <strong>posts</strong> (padre), <strong>etiquetas</strong> (2 a 5 por post, siempre visibles con el post), <strong>comentarios</strong> (sin límite) y <strong>autores</strong> (usuarios). ¿Qué modelo es el adecuado?',
      options: [
        { text: 'Embeber las etiquetas en el post; referenciar comentarios y autores', correct: true, why: 'Pocas y leídas juntas → embeber; sin límite o independientes → referenciar.' },
        { text: 'Embeberlo todo en el post', correct: false, why: 'Los comentarios crecerían sin límite.' },
        { text: 'Referenciarlo todo', correct: false, why: 'Las etiquetas se leen siempre con el post.' },
        { text: 'Embeber los autores y referenciar las etiquetas', correct: false, why: 'Es justo al revés.' },
      ],
    },
    {
      id: 'q4-02', module: 4, objective: '4.1', prompt: 'Cada usuario tiene exactamente un documento de preferencias que se lee siempre con el usuario. ¿Cómo se modela?',
      options: [
        { text: 'Embebido en el documento del usuario', correct: true, why: 'Relación 1:1 leída siempre junta.' },
        { text: 'En una colección preferences referenciada', correct: false, why: 'Obligaría a una segunda lectura.' },
        { text: 'Una colección por usuario', correct: false, why: 'Antipatrón.' },
        { text: 'Duplicado en todas las colecciones', correct: false, why: 'No tiene sentido.' },
      ],
    },
    {
      id: 'q4-03', module: 4, objective: '4.1', prompt: 'Estudiantes y cursos: un estudiante tiene muchos cursos y un curso, muchos estudiantes. ¿Qué modelo es el habitual?',
      options: [
        { text: 'Colecciones separadas y referencias (por ejemplo, un array de course_id en cada estudiante)', correct: true, why: 'En muchos:muchos se referencia.' },
        { text: 'Embeber los cursos completos en cada estudiante', correct: false, why: 'Duplicaría cada curso muchas veces.' },
        { text: 'Un único documento con todos los estudiantes y cursos', correct: false, why: 'Superaría los límites y no escala.' },
        { text: 'Una colección por curso', correct: false, why: 'Antipatrón.' },
      ],
    },
    {
      id: 'q4-04', module: 4, objective: '4.1', prompt: 'Un producto puede acumular decenas de miles de reseñas. ¿Cómo se guardan?',
      options: [
        { text: 'En una colección reviews con product_id (opcionalmente, unas pocas destacadas embebidas en el producto)', correct: true, why: 'Evita un array sin límite.' },
        { text: 'Todas en un array dentro del producto', correct: false, why: 'Array sin límite.' },
        { text: 'Una colección por producto', correct: false, why: 'Demasiadas colecciones.' },
        { text: 'En un campo de texto concatenado', correct: false, why: 'Pierdes la estructura.' },
      ],
    },
    {
      id: 'q4-05', module: 4, objective: '4.2', multi: true, prompt: '¿Cuáles son antipatrones? (elige 2)',
      options: [
        { text: 'Un array que crece sin límite dentro de un documento', correct: true, why: 'Massive / unbounded arrays.' },
        { text: 'Crear una colección por cada día de registros', correct: true, why: 'Demasiadas colecciones.' },
        { text: 'Embeber datos que se leen siempre juntos', correct: false, why: 'Es lo recomendado.' },
        { text: 'Referenciar entidades independientes', correct: false, why: 'Es lo recomendado.' },
      ],
    },
    {
      id: 'q4-06', module: 4, objective: '4.2', prompt: 'Una colección tiene los índices <code>{ user: 1 }</code>, <code>{ user: 1, date: -1 }</code> y otros tres que ninguna consulta usa. ¿Qué antipatrón es?',
      options: [
        { text: 'Índices innecesarios', correct: true, why: 'Índices redundantes o sin uso que solo cuestan.' },
        { text: 'Documentos inflados', correct: false, why: 'Se trata de índices.' },
        { text: 'Array sin límite', correct: false, why: 'No hay arrays creciendo.' },
        { text: 'Ninguno', correct: false, why: 'Es un antipatrón conocido.' },
      ],
    },
    {
      id: 'q4-07', module: 4, objective: '4.2', prompt: 'Cada documento de usuario guarda 4 MB de historial de actividad que solo se usa en informes anuales, pero el login lee el documento completo. ¿Qué antipatrón es?',
      options: [
        { text: 'Documento inflado (bloated document)', correct: true, why: 'Se cargan en cada lectura datos que casi nunca se usan.' },
        { text: 'Demasiadas colecciones', correct: false, why: 'No es el problema.' },
        { text: 'Índices innecesarios', correct: false, why: 'No se habla de índices.' },
        { text: 'Separar datos que se leen juntos', correct: false, why: 'Aquí ocurre lo contrario.' },
      ],
    },
    {
      id: 'q4-08', module: 4, objective: '4.2', prompt: 'Para mostrar una factura, la aplicación siempre consulta 4 colecciones con $lookup, y esos datos nunca se consultan por separado. ¿Qué antipatrón es?',
      options: [
        { text: 'Separar datos que se leen juntos', correct: true, why: 'Convendría embeberlos en la factura.' },
        { text: 'Array sin límite', correct: false, why: 'No hay arrays creciendo.' },
        { text: 'Documento inflado', correct: false, why: 'El problema es el opuesto.' },
        { text: 'Ninguno', correct: false, why: 'Hacer varios $lookup en cada lectura es una señal de mal modelo.' },
      ],
    },

    // ------------------------------------------------------------ Module 5 (2%)
    {
      id: 'q5-01', module: 5, objective: '5.1', prompt: 'Acabas de crear un cluster en Atlas y quieres los datos de ejemplo. ¿Qué haces?',
      options: [
        { text: 'Menú … del cluster → Load Sample Dataset', correct: true, why: 'Atlas carga las bases de datos sample_*.' },
        { text: 'Ejecutar db.loadSample() en mongosh', correct: false, why: 'Ese método no existe.' },
        { text: 'Crear un índice de búsqueda', correct: false, why: 'No carga datos.' },
        { text: 'Descargar Compass y pulsar Import', correct: false, why: 'El dataset de ejemplo se carga desde Atlas.' },
      ],
    },
    {
      id: 'q5-02', module: 5, objective: '5.1', prompt: '¿Para qué sirve Data Explorer en Atlas?',
      options: [
        { text: 'Para ver, filtrar y editar documentos de las colecciones desde el navegador', correct: true, why: 'Se abre con Browse Collections.' },
        { text: 'Para monitorizar la CPU del cluster', correct: false, why: 'Eso es Metrics.' },
        { text: 'Para gestionar la facturación', correct: false, why: 'No tiene relación.' },
        { text: 'Para instalar el driver', correct: false, why: 'El driver se instala en la aplicación.' },
      ],
    },
    {
      id: 'q5-03', module: 5, objective: '5.1', prompt: 'En Data Explorer quieres el primer documento con <code>year</code> 1903 en <code>sample_mflix.movies</code>. ¿Qué escribes en Filter?',
      options: [
        { text: '{ year: 1903 }', correct: true, why: 'La barra Filter acepta un documento de filtro.' },
        { text: 'db.movies.find({ year: 1903 })', correct: false, why: 'Solo el filtro, sin el comando.' },
        { text: 'year = 1903', correct: false, why: 'No es sintaxis de MongoDB.' },
        { text: "SELECT * FROM movies WHERE year = 1903", correct: false, why: 'MongoDB no usa SQL.' },
      ],
    },
    {
      id: 'q5-04', module: 5, objective: '5.1', prompt: 'Tras cargar el Sample Dataset, ¿en qué base de datos está la colección <code>movies</code>?',
      options: [
        { text: 'sample_mflix', correct: true, why: 'Contiene movies, comments, users, theaters…' },
        { text: 'sample_airbnb', correct: false, why: 'Contiene listingsAndReviews.' },
        { text: 'admin', correct: false, why: 'Es una base de datos del sistema.' },
        { text: 'test', correct: false, why: 'No es donde se cargan los datos de ejemplo.' },
      ],
    },
    {
      id: 'q5-05', module: 5, objective: '5.1', prompt: '¿Cuál es el orden correcto para encontrar un documento con Data Explorer?',
      options: [
        { text: 'Load Sample Dataset → Browse Collections → elegir base de datos y colección → Filter → Apply', correct: true, why: 'Es el flujo de la interfaz de Atlas.' },
        { text: 'Filter → Load Sample Dataset → Apply', correct: false, why: 'Primero hay que tener datos y elegir la colección.' },
        { text: 'Browse Collections → crear índice → Apply', correct: false, why: 'No hace falta un índice.' },
        { text: 'Connect → Drivers → Filter', correct: false, why: 'Connect sirve para conectar aplicaciones.' },
      ],
    },

    // ------------------------------------------------------------ Module 6 (18%) — C#
    {
      id: 'q6-01', module: 6, objective: '6.1', prompt: '¿Qué hace el driver de MongoDB para C#?',
      options: [
        { text: 'Conecta la aplicación .NET con MongoDB, gestiona el pool de conexiones y serializa objetos C# a BSON', correct: true, why: 'Es la biblioteca oficial.' },
        { text: 'Convierte consultas SQL en MQL', correct: false, why: 'No traduce SQL.' },
        { text: 'Ejecuta el servidor de MongoDB dentro de la aplicación', correct: false, why: 'El servidor es independiente.' },
        { text: 'Solo sirve para Atlas', correct: false, why: 'Funciona con cualquier despliegue.' },
      ],
    },
    {
      id: 'q6-02', module: 6, objective: '6.1', prompt: '¿Cómo se añade el driver a un proyecto .NET?',
      options: [
        { text: 'dotnet add package MongoDB.Driver', correct: true, why: 'Es el paquete NuGet oficial.' },
        { text: 'npm install mongodb', correct: false, why: 'Es el driver de Node.js.' },
        { text: 'pip install pymongo', correct: false, why: 'Es el driver de Python.' },
        { text: 'dotnet add package MongoDB.Server', correct: false, why: 'Ese paquete no es el driver.' },
      ],
    },
    {
      id: 'q6-03', module: 6, objective: '6.2', prompt: '¿Qué secuencia obtiene una colección tipada en C#?',
      options: [
        { text: 'new MongoClient(uri).GetDatabase("mdb_guide").GetCollection<Movie>("movies")', correct: true, why: 'Cliente → base de datos → colección.' },
        { text: 'new MongoCollection<Movie>(uri, "movies")', correct: false, why: 'Las colecciones se obtienen de la base de datos.' },
        { text: 'MongoClient.Connect(uri).Collection("movies")', correct: false, why: 'Esos métodos no existen en C#.' },
        { text: 'new MongoDatabase(uri).GetCollection("movies")', correct: false, why: 'La base de datos se obtiene del cliente.' },
      ],
    },
    {
      id: 'q6-04', module: 6, objective: '6.2', prompt: '¿Qué tipo devuelve <code>db.GetCollection&lt;Movie&gt;("movies")</code>?',
      options: [
        { text: 'IMongoCollection<Movie>', correct: true, why: 'Expone Find, InsertOne, UpdateMany, Aggregate…' },
        { text: 'List<Movie>', correct: false, why: 'No carga documentos.' },
        { text: 'IMongoDatabase', correct: false, why: 'Lo devuelve GetDatabase.' },
        { text: 'BsonDocument', correct: false, why: 'No es un documento.' },
      ],
    },
    {
      id: 'q6-05', module: 6, objective: '6.2', prompt: 'La propiedad <code>Title</code> de tu clase debe corresponder al campo <code>title</code> de los documentos. ¿Qué atributo usas?',
      options: [
        { text: '[BsonElement("title")]', correct: true, why: 'Indica el nombre del campo en BSON.' },
        { text: '[BsonId]', correct: false, why: 'Marca el _id.' },
        { text: '[JsonPropertyName("title")]', correct: false, why: 'Es de System.Text.Json, no del driver.' },
        { text: '[BsonIgnore]', correct: false, why: 'Excluye la propiedad.' },
      ],
    },
    {
      id: 'q6-06', module: 6, objective: '6.3', prompt: "En <code>mongodb+srv://ana:pw@cluster0.ab1cd.mongodb.net/mdb_guide?appName=App</code>, ¿qué es <code>cluster0.ab1cd.mongodb.net</code>?",
      options: [
        { text: 'El host (un nombre DNS que se resuelve con registros SRV)', correct: true, why: 'Con +srv, el DNS devuelve la lista de servidores.' },
        { text: 'La base de datos', correct: false, why: 'Es mdb_guide.' },
        { text: 'El usuario', correct: false, why: 'Es ana.' },
        { text: 'Una opción', correct: false, why: 'Las opciones van después de ?.' },
      ],
    },
    {
      id: 'q6-07', module: 6, objective: '6.3', prompt: 'Con el esquema <code>mongodb://</code>, ¿qué puerto se usa si no se indica?',
      options: [
        { text: '27017', correct: true, why: 'Es el puerto por defecto de MongoDB.' },
        { text: '5432', correct: false, why: 'Es el de PostgreSQL.' },
        { text: '3306', correct: false, why: 'Es el de MySQL.' },
        { text: '443', correct: false, why: 'Es HTTPS.' },
      ],
    },
    {
      id: 'q6-08', module: 6, objective: '6.3', prompt: '¿Qué indica el esquema <code>mongodb+srv://</code>?',
      options: [
        { text: 'Que el driver obtiene la lista de servidores por DNS (registros SRV) y usa TLS por defecto', correct: true, why: 'Por eso no se indica puerto.' },
        { text: 'Que la conexión no está cifrada', correct: false, why: 'Activa TLS por defecto.' },
        { text: 'Que solo hay un servidor', correct: false, why: 'Suele ser un replica set completo.' },
        { text: 'Que se usa un servidor de réplica secundario', correct: false, why: 'No tiene relación.' },
      ],
    },
    {
      id: 'q6-09', module: 6, objective: '6.3', prompt: 'El usuario está definido en la base de datos <code>admin</code>. ¿Qué opción de la URI lo indica?',
      options: [
        { text: 'authSource=admin', correct: true, why: 'Indica la base de datos de autenticación.' },
        { text: 'appName=admin', correct: false, why: 'appName es un identificador de la aplicación.' },
        { text: 'w=admin', correct: false, why: 'w es el write concern.' },
        { text: 'replicaSet=admin', correct: false, why: 'Es el nombre del replica set.' },
      ],
    },
    {
      id: 'q6-10', module: 6, objective: '6.4', prompt: '¿Qué es el connection pool del driver?',
      options: [
        { text: 'Un conjunto de conexiones abiertas que el driver reutiliza entre operaciones', correct: true, why: 'Evita abrir una conexión en cada operación.' },
        { text: 'Una caché de resultados de consultas', correct: false, why: 'No guarda resultados.' },
        { text: 'Un grupo de clusters de Atlas', correct: false, why: 'No tiene relación.' },
        { text: 'Una cola de escrituras pendientes en disco', correct: false, why: 'No es eso.' },
      ],
    },
    {
      id: 'q6-11', module: 6, objective: '6.4', prompt: '¿Por qué se recomienda una única instancia de MongoClient por aplicación?',
      options: [
        { text: 'Porque es thread-safe y es dueña del pool; varias instancias multiplican conexiones y recursos', correct: true, why: 'Se registra como singleton.' },
        { text: 'Porque MongoDB solo acepta un cliente por servidor', correct: false, why: 'Acepta muchos.' },
        { text: 'Porque MongoClient no se puede crear dos veces', correct: false, why: 'Se puede, pero no conviene.' },
        { text: 'Porque así no hace falta cadena de conexión', correct: false, why: 'Siempre hace falta.' },
      ],
    },
    {
      id: 'q6-12', module: 6, objective: '6.4', prompt: '¿Cuál es el tamaño máximo por defecto del pool de conexiones por servidor?',
      options: [
        { text: '100', correct: true, why: 'maxPoolSize = 100 por defecto.' },
        { text: '10', correct: false, why: 'Es menor que el valor por defecto.' },
        { text: '1', correct: false, why: 'No habría concurrencia.' },
        { text: 'Ilimitado', correct: false, why: 'Hay un máximo.' },
      ],
    },
    {
      id: 'q6-13', module: 6, objective: '6.5', prompt: '¿Qué código inserta un documento con el driver de C#?',
      options: [
        { text: 'movies.InsertOne(new Movie { Title = "Soul", Year = 2020 });', correct: true, why: 'InsertOne con un objeto del tipo de la colección.' },
        { text: 'movies.Insert(new Movie { Title = "Soul" });', correct: false, why: 'No existe Insert.' },
        { text: 'movies.InsertOne("{ title: \'Soul\' }");', correct: false, why: 'No recibe un string.' },
        { text: 'movies.Add(new Movie { Title = "Soul" });', correct: false, why: 'IMongoCollection no tiene Add.' },
      ],
    },
    {
      id: 'q6-14', module: 6, objective: '6.5', prompt: '¿Qué código inserta varios documentos?',
      options: [
        { text: 'movies.InsertMany(new List<Movie> { m1, m2 });', correct: true, why: 'InsertMany recibe un IEnumerable<T>.' },
        { text: 'movies.InsertOne(m1, m2);', correct: false, why: 'InsertOne inserta uno.' },
        { text: 'movies.InsertMany(m1, m2);', correct: false, why: 'Espera una colección de objetos.' },
        { text: 'movies.BulkInsert(m1, m2);', correct: false, why: 'No existe.' },
      ],
    },
    {
      id: 'q6-15', module: 6, objective: '6.5', prompt: 'Tras <code>movies.InsertOne(movie)</code>, ¿cómo obtienes el <code>_id</code> generado?',
      options: [
        { text: 'Leyendo movie.Id: el driver asigna el ObjectId al objeto', correct: true, why: 'La propiedad [BsonId] se rellena.' },
        { text: 'Con el valor devuelto por InsertOne', correct: false, why: 'InsertOne es void.' },
        { text: 'Hay que consultar el documento otra vez', correct: false, why: 'No hace falta.' },
        { text: 'No es posible', correct: false, why: 'Se asigna en el objeto.' },
      ],
    },
    {
      id: 'q6-16', module: 6, objective: '6.6', prompt: '¿Qué código actualiza <strong>todas</strong> las películas G?',
      options: [
        { text: 'movies.UpdateMany(m => m.Rated == "G", Builders<Movie>.Update.Set(m => m.Type, "family"));', correct: true, why: 'UpdateMany con filtro y UpdateDefinition.' },
        { text: 'movies.UpdateOne(m => m.Rated == "G", Builders<Movie>.Update.Set(m => m.Type, "family"));', correct: false, why: 'Solo el primero.' },
        { text: 'movies.UpdateMany(m => m.Rated == "G", new Movie { Type = "family" });', correct: false, why: 'Necesita una UpdateDefinition.' },
        { text: 'movies.Update(m => m.Rated == "G").Set(m => m.Type, "family");', correct: false, why: 'No es la API del driver.' },
      ],
    },
    {
      id: 'q6-17', module: 6, objective: '6.6', prompt: '¿Qué propiedades tiene el <code>UpdateResult</code> que devuelve UpdateOne?',
      options: [
        { text: 'MatchedCount, ModifiedCount y UpsertedId', correct: true, why: 'Equivalen a matchedCount, modifiedCount y upsertedId.' },
        { text: 'DeletedCount', correct: false, why: 'Es de DeleteResult.' },
        { text: 'InsertedId', correct: false, why: 'No forma parte de UpdateResult.' },
        { text: 'Solo un booleano Success', correct: false, why: 'Devuelve contadores.' },
      ],
    },
    {
      id: 'q6-18', module: 6, objective: '6.6', prompt: '¿Cómo combinas un $set y un $inc en una sola actualización?',
      options: [
        { text: 'Builders<Movie>.Update.Set(m => m.Rated, "PG").Inc(m => m.Runtime, 5)', correct: true, why: 'Los métodos del builder se encadenan.' },
        { text: 'Dos llamadas obligatorias a UpdateOne', correct: false, why: 'Se pueden combinar.' },
        { text: 'Builders<Movie>.Update.Set(...) + Builders<Movie>.Update.Inc(...)', correct: false, why: 'No se suman con +.' },
        { text: 'new UpdateOptions { Set = ..., Inc = ... }', correct: false, why: 'UpdateOptions no define cambios.' },
      ],
    },
    {
      id: 'q6-19', module: 6, objective: '6.7', prompt: '¿Qué código borra todos los comentarios de un usuario?',
      options: [
        { text: 'comments.DeleteMany(c => c.Email == "ana.torres@example.com");', correct: true, why: 'DeleteMany con un filtro.' },
        { text: 'comments.DeleteOne(c => c.Email == "ana.torres@example.com");', correct: false, why: 'Solo borra uno.' },
        { text: 'comments.Remove(c => c.Email == "ana.torres@example.com");', correct: false, why: 'No existe Remove.' },
        { text: 'comments.Drop(c => c.Email == "ana.torres@example.com");', correct: false, why: 'No existe Drop con filtro.' },
      ],
    },
    {
      id: 'q6-20', module: 6, objective: '6.7', prompt: '¿Cómo sabes cuántos documentos borró <code>DeleteMany</code>?',
      options: [
        { text: 'Con la propiedad DeletedCount del DeleteResult', correct: true, why: 'DeleteMany devuelve un DeleteResult.' },
        { text: 'Con ModifiedCount', correct: false, why: 'Es de UpdateResult.' },
        { text: 'Con el valor entero que devuelve', correct: false, why: 'Devuelve un objeto.' },
        { text: 'Contando antes y después con Find', correct: false, why: 'No hace falta.' },
      ],
    },
    {
      id: 'q6-21', module: 6, objective: '6.8', prompt: '¿Qué código obtiene <strong>todas</strong> las películas de 2014?',
      options: [
        { text: 'movies.Find(m => m.Year == 2014).ToList();', correct: true, why: 'ToList recorre el cursor completo.' },
        { text: 'movies.Find(m => m.Year == 2014).FirstOrDefault();', correct: false, why: 'Solo una.' },
        { text: 'movies.FindAll(2014);', correct: false, why: 'No existe.' },
        { text: 'movies.Where(m => m.Year == 2014);', correct: false, why: 'IMongoCollection no tiene Where (haría falta AsQueryable()).' },
      ],
    },
    {
      id: 'q6-22', module: 6, objective: '6.8', prompt: '¿Qué devuelve <code>movies.Find(m =&gt; m.Title == "Nope").FirstOrDefault()</code> si no hay coincidencias?',
      options: [
        { text: 'null', correct: true, why: 'FirstOrDefault devuelve el valor por defecto del tipo.' },
        { text: 'Una lista vacía', correct: false, why: 'Eso devolvería ToList().' },
        { text: 'Lanza una excepción', correct: false, why: 'First() la lanzaría; FirstOrDefault no.' },
        { text: 'Un Movie vacío', correct: false, why: 'Devuelve null.' },
      ],
    },
    {
      id: 'q6-23', module: 6, objective: '6.9', prompt: '¿Qué código ejecuta un pipeline con $match y $group mediante la API fluida?',
      options: [
        { text: 'movies.Aggregate().Match(m => m.Year > 2000).Group(m => m.Rated, g => new { g.Key, Total = g.Count() }).ToList();', correct: true, why: 'Aggregate() + etapas encadenadas.' },
        { text: 'movies.Find(m => m.Year > 2000).Group(m => m.Rated).ToList();', correct: false, why: 'Find no tiene Group.' },
        { text: 'movies.Pipeline(m => m.Year > 2000).Group(...);', correct: false, why: 'No existe Pipeline().' },
        { text: 'movies.Aggregate(m => m.Year > 2000);', correct: false, why: 'Aggregate no recibe un filtro así.' },
      ],
    },
    {
      id: 'q6-24', module: 6, objective: '6.9', prompt: 'Tienes un array <code>BsonDocument[] pipeline</code> con las etapas. ¿Cómo lo ejecutas?',
      options: [
        { text: 'movies.Aggregate<BsonDocument>(pipeline).ToList();', correct: true, why: 'El array se convierte en un PipelineDefinition.' },
        { text: 'movies.Find(pipeline).ToList();', correct: false, why: 'Find espera un filtro.' },
        { text: 'movies.RunCommand(pipeline);', correct: false, why: 'RunCommand es de IMongoDatabase y espera un comando.' },
        { text: 'movies.Aggregate().Match(pipeline);', correct: false, why: 'Match espera un filtro.' },
      ],
    },
    {
      id: 'q6-25', module: 6, objective: '6.10', prompt: '¿Qué diferencia hay entre <code>Find()</code> y <code>Aggregate()</code> en el driver de C#?',
      options: [
        { text: 'Find ejecuta una consulta MQL (IFindFluent); Aggregate construye un pipeline de etapas (IAggregateFluent)', correct: true, why: 'Comandos find y aggregate respectivamente.' },
        { text: 'Find es síncrono y Aggregate asíncrono', correct: false, why: 'Ambos tienen versiones síncronas y asíncronas.' },
        { text: 'Aggregate solo funciona con BsonDocument', correct: false, why: 'También con clases tipadas.' },
        { text: 'No hay diferencia', correct: false, why: 'Usan comandos distintos.' },
      ],
    },
    {
      id: 'q6-26', module: 6, objective: '6.10', multi: true, prompt: 'Tienes <code>var filter = Builders&lt;Movie&gt;.Filter.Eq(m =&gt; m.Rated, "PG");</code>. ¿Qué llamadas devuelven las mismas películas? (elige 2)',
      options: [
        { text: 'movies.Find(filter).ToList()', correct: true, why: 'Consulta MQL con el filtro.' },
        { text: 'movies.Aggregate().Match(filter).ToList()', correct: true, why: 'La etapa $match acepta el mismo filtro.' },
        { text: 'movies.Aggregate().Group(filter).ToList()', correct: false, why: 'Group no recibe un filtro.' },
        { text: 'movies.CountDocuments(filter)', correct: false, why: 'Devuelve un número.' },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
