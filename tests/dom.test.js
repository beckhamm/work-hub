const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs'); const path = require('path');
const root = require('path').resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const errs = [];
  const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/scrollTo|navigation/i.test(e.message)) errs.push('jsdom ' + e.message); }); vc.on('error', m => errs.push('console ' + m));
  let html = fs.readFileSync(root + '/index.html', 'utf8').replace(/<script src="([^"]+)"><\/script>/g, (_, s) => `<script>${fs.readFileSync(path.join(root, s), 'utf8')}</script>`);
  const dom = new JSDOM(html, { url: 'http://localhost/#home', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {}; w.document.elementFromPoint = () => null; } });
  const w = dom.window, d = w.document, $ = s => d.querySelector(s);
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const go = async h => { w.location.hash = h; await sleep(60); };
  await sleep(150);
  const check = (c, m) => { if (!c) errs.push('FAIL ' + m); else console.log('ok', m); };
  check($('.starter'), 'empty hub shows starter card');
  check(d.documentElement.dir === 'rtl', 'Arabic RTL by default');
  click($('[data-act=seed]')); await sleep(60);
  check(w.WH.Store.list('projects').length === 9, '9 starter projects');
  await go('prefs'); click($('[data-act=sample]')); await sleep(60);
  check(w.WH.Store.list('tasks').length === 10, '10 sample tasks');
  await go('today');
  const inp = $('#qa-today'); inp.value = 'Send the deck tomorrow !1 #Reports'; inp.dispatchEvent(new w.Event('input', { bubbles: true }));
  check($('#qa-today-pv').textContent.length > 0, 'quick-add preview shows chips');
  inp.form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await sleep(60);
  const tk = w.WH.Store.list('tasks').find(x => x.title === 'Send the deck');
  check(tk && tk.priority === 1 && tk.projectId && tk.due, 'quick add parsed project, priority and date');
  // recurring completion
  const rec = w.WH.Store.list('tasks').find(x => x.recur === 'daily' && x.status !== 'done');
  const before = w.WH.Store.list('tasks').length;
  await go('tasks'); w.WH.Store.emit(); await sleep(60);
  const btn = d.querySelector(`.trow[data-id="${rec.id}"] .check`); check(btn, 'recurring task row rendered');
  click(btn); await sleep(60);
  check(w.WH.Store.get('tasks', rec.id).status === 'done' && w.WH.Store.list('tasks').length === before + 1, 'completing a recurring task schedules the next one');
  click($('#toast [data-act=undo]')); await sleep(60);
  check(w.WH.Store.get('tasks', rec.id).status !== 'done' && w.WH.Store.list('tasks').length === before, 'undo restores');
  // sheet
  const row = d.querySelector('.trow .tmain'); click(row); await sleep(60);
  check($('#sheet').classList.contains('on'), 'task sheet opens');
  const title = $('#f-title'); title.value = 'Renamed task'; title.dispatchEvent(new w.Event('input', { bubbles: true }));
  $('#f-stepin').value = 'A step'; $('#f-stepadd').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await sleep(60);
  const st = $('#f-status'); st.value = 'waiting'; st.dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(60);
  check(!$('#f-wait-w').hidden, 'waiting-on field shows for Waiting');
  click($('[data-act=close]')); await sleep(600);
  const ren = w.WH.Store.list('tasks').find(x => x.title === 'Renamed task');
  check(ren && ren.status === 'waiting' && ren.steps.some(s => s.t === 'A step'), 'sheet edits saved (title, step, status)');
  // palette
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); await sleep(40);
  check($('#pal').classList.contains('on'), 'Ctrl+K opens palette');
  const pi = $('#pal-in'); pi.value = 'renamed'; pi.dispatchEvent(new w.Event('input', { bubbles: true }));
  check($('#pal-res').textContent.includes('Renamed task'), 'palette finds task');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  // views render without errors
  for (const v of ['home', 'today', 'tasks', 'board', 'projects', 'prefs']) { await go(v); check($('#main .view'), 'view ' + v + ' renders'); }
  const pid = w.WH.Store.list('projects')[0].id; await go('p-' + pid); check($('.phead'), 'project page renders');
  click($('[data-act=rules]')); await sleep(30); $('#rules-ta').value = 'Totals must match\nSecond rule'; click($('[data-act=saverules]')); await sleep(60);
  check(d.querySelectorAll('.rules li').length === 2, 'project rules saved and listed');
  // english
  await go('prefs'); click($('[data-lang=en]')); await sleep(60);
  check(d.documentElement.dir === 'ltr' && $('h1').textContent === 'Settings', 'English toggle');
  // persistence
  const saved = JSON.parse(w.localStorage.getItem('workhub.v1'));
  check(saved.tasks.length === w.WH.Store.list('tasks').length, 'saved to this browser');
  // export shape and import
  const exp = w.WH.Store.exportAll(); check(exp.app === 'work-hub', 'export format');
  let bad = false; try { w.WH.Store.importAll({ foo: 1 }); } catch { bad = true; } check(bad, 'import rejects foreign files');
  // XSS safety
  w.WH.Store.put('tasks', { id: 'x1', title: '<img src=x onerror=alert(1)>', status: 'todo', priority: 3 }); await go('tasks'); await sleep(60);
  check(!d.querySelector('#main img'), 'titles are escaped');
  console.log('\nERRORS', JSON.stringify(errs, null, 1));
  process.exit(errs.length ? 1 : 0);
})();
