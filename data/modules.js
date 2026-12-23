/*
 * modules.js — Exam domains, weights and objectives (MongoDB Associate Developer Exam Guide,
 * section "Exam Study Guide"). Also defines the registries that the lesson and question files fill.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};

  MDB.sources = {
    exam: 'MongoDB Associate Developer Exam Guide (UpdatedMongodDBAssociateDeveloperExamGuide.docx3.pdf)',
    program: 'MongoDB Certification Program Guide 2026 (UpdatedMongoDBCertificationProgramGuide.pdf)',
  };

  MDB.exam = { questions: 53, minutes: 75, driverLanguage: 'C#' };

  MDB.modules = [
    {
      id: 0, title: 'Sobre el examen', weight: 0,
      source: 'Exam Guide: Exam Details, Scoring · Program Guide: Retake Policy, Test Taking Rules',
      objectives: {},
    },
    {
      id: 1, title: 'Visión general y modelo de documentos', weight: 8,
      source: 'Exam Guide · Section 1: MongoDB Overview and the Document Model (8%)',
      objectives: {
        '1.1': 'Identificar los tipos de valor que soporta BSON.',
        '1.2': 'Dados tres documentos de distinta forma, identificar cuáles pueden coexistir en la misma colección.',
      },
    },
    {
      id: 2, title: 'CRUD', weight: 51,
      source: 'Exam Guide · Section 2: CRUD (51%)',
      objectives: {
        '2.1': 'Identificar comandos de inserción bien y mal formados.',
        '2.2': 'Update con documento completo (sin operadores): salida y cambio de estado.',
        '2.3': 'Update con $set: salida y cambio de estado.',
        '2.4': 'Elegir el comando upsert adecuado.',
        '2.5': 'Expresión de update para varios documentos.',
        '2.6': 'findAndModify con una operación concurrente: salida y cambio de estado.',
        '2.7': 'Expresión de borrado adecuada.',
        '2.8': 'Buscar un documento por igualdad simple.',
        '2.9': 'Documentos que cumplen una igualdad sobre un campo array.',
        '2.10': 'Documentos que cumplen operadores relacionales.',
        '2.11': 'Documentos que cumplen una expresión con $in.',
        '2.12': 'Documentos que cumplen una expresión $elemMatch.',
        '2.13': 'Documentos que cumplen varios operadores lógicos.',
        '2.14': 'Salida de una consulta con sort y limit.',
        '2.15': 'Identificar la proyección incorrecta.',
        '2.16': 'Obtener todos los resultados de un cursor.',
        '2.17': 'Expresiones para contar documentos.',
        '2.18': 'Comando para definir un índice de búsqueda (Atlas Search).',
        '2.19': 'Consulta de búsqueda correcta ($search).',
        '2.20': 'Salida de una agregación con $match y $group.',
        '2.21': 'Salida de una agregación con $lookup.',
        '2.22': 'Salida de una agregación con $out.',
      },
    },
    {
      id: 3, title: 'Índices', weight: 17,
      source: 'Exam Guide · Section 3: Indexes (17%)',
      objectives: {
        '3.1': 'Índice que mejora una consulta que hace COLLSCAN.',
        '3.2': 'Índice para igualdad sobre un campo array (multikey).',
        '3.3': 'Índice para una consulta sin filtro que ordena por dos campos.',
        '3.4': 'Cuántos índices tiene una colección.',
        '3.5': 'Ventajas, costos y efectos de borrar índices.',
        '3.6': 'Salidas de explain que indican un problema de rendimiento.',
      },
    },
    {
      id: 4, title: 'Modelado de datos', weight: 4,
      source: 'Exam Guide · Section 4: Data Modeling (4%)',
      objectives: {
        '4.1': 'Padre, dos hijos y usuario: qué relaciones embeber y cuáles referenciar.',
        '4.2': 'Identificar antipatrones de modelado.',
      },
    },
    {
      id: 5, title: 'Herramientas', weight: 2,
      source: 'Exam Guide · Section 5: Tools and Tooling (2%)',
      objectives: {
        '5.1': 'Cargar el Atlas Sample Dataset y usar Data Explorer para encontrar un documento.',
      },
    },
    {
      id: 6, title: 'Driver de C# (.NET)', weight: 18,
      source: 'Exam Guide · Section 6: Drivers (18%) — versión C#',
      objectives: {
        '6.1': 'Qué es el driver de C#.',
        '6.2': 'Cómo una aplicación C# se conecta y usa el driver.',
        '6.3': 'Componentes de la cadena de conexión (URI) de MongoClient.',
        '6.4': 'Qué es el connection pooling y qué ventajas ofrece.',
        '6.5': 'Sintaxis para insertar uno y varios documentos.',
        '6.6': 'Sintaxis para actualizar uno y varios documentos.',
        '6.7': 'Sintaxis para borrar uno y varios documentos.',
        '6.8': 'Sintaxis para buscar varios documentos y uno solo.',
        '6.9': 'Sintaxis para crear un pipeline de agregación.',
        '6.10': 'Diferencias de sintaxis entre MQL y Aggregation Framework en el driver.',
      },
    },
  ];

  MDB.lessons = MDB.lessons || [];
  MDB.questions = MDB.questions || [];
  MDB.addLessons = (list) => { MDB.lessons.push(...list); };
  MDB.addQuestions = (list) => { MDB.questions.push(...list); };
})(typeof window !== 'undefined' ? window : globalThis);
