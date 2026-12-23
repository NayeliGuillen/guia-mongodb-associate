/*
 * bson.js — Minimal BSON-like value helpers used by the guide.
 * ObjectId, type ordering, comparison, equality, cloning and mongosh-style formatting.
 * Works in the browser (window.MDB) and in Node (globalThis.MDB).
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};

  class ObjectId {
    constructor(hex) {
      if (typeof hex !== 'string' || !/^[0-9a-fA-F]{24}$/.test(hex)) {
        throw new Error('ObjectId inválido: debe ser una cadena hexadecimal de 24 caracteres');
      }
      this.hex = hex.toLowerCase();
    }
    toString() { return this.hex; }
    toJSON() { return { $oid: this.hex }; }
    equals(other) { return other instanceof ObjectId && other.hex === this.hex; }
    getTimestamp() { return new Date(parseInt(this.hex.slice(0, 8), 16) * 1000); }
  }

  const isObjectId = (v) => v instanceof ObjectId;
  const isDate = (v) => v instanceof Date;
  const isRegExp = (v) => v instanceof RegExp;
  const isPlainObject = (v) =>
    v !== null && typeof v === 'object' && !Array.isArray(v) && !isObjectId(v) && !isDate(v) && !isRegExp(v);

  // BSON comparison order (subset): null < numbers < string < object < array < ObjectId < bool < date < regex
  function typeRank(v) {
    if (v === undefined || v === null) return 2;
    if (typeof v === 'number') return 3;
    if (typeof v === 'string') return 4;
    if (isObjectId(v)) return 8;
    if (typeof v === 'boolean') return 9;
    if (isDate(v)) return 10;
    if (isRegExp(v)) return 12;
    if (Array.isArray(v)) return 6;
    return 5;
  }

  function compare(a, b) {
    const ra = typeRank(a), rb = typeRank(b);
    if (ra !== rb) return ra < rb ? -1 : 1;
    switch (ra) {
      case 2: return 0;
      case 3: return a === b ? 0 : (a < b ? -1 : 1);
      case 4: return a === b ? 0 : (a < b ? -1 : 1);
      case 8: return a.hex === b.hex ? 0 : (a.hex < b.hex ? -1 : 1);
      case 9: return a === b ? 0 : (a ? 1 : -1);
      case 10: return a.getTime() - b.getTime() === 0 ? 0 : (a.getTime() < b.getTime() ? -1 : 1);
      case 12: return String(a) === String(b) ? 0 : (String(a) < String(b) ? -1 : 1);
      case 6: {
        const n = Math.min(a.length, b.length);
        for (let i = 0; i < n; i++) { const c = compare(a[i], b[i]); if (c) return c; }
        return a.length === b.length ? 0 : (a.length < b.length ? -1 : 1);
      }
      default: {
        const ka = Object.keys(a), kb = Object.keys(b);
        const n = Math.min(ka.length, kb.length);
        for (let i = 0; i < n; i++) {
          const vc = typeRank(a[ka[i]]) - typeRank(b[kb[i]]);
          if (vc) return vc < 0 ? -1 : 1;
          if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
          const c = compare(a[ka[i]], b[kb[i]]);
          if (c) return c;
        }
        return ka.length === kb.length ? 0 : (ka.length < kb.length ? -1 : 1);
      }
    }
  }

  /**
   * Deep equality. `ordered` = true follows MongoDB semantics for embedded documents
   * (field order matters). With ordered = false, key order is ignored (used to compare results).
   */
  function equals(a, b, ordered = true) {
    if (a === b) return true;
    if (a === undefined || b === undefined || a === null || b === null) return false;
    if (typeof a === 'number' && typeof b === 'number') {
      return ordered ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    }
    if (typeof a !== 'object' || typeof b !== 'object') return false;
    if (isObjectId(a) || isObjectId(b)) return isObjectId(a) && isObjectId(b) && a.hex === b.hex;
    if (isDate(a) || isDate(b)) return isDate(a) && isDate(b) && a.getTime() === b.getTime();
    if (isRegExp(a) || isRegExp(b)) return isRegExp(a) && isRegExp(b) && String(a) === String(b);
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!equals(a[i], b[i], ordered)) return false;
      return true;
    }
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    if (ka.length !== kb.length) return false;
    for (let i = 0; i < ka.length; i++) {
      if (ordered && ka[i] !== kb[i]) return false;
      if (!Object.prototype.hasOwnProperty.call(b, ka[i])) return false;
      if (!equals(a[ka[i]], b[ka[i]], ordered)) return false;
    }
    return true;
  }

  function clone(v) {
    if (v === null || typeof v !== 'object') return v;
    if (isObjectId(v)) return new ObjectId(v.hex);
    if (isDate(v)) return new Date(v.getTime());
    if (isRegExp(v)) return new RegExp(v.source, v.flags);
    if (Array.isArray(v)) return v.map(clone);
    const out = {};
    for (const k of Object.keys(v)) out[k] = clone(v[k]);
    return out;
  }

  const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

  function formatString(s) {
    return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
  }

  function formatKey(k) { return IDENT.test(k) ? k : formatString(k); }

  function formatInline(v) {
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    if (typeof v === 'string') return formatString(v);
    if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 1e10) / 1e10) : String(v);
    if (typeof v === 'boolean') return String(v);
    if (isObjectId(v)) return "ObjectId('" + v.hex + "')";
    if (isDate(v)) return "ISODate('" + v.toISOString() + "')";
    if (isRegExp(v)) return String(v);
    if (Array.isArray(v)) return v.length ? '[ ' + v.map(formatInline).join(', ') + ' ]' : '[]';
    const keys = Object.keys(v).filter((k) => v[k] !== undefined);
    if (!keys.length) return '{}';
    return '{ ' + keys.map((k) => formatKey(k) + ': ' + formatInline(v[k])).join(', ') + ' }';
  }

  /** Formats a value the way mongosh prints it (single quotes, unquoted keys, ObjectId(), ISODate()). */
  function format(v, indent = 0, width = 76) {
    const inline = formatInline(v);
    if (inline.length + indent <= width || v === null || typeof v !== 'object' ||
        isObjectId(v) || isDate(v) || isRegExp(v)) return inline;
    const pad = ' '.repeat(indent + 2), end = ' '.repeat(indent);
    if (Array.isArray(v)) {
      return '[\n' + v.map((x) => pad + format(x, indent + 2, width)).join(',\n') + '\n' + end + ']';
    }
    const keys = Object.keys(v).filter((k) => v[k] !== undefined);
    return '{\n' + keys.map((k) => pad + formatKey(k) + ': ' + format(v[k], indent + 2, width)).join(',\n') + '\n' + end + '}';
  }

  MDB.ObjectId = ObjectId;
  MDB.bson = { ObjectId, isObjectId, isDate, isRegExp, isPlainObject, typeRank, compare, equals, clone, format, formatInline };
})(typeof window !== 'undefined' ? window : globalThis);
