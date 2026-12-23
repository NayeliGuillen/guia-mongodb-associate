/*
 * engine.js — In-memory MongoDB simulator used by the guide's exercises and console.
 * Covers query operators, projection, sort/skip/limit, CRUD writes, upserts,
 * findAndModify, indexes (with a simplified explain) and the aggregation stages of the exam.
 * It is a learning tool: it follows MongoDB semantics for the syllabus, not every edge case.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};
  const B = MDB.bson;
  const { ObjectId, isPlainObject, isDate, isObjectId, isRegExp, compare, equals, clone } = B;

  // ---------------------------------------------------------------- errors

  /** An error MongoDB itself would raise (the user's command is wrong). */
  class MongoError extends Error {
    constructor(message) { super(message); this.name = 'MongoServerError'; }
  }
  /** A real MongoDB feature that this simulator does not implement. */
  class UnsupportedError extends Error {
    constructor(message) { super(message); this.name = 'UnsupportedError'; }
  }

  const KNOWN_UNSUPPORTED = new Set([
    '$text', '$where', '$geoWithin', '$geoIntersects', '$near', '$nearSphere', '$mod', '$jsonSchema',
    '$bitsAllSet', '$bitsAnySet', '$bitsAllClear', '$bitsAnyClear', '$comment', '$search', '$searchMeta',
    '$vectorSearch', '$bucket', '$bucketAuto', '$graphLookup', '$merge', '$sample', '$geoNear', '$densify',
    '$fill', '$setWindowFields', '$unionWith', '$redact', '$indexStats', '$collStats', '$changeStream',
    '$reduce', '$let', '$setUnion', '$setIntersection', '$setDifference', '$objectToArray', '$arrayToObject',
    '$mergeObjects', '$regexMatch', '$regexFind', '$dateAdd', '$dateDiff', '$function', '$accumulator',
    '$stdDevPop', '$stdDevSamp', '$top', '$bottom', '$topN', '$bottomN', '$firstN', '$lastN', '$maxN', '$minN',
    '$bit', '$meta', '$documents', '$planCacheStats', '$listSessions', '$zip', '$range', '$indexOfArray',
  ]);

  const SEARCH_STAGES = new Set(['$search', '$searchMeta', '$vectorSearch']);

  function unknown(op, kind) {
    if (SEARCH_STAGES.has(op)) {
      throw new UnsupportedError(`${op} usa Atlas Search, que solo se ejecuta en un cluster de Atlas. El evaluador de esta guía no lo simula.`);
    }
    if (KNOWN_UNSUPPORTED.has(op)) {
      throw new UnsupportedError(`${op} existe en MongoDB, pero el evaluador de esta guía no lo soporta.`);
    }
    const messages = {
      query: `unknown operator: ${op}`,
      top: `unknown top level operator: ${op}`,
      expr: `Unrecognized expression '${op}'`,
      stage: `Unrecognized pipeline stage name: '${op}'`,
      acc: `unknown group operator '${op}'`,
      update: `Unknown modifier: ${op}`,
    };
    throw new MongoError(messages[kind] || `unknown operator: ${op}`);
  }

  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const typeName = (v) => {
    if (v === undefined) return 'missing';
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    if (isObjectId(v)) return 'objectId';
    if (isDate(v)) return 'date';
    if (isRegExp(v)) return 'regex';
    if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'double';
    if (typeof v === 'boolean') return 'bool';
    if (typeof v === 'string') return 'string';
    return 'object';
  };

  // ---------------------------------------------------------------- paths

  /** Collects the values reachable by a dotted path, traversing arrays like MongoDB queries do. */
  function collect(value, parts, i, out) {
    if (i === parts.length) { out.push(value); return; }
    const key = parts[i];
    if (Array.isArray(value)) {
      if (/^\d+$/.test(key) && Number(key) < value.length) collect(value[Number(key)], parts, i + 1, out);
      for (const el of value) if (isPlainObject(el)) collect(el, parts, i, out);
      return;
    }
    if (isPlainObject(value)) {
      if (hasOwn(value, key)) collect(value[key], parts, i + 1, out);
      else out.push(undefined);
      return;
    }
    out.push(undefined);
  }

  function queryValues(doc, path) {
    const out = [];
    collect(doc, path.split('.'), 0, out);
    return out.length ? out : [undefined];
  }

  /** Reads a dotted path without array fan-out (used by updates and $unwind). */
  function getPath(doc, path) {
    let cur = doc;
    for (const part of path.split('.')) {
      if (Array.isArray(cur) && /^\d+$/.test(part)) cur = cur[Number(part)];
      else if (isPlainObject(cur)) cur = cur[part];
      else return undefined;
      if (cur === undefined) return undefined;
    }
    return cur;
  }

  function checkPositional(path) {
    if (path.split('.').some((p) => p === '$' || /^\$\[.*\]$/.test(p))) {
      throw new UnsupportedError(`Los operadores posicionales ($, $[], $[id]) de "${path}" no están soportados por el evaluador.`);
    }
  }

  function setPath(doc, path, value) {
    checkPositional(path);
    const parts = path.split('.');
    let cur = doc;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      let next;
      if (Array.isArray(cur) && /^\d+$/.test(p)) next = cur[Number(p)];
      else next = cur[p];
      if (next === undefined || next === null) {
        next = {};
        if (Array.isArray(cur) && /^\d+$/.test(p)) {
          while (cur.length < Number(p)) cur.push(null);
          cur[Number(p)] = next;
        } else cur[p] = next;
      } else if (typeof next !== 'object' || isDate(next) || isObjectId(next)) {
        throw new MongoError(`Cannot create field '${parts[i + 1]}' in element {${p}: ${B.formatInline(next)}}`);
      }
      cur = next;
    }
    const last = parts[parts.length - 1];
    if (Array.isArray(cur) && /^\d+$/.test(last)) {
      while (cur.length < Number(last)) cur.push(null);
      cur[Number(last)] = value;
    } else if (Array.isArray(cur)) {
      throw new MongoError(`Cannot create field '${last}' in element {${parts[parts.length - 2]}: [...]}`);
    } else cur[last] = value;
  }

  function unsetPath(doc, path) {
    checkPositional(path);
    const parts = path.split('.');
    let cur = doc;
    for (let i = 0; i < parts.length - 1; i++) {
      cur = Array.isArray(cur) && /^\d+$/.test(parts[i]) ? cur[Number(parts[i])] : (isPlainObject(cur) ? cur[parts[i]] : undefined);
      if (cur === undefined || cur === null || typeof cur !== 'object') return false;
    }
    const last = parts[parts.length - 1];
    if (Array.isArray(cur) && /^\d+$/.test(last)) {
      if (Number(last) < cur.length) { cur[Number(last)] = null; return true; }
      return false;
    }
    if (isPlainObject(cur) && hasOwn(cur, last)) { delete cur[last]; return true; }
    return false;
  }

  /** Removes a path from a document, traversing arrays of sub-documents (projection exclusion). */
  function removeDeep(doc, parts) {
    if (Array.isArray(doc)) { doc.forEach((el) => removeDeep(el, parts)); return; }
    if (!isPlainObject(doc)) return;
    if (parts.length === 1) { delete doc[parts[0]]; return; }
    if (hasOwn(doc, parts[0])) removeDeep(doc[parts[0]], parts.slice(1));
  }

  // ---------------------------------------------------------------- query matching

  const isOperatorObject = (v) => isPlainObject(v) && Object.keys(v).length > 0 && Object.keys(v)[0][0] === '$';

  function matches(doc, query, vars) {
    if (!isPlainObject(query)) throw new MongoError('El filtro debe ser un documento, por ejemplo { year: 1994 }');
    for (const key of Object.keys(query)) {
      const cond = query[key];
      if (key[0] === '$') {
        if (!matchTop(doc, key, cond, vars)) return false;
      } else if (!matchField(doc, key, cond, vars)) return false;
    }
    return true;
  }

  function matchTop(doc, op, cond, vars) {
    switch (op) {
      case '$and': case '$or': case '$nor': {
        if (!Array.isArray(cond) || !cond.length) throw new MongoError(`${op} argument must be a non-empty array`);
        if (op === '$and') return cond.every((q) => matches(doc, q, vars));
        if (op === '$or') return cond.some((q) => matches(doc, q, vars));
        return !cond.some((q) => matches(doc, q, vars));
      }
      case '$expr': return truthy(evalExpr(cond, doc, vars));
      default: return unknown(op, 'top');
    }
  }

  function matchField(doc, path, cond, vars) {
    const values = queryValues(doc, path);
    if (isOperatorObject(cond)) return matchOperators(values, cond, vars);
    if (isRegExp(cond)) return regexMatch(values, cond);
    return eqMatch(values, cond);
  }

  function matchOperators(values, cond, vars) {
    for (const op of Object.keys(cond)) {
      if (op[0] !== '$') throw new MongoError(`unknown operator: ${op}`);
      if (op === '$options') {
        if (!hasOwn(cond, '$regex')) throw new MongoError('$options needs a $regex');
        continue;
      }
      if (!matchOp(values, op, cond[op], cond, vars)) return false;
    }
    return true;
  }

  function eqMatch(values, t) {
    for (const v of values) {
      if (t === null && (v === undefined || v === null)) return true;
      if (v === undefined) continue;
      if (equals(v, t)) return true;
      if (Array.isArray(v) && v.some((el) => equals(el, t))) return true;
    }
    return false;
  }

  function regexMatch(values, re) {
    const test = (s) => typeof s === 'string' && new RegExp(re.source, re.flags.replace('g', '')).test(s);
    return values.some((v) => test(v) || (Array.isArray(v) && v.some(test)));
  }

  function cmpMatch(values, t, pred) {
    for (const v of values) {
      const cands = Array.isArray(v) ? [v, ...v] : [v];
      for (const c0 of cands) {
        const c = c0 === undefined ? null : c0;
        if (B.typeRank(c) !== B.typeRank(t)) continue;
        if (pred(compare(c, t))) return true;
      }
    }
    return false;
  }

  function inMatch(values, list) {
    if (!Array.isArray(list)) throw new MongoError('$in needs an array');
    return list.some((x) => (isRegExp(x) ? regexMatch(values, x) : eqMatch(values, x)));
  }

  const TYPE_ALIASES = {
    1: 'double', 2: 'string', 3: 'object', 4: 'array', 7: 'objectId', 8: 'bool', 9: 'date', 10: 'null', 11: 'regex', 16: 'int', 18: 'long', 19: 'decimal',
  };
  function typeMatches(v, t) {
    const name = typeof t === 'number' ? TYPE_ALIASES[t] : t;
    const actual = typeName(v);
    if (name === 'number') return typeof v === 'number';
    if (name === 'double') return typeof v === 'number';
    if (name === 'int' || name === 'long') return actual === 'int';
    if (name === 'decimal') return typeof v === 'number';
    return actual === name;
  }

  function elemMatchOne(el, spec, vars) {
    const keys = Object.keys(spec);
    const docQuery = keys.some((k) => k[0] !== '$' || k === '$and' || k === '$or' || k === '$nor' || k === '$expr');
    if (docQuery) return isPlainObject(el) && matches(el, spec, vars);
    return matchOperators([el], spec, vars);
  }

  function matchOp(values, op, t, cond, vars) {
    switch (op) {
      case '$eq': return eqMatch(values, t);
      case '$ne': return !eqMatch(values, t);
      case '$gt': return cmpMatch(values, t, (c) => c > 0);
      case '$gte': return cmpMatch(values, t, (c) => c >= 0);
      case '$lt': return cmpMatch(values, t, (c) => c < 0);
      case '$lte': return cmpMatch(values, t, (c) => c <= 0);
      case '$in': return inMatch(values, t);
      case '$nin': return !inMatch(values, t);
      case '$exists': return values.some((v) => v !== undefined) === truthy(t);
      case '$type': {
        const list = Array.isArray(t) ? t : [t];
        return values.some((v) => list.some((x) => typeMatches(v, x) || (Array.isArray(v) && v.some((el) => typeMatches(el, x)))));
      }
      case '$size':
        if (typeof t !== 'number') throw new MongoError('$size needs a number');
        return values.some((v) => Array.isArray(v) && v.length === t);
      case '$all':
        if (!Array.isArray(t)) throw new MongoError('$all needs an array');
        if (!t.length) return false;
        return t.every((x) => (isPlainObject(x) && hasOwn(x, '$elemMatch')
          ? matchOp(values, '$elemMatch', x.$elemMatch, x, vars)
          : eqMatch(values, x)));
      case '$elemMatch':
        if (!isPlainObject(t)) throw new MongoError('$elemMatch needs an Object');
        return values.some((v) => Array.isArray(v) && v.some((el) => elemMatchOne(el, t, vars)));
      case '$regex': {
        const re = isRegExp(t) ? t : new RegExp(String(t), cond.$options || '');
        return regexMatch(values, cond.$options && isRegExp(t) ? new RegExp(t.source, cond.$options) : re);
      }
      case '$not':
        if (isRegExp(t)) return !regexMatch(values, t);
        if (!isOperatorObject(t)) throw new MongoError('$not needs a regex or a document');
        return !matchOperators(values, t, vars);
      default: return unknown(op, 'query');
    }
  }

  // ---------------------------------------------------------------- expressions

  const truthy = (v) => !(v === false || v === null || v === undefined || v === 0);

  function fieldPathValue(v, parts, i = 0) {
    if (i === parts.length) return v;
    if (Array.isArray(v)) {
      const out = [];
      for (const el of v) {
        if (isPlainObject(el) || Array.isArray(el)) {
          const r = fieldPathValue(el, parts, i);
          if (r !== undefined) out.push(r);
        }
      }
      return out;
    }
    if (!isPlainObject(v)) return undefined;
    return fieldPathValue(v[parts[i]], parts, i + 1);
  }

  function evalExpr(expr, doc, vars = {}) {
    if (typeof expr === 'string') {
      if (expr.startsWith('$$')) {
        const [name, ...rest] = expr.slice(2).split('.');
        let base;
        if (name === 'ROOT' || name === 'CURRENT') base = doc;
        else if (vars && hasOwn(vars, name)) base = vars[name];
        else throw new MongoError(`Use of undefined variable: ${name}`);
        return rest.length ? fieldPathValue(base, rest) : base;
      }
      if (expr.startsWith('$')) {
        if (expr.length === 1) throw new MongoError("'$' by itself is not a valid FieldPath");
        return fieldPathValue(doc, expr.slice(1).split('.'));
      }
      return expr;
    }
    if (Array.isArray(expr)) return expr.map((e) => evalExpr(e, doc, vars));
    if (isPlainObject(expr)) {
      const keys = Object.keys(expr);
      if (keys.length === 1 && keys[0][0] === '$') return evalOperator(keys[0], expr[keys[0]], doc, vars);
      const bad = keys.find((k) => k[0] === '$');
      if (bad) throw new MongoError(`Expression objects with more than one field cannot use an operator: ${bad}`);
      const out = {};
      for (const k of keys) {
        const v = evalExpr(expr[k], doc, vars);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    return expr;
  }

  function roundHalfEven(x, place) {
    const f = Math.pow(10, place);
    const n = x * f;
    const r = Math.round(n);
    const diff = Math.abs(n % 1);
    const val = Math.abs(diff - 0.5) < 1e-9 ? (Math.floor(n) % 2 === 0 ? Math.floor(n) : Math.ceil(n)) : r;
    return val / f;
  }

  const isNullish = (v) => v === null || v === undefined;

  function numericArgs(op, vals) {
    for (const v of vals) {
      if (!isNullish(v) && typeof v !== 'number' && !isDate(v)) {
        throw new MongoError(`${op} only supports numeric types, not ${typeName(v)}`);
      }
    }
  }

  function evalOperator(op, arg, doc, vars) {
    const list = () => (Array.isArray(arg) ? arg : [arg]).map((a) => evalExpr(a, doc, vars));
    const two = () => {
      const a = list();
      if (a.length !== 2) throw new MongoError(`Expression ${op} takes exactly 2 arguments. ${a.length} were passed in.`);
      return a;
    };
    switch (op) {
      case '$literal': return arg;
      case '$add': {
        const a = list(); numericArgs(op, a);
        if (a.some(isNullish)) return null;
        const date = a.find(isDate);
        const sum = a.reduce((s, v) => s + (isDate(v) ? v.getTime() : v), 0);
        return date ? new Date(sum) : sum;
      }
      case '$subtract': {
        const [x, y] = two();
        if (isNullish(x) || isNullish(y)) return null;
        if (isDate(x) && isDate(y)) return x.getTime() - y.getTime();
        if (isDate(x)) return new Date(x.getTime() - y);
        numericArgs(op, [x, y]); return x - y;
      }
      case '$multiply': {
        const a = list(); numericArgs(op, a);
        return a.some(isNullish) ? null : a.reduce((s, v) => s * v, 1);
      }
      case '$divide': {
        const [x, y] = two(); numericArgs(op, [x, y]);
        if (isNullish(x) || isNullish(y)) return null;
        if (y === 0) throw new MongoError("can't $divide by zero");
        return x / y;
      }
      case '$mod': { const [x, y] = two(); return isNullish(x) || isNullish(y) ? null : x % y; }
      case '$round': case '$trunc': {
        const [x, place = 0] = list();
        if (isNullish(x)) return null;
        numericArgs(op, [x]);
        if (op === '$trunc') { const f = Math.pow(10, place); return Math.trunc(x * f) / f; }
        return roundHalfEven(x, place);
      }
      case '$abs': case '$ceil': case '$floor': case '$sqrt': {
        const [x] = list();
        if (isNullish(x)) return null;
        numericArgs(op, [x]);
        return Math[op.slice(1)](x);
      }
      case '$pow': { const [x, y] = two(); return isNullish(x) || isNullish(y) ? null : Math.pow(x, y); }
      case '$concat': {
        const a = list();
        if (a.some(isNullish)) return null;
        const bad = a.find((v) => typeof v !== 'string');
        if (bad !== undefined) throw new MongoError(`$concat only supports strings, not ${typeName(bad)}`);
        return a.join('');
      }
      case '$toUpper': case '$toLower': {
        const [s] = list();
        if (isNullish(s)) return '';
        const str = String(s);
        return op === '$toUpper' ? str.toUpperCase() : str.toLowerCase();
      }
      case '$trim': {
        const v = evalExpr(arg.input, doc, vars);
        return isNullish(v) ? null : String(v).trim();
      }
      case '$substrCP': case '$substr': {
        const [s, start, len] = list();
        return isNullish(s) ? '' : String(s).substr(start, len);
      }
      case '$strLenCP': {
        const [s] = list();
        if (typeof s !== 'string') throw new MongoError(`$strLenCP requires a string argument, found: ${typeName(s)}`);
        return Array.from(s).length;
      }
      case '$split': {
        const [s, d] = two();
        return isNullish(s) ? null : String(s).split(d);
      }
      case '$size': {
        const [a] = list();
        if (!Array.isArray(a)) throw new MongoError(`The argument to $size must be an array. Type of argument: ${typeName(a)}`);
        return a.length;
      }
      case '$arrayElemAt': {
        const [a, i] = two();
        if (isNullish(a)) return null;
        if (!Array.isArray(a)) throw new MongoError("$arrayElemAt's first argument must be an array");
        return i < 0 ? a[a.length + i] : a[i];
      }
      case '$first': case '$last': {
        const [a] = list();
        if (isNullish(a)) return null;
        if (!Array.isArray(a)) throw new MongoError(`${op}'s argument must be an array, but is ${typeName(a)}`);
        return op === '$first' ? a[0] : a[a.length - 1];
      }
      case '$slice': {
        const a = list();
        const arr = a[0];
        if (isNullish(arr)) return null;
        if (a.length === 2) return a[1] >= 0 ? arr.slice(0, a[1]) : arr.slice(a[1]);
        const pos = a[1] < 0 ? Math.max(arr.length + a[1], 0) : a[1];
        return arr.slice(pos, pos + a[2]);
      }
      case '$concatArrays': {
        const a = list();
        if (a.some(isNullish)) return null;
        return [].concat(...a);
      }
      case '$reverseArray': { const [a] = list(); return isNullish(a) ? null : a.slice().reverse(); }
      case '$in': {
        const [x, a] = two();
        if (!Array.isArray(a)) throw new MongoError(`$in requires an array as a second argument, found: ${typeName(a)}`);
        return a.some((v) => equals(v, x));
      }
      case '$isArray': { const [a] = list(); return Array.isArray(a); }
      case '$filter': case '$map': {
        const input = evalExpr(arg.input, doc, vars);
        if (isNullish(input)) return null;
        if (!Array.isArray(input)) throw new MongoError(`input to ${op} must be an array not ${typeName(input)}`);
        const as = arg.as || 'this';
        const out = [];
        for (const el of input) {
          const v2 = Object.assign({}, vars, { [as]: el });
          if (op === '$filter') { if (truthy(evalExpr(arg.cond, doc, v2))) out.push(el); }
          else out.push(evalExpr(arg.in, doc, v2));
        }
        return op === '$filter' && arg.limit ? out.slice(0, arg.limit) : out;
      }
      case '$ifNull': {
        const a = list();
        for (let i = 0; i < a.length - 1; i++) if (!isNullish(a[i])) return a[i];
        return a[a.length - 1];
      }
      case '$cond': {
        let c, t, e;
        if (Array.isArray(arg)) [c, t, e] = arg;
        else ({ if: c, then: t, else: e } = arg);
        return truthy(evalExpr(c, doc, vars)) ? evalExpr(t, doc, vars) : evalExpr(e, doc, vars);
      }
      case '$switch': {
        for (const br of arg.branches || []) if (truthy(evalExpr(br.case, doc, vars))) return evalExpr(br.then, doc, vars);
        if (hasOwn(arg, 'default')) return evalExpr(arg.default, doc, vars);
        throw new MongoError('$switch could not find a matching branch for an input, and no default was specified.');
      }
      case '$eq': case '$ne': case '$gt': case '$gte': case '$lt': case '$lte': case '$cmp': {
        const [x, y] = two();
        const c = compare(x === undefined ? null : x, y === undefined ? null : y);
        return { $eq: c === 0, $ne: c !== 0, $gt: c > 0, $gte: c >= 0, $lt: c < 0, $lte: c <= 0, $cmp: c }[op];
      }
      case '$and': return list().every(truthy);
      case '$or': return list().some(truthy);
      case '$not': return !truthy(list()[0]);
      case '$sum': case '$avg': case '$min': case '$max': {
        let a = list();
        if (a.length === 1 && Array.isArray(a[0])) a = a[0];
        return accumulateValues(op, a);
      }
      case '$year': case '$month': case '$dayOfMonth': case '$hour': case '$minute': case '$second': case '$dayOfWeek': {
        const [d0] = list();
        const d = isPlainObject(arg) && arg.date ? evalExpr(arg.date, doc, vars) : d0;
        if (isNullish(d)) return null;
        if (!isDate(d)) throw new MongoError(`can't convert from BSON type ${typeName(d)} to Date`);
        return {
          $year: d.getUTCFullYear(), $month: d.getUTCMonth() + 1, $dayOfMonth: d.getUTCDate(), $hour: d.getUTCHours(),
          $minute: d.getUTCMinutes(), $second: d.getUTCSeconds(), $dayOfWeek: d.getUTCDay() + 1,
        }[op];
      }
      case '$dateToString': {
        const d = evalExpr(arg.date, doc, vars);
        if (isNullish(d)) return null;
        const p = (n, w = 2) => String(n).padStart(w, '0');
        return String(arg.format || '%Y-%m-%dT%H:%M:%S.%LZ')
          .replace('%Y', d.getUTCFullYear()).replace('%m', p(d.getUTCMonth() + 1)).replace('%d', p(d.getUTCDate()))
          .replace('%H', p(d.getUTCHours())).replace('%M', p(d.getUTCMinutes())).replace('%S', p(d.getUTCSeconds()))
          .replace('%L', p(d.getUTCMilliseconds(), 3));
      }
      case '$toString': {
        const [v] = list();
        if (isNullish(v)) return null;
        if (isDate(v)) return v.toISOString();
        return String(v);
      }
      case '$toInt': case '$toLong': { const [v] = list(); return isNullish(v) ? null : Math.trunc(Number(v)); }
      case '$toDouble': case '$toDecimal': { const [v] = list(); return isNullish(v) ? null : Number(v); }
      case '$toDate': { const [v] = list(); return isNullish(v) ? null : new Date(v); }
      case '$type': { const [v] = list(); return typeName(v); }
      default: return unknown(op, 'expr');
    }
  }

  function accumulateValues(op, values) {
    if (op === '$sum') return values.reduce((s, v) => (typeof v === 'number' ? s + v : s), 0);
    if (op === '$avg') {
      const nums = values.filter((v) => typeof v === 'number');
      return nums.length ? nums.reduce((s, v) => s + v, 0) / nums.length : null;
    }
    const vals = values.filter((v) => !isNullish(v));
    if (!vals.length) return null;
    return vals.reduce((best, v) => (op === '$min' ? (compare(v, best) < 0 ? v : best) : (compare(v, best) > 0 ? v : best)));
  }

  // ---------------------------------------------------------------- projection

  function projKind(v) {
    if (v === 0 || v === false) return 'exc';
    if (v === 1 || v === true || typeof v === 'number') return 'inc';
    if (isPlainObject(v) && hasOwn(v, '$slice') && Object.keys(v).length === 1) return 'slice';
    if (isPlainObject(v) && hasOwn(v, '$elemMatch') && Object.keys(v).length === 1) return 'elemMatch';
    return 'expr';
  }

  function pick(src, tree) {
    if (Array.isArray(src)) {
      return src.filter((e) => isPlainObject(e) || Array.isArray(e)).map((e) => pick(e, tree));
    }
    if (!isPlainObject(src)) return undefined;
    const out = {};
    for (const k of Object.keys(src)) {
      if (!hasOwn(tree, k)) continue;
      const t = tree[k];
      if (t === true) out[k] = clone(src[k]);
      else {
        const sub = pick(src[k], t);
        if (sub !== undefined) out[k] = sub;
      }
    }
    return out;
  }

  function applyProjection(doc, proj, vars) {
    if (proj === undefined || proj === null) return clone(doc);
    if (!isPlainObject(proj)) throw new MongoError('La proyección debe ser un documento, por ejemplo { title: 1, _id: 0 }');
    const keys = Object.keys(proj);
    if (!keys.length) return clone(doc);
    let mode = null;
    for (const k of keys) {
      const kind = projKind(proj[k]);
      if (k === '_id' && (kind === 'inc' || kind === 'exc')) continue;
      if (kind === 'exc') {
        if (mode === 'include') throw new MongoError(`Cannot do exclusion on field ${k} in inclusion projection`);
        mode = 'exclude';
      } else if (kind === 'inc' || kind === 'expr') {
        if (mode === 'exclude') throw new MongoError(`Cannot do inclusion on field ${k} in exclusion projection`);
        mode = 'include';
      }
    }
    for (const a of keys) {
      for (const b of keys) {
        if (a !== b && b.startsWith(a + '.')) throw new MongoError(`Path collision at ${b}`);
      }
    }
    if (mode === null) {
      const onlyIdInclude = keys.length === 1 && keys[0] === '_id' && projKind(proj._id) === 'inc';
      mode = onlyIdInclude ? 'include' : 'exclude';
    }
    let out;
    if (mode === 'exclude') {
      out = clone(doc);
      for (const k of keys) if (projKind(proj[k]) === 'exc') removeDeep(out, k.split('.'));
    } else {
      const tree = {};
      const addPath = (path) => {
        const parts = path.split('.');
        let node = tree;
        parts.forEach((p, i) => {
          if (i === parts.length - 1) node[p] = true;
          else { if (node[p] === true) return; node[p] = node[p] || {}; node = node[p]; }
        });
      };
      if (!hasOwn(proj, '_id') || projKind(proj._id) === 'inc') addPath('_id');
      for (const k of keys) {
        const kind = projKind(proj[k]);
        if (k !== '_id' && (kind === 'inc' || kind === 'slice' || kind === 'elemMatch')) addPath(k);
      }
      out = pick(doc, tree);
      for (const k of keys) {
        if (projKind(proj[k]) === 'expr') {
          const v = evalExpr(proj[k], doc, vars);
          if (v !== undefined) setPath(out, k, clone(v));
        }
      }
    }
    for (const k of keys) {
      const kind = projKind(proj[k]);
      if (kind === 'slice') {
        const arr = getPath(out, k);
        if (Array.isArray(arr)) {
          const s = proj[k].$slice;
          let sliced;
          if (Array.isArray(s)) { const pos = s[0] < 0 ? Math.max(arr.length + s[0], 0) : s[0]; sliced = arr.slice(pos, pos + s[1]); }
          else sliced = s >= 0 ? arr.slice(0, s) : arr.slice(s);
          setPath(out, k, sliced);
        }
      } else if (kind === 'elemMatch') {
        const arr = getPath(doc, k);
        const found = Array.isArray(arr) ? arr.find((el) => elemMatchOne(el, proj[k].$elemMatch, vars)) : undefined;
        if (found === undefined) unsetPath(out, k);
        else setPath(out, k, [clone(found)]);
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- sort

  function sortKey(doc, path, dir) {
    let vals = [];
    for (const v of queryValues(doc, path)) {
      if (Array.isArray(v)) vals.push(...v);
      else vals.push(v === undefined ? null : v);
    }
    if (!vals.length) vals = [null];
    return vals.reduce((best, v) => (dir === 1 ? (compare(v, best) < 0 ? v : best) : (compare(v, best) > 0 ? v : best)));
  }

  function sortDocs(docs, spec) {
    if (!isPlainObject(spec) || !Object.keys(spec).length) throw new MongoError('$sort stage must have at least one sort key');
    const keys = Object.keys(spec);
    for (const k of keys) {
      const d = spec[k];
      if (isPlainObject(d) && d.$meta) unknown('$meta', 'expr');
      if (d !== 1 && d !== -1) throw new MongoError('$sort key ordering must be 1 (for ascending) or -1 (for descending)');
    }
    return docs
      .map((d, i) => ({ d, i, k: keys.map((k) => sortKey(d, k, spec[k])) }))
      .sort((a, b) => {
        for (let j = 0; j < keys.length; j++) {
          const c = compare(a.k[j], b.k[j]) * spec[keys[j]];
          if (c) return c;
        }
        return a.i - b.i;
      })
      .map((x) => x.d);
  }

  // ---------------------------------------------------------------- aggregation

  function runPipeline(db, docs, pipeline, vars = {}, ctx = {}) {
    if (!Array.isArray(pipeline)) throw new MongoError('aggregate() espera un array de etapas: db.movies.aggregate([ { $match: {...} } ])');
    let cur = docs.map(clone);
    pipeline.forEach((stage, idx) => {
      if (!isPlainObject(stage) || Object.keys(stage).length !== 1) {
        throw new MongoError('A pipeline stage specification object must contain exactly one field.');
      }
      const name = Object.keys(stage)[0];
      const spec = stage[name];
      if ((name === '$out' || name === '$merge') && idx !== pipeline.length - 1) {
        throw new MongoError(`${name} can only be the final stage in the pipeline`);
      }
      cur = runStage(db, cur, name, spec, vars, ctx);
    });
    return cur;
  }

  function runStage(db, docs, name, spec, vars, ctx) {
    switch (name) {
      case '$match':
        return docs.filter((d) => matches(d, spec, vars));
      case '$project':
        if (!isPlainObject(spec) || !Object.keys(spec).length) throw new MongoError('$project requires at least one output field');
        return docs.map((d) => applyProjection(d, spec, vars));
      case '$addFields': case '$set':
        if (!isPlainObject(spec)) throw new MongoError(`${name} specification stage must be an object`);
        return docs.map((d) => {
          const out = clone(d);
          for (const k of Object.keys(spec)) {
            const v = evalExpr(spec[k], d, vars);
            if (v === undefined) unsetPath(out, k); else setPath(out, k, clone(v));
          }
          return out;
        });
      case '$unset': {
        const fields = Array.isArray(spec) ? spec : [spec];
        return docs.map((d) => { const out = clone(d); fields.forEach((f) => removeDeep(out, String(f).split('.'))); return out; });
      }
      case '$sort': return sortDocs(docs, spec);
      case '$limit':
        if (!Number.isInteger(spec) || spec <= 0) throw new MongoError('the limit must be positive');
        return docs.slice(0, spec);
      case '$skip':
        if (!Number.isInteger(spec) || spec < 0) throw new MongoError('invalid argument to $skip stage: Expected a non-negative number');
        return docs.slice(spec);
      case '$count':
        if (typeof spec !== 'string' || !spec || spec[0] === '$' || spec.includes('.')) {
          throw new MongoError('the count field must be a non-empty string that does not start with $ or contain a "."');
        }
        return docs.length ? [{ [spec]: docs.length }] : [];
      case '$group': return stageGroup(docs, spec, vars);
      case '$sortByCount': {
        const grouped = stageGroup(docs, { _id: spec, count: { $sum: 1 } }, vars);
        return sortDocs(grouped, { count: -1 });
      }
      case '$unwind': return stageUnwind(docs, spec);
      case '$lookup': return stageLookup(db, docs, spec, vars, ctx);
      case '$replaceRoot': case '$replaceWith': {
        const expr = name === '$replaceRoot' ? spec.newRoot : spec;
        return docs.map((d) => {
          const v = evalExpr(expr, d, vars);
          if (!isPlainObject(v)) throw new MongoError(`'newRoot' expression must evaluate to an object, but resulting value was: ${B.formatInline(v)}`);
          return clone(v);
        });
      }
      case '$facet': {
        const out = {};
        for (const k of Object.keys(spec)) out[k] = runPipeline(db, docs, spec[k], vars, ctx);
        return [out];
      }
      case '$out': {
        const target = typeof spec === 'string' ? spec : (spec && spec.coll);
        if (!target) throw new MongoError('$out necesita el nombre de la colección destino');
        const c = db.coll(target);
        const stored = docs.map((d) => { const x = clone(d); if (x._id === undefined) return Object.assign({ _id: db.newId() }, x); return x; });
        const seen = new Set();
        for (const d of stored) {
          const key = B.formatInline(d._id);
          if (seen.has(key)) throw new MongoError(`E11000 duplicate key error collection: ${db.name}.${target} index: _id_ dup key: { _id: ${key} }`);
          seen.add(key);
        }
        c.docs = stored;
        ctx.outTarget = target;
        return [];
      }
      default: return unknown(name, 'stage');
    }
  }

  function stageGroup(docs, spec, vars) {
    if (!isPlainObject(spec) || !hasOwn(spec, '_id')) throw new MongoError('a group specification must include an _id');
    const fields = Object.keys(spec).filter((k) => k !== '_id');
    for (const f of fields) {
      const acc = spec[f];
      if (!isPlainObject(acc) || Object.keys(acc).length !== 1 || Object.keys(acc)[0][0] !== '$') {
        throw new MongoError(`The field '${f}' must be an accumulator object`);
      }
      if (f.includes('.')) throw new MongoError(`The field name '${f}' cannot contain '.'`);
    }
    const groups = new Map();
    for (const d of docs) {
      let key = evalExpr(spec._id, d, vars);
      if (key === undefined) key = null;
      const id = B.formatInline(key);
      if (!groups.has(id)) groups.set(id, { key, docs: [] });
      groups.get(id).docs.push(d);
    }
    const out = [];
    for (const g of groups.values()) {
      const row = { _id: clone(g.key) };
      for (const f of fields) {
        const op = Object.keys(spec[f])[0];
        const argExpr = spec[f][op];
        const values = g.docs.map((d) => (op === '$count' ? 1 : evalExpr(argExpr, d, vars)));
        switch (op) {
          case '$sum': row[f] = accumulateValues('$sum', values); break;
          case '$count': row[f] = values.length; break;
          case '$avg': case '$min': case '$max': row[f] = accumulateValues(op, values); break;
          case '$first': row[f] = values.length ? (values[0] === undefined ? null : clone(values[0])) : null; break;
          case '$last': row[f] = values.length ? (values[values.length - 1] === undefined ? null : clone(values[values.length - 1])) : null; break;
          case '$push': row[f] = values.filter((v) => v !== undefined).map(clone); break;
          case '$addToSet': {
            const set = [];
            for (const v of values) if (v !== undefined && !set.some((x) => equals(x, v))) set.push(clone(v));
            row[f] = set;
            break;
          }
          default: unknown(op, 'acc');
        }
      }
      out.push(row);
    }
    return out;
  }

  function stageUnwind(docs, spec) {
    const opts = typeof spec === 'string' ? { path: spec } : spec;
    if (!opts || typeof opts.path !== 'string' || opts.path[0] !== '$') {
      throw new MongoError("$unwind: path must be a string that starts with '$', for example '$genres'");
    }
    const path = opts.path.slice(1);
    const out = [];
    for (const d of docs) {
      const v = getPath(d, path);
      if (Array.isArray(v) && v.length) {
        v.forEach((el, i) => {
          const x = clone(d);
          setPath(x, path, clone(el));
          if (opts.includeArrayIndex) x[opts.includeArrayIndex] = i;
          out.push(x);
        });
      } else if (Array.isArray(v) || v === undefined || v === null) {
        if (opts.preserveNullAndEmptyArrays) {
          const x = clone(d);
          if (Array.isArray(v)) unsetPath(x, path);
          if (opts.includeArrayIndex) x[opts.includeArrayIndex] = null;
          out.push(x);
        }
      } else {
        const x = clone(d);
        if (opts.includeArrayIndex) x[opts.includeArrayIndex] = null;
        out.push(x);
      }
    }
    return out;
  }

  function stageLookup(db, docs, spec, vars, ctx) {
    if (!isPlainObject(spec) || typeof spec.from !== 'string' || typeof spec.as !== 'string') {
      throw new MongoError("$lookup requiere los campos 'from' y 'as'");
    }
    const foreign = db.coll(spec.from, false);
    const foreignDocs = foreign ? foreign.docs : [];
    const usesFields = hasOwn(spec, 'localField') || hasOwn(spec, 'foreignField');
    if (usesFields && (typeof spec.localField !== 'string' || typeof spec.foreignField !== 'string')) {
      throw new MongoError("$lookup necesita 'localField' y 'foreignField' juntos");
    }
    if (!usesFields && !Array.isArray(spec.pipeline)) {
      throw new MongoError("$lookup necesita 'localField' y 'foreignField', o un 'pipeline'");
    }
    return docs.map((d) => {
      let joined = foreignDocs;
      if (usesFields) {
        const locals = [];
        for (const v of queryValues(d, spec.localField)) {
          if (Array.isArray(v)) locals.push(...v); else locals.push(v === undefined ? null : v);
        }
        joined = foreignDocs.filter((f) => locals.some((lv) => eqMatch(queryValues(f, spec.foreignField), lv)));
      }
      if (Array.isArray(spec.pipeline)) {
        const letVars = Object.assign({}, vars);
        for (const k of Object.keys(spec.let || {})) letVars[k] = evalExpr(spec.let[k], d, vars);
        joined = runPipeline(db, joined, spec.pipeline, letVars, ctx);
      }
      const out = clone(d);
      setPath(out, spec.as, joined.map(clone));
      return out;
    });
  }

  // ---------------------------------------------------------------- updates

  function validateUpdateDoc(update, allowPipeline = true) {
    if (Array.isArray(update)) {
      if (!allowPipeline) throw new MongoError('Replacement document must not be an array');
      return 'pipeline';
    }
    if (!isPlainObject(update)) throw new MongoError('El documento de actualización debe ser un objeto');
    const keys = Object.keys(update);
    if (!keys.length) throw new MongoError('Update document requires atomic operators');
    const ops = keys.filter((k) => k[0] === '$');
    if (!ops.length) throw new MongoError('Update document requires atomic operators');
    if (ops.length !== keys.length) throw new MongoError(`Unknown modifier: ${keys.find((k) => k[0] !== '$')}. Expected a valid update modifier or pipeline-style update`);
    return 'operators';
  }

  function validateReplacement(doc) {
    if (!isPlainObject(doc)) throw new MongoError('El documento de reemplazo debe ser un objeto');
    const op = Object.keys(doc).find((k) => k[0] === '$');
    if (op) throw new MongoError('Replacement document must not contain atomic operators');
  }

  function applyUpdate(db, doc, update, isInsert) {
    if (Array.isArray(update)) {
      const allowed = new Set(['$set', '$addFields', '$unset', '$project', '$replaceRoot', '$replaceWith']);
      for (const st of update) {
        const n = Object.keys(st)[0];
        if (!allowed.has(n)) throw new MongoError(`${n} is not allowed to be used within an update`);
      }
      const [res] = runPipeline(db, [doc], update);
      if (res._id === undefined && doc._id !== undefined) res._id = clone(doc._id);
      return res;
    }
    const out = clone(doc);
    const paths = [];
    for (const op of Object.keys(update)) {
      const fields = update[op];
      if (!isPlainObject(fields)) {
        throw new MongoError(`Modifiers operate on fields but we found type ${typeName(fields)} instead. For example: {$mod: {<field>: ...}} not {${op}: ${B.formatInline(fields)}}`);
      }
      for (const path of Object.keys(fields)) {
        if (paths.some((p) => p === path || p.startsWith(path + '.') || path.startsWith(p + '.'))) {
          throw new MongoError(`Updating the path '${path}' would create a conflict at '${path.split('.')[0]}'`);
        }
        paths.push(path);
        applyModifier(db, out, op, path, fields[path], isInsert);
      }
    }
    return out;
  }

  function applyModifier(db, doc, op, path, val, isInsert) {
    const cur = getPath(doc, path);
    const needNumber = (what) => {
      if (typeof val !== 'number') throw new MongoError(`Cannot ${what} with non-numeric argument: {${path}: ${B.formatInline(val)}}`);
    };
    switch (op) {
      case '$set': setPath(doc, path, clone(val)); break;
      case '$setOnInsert': if (isInsert) setPath(doc, path, clone(val)); break;
      case '$unset': unsetPath(doc, path); break;
      case '$inc': case '$mul': {
        needNumber(op === '$inc' ? 'increment' : 'multiply');
        if (cur === undefined) setPath(doc, path, op === '$inc' ? val : 0);
        else if (typeof cur !== 'number') {
          throw new MongoError(`Cannot apply ${op} to a value of non-numeric type. {_id: ${B.formatInline(doc._id)}} has the field '${path}' of non-numeric type ${typeName(cur)}`);
        } else setPath(doc, path, op === '$inc' ? cur + val : cur * val);
        break;
      }
      case '$min': case '$max':
        if (cur === undefined || (op === '$min' ? compare(val, cur) < 0 : compare(val, cur) > 0)) setPath(doc, path, clone(val));
        break;
      case '$rename':
        if (typeof val !== 'string') throw new MongoError('The \'to\' field for $rename must be a string');
        if (cur !== undefined) { unsetPath(doc, path); setPath(doc, val, cur); }
        break;
      case '$currentDate': setPath(doc, path, new Date(db.now.getTime())); break;
      case '$push': case '$addToSet': {
        let arr = cur;
        if (arr === undefined) arr = [];
        else if (!Array.isArray(arr)) {
          throw new MongoError(`The field '${path}' must be an array but is of type ${typeName(arr)} in document {_id: ${B.formatInline(doc._id)}}`);
        } else arr = arr.slice();
        const each = isPlainObject(val) && hasOwn(val, '$each');
        const items = each ? val.$each : [val];
        if (!Array.isArray(items)) throw new MongoError('The argument to $each must be an array');
        if (op === '$addToSet') {
          for (const it of items) if (!arr.some((x) => equals(x, it))) arr.push(clone(it));
        } else {
          if (each && val.$position !== undefined) arr.splice(val.$position, 0, ...items.map(clone));
          else arr.push(...items.map(clone));
          if (each && val.$sort !== undefined) {
            arr = typeof val.$sort === 'number'
              ? arr.sort((a, b) => compare(a, b) * val.$sort)
              : sortDocs(arr, val.$sort);
          }
          if (each && val.$slice !== undefined) arr = val.$slice >= 0 ? arr.slice(0, val.$slice) : arr.slice(val.$slice);
        }
        setPath(doc, path, arr);
        break;
      }
      case '$pull': case '$pullAll': {
        if (cur === undefined) break;
        if (!Array.isArray(cur)) throw new MongoError('Cannot apply $pull to a non-array value');
        let keep;
        if (op === '$pullAll') {
          if (!Array.isArray(val)) throw new MongoError('$pullAll requires an array argument');
          keep = cur.filter((el) => !val.some((v) => equals(el, v)));
        } else if (isOperatorObject(val)) keep = cur.filter((el) => !matchOperators([el], val));
        else if (isPlainObject(val)) keep = cur.filter((el) => !(isPlainObject(el) && matches(el, val)));
        else keep = cur.filter((el) => !equals(el, val));
        setPath(doc, path, keep);
        break;
      }
      case '$pop': {
        if (cur === undefined) break;
        if (!Array.isArray(cur)) throw new MongoError(`Path '${path}' contains an element of non-array type`);
        setPath(doc, path, val === -1 ? cur.slice(1) : cur.slice(0, -1));
        break;
      }
      default: unknown(op, 'update');
    }
  }

  /** Builds the base document of an upsert from the equality conditions of the filter. */
  function upsertSeed(filter) {
    const seed = {};
    const addEq = (q) => {
      for (const k of Object.keys(q)) {
        const v = q[k];
        if (k === '$and' && Array.isArray(v)) { v.forEach(addEq); continue; }
        if (k[0] === '$') continue;
        if (isOperatorObject(v)) { if (hasOwn(v, '$eq')) setPath(seed, k, clone(v.$eq)); continue; }
        if (isRegExp(v)) continue;
        setPath(seed, k, clone(v));
      }
    };
    addEq(filter || {});
    return seed;
  }

  // ---------------------------------------------------------------- database

  const DEFAULT_NOW = new Date('2026-12-01T12:00:00Z');

  class Database {
    constructor(collections, name = 'mdb_guide') {
      this.name = name;
      this.collections = {};
      this.idCounter = 0;
      this.now = DEFAULT_NOW;
      for (const n of Object.keys(collections || {})) {
        this.collections[n] = { docs: collections[n].map(clone), indexes: [{ v: 2, key: { _id: 1 }, name: '_id_' }], searchIndexes: [] };
      }
    }

    coll(name, create = true) {
      if (!hasOwn(this.collections, name)) {
        if (!create) return null;
        this.collections[name] = { docs: [], indexes: [{ v: 2, key: { _id: 1 }, name: '_id_' }], searchIndexes: [] };
      }
      return this.collections[name];
    }

    newId() {
      this.idCounter += 1;
      return new ObjectId('6750000000000000' + this.idCounter.toString(16).padStart(8, '0'));
    }

    names() { return Object.keys(this.collections).filter((n) => this.collections[n].docs.length || this.collections[n].indexes.length > 1); }
  }

  function checkUnique(db, name, c) {
    for (const idx of c.indexes) {
      const keyFields = Object.keys(idx.key);
      if (keyFields.length > 1) {
        for (const d of c.docs) {
          const arrays = keyFields.filter((f) => queryValues(d, f).some(Array.isArray));
          if (arrays.length > 1) throw new MongoError(`cannot index parallel arrays [${arrays[1]}] [${arrays[0]}]`);
        }
      }
      if (!(idx.name === '_id_' || idx.unique)) continue;
      const fields = Object.keys(idx.key);
      const seen = new Map();
      for (const d of c.docs) {
        const keyVal = fields.map((f) => { const v = getPath(d, f); return v === undefined ? null : v; });
        const k = B.formatInline(keyVal);
        if (seen.has(k)) {
          const dup = fields.map((f, i) => `${f}: ${B.formatInline(keyVal[i])}`).join(', ');
          throw new MongoError(`E11000 duplicate key error collection: ${db.name}.${name} index: ${idx.name} dup key: { ${dup} }`);
        }
        seen.set(k, true);
      }
    }
  }

  /** Runs `fn` against a collection and restores it if a unique constraint is broken. */
  function guarded(db, name, fn) {
    const c = db.coll(name);
    const snapshot = c.docs.slice();
    try {
      const res = fn(c);
      checkUnique(db, name, c);
      return res;
    } catch (e) {
      c.docs = snapshot;
      throw e;
    }
  }

  function validateInsertDoc(doc, method) {
    if (Array.isArray(doc)) throw new MongoError(`${method}() espera un documento, no un array. Para varios documentos usa insertMany([...])`);
    if (!isPlainObject(doc)) throw new MongoError(`${method}() espera un documento como { title: 'Up', year: 2009 }`);
    const walk = (o) => {
      for (const k of Object.keys(o)) {
        if (k[0] === '$') throw new MongoError(`Document can't have $ prefixed field names: ${k}`);
        if (isPlainObject(o[k])) walk(o[k]);
      }
    };
    walk(doc);
  }

  function withId(db, doc) {
    if (doc._id !== undefined) return clone(doc);
    return Object.assign({ _id: db.newId() }, clone(doc));
  }

  function findDocs(db, name, filter, opts = {}) {
    const c = db.coll(name, false);
    let docs = c ? c.docs : [];
    if (filter !== undefined && filter !== null) docs = docs.filter((d) => matches(d, filter));
    if (opts.sort) docs = sortDocs(docs, opts.sort);
    if (opts.skip) docs = docs.slice(opts.skip);
    if (opts.limit) docs = docs.slice(0, Math.abs(opts.limit));
    return docs;
  }

  function indexName(key) { return Object.keys(key).map((k) => `${k}_${key[k]}`).join('_'); }

  // ---------------------------------------------------------------- explain (simplified)

  function explainFind(db, name, cursor) {
    const c = db.coll(name, false);
    const all = c ? c.docs : [];
    const filter = cursor.filter || {};
    const fields = Object.keys(filter).filter((k) => k[0] !== '$');
    const indexes = c ? c.indexes.filter((i) => !i.hidden) : [];
    let best = null, bestScore = 0, sortCovered = false;
    for (const idx of indexes) {
      const keys = Object.keys(idx.key);
      let score = 0;
      for (const k of keys) { if (fields.includes(k)) score++; else break; }
      let coversSort = false;
      if (cursor.sort) {
        const sk = Object.keys(cursor.sort);
        const offset = score;
        const same = sk.every((k, i) => keys[offset + i] === k && idx.key[k] === cursor.sort[k]);
        const reversed = sk.every((k, i) => keys[offset + i] === k && idx.key[k] === -cursor.sort[k]);
        coversSort = same || reversed;
        if (score === 0 && coversSort && !fields.length) score = 0.5;
      }
      if (score > bestScore) { best = idx; bestScore = score; sortCovered = coversSort; }
    }
    const results = findDocs(db, name, cursor.filter, cursor);
    let plan, keysExamined = 0, docsExamined;
    if (best) {
      const usedFields = Object.keys(best.key).filter((k) => fields.includes(k));
      const sub = {};
      usedFields.forEach((k) => { sub[k] = filter[k]; });
      const scanned = usedFields.length ? all.filter((d) => matches(d, sub)) : all;
      keysExamined = scanned.length;
      docsExamined = scanned.length;
      plan = { stage: 'FETCH', inputStage: { stage: 'IXSCAN', keyPattern: clone(best.key), indexName: best.name, isMultiKey: all.some((d) => Object.keys(best.key).some((k) => queryValues(d, k).some(Array.isArray))) } };
      if (fields.some((f) => !usedFields.includes(f))) plan.filter = clone(filter);
    } else {
      docsExamined = all.length;
      plan = { stage: 'COLLSCAN', filter: clone(filter), direction: 'forward' };
    }
    if (cursor.sort && !sortCovered) plan = { stage: 'SORT', sortPattern: clone(cursor.sort), memLimit: 104857600, inputStage: plan };
    if (cursor.limit) plan = { stage: 'LIMIT', limitAmount: cursor.limit, inputStage: plan };
    return {
      explainVersion: '1',
      queryPlanner: { namespace: `${db.name}.${name}`, parsedQuery: clone(filter), winningPlan: plan, rejectedPlans: [] },
      executionStats: { executionSuccess: true, nReturned: results.length, executionTimeMillis: 0, totalKeysExamined: keysExamined, totalDocsExamined: docsExamined },
      note: 'Plan simulado y simplificado por la guía (Complemento): el planificador real tiene más reglas.',
    };
  }

  // ---------------------------------------------------------------- command execution

  const WRITE_METHODS = new Set([
    'insertOne', 'insertMany', 'updateOne', 'updateMany', 'replaceOne', 'deleteOne', 'deleteMany',
    'findOneAndUpdate', 'findOneAndReplace', 'findOneAndDelete', 'findAndModify', 'createIndex', 'createIndexes',
    'dropIndex', 'dropIndexes', 'hideIndex', 'unhideIndex', 'createSearchIndex', 'dropSearchIndex', 'drop', 'insert', 'update', 'remove',
  ]);

  const CURSOR_CHAIN = new Set(['sort', 'skip', 'limit', 'toArray', 'pretty', 'count', 'size', 'itcount', 'next', 'hasNext', 'explain', 'batchSize', 'project', 'projection']);

  function plainArg(v, what) {
    if (v === undefined || v === null) return {};
    if (!isPlainObject(v)) throw new MongoError(`${what} debe ser un documento`);
    return v;
  }

  function execStatement(db, st) {
    const name = st.collection;
    const [first, ...chain] = st.calls;
    const m = first.name;
    const a = first.args;
    const notes = [];
    const exists = hasOwn(db.collections, name);
    if (!exists && !WRITE_METHODS.has(m)) {
      const known = db.names().join(', ');
      notes.push(`La colección "${name}" no existe; MongoDB devuelve un resultado vacío sin error. Colecciones disponibles: ${known}.`);
    }
    const result = (type, value, extra = {}) => Object.assign({ type, value, collection: name, method: m, notes }, extra);
    const noChain = () => {
      const bad = chain.find((c) => c.name !== 'pretty' && c.name !== 'toArray');
      if (bad) throw new MongoError(`${bad.name}() no se puede encadenar después de ${m}()`);
    };

    switch (m) {
      case 'find': {
        if (a.length > 3) throw new MongoError('find() recibe como máximo filtro, proyección y opciones');
        const cursor = { filter: plainArg(a[0], 'El filtro'), projection: a[1], sort: null, skip: 0, limit: 0 };
        if (isPlainObject(a[2])) Object.assign(cursor, { sort: a[2].sort || null, skip: a[2].skip || 0, limit: a[2].limit || 0, projection: a[2].projection || a[1] });
        for (const c of chain) {
          if (!CURSOR_CHAIN.has(c.name)) {
            if (c.name === 'forEach' || c.name === 'map') throw new UnsupportedError(`${c.name}() necesita una función de JavaScript y el evaluador no ejecuta código.`);
            throw new MongoError(`${c.name} is not a function (método de cursor desconocido)`);
          }
          const x = c.args[0];
          switch (c.name) {
            case 'sort': cursor.sort = x; break;
            case 'skip':
              if (typeof x !== 'number' || x < 0) throw new MongoError('skip() necesita un número no negativo');
              cursor.skip = x; break;
            case 'limit':
              if (typeof x !== 'number') throw new MongoError('limit() necesita un número');
              cursor.limit = x; break;
            case 'project': case 'projection': cursor.projection = x; break;
            case 'count': {
              notes.push('cursor.count() está obsoleto: usa countDocuments() o estimatedDocumentCount().');
              const n = findDocs(db, name, cursor.filter, x === true ? cursor : {}).length;
              return result('number', n);
            }
            case 'size': return result('number', findDocs(db, name, cursor.filter, cursor).length);
            case 'itcount': return result('number', findDocs(db, name, cursor.filter, cursor).length);
            case 'explain': return result('value', explainFind(db, name, cursor), { explain: true });
            case 'next': {
              const docs = findDocs(db, name, cursor.filter, cursor);
              if (!docs.length) throw new MongoError('error hasNext: false (el cursor no tiene más documentos)');
              return result('doc', applyProjection(docs[0], cursor.projection));
            }
            case 'hasNext': return result('value', findDocs(db, name, cursor.filter, cursor).length > 0);
            default: break;
          }
        }
        const docs = findDocs(db, name, cursor.filter, cursor).map((d) => applyProjection(d, cursor.projection));
        return result('cursor', docs, { sorted: !!cursor.sort });
      }
      case 'findOne': {
        noChain();
        const docs = findDocs(db, name, plainArg(a[0], 'El filtro'), isPlainObject(a[2]) && a[2].sort ? { sort: a[2].sort } : {});
        return result('doc', docs.length ? applyProjection(docs[0], a[1]) : null);
      }
      case 'countDocuments': {
        noChain();
        const opts = isPlainObject(a[1]) ? a[1] : {};
        return result('number', findDocs(db, name, plainArg(a[0], 'El filtro'), { skip: opts.skip, limit: opts.limit }).length);
      }
      case 'estimatedDocumentCount': {
        noChain();
        if (a[0] !== undefined && !isPlainObject(a[0])) throw new MongoError('estimatedDocumentCount() no recibe filtro');
        if (isPlainObject(a[0]) && Object.keys(a[0]).some((k) => !['maxTimeMS', 'comment'].includes(k))) {
          throw new MongoError('estimatedDocumentCount() no acepta filtro: usa countDocuments(filtro)');
        }
        const c = db.coll(name, false);
        return result('number', c ? c.docs.length : 0);
      }
      case 'count': {
        noChain();
        notes.push('collection.count() está obsoleto: usa countDocuments() o estimatedDocumentCount().');
        return result('number', findDocs(db, name, plainArg(a[0], 'El filtro')).length);
      }
      case 'distinct': {
        noChain();
        if (typeof a[0] !== 'string') throw new MongoError('distinct() necesita el nombre del campo como texto');
        const vals = [];
        for (const d of findDocs(db, name, plainArg(a[1], 'El filtro'))) {
          for (const v of queryValues(d, a[0])) {
            const list = Array.isArray(v) ? v : [v];
            for (const x of list) if (x !== undefined && !vals.some((y) => equals(x, y))) vals.push(clone(x));
          }
        }
        return result('value', vals.sort(compare));
      }
      case 'aggregate': {
        for (const c of chain) {
          if (c.name === 'explain') throw new UnsupportedError('explain() sobre aggregate() no está soportado por el evaluador.');
          if (c.name !== 'toArray' && c.name !== 'pretty') throw new MongoError(`${c.name}() no se puede encadenar después de aggregate()`);
        }
        const pipeline = a.length === 1 ? a[0] : (a.length > 1 && a.every(isPlainObject) ? a : a[0]);
        const c = db.coll(name, false);
        const ctx = {};
        const docs = runPipeline(db, c ? c.docs : [], pipeline, {}, ctx);
        const sorted = Array.isArray(pipeline) && pipeline.some((s) => isPlainObject(s) && (hasOwn(s, '$sort') || hasOwn(s, '$sortByCount')));
        return result('cursor', docs, { sorted, outTarget: ctx.outTarget });
      }
      case 'insertOne': {
        noChain();
        validateInsertDoc(a[0], 'insertOne');
        const doc = withId(db, a[0]);
        guarded(db, name, (c) => { c.docs.push(doc); });
        return result('write', { acknowledged: true, insertedId: clone(doc._id) });
      }
      case 'insertMany': {
        noChain();
        if (!Array.isArray(a[0])) throw new MongoError('insertMany() espera un array de documentos: insertMany([ {...}, {...} ])');
        const ordered = !(isPlainObject(a[1]) && a[1].ordered === false);
        const insertedIds = {};
        const errors = [];
        a[0].forEach((d) => validateInsertDoc(d, 'insertMany'));
        const docs = a[0].map((d) => withId(db, d));
        for (let i = 0; i < docs.length; i++) {
          try {
            guarded(db, name, (c) => { c.docs.push(docs[i]); });
            insertedIds[i] = clone(docs[i]._id);
          } catch (e) {
            errors.push({ index: i, errmsg: e.message });
            if (ordered) break;
          }
        }
        if (errors.length) {
          const err = new MongoError(`MongoBulkWriteError: ${errors[0].errmsg}. Documentos insertados: ${Object.keys(insertedIds).length} de ${docs.length}${ordered ? ' (ordered: true se detiene en el primer error)' : ' (ordered: false continúa tras los errores)'}`);
          err.partial = { insertedCount: Object.keys(insertedIds).length, insertedIds };
          throw err;
        }
        return result('write', { acknowledged: true, insertedIds });
      }
      case 'updateOne': case 'updateMany': {
        noChain();
        const filter = plainArg(a[0], 'El filtro');
        if (a[1] === undefined) throw new MongoError(`${m}() necesita un filtro y un documento de actualización`);
        validateUpdateDoc(a[1]);
        const opts = isPlainObject(a[2]) ? a[2] : {};
        return guarded(db, name, (c) => {
          const matched = c.docs.filter((d) => matches(d, filter));
          const targets = m === 'updateOne' ? matched.slice(0, 1) : matched;
          let modified = 0;
          for (const t of targets) {
            const updated = applyUpdate(db, t, a[1], false);
            if (!equals(updated._id, t._id)) throw new MongoError("Performing an update on the path '_id' would modify the immutable field '_id'");
            if (!equals(updated, t)) { c.docs[c.docs.indexOf(t)] = updated; modified++; }
          }
          if (!targets.length && opts.upsert) {
            let doc = applyUpdate(db, upsertSeed(filter), a[1], true);
            if (doc._id === undefined) doc = Object.assign({ _id: db.newId() }, doc);
            c.docs.push(doc);
            return result('write', { acknowledged: true, insertedId: clone(doc._id), matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: clone(doc._id) });
          }
          return result('write', { acknowledged: true, insertedId: null, matchedCount: targets.length, modifiedCount: modified, upsertedCount: 0 });
        });
      }
      case 'replaceOne': {
        noChain();
        const filter = plainArg(a[0], 'El filtro');
        validateReplacement(a[1]);
        const opts = isPlainObject(a[2]) ? a[2] : {};
        return guarded(db, name, (c) => {
          const target = c.docs.find((d) => matches(d, filter));
          if (target) {
            if (a[1]._id !== undefined && !equals(a[1]._id, target._id)) {
              throw new MongoError("After applying the update, the (immutable) field '_id' was found to have been altered");
            }
            const replacement = Object.assign({ _id: clone(target._id) }, clone(a[1]));
            const modified = equals(replacement, target) ? 0 : 1;
            c.docs[c.docs.indexOf(target)] = replacement;
            return result('write', { acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: modified, upsertedCount: 0 });
          }
          if (opts.upsert) {
            const seed = upsertSeed(filter);
            const doc = Object.assign({ _id: seed._id !== undefined ? seed._id : db.newId() }, clone(a[1]));
            c.docs.push(doc);
            return result('write', { acknowledged: true, insertedId: clone(doc._id), matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: clone(doc._id) });
          }
          return result('write', { acknowledged: true, insertedId: null, matchedCount: 0, modifiedCount: 0, upsertedCount: 0 });
        });
      }
      case 'deleteOne': case 'deleteMany': {
        noChain();
        if (a[0] === undefined) throw new MongoError(`${m}() necesita un filtro. Para borrar todo usa ${m}({})`);
        const filter = plainArg(a[0], 'El filtro');
        const c = db.coll(name);
        const matched = c.docs.filter((d) => matches(d, filter));
        const targets = m === 'deleteOne' ? matched.slice(0, 1) : matched;
        c.docs = c.docs.filter((d) => !targets.includes(d));
        return result('write', { acknowledged: true, deletedCount: targets.length });
      }
      case 'findOneAndUpdate': case 'findOneAndReplace': case 'findOneAndDelete': case 'findAndModify': {
        noChain();
        let filter, update, opts, remove = false, returnNew = false;
        if (m === 'findAndModify') {
          const spec = plainArg(a[0], 'findAndModify');
          filter = spec.query || {};
          update = spec.update;
          remove = !!spec.remove;
          returnNew = !!spec.new;
          opts = { sort: spec.sort, upsert: spec.upsert, projection: spec.fields };
          if (!remove && update === undefined) throw new MongoError("Either an update or remove=true must be specified");
        } else {
          filter = plainArg(a[0], 'El filtro');
          if (m === 'findOneAndDelete') { remove = true; opts = isPlainObject(a[1]) ? a[1] : {}; }
          else { update = a[1]; opts = isPlainObject(a[2]) ? a[2] : {}; }
          returnNew = opts.returnDocument === 'after' || opts.returnNewDocument === true;
        }
        const replace = m === 'findOneAndReplace' || (update !== undefined && !Array.isArray(update) && isPlainObject(update) && !Object.keys(update).some((k) => k[0] === '$'));
        if (!remove) {
          if (m === 'findOneAndUpdate') validateUpdateDoc(update);
          else if (replace) validateReplacement(update);
        }
        return guarded(db, name, (c) => {
          let candidates = c.docs.filter((d) => matches(d, filter));
          if (opts.sort) candidates = sortDocs(candidates, opts.sort);
          const target = candidates[0];
          if (!target) {
            if (!remove && opts.upsert) {
              let doc = replace ? Object.assign({}, upsertSeed(filter)._id !== undefined ? { _id: upsertSeed(filter)._id } : {}, clone(update)) : applyUpdate(db, upsertSeed(filter), update, true);
              if (doc._id === undefined) doc = Object.assign({ _id: db.newId() }, doc);
              c.docs.push(doc);
              return result('doc', returnNew ? applyProjection(doc, opts.projection) : null);
            }
            return result('doc', null);
          }
          if (remove) {
            c.docs = c.docs.filter((d) => d !== target);
            return result('doc', applyProjection(target, opts.projection));
          }
          const updated = replace ? Object.assign({ _id: clone(target._id) }, clone(update)) : applyUpdate(db, target, update, false);
          if (!equals(updated._id, target._id)) throw new MongoError("Performing an update on the path '_id' would modify the immutable field '_id'");
          c.docs[c.docs.indexOf(target)] = updated;
          return result('doc', applyProjection(returnNew ? updated : target, opts.projection));
        });
      }
      case 'createIndex': {
        noChain();
        const key = a[0];
        if (!isPlainObject(key) || !Object.keys(key).length) throw new MongoError('createIndex() necesita las claves del índice, por ejemplo { year: 1 }');
        for (const k of Object.keys(key)) {
          if (![1, -1, 'text', '2dsphere', 'hashed'].includes(key[k])) {
            throw new MongoError(`Values in the index key pattern can only be 1, -1 or a string type: ${k}: ${B.formatInline(key[k])}`);
          }
        }
        const opts = isPlainObject(a[1]) ? a[1] : {};
        const c = db.coll(name);
        const existing = c.indexes.find((i) => equals(i.key, key));
        if (existing) return result('value', existing.name);
        const idx = { v: 2, key: clone(key), name: opts.name || indexName(key) };
        if (opts.unique) idx.unique = true;
        if (c.indexes.some((i) => i.name === idx.name)) throw new MongoError(`An existing index has the same name as the requested index: ${idx.name}`);
        c.indexes.push(idx);
        try { checkUnique(db, name, c); } catch (e) { c.indexes.pop(); throw e; }
        return result('value', idx.name);
      }
      case 'createIndexes': {
        noChain();
        if (!Array.isArray(a[0])) throw new MongoError('createIndexes() espera un array de claves');
        const names = a[0].map((k) => execStatement(db, { collection: name, calls: [{ name: 'createIndex', args: [k, a[1]] }] }).value);
        return result('value', names);
      }
      case 'getIndexes': {
        noChain();
        const c = db.coll(name, false);
        return result('value', c ? c.indexes.map(clone) : []);
      }
      case 'dropIndex': case 'hideIndex': case 'unhideIndex': {
        noChain();
        const c = db.coll(name, false);
        const target = a[0];
        const idx = c && c.indexes.find((i) => (typeof target === 'string' ? i.name === target : equals(i.key, target)));
        if (!idx) throw new MongoError(`index not found with name [${typeof target === 'string' ? target : B.formatInline(target)}]`);
        if (idx.name === '_id_') throw new MongoError(m === 'dropIndex' ? 'cannot drop _id index' : 'cannot modify hidden field of an _id index');
        if (m === 'dropIndex') { c.indexes = c.indexes.filter((i) => i !== idx); return result('value', { nIndexesWas: c.indexes.length + 1, ok: 1 }); }
        const was = !!idx.hidden;
        if (m === 'hideIndex') idx.hidden = true; else delete idx.hidden;
        return result('value', { hidden_old: was, hidden_new: m === 'hideIndex', ok: 1 });
      }
      case 'dropIndexes': {
        noChain();
        const c = db.coll(name);
        const was = c.indexes.length;
        c.indexes = c.indexes.filter((i) => i.name === '_id_');
        return result('value', { nIndexesWas: was, msg: 'non-_id indexes dropped for collection', ok: 1 });
      }
      case 'createSearchIndex': {
        noChain();
        const c = db.coll(name);
        let idxName = 'default', def = a[0];
        if (typeof a[0] === 'string') { idxName = a[0]; def = a[1]; }
        else if (isPlainObject(a[0]) && a[0].definition) { idxName = a[0].name || 'default'; def = a[0].definition; }
        if (!isPlainObject(def) || !isPlainObject(def.mappings)) {
          throw new MongoError('La definición del índice de búsqueda necesita "mappings", por ejemplo { mappings: { dynamic: true } }');
        }
        if (c.searchIndexes.some((i) => i.name === idxName)) throw new MongoError(`Index already exists: ${idxName}`);
        c.searchIndexes.push({ name: idxName, latestDefinition: clone(def) });
        return result('value', idxName);
      }
      case 'getSearchIndexes': {
        noChain();
        const c = db.coll(name, false);
        return result('value', c ? c.searchIndexes.map((i) => Object.assign({ status: 'READY', queryable: true }, clone(i))) : []);
      }
      case 'dropSearchIndex': {
        noChain();
        const c = db.coll(name);
        c.searchIndexes = c.searchIndexes.filter((i) => i.name !== a[0]);
        return result('value', null);
      }
      case 'drop': {
        noChain();
        const had = hasOwn(db.collections, name);
        delete db.collections[name];
        return result('value', had);
      }
      case 'insert': case 'update': case 'remove':
        throw new UnsupportedError(`${m}() está obsoleto en mongosh (aún existe, pero muestra un aviso) y el evaluador no lo ejecuta. Usa ${m === 'insert' ? 'insertOne()/insertMany()' : m === 'update' ? 'updateOne()/updateMany()/replaceOne()' : 'deleteOne()/deleteMany()'}.`);
      case 'bulkWrite': case 'watch': case 'stats': case 'mapReduce': case 'renameCollection':
        throw new UnsupportedError(`${m}() existe en MongoDB, pero el evaluador de esta guía no lo soporta.`);
      default:
        throw new MongoError(`db.${name}.${m} is not a function (método desconocido)`);
    }
  }

  /** Parses and runs one or more mongosh statements. Returns the last result. */
  function run(db, src) {
    const statements = MDB.parser.parseProgram(src);
    let last = null;
    for (const st of statements) last = execStatement(db, st);
    return last;
  }

  function createDb() {
    if (!MDB.dataset) throw new Error('El dataset no está cargado');
    return new Database(MDB.dataset.collections);
  }

  // ---------------------------------------------------------------- exercise evaluation

  function multisetEquals(a, b) {
    if (a.length !== b.length) return false;
    const used = new Array(b.length).fill(false);
    for (const x of a) {
      const j = b.findIndex((y, i) => !used[i] && equals(x, y, false));
      if (j < 0) return false;
      used[j] = true;
    }
    return true;
  }

  function multisetDiff(a, b) {
    const used = new Array(b.length).fill(false);
    const onlyA = [];
    for (const x of a) {
      const j = b.findIndex((y, i) => !used[i] && equals(x, y, false));
      if (j < 0) onlyA.push(x); else used[j] = true;
    }
    return onlyA;
  }

  function runFresh(ex, src) {
    const db = createDb();
    for (const s of ex.setup || []) run(db, s);
    db.idCounter = 0;
    let res = null, error = null;
    try { res = run(db, src); } catch (e) { error = e; }
    return { db, res, error };
  }

  function stateOf(db, name) {
    const c = db.collections[name];
    if (!c) return { docs: [], indexes: [], searchIndexes: [] };
    return {
      docs: c.docs,
      indexes: c.indexes.map((i) => ({ key: i.key, unique: !!i.unique, hidden: !!i.hidden })),
      searchIndexes: c.searchIndexes.map((i) => ({ name: i.name, def: i.latestDefinition })),
    };
  }

  function lastStatement(src) {
    const sts = MDB.parser.parseProgram(src);
    return sts[sts.length - 1];
  }

  /**
   * Runs the user's command and the exercise solution on fresh copies of the dataset and compares them.
   * Returns { ok, unsupported, error, user, expected, mode, message, diff }.
   */
  function evaluateExercise(ex, userSrc) {
    const first = evaluateAgainst(ex, ex.solution, userSrc);
    if (first.ok || first.error || !ex.alternatives) return first;
    for (const alt of ex.alternatives) {
      const r = evaluateAgainst(ex, alt, userSrc);
      if (r.ok) return r;
    }
    return first;
  }

  function evaluateAgainst(ex, solutionSrc, userSrc) {
    const out = { ok: false, unsupported: false, error: null, user: null, expected: null, mode: 'result', message: '' };
    const sol = runFresh(ex, solutionSrc);
    if (sol.error) throw new Error(`La solución del ejercicio ${ex.id} falla: ${sol.error.message}`);
    out.expected = sol.res;
    const solLast = lastStatement(solutionSrc);
    const solMethod = solLast.calls[0].name;
    out.mode = ex.compare || (WRITE_METHODS.has(solMethod) || sol.res.outTarget ? 'state' : 'result');

    let userLast;
    try {
      userLast = lastStatement(userSrc);
    } catch (e) {
      out.error = e;
      return out;
    }
    const usr = runFresh(ex, userSrc);
    if (usr.error) {
      out.error = usr.error;
      out.unsupported = usr.error instanceof UnsupportedError;
      return out;
    }
    out.user = usr.res;

    for (const token of ex.mustInclude || []) {
      if (!userSrc.includes(token)) {
        out.message = `El resultado puede coincidir, pero el ejercicio pide usar ${token}.`;
        return out;
      }
    }
    if (ex.method && userLast.calls[0].name !== ex.method) {
      out.message = `El ejercicio pide usar ${ex.method}(); usaste ${userLast.calls[0].name}().`;
      return out;
    }

    if (out.mode === 'state') {
      const names = ex.checkCollections || [sol.res.outTarget || solLast.collection];
      for (const n of names) {
        const s1 = stateOf(usr.db, n), s2 = stateOf(sol.db, n);
        if (!multisetEquals(s1.docs, s2.docs)) {
          out.diff = { collection: n, extra: multisetDiff(s1.docs, s2.docs).slice(0, 3), missing: multisetDiff(s2.docs, s1.docs).slice(0, 3) };
          out.message = `Los documentos de "${n}" no quedan igual que con la solución.`;
          return out;
        }
        if (!multisetEquals(s1.indexes.map((i) => B.formatInline(i)), s2.indexes.map((i) => B.formatInline(i)))) {
          out.message = `Los índices de "${n}" no coinciden con los de la solución (revisa campos, orden y dirección).`;
          return out;
        }
        if (!multisetEquals(s1.searchIndexes, s2.searchIndexes)) {
          out.message = `Los índices de búsqueda de "${n}" no coinciden con los de la solución.`;
          return out;
        }
      }
      out.ok = true;
      return out;
    }

    const u = usr.res, e = sol.res;
    if (u.type === 'cursor' && e.type === 'cursor') {
      const ordered = ex.ordered !== undefined ? ex.ordered : !!e.sorted;
      out.ok = ordered ? equals(u.value, e.value, false) : multisetEquals(u.value, e.value);
      if (!out.ok) {
        out.message = u.value.length !== e.value.length
          ? `Tu consulta devuelve ${u.value.length} documento(s); se esperaban ${e.value.length}.`
          : (ordered && multisetEquals(u.value, e.value) ? 'Devuelves los documentos correctos, pero en otro orden.' : 'Los documentos devueltos no coinciden con el resultado esperado (revisa el filtro y la proyección).');
      }
      return out;
    }
    if (u.type === 'cursor' && e.type === 'doc' && u.value.length === 1) {
      out.ok = equals(u.value[0], e.value, false);
    } else {
      out.ok = equals(u.value, e.value, false);
    }
    if (!out.ok) out.message = 'El resultado no coincide con el esperado.';
    return out;
  }

  /** Builds a mongosh script that loads the guide's dataset into a real MongoDB deployment. */
  function toMongoshScript() {
    const cols = MDB.dataset.collections;
    const lines = [
      '// Script de carga de la guía MongoDB Associate Developer.',
      '// Uso: mongosh "<tu cadena de conexión>" --file mdb-guide-dataset.js',
      "db = db.getSiblingDB('mdb_guide');",
    ];
    for (const n of Object.keys(cols)) {
      lines.push(`db.${n}.drop();`);
      lines.push(`db.${n}.insertMany(${B.format(cols[n].map(clone), 0, 100)});`);
    }
    lines.push(`print('Datos cargados en mdb_guide: ' + ${Object.keys(cols).map((n) => `db.${n}.countDocuments() + ' ${n}'`).join(" + ', ' + ")});`);
    return lines.join('\n') + '\n';
  }

  MDB.Engine = {
    MongoError, UnsupportedError, Database, createDb, run, evaluateExercise, toMongoshScript,
    matches, applyProjection, sortDocs, runPipeline, evalExpr, applyUpdate, WRITE_METHODS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
