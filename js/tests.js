/*
 * tests.js — Test suite for the guide.
 *   Browser: open index.html#/tests
 *   Node:    node js/tests.js
 *
 * Checks: syllabus coverage, lesson structure, every exercise solution against the evaluator,
 * independent oracles (plain JavaScript over the dataset) for every "query" exercise,
 * runnable examples, practice verifications, the question bank and core engine semantics.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};

  const SCRIPT_FILES = [
    'js/bson.js', 'js/parser.js', 'js/engine.js',
    'data/modules.js', 'data/dataset.js',
    'data/lessons-m0-m1.js', 'data/lessons-m2-crud.js', 'data/lessons-m2-agg.js',
    'data/lessons-m3.js', 'data/lessons-m4-m5.js', 'data/lessons-m6.js',
    'data/questions.js',
  ];

  // ------------------------------------------------------------------ oracle helpers (no engine code)

  function oracles() {
    const { ObjectId } = MDB.bson;
    const M = MDB.dataset.collections.movies;
    const C = MDB.dataset.collections.comments;
    const copy = (v) => MDB.bson.clone(v);
    const pick = (doc, fields) => {
      const out = {};
      for (const f of fields) {
        if (f.includes('.')) {
          const [a, b] = f.split('.');
          if (doc[a] && doc[a][b] !== undefined) { out[a] = out[a] || {}; out[a][b] = copy(doc[a][b]); }
        } else if (doc[f] !== undefined) out[f] = copy(doc[f]);
      }
      return out;
    };
    const omit = (doc, fields) => { const out = copy(doc); fields.forEach((f) => delete out[f]); return out; };
    const gen = (n) => new ObjectId('6750000000000000' + n.toString(16).padStart(8, '0'));
    const rating = (m) => (m.imdb ? m.imdb.rating : undefined);
    const byStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    const titleOf = (id) => (M.find((m) => m.movie_id === undefined && m._id.equals(id)) || {}).title;
    const groupCount = (list, key) => {
      const map = new Map();
      for (const x of list) {
        const k = key(x) === undefined ? null : key(x);
        map.set(k, (map.get(k) || 0) + 1);
      }
      return [...map.entries()].map(([k, n]) => ({ _id: k, total: n }));
    };
    const idx = (...keys) => [{ _id: 1 }].concat(keys);

    return {
      '1.1-4': () => ({ result: M.filter((m) => typeof m.colorized === 'boolean').map((m) => pick(m, ['title'])) }),
      '1.2-3': () => ({ result: M.filter((m) => m.seasons !== undefined).map((m) => pick(m, ['title', 'seasons'])) }),
      '1.2-4': () => ({ state: { movies: M.map(copy).concat([{ _id: gen(1), title: 'Short Film', duration: '12 min', tags: ['indie'] }]) } }),
      '2.1-2': () => ({ state: { movies: M.map(copy).concat([{ _id: gen(1), title: 'Wall-E', year: 2008, genres: ['Animation', 'Family'], rated: 'G' }]) } }),
      '2.1-3': () => {
        const up = MDB.dataset.movieId(18);
        return { state: { comments: C.map(copy).concat([
          { _id: gen(1), name: 'Ana', movie_id: up, text: 'Me encantó' },
          { _id: gen(2), name: 'Luis', movie_id: up, text: 'Muy emotiva' },
        ]) } };
      },
      '2.2-1': () => ({ result: pick(M.find((m) => m.title === 'Coco'), ['title', 'year']) }),
      '2.2-2': () => ({ result: M.filter((m) => m.rated === 'G').map((m) => pick(m, ['title'])) }),
      '2.2-3': () => ({ result: M.filter((m) => rating(m) === 8.5).map((m) => pick(m, ['title'])) }),
      '2.3-1': () => ({ result: M.filter((m) => m.runtime > 160).map((m) => pick(m, ['title', 'runtime'])) }),
      '2.3-2': () => ({ result: M.filter((m) => m.year >= 2000 && m.year <= 2009).map((m) => pick(m, ['title', 'year'])) }),
      '2.3-3': () => ({ result: M.filter((m) => m.rated === 'G' || m.rated === 'PG').map((m) => pick(m, ['title', 'rated'])) }),
      '2.3-5': () => ({ result: M.filter((m) => !m.languages.includes('English')).map((m) => pick(m, ['title', 'languages'])) }),
      '2.4-2': () => ({ result: M.filter((m) => m.genres.join('|') === 'Crime|Drama').map((m) => pick(m, ['title'])) }),
      '2.4-3': () => ({ result: M.filter((m) => (m.reviews || []).some((r) => r.score >= 9 && r.platform === 'mobile')).map((m) => pick(m, ['title'])) }),
      '2.4-5': () => ({ result: M.filter((m) => m.genres.includes('Animation') && m.genres.includes('Comedy')).map((m) => pick(m, ['title'])) }),
      '2.5-1': () => ({ result: M.filter((m) => m.year < 1950 || (rating(m) !== undefined && rating(m) < 5)).map((m) => pick(m, ['title'])) }),
      '2.5-2': () => ({ result: M.filter((m) => (m.genres.includes('Sci-Fi') || m.genres.includes('Fantasy')) && (m.rated === 'PG' || m.rated === 'PG-13')).map((m) => pick(m, ['title'])) }),
      '2.5-5': () => ({ result: M.filter((m) => !(rating(m) !== undefined && rating(m) >= 8)).map((m) => pick(m, ['title'])) }),
      '2.6-2': () => ({ state: { movies: M.map((m) => (m.title === 'Cats' ? { _id: copy(m._id), title: 'Cats', year: 2019, status: 'archived' } : copy(m))) } }),
      '2.7-1': () => ({ state: { movies: M.map((m) => { const x = copy(m); if (m.title === 'Dune') x.imdb.rating = 8.1; return x; }) } }),
      '2.7-2': () => ({ state: { movies: M.map((m) => { const x = copy(m); if (m.year < 1980) x.classic = true; return x; }) } }),
      '2.7-5': () => ({ state: { movies: M.map((m) => { const x = copy(m); if (m.title === 'Up') x.reviews = [{ user: 'ana', score: 8, platform: 'web' }]; return x; }) } }),
      '2.8-1': () => ({ state: { movies: M.map(copy).concat([{ _id: gen(1), title: 'Wall-E', year: 2008, rated: 'G' }]) } }),
      '2.9-1': () => ({ result: { title: 'Coco', num_mflix_comments: M.find((m) => m.title === 'Coco').num_mflix_comments + 1 } }),
      '2.9-5': () => {
        const lowest = M.filter((m) => rating(m) !== undefined).sort((a, b) => rating(a) - rating(b))[0];
        return { result: { title: lowest.title, flagged: true } };
      },
      '2.10-1': () => ({ state: { comments: C.filter((c) => c.email !== 'luis.mendez@example.com').map(copy) } }),
      '2.10-2': () => ({ state: { movies: M.filter((m) => m.title !== 'Cats').map(copy) } }),
      '2.11-1': () => ({ ordered: true, result: M.filter((m) => rating(m) !== undefined).sort((a, b) => rating(b) - rating(a)).slice(0, 3).map((m) => pick(m, ['title', 'imdb.rating'])) }),
      '2.11-2': () => ({ ordered: true, result: M.slice().sort((a, b) => a.runtime - b.runtime).slice(0, 2).map((m) => pick(m, ['title', 'runtime'])) }),
      '2.11-4': () => ({ ordered: true, result: M.map((m) => m.title).sort(byStr).slice(5, 10).map((t) => ({ title: t })) }),
      '2.12-2': () => ({ result: M.filter((m) => m.year === 1972).map((m) => pick(m, ['title', 'imdb.rating'])) }),
      '2.12-3': () => ({ result: M.filter((m) => m.title === 'Coco').map((m) => omit(m, ['reviews', 'cast'])) }),
      '2.12-5': () => ({ result: M.filter((m) => m.title === 'Coco').map((m) => ({ title: m.title, cast: m.cast.slice(0, 2) })) }),
      '2.13-1': () => ({ result: M.filter((m) => m.genres.includes('Sci-Fi')).length }),
      '2.13-2': () => ({ result: C.length }),
      '2.13-4': () => ({ result: [{ total: M.filter((m) => m.rated === 'PG-13').length }] }),
      '2.14-1': () => ({ searchIndexes: { movies: [{ name: 'default', def: { mappings: { dynamic: true } } }] } }),
      '2.14-2': () => ({ searchIndexes: { movies: [{ name: 'titleIndex', def: { mappings: { dynamic: false, fields: { title: { type: 'string' } } } } }] } }),
      '2.15-1': () => ({ result: groupCount(M, (m) => m.type) }),
      '2.15-2': () => {
        const n = M.filter((m) => m.directors.includes('Christopher Nolan'));
        return { result: [{ _id: null, avgRuntime: n.reduce((s, m) => s + m.runtime, 0) / n.length }] };
      },
      '2.15-4': () => ({ ordered: true, result: [1994, 2014].map((y) => ({ _id: y, titles: M.filter((m) => m.year === y).map((m) => m.title) })) }),
      '2.15-5': () => {
        const all = [];
        M.forEach((m) => m.languages.forEach((l) => all.push(l)));
        const rows = groupCount(all, (l) => l).sort((a, b) => b.total - a.total || byStr(a._id, b._id));
        return { ordered: true, result: rows.slice(0, 3) };
      },
      '2.16-1': () => {
        const o = M.find((m) => m.title === 'Oppenheimer');
        return { result: [{ title: o.title, movieComments: C.filter((c) => c.movie_id.equals(o._id)).map(copy) }] };
      },
      '2.16-3': () => ({ result: C.filter((c) => c.name === 'Sofía Ramírez').map((c) => ({ text: c.text, movie: [{ title: titleOf(c.movie_id) }] })) }),
      '2.17-1': () => ({ state: { movies_by_rated: groupCount(M, (m) => m.rated) } }),
      '3.1-1': () => ({ indexes: { movies: idx({ rated: 1 }) } }),
      '3.1-2': () => ({ indexes: { movies: idx({ rated: 1, year: 1 }) } }),
      '3.2-1': () => ({ indexes: { movies: idx({ cast: 1 }) } }),
      '3.2-4': () => ({ indexes: { movies: idx({ genres: 1, year: 1 }) } }),
      '3.3-1': () => ({ indexes: { movies: idx({ year: -1, title: 1 }) } }),
      '3.4-2': () => ({ result: [
        { v: 2, key: { _id: 1 }, name: '_id_' },
        { v: 2, key: { rated: 1 }, name: 'rated_1' },
        { v: 2, key: { year: -1, title: 1 }, name: 'year_-1_title_1' },
      ] }),
      '3.5-3': () => ({ indexes: { movies: idx({ rated: 1 }) } }),
      '3.5-4': () => ({ indexes: { movies: idx({ rated: 1 }) }, hidden: ['rated_1'] }),
      '3.6-3': () => ({ indexes: { movies: idx({ runtime: 1 }) } }),
      '4.1-3': () => ({ result: C.filter((c) => c.movie_id.equals(MDB.dataset.movieId(17))).map((c) => pick(c, ['name', 'text'])) }),
      '5.1-3': () => ({ result: copy(M[0]) }),
      '6.4-3': () => ({ state: { movies: M.map(copy).concat([{ _id: gen(1), title: 'Inside Out', year: 2015 }, { _id: gen(2), title: 'Soul', year: 2020 }]) } }),
      '6.5-3': () => ({ ordered: true, result: M.filter((m) => m.runtime >= 150 && m.rated === 'PG-13').sort((a, b) => b.runtime - a.runtime).slice(0, 3).map((m) => pick(m, ['title', 'runtime'])) }),
      '6.6-3': () => ({ state: { movies: M.map((m) => { const x = copy(m); if (m.rated === 'G') { x.family = true; x.runtime += 5; } return x; }) } }),
      '6.7-3': () => ({ state: { comments: C.filter((c) => c.date >= new Date('2020-01-01T00:00:00Z')).map(copy) } }),
      '6.8-3': () => ({
        result: groupCount(M.filter((m) => m.year >= 2010), (m) => m.rated),
        check: (v) => v.every((x, i) => i === 0 || v[i - 1].total >= x.total) || 'no está ordenado por total descendente',
      }),
    };
  }

  // ------------------------------------------------------------------ runner

  function runTests() {
    const results = [];
    const B = MDB.bson, E = MDB.Engine;
    const test = (name, fn) => {
      try {
        const r = fn();
        if (r === true || r === undefined) results.push({ name, ok: true });
        else results.push({ name, ok: false, message: String(r) });
      } catch (e) {
        results.push({ name, ok: false, message: e && e.message ? e.message : String(e) });
      }
    };
    const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
    const multisetEq = (a, b) => {
      if (a.length !== b.length) return false;
      const used = new Array(b.length).fill(false);
      return a.every((x) => { const j = b.findIndex((y, i) => !used[i] && B.equals(x, y, false)); if (j < 0) return false; used[j] = true; return true; });
    };
    const show = (v) => B.formatInline(v).slice(0, 400);

    const lessons = MDB.lessons;
    const allExercises = [];
    lessons.forEach((l) => (l.exercises || []).forEach((ex) => allExercises.push({ lesson: l, ex })));

    // ---------------- coverage and structure
    test('Cobertura: cada objetivo del temario tiene una lección', () => {
      const covered = new Set();
      lessons.forEach((l) => (l.objectives || []).forEach((o) => covered.add(o)));
      const missing = [];
      MDB.modules.forEach((m) => Object.keys(m.objectives).forEach((o) => { if (!covered.has(o)) missing.push(o); }));
      return missing.length ? `Objetivos sin lección: ${missing.join(', ')}` : true;
    });
    test('Cobertura: cada objetivo tiene preguntas o ejercicios', () => {
      const withEx = new Set();
      lessons.forEach((l) => { if ((l.exercises || []).length) (l.objectives || []).forEach((o) => withEx.add(o)); });
      MDB.questions.forEach((q) => withEx.add(q.objective));
      const missing = [];
      MDB.modules.forEach((m) => Object.keys(m.objectives).forEach((o) => { if (!withEx.has(o)) missing.push(o); }));
      return missing.length ? `Objetivos sin ejercicios: ${missing.join(', ')}` : true;
    });
    test('Identificadores únicos (lecciones, ejercicios, preguntas)', () => {
      const ids = new Set();
      const dup = [];
      lessons.forEach((l) => { if (ids.has('L' + l.id)) dup.push(l.id); ids.add('L' + l.id); });
      allExercises.forEach(({ ex }) => { if (ids.has(ex.id)) dup.push(ex.id); ids.add(ex.id); });
      MDB.questions.forEach((q) => { if (ids.has(q.id)) dup.push(q.id); ids.add(q.id); });
      return dup.length ? `Repetidos: ${dup.join(', ')}` : true;
    });

    for (const l of lessons) {
      test(`Lección ${l.id}: estructura`, () => {
        assert(l.title && l.source && l.content, 'faltan title, source o content');
        assert(MDB.modules.some((m) => m.id === l.module), 'módulo inexistente');
        const nEx = (l.exercises || []).length;
        assert(nEx >= 3 && nEx <= 5, `tiene ${nEx} ejercicios (se esperan 3 a 5)`);
        if (l.module !== 0) {
          const nEg = (l.examples || []).length;
          assert(nEg >= 2 && nEg <= 4, `tiene ${nEg} ejemplos (se esperan 2 a 4)`);
        }
        (l.objectives || []).forEach((o) => assert(MDB.modules.find((m) => m.id === l.module).objectives[o], `objetivo ${o} no pertenece al módulo`));
        const hasComplementText = /Complemento/.test(l.content) || (l.exercises || []).some((e) => /Complemento/.test(e.prompt));
        if ((l.complements || []).length) assert(hasComplementText, 'declara complementos pero no los marca como "Complemento"');
      });

      (l.examples || []).forEach((eg, i) => {
        test(`Lección ${l.id}: ejemplo ${i + 1}`, () => {
          assert(eg.title && eg.code, 'falta title o code');
          if (!eg.run) { assert(eg.result, 'un ejemplo no ejecutable necesita result'); return; }
          const db = E.createDb();
          let err = null, res = null;
          try { res = E.run(db, eg.code); } catch (e) { err = e; }
          if (eg.expectError) return err ? true : `se esperaba un error y devolvió ${show(res && res.value)}`;
          if (err) return `falla: ${err.message}`;
          return true;
        });
      });
    }

    // ---------------- exercises
    const ORACLES = oracles();
    for (const { lesson, ex } of allExercises) {
      const name = `Ejercicio ${ex.id} (${ex.type})`;
      if (ex.type === 'choice') {
        test(name, () => {
          assert(Array.isArray(ex.options) && ex.options.length >= 3, 'necesita al menos 3 opciones');
          const nOk = ex.options.filter((o) => o.correct).length;
          assert(nOk >= 1, 'no hay opción correcta');
          assert(ex.options.every((o) => o.text && o.why), 'cada opción necesita text y why');
          if (nOk > 1) assert(ex.multi, 'varias correctas pero falta multi: true');
          if (ex.multi) assert(nOk >= 2 && nOk <= 3, `multi con ${nOk} correctas (se esperan 2 o 3)`);
        });
      } else if (ex.type === 'fill') {
        test(name, () => {
          const blanks = (ex.template.match(/___/g) || []).length;
          assert(blanks >= 1, 'la plantilla no tiene huecos ___');
          assert(blanks === ex.answers.length, `${blanks} huecos y ${ex.answers.length} respuestas`);
          assert(ex.answers.every((a) => Array.isArray(a) && a.length), 'cada hueco necesita una lista de respuestas');
          assert(ex.explain, 'falta explain');
        });
      } else if (ex.type === 'query') {
        test(`${name}: el evaluador acepta la solución`, () => {
          const r = E.evaluateExercise(ex, ex.solution);
          if (!r.ok) return `no acepta su propia solución: ${r.error ? r.error.message : r.message}`;
          for (const alt of ex.alternatives || []) {
            const ra = E.evaluateExercise(Object.assign({}, ex, { solution: alt }), alt);
            if (!ra.ok) return `alternativa inválida: ${alt}`;
          }
          return true;
        });
        test(`${name}: el código inicial no es ya la solución`, () => {
          const r = E.evaluateExercise(ex, ex.starter || '');
          return r.ok ? 'el starter ya produce el resultado esperado' : true;
        });
        test(`${name}: el resultado coincide con el oráculo independiente`, () => {
          const oracle = ORACLES[ex.id];
          if (!oracle) return 'falta el oráculo en js/tests.js';
          const o = oracle();
          const db = E.createDb();
          (ex.setup || []).forEach((s) => E.run(db, s));
          db.idCounter = 0;
          const res = E.run(db, ex.solution);
          if (o.result !== undefined) {
            let value = res.value;
            if (res.type === 'cursor' && !Array.isArray(o.result)) {
              assert(value.length === 1, `se esperaba 1 documento y hay ${value.length}`);
              value = value[0];
            }
            const ok = Array.isArray(o.result) && !o.ordered ? multisetEq(value, o.result) : B.equals(value, o.result, false);
            if (!ok) return `motor: ${show(value)} | oráculo: ${show(o.result)}`;
            if (o.check) { const c = o.check(value); if (c !== true) return c; }
          }
          for (const [coll, docs] of Object.entries(o.state || {})) {
            const actual = db.collections[coll] ? db.collections[coll].docs : [];
            if (!multisetEq(actual, docs)) return `estado de ${coll} distinto. Motor: ${show(actual.slice(-3))} | oráculo: ${show(docs.slice(-3))}`;
          }
          for (const [coll, keys] of Object.entries(o.indexes || {})) {
            const actual = db.collections[coll].indexes.map((i) => i.key);
            const okKeys = actual.length === keys.length && keys.every((k) => actual.some((a) => B.equals(a, k, true)));
            if (!okKeys) return `índices: ${show(actual)} | oráculo: ${show(keys)}`;
          }
          for (const name2 of o.hidden || []) {
            const ix = db.collections.movies.indexes.find((i) => i.name === name2);
            if (!ix || !ix.hidden) return `el índice ${name2} no quedó oculto`;
          }
          for (const [coll, list] of Object.entries(o.searchIndexes || {})) {
            const actual = db.collections[coll].searchIndexes.map((i) => ({ name: i.name, def: i.latestDefinition }));
            if (!multisetEq(actual, list)) return `índices de búsqueda: ${show(actual)} | oráculo: ${show(list)}`;
          }
          return true;
        });
      } else if (ex.type === 'practice') {
        test(name, () => {
          assert(ex.prompt && Array.isArray(ex.steps) && ex.steps.length >= 2, 'necesita prompt y al menos 2 pasos');
          assert(ex.solution && ex.expected, 'necesita solution y expected');
          assert(['guide', 'sample', 'none'].includes(ex.load || 'none'), 'load debe ser guide, sample o none');
          if (ex.runCheck) E.run(E.createDb(), ex.solution);
          if (ex.verify) {
            const r = E.run(E.createDb(), ex.verify.command);
            const text = B.format(r.value);
            const missing = ex.verify.includes.filter((s) => !text.includes(s));
            if (missing.length) return `la verificación no contiene: ${missing.join(' | ')}. Salida: ${text.slice(0, 300)}`;
            const missingExpected = (ex.verify.expectedIncludes || ex.verify.includes).filter((s) => !ex.expected.includes(s));
            if (missingExpected.length) return `el resultado esperado no menciona: ${missingExpected.join(' | ')}`;
          }
          return true;
        });
      } else {
        test(name, () => `tipo de ejercicio desconocido: ${ex.type}`);
      }
      void lesson;
    }

    test('Hay ejercicios de los tres tipos (opción múltiple/completar, consulta, práctica)', () => {
      const types = new Set(allExercises.map(({ ex }) => ex.type));
      return ['choice', 'fill', 'query', 'practice'].every((t) => types.has(t)) || `tipos: ${[...types].join(', ')}`;
    });

    // ---------------- question bank
    for (const q of MDB.questions) {
      test(`Pregunta ${q.id}`, () => {
        const mod = MDB.modules.find((m) => m.id === q.module);
        assert(mod && mod.objectives[q.objective], `objetivo ${q.objective} no pertenece al módulo ${q.module}`);
        assert(q.options.length >= 3, 'al menos 3 opciones');
        const nOk = q.options.filter((o) => o.correct).length;
        assert(nOk >= 1, 'sin respuesta correcta');
        assert(q.options.every((o) => o.text && o.why), 'cada opción necesita text y why');
        if (nOk > 1) assert(q.multi, 'varias correctas sin multi');
        if (q.multi) assert(nOk >= 2 && nOk <= 3, 'multi debe tener 2 o 3 correctas');
      });
    }
    test('Banco del simulacro: preguntas suficientes por dominio para un examen de 53', () => {
      const quotas = MDB.examQuotas ? MDB.examQuotas(53) : null;
      if (!quotas) return 'MDB.examQuotas no está definido (lo carga js/exam.js)';
      const pool = MDB.examPool();
      const short = [];
      Object.keys(quotas).forEach((m) => { const n = pool.filter((p) => String(p.module) === String(m)).length; if (n < quotas[m]) short.push(`módulo ${m}: ${n} < ${quotas[m]}`); });
      return short.length ? short.join('; ') : true;
    });

    // ---------------- engine semantics (independent of the lessons)
    const q = (src, setup) => { const db = E.createDb(); (setup || []).forEach((s) => E.run(db, s)); return E.run(db, src).value; };
    const expectError = (src, re) => { try { E.run(E.createDb(), src); } catch (e) { return re.test(e.message) || `mensaje inesperado: ${e.message}`; } return 'no lanzó error'; };
    test('Parser: JSON flexible (claves sin comillas, comillas simples, comas finales, comentarios)', () => {
      const v = MDB.parser.parseValue("{ a: 1, 'b': \"x\", c: [1, 2,], /* c */ d: { e: true }, // end\n }");
      return B.equals(v, { a: 1, b: 'x', c: [1, 2], d: { e: true } }) || show(v);
    });
    test('Parser: ObjectId, ISODate y regex', () => {
      const v = MDB.parser.parseValue("{ id: ObjectId('573a1390f29313caabcd0001'), d: ISODate('2020-01-01'), r: /^Th/i }");
      return (v.id.hex === '573a1390f29313caabcd0001' && v.d.getUTCFullYear() === 2020 && v.r.flags === 'i') || show(v);
    });
    test('Parser: rechaza claves duplicadas', () => expectError("db.movies.find({ $or: [{ a: 1 }], $or: [{ b: 1 }] })", /repetido/));
    test('Arrays: rango sin $elemMatch se cumple con elementos distintos', () => {
      const n = q("db.t.countDocuments({ s: { $gt: 5, $lt: 10 } })", ["db.t.insertMany([{ s: 5 }, { s: 7 }, { s: 10 }, { s: [3, 12] }])"]);
      return n === 2 || `devolvió ${n}`;
    });
    test('$ne y $nin incluyen documentos sin el campo', () => {
      const n = q("db.t.countDocuments({ q: { $ne: 20 } })", ["db.t.insertMany([{ q: 20 }, { q: 15 }, { x: 1 }, { q: null }])"]);
      return n === 3 || `devolvió ${n}`;
    });
    test('Igualdad de subdocumento depende del orden de campos', () => {
      const a = q("db.movies.countDocuments({ imdb: { rating: 9.3, votes: 2900000 } })");
      const b = q("db.movies.countDocuments({ imdb: { votes: 2900000, rating: 9.3 } })");
      return (a === 1 && b === 0) || `${a} / ${b}`;
    });
    test('Proyección: mezclar inclusión y exclusión da error', () => expectError("db.movies.find({}, { title: 1, year: 0 })", /Cannot do exclusion/));
    test('Sort: campos ausentes van primero en orden ascendente', () => {
      const v = q("db.movies.find({}, { title: 1, _id: 0 }).sort({ rated: 1 }).limit(1)");
      return v[0].title === 'Metropolis' || show(v);
    });
    test('Sort se aplica antes que limit aunque se encadene después', () => {
      const v = q("db.movies.find({ year: 1994 }, { title: 1, _id: 0 }).limit(2).sort({ title: 1 })");
      return B.equals(v, [{ title: 'Forrest Gump' }, { title: 'Pulp Fiction' }]) || show(v);
    });
    test('updateOne sin operadores da error', () => expectError("db.movies.updateOne({ title: 'Up' }, { title: 'X' })", /atomic operators/));
    test('Upsert usa las igualdades del filtro', () => {
      const v = q("db.movies.findOne({ title: 'Wall-E' }, { _id: 0 })", ["db.movies.updateOne({ title: 'Wall-E', year: 2008 }, { $set: { rated: 'G' } }, { upsert: true })"]);
      return B.equals(v, { title: 'Wall-E', year: 2008, rated: 'G' }) || show(v);
    });
    test('insertMany ordered se detiene en el primer duplicado', () => {
      const db = E.createDb();
      try { E.run(db, 'db.t.insertMany([{ _id: 1 }, { _id: 1 }, { _id: 2 }])'); } catch (e) { /* expected */ }
      return db.collections.t.docs.length === 1 || `quedaron ${db.collections.t.docs.length}`;
    });
    test('findOneAndUpdate devuelve el documento anterior por defecto', () => {
      const v = q("db.movies.findOneAndUpdate({ title: 'Up' }, { $set: { rated: 'G' } }, { projection: { rated: 1, _id: 0 } })");
      return B.equals(v, { rated: 'PG' }) || show(v);
    });
    test('$lookup sin coincidencias devuelve un array vacío', () => {
      const v = q("db.movies.aggregate([{ $match: { title: 'Up' } }, { $lookup: { from: 'comments', localField: '_id', foreignField: 'movie_id', as: 'c' } }, { $project: { c: 1, _id: 0 } }])");
      return B.equals(v, [{ c: [] }]) || show(v);
    });
    test('$group agrupa los documentos sin el campo en _id: null', () => {
      const v = q("db.movies.aggregate([{ $group: { _id: '$rated', n: { $sum: 1 } } }, { $match: { _id: null } }])");
      return B.equals(v, [{ _id: null, n: 1 }]) || show(v);
    });
    test('$out reemplaza la colección destino y no devuelve documentos', () => {
      const db = E.createDb();
      E.run(db, "db.top.insertMany([{ a: 1 }, { a: 2 }, { a: 3 }])");
      const r = E.run(db, "db.movies.aggregate([{ $match: { year: 1994 } }, { $out: 'top' }])");
      return (r.value.length === 0 && db.collections.top.docs.length === 4) || `${r.value.length} / ${db.collections.top.docs.length}`;
    });
    test('createIndex sobre dos arrays da "cannot index parallel arrays"', () => expectError('db.movies.createIndex({ genres: 1, cast: 1 })', /parallel arrays/));
    test('explain: COLLSCAN sin índice e IXSCAN con índice', () => {
      const a = q("db.movies.find({ rated: 'G' }).explain()").queryPlanner.winningPlan.stage;
      const b = q("db.movies.find({ rated: 'G' }).explain()", ['db.movies.createIndex({ rated: 1 })']).queryPlanner.winningPlan.inputStage.stage;
      return (a === 'COLLSCAN' && b === 'IXSCAN') || `${a} / ${b}`;
    });
    test('$search se declara no soportado', () => {
      try { E.run(E.createDb(), "db.movies.aggregate([{ $search: { text: { query: 'x', path: 'title' } } }])"); } catch (e) { return e instanceof E.UnsupportedError || e.message; }
      return 'no lanzó error';
    });
    test('Operador inexistente: error de MongoDB, no "no soportado"', () => {
      try { E.run(E.createDb(), 'db.movies.find({ year: { $gtt: 1 } })'); } catch (e) { return (!(e instanceof E.UnsupportedError) && /unknown operator/.test(e.message)) || e.message; }
      return 'no lanzó error';
    });

    if (MDB.sync && MDB.sync.merge) {
      const P = (done, extra = {}) => Object.assign({ progress: { done }, cards: {}, exams: [], last: null }, extra);
      test('Sync: la fusión une el progreso local y el de la nube', () => {
        const m = MDB.sync.merge(P({ a: true }, { cards: { q1: true }, exams: [{ date: 1, correct: 1, total: 2 }] }), P({ b: true }, { cards: { q2: true }, exams: [{ date: 2, correct: 2, total: 2 }] }), { lastSyncedAt: 10 });
        return (Object.keys(m.progress.done).sort().join() === 'a,b' && Object.keys(m.cards).length === 2 && m.exams[0].date === 2) || JSON.stringify(m);
      });
      test('Sync: un reinicio en otro dispositivo descarta el progreso local anterior', () => {
        const m = MDB.sync.merge(P({ a: true }), P({}, { resetAt: 20 }), { lastSyncedAt: 10 });
        return Object.keys(m.progress.done).length === 0 || JSON.stringify(m);
      });
      test('Sync: un dispositivo que nunca sincronizó conserva su progreso', () => {
        const m = MDB.sync.merge(P({ a: true }), P({}, { resetAt: 20 }), {});
        return m.progress.done.a === true || JSON.stringify(m);
      });
    }

    const failed = results.filter((r) => !r.ok);
    return { total: results.length, passed: results.length - failed.length, failed: failed.length, results };
  }

  MDB.runTests = runTests;
  MDB.SCRIPT_FILES = SCRIPT_FILES;

  // ------------------------------------------------------------------ Node entry point
  if (typeof module !== 'undefined' && typeof require !== 'undefined' && require.main === module) {
    const path = require('path');
    const fs = require('fs');
    const base = path.join(__dirname, '..');
    SCRIPT_FILES.forEach((f) => require(path.join(base, f)));
    require(path.join(base, 'js/exam.js'));
    require(path.join(base, 'js/sync.js'));
    const report = runTests();

    // Node-only checks: index.html loads every script, and the mongosh load script is in sync.
    const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
    const extra = [];
    SCRIPT_FILES.concat(['js/exam.js', 'js/app.js', 'js/tests.js', 'js/firebase-config.js', 'js/sync.js', 'js/icons.js']).forEach((f) => {
      extra.push({ name: `index.html carga ${f}`, ok: html.includes(`src="${f}"`) });
    });
    const loader = path.join(base, 'data', 'mongosh-load.js');
    extra.push({ name: 'data/mongosh-load.js está sincronizado con el dataset', ok: fs.existsSync(loader) && fs.readFileSync(loader, 'utf8') === MDB.Engine.toMongoshScript() });
    extra.forEach((r) => { report.results.push(r); report.total++; if (r.ok) report.passed++; else report.failed++; });

    report.results.filter((r) => !r.ok).forEach((r) => console.log('✗', r.name, '—', r.message || ''));
    console.log(`\n${report.passed}/${report.total} pruebas correctas, ${report.failed} fallidas.`);
    process.exit(report.failed ? 1 : 0);
  }
})(typeof window !== 'undefined' ? window : globalThis);
