// What the start screen offers, how it ranks it, and what it writes in the diary.   node --test tests/phone/today.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const load = createRequire(import.meta.url); load('../../phone/data.js'); load('../../phone/pics.js'); load('../../phone/how.js');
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
  assert.equal(garden('2027-03-06T09:00:00').T.outSay(PL[id('Tomatoes')], at('2027-03-06T09:00')), 'about April 16');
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
