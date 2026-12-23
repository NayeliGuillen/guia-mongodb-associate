/*
 * parser.js — Flexible JSON parser and mongosh command parser.
 * Never uses eval() or new Function(): everything is parsed by hand.
 *
 * Accepted values: objects with quoted or unquoted keys, single or double quoted strings,
 * trailing commas, // and /* *\/ comments, regex literals (/abc/i), ObjectId('...'),
 * ISODate('...'), new Date('...'), Date('...'), NumberInt(), NumberLong(), NumberDecimal(),
 * Decimal128(), Int32(), Double(), true, false, null.
 *
 * Commands: db.<collection>.<method>(args).<method>(args)... ; several statements allowed.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};
  const { ObjectId } = MDB.bson;

  class ParseError extends Error {
    constructor(message, src, pos) {
      const before = src.slice(0, pos);
      const line = before.split('\n').length;
      const col = pos - before.lastIndexOf('\n');
      super(`${message} (línea ${line}, columna ${col})`);
      this.name = 'ParseError';
    }
  }

  const IDENT_START = /[A-Za-z_$]/;
  const IDENT_CHAR = /[A-Za-z0-9_$]/;
  const KEY_CHAR = /[A-Za-z0-9_$.\-]/;

  class Parser {
    constructor(src) { this.src = String(src); this.pos = 0; }

    error(msg, pos = this.pos) { throw new ParseError(msg, this.src, pos); }
    peek(o = 0) { return this.src[this.pos + o]; }
    eof() { this.skip(); return this.pos >= this.src.length; }

    skip() {
      const s = this.src;
      for (;;) {
        const c = s[this.pos];
        if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === ' ') { this.pos++; continue; }
        if (c === '/' && s[this.pos + 1] === '/') {
          while (this.pos < s.length && s[this.pos] !== '\n') this.pos++;
          continue;
        }
        if (c === '/' && s[this.pos + 1] === '*') {
          const end = s.indexOf('*/', this.pos + 2);
          if (end < 0) this.error('Comentario /* sin cerrar');
          this.pos = end + 2;
          continue;
        }
        break;
      }
    }

    expect(ch) {
      this.skip();
      if (this.src[this.pos] !== ch) {
        const got = this.pos < this.src.length ? `"${this.src[this.pos]}"` : 'el final del texto';
        this.error(`Se esperaba "${ch}" pero se encontró ${got}`);
      }
      this.pos++;
    }

    tryChar(ch) { this.skip(); if (this.src[this.pos] === ch) { this.pos++; return true; } return false; }

    ident() {
      this.skip();
      const start = this.pos;
      if (!IDENT_START.test(this.src[this.pos] || '')) return null;
      while (IDENT_CHAR.test(this.src[this.pos] || '')) this.pos++;
      return this.src.slice(start, this.pos);
    }

    value() {
      this.skip();
      const c = this.peek();
      if (c === undefined) this.error('Falta un valor: el texto terminó antes de tiempo');
      if (c === '{') return this.object();
      if (c === '[') return this.array();
      if (c === '"' || c === "'") return this.string();
      if (c === '/') return this.regex();
      if (c === '-' || c === '+' || c === '.' || (c >= '0' && c <= '9')) return this.number();
      if (IDENT_START.test(c)) return this.identValue();
      this.error(`Carácter inesperado "${c}"`);
    }

    object() {
      this.expect('{');
      const out = {};
      for (;;) {
        this.skip();
        if (this.tryChar('}')) return out;
        const keyPos = this.pos;
        let key;
        const c = this.peek();
        if (c === '"' || c === "'") key = this.string();
        else {
          const start = this.pos;
          while (KEY_CHAR.test(this.src[this.pos] || '')) this.pos++;
          key = this.src.slice(start, this.pos);
          if (!key) this.error(`Se esperaba el nombre de un campo y se encontró "${c}"`);
        }
        if (Object.prototype.hasOwnProperty.call(out, key)) {
          this.error(`El campo "${key}" está repetido en el mismo objeto`, keyPos);
        }
        this.expect(':');
        out[key] = this.value();
        this.skip();
        if (this.tryChar(',')) continue;
        if (this.tryChar('}')) return out;
        this.error('Se esperaba "," o "}" en el objeto');
      }
    }

    array() {
      this.expect('[');
      const out = [];
      for (;;) {
        this.skip();
        if (this.tryChar(']')) return out;
        out.push(this.value());
        this.skip();
        if (this.tryChar(',')) continue;
        if (this.tryChar(']')) return out;
        this.error('Se esperaba "," o "]" en el array');
      }
    }

    string() {
      this.skip();
      const quote = this.src[this.pos++];
      let out = '';
      for (;;) {
        const c = this.src[this.pos++];
        if (c === undefined) this.error('Cadena de texto sin cerrar');
        if (c === quote) return out;
        if (c === '\\') {
          const e = this.src[this.pos++];
          const map = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', '0': '\0' };
          if (e === 'u') {
            const hex = this.src.slice(this.pos, this.pos + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) this.error('Secuencia \\u inválida');
            out += String.fromCharCode(parseInt(hex, 16));
            this.pos += 4;
          } else out += map[e] !== undefined ? map[e] : e;
        } else out += c;
      }
    }

    regex() {
      const start = this.pos;
      this.pos++;
      let body = '', inClass = false;
      for (;;) {
        const c = this.src[this.pos++];
        if (c === undefined || c === '\n') this.error('Expresión regular sin cerrar', start);
        if (c === '\\') { body += c + (this.src[this.pos++] || ''); continue; }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) break;
        body += c;
      }
      let flags = '';
      while (/[gimsuy]/.test(this.src[this.pos] || '')) flags += this.src[this.pos++];
      try { return new RegExp(body, flags); } catch (e) { this.error('Expresión regular inválida: ' + e.message, start); }
    }

    number() {
      const start = this.pos;
      const m = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(this.src.slice(this.pos));
      if (!m) this.error('Número inválido');
      this.pos += m[0].length;
      if (IDENT_CHAR.test(this.src[this.pos] || '')) this.error('Número inválido', start);
      return Number(m[0]);
    }

    callArgs() {
      this.expect('(');
      const args = [];
      for (;;) {
        this.skip();
        if (this.tryChar(')')) return args;
        args.push(this.value());
        this.skip();
        if (this.tryChar(',')) continue;
        if (this.tryChar(')')) return args;
        this.error('Se esperaba "," o ")" en la lista de argumentos');
      }
    }

    identValue() {
      const start = this.pos;
      let name = this.ident();
      if (name === 'true') return true;
      if (name === 'false') return false;
      if (name === 'null') return null;
      if (name === 'undefined') return null;
      if (name === 'new') name = this.ident() || this.error('Se esperaba un constructor después de "new"');
      this.skip();
      if (this.peek() !== '(') {
        this.error(`Valor desconocido "${name}". Si es texto, escríbelo entre comillas`, start);
      }
      const args = this.callArgs();
      const a = args[0];
      switch (name) {
        case 'ObjectId':
          if (a === undefined) this.error('ObjectId() sin argumento genera un valor aleatorio: indica el hexadecimal, por ejemplo ObjectId("573a1390f29313caabcd0001")', start);
          try { return new ObjectId(String(a)); } catch (e) { this.error(e.message, start); }
          break;
        case 'ISODate':
        case 'Date': {
          const d = a === undefined ? new Date() : new Date(a);
          if (Number.isNaN(d.getTime())) this.error('Fecha inválida', start);
          return d;
        }
        case 'NumberInt': case 'Int32': case 'NumberLong': case 'Long':
          return Math.trunc(Number(a));
        case 'NumberDecimal': case 'Decimal128': case 'Double':
          return Number(a);
        default:
          this.error(`La función ${name}() no está soportada en este evaluador`, start);
      }
    }
  }

  /** Parses a single flexible-JSON value. */
  function parseValue(src) {
    const p = new Parser(src);
    const v = p.value();
    if (!p.eof()) p.error('Sobra texto después del valor');
    return v;
  }

  /**
   * Parses mongosh statements. Returns [{ collection, calls: [{ name, args }] }].
   * `use <db>` lines are accepted and ignored (the guide has a single database).
   */
  function parseProgram(src) {
    const p = new Parser(src);
    const statements = [];
    while (!p.eof()) {
      const start = p.pos;
      const head = p.ident();
      if (head === 'use') { p.ident(); p.tryChar(';'); continue; }
      if (head !== 'db') {
        p.error('Cada instrucción debe empezar por "db.", por ejemplo db.movies.find({ year: 1994 })', start);
      }
      p.expect('.');
      let collection = p.ident();
      if (!collection) p.error('Falta el nombre de la colección después de "db."');
      if (collection === 'getCollection') {
        const args = p.callArgs();
        if (typeof args[0] !== 'string') p.error('getCollection() necesita el nombre de la colección como texto');
        collection = args[0];
      }
      const calls = [];
      while (p.tryChar('.')) {
        const name = p.ident();
        if (!name) p.error('Se esperaba el nombre de un método después de "."');
        p.skip();
        if (p.peek() !== '(') p.error(`Falta "(" después de ${name}`);
        calls.push({ name, args: p.callArgs() });
      }
      if (!calls.length) p.error(`Falta el método: por ejemplo db.${collection}.find({})`);
      statements.push({ collection, calls });
      p.tryChar(';');
    }
    if (!statements.length) throw new ParseError('Escribe una instrucción, por ejemplo db.movies.find({})', p.src, 0);
    return statements;
  }

  MDB.parser = { parseValue, parseProgram, ParseError };
})(typeof window !== 'undefined' ? window : globalThis);
