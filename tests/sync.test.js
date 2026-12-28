// Fake claude db to exercise the sync path of store.js.
const { JSDOM } = require('jsdom'); const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const shared = new Map(); const listeners = new Map(); let writes = 0;
  const notify = col => { for (const cb of listeners.get(col) || []) cb(snap(col)); };
  const snap = col => { const docs = [...shared].filter(([k]) => k.startsWith(col + '/') && k.slice(col.length + 1).indexOf('/') < 0).map(([k, v]) => ({ id: k.slice(col.length + 1), exists: true, data: () => Object.freeze({ ...v }) })); return { docs, metadata: { fromCache: false, hasPendingWrites: false } }; };
  const db = { collection: col => ({ onSnapshot(cb) { (listeners.get(col) || listeners.set(col, []).get(col)).push(cb); setTimeout(() => cb(snap(col)), 20); return () => {}; },
    doc: id => ({ set: async v => { writes++; await sleep(10); shared.set(col + '/' + id, v); notify(col); }, delete: async () => { await sleep(10); shared.delete(col + '/' + id); notify(col); } }) }) };
  const mk = () => { const w = new JSDOM('<!doctype html><body>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
    w.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : null };
    for (const f of ['i18n', 'nlp', 'store']) w.eval(fs.readFileSync(`${require('path').resolve(__dirname, '../js')}/${f}.js`, 'utf8')); return w; };
  const A = mk(), B = mk();
  await A.WH.Store.init(); await B.WH.Store.init(); await sleep(80);
  const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) process.exitCode = 1; };
  ok(A.WH.Store.mode === 'sync' && A.WH.Store.confirmed, 'device A synced');
  A.WH.Store.put('tasks', { id: 't1', title: 'from phone', status: 'todo' }); await sleep(80);
  ok(B.WH.Store.get('tasks', 't1')?.title === 'from phone', 'device B sees task from device A');
  for (let i = 0; i < 5; i++) B.WH.Store.put('tasks', { ...B.WH.Store.get('tasks', 't1'), title: 'edit ' + i });
  await sleep(150);
  ok(A.WH.Store.get('tasks', 't1').title === 'edit 4' && writes <= 4, `rapid edits coalesce (writes=${writes})`);
  ok(!JSON.stringify([...shared.values()]).includes('"id"'), 'documents stored without duplicate id field');
  A.WH.Store.remove('tasks', 't1'); await sleep(80);
  ok(!B.WH.Store.get('tasks', 't1'), 'delete reaches device B');
})();
