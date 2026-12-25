// What the start screen offers, how it ranks it, and what it writes in the diary.   node --test tests/phone/today.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const load = createRequire(import.meta.url); load('../../phone/data.js'); load('../../phone/pics.js'); load('../../phone/how.js'); const Best = load('../../phone/best.js');
const Planner = load('../../phone/engine.js'), Today = load('../../phone/today.js'), { PL, CHORE } = DATA;
const id = n => { const i = PL.findIndex(p => p.n === n); assert.ok(i >= 0, n); return i; }, at = t => +new Date(t), slot = (y, m, half) => y * 24 + (m - 1) * 2 + half;
function garden(when, more = {}) {
  const S = { wx: null, dirt: null, grown: {}, flowers: true, log: [], seed: {}, picks: {}, ...more }, now = () => new Date(when), E = Planner(DATA, { now, get: () => S }); PL.forEach(E.setOn);
  return { S, E, T: Today(DATA, E, { now, get: () => S }) };
}
const forecast = (when, lows, his) => ({ at: at(when), from: 'test', past: [], soil: null, days: lows.map((lo, i) => { const d = new Date(when); d.setDate(d.getDate() + i); return { d: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, lo, hi: his?.[i] ?? lo + 20, rain: 0 }; }) });
const names = L => L.map(x => x.name);
const DATES = []; for (let m = 0; m < 12; m++) for (const d of [8, 24]) DATES.push(`2027-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}T09:00:00`);

test('it offers exactly what data.js says you can do, all year', () => {
  for (const when of DATES) { const { E, T } = garden(when); for (const k of ['si', 's', 'g', 't']) assert.deepEqual(T.list[k].map(x => x.i).sort((a, b) => a - b), PL.filter(p => p.on[k][E.mod(E.NOW)]).map(p => p.i), `${when} ${k}`); }
});
test('every plant and every chore has its own picture, and nothing is blank', () => {
  const seen = new Map(); for (const p of PL) { const s = PIC(p); assert.ok(s && !/undefined|NaN/.test(s), p.n); assert.ok(!seen.has(s), `${p.n} looks just like ${seen.get(s)}`); seen.set(s, p.n); }
  for (const half of CHORE) for (const [t] of half) assert.ok(CHOREPIC(t) && !/undefined|NaN/.test(CHOREPIC(t)), t);
});
test('every way to plant every crop comes with steps', () => {
  for (const p of PL) for (const [k, codes] of [['si', ['si']], ['s', ['s', 'B']], ['g', ['sg', 'tg']], ['t', ['t']]]) if (p.x.some(c => c.some(q => codes.includes(q)))) { const h = HOWTO(p, k); assert.ok(h.steps.length > 1, `${p.n} ${k}`); assert.ok(!/undefined|NaN|null/.test(JSON.stringify(h)), `${p.n} ${k}`); }
});
test('your own seedlings come first in April', () => {
  const { T } = garden('2027-04-17T09:00:00', { log: [{ k: 'si|' + id('Tomatoes'), t: 'Started tomatoes indoors', s: slot(2027, 3, 0), at: at('2027-03-06T10:00') }] });
  assert.equal(T.list.order[0], 't'); assert.equal(T.list.t[0].name, 'Tomatoes'); assert.match(T.list.t[0].why, /^Started 6 weeks ago\./); assert.ok(T.list.t[0].ready);
});
test('seedlings that are too young stay inside', () => {
  const { T } = garden('2027-04-17T09:00:00', { log: [{ k: 'si|' + id('Tomatoes'), t: '', s: slot(2027, 4, 1), at: at('2027-04-16T10:00') }] }), x = T.list.t.find(x => x.name === 'Tomatoes'); assert.ok(x.already); assert.match(x.why, /Ready about May/);
});
test('indoors leads in winter, outside leads after the last freeze', () => {
  assert.equal(garden('2027-02-08T09:00:00').T.list.order[0], 'si'); assert.equal(garden('2027-04-24T09:00:00').T.list.order[0], 't'); assert.equal(garden('2027-09-08T09:00:00').T.list.order[0], 't');
});
test('a hard freeze puts the covers first, and only then', () => {
  const when = '2026-12-24T09:00:00', cold = garden(when, { wx: forecast(when, [40, 22, 30, 40]) }).T; assert.equal(cold.list.order[0], 'c'); assert.equal(cold.list.c[0].name, 'Cover the beds'); assert.match(cold.list.c[0].why, /^Tonight\. Down to 22°\./);
  assert.ok(!names(garden(when, { wx: forecast(when, [40, 32, 30, 40]) }).T.list.c).includes('Cover the beds')); assert.ok(!names(garden(when).T.list.c).includes('Cover the beds'));
});
test('it never says last chance when there is another one soon', () => {
  for (const when of DATES) for (const k of ['si', 's', 'g', 't']) { const { E, T } = garden(when); for (const x of T.list[k]) if (/^Last chance/.test(x.why)) for (let j = 1; j < 7; j++) assert.ok(!['si', 's', 'g', 't'].some(q => x.p.on[q][E.mod(E.NOW + j)]), `${when} ${x.name}`); }
});
test('old weather says how old it is, and very old weather is not used', () => {
  const now = '2026-12-24T09:00:00', w = f => garden(now, { wx: f }).T.weather();
  assert.equal(w(forecast(now, [40, 41, 42])).old, ''); assert.equal(w(forecast('2026-12-22T08:00', [40, 41, 42, 43, 44, 45])).old, 'Forecast from Tuesday'); const dead = w(forecast('2026-12-19T09:00', [10, 10, 10, 10, 10, 10, 10, 10]));
  assert.equal(dead.old, 'Last forecast was December 19'); assert.equal(dead.live, false); assert.match(dead.say, /Freezing nights are normal/); assert.equal(w(null).old, 'No forecast yet');
});
test('you only pick what could be ready', () => {
  const kale = id('Kale'), just = garden('2026-12-24T09:00:00', { log: [{ k: 's|' + kale, t: '', s: slot(2026, 12, 1), at: at('2026-12-16T09:00') }] }).T; assert.ok(!names(just.list.h).includes('Kale'));
  const grown = garden('2026-12-24T09:00:00', { log: [{ k: 't|' + kale, t: '', s: slot(2026, 9, 0), at: at('2026-09-05T09:00') }] }).T; assert.equal(grown.list.h[0].name, 'Kale'); assert.equal(grown.list.h[0].why, 'Until May 31.');
  assert.match(garden('2026-12-24T09:00:00').T.list.h.find(x => x.name === 'Kale').why, /if you planted any/);
});
test('chores about a tree you don’t have stay away', () => {
  assert.ok(names(garden('2027-02-08T09:00:00').T.list.c).includes('Prune the peach')); assert.ok(!names(garden('2027-02-08T09:00:00', { grown: { Peaches: false } }).T.list.c).includes('Prune the peach'));
});
test('Rest is still on the official list', () => { const r = garden('2026-12-24T09:00:00').T.list.c.at(-1); assert.deepEqual([r.name, r.why], ['Rest', 'It’s on the official list.']); });
test('what it writes is the same kind of diary entry as always', () => {
  const { T, S, E } = garden('2027-03-06T09:00:00'), i = id('Tomatoes'); assert.deepEqual(T.note('si|' + i), { k: 'si|' + i, t: 'Started tomatoes indoors', s: E.NOW, at: at('2027-03-06T09:00:00') });
  const e = T.note('s|' + id('Beets'), 'g'); assert.equal(e.k, 'g|' + id('Beets')); assert.equal(e.t, 'Put beets in the greenhouse'); S.log.push(e); S.picks['s|' + id('Beets')] = { at: e.at, did: e.at, as: e.k }; T.build(); assert.ok(T.isDone('s|' + id('Beets'))); assert.equal(T.did('s|' + id('Beets')), 'g');
  const c = T.note('c1'); assert.deepEqual([c.k, c.t], ['c1', CHORE[4][1][0]]); assert.ok(E.did('g|' + id('Beets'), E.NOW));
});
test('it says when seedlings go out, never before data.js allows it', () => {
  for (const when of DATES) { const { T, E } = garden(when); for (const x of T.list.si) { const o = T.outAt(x.p, at(when)); if (o) { const a = E.mod(T.slot(o)); assert.ok(x.p.on.t[a] || x.p.on.g[a], `${when} ${x.name}`); assert.ok(o >= at(when) + 14 * 864e5, `${when} ${x.name} too soon`); } } }
  assert.equal(garden('2027-03-06T09:00:00').T.outSay(PL[id('Tomatoes')], at('2027-03-06T09:00')), 'about April 24');
});
test('picks are let go after two weeks, or when the job closes', () => {
  const now = '2027-03-06T09:00:00', t = 'si|' + id('Tomatoes'), { T } = garden(now, { picks: { [t]: { at: at(now) - 864e5 }, ['si|' + id('Peppers')]: { at: at(now) - 20 * 864e5 }, ['si|' + id('Okra')]: { at: at(now) }, junk: 5 } }); assert.deepEqual(Object.keys(T.livePicks()), [t]);
});
test('an odd or old diary does no harm', () => {
  const { T } = garden('2027-03-06T09:00:00', { log: [{ k: 'own1', t: 'Fixed the gate', s: 5, at: 1 }, { k: 'si|999', t: '', s: 1, at: 1 }, { k: 'c3', t: 'x', s: slot(2020, 1, 0), at: 0 }, { k: 's|' + id('Beets'), t: '', s: slot(2024, 3, 0), at: at('2024-03-06') }] }); assert.ok(T.list.s.length); assert.ok(T.list.s.find(x => x.name === 'Beets').mine);
});
test('coming up shows every opening once, on the right date', () => {
  const { T, E } = garden('2027-01-08T09:00:00'); for (let a = E.NOW + 1; a < E.NOW + 9; a++) for (const g of T.ahead(a, true)) if (g.k !== 'c' && g.k !== 'h') for (const x of g.items) assert.ok(x.p.on[g.k][E.mod(a)] && !x.p.on[g.k][E.mod(a - 1)], `${x.name} ${a}`);
});
test('the order list goes by when you’d plant it', () => {
  const { T, E } = garden('2026-12-24T09:00:00', { seed: { [id('Tomatoes')]: 'buy', [id('Garlic')]: 'buy', [id('Kale')]: 'have' } }), L = T.toBuy(); assert.deepEqual(L.map(g => names(g.items)), [['Tomatoes'], ['Garlic']]); assert.ok(L[0].a > E.NOW && L[0].a < L[1].a);
});
test('the widget has something to say every day of the year', () => {
  for (let n = 0; n < 366; n++) { const w = garden(+new Date(2028, 0, 1 + n, 9)).T.widget(), s = JSON.stringify(w); assert.ok(w.frost && w.more && w.jobs.length >= 2 && w.jobs.length <= 5 && Number.isInteger(w.soil), s); for (const j of w.jobs) assert.ok(j.text.length < 40 && j.note.length < 26 && /^#/.test(j.color), j.text + ' ' + j.note); assert.doesNotMatch(s, /undefined|NaN|null/); }
});
test('the widget leads with what you picked, then the same next job as the start screen', () => {
  const now = '2027-03-06T09:00:00', plain = garden(now).T; assert.equal(plain.widget().jobs[0].text, plain.list[plain.list.order[0]][0].job); const beets = 's|' + id('Beets'), g = garden(now, { picks: { [beets]: { at: at(now) } } }); assert.equal(g.T.widget().jobs[0].text, 'Sow beets');
  g.S.log.push(g.T.note(beets)); g.T.build(); assert.ok(!g.T.widget().jobs.some(j => j.text === 'Sow beets'), 'done jobs leave the widget'); assert.equal(plain.widget().days, 'Mar 6'); assert.equal(plain.widget().label, 'Saturday');
});

/* ---- best, or just allowed ---- */
const list = (T, k, n) => T.list[k].find(x => x.p.n === n), wx = (when, lo, soil, hi) => ({ ...forecast(when, Array(9).fill(lo), hi && Array(9).fill(hi)), soil });
test('every best stretch sits inside a window that data.js already has, and none of them move one', () => {
  const E = garden('2027-01-08T09:00').E, code = { si: ['si'], s: ['s', 'B'], t: ['t'] }, start = a => `${(a % 24 >> 1) + 1}-${a % 2 ? 16 : 1}`, end = a => { const m = (a % 24 >> 1) + 1; return `${m}-${a % 2 ? new Date(2027, m, 0).getDate() : 15}`; }, n = s => { const [m, d] = s.split('-').map(Number); assert.ok(m && d); return m * 100 + d; };
  assert.equal(Object.keys(Best.TABLE).length, 11);
  for (const [name, ways] of Object.entries(Best.TABLE)) { const p = PL[id(name)]; for (const [k, S] of Object.entries(ways)) { const runs = E.runs(p.x.map(c => c.some(q => code[k].includes(q)))).map(([a, l]) => [start(a), end(a + l - 1)].join()); for (const e of S) {
    assert.ok(runs.includes([e.open, e.close].join()), `${name} ${k} ${e.open} to ${e.close} is not a window: ${runs}`); const L = [e.open, e.from, e.to, e.then?.[0], e.close].filter(Boolean).map(n); assert.deepEqual(L, [...L].sort((a, b) => a - b), name); if (e.to && e.to !== e.close) assert.ok(e.late && e.after, name + ' needs words for late'); if (e.every) assert.ok(n(e.stop) <= n(e.close)); if (e.pick) assert.ok(e.pick.length >= 4 && e.pick.length % 2 === 0);
  } } }
});
test('early, best and late change on the right days', () => {
  const at = (n, k, when) => { const b = Best(PL[id(n)], k, new Date(when + 'T09:00')); return b && b.stage; };
  assert.deepEqual(['04-15', '04-16', '04-23', '04-24', '05-15', '05-16', '06-30', '07-01'].map(d => at('Tomatoes', 't', '2027-' + d)), [null, 'early', 'early', 'best', 'best', 'late', 'late', null]);
  assert.deepEqual(['03-06', '03-07', '08-16', '09-17', '09-18'].map(d => at('Spinach', 's', '2027-' + d)), ['best', 'late', 'best', 'best', 'late']); assert.equal(at('Kale', 's', '2027-03-06'), null); assert.equal(at('Garlic', 's', '2027-10-20'), null);
});
test('the start screen says best, early and late, and beans are left alone', () => {
  const why = (when, k, n, more) => list(garden(when, more).T, k, n).why;
  assert.equal(why('2027-04-28T09:00', 't', 'Tomatoes'), 'Best by May 15. Buy plants, or use your own.'); assert.equal(why('2027-04-17T09:00', 't', 'Tomatoes', { wx: wx('2027-04-17T08:00', 50, 62) }), 'Early. Best from April 24. Buy plants, or use your own.');
  assert.equal(why('2027-03-05T09:00', 's', 'Spinach'), 'Last good week. After that, it usually bolts first.'); assert.equal(why('2027-03-06T09:00', 's', 'Spinach'), 'Last good weekend. After that, it usually bolts first.'); assert.equal(why('2027-04-05T09:00', 's', 'Leaf lettuce'), 'Too late from seed. Buy plants.');
  assert.equal(why('2027-05-28T09:00', 's', 'Beans, bush'), 'Needs 60° soil. It’s usually 69° now.'); assert.match(why('2027-08-12T09:00', 's', 'Beans, bush'), /^Last good week\./); assert.match(why('2027-10-20T09:00', 's', 'Garlic'), /^Until November 30\.$/);
});
test('on a Saturday, best from tomorrow counts as this weekend', () => { assert.match(list(garden('2027-03-05T09:00').T, 'si', 'Tomatoes').why, /^Early/); assert.match(list(garden('2033-03-05T09:00').T, 'si', 'Tomatoes').why, /^Best now\. They’d go out about April 24\.$/); });
test('what has to wait is gathered up, and is still in its own list too', () => {
  const when = '2027-04-17T09:00', { T } = garden(when, { wx: { ...forecast(when, [50, 48, 47, 42, 41, 31, 31, 42, 50]), soil: 59 } }); assert.deepEqual(names(T.list.held).slice(0, 3), ['Tomatoes', 'Bush beans', 'Cucumbers']);
  assert.equal(T.list.held[0].why, '31° Wednesday night. Look again next weekend.'); assert.equal(T.list.held[1].why, 'Soil’s 59°. Beans want 60°. Look again next weekend.'); assert.equal(new Set(T.list.held.map(x => x.i)).size, T.list.held.length, 'one line each'); for (const x of T.list.held) assert.ok(T.list[x.k].includes(x));
  assert.ok(!T.widget().jobs.some(j => /tomatoes|beans/.test(j.text)), 'the widget doesn’t send you out to plant them');
});
test('with no fresh forecast it goes by the calendar, and says so', () => {
  for (const wxx of [null, wx('2027-04-10T08:00', 60, 70)]) { const { T } = garden('2027-04-17T09:00', { wx: wxx }), x = list(T, 't', 'Tomatoes'); assert.equal(x.why, 'Best from April 24. Check tonight’s low first.'); assert.equal(T.timing(x.id).word, 'Not yet'); }
  assert.equal(garden('2027-05-02T09:00').T.list.held[0].why, 'Best from May 10. Check tonight’s low first.'); assert.match(list(garden('2027-05-12T09:00').T, 't', 'Peppers').why, /^Best now\./);
});
test('warm soil and warm nights bring peppers forward, and cold ones hold them back', () => {
  const t = '2027-05-03T09:00', P = w => list(garden(t, { wx: w }).T, 't', 'Peppers'); assert.match(P(wx(t, 57, 67)).why, /^Best now\./); assert.match(P(wx(t, 57, 61)).why, /^Soil’s 61°\. Peppers want 65°\./); assert.equal(P(wx(t, 47, 67)).held, 'nights');
});
test('it nudges you to sow more, and knows when to stop', () => {
  const L = id('Leaf lettuce'), log = d => [{ k: 's|' + L, t: '', s: slot(2027, +d.slice(5, 7), +d.slice(8) > 15 ? 1 : 0), at: at(d + 'T10:00') }], g = (now, d) => { const { T } = garden(now + 'T09:00', { log: log(d) }); return [T, list(T, 's', 'Leaf lettuce')]; };
  let [T, x] = g('2027-08-20', '2027-08-06'); assert.equal(x.why, 'Your last row went in August 6. Sow more, until September 15.'); assert.ok(!x.already); assert.deepEqual(T.timing(x.id).rows.map(r => r[0]), ['Today', 'September 3', 'September 15']);
  [T, x] = g('2027-08-12', '2027-08-06'); assert.equal(x.why, 'You planted some last week. Next row August 20.'); assert.ok(x.already); [T, x] = g('2027-09-18', '2027-09-04'); assert.ok(x.already, 'too late for another'); assert.doesNotMatch(x.why, /more|Next/);
  const seen = T.widget(); assert.ok(seen.jobs.length >= 2);
});
test('beans that are a few days late get a mention, not a place on the list', () => {
  const { T } = garden('2027-08-20T09:00'); assert.equal(T.list.gone[0].why, '5 days late. A 50-day kind might still make it.'); assert.ok(!list(T, 's', 'Beans, bush')); assert.equal(T.timing(T.list.gone[0].id).word, '5 days late'); assert.equal(garden('2027-08-31T09:00').T.list.gone.length, 0); assert.equal(garden('2027-08-12T09:00').T.list.gone.length, 0);
});
test('the four answers make sense on every day of the year, with and without weather', () => {
  for (let n = 0; n < 366; n += 2) for (const live of [0, 1]) { const when = +new Date(2027, 0, 1 + n, 9), { T } = garden(when, live ? { wx: wx(when, 52, 63) } : {}); for (const x of [...T.list.si, ...T.list.s, ...T.list.t, ...T.list.gone]) {
    const w = T.timing(x.id); assert.equal(!!w, !!x.timed, x.name); if (!w) continue; const s = JSON.stringify(w), where = `${new Date(when).toDateString()} ${x.id} ${x.name} ${s}`; assert.doesNotMatch(s, /undefined|NaN|null|Invalid|%/, where); assert.ok(w.word.length < 16 && w.say.length > 5 && w.say.length < 130, where); for (const [a, b] of w.facts) assert.ok(a.length < 16 && b.length < 40, where); if (w.strip.length) assert.equal(w.strip.filter(p => p.on).length, 1, where); if (w.now) assert.ok(!x.wait, where);
  } }
});
test('without best.js it works the way it did', () => {
  const keep = globalThis.Best; try { delete globalThis.Best; const { T } = garden('2027-04-17T09:00'); assert.equal(list(T, 't', 'Tomatoes').why, 'Buy plants, or use your own. Until June 30.'); assert.equal(T.list.held.length, 0); assert.ok(T.widget().jobs.length); assert.equal(T.orderBy(PL[id('Peppers')]), ''); } finally { globalThis.Best = keep; }
});
test('seed orders count back three weeks from the best start', () => { const { T } = garden('2026-12-24T09:00'), by = n => T.orderBy(PL[id(n)]); assert.deepEqual([by('Tomatoes'), by('Peppers'), by('Broccoli'), by('Kale')], ['February 13', 'February 22', 'June 19', '']); });
test('a warm spell with a hard freeze behind it says so, and summer counts down to frost', () => {
  const t = '2027-03-06T09:00', w = garden(t, { wx: forecast(t, [40, 60, 60, 50, 46, 43, 40, 27, 21], [69, 80, 78, 61, 50, 45, 56, 54, 51]) }).T.weather(); assert.deepEqual([w.head, w.tail, w.level], ['80° tomorrow. 21° next Saturday night.', 'Don’t fall for it.', 3]);
  assert.equal(garden(t, { wx: forecast(t, [40, 22, 30, 40], [75, 75, 50, 50]) }).T.weather().head, undefined, 'a freeze tonight is about the covers'); assert.equal(garden('2027-08-20T09:00').T.weather().head, 'About 11 weeks to frost.'); assert.equal(garden('2027-06-20T09:00').T.weather().head, undefined);
});
test('plants you already raised aren’t called a gamble', () => { const t = '2027-03-06T09:00', x = list(garden(t, { log: [{ k: 'si|' + id('Broccoli'), t: '', s: slot(2027, 1, 1), at: at('2027-01-24T10:00') }] }).T, 't', 'Broccoli'); assert.equal(x.why, 'Started 6 weeks ago.'); assert.equal(x.tag, ''); assert.match(list(garden(t).T, 't', 'Broccoli').why, /^A gamble\. Fall’s surer\./); });
