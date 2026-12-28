// Work Hub — quick-add parser (English + Egyptian Arabic).
// "Send report next sunday !high #sales @Ahmed every week"
//   -> { title, due, priority, projectHint, waitingOn, recur }
var WH = window.WH = window.WH || {};

(function () {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  // Sunday = 0 … Saturday = 6
  const DAYS = [
    ['sunday', 'sun', 'الأحد', 'الاحد'],
    ['monday', 'mon', 'الاثنين', 'الإثنين', 'الاتنين'],
    ['tuesday', 'tue', 'tues', 'الثلاثاء', 'التلات'],
    ['wednesday', 'wed', 'الأربعاء', 'الاربعاء', 'الاربع'],
    ['thursday', 'thu', 'thur', 'thurs', 'الخميس'],
    ['friday', 'fri', 'الجمعة', 'الجمعه'],
    ['saturday', 'sat', 'السبت'],
  ];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const dayAlt = DAYS.flat().sort((a, b) => b.length - a.length).map(esc).join('|');
  const B = '(?:^|\\s)'; const E = '(?=$|\\s|[,.!؟?])';

  function nextDow(dow, forceNext) {
    const t = today0(); let diff = (dow - t.getDay() + 7) % 7;
    if (diff === 0 || forceNext) diff = diff === 0 ? 7 : diff;
    return addDays(t, diff);
  }

  WH.parseQuick = function (input) {
    let s = ' ' + String(input || '').trim() + ' ';
    const out = { due: null, priority: null, projectHint: null, waitingOn: null, recur: null, tags: [] };
    const take = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], ' '); } return !!m; };

    // recurrence
    take(new RegExp(B + '(every\\s*day|daily|كل\\s*يوم)' + E, 'i'), () => out.recur = 'daily');
    take(new RegExp(B + '(every\\s*week|weekly|كل\\s*(?:اسبوع|أسبوع))' + E, 'i'), () => out.recur = 'weekly');
    take(new RegExp(B + '(every\\s*month|monthly|كل\\s*شهر)' + E, 'i'), () => out.recur = 'monthly');

    // priority  !1 !2 !urgent !high !عاجل !عالي
    take(/(?:^|\s)!(1|2|3|4|urgent|high|med|medium|low|عاجل|عالي|متوسط|واطي)(?=$|\s)/i, m => {
      const v = m[1].toLowerCase();
      out.priority = { '1': 1, urgent: 1, 'عاجل': 1, '2': 2, high: 2, 'عالي': 2, '3': 3, med: 3, medium: 3, 'متوسط': 3, '4': 4, low: 4, 'واطي': 4 }[v];
    });
    // project  #name (underscores or hyphens become spaces)
    take(/(?:^|\s)#([^\s#@!]+)/, m => out.projectHint = m[1].replace(/[_-]+/g, ' '));
    // waiting on  @name
    take(/(?:^|\s)@([^\s#@!]+)/, m => out.waitingOn = m[1].replace(/[_]+/g, ' '));
    // tags  +tag
    let m; while ((m = s.match(/(?:^|\s)\+([^\s#@!+]+)/))) { out.tags.push(m[1]); s = s.replace(m[0], ' '); }

    // dates
    const t = today0();
    const dateRules = [
      [new RegExp(B + '(today|tonight|النهارد[ةه]|انهارد[ةه]|اليوم)' + E, 'i'), () => t],
      [new RegExp(B + '(tomorrow|tmrw|بكر[ةه]|بكرا|غدا|غدًا)' + E, 'i'), () => addDays(t, 1)],
      [new RegExp(B + '(بعد\\s*بكر[ةه]|day after tomorrow)' + E, 'i'), () => addDays(t, 2)],
      [new RegExp(B + '(next\\s*week|الأسبوع\\s*الجاي|الاسبوع\\s*الجاي)' + E, 'i'), () => nextDow(0, true)],
      [new RegExp(B + '(next\\s*month|الشهر\\s*الجاي)' + E, 'i'), () => new Date(t.getFullYear(), t.getMonth() + 1, 1)],
      [new RegExp(B + 'in\\s+(\\d+)\\s*(days?|weeks?)' + E, 'i'), mm => addDays(t, +mm[1] * (/^w/i.test(mm[2]) ? 7 : 1))],
      [new RegExp(B + 'بعد\\s+(\\d+)\\s*(يوم|ايام|أيام|اسبوع|أسبوع|اسابيع|أسابيع)' + E), mm => addDays(t, +mm[1] * (/سب|سا/.test(mm[2]) ? 7 : 1))],
      [new RegExp(B + '(\\d{4}-\\d{2}-\\d{2})' + E), mm => parseISO(mm[1])],
      [new RegExp(B + '(\\d{1,2})[/.](\\d{1,2})(?:[/.](\\d{2,4}))?' + E), mm => {
        let y = mm[3] ? +mm[3] : t.getFullYear(); if (y < 100) y += 2000;
        let d = new Date(y, +mm[2] - 1, +mm[1]); if (!mm[3] && d < t) d = new Date(y + 1, +mm[2] - 1, +mm[1]); return d;
      }],
      [new RegExp(B + '(?:(next|on|يوم)\\s+)?(' + dayAlt + ')(?:\\s+(الجاي|الجاية))?' + E, 'i'), mm => {
        const w = mm[2].toLowerCase(); const dow = DAYS.findIndex(list => list.includes(w));
        return nextDow(dow, /next/i.test(mm[1] || '') || !!mm[3]);
      }],
    ];
    for (const [re, fn] of dateRules) {
      const mm = s.match(re);
      if (mm) { const d = fn(mm); if (d && !isNaN(d)) { out.due = iso(d); s = s.replace(mm[0], ' '); break; } }
    }
    out.title = s.replace(/\s+/g, ' ').trim();
    return out;
  };

  WH.date = { iso, today0, addDays, parseISO, todayISO: () => iso(today0()) };
})();
