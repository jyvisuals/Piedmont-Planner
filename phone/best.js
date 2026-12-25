/* When a window is at its best, not just open. The windows themselves live in data.js and nothing here changes them.
   Only the 12 crops that were checked are in here. Every other plant works exactly as it did.

   Where the dates come from: 17 springs and falls of weather for Carrboro (2010 to 2026, NOAA's Duke Forest station matched to Carrboro's
   own thermometer), counting back from frost and short days the way Virginia Extension does it, and the soil marks in NC Extension's guides.
   docs/best-dates.md has the reasoning, the sources, and which marks are judgment.

   Each season repeats the window it belongs to (open, close), and a test checks that against data.js.
     from, to   the best stretch. Leave one out and that side runs to the edge of the window
     late       what to say after `to`. `then` is [date, words] for when it gets worse
     say        words that hold for the whole window
     quiet      say nothing until the last good day is close
     every      sow more this many days after the last row, until `stop`
     miss       what waiting two weeks costs you once that runs past the best stretch
     cost       what it costs before then: warm (cold plants sit still, so not much), or few (a few days)
     after      what happens past `to`, for the last good week
     pick       planted on, first picked: pairs from the middle of those 17 years. Spring crops take longer than the packet says */
(function (root) {
  'use strict';
  const SHOT = 'A long shot before frost.';
  const TABLE = {
    'Tomatoes': {
      si: [{ open: '3-1', close: '4-30', from: '3-6', to: '3-20', after: 'After that, it’s a second round.', late: 'Fine for a second round.', cost: 'warm' }],
      t: [{ open: '4-16', close: '6-30', from: '4-24', to: '5-15', after: 'After that, waiting costs more.', late: 'Late, but there’s time.', cost: 'warm', pick: ['4-17', '7-13', '5-1', '7-21', '5-29', '8-11'] }] },
    'Peppers': { si: [{ open: '2-16', close: '3-31', from: '3-15', cost: 'warm' }], t: [{ open: '5-1', close: '6-15', from: '5-10', cost: 'warm', pick: ['5-1', '7-24', '5-24', '8-6', '6-12', '8-22'] }] },
    'Sweet potatoes': { t: [{ open: '5-1', close: '7-15', from: '5-10', to: '6-10', after: 'After that, quick kinds only.', late: 'Quick kinds only, by June 28.', then: ['6-28', SHOT], cost: 'warm', miss: 'Less crop' }] },
    'Cucumbers': {
      s: [{ open: '4-16', close: '8-15', from: '4-24', to: '8-7', after: 'After that, frost usually wins.', late: SHOT, cost: 'warm', miss: 'Frost wins', pick: ['4-17', '6-28', '5-1', '7-5', '5-29', '7-23', '7-24', '9-17', '8-5', '10-7'] }],
      t: [{ open: '4-16', close: '8-15', from: '4-24', cost: 'warm' }] },
    'Beans, bush': { s: [{ open: '4-16', close: '8-15', to: '8-15', quiet: 1, every: 14, stop: '8-15', after: 'After that, frost usually wins.', cost: 'warm', miss: 'Frost wins', gone: 'A 50-day kind might still make it.', pick: ['4-17', '6-21', '5-1', '6-28', '5-29', '7-20', '7-24', '9-13', '8-15', '10-13', '8-20', '10-26'] }] },
    'Zinnias': { s: [{ open: '4-16', close: '7-31', from: '5-8', cost: 'warm' }] },
    'Leaf lettuce': { s: [
      { open: '2-1', close: '4-30', to: '3-8', after: 'After that, the heat usually wins.', late: 'Late. The heat usually wins.', then: ['3-31', 'Too late from seed. Buy plants.'], every: 14, stop: '3-15', cost: 'few', miss: 'Heat wins', pick: ['2-1', '4-17', '3-1', '4-27', '4-1', '5-16', '4-30', '6-9'] },
      { open: '8-1', close: '9-30', to: '9-15', after: 'After that, it needs a cover.', late: 'Late. Give it a cover.', every: 14, stop: '9-15', miss: 'Needs cover', pick: ['8-6', '9-14', '8-20', '9-28', '9-15', '10-29'] }] },
    'Spinach': { s: [
      { open: '2-16', close: '3-31', to: '3-6', after: 'After that, it usually bolts first.', late: 'Late. It usually bolts first.', cost: 'few', miss: 'It bolts', pick: ['2-15', '4-22', '3-1', '4-30', '3-31', '5-21'] },
      { open: '8-16', close: '10-15', to: '9-17', after: 'After that, you pick it in February.', late: 'Late. Pick it in February.', miss: 'A long wait' }] },
    'Carrots': { s: [{ open: '6-16', close: '9-30', to: '8-25', quiet: 1, every: 21, stop: '8-25', after: 'After that, they stay small till spring.', late: 'Late. They’ll stay small till spring.', miss: 'Small ones' }] },
    'Broccoli': {
      si: [{ open: '7-1', close: '8-15', to: '7-24', after: 'After that, it’s late for fall.', late: 'Late for fall.', order: '6-19' }],
      t: [{ open: '2-16', close: '3-31', say: 'A gamble. Fall’s surer.' }, { open: '8-1', close: '9-15', to: '8-28', after: 'After that, it’s cutting it close.', late: 'Late, but worth a try.', miss: 'Cuts it close' }] },
    'Peas, vining': { s: [{ open: '2-1', close: '3-31', to: '2-28', after: 'After that, the heat catches up.', late: 'Late, but worth a row.', cost: 'few', miss: 'Heat wins', pick: ['2-1', '5-2', '3-1', '5-12', '3-31', '5-30'] }] }
  };
  const md = s => s.split('-').map(Number), num = s => { const [m, d] = md(s); return m * 100 + d; }, on = (s, y) => { const [m, d] = md(s); return new Date(y, m - 1, d, 12); };
  const days = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const full = (e, d) => { const y = d.getFullYear(), at = s => s ? on(s, y) : null; return { ...e, open: at(e.open), close: at(e.close), from: at(e.from), to: at(e.to), stop: at(e.stop) }; };

  /* the season you're in for one kind of job, or null. stage is early, best or late, and left is how many days of best remain */
  function Best(p, k, when) {
    const d = new Date(when), n = (d.getMonth() + 1) * 100 + d.getDate(), e = (TABLE[p.n]?.[k] || []).find(e => num(e.open) <= n && n <= num(e.close)); if (!e) return null;
    const stage = e.from && n < num(e.from) ? 'early' : e.to && n > num(e.to) ? 'late' : 'best', worse = e.then && n > num(e.then[0]);
    const f = full(e, d); return { ...f, stage, left: f.to && stage === 'best' ? days(d, f.to) : null, lateSay: stage === 'late' ? worse ? e.then[1] : e.late : '', worse: !!worse };
  }
  /* the seasons ahead of you, soonest first. For seed orders */
  Best.next = (p, when) => { const d = new Date(when), o = []; for (const y of [d.getFullYear(), d.getFullYear() + 1]) for (const k of ['si', 's']) for (const e of TABLE[p.n]?.[k] || []) { const s = on(e.from || e.open, y); if (s > d) o.push({ k, start: s, order: e.order ? on(e.order, y) : new Date(s.getFullYear(), s.getMonth(), s.getDate() - 21, 12) }); } return o.sort((a, b) => a.start - b.start)[0] || null; };
  /* the window shut within the last two weeks */
  Best.gone = (p, when) => { const d = new Date(when); for (const e of TABLE[p.n]?.s || []) if (e.gone) { const n = days(on(e.close, d.getFullYear()), d); if (n > 0 && n < 15) return { days: n, last: on(e.close, d.getFullYear()), say: e.gone, pick: along(e, d) }; } return null; };
  /* roughly when you'd pick it, or null */
  Best.pick = (p, k, when) => { const b = Best(p, k, when); return b?.pick ? along(b, new Date(when)) : null; };
  function along(b, d) { const y = d.getFullYear(), P = []; for (let i = 0; i < b.pick.length; i += 2) P.push([+on(b.pick[i], y), +on(b.pick[i + 1], y)]); const t = +d; let i = 1; while (i < P.length - 1 && t > P[i][0]) i++; const [[a, x], [c, z]] = [P[i - 1], P[i]]; return Math.max(P[0][1] - 5 * 864e5, x + (z - x) * (t - a) / (c - a)); }
  Best.TABLE = TABLE; Best.days = days;
  root.Best = Best;
  if (typeof module !== 'undefined' && module.exports) module.exports = Best;
})(typeof globalThis !== 'undefined' ? globalThis : this);
