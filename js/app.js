// Work Hub — Phase 1: projects, tasks (list, board, today), home tiles, command palette.
{
  const S = WH.Store, D = WH.date;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

  // ---------- state ----------
  const ui = {
    lang: LS.get('workhub.lang', 'ar'),
    view: 'home', projectId: null,
    taskMode: LS.get('workhub.taskMode', 'list'),
    filter: 'open', proj: 'all',
    sheetId: null, rulesEdit: false, pendingRender: false,
  };
  const STATUSES = ['inbox', 'todo', 'doing', 'waiting', 'done', 'someday'];
  const BOARD_COLS = ['inbox', 'todo', 'doing', 'waiting', 'done'];
  const ST_COLOR = { inbox: 'var(--slate)', todo: 'var(--sky)', doing: 'var(--ember)', waiting: 'var(--amber)', done: 'var(--teal)', someday: 'var(--violet)' };
  const COLORS = ['ember', 'cobalt', 'teal', 'rose', 'lime', 'sky', 'amber', 'violet', 'slate'];
  const t = k => (WH.STR[ui.lang] && WH.STR[ui.lang][k]) ?? WH.STR.en[k] ?? k;
  const loc = () => ui.lang === 'ar' ? 'ar-EG' : 'en-GB';

  // ---------- icons ----------
  const IP = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    today: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tasks: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
    board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
    projects: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    prefs: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', rep: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    steps: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>', pin: '<path d="M12 17v5M5 17h14l-2-5V5h1V3H6v2h1v7z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', lang: '<path d="M4 5h9M8 3v2M5 9c1.5 4 4.5 6 7 7M12 5c-1 5-4 9-8 11"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
    down: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', up: '<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    check: '<path d="M5 12l5 5L20 7"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-6 6-6 9-1-1-2-2-2-4-1 2-1 4-1 7 0 4 3 7 7 7z"/>',
  };
  const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${IP[n] || ''}</svg>`;

  // ---------- helpers ----------
  const todayISO = () => D.todayISO();
  const dayDiff = iso => Math.round((D.parseISO(iso) - D.today0()) / 864e5);
  const isOpen = tk => tk.status !== 'done';
  const projOf = tk => tk.projectId ? S.get('projects', tk.projectId) : null;
  const pName = p => p ? ((ui.lang === 'ar' && p.nameAr) ? p.nameAr : p.name) || '—' : t('noProject');
  const pColor = p => `var(--${p && COLORS.includes(p.color) ? p.color : 'slate'})`;
  const projects = () => S.list('projects').filter(p => p.status !== 'archived').sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt)));
  const tasks = () => S.list('tasks');
  const byPrioDue = (a, b) => (a.priority || 3) - (b.priority || 3) || (a.due || '9999').localeCompare(b.due || '9999') || String(a.createdAt).localeCompare(String(b.createdAt));
  const startOfWeek = () => { const d = D.today0(); const back = (d.getDay() + 1) % 7; return D.addDays(d, -back); }; // week starts Saturday
  const doneDay = tk => tk.doneAt ? D.iso(new Date(tk.doneAt)) : null;

  function dueLabel(iso) {
    const n = dayDiff(iso);
    if (n === 0) return ui.lang === 'ar' ? 'النهارده' : 'Today';
    if (n === 1) return ui.lang === 'ar' ? 'بكرة' : 'Tomorrow';
    if (n === -1) return ui.lang === 'ar' ? 'امبارح' : 'Yesterday';
    const d = D.parseISO(iso);
    if (n > 1 && n < 7) return d.toLocaleDateString(loc(), { weekday: 'long' });
    if (n < -1 && n > -7) return ui.lang === 'ar' ? `من ${-n} أيام` : `${-n} days ago`;
    return d.toLocaleDateString(loc(), { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
  }
  function dueChip(tk) {
    if (!tk.due) return '';
    const n = dayDiff(tk.due); const cls = tk.status === 'done' ? '' : n < 0 ? 'red' : n === 0 ? 'amber' : n <= 2 ? 'sky' : '';
    return `<span class="chip ${cls}">${ic('cal')}${esc(dueLabel(tk.due))}</span>`;
  }
  function metaChips(tk, opts = {}) {
    const p = projOf(tk); const out = [];
    if (!opts.noProject && p) out.push(`<span class="chip" style="--c:${pColor(p)}"><i></i>${esc(pName(p))}</span>`);
    if ((tk.priority || 3) <= 2 && tk.status !== 'done') out.push(`<span class="chip ${tk.priority === 1 ? 'red' : 'amber'}">${esc(t('pr_' + tk.priority))}</span>`);
    out.push(dueChip(tk));
    if (tk.status === 'waiting' && tk.waitingOn) out.push(`<span class="chip amber">${ic('user')}${esc(tk.waitingOn)}</span>`);
    if (tk.steps && tk.steps.length) out.push(`<span class="chip">${ic('steps')}${tk.steps.filter(s => s.done).length}/${tk.steps.length}</span>`);
    if (tk.recur && tk.recur !== 'none') out.push(`<span class="chip">${ic('rep')}${esc(t('rc_' + tk.recur))}</span>`);
    if (opts.status) out.push(`<span class="chip" style="--c:${ST_COLOR[tk.status]}"><i></i>${esc(t('st_' + tk.status))}</span>`);
    for (const tg of (tk.tags || []).slice(0, 3)) out.push(`<span class="chip">#${esc(tg)}</span>`);
    return out.join('');
  }
  const row = (tk, opts = {}) => `
    <div class="trow ${tk.status === 'done' ? 'done' : ''}" data-id="${esc(tk.id)}">
      <span class="pbar p${tk.priority || 3}" title="${esc(t('pr_' + (tk.priority || 3)))}"></span>
      <button class="check ${tk.priority <= 2 ? 'p' + tk.priority : ''}" data-act="toggle" aria-label="${esc(t('completed'))}"><svg viewBox="0 0 24 24">${IP.check}</svg></button>
      <button class="tmain" data-act="open"><span class="ttl">${esc(tk.title || '—')}</span><span class="meta">${metaChips(tk, opts)}</span></button>
    </div>`;
  const group = (title, list, opts = {}) => list.length ? `<section class="group"><h3 class="group-h ${opts.red ? 'red' : ''}">${esc(title)} <span class="c">${list.length}</span></h3><div class="rows">${list.map(x => row(x, opts)).join('')}</div></section>` : '';

  // ---------- task actions ----------
  function newTask(fields = {}) {
    return S.put('tasks', { id: S.id(), title: '', projectId: null, priority: 3, status: 'todo', due: null, waitingOn: '', steps: [], notes: '', tags: [], recur: 'none', order: Date.now(), ...fields });
  }
  function matchProject(hint) {
    if (!hint) return null; const h = hint.toLowerCase();
    const ps = projects();
    return (ps.find(p => [p.name, p.nameAr].some(n => n && n.toLowerCase() === h)) ||
      ps.find(p => [p.name, p.nameAr].some(n => n && n.toLowerCase().startsWith(h))) ||
      ps.find(p => [p.name, p.nameAr].some(n => n && n.toLowerCase().includes(h))) || null);
  }
  function quickCreate(text, base = {}) {
    const q = WH.parseQuick(text); if (!q.title) return null;
    const p = matchProject(q.projectHint);
    const f = { title: q.title, ...base };
    if (q.due) f.due = q.due; if (q.priority) f.priority = q.priority; if (p) f.projectId = p.id;
    if (q.waitingOn) { f.waitingOn = q.waitingOn; f.status = 'waiting'; }
    if (q.recur) { f.recur = q.recur; if (!f.due) f.due = todayISO(); }
    if (q.tags.length) f.tags = q.tags;
    if (!f.status) f.status = (f.projectId || f.due) ? 'todo' : 'inbox';
    const tk = newTask(f); toast(t('created'), () => S.remove('tasks', tk.id)); return tk;
  }
  function nextDue(iso, recur) {
    const d = iso ? D.parseISO(iso) : D.today0();
    if (recur === 'daily') return D.iso(D.addDays(d, 1));
    if (recur === 'weekly') return D.iso(D.addDays(d, 7));
    if (recur === 'monthly') { const x = new Date(d); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + 1); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return D.iso(x); }
    return null;
  }
  function setStatus(tk, status) {
    if (tk.status === status) return;
    const prev = { ...tk };
    const upd = { ...tk, status };
    if (status === 'done') upd.doneAt = new Date().toISOString(); else delete upd.doneAt;
    S.put('tasks', upd);
    let spawned = null;
    if (status === 'done' && tk.recur && tk.recur !== 'none') {
      let due = nextDue(tk.due, tk.recur); while (due && due < todayISO()) due = nextDue(due, tk.recur);
      spawned = newTask({ ...tk, id: S.id(), status: 'todo', due, doneAt: undefined, createdAt: undefined, steps: (tk.steps || []).map(s => ({ ...s, done: false })) });
    }
    if (status === 'done') toast(spawned ? t('nextRepeat') : t('completed'), () => { S.put('tasks', prev); if (spawned) S.remove('tasks', spawned.id); });
    else if (prev.status === 'done') toast(t('reopened'));
  }
  function toggle(id, btn) {
    const tk = S.get('tasks', id); if (!tk) return;
    if (btn) { btn.classList.add('pop'); }
    setStatus(tk, tk.status === 'done' ? 'todo' : 'done');
  }

  // ---------- shell ----------
  const NAV = ['home', 'today', 'tasks', 'board', 'projects'];
  function shell() {
    document.documentElement.lang = ui.lang; document.documentElement.dir = ui.lang === 'ar' ? 'rtl' : 'ltr';
    const counts = counters();
    $('#rail').innerHTML = `
      <div class="brand"><span class="mark"><i></i><i></i><i></i><i></i><img class="logo" src="icons/logo.svg" alt=""></span>${esc(t('appName'))}</div>
      ${NAV.map(v => `<a class="nav" href="#${v}" ${cur(v)}>${ic(v)}<span>${esc(t(v))}</span>${v === 'today' && counts.today ? `<span class="n">${counts.today}</span>` : ''}${v === 'tasks' && counts.inbox ? `<span class="n">${counts.inbox}</span>` : ''}</a>`).join('')}
      <a class="nav" href="#prefs" ${cur('prefs')}>${ic('prefs')}<span>${esc(t('settings'))}</span></a>
      <div class="spacer"></div>
      <button class="nav" data-act="palette">${ic('search')}<span>${esc(t('search').split(' ')[0])}</span><span class="n kbd">Ctrl K</span></button>
      <div class="syncdot ${S.mode}"><i></i>${S.mode === 'sync' ? (ui.lang === 'ar' ? 'متزامن' : 'Synced') : S.mode === 'local' ? (ui.lang === 'ar' ? 'على الجهاز ده' : 'This device') : '…'}</div>`;
    $('#tabbar').innerHTML = NAV.map(v => `<a href="#${v}" ${cur(v)}>${ic(v)}<span>${esc(t(v))}</span></a>`).join('');
    $('#fab').setAttribute('aria-label', t('newTask'));
  }
  const cur = v => (ui.view === v || (v === 'projects' && ui.view === 'project')) ? 'aria-current="page"' : '';

  function counters() {
    const td = todayISO(); const all = tasks();
    return { today: all.filter(x => isOpen(x) && x.due && x.due <= td).length, inbox: all.filter(x => x.status === 'inbox').length };
  }

  function top(title, sub = '', acts = '') {
    return `<header class="top"><div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>
      <div class="acts">${acts}<button class="btn icon" data-act="palette" aria-label="${esc(t('search'))}">${ic('search')}</button>
      <button class="btn pri wide-only" data-act="new">${ic('plus')}${esc(t('newTask'))}</button></div></header>`;
  }
  const quickBox = (id, base = '') => `<form class="quick" data-quick="${esc(base)}"><input id="${id}" autocomplete="off" enterkeyhint="done" placeholder="${esc(t('quickAdd'))}" aria-label="${esc(t('newTask'))}"><button class="btn pri icon" aria-label="${esc(t('add'))}">${ic('plus')}</button></form><div class="preview" id="${id}-pv"></div>`;

  // ---------- views ----------
  function vHome() {
    const td = todayISO(); const all = tasks(); const open = all.filter(isOpen);
    const h = new Date().getHours();
    const greet = h < 12 ? t('greetMorning') : h < 17 ? t('greetAfternoon') : t('greetEvening');
    const dueToday = open.filter(x => x.due === td);
    const overdue = open.filter(x => x.due && x.due < td);
    const doneToday = all.filter(x => x.status === 'done' && doneDay(x) === td);
    const ringTotal = dueToday.length + overdue.length + doneToday.length;
    const pct = ringTotal ? doneToday.length / ringTotal : 0;
    const waiting = open.filter(x => x.status === 'waiting');
    const inbox = open.filter(x => x.status === 'inbox');
    const sow = startOfWeek();
    const week = [...Array(7)].map((_, i) => D.iso(D.addDays(sow, i)));
    const perDay = week.map(d => all.filter(x => x.status === 'done' && doneDay(x) === d).length);
    const doneWeek = perDay.reduce((a, b) => a + b, 0); const maxDay = Math.max(1, ...perDay);
    const upcoming = open.filter(x => x.due && x.due > td && dayDiff(x.due) <= 14).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    let streak = 0; for (let i = 0; i < 400; i++) { const d = D.iso(D.addDays(D.today0(), -i)); if (all.some(x => x.status === 'done' && doneDay(x) === d)) streak++; else if (i > 0) break; }
    const focus = [...overdue, ...dueToday].sort(byPrioDue).slice(0, 4);
    const r = 54, C = 2 * Math.PI * r;
    const dayNames = week.map(d => D.parseISO(d).toLocaleDateString(loc(), { weekday: 'narrow' }));
    const ps = projects();
    let k = 0;
    const start = !ps.length && S.confirmed ? starter() : '';
    return `<div class="view">${top(greet, new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }))}${banner()}${start}
      <div class="tiles">
        <a class="tile hero" href="#today" style="--k:${k++}">
          <h3>${esc(t('today'))}</h3>
          <h2>${focus.length ? `${dueToday.length + overdue.length} ${esc(t('tasksLeft'))}` : esc(t('allClear'))}</h2>
          <div class="hero-row">
            <svg class="ring" viewBox="0 0 132 132" role="img" aria-label="${doneToday.length} ${esc(t('of'))} ${ringTotal}"><circle class="bg" cx="66" cy="66" r="${r}"/><circle class="fg" cx="66" cy="66" r="${r}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - pct)}" transform="rotate(-90 66 66)"/><text x="66" y="66">${Math.round(pct * 100)}%</text></svg>
            <ul>${focus.map(x => `<li><b></b><span>${esc(x.title)}</span></li>`).join('') || `<li><span>${esc(t('allClear'))}</span></li>`}</ul>
          </div>
        </a>
        <a class="tile t-cobalt" href="#today" style="--k:${k++}"><h3>${esc(t('overdue'))}</h3><div class="big">${overdue.length}</div><div class="cap">${esc(t('dueToday'))}: ${dueToday.length}</div></a>
        <a class="tile" href="#tasks" data-filter="waiting" style="--k:${k++}"><h3>${esc(t('waiting'))}</h3><div class="big">${waiting.length}</div>
          <ul class="mini">${waiting.slice(0, 2).map(x => `<li><span>${esc(x.title)}</span><span class="when">${esc(x.waitingOn || '')}</span></li>`).join('')}</ul></a>
        <a class="tile t-ink" href="#tasks" data-filter="done" style="--k:${k++}"><h3>${esc(t('doneWeek'))}</h3><div class="big">${doneWeek}</div>
          <div class="bars">${perDay.map((n, i) => `<i style="height:${Math.max(6, n / maxDay * 100)}%;--k:${i}"></i>`).join('')}</div><div class="bars-l">${dayNames.map(n => `<span>${esc(n)}</span>`).join('')}</div></a>
        <a class="tile t-teal" href="#tasks" data-filter="inbox" style="--k:${k++}"><h3>${esc(t('inbox'))}</h3><div class="big">${inbox.length}</div><div class="cap">${ic('flame')} ${streak} ${esc(t('streak'))}</div></a>
        <a class="tile wide" href="#tasks" data-filter="upcoming" style="--k:${k++}"><h3>${esc(t('upcoming'))}</h3>
          <ul class="mini">${upcoming.map(x => `<li><span>${esc(x.title)}</span><span class="when">${esc(dueLabel(x.due))}</span></li>`).join('') || `<li><span>${esc(t('nothingHere'))}</span></li>`}</ul></a>
      </div>
      ${ps.length ? `<div class="section-h"><h2>${esc(t('projects'))}</h2><a href="#projects">${esc(t('all'))} ${ic('arrow')}</a></div>
      <div class="blade">${ps.map(p => projTile(p, k++)).join('')}</div>` : ''}
    </div>`;
  }
  function projStats(p) {
    const list = tasks().filter(x => x.projectId === p.id);
    const done = list.filter(x => x.status === 'done').length;
    return { total: list.length, done, open: list.length - done, pct: list.length ? done / list.length : 0 };
  }
  function projTile(p, k) {
    const s = projStats(p);
    return `<a class="tile ptile" href="#p-${esc(p.id)}" style="background:${pColor(p)};border-color:transparent;--k:${k}">
      <div class="pname">${esc(pName(p))}</div>
      <div class="pmeta"><span>${s.open} ${esc(t('openTasks'))}</span><span>${Math.round(s.pct * 100)}% ${esc(t('progress'))}</span></div>
      <div class="meter"><i style="width:${Math.round(s.pct * 100)}%"></i></div></a>`;
  }
  function starter() {
    return `<section class="starter"><div><h2>${esc(t('starterTitle'))}</h2><p>${esc(t('starterBody'))}</p>
      <div class="row" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="seed">${esc(t('starterBtn'))}</button></div></div>
      <div class="tgrid">${WH.STARTER_PROJECTS.map((p, i) => `<i style="background:var(--${p.color});--k:${i}"></i>`).join('')}<img class="logo" src="icons/logo.svg" alt=""></div></section>`;
  }
  function banner() {
    if (S.mode === 'sync' && S.slow) return `<div class="banner">${esc(t('syncSlow'))}</div>`;
    return '';
  }

  function vToday() {
    const td = todayISO(); const open = tasks().filter(isOpen);
    const overdue = open.filter(x => x.due && x.due < td).sort(byPrioDue);
    const today = open.filter(x => x.due === td && x.status !== 'waiting').sort(byPrioDue);
    const doing = open.filter(x => x.status === 'doing' && (!x.due || x.due > td)).sort(byPrioDue);
    const waiting = open.filter(x => x.status === 'waiting' && !(x.due && x.due < td)).sort(byPrioDue);
    const done = tasks().filter(x => x.status === 'done' && doneDay(x) === td);
    const body = group(t('overdue'), overdue, { red: true }) + group(t('dueToday'), today) + group(t('inProgress'), doing) + group(t('waiting'), waiting) + group(t('completed'), done);
    return `<div class="view">${top(t('today'), new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }))}${banner()}
      ${quickBox('qa-today', 'today')}${body || `<div class="empty">${esc(t('allClear'))}</div>`}</div>`;
  }

  const FILTERS = ['open', 'inbox', 'todo', 'doing', 'waiting', 'upcoming', 'someday', 'done', 'all'];
  function filterLabel(f) { return f === 'open' ? (ui.lang === 'ar' ? 'المفتوحة' : 'Open') : f === 'all' ? t('all') : f === 'upcoming' ? (ui.lang === 'ar' ? 'الجاي' : 'Upcoming') : t('st_' + f); }
  function taskBar(board) {
    const ps = projects();
    return `<div class="bar">
      <div class="seg" role="group"><button data-mode="list" aria-pressed="${!board}">${esc(t('list'))}</button><button data-mode="board" aria-pressed="${board}">${esc(t('kanban'))}</button></div>
      <select class="sel" id="projfilter" aria-label="${esc(t('project'))}"><option value="all">${esc(t('filterProject'))}</option>${ps.map(p => `<option value="${esc(p.id)}" ${ui.proj === p.id ? 'selected' : ''}>${esc(pName(p))}</option>`).join('')}<option value="none" ${ui.proj === 'none' ? 'selected' : ''}>${esc(t('noProject'))}</option></select>
    </div>`;
  }
  const inProj = x => ui.proj === 'all' || (ui.proj === 'none' ? !x.projectId : x.projectId === ui.proj);

  function vTasks() {
    const all = tasks().filter(inProj); const td = todayISO();
    const f = ui.filter; let body = '';
    if (f === 'upcoming') {
      const list = all.filter(x => isOpen(x) && x.due).sort((a, b) => a.due.localeCompare(b.due) || byPrioDue(a, b));
      const by = new Map(); for (const x of list) { const key = x.due < td ? 'overdue' : x.due; if (!by.has(key)) by.set(key, []); by.get(key).push(x); }
      for (const [key, l] of by) body += group(key === 'overdue' ? t('overdue') : `${dueLabel(key)} · ${D.parseISO(key).toLocaleDateString(loc(), { day: 'numeric', month: 'short' })}`, l, { red: key === 'overdue' });
    } else {
      const statuses = f === 'open' ? ['inbox', 'doing', 'todo', 'waiting'] : f === 'all' ? STATUSES : [f];
      for (const st of statuses) {
        let l = all.filter(x => x.status === st);
        l = st === 'done' ? l.sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt))) : l.sort(byPrioDue);
        body += group(t('st_' + st), l);
      }
    }
    return `<div class="view">${top(t('tasks'))}${banner()}${taskBar(false)}
      <div class="chips" style="margin-bottom:16px">${FILTERS.map(x => `<button class="fchip" data-filter="${x}" aria-pressed="${ui.filter === x}">${esc(filterLabel(x))}</button>`).join('')}</div>
      ${quickBox('qa-tasks', ui.proj !== 'all' && ui.proj !== 'none' ? 'p:' + ui.proj : '')}
      ${body || `<div class="empty">${esc(t('nothingHere'))}</div>`}</div>`;
  }

  function vBoard() {
    const all = tasks().filter(inProj);
    const weekAgo = D.addDays(D.today0(), -14).toISOString();
    const cols = BOARD_COLS.map(st => {
      let l = all.filter(x => x.status === st);
      if (st === 'done') l = l.filter(x => (x.doneAt || '') >= weekAgo).sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));
      else l.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      return `<section class="col" data-col="${st}"><div class="col-h" style="--c:${ST_COLOR[st]}"><i></i>${esc(t('st_' + st))}<span class="c">${l.length}</span></div>
        <div class="cards">${l.map(card).join('')}</div></section>`;
    }).join('');
    return `<div class="view">${top(t('board'))}${banner()}${taskBar(true)}<p class="hint">${esc(t('dragHint'))}</p><div class="board" id="board">${cols}</div></div>`;
  }
  const card = tk => { const p = projOf(tk); return `<article class="card" data-id="${esc(tk.id)}" tabindex="0" style="--c:${p ? pColor(p) : 'var(--line)'}"><span class="pline"></span><span class="ttl">${esc(tk.title || '—')}</span><span class="meta">${metaChips(tk)}</span></article>`; };

  function vProjects() {
    const ps = projects(); let k = 0;
    return `<div class="view">${top(t('projects'), '', `<button class="btn" data-act="newproj">${ic('plus')}<span class="wide-only">${esc(t('newProject'))}</span></button>`)}${banner()}
      ${!ps.length && S.confirmed ? starter() : ''}
      <div class="pgrid">${ps.map(p => { const s = projStats(p); return `<a class="pcard" href="#p-${esc(p.id)}" style="--c:${pColor(p)};--k:${k++}">
        <div class="band">${esc(pName(p))}${p.rules ? `<small>${ic('pin')}</small>` : ''}</div>
        <div class="body"><div class="meter2"><i style="width:${Math.round(s.pct * 100)}%"></i></div>
        <div class="st"><span>${s.open} ${esc(t('openTasks'))}</span><span>${s.done}/${s.total} ${esc(t('progress'))}</span></div></div></a>`; }).join('')}</div></div>`;
  }

  function vProject() {
    const p = S.get('projects', ui.projectId);
    if (!p) return `<div class="view">${top(t('projects'))}<div class="empty">${esc(t('nothingHere'))}</div></div>`;
    const s = projStats(p); const list = tasks().filter(x => x.projectId === p.id);
    const rules = (p.rules || '').split('\n').map(x => x.trim()).filter(Boolean);
    let body = ''; for (const st of ['doing', 'todo', 'inbox', 'waiting', 'someday', 'done']) body += group(t('st_' + st), list.filter(x => x.status === st).sort(st === 'done' ? (a, b) => String(b.doneAt).localeCompare(String(a.doneAt)) : byPrioDue), { noProject: true });
    return `<div class="view">
      <section class="phead" style="--c:${pColor(p)}"><div><h1>${esc(pName(p))}</h1><div class="sub">${esc(ui.lang === 'ar' ? p.name : (p.nameAr || ''))}</div></div>
        <div class="stats"><div><b>${s.open}</b><span>${esc(t('openTasks'))}</span></div><div><b>${Math.round(s.pct * 100)}%</b><span>${esc(t('progress'))}</span></div>
        <div><button class="btn icon" data-act="editproj" aria-label="${esc(t('edit') || 'Edit')}">${ic('edit')}</button></div></div></section>
      <section class="rules" style="--c:${pColor(p)}"><h3>${ic('pin')}${esc(t('rules'))}<button class="btn ghost" data-act="rules">${esc(ui.rulesEdit ? t('close') : t('editRules'))}</button></h3>
        ${ui.rulesEdit ? `<p class="stamp">${esc(t('rulesHint'))}</p><textarea class="inp" id="rules-ta">${esc(p.rules || '')}</textarea><div class="prow"><button class="btn pri" data-act="saverules">${esc(t('save'))}</button></div>`
          : rules.length ? `<ul>${rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : `<div class="stamp">${esc(t('noRules'))}</div>`}</section>
      ${quickBox('qa-proj', 'p:' + p.id)}${body || `<div class="empty">${esc(t('nothingHere'))}</div>`}</div>`;
  }

  function vPrefs() {
    const sync = S.mode === 'sync';
    return `<div class="view">${top(t('settings'))}
      <div class="cards2">
        <section class="panel"><h2>${esc(t('language'))}</h2><div class="seg"><button data-lang="ar" aria-pressed="${ui.lang === 'ar'}">العربية</button><button data-lang="en" aria-pressed="${ui.lang === 'en'}">English</button></div></section>
        <section class="panel"><h2>${esc(t('data'))}</h2><p>${esc(sync ? t('storeSync') : t('storeLocal'))}</p>
          <div class="row"><button class="btn" data-act="export">${ic('down')}${esc(t('exportJson'))}</button>
          <button class="btn" data-act="copyjson">${ic('copy')}${esc(t('copyJson'))}</button>
          <label class="btn">${ic('up')}${esc(t('importJson'))}<input type="file" id="importfile" accept="application/json,.json" class="sr"></label></div>
          ${S.hasLocalLeftovers() ? `<button class="btn pri" data-act="movelocal">${esc(t('moveLocal'))}</button>` : ''}</section>
        <section class="panel"><h2>${esc(t('sampleBtn'))}</h2><p>${esc(t('sampleNote'))}</p>
          <div class="row"><button class="btn" data-act="sample">${esc(t('sampleBtn'))}</button><button class="btn danger" data-act="unsample">${esc(t('removeSample'))}</button>
          ${!projects().length ? `<button class="btn" data-act="seed">${esc(t('starterBtn'))}</button>` : ''}</div></section>
        <section class="panel"><span class="mark big"><i></i><i></i><i></i><i></i><img class="logo" src="icons/logo.svg" alt=""></span><h2>${esc(t('installTitle'))}</h2><p>${esc(t('installBody'))}</p></section>
        <section class="panel"><h2>${esc(t('shortcuts'))}</h2><div class="kb">
          <span class="kbd">Ctrl K</span><span>${esc(t('kbPalette'))}</span><span class="kbd">N</span><span>${esc(t('kbNew'))}</span><span class="kbd">1–5</span><span>${esc(t('kbNav'))}</span><span class="kbd">/</span><span>${esc(t('search'))}</span></div></section>
      </div></div>`;
  }

  // ---------- render ----------
  let lastView = null;
  function render() {
    const ae = document.activeElement;
    if (ae && $('#main').contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.type !== 'file') { ui.pendingRender = true; return; }
    ui.pendingRender = false;
    shell();
    const main = $('#main');
    if (!S.ready()) {
      main.innerHTML = `<div class="loading"><div><span class="mark"><i></i><i></i><i></i><i></i><img class="logo" src="icons/logo.svg" alt=""></span>${esc(t('loading'))}${S.slow ? `<p>${esc(t('syncSlow'))}</p>` : ''}</div></div>`;
      return;
    }
    const key = ui.view + (ui.projectId || '');
    const fresh = key !== lastView;
    const sy = window.scrollY;
    const views = { home: vHome, today: vToday, tasks: vTasks, board: vBoard, projects: vProjects, project: vProject, prefs: vPrefs };
    main.classList.toggle('noanim', !fresh);
    main.innerHTML = (views[ui.view] || vHome)();
    if (fresh) { window.scrollTo(0, 0); lastView = key; } else window.scrollTo(0, sy);
    requestAnimationFrame(() => $$('.ring .fg', main).forEach(c => { c.style.strokeDashoffset = c.dataset.off; }));
    if (ui.view === 'board') Drag.bind($('#board'));
    if (ui.sheetId && !S.get('tasks', ui.sheetId)) closeSheet();
  }

  function route() {
    const h = (location.hash || '#home').slice(1);
    if (h.startsWith('p-')) { ui.view = 'project'; ui.projectId = h.slice(2); }
    else { ui.view = ['home', 'today', 'tasks', 'board', 'projects', 'prefs'].includes(h) ? h : 'home'; ui.projectId = null; }
    if (ui.view === 'board') ui.taskMode = 'board'; if (ui.view === 'tasks') ui.taskMode = 'list';
    ui.rulesEdit = false;
    const go = () => render();
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches && lastView !== null) document.startViewTransition(go); else go();
  }

  // ---------- task sheet ----------
  function openSheet(id) {
    const tk = S.get('tasks', id); if (!tk) return;
    ui.sheetId = id;
    const p = projOf(tk);
    const rules = p && p.rules ? p.rules.split('\n').map(x => x.trim()).filter(Boolean) : [];
    $('#sheet').innerHTML = `
      <div class="sheet-h"><button class="btn icon ghost" data-act="close" aria-label="${esc(t('close'))}">${ic('x')}</button><span class="grow"></span>
        <button class="btn ${tk.status === 'done' ? '' : 'pri'}" data-act="sheettoggle">${ic('check')}${esc(tk.status === 'done' ? t('reopened') : t('st_done'))}</button>
        <button class="btn icon ghost danger" data-act="del" aria-label="${esc(t('delete'))}">${ic('trash')}</button></div>
      <div class="sheet-b">
        ${rules.length ? `<div class="pinned"><b>${ic('pin')} ${esc(t('rules'))} · ${esc(pName(p))}</b><ul>${rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
        <textarea class="tinput" id="f-title" rows="1" aria-label="Title">${esc(tk.title)}</textarea>
        <div class="two">
          <div class="fld"><label for="f-status">${esc(t('status'))}</label><select id="f-status">${STATUSES.map(s => `<option value="${s}" ${tk.status === s ? 'selected' : ''}>${esc(t('st_' + s))}</option>`).join('')}</select></div>
          <div class="fld"><label for="f-proj">${esc(t('project'))}</label><select id="f-proj"><option value="">${esc(t('noProject'))}</option>${projects().map(x => `<option value="${esc(x.id)}" ${tk.projectId === x.id ? 'selected' : ''}>${esc(pName(x))}</option>`).join('')}</select></div>
        </div>
        <div class="fld" id="f-wait-w" ${tk.status === 'waiting' ? '' : 'hidden'}><label for="f-wait">${esc(t('waitingOn'))}</label><input class="inp" id="f-wait" value="${esc(tk.waitingOn || '')}" autocomplete="off"></div>
        <div class="fld"><span class="lbl">${esc(t('priority'))}</span><div class="pri" id="f-pri">${[1, 2, 3, 4].map(n => `<button type="button" data-p="${n}" style="--c:var(--p${n})" aria-pressed="${(tk.priority || 3) === n}">${esc(t('pr_' + n))}</button>`).join('')}</div></div>
        <div class="fld"><label for="f-due">${esc(t('due'))}</label><input class="inp" type="date" id="f-due" value="${esc(tk.due || '')}">
          <div class="dchips"><button type="button" data-due="0">${esc(t('chipToday'))}</button><button type="button" data-due="1">${esc(t('chipTomorrow'))}</button><button type="button" data-due="7">${esc(t('chipNextWeek'))}</button><button type="button" data-due="x">${esc(t('chipClear'))}</button></div></div>
        <div class="fld"><label for="f-rec">${esc(t('repeat'))}</label><select id="f-rec">${['none', 'daily', 'weekly', 'monthly'].map(r => `<option value="${r}" ${(tk.recur || 'none') === r ? 'selected' : ''}>${esc(t('rc_' + r))}</option>`).join('')}</select></div>
        <div class="fld"><span class="lbl">${esc(t('steps'))}</span><div class="steps" id="f-steps"></div>
          <form class="quick" id="f-stepadd" style="margin:0"><input id="f-stepin" placeholder="${esc(t('addStep'))}" autocomplete="off"><button class="btn icon" aria-label="${esc(t('add'))}">${ic('plus')}</button></form></div>
        <div class="fld"><label for="f-notes">${esc(t('notes'))}</label><textarea class="inp" id="f-notes">${esc(tk.notes || '')}</textarea></div>
        <div class="fld"><label for="f-tags">${esc(t('tags'))} <span class="stamp">(${esc(t('tagsHint'))})</span></label><input class="inp" id="f-tags" value="${esc((tk.tags || []).join(', '))}" autocomplete="off"></div>
        <div class="stamp">${tk.createdAt ? esc(new Date(tk.createdAt).toLocaleString(loc())) : ''}</div>
      </div>`;
    drawSteps(tk);
    $('#scrim').classList.add('on'); $('#sheet').classList.add('on'); $('#sheet').setAttribute('aria-hidden', 'false');
    const ta = $('#f-title'); autoGrow(ta);
    if (!tk.title) setTimeout(() => ta.focus(), 350);
  }
  function drawSteps(tk) {
    $('#f-steps').innerHTML = (tk.steps || []).map(s => `<div class="step ${s.done ? 'done' : ''}" data-sid="${esc(s.id)}"><input type="checkbox" ${s.done ? 'checked' : ''} aria-label="done"><input type="text" value="${esc(s.t)}" aria-label="step"><button class="x" type="button" data-act="rmstep" aria-label="${esc(t('delete'))}">${ic('x')}</button></div>`).join('');
  }
  function closeSheet() {
    flushSheet();
    ui.sheetId = null; $('#scrim').classList.remove('on'); $('#sheet').classList.remove('on'); $('#sheet').setAttribute('aria-hidden', 'true');
    const tk = null; void tk;
    if (ui.pendingRender) render();
  }
  let sheetTimer = null;
  function patchTask(fields, now) {
    const tk = S.get('tasks', ui.sheetId); if (!tk) return;
    sheetPending = { ...(sheetPending || {}), ...fields };
    clearTimeout(sheetTimer);
    if (now) flushSheet(); else sheetTimer = setTimeout(flushSheet, 450);
  }
  let sheetPending = null;
  function flushSheet() {
    clearTimeout(sheetTimer);
    if (!sheetPending || !ui.sheetId) { sheetPending = null; return; }
    const tk = S.get('tasks', ui.sheetId); const f = sheetPending; sheetPending = null;
    if (!tk) return;
    if (f.status && f.status !== tk.status) { const { status, ...rest } = f; if (Object.keys(rest).length) S.put('tasks', { ...tk, ...rest }); setStatus(S.get('tasks', tk.id), status); return; }
    S.put('tasks', { ...tk, ...f });
  }
  const autoGrow = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  function currentSteps() { return $$('#f-steps .step').map(el => ({ id: el.dataset.sid, t: $('input[type=text]', el).value, done: $('input[type=checkbox]', el).checked })); }

  // ---------- project editor (in the same sheet) ----------
  function openProjSheet(id) {
    const p = id ? S.get('projects', id) : null;
    ui.sheetId = null; ui.projEditId = id || null;
    const color = p ? p.color : COLORS[projects().length % COLORS.length];
    $('#sheet').innerHTML = `
      <div class="sheet-h"><button class="btn icon ghost" data-act="close" aria-label="${esc(t('close'))}">${ic('x')}</button><span class="grow"></span>
        ${p ? `<button class="btn icon ghost danger" data-act="delproj" aria-label="${esc(t('delete'))}">${ic('trash')}</button>` : ''}</div>
      <form class="sheet-b" id="projform">
        <div class="fld"><label for="pf-name">${esc(t('projectName'))}</label><input class="inp" id="pf-name" value="${esc(p ? p.name : '')}" required autocomplete="off"></div>
        <div class="fld"><label for="pf-ar">${esc(t('projectNameAr'))}</label><input class="inp" id="pf-ar" dir="rtl" value="${esc(p ? p.nameAr || '' : '')}" autocomplete="off"></div>
        <div class="fld"><span class="lbl">${esc(t('color'))}</span><div class="dchips" id="pf-color">${COLORS.map(c => `<button type="button" data-color="${c}" aria-pressed="${c === color}" aria-label="${c}" style="width:40px;height:40px;padding:0;background:var(--${c});border:3px solid ${c === color ? 'var(--ink)' : 'transparent'}"></button>`).join('')}</div></div>
        <div class="fld"><label for="pf-status">${esc(t('status'))}</label><select id="pf-status">${['active', 'paused', 'archived'].map(s => `<option value="${s}" ${(p ? p.status || 'active' : 'active') === s ? 'selected' : ''}>${esc(t(s))}</option>`).join('')}</select></div>
        <div class="fld"><label for="pf-rules">${esc(t('rules'))}</label><textarea class="inp" id="pf-rules" placeholder="${esc(t('rulesHint'))}">${esc(p ? p.rules || '' : '')}</textarea></div>
        <div class="foot"><span></span><button class="btn pri">${esc(t('save'))}</button></div>
      </form>`;
    $('#scrim').classList.add('on'); $('#sheet').classList.add('on'); $('#sheet').setAttribute('aria-hidden', 'false');
    setTimeout(() => $('#pf-name').focus(), 350);
  }

  // ---------- palette ----------
  let palItems = [], palSel = 0;
  function openPalette(prefill = '') {
    $('#pal').classList.add('on'); $('#scrim').classList.add('on');
    const inp = $('#pal-in'); inp.placeholder = t('search'); inp.value = prefill; drawPalette(); setTimeout(() => inp.focus(), 20);
  }
  function closePalette() { $('#pal').classList.remove('on'); if (!ui.sheetId && !$('#sheet').classList.contains('on')) $('#scrim').classList.remove('on'); }
  function drawPalette() {
    const q = $('#pal-in').value.trim(); const ql = q.toLowerCase();
    const cmds = [
      ...NAV.map(v => ({ kind: 'cmd', label: `${t('cmdGo')} ${t(v)}`, icon: v, run: () => go(v) })),
      { kind: 'cmd', label: t('settings'), icon: 'prefs', run: () => go('prefs') },
      { kind: 'cmd', label: t('newTask'), icon: 'plus', k: 'N', run: () => openSheet(newTask({ status: 'inbox' }).id) },
      { kind: 'cmd', label: t('newProject'), icon: 'projects', run: () => openProjSheet() },
      { kind: 'cmd', label: t('cmdLang'), icon: 'lang', run: () => setLang(ui.lang === 'ar' ? 'en' : 'ar') },
      { kind: 'cmd', label: t('exportJson'), icon: 'down', run: () => exportJson() },
    ].filter(c => !ql || c.label.toLowerCase().includes(ql));
    const found = !ql ? [] : [
      ...projects().filter(p => [p.name, p.nameAr].some(n => n && n.toLowerCase().includes(ql))).slice(0, 5).map(p => ({ kind: 'proj', label: pName(p), icon: 'projects', run: () => go('p-' + p.id) })),
      ...tasks().filter(x => [x.title, x.notes, x.waitingOn, ...(x.tags || [])].some(n => n && String(n).toLowerCase().includes(ql))).sort((a, b) => (a.status === 'done') - (b.status === 'done') || byPrioDue(a, b)).slice(0, 8).map(x => ({ kind: 'task', label: x.title, icon: x.status === 'done' ? 'check' : 'tasks', sub: pName(projOf(x)), run: () => openSheet(x.id) })),
    ];
    const create = q ? [{ kind: 'create', label: `${t('cmdCreate')}: ${q}`, icon: 'plus', run: () => quickCreate(q) }] : [];
    palItems = [...found, ...create, ...cmds]; palSel = 0;
    let html = ''; let i = 0;
    const sect = (lab, arr) => { if (!arr.length) return; html += `<div class="lab">${esc(lab)}</div>`; for (const it of arr) { html += `<button class="it" data-i="${i}" aria-selected="${i === 0}" role="option">${ic(it.icon)}<span>${esc(it.label)}</span>${it.sub ? `<span class="k">${esc(it.sub)}</span>` : it.k ? `<span class="k kbd">${it.k}</span>` : ''}</button>`; i++; } };
    sect(t('results'), found); sect(t('newTask'), create); sect(t('commands'), cmds);
    $('#pal-res').innerHTML = html || `<div class="lab">${esc(t('nothingHere'))}</div>`;
  }
  function palMove(d) { if (!palItems.length) return; palSel = (palSel + d + palItems.length) % palItems.length; $$('#pal-res .it').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.i === palSel))); $(`#pal-res .it[data-i="${palSel}"]`)?.scrollIntoView({ block: 'nearest' }); }
  function palRun(i) { const it = palItems[i]; if (!it) return; closePalette(); it.run(); }
  const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };

  // ---------- toast & dialog ----------
  let toastTimer = null, toastUndo = null;
  function toast(msg, undo) {
    const el = $('#toast'); toastUndo = undo || null;
    el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-act="undo">${esc(t('undo'))}</button>` : ''}`;
    el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 4200);
  }
  function confirmBox(msg, yes) {
    const d = $('#dlg');
    d.innerHTML = `<p>${esc(msg)}</p><div class="row"><button class="btn" data-dlg="no">${esc(t('no'))}</button><button class="btn pri" data-dlg="yes">${esc(t('yes'))}</button></div>`;
    d.classList.add('on'); d._yes = yes; $('[data-dlg=no]', d).focus();
  }

  // ---------- data actions ----------
  function seed() {
    if (projects().length) return;
    WH.STARTER_PROJECTS.forEach((p, i) => S.put('projects', { id: S.id() + i, name: p.name, nameAr: p.nameAr, color: p.color, status: 'active', rules: '', order: i }));
  }
  function addSamples() {
    if (!projects().length) seed();
    const ps = projects(); const base = D.today0();
    WH.SAMPLE_TASKS.forEach((s, i) => {
      const due = s.dueIn == null ? null : D.iso(D.addDays(base, s.dueIn));
      newTask({ id: S.id() + 's' + i, title: s.title, projectId: ps[s.p % ps.length]?.id || null, priority: s.priority, status: s.status, due, waitingOn: s.waitingOn || '', recur: s.recur || 'none', sample: true,
        steps: (s.steps || []).map((x, j) => ({ id: 'st' + j, t: x, done: j === 0 })), ...(s.status === 'done' ? { doneAt: new Date().toISOString() } : {}) });
    });
  }
  function removeSamples() { tasks().filter(x => x.sample).forEach(x => S.remove('tasks', x.id)); }
  async function exportJson() {
    const data = JSON.stringify(S.exportAll(), null, 2);
    const name = `work-hub-backup-${todayISO()}.json`;
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data }); toast(t('exported')); return; }
    } catch (e) { /* fall through */ }
    try {
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000); toast(t('exported'));
    } catch { copyJson(); }
  }
  async function copyJson() {
    try { await navigator.clipboard.writeText(JSON.stringify(S.exportAll())); toast(t('copied')); } catch { toast('—'); }
  }
  function setLang(l) { ui.lang = l; LS.set('workhub.lang', l); lastView = null; render(); }

  // ---------- quick add preview ----------
  function preview(inp) {
    const pv = $('#' + inp.id + '-pv'); if (!pv) return;
    const v = inp.value.trim(); if (!v) { pv.innerHTML = ''; return; }
    const q = WH.parseQuick(v); const p = matchProject(q.projectHint); const out = [];
    if (p) out.push(`<span class="chip" style="--c:${pColor(p)}"><i></i>${esc(pName(p))}</span>`);
    if (q.due) out.push(`<span class="chip sky">${ic('cal')}${esc(dueLabel(q.due))}</span>`);
    if (q.priority) out.push(`<span class="chip" style="--c:var(--p${q.priority})"><i></i>${esc(t('pr_' + q.priority))}</span>`);
    if (q.waitingOn) out.push(`<span class="chip amber">${ic('user')}${esc(q.waitingOn)}</span>`);
    if (q.recur) out.push(`<span class="chip">${ic('rep')}${esc(t('rc_' + q.recur))}</span>`);
    pv.innerHTML = out.join('');
  }

  // ---------- events ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-mode],[data-filter],[data-lang],[data-p],[data-due],[data-color],[data-dlg],.it');
    if (!el) return;
    if (el.matches('.it')) { palRun(+el.dataset.i); return; }
    if (el.dataset.dlg) { const d = $('#dlg'); d.classList.remove('on'); if (el.dataset.dlg === 'yes' && d._yes) d._yes(); return; }
    if (el.dataset.mode) { go(el.dataset.mode === 'board' ? 'board' : 'tasks'); return; }
    if (el.dataset.filter && !el.dataset.act) { ui.filter = el.dataset.filter; if (el.tagName === 'A') return; render(); return; }
    if (el.dataset.lang) { setLang(el.dataset.lang); return; }
    if (el.dataset.p) { $$('#f-pri button').forEach(b => b.setAttribute('aria-pressed', String(b === el))); patchTask({ priority: +el.dataset.p }, true); return; }
    if (el.dataset.due) { const v = el.dataset.due === 'x' ? '' : D.iso(D.addDays(D.today0(), +el.dataset.due)); $('#f-due').value = v; patchTask({ due: v || null }, true); return; }
    if (el.dataset.color) { $$('#pf-color button').forEach(b => { const on = b === el; b.setAttribute('aria-pressed', String(on)); b.style.borderColor = on ? 'var(--ink)' : 'transparent'; }); return; }
    const id = el.closest('[data-id]')?.dataset.id;
    switch (el.dataset.act) {
      case 'toggle': toggle(id, el); break;
      case 'open': openSheet(id); break;
      case 'new': openSheet(newTask({ status: 'inbox', ...(ui.view === 'project' ? { projectId: ui.projectId, status: 'todo' } : {}), ...(ui.view === 'today' ? { due: todayISO(), status: 'todo' } : {}) }).id); break;
      case 'close': if (ui.sheetId) { const tk = S.get('tasks', ui.sheetId); flushSheet(); const cur = S.get('tasks', ui.sheetId); if (cur && !cur.title.trim()) S.remove('tasks', cur.id); void tk; } closeSheet(); break;
      case 'sheettoggle': { flushSheet(); const tk = S.get('tasks', ui.sheetId); if (tk) { setStatus(tk, tk.status === 'done' ? 'todo' : 'done'); closeSheet(); } break; }
      case 'del': { const tk = S.get('tasks', ui.sheetId); if (tk) { sheetPending = null; closeSheet(); S.remove('tasks', tk.id); toast(t('deleted'), () => S.put('tasks', tk)); } break; }
      case 'rmstep': { el.closest('.step').remove(); patchTask({ steps: currentSteps() }, true); break; }
      case 'palette': openPalette(); break;
      case 'seed': seed(); break;
      case 'sample': addSamples(); toast(t('created')); break;
      case 'unsample': removeSamples(); toast(t('deleted')); break;
      case 'export': exportJson(); break;
      case 'copyjson': copyJson(); break;
      case 'movelocal': { S.moveLocalIntoSync(); toast(t('moved')); break; }
      case 'rules': ui.rulesEdit = !ui.rulesEdit; render(); if (ui.rulesEdit) $('#rules-ta')?.focus(); break;
      case 'saverules': { const p = S.get('projects', ui.projectId); if (p) S.put('projects', { ...p, rules: $('#rules-ta').value }); ui.rulesEdit = false; $('#rules-ta').blur(); render(); break; }
      case 'newproj': openProjSheet(); break;
      case 'editproj': openProjSheet(ui.projectId); break;
      case 'delproj': { const p = S.get('projects', ui.projEditId); if (!p) break; confirmBox(t('confirmDeleteProject'), () => {
        closeSheet(); const affected = tasks().filter(x => x.projectId === p.id);
        affected.forEach(x => S.put('tasks', { ...x, projectId: null })); S.remove('projects', p.id); go('projects');
        toast(t('deleted'), () => { S.put('projects', p); affected.forEach(x => S.put('tasks', { ...S.get('tasks', x.id) || x, projectId: p.id })); }); }); break; }
      case 'undo': { const u = toastUndo; toastUndo = null; $('#toast').classList.remove('on'); u && u(); break; }
    }
  });

  document.addEventListener('submit', e => {
    const f = e.target; e.preventDefault();
    if (f.id === 'f-stepadd') {
      const inp = $('#f-stepin'); const v = inp.value.trim(); if (!v) return;
      const tk = S.get('tasks', ui.sheetId); if (!tk) return;
      const steps = [...currentSteps(), { id: S.id(), t: v, done: false }];
      patchTask({ steps }, true); drawSteps({ steps }); inp.value = ''; inp.focus(); return;
    }
    if (f.id === 'projform') {
      const name = $('#pf-name').value.trim(); if (!name) return;
      const color = $('#pf-color [aria-pressed=true]')?.dataset.color || 'slate';
      const old = ui.projEditId ? S.get('projects', ui.projEditId) : null;
      const p = S.put('projects', { ...(old || { id: S.id(), order: projects().length }), name, nameAr: $('#pf-ar').value.trim(), color, status: $('#pf-status').value, rules: $('#pf-rules').value });
      $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); ui.projEditId = null;
      if (!old) go('p-' + p.id); else render();
      return;
    }
    if (f.matches('.quick[data-quick]')) {
      const inp = $('input', f); const v = inp.value.trim(); if (!v) return;
      const base = {}; const q = f.dataset.quick;
      if (q === 'today') { base.due = todayISO(); base.status = 'todo'; }
      if (q && q.startsWith('p:')) { base.projectId = q.slice(2); base.status = 'todo'; }
      const parsed = WH.parseQuick(v);
      if (q === 'today' && parsed.due) delete base.due;
      if (q && q.startsWith('p:') && parsed.projectHint) delete base.projectId;
      quickCreate(v, base); inp.value = ''; preview(inp);
      ui.pendingRender = false; inp.blur(); render(); const again = $('#' + inp.id); if (again && !matchMedia('(max-width: 899px)').matches) again.focus();
    }
  });

  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'pal-in') { drawPalette(); return; }
    if (el.closest('.quick[data-quick]')) { preview(el); return; }
    if (!ui.sheetId) return;
    if (el.id === 'f-title') { autoGrow(el); patchTask({ title: el.value }); }
    else if (el.id === 'f-wait') patchTask({ waitingOn: el.value });
    else if (el.id === 'f-notes') patchTask({ notes: el.value });
    else if (el.id === 'f-tags') patchTask({ tags: el.value.split(/[,،]/).map(x => x.trim()).filter(Boolean) });
    else if (el.closest('#f-steps')) { if (el.type === 'checkbox') el.closest('.step').classList.toggle('done', el.checked); patchTask({ steps: currentSteps() }, el.type === 'checkbox'); }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'projfilter') { ui.proj = el.value; el.blur(); ui.pendingRender = false; render(); return; }
    if (el.id === 'importfile') {
      const file = el.files && el.files[0]; if (!file) return;
      file.text().then(txt => { try { const n = S.importAll(JSON.parse(txt)); toast(`${t('imported')} (${n})`); } catch { toast(t('importBad')); } el.value = ''; });
      return;
    }
    if (!ui.sheetId) return;
    if (el.id === 'f-status') { $('#f-wait-w').hidden = el.value !== 'waiting'; patchTask({ status: el.value }, true); }
    else if (el.id === 'f-proj') patchTask({ projectId: el.value || null }, true);
    else if (el.id === 'f-due') patchTask({ due: el.value || null }, true);
    else if (el.id === 'f-rec') patchTask({ recur: el.value }, true);
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (ui.pendingRender) render(); }, 0));

  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#pal').classList.contains('on') ? closePalette() : openPalette(); return; }
    if ($('#pal').classList.contains('on')) {
      if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); palMove(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); palMove(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); palRun(palSel); }
      return;
    }
    if ($('#dlg').classList.contains('on') && e.key === 'Escape') { $('#dlg').classList.remove('on'); return; }
    if (e.key === 'Escape' && $('#sheet').classList.contains('on')) { e.preventDefault(); $('[data-act=close]', $('#sheet'))?.click(); return; }
    if (e.key === 'Enter' && document.activeElement?.id === 'f-title') { e.preventDefault(); document.activeElement.blur(); return; }
    if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === '/') { e.preventDefault(); openPalette(); }
    else if (e.key.toLowerCase() === 'n' || e.key === 'ى') { e.preventDefault(); $('[data-act=new]')?.click(); }
    else if (/^[1-5]$/.test(e.key)) go(NAV[+e.key - 1]);
    else if (e.key === 'Enter' && document.activeElement?.classList.contains('card')) openSheet(document.activeElement.dataset.id);
  });
  $('#scrim').addEventListener('click', () => { if ($('#pal').classList.contains('on')) closePalette(); else $('[data-act=close]', $('#sheet'))?.click(); });
  window.addEventListener('hashchange', route);

  // ---------- kanban drag (mouse + touch long-press) ----------
  const Drag = {
    s: null,
    bind(board) {
      if (!board) return;
      board.addEventListener('pointerdown', e => {
        const c = e.target.closest('.card'); if (!c || e.button > 0) return;
        const s = Drag.s = { card: c, id: c.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, type: e.pointerType, active: false, board };
        if (e.pointerType !== 'mouse') s.timer = setTimeout(() => Drag.start(e.clientX, e.clientY), 260);
      });
    },
    start(x, y) {
      const s = Drag.s; if (!s || s.active) return;
      s.active = true; navigator.vibrate && navigator.vibrate(12);
      const r = s.card.getBoundingClientRect();
      s.dx = x - r.left; s.dy = y - r.top;
      const g = s.card.cloneNode(true); g.classList.add('ghost'); g.style.width = r.width + 'px'; document.body.appendChild(g); s.ghost = g;
      s.ph = document.createElement('div'); s.ph.className = 'ph'; s.ph.style.height = r.height + 'px';
      s.card.after(s.ph); s.card.classList.add('lifted'); s.card.style.display = 'none';
      Drag.move(x, y);
    },
    move(x, y) {
      const s = Drag.s; s.ghost.style.left = (x - s.dx) + 'px'; s.ghost.style.top = (y - s.dy) + 'px';
      const under = document.elementFromPoint(x, y); const col = under && under.closest('.col');
      $$('.col.over').forEach(c => c !== col && c.classList.remove('over'));
      if (col) {
        col.classList.add('over');
        const list = $('.cards', col); const cards = $$('.card:not(.lifted)', list).filter(c => c.style.display !== 'none');
        const after = cards.find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
        if (after) list.insertBefore(s.ph, after); else list.appendChild(s.ph);
        s.col = col.dataset.col;
      }
      const br = s.board.getBoundingClientRect();
      if (x < br.left + 40) s.board.scrollLeft -= 14; else if (x > br.right - 40) s.board.scrollLeft += 14;
    },
    end(cancel) {
      const s = Drag.s; Drag.s = null; if (!s) return;
      clearTimeout(s.timer);
      if (!s.active) return;
      $$('.col.over').forEach(c => c.classList.remove('over'));
      s.ghost.remove();
      const tk = S.get('tasks', s.id);
      if (!cancel && tk && s.col) {
        const prev = s.ph.previousElementSibling, next = s.ph.nextElementSibling;
        const o = el => el && el.classList.contains('card') ? (S.get('tasks', el.dataset.id)?.order ?? 0) : null;
        const a = o(prev), b = o(next);
        const order = a != null && b != null ? (a + b) / 2 : a != null ? a + 1000 : b != null ? b - 1000 : Date.now();
        s.ph.remove(); s.card.style.display = ''; s.card.classList.remove('lifted');
        if (s.col !== tk.status) { S.put('tasks', { ...tk, order }); setStatus(S.get('tasks', tk.id), s.col); }
        else S.put('tasks', { ...tk, order });
      } else { s.ph.remove(); s.card.style.display = ''; s.card.classList.remove('lifted'); }
      Drag.justDragged = true; setTimeout(() => Drag.justDragged = false, 50);
    },
  };
  document.addEventListener('pointermove', e => {
    const s = Drag.s; if (!s || e.pointerId !== s.pid) return;
    if (!s.active) {
      const far = Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8;
      if (far) { if (s.type === 'mouse') Drag.start(e.clientX, e.clientY); else { clearTimeout(s.timer); Drag.s = null; } }
      return;
    }
    e.preventDefault(); Drag.move(e.clientX, e.clientY);
  }, { passive: false });
  document.addEventListener('pointerup', e => {
    const s = Drag.s; if (!s || e.pointerId !== s.pid) return;
    if (!s.active) { clearTimeout(s.timer); Drag.s = null; if (!Drag.justDragged) openSheet(s.id); return; }
    Drag.end(false);
  });
  document.addEventListener('pointercancel', () => Drag.end(true));
  document.addEventListener('touchmove', e => { if (Drag.s && Drag.s.active) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (e.target.closest('.card')) e.preventDefault(); });

  // The cartoon logo ships only with the hosted app; without it the tile mark shows.
  document.addEventListener('error', e => { if (e.target.classList && e.target.classList.contains('logo')) { e.target.remove(); ui.noLogo = true; } }, true);

  // ---------- boot ----------
  S.onError = err => { if (err && err.code === 'quota_exceeded') toast(err.message || 'Storage full'); else console.warn('store', err); };
  S.subscribe(render);
  $('#fab').addEventListener('click', () => $('[data-act=new]')?.click() || openSheet(newTask({ status: 'inbox' }).id));
  route();
  S.init();

  // PWA service worker only when hosted as a normal site (not inside claude.ai).
  if ('serviceWorker' in navigator && !window.claude && /^https?:$/.test(location.protocol)) {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
  }
}
