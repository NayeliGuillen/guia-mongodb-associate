/*
 * exam.js — Exam simulator: weighted random questions, timer, score by domain and review of mistakes.
 * The pool is data/questions.js plus the multiple-choice exercises of every lesson.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};
  const HISTORY_KEY = 'mdbGuide.exams.v1';

  /** Number of questions per module for an exam of n questions (largest remainder method). */
  function examQuotas(n) {
    const mods = MDB.modules.filter((m) => m.weight > 0);
    const total = mods.reduce((s, m) => s + m.weight, 0);
    const raw = mods.map((m) => ({ id: m.id, exact: (n * m.weight) / total }));
    raw.forEach((r) => { r.count = Math.floor(r.exact); });
    let left = n - raw.reduce((s, r) => s + r.count, 0);
    raw.slice().sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact))).forEach((r) => {
      if (left > 0) { r.count++; left--; }
    });
    const out = {};
    raw.forEach((r) => { out[r.id] = r.count; });
    return out;
  }

  /** All questions that can appear in the simulator. */
  function examPool() {
    const pool = MDB.questions.map((q) => Object.assign({ origin: 'Banco del simulacro' }, q));
    for (const l of MDB.lessons) {
      if (l.module === 0) continue;
      for (const ex of l.exercises || []) {
        if (ex.type !== 'choice') continue;
        pool.push({
          id: ex.id, module: l.module, objective: (l.objectives || [])[0], multi: ex.multi,
          prompt: ex.prompt, code: ex.code, options: ex.options, origin: `Lección ${l.id}`,
        });
      }
    }
    return pool;
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildExam(n) {
    const quotas = examQuotas(n);
    const pool = examPool();
    const chosen = [];
    const leftovers = [];
    for (const id of Object.keys(quotas)) {
      const mine = shuffle(pool.filter((q) => String(q.module) === id));
      chosen.push(...mine.slice(0, quotas[id]));
      leftovers.push(...mine.slice(quotas[id]));
    }
    // If a module had fewer questions than its quota, fill with other questions.
    const extra = shuffle(leftovers).slice(0, Math.max(0, n - chosen.length));
    return shuffle(chosen.concat(extra)).map((q) => ({
      q,
      order: shuffle(q.options.map((_, i) => i)),
      answer: [],
      flagged: false,
    }));
  }

  function isCorrect(item) {
    const correct = item.q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0).sort();
    const given = item.answer.slice().sort();
    return correct.length === given.length && correct.every((v, i) => v === given[i]);
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch (e) { return []; }
  }
  function saveHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 10))); } catch (e) { /* storage unavailable */ }
    if (MDB.sync) MDB.sync.notify();
  }

  // ------------------------------------------------------------------ UI

  const state = { exam: null, index: 0, endsAt: 0, timer: null, finished: null, mode: null };
  let host = null;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtTime = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const moduleTitle = (id) => (MDB.modules.find((m) => String(m.id) === String(id)) || {}).title || id;

  function render(container) {
    host = container;
    if (state.exam && !state.finished) renderQuestion();
    else if (state.finished) renderResults();
    else renderStart();
  }

  function renderStart() {
    const quotas = examQuotas(MDB.exam.questions);
    const pool = examPool();
    const history = loadHistory();
    host.innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Simulacro</p>
        <h1>Simulacro de examen</h1>
        <p class="lead">Preguntas al azar, ponderadas por el peso de cada dominio en el examen real (Exam Guide). Las preguntas de respuesta múltiple indican cuántas opciones elegir.</p>
      </header>
      <section class="card">
        <h2>Reparto de preguntas (examen completo)</h2>
        <table class="facts">
          <tr><th>Dominio</th><th>Peso</th><th>Preguntas</th><th>Disponibles en el banco</th></tr>
          ${Object.keys(quotas).map((id) => `<tr><td>${esc(moduleTitle(id))}</td><td>${MDB.modules.find((m) => String(m.id) === id).weight} %</td><td>${quotas[id]}</td><td>${pool.filter((q) => String(q.module) === id).length}</td></tr>`).join('')}
        </table>
        <p class="muted">MongoDB no publica el porcentaje necesario para aprobar; el resultado sirve para ver tus puntos débiles por dominio.</p>
        <div class="actions">
          <button class="btn primary" data-start="full">Examen completo: ${MDB.exam.questions} preguntas · ${MDB.exam.minutes} min</button>
          <button class="btn" data-start="quick">Rápido: 20 preguntas · 28 min</button>
        </div>
      </section>
      ${history.length ? `<section class="card"><h2>Últimos intentos</h2><table class="facts"><tr><th>Fecha</th><th>Modo</th><th>Resultado</th></tr>${history.map((h) => `<tr><td>${esc(new Date(h.date).toLocaleString('es'))}</td><td>${h.total} preguntas</td><td>${h.correct}/${h.total} (${Math.round((100 * h.correct) / h.total)} %)</td></tr>`).join('')}</table></section>` : ''}`;
    host.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => start(b.dataset.start)));
  }

  function start(mode) {
    const n = mode === 'full' ? MDB.exam.questions : 20;
    const minutes = mode === 'full' ? MDB.exam.minutes : 28;
    state.exam = buildExam(n);
    state.index = 0;
    state.mode = mode;
    state.finished = null;
    state.endsAt = Date.now() + minutes * 60000;
    clearInterval(state.timer);
    state.timer = setInterval(tick, 1000);
    renderQuestion();
  }

  function tick() {
    const left = state.endsAt - Date.now();
    const el = document.getElementById('exam-timer');
    if (el) {
      el.textContent = fmtTime(left);
      el.classList.toggle('warn', left < 5 * 60000);
    }
    if (left <= 0) finish(true);
  }

  function renderQuestion() {
    if (!host || !document.body.contains(host)) return;
    const item = state.exam[state.index];
    const q = item.q;
    const nCorrect = q.options.filter((o) => o.correct).length;
    const multi = nCorrect > 1;
    const answered = state.exam.filter((x) => x.answer.length).length;
    host.innerHTML = `
      <div class="exam-bar">
        <span>Pregunta <strong>${state.index + 1}</strong> de ${state.exam.length}</span>
        <span>${answered} respondidas</span>
        <span class="timer" id="exam-timer" aria-live="off">${fmtTime(state.endsAt - Date.now())}</span>
      </div>
      <section class="card exam-question">
        <p class="eyebrow">${esc(moduleTitle(q.module))}</p>
        <div class="prompt">${q.prompt}</div>
        ${q.code ? `<pre class="code">${MDB.ui.highlight(q.code)}</pre>` : ''}
        <p class="muted">${multi ? `Elige ${nCorrect} respuestas.` : 'Elige una respuesta.'}</p>
        <div class="options" role="${multi ? 'group' : 'radiogroup'}">
          ${item.order.map((i) => `
            <label class="option ${item.answer.includes(i) ? 'selected' : ''}">
              <input type="${multi ? 'checkbox' : 'radio'}" name="exam-opt" value="${i}" ${item.answer.includes(i) ? 'checked' : ''}>
              <span>${esc(q.options[i].text)}</span>
            </label>`).join('')}
        </div>
        <div class="actions">
          <button class="btn" data-nav="-1" ${state.index === 0 ? 'disabled' : ''}>← Anterior</button>
          <button class="btn" data-flag>${item.flagged ? `${MDB.icon('flagFilled')} Marcada para revisar` : `${MDB.icon('flag')} Marcar para revisar`}</button>
          ${state.index < state.exam.length - 1 ? '<button class="btn primary" data-nav="1">Siguiente →</button>' : '<button class="btn primary" data-finish>Terminar examen</button>'}
        </div>
      </section>
      <section class="card">
        <h2 class="small">Navegación</h2>
        <div class="palette">
          ${state.exam.map((x, i) => `<button class="pal ${i === state.index ? 'current' : ''} ${x.answer.length ? 'answered' : ''} ${x.flagged ? 'flagged' : ''}" data-go="${i}" aria-label="Pregunta ${i + 1}">${i + 1}</button>`).join('')}
        </div>
        <div class="actions"><button class="btn danger" data-finish>Terminar y corregir</button></div>
      </section>`;
    host.querySelectorAll('input[name="exam-opt"]').forEach((inp) => inp.addEventListener('change', () => {
      const v = Number(inp.value);
      if (multi) {
        item.answer = inp.checked ? item.answer.concat(v) : item.answer.filter((x) => x !== v);
      } else item.answer = [v];
      host.querySelectorAll('.option').forEach((o) => o.classList.toggle('selected', o.querySelector('input').checked));
      const pal = host.querySelector(`[data-go="${state.index}"]`);
      if (pal) pal.classList.toggle('answered', item.answer.length > 0);
    }));
    host.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => { state.index += Number(b.dataset.nav); renderQuestion(); }));
    host.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { state.index = Number(b.dataset.go); renderQuestion(); }));
    host.querySelector('[data-flag]').addEventListener('click', () => { item.flagged = !item.flagged; renderQuestion(); });
    host.querySelectorAll('[data-finish]').forEach((b) => b.addEventListener('click', () => {
      const blank = state.exam.filter((x) => !x.answer.length).length;
      if (blank && !confirm(`Tienes ${blank} pregunta(s) sin responder. ¿Terminar de todos modos?`)) return;
      finish(false);
    }));
  }

  function finish(timeout) {
    clearInterval(state.timer);
    const items = state.exam;
    const byModule = {};
    items.forEach((it) => {
      const m = it.q.module;
      byModule[m] = byModule[m] || { total: 0, correct: 0 };
      byModule[m].total++;
      if (isCorrect(it)) byModule[m].correct++;
    });
    const correct = items.filter(isCorrect).length;
    state.finished = { timeout, correct, total: items.length, byModule };
    const history = loadHistory();
    history.unshift({ date: Date.now(), correct, total: items.length });
    saveHistory(history);
    if (host && document.body.contains(host)) renderResults();
  }

  function renderResults() {
    const r = state.finished;
    const pct = Math.round((100 * r.correct) / r.total);
    const wrong = state.exam.filter((it) => !isCorrect(it));
    host.innerHTML = `
      <header class="page-head">
        <p class="eyebrow">Resultado</p>
        <h1>${r.correct} de ${r.total} correctas (${pct} %)</h1>
        ${r.timeout ? '<p class="notice warn">Se agotó el tiempo: el examen se corrigió automáticamente.</p>' : ''}
      </header>
      <section class="card">
        <h2>Por dominio</h2>
        ${Object.keys(r.byModule).sort().map((m) => {
          const d = r.byModule[m];
          const p = Math.round((100 * d.correct) / d.total);
          return `<div class="bar-row"><span>${esc(moduleTitle(m))}</span><div class="bar"><div style="width:${p}%"></div></div><span>${d.correct}/${d.total} · ${p} %</span></div>`;
        }).join('')}
        <div class="actions"><button class="btn primary" data-again>Nuevo simulacro</button></div>
      </section>
      <section>
        <h2>Repaso de fallos (${wrong.length})</h2>
        ${wrong.length ? wrong.map((it) => {
          const q = it.q;
          return `<article class="card review">
            <p class="eyebrow">${esc(moduleTitle(q.module))} · ${esc(q.origin)}${q.objective ? ` · objetivo ${esc(q.objective)}` : ''}</p>
            <div class="prompt">${q.prompt}</div>
            ${q.code ? `<pre class="code">${MDB.ui.highlight(q.code)}</pre>` : ''}
            <ul class="review-options">
              ${q.options.map((o, i) => `<li class="${o.correct ? 'is-correct' : ''} ${it.answer.includes(i) ? 'is-chosen' : ''}">
                ${MDB.icon(o.correct ? 'check' : 'x')} ${esc(o.text)}${it.answer.includes(i) ? ' <em>(tu respuesta)</em>' : ''}
                <div class="why">${esc(o.why)}</div></li>`).join('')}
            </ul>
            ${!it.answer.length ? '<p class="muted">No respondiste esta pregunta.</p>' : ''}
          </article>`;
        }).join('') : '<p class="card">¡Sin fallos!</p>'}
      </section>`;
    host.querySelector('[data-again]').addEventListener('click', () => { state.exam = null; state.finished = null; renderStart(); });
  }

  MDB.examQuotas = examQuotas;
  MDB.examPool = examPool;
  MDB.Exam = { render, isCorrect, buildExam, state };
})(typeof window !== 'undefined' ? window : globalThis);
