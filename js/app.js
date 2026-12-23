/*
 * app.js — User interface: hash router, sidebar with search, lessons, exercises,
 * progress (localStorage), console, dataset viewer, complements list and test page.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB;
  const B = MDB.bson;
  const E = MDB.Engine;

  const PROGRESS_KEY = 'mdbGuide.progress.v1';
  const THEME_KEY = 'mdbGuide.theme';
  const CONSOLE_KEY = 'mdbGuide.console';

  // ------------------------------------------------------------------ storage

  function readJSON(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable (private mode) */ }
  }

  let progress = readJSON(PROGRESS_KEY, { done: {} });
  if (!progress || typeof progress.done !== 'object') progress = { done: {} };

  function markDone(id, value = true) {
    if (value) progress.done[id] = true; else delete progress.done[id];
    writeJSON(PROGRESS_KEY, progress);
    renderSidebarProgress();
  }

  // ------------------------------------------------------------------ helpers

  const esc = (s) => String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\$[A-Za-z_][\w]*)|(\b\d+(?:\.\d+)?\b)|(\b(?:db|true|false|null|new|var|await|using|public|class|return|static|readonly|get|set|string|int|double|void|foreach|in|if|else)\b)/g;

  /** Small syntax highlighter for mongosh and C# snippets (escapes HTML). */
  function highlight(code) {
    const src = String(code || '');
    let out = '';
    let last = 0;
    src.replace(TOKEN, (m, com, str, op, num, kw, offset) => {
      out += esc(src.slice(last, offset));
      const cls = com ? 'c' : str ? 's' : op ? 'o' : num ? 'n' : 'k';
      out += `<span class="tk-${cls}">${esc(m)}</span>`;
      last = offset + m.length;
      return m;
    });
    return out + esc(src.slice(last));
  }

  const normalize = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const stripTags = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');

  function errorLabel(e) {
    if (!e) return '';
    if (e.name === 'ParseError') return 'Error de sintaxis';
    if (e.name === 'UnsupportedError') return 'No soportado por el evaluador';
    if (e.name === 'MongoServerError') return 'MongoServerError';
    return 'Error';
  }

  function formatResult(res) {
    if (!res) return '';
    let text;
    if (res.type === 'cursor') text = res.value.length ? B.format(res.value) : '[]   // sin documentos';
    else if (res.type === 'doc') text = res.value === null ? 'null' : B.format(res.value);
    else text = B.format(res.value);
    if (res.outTarget) text += `\n// $out escribió el resultado en la colección "${res.outTarget}"`;
    return text;
  }

  function notesHtml(res) {
    return res && res.notes && res.notes.length ? res.notes.map((n) => `<p class="notice info">${esc(n)}</p>`).join('') : '';
  }

  function copyText(text, button) {
    const done = () => { if (button) { const t = button.textContent; button.textContent = 'Copiado'; setTimeout(() => { button.textContent = t; }, 1200); } };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    ta.remove();
  }

  function downloadDatasetScript() {
    const blob = new Blob([E.toMongoshScript()], { type: 'text/javascript' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mdb-guide-dataset.js';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /** Inserts two spaces on Tab and runs `onSubmit` on Ctrl/Cmd+Enter. */
  function enhanceEditor(ta, onSubmit) {
    ta.addEventListener('keydown', (ev) => {
      if (ev.key === 'Tab' && !ev.shiftKey) {
        ev.preventDefault();
        const s = ta.selectionStart, e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(e);
        ta.selectionStart = ta.selectionEnd = s + 2;
      } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) {
        ev.preventDefault();
        onSubmit();
      }
    });
  }

  // ------------------------------------------------------------------ data helpers

  const modules = MDB.modules;
  const lessonsOf = (mid) => MDB.lessons.filter((l) => l.module === mid);
  const orderedLessons = () => modules.flatMap((m) => lessonsOf(m.id));
  const lessonById = (id) => MDB.lessons.find((l) => l.id === id);
  const lessonProgress = (l) => {
    const ex = l.exercises || [];
    return { done: ex.filter((e) => progress.done[e.id]).length, total: ex.length };
  };
  const moduleProgress = (mid) => lessonsOf(mid).reduce((acc, l) => {
    const p = lessonProgress(l);
    return { done: acc.done + p.done, total: acc.total + p.total };
  }, { done: 0, total: 0 });
  const pct = (p) => (p.total ? Math.round((100 * p.done) / p.total) : 0);

  const searchIndex = MDB.lessons.map((l) => ({
    id: l.id,
    text: normalize([l.id, l.title, l.summary, stripTags(l.content), (l.complements || []).join(' '),
      (l.examples || []).map((x) => x.title + ' ' + x.code).join(' '),
      (l.exercises || []).map((x) => stripTags(x.prompt)).join(' ')].join(' ')),
  }));

  // ------------------------------------------------------------------ sidebar

  const $ = (sel, rootEl = document) => rootEl.querySelector(sel);
  const main = () => $('#main');

  function renderSidebar() {
    const nav = $('#nav-list');
    nav.innerHTML = modules.map((m) => `
      <li class="nav-module" data-module="${m.id}">
        <div class="nav-module-head">
          <span class="nav-module-title">${m.id === 0 ? '' : `${m.id}. `}${esc(m.title)}</span>
          ${m.weight ? `<span class="weight">${m.weight} %</span>` : ''}
        </div>
        <div class="mini-bar" aria-hidden="true"><div data-module-bar="${m.id}"></div></div>
        <ul>
          ${lessonsOf(m.id).map((l) => `
            <li data-lesson="${esc(l.id)}">
              <a href="#/lesson/${esc(l.id)}"><span class="lesson-id">${esc(l.id)}</span> <span class="lesson-title">${esc(l.title)}</span><span class="check" data-check="${esc(l.id)}"></span></a>
            </li>`).join('')}
        </ul>
      </li>`).join('');
    renderSidebarProgress();
  }

  function renderSidebarProgress() {
    for (const m of modules) {
      const bar = document.querySelector(`[data-module-bar="${m.id}"]`);
      if (bar) bar.style.width = pct(moduleProgress(m.id)) + '%';
    }
    for (const l of MDB.lessons) {
      const el = document.querySelector(`[data-check="${CSS.escape(l.id)}"]`);
      if (!el) continue;
      const p = lessonProgress(l);
      el.textContent = p.total && p.done === p.total ? '✔' : (p.done ? `${p.done}/${p.total}` : '');
      el.classList.toggle('complete', p.total > 0 && p.done === p.total);
    }
    const total = MDB.lessons.reduce((acc, l) => { const p = lessonProgress(l); return { done: acc.done + p.done, total: acc.total + p.total }; }, { done: 0, total: 0 });
    const g = $('#global-progress');
    if (g) g.textContent = `${total.done}/${total.total} ejercicios · ${pct(total)} %`;
  }

  function applySearch(q) {
    const term = normalize(q.trim());
    let visible = 0;
    document.querySelectorAll('#nav-list [data-lesson]').forEach((li) => {
      const entry = searchIndex.find((s) => s.id === li.dataset.lesson);
      const show = !term || term.split(/\s+/).every((t) => entry.text.includes(t));
      li.hidden = !show;
      if (show) visible++;
    });
    document.querySelectorAll('#nav-list .nav-module').forEach((mod) => {
      mod.hidden = !!term && !mod.querySelector('[data-lesson]:not([hidden])');
    });
    $('#search-empty').hidden = !(term && visible === 0);
  }

  function setActiveNav(hash) {
    document.querySelectorAll('#nav-list a, .top-links a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === hash);
    });
  }

  // ------------------------------------------------------------------ pages

  function renderHome() {
    const total = MDB.lessons.reduce((acc, l) => { const p = lessonProgress(l); return { done: acc.done + p.done, total: acc.total + p.total }; }, { done: 0, total: 0 });
    main().innerHTML = `
      <header class="page-head">
        <p class="eyebrow">MongoDB Associate Developer · C#</p>
        <h1>Guía de estudio interactiva</h1>
        <p class="lead">Lecciones basadas en la guía oficial del examen, con ejemplos ejecutables, ejercicios que se corrigen al instante y un simulacro con el reparto real de preguntas.</p>
      </header>
      <section class="grid-3">
        <div class="stat"><span class="stat-value">${MDB.exam.questions}</span><span>preguntas</span></div>
        <div class="stat"><span class="stat-value">${MDB.exam.minutes}</span><span>minutos</span></div>
        <div class="stat"><span class="stat-value">${pct(total)} %</span><span>tu progreso (${total.done}/${total.total})</span></div>
      </section>
      <section class="card">
        <h2>Dominios del examen</h2>
        ${modules.filter((m) => m.id > 0).map((m) => {
          const p = moduleProgress(m.id);
          const first = lessonsOf(m.id)[0];
          return `<a class="module-row" href="#/lesson/${esc(first.id)}">
            <span class="module-name">${m.id}. ${esc(m.title)}</span>
            <span class="weight">${m.weight} %</span>
            <span class="bar"><span style="width:${pct(p)}%"></span></span>
            <span class="muted">${p.done}/${p.total}</span>
          </a>`;
        }).join('')}
      </section>
      <section class="card">
        <h2>Cómo usar la guía</h2>
        <ol>
          <li>Empieza por <a href="#/lesson/0.1">Cómo es el examen</a> y sigue el orden del menú lateral.</li>
          <li>En cada lección lee la explicación, revisa los ejemplos (sus resultados se calculan sobre el <a href="#/dataset">dataset de la guía</a>) y resuelve los ejercicios.</li>
          <li>Los ejercicios de consulta se ejecutan sobre un MongoDB simulado. Usa <kbd>Ctrl</kbd>+<kbd>Enter</kbd> para comprobar.</li>
          <li>Prueba lo que quieras en la <a href="#/console">consola</a> y mide tu nivel con el <a href="#/exam">simulacro</a>.</li>
          <li>El contenido que no está en la guía oficial aparece marcado como <span class="tag-complement">Complemento</span> (<a href="#/complements">ver lista</a>).</li>
        </ol>
        <div class="actions"><button class="btn danger" id="reset-progress-home">Reiniciar progreso</button></div>
      </section>`;
    $('#reset-progress-home').addEventListener('click', resetProgress);
  }

  function resetProgress() {
    if (!confirm('¿Borrar todo el progreso de los ejercicios? Esta acción no se puede deshacer.')) return;
    progress = { done: {} };
    writeJSON(PROGRESS_KEY, progress);
    renderSidebarProgress();
    route();
  }

  function renderLesson(id) {
    const l = lessonById(id);
    if (!l) { main().innerHTML = `<section class="card"><h1>Lección no encontrada</h1><p><a href="#/">Volver al inicio</a></p></section>`; return; }
    const mod = modules.find((m) => m.id === l.module);
    const list = orderedLessons();
    const i = list.indexOf(l);
    const prev = list[i - 1], next = list[i + 1];
    const p = lessonProgress(l);
    main().innerHTML = `
      <header class="page-head">
        <p class="eyebrow">${mod.id === 0 ? '' : `Dominio ${mod.id} · `}${esc(mod.title)}${mod.weight ? ` · ${mod.weight} % del examen` : ''}</p>
        <h1><span class="lesson-num">${esc(l.id)}</span> ${esc(l.title)}</h1>
        <p class="source"><strong>Fuente:</strong> ${esc(l.source)}</p>
        ${(l.objectives || []).length ? `<ul class="objectives">${l.objectives.map((o) => `<li><span class="obj-id">${esc(o)}</span> ${esc(mod.objectives[o])}</li>`).join('')}</ul>` : ''}
        <p class="muted" id="lesson-progress">${p.done}/${p.total} ejercicios completados</p>
      </header>
      <section class="card content">${l.content}</section>
      ${(l.examples || []).length ? `<section><h2>Ejemplos</h2><div id="examples"></div></section>` : ''}
      <section><h2>Ejercicios</h2><div id="exercises"></div></section>
      <nav class="pager">
        ${prev ? `<a class="btn" href="#/lesson/${esc(prev.id)}">← ${esc(prev.id)} ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a class="btn primary" href="#/lesson/${esc(next.id)}">${esc(next.id)} ${esc(next.title)} →</a>` : '<a class="btn primary" href="#/exam">Ir al simulacro →</a>'}
      </nav>`;
    const exHost = $('#examples');
    (l.examples || []).forEach((eg, n) => exHost.appendChild(renderExample(eg, n)));
    const host = $('#exercises');
    (l.exercises || []).forEach((ex, n) => host.appendChild(renderExercise(ex, n, l)));
  }

  function updateLessonProgress(l) {
    const el = $('#lesson-progress');
    if (el) { const p = lessonProgress(l); el.textContent = `${p.done}/${p.total} ejercicios completados`; }
  }

  // ------------------------------------------------------------------ examples

  function renderExample(eg, n) {
    const card = document.createElement('article');
    card.className = 'card example';
    let resultHtml;
    if (eg.run) {
      const db = E.createDb();
      try {
        const res = E.run(db, eg.code);
        resultHtml = `<pre class="result">${esc(formatResult(res))}</pre>${notesHtml(res)}`;
      } catch (e) {
        resultHtml = `<pre class="result error">${esc(errorLabel(e))}: ${esc(e.message)}</pre>`;
      }
    } else {
      resultHtml = `<pre class="result">${esc(eg.result)}</pre>`;
    }
    card.innerHTML = `
      <h3>Ejemplo ${n + 1}. ${esc(eg.title)}</h3>
      <pre class="code ${eg.lang === 'csharp' ? 'lang-cs' : ''}">${highlight(eg.code)}</pre>
      <p class="label">${eg.run ? 'Resultado (calculado sobre el dataset de la guía)' : 'Resultado esperado'}</p>
      ${resultHtml}
      ${eg.run ? '<div class="actions"><button class="btn small" data-console>Abrir en la consola</button></div>' : ''}`;
    const btn = card.querySelector('[data-console]');
    if (btn) btn.addEventListener('click', () => { sessionStorage.setItem(CONSOLE_KEY, eg.code); location.hash = '#/console'; });
    return card;
  }

  // ------------------------------------------------------------------ exercises

  const TYPE_LABEL = {
    choice: 'Opción múltiple',
    fill: 'Completar código',
    query: 'Escribe la consulta',
    practice: 'Práctica en Atlas / mongosh / C#',
  };

  function exerciseShell(ex, n) {
    const card = document.createElement('article');
    card.className = 'card exercise';
    card.id = 'ex-' + ex.id;
    card.innerHTML = `
      <div class="exercise-head">
        <span class="badge badge-${ex.type}">${TYPE_LABEL[ex.type]}${ex.multi ? ' · varias respuestas' : ''}</span>
        <span class="ex-num">Ejercicio ${n + 1}</span>
        <span class="status" data-status>${progress.done[ex.id] ? '✔ Completado' : ''}</span>
      </div>
      <div class="prompt">${ex.prompt}</div>
      ${ex.code ? `<pre class="code">${highlight(ex.code)}</pre>` : ''}
      <div class="ex-body"></div>`;
    return card;
  }

  function setSolved(card, ex, lesson) {
    if (!progress.done[ex.id]) markDone(ex.id);
    card.querySelector('[data-status]').textContent = '✔ Completado';
    card.classList.add('solved');
    updateLessonProgress(lesson);
  }

  function renderExercise(ex, n, lesson) {
    const card = exerciseShell(ex, n);
    if (progress.done[ex.id]) card.classList.add('solved');
    const body = card.querySelector('.ex-body');
    if (ex.type === 'choice') renderChoice(ex, body, card, lesson);
    else if (ex.type === 'fill') renderFill(ex, body, card, lesson);
    else if (ex.type === 'query') renderQuery(ex, body, card, lesson);
    else if (ex.type === 'practice') renderPractice(ex, body, card, lesson);
    return card;
  }

  function renderChoice(ex, body, card, lesson) {
    const multi = !!ex.multi;
    const nCorrect = ex.options.filter((o) => o.correct).length;
    body.innerHTML = `
      ${multi ? `<p class="muted">Elige ${nCorrect} respuestas y pulsa Comprobar.</p>` : '<p class="muted">Elige una respuesta.</p>'}
      <div class="options">
        ${ex.options.map((o, i) => `
          <label class="option" data-i="${i}">
            <input type="${multi ? 'checkbox' : 'radio'}" name="opt-${esc(ex.id)}" value="${i}">
            <span class="opt-text">${esc(o.text)}</span>
            <span class="why" hidden></span>
          </label>`).join('')}
      </div>
      <div class="actions">
        ${multi ? '<button class="btn primary" data-check>Comprobar</button>' : ''}
        <button class="btn" data-retry hidden>Reintentar</button>
      </div>
      <div class="feedback" aria-live="polite"></div>`;
    const grade = () => {
      const chosen = [...body.querySelectorAll('input:checked')].map((x) => Number(x.value));
      if (!chosen.length) return;
      const ok = ex.options.every((o, i) => o.correct === chosen.includes(i));
      body.querySelectorAll('.option').forEach((lab) => {
        const i = Number(lab.dataset.i);
        const o = ex.options[i];
        lab.classList.add(o.correct ? 'is-correct' : 'is-wrong');
        lab.classList.toggle('is-chosen', chosen.includes(i));
        const why = lab.querySelector('.why');
        why.hidden = false;
        why.textContent = (o.correct ? 'Correcta. ' : 'Incorrecta. ') + o.why;
        lab.querySelector('input').disabled = true;
      });
      body.querySelector('.feedback').innerHTML = ok
        ? '<p class="notice ok">¡Correcto!</p>'
        : `<p class="notice bad">${multi ? 'No es la combinación correcta.' : 'Respuesta incorrecta.'} Revisa la explicación de cada opción.</p>`;
      const check = body.querySelector('[data-check]');
      if (check) check.hidden = true;
      body.querySelector('[data-retry]').hidden = false;
      if (ok) setSolved(card, ex, lesson);
    };
    if (multi) body.querySelector('[data-check]').addEventListener('click', grade);
    else body.querySelectorAll('input').forEach((inp) => inp.addEventListener('change', grade));
    body.querySelector('[data-retry]').addEventListener('click', () => renderChoice(ex, body, card, lesson));
  }

  function renderFill(ex, body, card, lesson) {
    const parts = ex.template.split('___');
    let html = '';
    parts.forEach((p, i) => {
      html += highlight(p);
      if (i < parts.length - 1) {
        const width = Math.max(6, ...ex.answers[i].map((a) => a.length)) + 2;
        html += `<input class="blank" data-blank="${i}" size="${width}" aria-label="Hueco ${i + 1}" autocomplete="off" spellcheck="false">`;
      }
    });
    body.innerHTML = `
      <pre class="code fill">${html}</pre>
      <div class="actions">
        <button class="btn primary" data-check>Comprobar</button>
        <button class="btn" data-show>Ver solución</button>
      </div>
      <div class="feedback" aria-live="polite"></div>`;
    const clean = (s) => String(s).trim().replace(/^['"`]+|['"`]+$/g, '').replace(/\s+/g, ' ');
    const same = (a, b) => (ex.caseInsensitive ? normalize(clean(a)) === normalize(clean(b)) : clean(a) === clean(b));
    const check = () => {
      let all = true;
      body.querySelectorAll('.blank').forEach((inp) => {
        const answers = ex.answers[Number(inp.dataset.blank)];
        const ok = answers.some((a) => same(inp.value, a));
        inp.classList.toggle('ok', ok);
        inp.classList.toggle('bad', !ok);
        if (!ok) all = false;
      });
      body.querySelector('.feedback').innerHTML = all
        ? `<p class="notice ok">¡Correcto! ${esc(ex.explain)}</p>`
        : '<p class="notice bad">Hay huecos incorrectos (marcados en rojo).</p>';
      if (all) setSolved(card, ex, lesson);
    };
    body.querySelector('[data-check]').addEventListener('click', check);
    body.querySelectorAll('.blank').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } }));
    body.querySelector('[data-show]').addEventListener('click', () => {
      body.querySelector('.feedback').innerHTML = `<p class="notice info"><strong>Solución:</strong> ${ex.answers.map((a, i) => `hueco ${i + 1} = <code>${esc(a[0])}</code>`).join(', ')}. ${esc(ex.explain)}</p>`;
    });
  }

  function runForDisplay(ex, src) {
    const db = E.createDb();
    (ex.setup || []).forEach((s) => E.run(db, s));
    db.idCounter = 0;
    return E.run(db, src);
  }

  function renderQuery(ex, body, card, lesson) {
    const setupNote = (ex.setup || []).length
      ? `<p class="notice info">Antes de tu comando se ejecuta: <code>${ex.setup.map(esc).join('</code>, <code>')}</code></p>` : '';
    body.innerHTML = `
      ${setupNote}
      <textarea class="editor" spellcheck="false" rows="${Math.min(12, Math.max(3, (ex.starter || '').split('\n').length + 1))}" aria-label="Editor de consulta">${esc(ex.starter || '')}</textarea>
      <div class="actions">
        <button class="btn primary" data-check>Comprobar</button>
        <button class="btn" data-run>Ejecutar</button>
        <button class="btn" data-show>Ver solución</button>
        <button class="btn ghost" data-reset>Restablecer</button>
        <span class="hint">Ctrl+Enter = comprobar</span>
      </div>
      <div class="feedback" aria-live="polite"></div>`;
    const ta = body.querySelector('textarea');
    const fb = body.querySelector('.feedback');
    const showSolution = (lead) => {
      let expected = '';
      try { expected = formatResult(runForDisplay(ex, ex.solution)); } catch (e) { expected = e.message; }
      return `${lead || ''}
        <p class="label">Solución</p><pre class="code">${highlight(ex.solution)}</pre>
        <p class="label">Resultado de la solución</p><pre class="result">${esc(expected)}</pre>
        ${ex.explain ? `<p class="notice info">${esc(ex.explain)}</p>` : ''}
        <div class="actions"><button class="btn small" data-use>Copiar al editor</button></div>`;
    };
    const bindUse = () => {
      const b = fb.querySelector('[data-use]');
      if (b) b.addEventListener('click', () => { ta.value = ex.solution; ta.focus(); });
    };
    const check = () => {
      let r;
      try { r = E.evaluateExercise(ex, ta.value); } catch (e) { fb.innerHTML = `<p class="notice bad">${esc(e.message)}</p>`; return; }
      if (r.error) {
        if (r.unsupported) {
          fb.innerHTML = showSolution(`<p class="notice warn"><strong>No soportado:</strong> ${esc(r.error.message)} Compara tu consulta con la solución o pruébala en Atlas.</p>`);
          bindUse();
        } else {
          fb.innerHTML = `<p class="notice bad"><strong>${esc(errorLabel(r.error))}:</strong> ${esc(r.error.message)}</p>`;
        }
        return;
      }
      const userText = esc(formatResult(r.user));
      if (r.ok) {
        fb.innerHTML = `<p class="notice ok">¡Correcto!${r.mode === 'state' ? ' La colección queda igual que con la solución.' : ' El resultado coincide con el esperado.'}</p>
          <p class="label">Tu resultado</p><pre class="result">${userText}</pre>${notesHtml(r.user)}
          ${ex.explain ? `<p class="notice info">${esc(ex.explain)}</p>` : ''}`;
        setSolved(card, ex, lesson);
        return;
      }
      let diff = '';
      if (r.diff) {
        diff = `<div class="diff">
          ${r.diff.extra.length ? `<p class="label">Documentos que tu comando deja y la solución no</p><pre class="result">${esc(B.format(r.diff.extra))}</pre>` : ''}
          ${r.diff.missing.length ? `<p class="label">Documentos que la solución deja y tu comando no</p><pre class="result">${esc(B.format(r.diff.missing))}</pre>` : ''}
        </div>`;
      }
      fb.innerHTML = `<p class="notice bad">${esc(r.message || 'No coincide con el resultado esperado.')}</p>
        <div class="compare">
          <div><p class="label">Tu resultado</p><pre class="result">${userText}</pre></div>
          <div><p class="label">Resultado esperado</p><pre class="result">${esc(formatResult(r.expected))}</pre></div>
        </div>${diff}${notesHtml(r.user)}`;
    };
    body.querySelector('[data-check]').addEventListener('click', check);
    body.querySelector('[data-run]').addEventListener('click', () => {
      try {
        const res = runForDisplay(ex, ta.value);
        fb.innerHTML = `<p class="label">Resultado (sin corregir)</p><pre class="result">${esc(formatResult(res))}</pre>${notesHtml(res)}`;
      } catch (e) {
        fb.innerHTML = `<p class="notice ${e.name === 'UnsupportedError' ? 'warn' : 'bad'}"><strong>${esc(errorLabel(e))}:</strong> ${esc(e.message)}</p>`;
      }
    });
    body.querySelector('[data-show]').addEventListener('click', () => { fb.innerHTML = showSolution(); bindUse(); });
    body.querySelector('[data-reset]').addEventListener('click', () => { ta.value = ex.starter || ''; fb.innerHTML = ''; });
    enhanceEditor(ta, check);
  }

  function loadBlock(kind) {
    if (kind === 'guide') {
      return `<div class="load-block">
        <p class="label">Carga de datos (dataset de la guía)</p>
        <ol>
          <li><button class="btn small" data-download>Descargar mdb-guide-dataset.js</button> (también está en <code>data/mongosh-load.js</code>).</li>
          <li>Ejecuta: <code>mongosh "&lt;tu cadena de conexión&gt;" --file mdb-guide-dataset.js</code></li>
          <li>Crea la base de datos <code>mdb_guide</code> con las colecciones <code>movies</code> y <code>comments</code>. Entra con <code>use mdb_guide</code>.</li>
        </ol>
      </div>`;
    }
    if (kind === 'sample') {
      return `<div class="load-block">
        <p class="label">Carga de datos (Atlas Sample Dataset)</p>
        <p>En Atlas, menú <strong>…</strong> del cluster → <strong>Load Sample Dataset</strong>. Se crea la base de datos <code>sample_mflix</code> (ver <a href="#/lesson/5.1">lección 5.1</a>).</p>
      </div>`;
    }
    return '';
  }

  function renderPractice(ex, body, card, lesson) {
    const isCs = ex.lang === 'csharp';
    body.innerHTML = `
      ${loadBlock(ex.load)}
      <p class="label">Pasos</p>
      <ol class="steps">${ex.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <div class="actions">
        <button class="btn" data-show>Ver solución y resultado esperado</button>
        <button class="btn primary" data-done>${progress.done[ex.id] ? 'Hecho ✔ (desmarcar)' : 'Marcar como hecho'}</button>
      </div>
      <div class="solution" hidden>
        <p class="label">Solución</p>
        <pre class="code ${isCs ? 'lang-cs' : ''}">${highlight(ex.solution)}</pre>
        <p class="label">Resultado esperado para comparar</p>
        <pre class="result">${esc(ex.expected)}</pre>
        ${ex.runCheck ? '<p class="label">Resultado de la solución en el simulador de la guía</p><pre class="result" data-sim></pre>' : ''}
      </div>`;
    const dl = body.querySelector('[data-download]');
    if (dl) dl.addEventListener('click', downloadDatasetScript);
    body.querySelector('[data-show]').addEventListener('click', () => {
      const sol = body.querySelector('.solution');
      sol.hidden = !sol.hidden;
      const sim = body.querySelector('[data-sim]');
      if (sim && !sim.textContent) {
        try { sim.textContent = formatResult(E.run(E.createDb(), ex.solution)); } catch (e) { sim.textContent = e.message; }
      }
    });
    body.querySelector('[data-done]').addEventListener('click', (ev) => {
      if (progress.done[ex.id]) {
        markDone(ex.id, false);
        card.classList.remove('solved');
        card.querySelector('[data-status]').textContent = '';
        ev.target.textContent = 'Marcar como hecho';
        updateLessonProgress(lesson);
      } else {
        setSolved(card, ex, lesson);
        ev.target.textContent = 'Hecho ✔ (desmarcar)';
      }
    });
  }

  // ------------------------------------------------------------------ console

  let consoleDb = null;

  function renderConsole() {
    if (!consoleDb) consoleDb = E.createDb();
    const pending = sessionStorage.getItem(CONSOLE_KEY);
    sessionStorage.removeItem(CONSOLE_KEY);
    const samples = [
      "db.movies.find({ genres: 'Animation' }, { title: 1, year: 1, _id: 0 }).sort({ year: 1 })",
      "db.movies.aggregate([ { $unwind: '$genres' }, { $group: { _id: '$genres', total: { $sum: 1 } } }, { $sort: { total: -1 } } ])",
      "db.movies.updateOne({ title: 'Up' }, { $set: { rated: 'G' } })",
      "db.movies.find({ rated: 'R' }).explain()",
    ];
    main().innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Herramientas</p>
        <h1>Consola</h1>
        <p class="lead">Ejecuta comandos de mongosh sobre el dataset de la guía. Los cambios se mantienen hasta que reinicies los datos o recargues la página.</p>
      </header>
      <section class="card">
        <textarea class="editor" id="console-input" rows="8" spellcheck="false" aria-label="Comando">${esc(pending || samples[0])}</textarea>
        <div class="actions">
          <button class="btn primary" id="console-run">Ejecutar</button>
          <button class="btn" id="console-reset">Reiniciar datos</button>
          <span class="hint">Ctrl+Enter = ejecutar · se admiten varias instrucciones seguidas</span>
        </div>
        <div id="console-output" aria-live="polite"></div>
      </section>
      <section class="card">
        <h2 class="small">Ejemplos</h2>
        <div class="sample-list">${samples.map((s, i) => `<button class="btn small code-btn" data-sample="${i}">${esc(s)}</button>`).join('')}</div>
        <p class="muted">Colecciones disponibles: <span id="console-colls"></span></p>
      </section>`;
    const ta = $('#console-input');
    const out = $('#console-output');
    const showColls = () => { $('#console-colls').textContent = Object.keys(consoleDb.collections).map((n) => `${n} (${consoleDb.collections[n].docs.length})`).join(', '); };
    const run = () => {
      try {
        const res = E.run(consoleDb, ta.value);
        out.innerHTML = `<pre class="result">${esc(formatResult(res))}</pre>${notesHtml(res)}`;
      } catch (e) {
        out.innerHTML = `<p class="notice ${e.name === 'UnsupportedError' ? 'warn' : 'bad'}"><strong>${esc(errorLabel(e))}:</strong> ${esc(e.message)}</p>`;
      }
      showColls();
    };
    $('#console-run').addEventListener('click', run);
    $('#console-reset').addEventListener('click', () => { consoleDb = E.createDb(); out.innerHTML = '<p class="notice info">Datos reiniciados.</p>'; showColls(); });
    document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => { ta.value = samples[Number(b.dataset.sample)]; ta.focus(); }));
    enhanceEditor(ta, run);
    showColls();
  }

  // ------------------------------------------------------------------ dataset

  function fieldSummary(docs) {
    const fields = new Map();
    for (const d of docs) {
      for (const k of Object.keys(d)) {
        const v = d[k];
        let t;
        if (Array.isArray(v)) t = v.length && B.isPlainObject(v[0]) ? 'array de documentos' : 'array';
        else if (v === null) t = 'null';
        else if (B.isObjectId(v)) t = 'ObjectId';
        else if (B.isDate(v)) t = 'Date';
        else if (B.isPlainObject(v)) t = 'documento';
        else if (typeof v === 'number') t = Number.isInteger(v) ? 'int' : 'double';
        else t = typeof v === 'boolean' ? 'bool' : 'string';
        const f = fields.get(k) || { count: 0, types: new Set() };
        f.count++;
        f.types.add(t);
        fields.set(k, f);
      }
    }
    return fields;
  }

  function renderDataset() {
    const cols = MDB.dataset.collections;
    main().innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Datos</p>
        <h1>Dataset de la guía</h1>
        <p class="lead">${esc(MDB.dataset.description)} Las valoraciones, votos y premios son aproximados. El campo <code>reviews</code> no existe en sample_mflix: se añadió para practicar arrays de subdocumentos.</p>
        <div class="actions">
          <button class="btn primary" id="ds-download">Descargar script de carga para mongosh</button>
          <button class="btn" id="ds-copy">Copiar script</button>
        </div>
        <p class="muted">Uso: <code>mongosh "&lt;tu cadena de conexión&gt;" --file mdb-guide-dataset.js</code> crea la base de datos <code>mdb_guide</code>.</p>
      </header>
      ${Object.keys(cols).map((name) => {
        const docs = cols[name];
        const fields = fieldSummary(docs);
        return `<section class="card">
          <h2>${esc(name)} <span class="muted">(${docs.length} documentos)</span></h2>
          <table class="facts">
            <tr><th>Campo</th><th>Tipo</th><th>Presente en</th></tr>
            ${[...fields.entries()].map(([k, f]) => `<tr><td><code>${esc(k)}</code></td><td>${esc([...f.types].join(', '))}</td><td>${f.count}/${docs.length}</td></tr>`).join('')}
          </table>
          <details><summary>Ver los ${docs.length} documentos</summary><pre class="result">${esc(B.format(docs))}</pre></details>
        </section>`;
      }).join('')}`;
    $('#ds-download').addEventListener('click', downloadDatasetScript);
    $('#ds-copy').addEventListener('click', (ev) => copyText(E.toMongoshScript(), ev.target));
  }

  // ------------------------------------------------------------------ complements

  function renderComplements() {
    const rows = MDB.lessons.filter((l) => (l.complements || []).length);
    main().innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Transparencia</p>
        <h1>Temas marcados como Complemento</h1>
        <p class="lead">Contenido útil que no aparece en la guía oficial del examen. En las lecciones se muestra en recuadros o etiquetas <span class="tag-complement">Complemento</span>.</p>
      </header>
      <section class="card">
        <table class="facts">
          <tr><th>Lección</th><th>Complementos</th></tr>
          ${rows.map((l) => `<tr><td><a href="#/lesson/${esc(l.id)}">${esc(l.id)} ${esc(l.title)}</a></td><td><ul>${l.complements.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></td></tr>`).join('')}
          <tr><td>Simulador de la guía</td><td><ul><li>explain() simplificado del evaluador (planes COLLSCAN/IXSCAN/SORT aproximados)</li></ul></td></tr>
        </table>
      </section>`;
  }

  // ------------------------------------------------------------------ tests page

  function renderTests() {
    main().innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Calidad</p>
        <h1>Pruebas automáticas</h1>
        <p class="lead">Ejecuta <code>js/tests.js</code>: cobertura del temario, estructura de las lecciones, soluciones de todos los ejercicios frente al evaluador y a un oráculo independiente, ejemplos y semántica del motor. También se puede ejecutar con <code>node js/tests.js</code>.</p>
        <div class="actions"><button class="btn primary" id="run-tests">Ejecutar de nuevo</button></div>
      </header>
      <div id="test-output"></div>`;
    const run = () => {
      const out = $('#test-output');
      const t0 = performance.now();
      const r = MDB.runTests();
      const ms = Math.round(performance.now() - t0);
      const failed = r.results.filter((x) => !x.ok);
      out.innerHTML = `
        <section class="card"><h2>${r.passed}/${r.total} correctas · ${r.failed} fallidas <span class="muted">(${ms} ms)</span></h2>
        ${failed.length ? `<ul class="test-list">${failed.map((x) => `<li class="fail">✘ ${esc(x.name)}<div class="why">${esc(x.message)}</div></li>`).join('')}</ul>` : '<p class="notice ok">Todas las pruebas pasan.</p>'}
        <details><summary>Ver todas</summary><ul class="test-list">${r.results.map((x) => `<li class="${x.ok ? 'pass' : 'fail'}">${x.ok ? '✔' : '✘'} ${esc(x.name)}</li>`).join('')}</ul></details>
        </section>`;
    };
    $('#run-tests').addEventListener('click', run);
    run();
  }

  // ------------------------------------------------------------------ router

  function route() {
    const hash = location.hash || '#/';
    const parts = hash.replace(/^#\/?/, '').split('/');
    document.body.classList.remove('nav-open');
    setActiveNav(hash);
    switch (parts[0]) {
      case '': renderHome(); break;
      case 'lesson': renderLesson(decodeURIComponent(parts[1] || '')); break;
      case 'exam': MDB.Exam.render(main()); break;
      case 'console': renderConsole(); break;
      case 'dataset': renderDataset(); break;
      case 'complements': renderComplements(); break;
      case 'tests': renderTests(); break;
      default: renderHome();
    }
    const m = main();
    m.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ theme and boot

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const b = $('#theme-toggle');
    if (b) {
      b.textContent = theme === 'dark' ? '☀' : '☾';
      b.setAttribute('aria-label', theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    }
  }

  function boot() {
    let theme = null;
    try { theme = localStorage.getItem(THEME_KEY); } catch (e) { theme = null; }
    if (!theme) theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    applyTheme(theme);
    $('#theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    });
    $('#menu-toggle').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $('#nav-overlay').addEventListener('click', () => document.body.classList.remove('nav-open'));
    $('#search').addEventListener('input', (e) => applySearch(e.target.value));
    $('#reset-progress').addEventListener('click', resetProgress);
    renderSidebar();
    window.addEventListener('hashchange', route);
    route();
  }

  MDB.ui = { highlight, esc };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
