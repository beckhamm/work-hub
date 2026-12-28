// Run: node tests/nlp.test.js
const assert = require('assert');
global.window = {};
require('../js/nlp.js');
const { parseQuick, date } = window.WH;
const D = date;
const iso = n => D.iso(D.addDays(D.today0(), n));
let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok', name); };

t('plain title', () => { const q = parseQuick('Write the summary'); assert.equal(q.title, 'Write the summary'); assert.equal(q.due, null); });
t('today / tomorrow (en)', () => { assert.equal(parseQuick('call today').due, iso(0)); assert.equal(parseQuick('call tomorrow').due, iso(1)); });
t('النهارده / بكرة (ar)', () => { assert.equal(parseQuick('اتصل النهارده').due, iso(0)); assert.equal(parseQuick('ابعت التقرير بكرة').due, iso(1)); assert.equal(parseQuick('ابعت التقرير بكرة').title, 'ابعت التقرير'); });
t('weekday is in the future', () => { const d = parseQuick('meet sunday').due; const n = (D.parseISO(d) - D.today0()) / 864e5; assert.ok(n >= 1 && n <= 7); });
t('next <day> skips today', () => { const d = parseQuick('meet next monday').due; const n = Math.round((D.parseISO(d) - D.today0()) / 864e5); assert.ok(n >= 1 && n <= 7); });
t('Arabic weekday', () => { const q = parseQuick('اجتماع الخميس الجاي'); assert.ok(q.due); assert.equal(q.title, 'اجتماع'); });
t('in N days / بعد N ايام', () => { assert.equal(parseQuick('x in 3 days').due, iso(3)); assert.equal(parseQuick('x بعد 4 ايام').due, iso(4)); });
t('ISO date', () => assert.equal(parseQuick('pay 2027-01-15').due, '2027-01-15'));
t('priority', () => { assert.equal(parseQuick('fix !1').priority, 1); assert.equal(parseQuick('fix !high').priority, 2); assert.equal(parseQuick('fix !عاجل').priority, 1); });
t('project, person, tag', () => { const q = parseQuick('Send deck #Sales_Dashboards @Sara +weekly'); assert.equal(q.projectHint, 'Sales Dashboards'); assert.equal(q.waitingOn, 'Sara'); assert.deepEqual(q.tags, ['weekly']); assert.equal(q.title, 'Send deck'); });
t('recurrence', () => { assert.equal(parseQuick('standup every day').recur, 'daily'); assert.equal(parseQuick('مراجعة كل اسبوع').recur, 'weekly'); assert.equal(parseQuick('report monthly').recur, 'monthly'); });
t('"waiting on someone" in Arabic is not a date', () => { const q = parseQuick('مستني حد يرد'); assert.equal(q.due, null); assert.equal(q.title, 'مستني حد يرد'); });
console.log(`\n${pass} passed`);
