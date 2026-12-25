// The planner's logic and data, checked without a browser.   node --test tests/phone/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../../phone/data.js');
const Planner = require('../../phone/engine.js'), DATA = globalThis.DATA;
const CODES = new Set(['si', 's', 'B', 'sg', 'tg', 't', 'h', 'hc', '*']);
const mk = (when, state = {}) => Planner(DATA, { now: () => new Date(when), get: () => ({ wx: null, dirt: null, grown: {}, flowers: true, log: [], seed: {}, ...state }) });
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const wx = (when, lows, more = {}) => { const o = new Date(when); return { at: +o, from: 'test', soil: null, past: [], days: lows.map((lo, i) => { const d = new Date(o); d.setHours(12); d.setDate(d.getDate() + i); return { d: iso(d), lo, hi: lo + 20, rain: 0 }; }), ...more }; };

test('every plant has a full, legal year', () => {
  assert.equal(DATA.PL.length, 83); assert.equal(new Set(DATA.PL.map(p => p.n)).size, 83);
  for (const p of DATA.PL) {
    assert.equal(p.m.length, 24, p.n);
    for (const c of p.m) for (const q of c ? c.split('/') : []) assert.ok(CODES.has(q), `${p.n}: ${q}`);
    const has = k => p.m.some(c => c.split('/').some(q => k.includes(q)));
    assert.ok(has(['si', 's', 'B', 't', 'sg', 'tg']), `${p.n} is never planted`);
    if (!p.f) assert.ok(has(['h', 'hc']), `${p.n} is never picked`);
    for (const e of p.e) assert.ok(DATA.EV[e] && /^https:/.test(DATA.EV[e][1]), `${p.n}: source ${e}`);
    for (const v of p.v) assert.ok(v[0], p.n);
    assert.ok(DATA.ART[DATA.ARTOF[p.n] ?? p.n] || DATA.ART.sprout, `${p.n} has no drawing`);
  }
});
test('plants keep their places, because diaries point at them by number', () => {
  const want = { 0: 'Arugula', 76: DATA.PL[76].n, 77: 'Peaches', 78: 'Figs', 79: 'Persimmons', 80: 'Raspberries', 81: 'Honeyberries', 82: 'Willow' };
  for (const [i, n] of Object.entries(want)) assert.equal(DATA.PL[i].n, n);
});
// Sweet corn is the exception: NC State and the Southeast handbook both start it in late March, while its growing tip is still underground.
test('nothing tender goes outside before mid-April or is sown after summer', () => {
  for (const n of DATA.TEN) { const p = DATA.PL.find(x => x.n === n); assert.ok(p, n); p.m.forEach((c, i) => { if (c.split('/').some(q => q === 't' || q === 's')) assert.ok(i >= (n === 'Sweet corn' ? 5 : 7) && i <= 17, `${n} goes out in half-month ${i}`); }); }
});
test('chores: every half-month has some, none has a stray place', () => { assert.equal(DATA.CHORE.length, 24); for (const l of DATA.CHORE) { assert.ok(l.length >= 3); for (const c of l) assert.ok('bghn'.includes(c[2]) && c[0]); } });

test('winter has food in it', () => {
  const E = mk('2026-12-24T09:00'), names = E.jobs('h', E.NOW).map(j => j.p.n);
  for (const n of ['Kale', 'Collards', 'Leeks', 'Carrots', 'Parsnips']) assert.ok(names.includes(n), n);
  assert.ok(E.covered(DATA.PL.find(p => p.n === 'Kale'), E.NOW));
  assert.deepEqual(E.anytime().map(p => p.n).sort(), ['Rosemary', 'Sage', 'Thyme']);
});
test('dates read right, leap years included', () => {
  const E = mk('2028-02-20T09:00'); assert.equal(E.label(E.NOW), 'Late February'); assert.equal(E.days(E.NOW), '16–29'); assert.equal(mk('2027-02-20T09:00').days(mk('2027-02-20T09:00').NOW), '16–28');
  assert.equal(E.label(E.NOW + 24), 'Late February 2029');
});
test('willow waits to be cut until it has been planted', () => {
  const w = DATA.PL[82]; let E = mk('2026-12-24T09:00'); assert.ok(!w.on.h[23]); assert.ok(w.on.t[23]);
  E = mk('2026-12-24T09:00', { grown: { Willow: true } }); assert.ok(w.on.h[23]); assert.ok(!w.on.t[23]); mk('2026-12-24T09:00');
});

test('frost words', () => {
  const t = '2026-12-24T09:00', f = l => mk(t, { wx: wx(t, l) }).frostSay();
  assert.deepEqual(f([40, 22, 30, 40]), ['Cover the beds tonight.', 'Down to 22°.', 3]);
  assert.deepEqual(f([40, 27, 30, 40]).slice(0, 2), ['27° tonight.', 'Keep the covers handy.']);
  assert.match(f([40, 45, 44, 41])[0], /^No freeze through/);
  assert.deepEqual(mk('2027-04-20T09:00', { wx: wx('2027-04-20T09:00', [50, 50, 35, 50]) }).frostSay().slice(0, 1), ['Cover the tender plants Wednesday night.']);
  assert.equal(mk('2027-01-20T09:00', { wx: wx('2027-01-20T09:00', [50, 35]) }).frostSay()[2], 1, '35° in January is nothing');
});
test('an old or broken forecast is never used', () => {
  assert.equal(mk('2026-12-28T09:00', { wx: wx('2026-12-24T09:00', [20, 20, 20, 20, 20, 20, 20, 20]) }).frostSay(), null);
  for (const bad of [null, {}, { at: 0 }, { at: +new Date('2026-12-24T09:00'), days: 'no' }, { at: +new Date('2026-12-24T09:00'), days: [{ d: '2026-12-25', lo: null }] }]) assert.equal(mk('2026-12-24T09:00', { wx: bad }).frostSay(), null);
});
test('frost alerts: only cold nights, at 4 that afternoon, never in the past, and honest about age', () => {
  const t = '2026-12-24T09:00', a = mk(t, { wx: wx(t, [40, 22, 40, 24, 26]) }).alerts();
  assert.deepEqual(a.map(x => [new Date(x.at).getDate(), new Date(x.at).getHours(), x.title]), [[24, 16, 'Cover the beds tonight'], [26, 16, 'Cover the beds tonight']]);
  assert.equal(a[0].body, 'Down to 22°.'); assert.equal(a[1].body, 'Down to 24°. That’s Thursday’s forecast.');
  assert.equal(mk('2026-12-24T18:00', { wx: wx('2026-12-24T18:00', [40, 22, 40]) }).alerts().length, 0);
  assert.equal(new Set(a.map(x => x.id)).size, a.length);
});
test('soil: your thermometer first, then the model, then normal', () => {
  const t = '2027-04-10T09:00', at = +new Date(t), w = wx(t, [50, 50], { soil: 58.4 });
  assert.equal(mk(t, { wx: w, dirt: { t: 63, at } }).soilAt(mk(t).NOW), 63); assert.equal(mk(t, { wx: w, dirt: { t: 63, at: at - 11 * 864e5 } }).soilAt(mk(t).NOW), 58);
  assert.equal(mk(t, { wx: w }).soilFrom(mk(t).NOW), 'soil now'); assert.equal(mk(t).soilFrom(mk(t).NOW), 'usual soil'); assert.equal(mk(t).soilAt(mk(t).NOW), DATA.CLI.mean[6]);
});
test('it says to wait when soil or nights are too cold', () => {
  const t = '2027-04-20T09:00', bean = DATA.PL.find(p => p.n === 'Beans, bush'), tom = DATA.PL.find(p => p.n === 'Tomatoes');
  assert.match(mk(t, { dirt: { t: 50, at: +new Date(t) } }).wait(bean, 's', mk(t).NOW), /^Soil’s 50°\. Beans want 60°\. Look again this weekend\.$/); assert.equal(mk(t, { dirt: { t: 70, at: +new Date(t) } }).wait(bean, 's', mk(t).NOW), '');
  assert.match(mk(t, { wx: wx(t, [50, 34, 50]) }).wait(tom, 't', mk(t).NOW), /^34° tonight\. Look again this weekend\.$/); assert.equal(mk(t, { wx: wx(t, [50, 34, 50]) }).wait(tom, 't', mk(t).NOW + 1), '');
});
test('peppers and sweet potatoes wait for warm soil and warm nights, but only when there is weather to go by', () => {
  const t = '2027-05-04T09:00', pl = n => DATA.PL.find(p => p.n === n), w = (lo, soil) => mk(t, { wx: wx(t, Array(9).fill(lo), { soil }) }), ask = (E, n) => E.wait(pl(n), 't', E.NOW);
  assert.equal(ask(w(58, 60), 'Peppers'), 'Soil’s 60°. Peppers want 65°. Look again this weekend.'); assert.equal(ask(w(49, 67), 'Sweet potatoes'), 'Nights are around 49°. Sweet potatoes like 55°. Look again this weekend.');
  assert.equal(ask(w(56, 66), 'Peppers'), ''); assert.ok(w(56, 66).cozy(pl('Peppers'))); assert.ok(!w(56, 64).cozy(pl('Peppers'))); assert.ok(!mk(t).cozy(pl('Peppers')));
  assert.equal(ask(mk(t), 'Peppers'), '', 'no forecast, no made-up reason'); assert.equal(ask(w(49, 58), 'Tomatoes'), '', 'tomatoes only wait out frost, as before'); assert.match(ask(w(35, 58), 'Peppers'), /^35° tonight\./, 'frost comes first');
});
test('a week from now is next Saturday, not Saturday', () => {
  const t = '2027-03-06T09:00', E = mk(t, { wx: wx(t, [50, 50, 50, 50, 50, 50, 50, 50, 21]) }); assert.deepEqual(E.frostSay().slice(0, 2), ['Cover the beds next Saturday night.', 'Down to 21°.']); assert.equal(E.nights()[0].s, 'tonight'); assert.equal(E.nights().filter(n => /next/.test(n.s)).length, 1);
});
test('look again never points at a weekend that is still too cold', () => {
  for (let d = 12; d < 19; d++) { const t = `2027-04-${d}T09:00`, E = mk(t), dow = new Date(t).getDay(); for (let n = 0; n < 9; n++) { const s = E.again(n), sun = dow === 0 ? 0 : 7 - dow, off = /this/.test(s) ? sun : /next/.test(s) ? sun + 7 : 99; assert.ok(off >= n, `${t} ${n} ${s}`); if (dow === 6 || dow === 0) assert.ok(!/this/.test(s), 'on a weekend, look again means the next one'); } }
});
test('spring early or late, measured against normal', () => {
  const day = (n, bump) => { const d = new Date(2027, 0, n), E = mk('2027-04-15T09:00'), m = E.normalMean(n + bump); return { d: iso(d), lo: m - 10, hi: m + 10, rain: .1 }; };
  const run = bump => { const past = []; for (let n = 20; n <= 104; n++) past.push(day(n, bump)); return mk('2027-04-15T09:00', { wx: wx('2027-04-15T09:00', [50, 50], { past }) }).season(); };
  assert.ok(Math.abs(run(0).ahead) <= 1, 'a normal year is on time: ' + run(0).ahead); assert.ok(run(12).ahead >= 6, 'warm runs early: ' + run(12).ahead); assert.ok(run(-12).ahead <= -6, 'cold runs late: ' + run(-12).ahead);
  const gap = []; for (let n = 70; n <= 104; n++) gap.push(day(n, 0)); assert.equal(mk('2027-04-15T09:00', { wx: wx('2027-04-15T09:00', [50, 50], { past: gap }) }).season().ahead, undefined, 'a gap in March means no claim');
  assert.equal(mk('2027-04-15T09:00').season(), null);
});
test('rain adds up', () => { const t = '2027-06-10T09:00', past = Array.from({ length: 10 }, (_, i) => ({ d: `2027-06-0${Math.min(9, i + 1)}`, lo: 60, hi: 80, rain: .1 })), w = wx(t, [60, 60, 60, 60], { past }); w.days.forEach(d => { d.rain = .25; }); const r = mk(t, { wx: w }).rain(); assert.equal(r.week, .7); assert.equal(r.next, .8); });

const answer = when => { const at = new Date(when), time = [], lo = [], hi = [], rain = [], ht = [], a = [], b = []; for (let i = -92; i < 9; i++) { const d = new Date(at); d.setHours(12); d.setDate(d.getDate() + i); time.push(iso(d)); lo.push(30 + i / 10); hi.push(50); rain.push(.05); for (let h = 0; h < 24; h++) { ht.push(`${iso(d)}T${String(h).padStart(2, '0')}:00`); a.push(45); b.push(48); } } return { daily: { time, temperature_2m_min: lo, temperature_2m_max: hi, precipitation_sum: rain }, hourly: { time: ht, soil_temperature_6cm: a, soil_temperature_18cm: b } }; };
test('Open-Meteo’s answer turns into ours', () => {
  const when = new Date('2026-12-24T09:00'), w = Planner.fromOpenMeteo(JSON.stringify(answer(when)), when);
  assert.equal(w.days.length, 9); assert.equal(w.days[0].d, '2026-12-24'); assert.equal(w.past.length, 92); assert.equal(w.past.at(-1).d, '2026-12-23'); assert.equal(w.soil, 46); assert.equal(mk('2026-12-24T09:00', { wx: w }).nights().length, 8);
  const holes = answer(when); holes.daily.temperature_2m_min[93] = null; delete holes.hourly; const h = Planner.fromOpenMeteo(holes, when); assert.equal(h.days.length, 8); assert.equal(h.soil, null);
  assert.throws(() => Planner.fromOpenMeteo({ error: true, reason: 'nope' }, when)); assert.throws(() => Planner.fromOpenMeteo('not json', when)); assert.throws(() => Planner.fromOpenMeteo(answer(new Date('2026-11-01T09:00')), when));
  assert.match(Planner.weatherURL(), /^https:\/\/api\.open-meteo\.com\//);
});
test('a cold spell gets one alert, which says how long to leave the covers on', () => {
  const t = '2026-12-24T09:00', a = mk(t, { wx: wx(t, [40, 22, 20, 24, 23, 40, 41]) }).alerts(); assert.equal(a.length, 1); assert.equal(a[0].body, 'Down to 22°. Leave them on through Sunday night.');
  /* the next morning it's the same spell: the date it started hasn't moved, so the phone knows it already told you */
  const n = '2026-12-25T09:00', b = mk(n, { wx: wx(n, [22, 20, 24, 23, 40, 41], { past: [{ d: '2026-12-24', lo: 40, hi: 50, rain: 0 }] }) }).alerts(); assert.equal(b.length, 1); assert.equal(b[0].from, a[0].from); assert.equal(b[0].at, a[0].at + 864e5);
});
test('a freeze that gets worse is worth a second alert', () => { const t = '2026-11-02T09:00', a = mk(t, { wx: wx(t, [50, 34, 24, 50]) }).alerts(); assert.deepEqual(a.map(x => x.title), ['Cover the tender plants tonight', 'Cover the beds tonight']); assert.notEqual(a[0].from, a[1].from); });
