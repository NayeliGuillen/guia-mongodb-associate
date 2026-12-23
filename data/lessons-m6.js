/* lessons-m6.js — Module 6 (Drivers), C# / .NET version. */
(function (root) {
  'use strict';
  const MDB = root.MDB;

  const MOVIE_CLASS = `using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

[BsonIgnoreExtraElements]          // ignore fields that the class does not declare
public class Movie
{
    [BsonId]
    public ObjectId Id { get; set; }

    [BsonElement("title")]
    public string Title { get; set; } = "";

    [BsonElement("year")]
    public int Year { get; set; }

    [BsonElement("runtime")]
    public int Runtime { get; set; }

    [BsonElement("rated")]
    public string? Rated { get; set; }

    [BsonElement("type")]
    public string Type { get; set; } = "movie";

    [BsonElement("genres")]
    public List<string> Genres { get; set; } = new();

    [BsonElement("imdb")]
    public Imdb? Imdb { get; set; }
}

public class Imdb
{
    [BsonElement("rating")]
    public double Rating { get; set; }

    [BsonElement("votes")]
    public int Votes { get; set; }
}`;

  const SETUP_STEPS = [
    'Instala el SDK de .NET 8 o posterior.',
    'Crea el proyecto: <code>dotnet new console -n MflixApp</code> y entra en la carpeta con <code>cd MflixApp</code>.',
    'Añade el driver: <code>dotnet add package MongoDB.Driver</code>.',
    'Guarda la cadena de conexión en una variable de entorno: <code>MONGODB_URI</code>.',
  ];

  MDB.addLessons([
    {
      id: '6.1', module: 6, title: 'El driver de C# y cómo lo usa una aplicación',
      source: 'Exam Guide · Section 6, objetivos 6.1 y 6.2',
      objectives: ['6.1', '6.2'],
      summary: 'Qué es MongoDB.Driver y los pasos para conectarse y operar desde C#.',
      complements: ['Convenciones de nombres (CamelCaseElementNameConvention)'],
      content: `
<p>El <strong>MongoDB C#/.NET Driver</strong> es la biblioteca oficial (paquete NuGet <code>MongoDB.Driver</code>) que permite a una aplicación .NET comunicarse con MongoDB. Se encarga de:</p>
<ul>
  <li>Abrir y reutilizar conexiones (<em>connection pool</em>), descubrir los servidores del cluster y reintentar escrituras.</li>
  <li>Convertir objetos C# a BSON y BSON a objetos C# (<strong>serialización</strong>), con clases propias (POCO) o con <code>BsonDocument</code>.</li>
  <li>Ofrecer métodos para CRUD, agregación, índices y transacciones, en versión síncrona y asíncrona (<code>...Async</code>), además de soporte LINQ.</li>
</ul>
<p><strong>Cómo lo usa la aplicación:</strong></p>
<ol>
  <li>Instalar el paquete: <code>dotnet add package MongoDB.Driver</code>.</li>
  <li>Importar los espacios de nombres: <code>using MongoDB.Driver;</code> y <code>using MongoDB.Bson;</code>.</li>
  <li>Crear un <code>MongoClient</code> con la cadena de conexión (una sola instancia para toda la aplicación).</li>
  <li>Obtener la base de datos: <code>client.GetDatabase("mdb_guide")</code>, que devuelve <code>IMongoDatabase</code>.</li>
  <li>Obtener la colección tipada: <code>db.GetCollection&lt;Movie&gt;("movies")</code>, que devuelve <code>IMongoCollection&lt;Movie&gt;</code>.</li>
  <li>Llamar a los métodos de la colección: <code>Find</code>, <code>InsertOne</code>, <code>UpdateMany</code>, <code>Aggregate</code>…</li>
</ol>
<p>Las clases se mapean con atributos: <code>[BsonId]</code> para el <code>_id</code>, <code>[BsonElement("title")]</code> para el nombre del campo en BSON y <code>[BsonIgnoreExtraElements]</code> para ignorar los campos del documento que la clase no declara. Sin ese atributo, un campo desconocido provoca un error de deserialización.</p>
<div class="complement"><strong>Complemento.</strong> En lugar de poner <code>[BsonElement]</code> en cada propiedad, puedes registrar una convención: <code>ConventionRegistry.Register("camelCase", new ConventionPack { new CamelCaseElementNameConvention() }, t =&gt; true);</code></div>`,
      examples: [
        {
          title: 'Conectarse y comprobar la conexión', lang: 'csharp',
          code: `using MongoDB.Bson;
using MongoDB.Driver;

var uri = Environment.GetEnvironmentVariable("MONGODB_URI");
var client = new MongoClient(uri);

// ping the deployment
var admin = client.GetDatabase("admin");
var reply = admin.RunCommand<BsonDocument>(new BsonDocument("ping", 1));
Console.WriteLine(reply);`,
          result: `{ "ok" : 1.0 }`,
        },
        { title: 'Clase POCO para la colección movies', lang: 'csharp', code: MOVIE_CLASS, result: 'Cada propiedad se lee y se escribe con el nombre de campo indicado en [BsonElement].' },
        {
          title: 'Base de datos, colección y una lectura', lang: 'csharp',
          code: `var db = client.GetDatabase("mdb_guide");
IMongoCollection<Movie> movies = db.GetCollection<Movie>("movies");

var first = movies.Find(Builders<Movie>.Filter.Empty).FirstOrDefault();
Console.WriteLine($"{first.Title} ({first.Year})");`,
          result: 'The Shawshank Redemption (1994)',
        },
      ],
      exercises: [
        {
          id: '6.1-1', type: 'choice', prompt: '¿Qué es el driver de MongoDB para C#?',
          options: [
            { text: 'La biblioteca oficial (NuGet MongoDB.Driver) que conecta aplicaciones .NET con MongoDB y traduce objetos C# a BSON', correct: true, why: 'Gestiona conexiones, serialización y operaciones.' },
            { text: 'Una herramienta gráfica para explorar datos', correct: false, why: 'Eso es Compass o Data Explorer.' },
            { text: 'Un servidor intermedio que convierte SQL en MQL', correct: false, why: 'El driver habla directamente con MongoDB.' },
            { text: 'El proceso mongod para Windows', correct: false, why: 'mongod es el servidor, no el driver.' },
          ],
        },
        {
          id: '6.1-2', type: 'fill', prompt: 'Completa la obtención de la base de datos y de la colección tipada.',
          template: `var db = client.___("mdb_guide");
var movies = db.___<Movie>("movies");`,
          answers: [['GetDatabase'], ['GetCollection']],
          explain: 'MongoClient.GetDatabase devuelve IMongoDatabase; GetCollection<T> devuelve IMongoCollection<T>.',
        },
        {
          id: '6.1-3', type: 'choice', prompt: '¿Cuál es el orden correcto de pasos para leer datos desde una app C#?',
          options: [
            { text: 'Instalar MongoDB.Driver → new MongoClient(uri) → GetDatabase → GetCollection<T> → Find', correct: true, why: 'Es la cadena de objetos del driver.' },
            { text: 'GetCollection<T> → new MongoClient(uri) → GetDatabase → Find', correct: false, why: 'La colección se obtiene a partir de la base de datos.' },
            { text: 'new MongoDatabase(uri) → Find', correct: false, why: 'La base de datos se obtiene del cliente.' },
            { text: 'Find → new MongoClient(uri)', correct: false, why: 'Primero hay que conectarse.' },
          ],
        },
        {
          id: '6.1-4', type: 'choice', prompt: 'Los documentos de <code>movies</code> tienen campos (como <code>cast</code>) que la clase <code>Movie</code> no declara. ¿Qué atributo evita el error al deserializar?',
          options: [
            { text: '[BsonIgnoreExtraElements]', correct: true, why: 'Ignora los campos del documento que no tienen propiedad en la clase.' },
            { text: '[BsonId]', correct: false, why: 'Marca la propiedad que corresponde a _id.' },
            { text: '[BsonElement("cast")]', correct: false, why: 'Mapea un campo concreto, pero hay que declarar la propiedad.' },
            { text: '[BsonIgnore]', correct: false, why: 'Excluye una propiedad de la clase al serializar, no ignora campos del documento.' },
          ],
        },
        {
          id: '6.1-5', type: 'practice', prompt: 'Crea una aplicación de consola C# que se conecte a tu cluster y lea el primer documento de <code>mdb_guide.movies</code>.',
          load: 'guide',
          steps: SETUP_STEPS.concat([
            'Añade la clase <code>Movie</code> de los ejemplos en <code>Movie.cs</code>.',
            'Sustituye <code>Program.cs</code> por el código de la solución y ejecuta <code>dotnet run</code>.',
          ]),
          solution: `using MongoDB.Driver;

var client = new MongoClient(Environment.GetEnvironmentVariable("MONGODB_URI"));
var movies = client.GetDatabase("mdb_guide").GetCollection<Movie>("movies");

var first = movies.Find(Builders<Movie>.Filter.Empty).FirstOrDefault();
Console.WriteLine($"{first.Title} ({first.Year})");`,
          lang: 'csharp',
          expected: 'The Shawshank Redemption (1994)',
          verify: { command: `db.movies.findOne({}, { title: 1, year: 1, _id: 0 })`, includes: ['The Shawshank Redemption', '1994'] },
        },
      ],
    },
    {
      id: '6.2', module: 6, title: 'La cadena de conexión (URI)',
      source: 'Exam Guide · Section 6, objetivo 6.3',
      objectives: ['6.3'],
      summary: 'Partes de la URI que recibe MongoClient.',
      content: `
<pre class="inline">mongodb+srv://ana:s3cr3t@cluster0.ab1cd.mongodb.net/mdb_guide?retryWrites=true&amp;w=majority&amp;appName=Cluster0
└────┬─────┘ └───┬────┘ └───────────┬───────────┘ └───┬───┘ └──────────────────┬──────────────────┘
  esquema   credenciales          host              ruta (BD)                opciones</pre>
<table class="facts">
  <tr><th>Parte</th><th>Detalle</th></tr>
  <tr><td>Esquema</td><td><code>mongodb://</code> (formato estándar: lista los hosts y puertos) o <code>mongodb+srv://</code> (formato de lista de semillas DNS: un nombre que el DNS resuelve en todos los servidores; activa TLS y no admite puerto). Atlas usa <code>+srv</code>.</td></tr>
  <tr><td>Credenciales</td><td><code>usuario:contraseña@</code>. Los caracteres especiales (<code>@ : / ? # [ ]</code>) se codifican con porcentajes (<code>%40</code> para @).</td></tr>
  <tr><td>Host(s) y puerto</td><td>Un host o una lista separada por comas: <code>host1:27017,host2:27017</code>. El puerto por defecto es <strong>27017</strong>.</td></tr>
  <tr><td>Ruta <code>/basededatos</code></td><td>Opcional: base de datos de autenticación por defecto (si no hay <code>authSource</code>).</td></tr>
  <tr><td>Opciones</td><td>Después de <code>?</code>, pares <code>clave=valor</code> separados por <code>&amp;</code>: <code>retryWrites</code>, <code>w</code>, <code>appName</code>, <code>maxPoolSize</code>, <code>authSource</code>, <code>replicaSet</code>, <code>tls</code>…</td></tr>
</table>
<p>En C#: <code>new MongoClient(uri)</code>, o bien <code>MongoClientSettings.FromConnectionString(uri)</code> si quieres ajustar opciones en código antes de crear el cliente.</p>`,
      examples: [
        {
          title: 'Atlas (formato SRV)', lang: 'csharp',
          code: `var client = new MongoClient(
    "mongodb+srv://ana:s3cr3t@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0");`,
          result: 'El driver consulta el registro DNS SRV de cluster0.ab1cd.mongodb.net para obtener los servidores del replica set y se conecta con TLS.',
        },
        {
          title: 'Formato estándar con varios hosts', lang: 'csharp',
          code: `var client = new MongoClient(
    "mongodb://ana:s3cr3t@db1.example.com:27017,db2.example.com:27017/?replicaSet=rs0&authSource=admin");`,
          result: 'Los hosts y puertos se escriben explícitamente; replicaSet indica el nombre del replica set.',
        },
        {
          title: 'Opciones en código con MongoClientSettings', lang: 'csharp',
          code: `var settings = MongoClientSettings.FromConnectionString(uri);
settings.ApplicationName = "MflixApp";
settings.MaxConnectionPoolSize = 50;
var client = new MongoClient(settings);`,
          result: 'Equivale a añadir appName=MflixApp&maxPoolSize=50 a la URI.',
        },
      ],
      exercises: [
        {
          id: '6.2-1', type: 'choice', prompt: "En <code>mongodb+srv://ana:pw@cluster0.ab1cd.mongodb.net/?retryWrites=true&amp;w=majority</code>, ¿qué es <code>retryWrites=true&amp;w=majority</code>?",
          options: [
            { text: 'Opciones de conexión', correct: true, why: 'Van después de ? y se separan con &.' },
            { text: 'Credenciales', correct: false, why: 'Las credenciales son ana:pw, antes de @.' },
            { text: 'El nombre de la base de datos', correct: false, why: 'Iría en la ruta, entre / y ?.' },
            { text: 'La lista de hosts', correct: false, why: 'El host es cluster0.ab1cd.mongodb.net.' },
          ],
        },
        {
          id: '6.2-2', type: 'fill', prompt: 'Completa el esquema que usa Atlas, el que resuelve los servidores por DNS.',
          template: '___://ana:pw@cluster0.ab1cd.mongodb.net/', answers: [['mongodb+srv']],
          explain: 'mongodb+srv:// usa los registros DNS SRV para descubrir los hosts.',
        },
        {
          id: '6.2-3', type: 'choice', prompt: '¿Qué URI es <strong>inválida</strong>?',
          options: [
            { text: 'mongodb://localhost:27017', correct: false, why: 'Válida: formato estándar con puerto.' },
            { text: 'mongodb+srv://ana:pw@cluster0.ab1cd.mongodb.net:27017/', correct: true, why: 'El formato +srv no admite número de puerto.' },
            { text: 'mongodb://db1:27017,db2:27017/?replicaSet=rs0', correct: false, why: 'Válida: varios hosts separados por comas.' },
            { text: 'mongodb+srv://ana:pw@cluster0.ab1cd.mongodb.net/mdb_guide?appName=Cluster0', correct: false, why: 'Válida: ruta y opciones.' },
          ],
        },
        {
          id: '6.2-4', type: 'choice', prompt: 'La contraseña del usuario es <code>p@ss</code>. ¿Cómo se escribe en la URI?',
          options: [
            { text: 'mongodb+srv://ana:p@ss@cluster0...', correct: false, why: 'La @ de la contraseña se confunde con el separador del host.' },
            { text: 'mongodb+srv://ana:p%40ss@cluster0...', correct: true, why: 'Los caracteres especiales se codifican con porcentajes (@ = %40).' },
            { text: "mongodb+srv://ana:'p@ss'@cluster0...", correct: false, why: 'Las comillas no escapan caracteres en una URI.' },
            { text: 'No se puede usar @ en contraseñas', correct: false, why: 'Se puede, codificada.' },
          ],
        },
      ],
    },
    {
      id: '6.3', module: 6, title: 'MongoClient y connection pooling',
      source: 'Exam Guide · Section 6, objetivo 6.4',
      objectives: ['6.4'],
      summary: 'Qué es el pool de conexiones y por qué se reutiliza un único MongoClient.',
      complements: ['Registro de MongoClient como singleton en ASP.NET Core'],
      content: `
<p>Un <strong>connection pool</strong> es un conjunto de conexiones abiertas que el driver mantiene con cada servidor. Cuando la aplicación ejecuta una operación, el driver toma una conexión libre del pool, la usa y la devuelve para reutilizarla.</p>
<p><strong>Ventajas:</strong></p>
<ul>
  <li>Evita abrir una conexión nueva (TCP + TLS + autenticación) en cada operación: menos latencia.</li>
  <li>Permite atender muchas operaciones concurrentes con un número limitado de conexiones.</li>
  <li>Protege al servidor: <code>maxPoolSize</code> (por defecto <strong>100</strong> por servidor) limita las conexiones abiertas. Si todas están ocupadas, las operaciones esperan a que se libere una (hasta un tiempo máximo).</li>
</ul>
<p><strong>Regla práctica:</strong> <code>MongoClient</code> es seguro entre hilos (thread-safe) y es dueño del pool. Crea <strong>una sola instancia</strong> por aplicación y reutilízala. Crear un cliente por petición abre pools nuevos sin parar, malgasta recursos y puede agotar las conexiones del servidor.</p>
<p>Opciones del pool en la URI: <code>maxPoolSize</code>, <code>minPoolSize</code> (por defecto 0), <code>maxIdleTimeMS</code>, <code>waitQueueTimeoutMS</code>. En C# también existen como propiedades de <code>MongoClientSettings</code> (<code>MaxConnectionPoolSize</code>, <code>MinConnectionPoolSize</code>…).</p>
<div class="complement"><strong>Complemento.</strong> En ASP.NET Core se registra como singleton: <code>builder.Services.AddSingleton&lt;IMongoClient&gt;(_ =&gt; new MongoClient(uri));</code></div>`,
      examples: [
        {
          title: 'Un único cliente compartido', lang: 'csharp',
          code: `public static class Mongo
{
    // one MongoClient (and one pool) for the whole application
    public static readonly IMongoClient Client =
        new MongoClient(Environment.GetEnvironmentVariable("MONGODB_URI"));
}

var movies = Mongo.Client.GetDatabase("mdb_guide").GetCollection<Movie>("movies");`,
          result: 'Todas las operaciones comparten las conexiones del mismo pool.',
        },
        {
          title: 'Antipatrón: un cliente por operación', lang: 'csharp',
          code: `// Anti-pattern: a new client (and a new pool) on every request
app.MapGet("/movies/{title}", (string title) =>
{
    var client = new MongoClient(uri);
    return client.GetDatabase("mdb_guide").GetCollection<Movie>("movies")
                 .Find(m => m.Title == title).FirstOrDefault();
});`,
          result: 'Cada petición abre conexiones nuevas: más latencia y riesgo de agotar las conexiones del servidor.',
        },
        {
          title: 'Ajustar el tamaño del pool en la URI', lang: 'csharp',
          code: `var client = new MongoClient(
    "mongodb+srv://ana:pw@cluster0.ab1cd.mongodb.net/?maxPoolSize=50&minPoolSize=5");`,
          result: 'Como máximo 50 conexiones por servidor, y al menos 5 abiertas en reposo.',
        },
      ],
      exercises: [
        {
          id: '6.3-1', type: 'choice', multi: true, prompt: '¿Qué ventajas ofrece el connection pooling del driver? (elige 2)',
          options: [
            { text: 'Reutiliza conexiones abiertas y evita el costo de abrir una nueva en cada operación', correct: true, why: 'Menos latencia y menos trabajo de TLS y autenticación.' },
            { text: 'Limita el número de conexiones simultáneas con el servidor', correct: true, why: 'maxPoolSize evita saturar el servidor.' },
            { text: 'Guarda en caché los resultados de las consultas', correct: false, why: 'El pool reutiliza conexiones, no resultados.' },
            { text: 'Elimina la necesidad de índices', correct: false, why: 'No tiene relación con los índices.' },
          ],
        },
        {
          id: '6.3-2', type: 'choice', prompt: '¿Cuál es la forma recomendada de usar MongoClient en una aplicación web?',
          options: [
            { text: 'Crear un MongoClient en cada petición HTTP y descartarlo', correct: false, why: 'Crea pools nuevos sin parar.' },
            { text: 'Crear una única instancia (singleton) y reutilizarla en toda la aplicación', correct: true, why: 'MongoClient es thread-safe y gestiona el pool.' },
            { text: 'Crear un MongoClient por cada colección', correct: false, why: 'Un cliente sirve para todas las bases de datos y colecciones.' },
            { text: 'Llamar a Dispose después de cada consulta', correct: false, why: 'Destruiría el pool.' },
          ],
        },
        {
          id: '6.3-3', type: 'fill', prompt: 'Completa la opción de la URI que limita a 20 las conexiones del pool por servidor.',
          template: 'mongodb+srv://ana:pw@cluster0.ab1cd.mongodb.net/?___=20', answers: [['maxPoolSize']],
          explain: 'maxPoolSize (100 por defecto). En MongoClientSettings la propiedad es MaxConnectionPoolSize.',
        },
        {
          id: '6.3-4', type: 'choice', prompt: 'Las 100 conexiones del pool están ocupadas y llega otra operación. ¿Qué hace el driver?',
          options: [
            { text: 'Abre la conexión 101 sin límite', correct: false, why: 'maxPoolSize es un máximo.' },
            { text: 'Pone la operación en espera hasta que se libere una conexión, o hasta que se agote el tiempo de espera', correct: true, why: 'Si se agota (waitQueueTimeout), lanza un error de timeout.' },
            { text: 'Cancela la operación de inmediato', correct: false, why: 'Primero espera.' },
            { text: 'Cierra la conexión más antigua', correct: false, why: 'No interrumpe operaciones en curso.' },
          ],
        },
      ],
    },
    {
      id: '6.4', module: 6, title: 'Insertar documentos con el driver de C#',
      source: 'Exam Guide · Section 6, objetivo 6.5',
      objectives: ['6.5'],
      summary: 'InsertOne, InsertMany y sus versiones Async.',
      content: `
<ul>
  <li><code>collection.InsertOne(documento)</code> / <code>InsertOneAsync(documento)</code>: inserta un objeto.</li>
  <li><code>collection.InsertMany(lista)</code> / <code>InsertManyAsync(lista)</code>: inserta una colección (<code>IEnumerable&lt;T&gt;</code>) de objetos.</li>
  <li>Si la propiedad marcada con <code>[BsonId]</code> está vacía, el driver genera un <code>ObjectId</code> y lo <strong>asigna al objeto</strong> después del insert: puedes leer <code>movie.Id</code>.</li>
  <li><code>InsertOne</code> no devuelve un resultado (es <code>void</code>); si algo falla, lanza una excepción (por ejemplo, <code>MongoWriteException</code> por un <code>_id</code> duplicado). <code>InsertMany</code> lanza <code>MongoBulkWriteException</code>.</li>
  <li>Con <code>IMongoCollection&lt;BsonDocument&gt;</code> insertas documentos sin clase: <code>new BsonDocument { { "title", "Wall-E" }, { "year", 2008 } }</code>.</li>
</ul>`,
      examples: [
        {
          title: 'InsertOne', lang: 'csharp',
          code: `var movie = new Movie { Title = "Wall-E", Year = 2008, Genres = new List<string> { "Animation", "Family" } };
movies.InsertOne(movie);
Console.WriteLine(movie.Id);   // the driver fills the generated ObjectId`,
          result: '6750a1b2c3d4e5f601234567   (ObjectId generado)',
        },
        {
          title: 'InsertMany', lang: 'csharp',
          code: `var newMovies = new List<Movie>
{
    new Movie { Title = "Inside Out", Year = 2015 },
    new Movie { Title = "Soul", Year = 2020 }
};
await movies.InsertManyAsync(newMovies);
Console.WriteLine(newMovies.Count(m => m.Id != ObjectId.Empty));`,
          result: '2',
        },
        {
          title: 'Equivalente en mongosh',
          code: `db.movies.insertMany([ { title: 'Inside Out', year: 2015 }, { title: 'Soul', year: 2020 } ])`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '6.4-1', type: 'choice', prompt: '¿Qué línea inserta <strong>un</strong> documento con el driver de C#?',
          options: [
            { text: 'movies.InsertOne(movie);', correct: true, why: 'InsertOne recibe un objeto del tipo de la colección.' },
            { text: 'movies.Insert(movie);', correct: false, why: 'El driver de C# no tiene un método Insert.' },
            { text: 'movies.InsertMany(movie);', correct: false, why: 'InsertMany espera un IEnumerable<T>.' },
            { text: 'db.movies.insertOne(movie);', correct: false, why: 'Esa es la sintaxis de mongosh.' },
          ],
        },
        {
          id: '6.4-2', type: 'fill', prompt: 'Completa para insertar una lista de películas de forma asíncrona.',
          template: 'await movies.___(newMovies);', answers: [['InsertManyAsync']],
          explain: 'InsertManyAsync recibe un IEnumerable<Movie> y devuelve una Task.',
        },
        {
          id: '6.4-3', type: 'query', prompt: `Este código C# inserta dos películas. Escribe el comando <strong>mongosh</strong> equivalente.<pre class="inline">movies.InsertMany(new List&lt;Movie&gt; {
    new Movie { Title = "Inside Out", Year = 2015 },
    new Movie { Title = "Soul", Year = 2020 } });</pre>Usa los nombres de campo de BSON (<code>title</code>, <code>year</code>) y no indiques más campos.`,
          starter: `db.movies.`,
          solution: `db.movies.insertMany([ { title: 'Inside Out', year: 2015 }, { title: 'Soul', year: 2020 } ])`,
          method: 'insertMany',
          explain: 'En el código real la clase también serializaría sus propiedades con valor por defecto (runtime: 0, genres: []…). Aquí se simplifica.',
        },
        {
          id: '6.4-4', type: 'choice', prompt: 'Después de <code>movies.InsertOne(movie)</code>, con <code>movie.Id</code> vacío antes de la llamada, ¿qué valor tiene <code>movie.Id</code>?',
          options: [
            { text: 'Sigue vacío (ObjectId.Empty)', correct: false, why: 'El driver asigna el _id generado al objeto.' },
            { text: 'El ObjectId generado para el documento insertado', correct: true, why: 'Así puedes usarlo justo después del insert.' },
            { text: 'Un número entero autoincremental', correct: false, why: 'MongoDB no genera enteros autoincrementales.' },
            { text: 'null, porque InsertOne devuelve el id', correct: false, why: 'InsertOne es void.' },
          ],
        },
      ],
    },
    {
      id: '6.5', module: 6, title: 'Buscar documentos con el driver de C#',
      source: 'Exam Guide · Section 6, objetivo 6.8',
      objectives: ['6.8'],
      summary: 'Find con Builders<T>.Filter o lambdas; ToList, FirstOrDefault, SortBy y Limit.',
      content: `
<ul>
  <li><code>collection.Find(filtro)</code> devuelve un <code>IFindFluent</code>: todavía no ejecuta nada.</li>
  <li>Para obtener <strong>todos</strong> los resultados: <code>.ToList()</code> / <code>.ToListAsync()</code>. Para obtener <strong>uno</strong>: <code>.FirstOrDefault()</code> / <code>.FirstOrDefaultAsync()</code>, que devuelve <code>null</code> si no hay ninguno.</li>
  <li>Filtros con <code>Builders&lt;Movie&gt;.Filter</code>: <code>Eq</code>, <code>Ne</code>, <code>Gt</code>, <code>Gte</code>, <code>Lt</code>, <code>Lte</code>, <code>In</code>, <code>AnyEq</code> (el array contiene), <code>ElemMatch</code>, <code>And</code>, <code>Or</code>, <code>Empty</code> (todos). Se combinan con <code>&amp;</code> (AND) y <code>|</code> (OR).</li>
  <li>También se aceptan lambdas: <code>movies.Find(m =&gt; m.Year &gt;= 2020)</code>.</li>
  <li>Encadenado: <code>.SortBy()</code>, <code>.SortByDescending()</code>, <code>.ThenBy()</code>, <code>.Skip()</code>, <code>.Limit()</code>, <code>.Project()</code>.</li>
  <li><code>CountDocuments(filtro)</code> y <code>EstimatedDocumentCount()</code> cuentan documentos.</li>
</ul>`,
      examples: [
        {
          title: 'Un documento por igualdad', lang: 'csharp',
          code: `var filter = Builders<Movie>.Filter.Eq(m => m.Title, "Coco");
Movie? coco = movies.Find(filter).FirstOrDefault();
Console.WriteLine(coco?.Year);`,
          result: '2017',
        },
        {
          title: 'Varios documentos con filtros combinados, orden y límite', lang: 'csharp',
          code: `var f = Builders<Movie>.Filter;
var filter = f.Gte(m => m.Runtime, 150) & f.Eq(m => m.Rated, "PG-13");

var longest = movies.Find(filter)
                    .SortByDescending(m => m.Runtime)
                    .Limit(3)
                    .ToList();
longest.ForEach(m => Console.WriteLine($"{m.Title} {m.Runtime}"));`,
          result: `Titanic 194
Interstellar 169
Avatar 162`,
        },
        {
          title: 'Equivalente en mongosh',
          code: `db.movies.find({ runtime: { $gte: 150 }, rated: 'PG-13' }, { title: 1, runtime: 1, _id: 0 }).sort({ runtime: -1 }).limit(3)`,
          run: true,
        },
        {
          title: 'Array que contiene un valor (AnyEq) y lambda', lang: 'csharp',
          code: `var animated = movies.Find(Builders<Movie>.Filter.AnyEq(m => m.Genres, "Animation")).ToList();
var recent = await movies.Find(m => m.Year >= 2020).ToListAsync();
Console.WriteLine($"{animated.Count} {recent.Count}");`,
          result: '6 4',
        },
      ],
      exercises: [
        {
          id: '6.5-1', type: 'choice', prompt: '¿Qué código obtiene <strong>un solo</strong> documento (o null) con el título "Jaws"?',
          options: [
            { text: 'movies.Find(m => m.Title == "Jaws").FirstOrDefault();', correct: true, why: 'Find + FirstOrDefault devuelve el primero o null.' },
            { text: 'movies.Find(m => m.Title == "Jaws").ToList();', correct: false, why: 'Devuelve una lista con todos los que coinciden.' },
            { text: 'movies.FindOne(m => m.Title == "Jaws");', correct: false, why: 'El driver de C# no tiene FindOne.' },
            { text: 'movies.Find(m => m.Title == "Jaws");', correct: false, why: 'Devuelve un IFindFluent sin ejecutar.' },
          ],
        },
        {
          id: '6.5-2', type: 'fill', prompt: 'Completa para obtener todas las películas de 1994 en una lista.',
          template: `var filter = Builders<Movie>.Filter.___(m => m.Year, 1994);
var list = movies.Find(filter).___();`,
          answers: [['Eq'], ['ToList']],
          explain: 'Filter.Eq construye { year: 1994 } y ToList recorre el cursor completo.',
        },
        {
          id: '6.5-3', type: 'query', prompt: `Escribe en <strong>mongosh</strong> la consulta equivalente a este código C#, proyectando <code>title</code> y <code>runtime</code> sin <code>_id</code>:<pre class="inline">var f = Builders&lt;Movie&gt;.Filter;
movies.Find(f.Gte(m =&gt; m.Runtime, 150) &amp; f.Eq(m =&gt; m.Rated, "PG-13"))
      .SortByDescending(m =&gt; m.Runtime)
      .Limit(3)
      .ToList();</pre>`,
          starter: `db.movies.find({  }, { title: 1, runtime: 1, _id: 0 })`,
          solution: `db.movies.find({ runtime: { $gte: 150 }, rated: 'PG-13' }, { title: 1, runtime: 1, _id: 0 }).sort({ runtime: -1 }).limit(3)`,
        },
        {
          id: '6.5-4', type: 'choice', prompt: '¿Qué filtro del driver equivale a <code>{ genres: "Animation" }</code> (el array contiene el valor)?',
          options: [
            { text: 'Builders<Movie>.Filter.AnyEq(m => m.Genres, "Animation")', correct: true, why: 'AnyEq compara cada elemento del array.' },
            { text: 'Builders<Movie>.Filter.Eq(m => m.Genres, "Animation")', correct: false, why: 'Eq compara la propiedad completa (List<string>); para "el array contiene" se usa AnyEq.' },
            { text: 'Builders<Movie>.Filter.In(m => m.Genres, "Animation")', correct: false, why: 'In compara la propiedad con una lista de valores posibles.' },
            { text: 'Builders<Movie>.Filter.Size(m => m.Genres, 1)', correct: false, why: 'Size compara la longitud del array.' },
          ],
        },
        {
          id: '6.5-5', type: 'practice', prompt: 'Ejecuta desde C# la consulta de las 3 películas PG-13 más largas (runtime ≥ 150).',
          load: 'guide', lang: 'csharp',
          steps: SETUP_STEPS.concat(['Añade la clase <code>Movie</code> de la lección 6.1.', 'Pega la solución en <code>Program.cs</code> y ejecuta <code>dotnet run</code>.']),
          solution: `using MongoDB.Driver;

var client = new MongoClient(Environment.GetEnvironmentVariable("MONGODB_URI"));
var movies = client.GetDatabase("mdb_guide").GetCollection<Movie>("movies");

var f = Builders<Movie>.Filter;
var longest = movies.Find(f.Gte(m => m.Runtime, 150) & f.Eq(m => m.Rated, "PG-13"))
                    .SortByDescending(m => m.Runtime)
                    .Limit(3)
                    .ToList();
longest.ForEach(m => Console.WriteLine($"{m.Title} {m.Runtime}"));`,
          expected: `Titanic 194
Interstellar 169
Avatar 162`,
          verify: { command: `db.movies.find({ runtime: { $gte: 150 }, rated: 'PG-13' }, { title: 1, runtime: 1, _id: 0 }).sort({ runtime: -1 }).limit(3)`, includes: ['Titanic', '194', 'Interstellar', '169', 'Avatar', '162'] },
        },
      ],
    },
    {
      id: '6.6', module: 6, title: 'Actualizar documentos con el driver de C#',
      source: 'Exam Guide · Section 6, objetivo 6.6',
      objectives: ['6.6'],
      summary: 'UpdateOne, UpdateMany, Builders<T>.Update y UpdateResult.',
      content: `
<ul>
  <li><code>collection.UpdateOne(filtro, update)</code> modifica el primer documento que coincide; <code>UpdateMany(filtro, update)</code>, todos. Ambos tienen versión <code>Async</code>.</li>
  <li>La actualización se construye con <code>Builders&lt;Movie&gt;.Update</code>: <code>Set</code>, <code>Unset</code>, <code>Inc</code>, <code>Push</code>, <code>Pull</code>, <code>AddToSet</code>… y se encadena: <code>Update.Set(...).Inc(...)</code>.</li>
  <li>Devuelven un <code>UpdateResult</code> con <code>MatchedCount</code>, <code>ModifiedCount</code> y <code>UpsertedId</code>.</li>
  <li>Upsert: <code>new UpdateOptions { IsUpsert = true }</code> como tercer argumento.</li>
  <li>Para reemplazar el documento completo: <code>ReplaceOne(filtro, objeto)</code>, que devuelve un <code>ReplaceOneResult</code>.</li>
</ul>`,
      examples: [
        {
          title: 'UpdateOne con Set sobre un campo anidado', lang: 'csharp',
          code: `var filter = Builders<Movie>.Filter.Eq(m => m.Title, "Dune");
var update = Builders<Movie>.Update.Set(m => m.Imdb!.Rating, 8.1);

UpdateResult result = movies.UpdateOne(filter, update);
Console.WriteLine($"{result.MatchedCount} {result.ModifiedCount}");`,
          result: '1 1',
        },
        {
          title: 'UpdateMany', lang: 'csharp',
          code: `var result = await movies.UpdateManyAsync(
    m => m.Year < 1980,
    Builders<Movie>.Update.Set("classic", true));
Console.WriteLine(result.ModifiedCount);`,
          result: '5',
        },
        {
          title: 'Equivalente en mongosh',
          code: `db.movies.updateMany({ year: { $lt: 1980 } }, { $set: { classic: true } })`,
          run: true,
        },
        {
          title: 'Upsert', lang: 'csharp',
          code: `var result = movies.UpdateOne(
    Builders<Movie>.Filter.Eq(m => m.Title, "Wall-E"),
    Builders<Movie>.Update.Set(m => m.Year, 2008),
    new UpdateOptions { IsUpsert = true });
Console.WriteLine(result.UpsertedId);`,
          result: '6750a1b2c3d4e5f601234567   (_id del documento insertado)',
        },
      ],
      exercises: [
        {
          id: '6.6-1', type: 'choice', prompt: '¿Qué código añade <code>classic: true</code> a <strong>todas</strong> las películas anteriores a 1980?',
          options: [
            { text: 'movies.UpdateMany(m => m.Year < 1980, Builders<Movie>.Update.Set("classic", true));', correct: true, why: 'UpdateMany con un filtro y un Set.' },
            { text: 'movies.UpdateOne(m => m.Year < 1980, Builders<Movie>.Update.Set("classic", true));', correct: false, why: 'Solo modifica el primer documento.' },
            { text: 'movies.UpdateMany(m => m.Year < 1980, new Movie { });', correct: false, why: 'UpdateMany necesita una UpdateDefinition, no un objeto.' },
            { text: 'movies.Update(m => m.Year < 1980, "classic", true);', correct: false, why: 'Ese método no existe.' },
          ],
        },
        {
          id: '6.6-2', type: 'fill', prompt: 'Completa para cambiar el rated de Coco y obtener cuántos documentos se modificaron.',
          template: `var update = Builders<Movie>.Update.___(m => m.Rated, "G");
var result = movies.UpdateOne(m => m.Title == "Coco", update);
Console.WriteLine(result.___);`,
          answers: [['Set'], ['ModifiedCount']],
          explain: 'Update.Set equivale a $set; UpdateResult.ModifiedCount indica los documentos cambiados.',
        },
        {
          id: '6.6-3', type: 'query', prompt: `Escribe en <strong>mongosh</strong> el equivalente de este código C#:<pre class="inline">movies.UpdateMany(
    Builders&lt;Movie&gt;.Filter.Eq(m =&gt; m.Rated, "G"),
    Builders&lt;Movie&gt;.Update.Set("family", true).Inc(m =&gt; m.Runtime, 5));</pre>`,
          starter: `db.movies.updateMany({  }, {  })`,
          solution: `db.movies.updateMany({ rated: 'G' }, { $set: { family: true }, $inc: { runtime: 5 } })`,
          method: 'updateMany',
        },
        {
          id: '6.6-4', type: 'choice', prompt: '¿Cómo se activa el upsert en <code>UpdateOne</code> con el driver de C#?',
          options: [
            { text: 'new UpdateOptions { IsUpsert = true }', correct: true, why: 'Es el tercer argumento de UpdateOne y UpdateMany.' },
            { text: 'new { upsert = true }', correct: false, why: 'Un tipo anónimo no es una opción del driver.' },
            { text: 'movies.Upsert(filter, update)', correct: false, why: 'No existe ese método.' },
            { text: 'Builders<Movie>.Update.Upsert()', correct: false, why: 'El upsert es una opción, no un operador.' },
          ],
        },
      ],
    },
    {
      id: '6.7', module: 6, title: 'Borrar documentos con el driver de C#',
      source: 'Exam Guide · Section 6, objetivo 6.7',
      objectives: ['6.7'],
      summary: 'DeleteOne, DeleteMany y DeleteResult.',
      content: `
<ul>
  <li><code>collection.DeleteOne(filtro)</code> borra el primer documento que coincide; <code>DeleteMany(filtro)</code>, todos. Ambos tienen versión <code>Async</code>.</li>
  <li>El filtro puede ser un <code>Builders&lt;T&gt;.Filter</code> o una lambda.</li>
  <li>Devuelven un <code>DeleteResult</code> con <code>DeletedCount</code>.</li>
  <li><code>DeleteMany(Builders&lt;Movie&gt;.Filter.Empty)</code> borra todos los documentos (la colección y sus índices siguen existiendo).</li>
</ul>`,
      examples: [
        {
          title: 'DeleteOne', lang: 'csharp',
          code: `DeleteResult r = movies.DeleteOne(m => m.Title == "Cats");
Console.WriteLine(r.DeletedCount);`,
          result: '1',
        },
        {
          title: 'DeleteMany', lang: 'csharp',
          code: `var comments = db.GetCollection<BsonDocument>("comments");
var filter = Builders<BsonDocument>.Filter.Eq("email", "luis.mendez@example.com");
var r = await comments.DeleteManyAsync(filter);
Console.WriteLine(r.DeletedCount);`,
          result: '5',
        },
        { title: 'Equivalente en mongosh', code: `db.comments.deleteMany({ email: 'luis.mendez@example.com' })`, run: true },
      ],
      exercises: [
        {
          id: '6.7-1', type: 'choice', prompt: '¿Qué código borra <strong>todas</strong> las películas con <code>imdb.rating</code> menor que 5?',
          options: [
            { text: 'movies.DeleteMany(Builders<Movie>.Filter.Lt(m => m.Imdb!.Rating, 5));', correct: true, why: 'DeleteMany con un filtro Lt.' },
            { text: 'movies.DeleteOne(Builders<Movie>.Filter.Lt(m => m.Imdb!.Rating, 5));', correct: false, why: 'Solo borra uno.' },
            { text: 'movies.Remove(m => m.Imdb!.Rating < 5);', correct: false, why: 'Remove no existe en el driver actual.' },
            { text: 'movies.Delete(m => m.Imdb!.Rating < 5);', correct: false, why: 'El método se llama DeleteOne o DeleteMany.' },
          ],
        },
        {
          id: '6.7-2', type: 'fill', prompt: 'Completa para borrar un documento y mostrar cuántos se borraron.',
          template: `var r = movies.___(m => m.Title == "Cats");
Console.WriteLine(r.___);`,
          answers: [['DeleteOne'], ['DeletedCount']],
          explain: 'DeleteOne devuelve un DeleteResult con DeletedCount.',
        },
        {
          id: '6.7-3', type: 'query', prompt: 'Escribe en <strong>mongosh</strong> el equivalente de <code>comments.DeleteMany(Builders&lt;BsonDocument&gt;.Filter.Lt("date", new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc)))</code>.',
          starter: `db.comments.deleteMany({  })`,
          solution: `db.comments.deleteMany({ date: { $lt: ISODate('2020-01-01T00:00:00Z') } })`,
          explain: 'new Date("2020-01-01") también es válido en mongosh.',
        },
        {
          id: '6.7-4', type: 'choice', prompt: '¿Qué tipo devuelve <code>DeleteMany</code>?',
          options: [
            { text: 'DeleteResult, con la propiedad DeletedCount', correct: true, why: 'Es el resultado de las operaciones de borrado.' },
            { text: 'UpdateResult', correct: false, why: 'Lo devuelven UpdateOne y UpdateMany.' },
            { text: 'int', correct: false, why: 'Devuelve un objeto de resultado.' },
            { text: 'void', correct: false, why: 'Devuelve DeleteResult.' },
          ],
        },
      ],
    },
    {
      id: '6.8', module: 6, title: 'Pipelines de agregación con el driver de C#',
      source: 'Exam Guide · Section 6, objetivo 6.9',
      objectives: ['6.9'],
      summary: 'Aggregate() fluido y pipelines con BsonDocument.',
      complements: ['PipelineDefinitionBuilder / EmptyPipelineDefinition'],
      content: `
<p>Hay dos formas habituales de crear un pipeline:</p>
<p><strong>1. API fluida</strong>: <code>collection.Aggregate()</code> devuelve un <code>IAggregateFluent&lt;T&gt;</code> al que se encadenan etapas: <code>.Match()</code>, <code>.Group()</code>, <code>.Project()</code>, <code>.Sort()</code>/<code>.SortByDescending()</code>, <code>.Limit()</code>, <code>.Unwind()</code>, <code>.Lookup()</code>, <code>.Out()</code>; se ejecuta con <code>.ToList()</code> o <code>.ToListAsync()</code>.</p>
<p><strong>2. Etapas como BsonDocument</strong>: un array de <code>BsonDocument</code> que reproduce el pipeline de mongosh, pasado a <code>collection.Aggregate&lt;BsonDocument&gt;(pipeline)</code>.</p>
<ul>
  <li><code>Match</code> acepta los mismos filtros que <code>Find</code> (Builders o lambda).</li>
  <li><code>Group</code> recibe la clave y una proyección con acumuladores: <code>g =&gt; new { Rated = g.Key, Total = g.Count(), AvgRuntime = g.Average(m =&gt; m.Runtime) }</code>.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> Un pipeline reutilizable puede construirse con <code>new EmptyPipelineDefinition&lt;Movie&gt;().Match(...).Group(...)</code>.</div>`,
      examples: [
        {
          title: 'API fluida', lang: 'csharp',
          code: `var byRated = movies.Aggregate()
    .Match(m => m.Type == "movie")
    .Group(m => m.Rated, g => new { Rated = g.Key, Total = g.Count() })
    .SortByDescending(x => x.Total)
    .Limit(3)
    .ToList();
byRated.ForEach(x => Console.WriteLine($"{x.Rated}: {x.Total}"));`,
          result: `R: 15
PG-13: 12
PG: 8`,
        },
        {
          title: 'Pipeline con BsonDocument', lang: 'csharp',
          code: `var pipeline = new[]
{
    new BsonDocument("$match", new BsonDocument("type", "movie")),
    new BsonDocument("$group", new BsonDocument
    {
        { "_id", "$rated" },
        { "total", new BsonDocument("$sum", 1) }
    }),
    new BsonDocument("$sort", new BsonDocument("total", -1)),
    new BsonDocument("$limit", 3)
};
var docs = movies.Aggregate<BsonDocument>(pipeline).ToList();
docs.ForEach(Console.WriteLine);`,
          result: `{ "_id" : "R", "total" : 15 }
{ "_id" : "PG-13", "total" : 12 }
{ "_id" : "PG", "total" : 8 }`,
        },
        {
          title: 'Equivalente en mongosh',
          code: `db.movies.aggregate([
  { $match: { type: 'movie' } },
  { $group: { _id: '$rated', total: { $sum: 1 } } },
  { $sort: { total: -1 } },
  { $limit: 3 }
])`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '6.8-1', type: 'choice', prompt: '¿Qué código crea correctamente un pipeline con $match y $group en C#?',
          options: [
            { text: 'movies.Aggregate().Match(m => m.Year >= 2000).Group(m => m.Rated, g => new { Rated = g.Key, Total = g.Count() }).ToList();', correct: true, why: 'API fluida: Aggregate() y etapas encadenadas.' },
            { text: 'movies.Find(m => m.Year >= 2000).Group(m => m.Rated).ToList();', correct: false, why: 'Find no tiene etapa Group: es una consulta MQL.' },
            { text: 'movies.Aggregate(m => m.Year >= 2000, "$rated");', correct: false, why: 'Aggregate no recibe así filtro y clave.' },
            { text: 'movies.Pipeline().Match(...).Group(...);', correct: false, why: 'El método se llama Aggregate.' },
          ],
        },
        {
          id: '6.8-2', type: 'fill', prompt: 'Completa el pipeline fluido.',
          template: `var result = movies.___()
    .___(m => m.Rated == "PG")
    .SortBy(m => m.Year)
    .ToList();`,
          answers: [['Aggregate'], ['Match']],
          explain: 'Aggregate() inicia el pipeline y Match() equivale a $match.',
        },
        {
          id: '6.8-3', type: 'query', prompt: `Escribe en <strong>mongosh</strong> el pipeline equivalente a este código C# (en la salida, la clave se llama <code>_id</code> y el contador <code>total</code>):<pre class="inline">var pipeline = new[] {
    new BsonDocument("$match", new BsonDocument("year", new BsonDocument("$gte", 2010))),
    new BsonDocument("$group", new BsonDocument {
        { "_id", "$rated" }, { "total", new BsonDocument("$sum", 1) } }),
    new BsonDocument("$sort", new BsonDocument("total", -1))
};
movies.Aggregate&lt;BsonDocument&gt;(pipeline).ToList();</pre>`,
          starter: `db.movies.aggregate([

])`,
          solution: `db.movies.aggregate([
  { $match: { year: { $gte: 2010 } } },
  { $group: { _id: '$rated', total: { $sum: 1 } } },
  { $sort: { total: -1 } }
])`,
        },
        {
          id: '6.8-4', type: 'practice', prompt: 'Ejecuta desde C# el pipeline de películas por clasificación con BsonDocument.',
          load: 'guide', lang: 'csharp',
          steps: SETUP_STEPS.concat(['Pega la solución en <code>Program.cs</code> y ejecuta <code>dotnet run</code>.']),
          solution: `using MongoDB.Bson;
using MongoDB.Driver;

var client = new MongoClient(Environment.GetEnvironmentVariable("MONGODB_URI"));
var movies = client.GetDatabase("mdb_guide").GetCollection<BsonDocument>("movies");

var pipeline = new[]
{
    new BsonDocument("$match", new BsonDocument("type", "movie")),
    new BsonDocument("$group", new BsonDocument { { "_id", "$rated" }, { "total", new BsonDocument("$sum", 1) } }),
    new BsonDocument("$sort", new BsonDocument("total", -1)),
    new BsonDocument("$limit", 3)
};
movies.Aggregate<BsonDocument>(pipeline).ToList().ForEach(Console.WriteLine);`,
          expected: `{ "_id" : "R", "total" : 15 }
{ "_id" : "PG-13", "total" : 12 }
{ "_id" : "PG", "total" : 8 }`,
          verify: { command: `db.movies.aggregate([ { $match: { type: 'movie' } }, { $group: { _id: '$rated', total: { $sum: 1 } } }, { $sort: { total: -1 } }, { $limit: 3 } ])`, includes: ["_id: 'R', total: 15", "_id: 'PG-13', total: 12", "_id: 'PG', total: 8"], expectedIncludes: ['"R", "total" : 15', '"PG-13", "total" : 12', '"PG", "total" : 8'] },
        },
      ],
    },
    {
      id: '6.9', module: 6, title: 'MQL frente a Aggregation Framework en el driver',
      source: 'Exam Guide · Section 6, objetivo 6.10',
      objectives: ['6.10'],
      summary: 'Find (IFindFluent) frente a Aggregate (IAggregateFluent).',
      complements: ['LINQ con AsQueryable()'],
      content: `
<table class="facts">
  <tr><th></th><th>MQL (consultas)</th><th>Aggregation Framework</th></tr>
  <tr><td>Punto de entrada</td><td><code>collection.Find(filtro)</code></td><td><code>collection.Aggregate()</code> o <code>Aggregate&lt;T&gt;(pipeline)</code></td></tr>
  <tr><td>Tipo devuelto</td><td><code>IFindFluent&lt;T, TProjection&gt;</code></td><td><code>IAggregateFluent&lt;T&gt;</code></td></tr>
  <tr><td>Operaciones</td><td><code>.Project()</code>, <code>.SortBy()</code>, <code>.Skip()</code>, <code>.Limit()</code></td><td>Etapas: <code>.Match()</code>, <code>.Group()</code>, <code>.Project()</code>, <code>.Unwind()</code>, <code>.Lookup()</code>, <code>.Out()</code>…</td></tr>
  <tr><td>Comando en el servidor</td><td><code>find</code></td><td><code>aggregate</code></td></tr>
  <tr><td>Uso</td><td>Filtrar, proyectar, ordenar y paginar documentos</td><td>Transformar, agrupar, unir colecciones, calcular y guardar resultados</td></tr>
</table>
<ul>
  <li>El mismo <code>FilterDefinition</code> sirve en <code>Find(filter)</code> y en <code>Aggregate().Match(filter)</code>.</li>
  <li><code>Find(f).SortBy(x).Limit(n)</code> y <code>Aggregate().Match(f).SortBy(x).Limit(n)</code> devuelven los mismos documentos.</li>
  <li>Agrupar (<code>Group</code>), unir (<code>Lookup</code>) o escribir en otra colección (<code>Out</code>) solo es posible con agregación.</li>
  <li>Los métodos de escritura (<code>InsertOne</code>, <code>UpdateMany</code>, <code>DeleteOne</code>…) usan MQL y los builders <code>Filter</code> y <code>Update</code>.</li>
</ul>
<div class="complement"><strong>Complemento.</strong> Con LINQ, <code>movies.AsQueryable().Where(m =&gt; m.Year &gt; 2000).Select(m =&gt; m.Title)</code> se traduce a un pipeline de agregación.</div>`,
      examples: [
        {
          title: 'La misma consulta con Find y con Aggregate', lang: 'csharp',
          code: `var filter = Builders<Movie>.Filter.Eq(m => m.Rated, "G");

// MQL
var a = movies.Find(filter).SortBy(m => m.Title).ToList();

// Aggregation Framework
var b = movies.Aggregate().Match(filter).SortBy(m => m.Title).ToList();

Console.WriteLine(string.Join(", ", a.Select(m => m.Title)));
Console.WriteLine(string.Join(", ", b.Select(m => m.Title)));`,
          result: `The Lion King, Toy Story
The Lion King, Toy Story`,
        },
        {
          title: 'Solo con agregación: agrupar', lang: 'csharp',
          code: `var avgByType = movies.Aggregate()
    .Group(m => m.Type, g => new { Type = g.Key, AvgRuntime = g.Average(m => m.Runtime) })
    .ToList();`,
          result: `{ Type = movie, AvgRuntime = 131.07894736842105 }
{ Type = series, AvgRuntime = 299.5 }`,
        },
        {
          title: 'Equivalente en mongosh de la agrupación',
          code: `db.movies.aggregate([ { $group: { _id: '$type', avgRuntime: { $avg: '$runtime' } } } ])`,
          run: true,
        },
      ],
      exercises: [
        {
          id: '6.9-1', type: 'choice', prompt: '¿Qué llamada usa el Aggregation Framework?',
          options: [
            { text: 'movies.Aggregate().Match(filter).Group(...)', correct: true, why: 'Aggregate() devuelve un IAggregateFluent con etapas.' },
            { text: 'movies.Find(filter).SortBy(m => m.Year)', correct: false, why: 'Es una consulta MQL (comando find).' },
            { text: 'movies.CountDocuments(filter)', correct: false, why: 'Es un método de conteo.' },
            { text: 'movies.UpdateMany(filter, update)', correct: false, why: 'Es una escritura con MQL.' },
          ],
        },
        {
          id: '6.9-2', type: 'choice', prompt: '¿Qué tipo devuelve <code>movies.Find(filter)</code>?',
          options: [
            { text: 'IFindFluent<Movie, Movie>', correct: true, why: 'Permite encadenar Project, SortBy, Skip y Limit antes de ejecutar.' },
            { text: 'IAggregateFluent<Movie>', correct: false, why: 'Eso devuelve Aggregate().' },
            { text: 'List<Movie>', correct: false, why: 'La lista se obtiene con ToList().' },
            { text: 'Movie', correct: false, why: 'Para uno solo hace falta FirstOrDefault().' },
          ],
        },
        {
          id: '6.9-3', type: 'choice', multi: true, prompt: '¿Qué operaciones requieren el Aggregation Framework en el driver? (elige 2)',
          options: [
            { text: 'Agrupar documentos y calcular una media por grupo', correct: true, why: 'Group solo existe en Aggregate().' },
            { text: 'Unir movies con comments', correct: true, why: 'Lookup es una etapa de agregación.' },
            { text: 'Filtrar por year y ordenar por title', correct: false, why: 'Find(filter).SortBy(...) lo hace.' },
            { text: 'Obtener un documento por _id', correct: false, why: 'Find(...).FirstOrDefault() basta.' },
          ],
        },
        {
          id: '6.9-4', type: 'fill', prompt: 'Completa las dos versiones equivalentes.',
          template: `var a = movies.___(filter).Limit(5).ToList();          // MQL
var b = movies.Aggregate().___(filter).Limit(5).ToList(); // Aggregation`,
          answers: [['Find'], ['Match']],
          explain: 'El mismo FilterDefinition sirve para Find y para la etapa Match.',
        },
      ],
    },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
