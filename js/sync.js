/*
 * sync.js — Optional cloud sync of the study progress with Firebase (Auth + Firestore).
 *
 * localStorage stays the source the app reads from, so the guide keeps working offline and
 * over file://. When the user signs in with Google, this module merges the local data with the
 * document users/{uid} in Firestore, keeps both in step and listens for changes made on
 * other devices. The Firebase SDK is loaded from Google's CDN only when a config exists.
 */
(function (root) {
  'use strict';
  const MDB = root.MDB = root.MDB || {};

  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
  const KEYS = {
    progress: 'mdbGuide.progress.v1',
    cards: 'mdbGuide.cards.v1',
    exams: 'mdbGuide.exams.v1',
    last: 'mdbGuide.last',
    meta: 'mdbGuide.sync.v1',
  };
  const PUSH_DELAY = 1200;

  const state = {
    status: 'off',        // off | unavailable | loading | signed-out | syncing | saved | saving | offline | error
    reason: '',
    user: null,
    ready: false,         // first merge done for the signed-in user
    fb: null,             // loaded SDK functions
    auth: null,
    db: null,
    unsubscribe: null,
    timer: null,
    lastRemote: null,
  };
  const listeners = new Set();

  // ------------------------------------------------------------------ local data

  const read = (key, fallback) => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  };

  function localPayload() {
    const progress = read(KEYS.progress, { done: {} });
    return {
      progress: { done: (progress && progress.done) || {} },
      cards: read(KEYS.cards, {}) || {},
      exams: read(KEYS.exams, []) || [],
      last: read(KEYS.last, null),
    };
  }

  function applyLocal(p) {
    write(KEYS.progress, { done: p.progress.done });
    write(KEYS.cards, p.cards);
    write(KEYS.exams, p.exams);
    if (p.last) write(KEYS.last, p.last);
  }

  function sameData(a, b) {
    const norm = (p) => JSON.stringify({
      done: Object.keys(p.progress.done).sort(),
      cards: Object.keys(p.cards).sort(),
      exams: p.exams.map((e) => [e.date, e.correct, e.total]),
      last: p.last || null,
    });
    return norm(a) === norm(b);
  }

  /** Union of both sides. A remote reset newer than this device's last sync discards local progress. */
  function merge(local, remote, meta) {
    const r = {
      progress: { done: (remote.progress && remote.progress.done) || {} },
      cards: remote.cards || {},
      exams: Array.isArray(remote.exams) ? remote.exams : [],
      last: remote.last || null,
      resetAt: remote.resetAt || 0,
    };
    const discardLocalProgress = r.resetAt && meta.lastSyncedAt && r.resetAt > meta.lastSyncedAt;
    const done = Object.assign({}, discardLocalProgress ? {} : local.progress.done, r.progress.done);
    const cards = Object.assign({}, local.cards, r.cards);
    const byDate = new Map();
    for (const e of local.exams.concat(r.exams)) if (e && e.date) byDate.set(e.date, e);
    const exams = [...byDate.values()].sort((a, b) => b.date - a.date).slice(0, 10);
    return { progress: { done }, cards, exams, last: local.last || r.last };
  }

  // ------------------------------------------------------------------ status

  function setStatus(status, reason = '') {
    state.status = status;
    state.reason = reason;
    listeners.forEach((fn) => { try { fn(getState()); } catch (e) { /* listener errors must not break sync */ } });
  }

  function getState() {
    return {
      status: state.status,
      reason: state.reason,
      user: state.user ? { name: state.user.displayName, email: state.user.email, photo: state.user.photoURL } : null,
    };
  }

  // ------------------------------------------------------------------ Firebase

  async function loadSdk() {
    const [app, auth, fs] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js'),
    ]);
    return { app, auth, fs };
  }

  function docRef() {
    return state.fb.fs.doc(state.db, 'users', state.user.uid);
  }

  async function push(extra = {}) {
    if (!state.user || !state.ready) return;
    clearTimeout(state.timer);
    const payload = Object.assign(localPayload(), { resetAt: (state.lastRemote && state.lastRemote.resetAt) || 0 }, extra, {
      updatedAt: state.fb.fs.serverTimestamp(),
      clientUpdatedAt: Date.now(),
    });
    setStatus(navigator.onLine === false ? 'offline' : 'saving');
    try {
      await state.fb.fs.setDoc(docRef(), payload);
      write(KEYS.meta, { uid: state.user.uid, lastSyncedAt: Date.now() });
      setStatus('saved');
    } catch (e) {
      setStatus('error', e.message);
    }
  }

  function handleSnapshot(snap) {
    if (snap.metadata.hasPendingWrites) return;
    const remote = snap.exists() ? snap.data() : {};
    state.lastRemote = remote;
    const meta = read(KEYS.meta, {});
    const local = localPayload();
    const merged = merge(local, remote, meta);
    const localChanged = !sameData(local, merged);
    if (localChanged) applyLocal(merged);
    const remoteView = merge({ progress: { done: {} }, cards: {}, exams: [], last: null }, remote, {});
    const firstSync = !state.ready;
    state.ready = true;
    write(KEYS.meta, { uid: state.user.uid, lastSyncedAt: Date.now() });
    if (localChanged && typeof MDB.sync.onRemoteApplied === 'function') MDB.sync.onRemoteApplied({ firstSync });
    if (!snap.exists() || !sameData(merged, remoteView)) push();
    else setStatus('saved');
  }

  async function onUser(user) {
    if (state.unsubscribe) { state.unsubscribe(); state.unsubscribe = null; }
    state.user = user;
    state.ready = false;
    state.lastRemote = null;
    if (!user) { setStatus('signed-out'); return; }
    const meta = read(KEYS.meta, {});
    if (meta.uid && meta.uid !== user.uid) {
      const keep = confirm('Este navegador tiene el progreso de otra cuenta. ¿Quieres combinarlo con la cuenta con la que acabas de entrar? (Cancelar = empezar con el progreso de esta cuenta)');
      if (!keep) {
        [KEYS.progress, KEYS.cards, KEYS.exams, KEYS.last].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
      }
      write(KEYS.meta, { uid: user.uid, lastSyncedAt: 0 });
    }
    setStatus('syncing');
    state.unsubscribe = state.fb.fs.onSnapshot(docRef(), handleSnapshot, (e) => setStatus('error', e.message));
  }

  async function init() {
    const config = MDB.firebaseConfig;
    if (!config || !config.apiKey) { setStatus('unavailable', 'not-configured'); return; }
    if (!/^https?:$/.test(location.protocol)) { setStatus('unavailable', 'file'); return; }
    setStatus('loading');
    try {
      state.fb = await loadSdk();
      const app = state.fb.app.initializeApp(config);
      state.auth = state.fb.auth.getAuth(app);
      state.db = state.fb.fs.getFirestore(app);
      try { await state.fb.auth.getRedirectResult(state.auth); } catch (e) { /* no pending redirect */ }
      state.fb.auth.onAuthStateChanged(state.auth, onUser);
      window.addEventListener('online', () => { if (state.user && state.ready) push(); });
      window.addEventListener('offline', () => { if (state.user) setStatus('offline'); });
    } catch (e) {
      setStatus('error', 'No se pudo cargar Firebase: ' + e.message);
    }
  }

  async function signIn() {
    if (!state.auth) return;
    const provider = new state.fb.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await state.fb.auth.signInWithPopup(state.auth, provider);
    } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
        await state.fb.auth.signInWithRedirect(state.auth, provider);
      } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
        setStatus('error', e.message);
      }
    }
  }

  async function signOut() {
    if (!state.auth) return;
    clearTimeout(state.timer);
    if (state.user && state.ready) await push();
    await state.fb.auth.signOut(state.auth);
  }

  /** Called by the app after every local change of synced data. */
  function notify() {
    if (!state.user || !state.ready) return;
    clearTimeout(state.timer);
    setStatus(navigator.onLine === false ? 'offline' : 'saving');
    state.timer = setTimeout(() => push(), PUSH_DELAY);
  }

  /** Called by the app after "Reiniciar progreso": the reset wins over other devices' older progress. */
  function reset() {
    if (!state.user || !state.ready) return;
    const at = Date.now();
    state.lastRemote = Object.assign({}, state.lastRemote, { resetAt: at });
    push({ resetAt: at });
  }

  MDB.sync = {
    init, signIn, signOut, notify, reset, getState, merge,
    subscribe: (fn) => { listeners.add(fn); fn(getState()); return () => listeners.delete(fn); },
    onRemoteApplied: null,
    KEYS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
