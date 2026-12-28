// Work Hub — data store.
// On claude.ai the data lives in the artifact's private per-user database and
// syncs between devices. Anywhere else it lives in this browser's localStorage.
// Nothing here is ever committed to git.
var WH = window.WH = window.WH || {};

(function () {
  const LS_KEY = 'workhub.v1';
  const KINDS = ['projects', 'tasks'];
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const Store = {
    mode: 'loading',          // 'loading' | 'sync' | 'local'
    slow: false,              // sync hasn't answered in 10 s
    confirmed: false,         // sync answered from the server, not a cache
    projects: new Map(),
    tasks: new Map(),
    localSnapshot: null,      // what this device had in localStorage
    _subs: new Set(),
    _db: null, _uid: null,
    _queue: new Map(), _active: 0, _waiters: [],
    _answered: { projects: false, tasks: false },
    _fresh: { projects: false, tasks: false },
    onError: null,
  };

  Store.subscribe = fn => { Store._subs.add(fn); return () => Store._subs.delete(fn); };
  let emitTimer = null;
  Store.emit = () => {
    if (emitTimer) return;
    emitTimer = requestAnimationFrame(() => { emitTimer = null; Store._subs.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); });
  };

  Store.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  Store.list = kind => [...Store[kind].values()];
  Store.get = (kind, id) => Store[kind].get(id);

  // ---------- local ----------
  function readLocal() {
    try { const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
  }
  function writeLocal() {
    if (Store.mode !== 'local') return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ v: 1, projects: Store.list('projects'), tasks: Store.list('tasks') }));
    } catch (e) { Store.onError && Store.onError(e); }
  }
  Store.startLocal = function () {
    Store.mode = 'local'; Store.confirmed = true; Store.slow = false;
    const data = Store.localSnapshot || { projects: [], tasks: [] };
    for (const k of KINDS) { Store[k] = new Map((data[k] || []).map(o => [o.id, o])); }
    Store.emit();
  };

  // ---------- sync ----------
  const col = kind => Store._db.collection(`data/users/${Store._uid}/lists/${kind}`);
  const qkey = (kind, id) => kind + '/' + id;

  Store.startSync = function (db, uid) {
    Store.localSnapshot = readLocal();
    Store._db = db; Store._uid = uid; Store.mode = 'sync'; Store.confirmed = false; Store.slow = false;
    for (const k of KINDS) { Store[k] = new Map(); Store._answered[k] = false; Store._fresh[k] = false; }
    const timer = setTimeout(() => { if (!Store.confirmed) { Store.slow = true; Store.emit(); } }, 10000);
    for (const kind of KINDS) {
      col(kind).onSnapshot(snap => {
        const next = new Map();
        for (const d of snap.docs) { if (d.exists) next.set(d.id, { ...d.data(), id: d.id }); }
        // Keep this device's edits that are still waiting to be written.
        for (const [key, entry] of Store._queue) {
          if (!key.startsWith(kind + '/') || !(entry.running || entry.next)) continue;
          const id = key.slice(kind.length + 1); const mine = Store[kind].get(id);
          if (mine) next.set(id, mine); else next.delete(id);
        }
        Store[kind] = next;
        Store._answered[kind] = true;
        if (!snap.metadata.fromCache) Store._fresh[kind] = true;
        if (KINDS.every(k => Store._fresh[k])) { Store.confirmed = true; Store.slow = false; clearTimeout(timer); }
        Store.emit();
      }, err => {
        clearTimeout(timer); Store.slow = true; Store.emit();
        Store.onError && Store.onError(err);
      });
    }
    Store.emit();
  };
  Store.ready = () => Store.mode === 'local' || (Store.mode === 'sync' && KINDS.every(k => Store._answered[k]));

  async function slot() {
    if (Store._active < 4) { Store._active++; return; }
    await new Promise(r => Store._waiters.push(r)); Store._active++;
  }
  function release() { Store._active--; const w = Store._waiters.shift(); if (w) w(); }

  function queueWrite(kind, id, op) {
    const key = qkey(kind, id);
    let e = Store._queue.get(key);
    if (!e) { e = { running: false, next: null }; Store._queue.set(key, e); }
    e.next = op;
    if (!e.running) pump(key, e);
  }
  async function pump(key, e) {
    e.running = true;
    while (e.next) {
      const op = e.next; e.next = null;
      await slot();
      try { await op(); }
      catch (err) {
        if (err && err.code === 'unavailable') {
          await sleep(300 + Math.random() * 700);
          try { await op(); } catch (err2) { Store.onError && Store.onError(err2); }
        } else { Store.onError && Store.onError(err); }
      } finally { release(); }
    }
    e.running = false;
    Store._queue.delete(key);
  }

  // ---------- public writes ----------
  Store.put = function (kind, obj) {
    const now = new Date().toISOString();
    const item = { ...obj, updatedAt: now };
    if (!item.createdAt) item.createdAt = now;
    Store[kind].set(item.id, item);
    if (Store.mode === 'sync') {
      queueWrite(kind, item.id, () => { const cur = Store[kind].get(item.id); return cur ? col(kind).doc(item.id).set(clean(cur)) : Promise.resolve(); });
    } else writeLocal();
    Store.emit();
    return item;
  };
  Store.remove = function (kind, id) {
    Store[kind].delete(id);
    if (Store.mode === 'sync') queueWrite(kind, id, () => col(kind).doc(id).delete());
    else writeLocal();
    Store.emit();
  };
  function clean(o) { const c = JSON.parse(JSON.stringify(o)); delete c.id; return c; }

  Store.exportAll = () => ({ app: 'work-hub', version: 1, exportedAt: new Date().toISOString(), projects: Store.list('projects'), tasks: Store.list('tasks') });
  Store.importAll = function (data) {
    if (!data || data.app !== 'work-hub' || !Array.isArray(data.tasks) || !Array.isArray(data.projects)) throw new Error('bad');
    let n = 0;
    for (const k of KINDS) for (const o of data[k]) {
      if (!o || typeof o.id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(o.id)) continue;
      Store.put(k, o); n++;
    }
    return n;
  };
  Store.hasLocalLeftovers = () => Store.mode === 'sync' && !!Store.localSnapshot &&
    ((Store.localSnapshot.tasks || []).length + (Store.localSnapshot.projects || []).length) > 0;
  Store.moveLocalIntoSync = function () {
    const snap = Store.localSnapshot; if (!snap) return 0;
    let n = 0;
    for (const k of KINDS) for (const o of (snap[k] || [])) { if (!Store[k].has(o.id)) { Store.put(k, o); n++; } }
    try { localStorage.setItem(LS_KEY + '.moved', JSON.stringify(snap)); localStorage.removeItem(LS_KEY); } catch {}
    Store.localSnapshot = null; Store.emit();
    return n;
  };

  // ---------- boot ----------
  Store.init = async function () {
    Store.localSnapshot = readLocal();
    const claude = window.claude;
    if (!claude || typeof claude.use !== 'function') { Store.startLocal(); return; }
    Store.mode = 'loading'; Store.emit();
    const fallback = setTimeout(() => { if (Store.mode === 'loading') Store.startLocal(); }, 12000);
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = user && typeof user.id === 'function' ? await user.id() : null;
      clearTimeout(fallback);
      if (db && uid) Store.startSync(db, uid);
      else if (Store.mode === 'loading') Store.startLocal();
    } catch (e) {
      clearTimeout(fallback);
      if (Store.mode === 'loading') Store.startLocal();
    }
  };

  WH.Store = Store;
})();
