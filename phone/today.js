/* What you could do today, best first, and what happens after you do it. No screens in here.
   Every date comes from data.js through engine.js. This only decides which ones matter most to you, from your diary,
   your seeds and the weather. It changes nothing in either.

   Today(DATA, E, { now, get }) where E is Planner(...) and get() returns { wx, log, seed, grown, flowers, picks } */
(function (root) {
  'use strict';
  const DAY = 864e5, WEEK = 7 * DAY, WAYS = ['si', 's', 'g', 't'], KINDS = [...WAYS, 'h', 'c'];
  const COLOR = { si: '#6DB3FF', s: '#74C947', g: '#4CC9BD', t: '#B49CFF', h: '#FFC02E', c: '#FF9A7A', o: '#FFC02E', a: '#D9D5E3' };
  const NAME = { si: 'Sow indoors', s: 'Sow outside', g: 'In the greenhouse', t: 'Plant out', h: 'Pick', c: 'Chores' }, WHERE = { si: 'Indoors', s: 'Outside', g: 'Greenhouse', t: 'Outside' };
  /* what you buy when it isn't seed or a potted plant */
  const KIND = { Garlic: 'cloves', Potatoes: 'seed potatoes', 'Sweet potatoes': 'slips', Ginger: 'roots', Asparagus: 'crowns', Strawberries: 'bare roots', Peaches: 'trees', Figs: 'trees', Persimmons: 'trees', Raspberries: 'canes', Honeyberries: 'plants', Willow: 'cuttings' };
  /* what most kitchen gardens grow. It only breaks ties, so a new diary doesn't open on celery */
  const STAPLE = 'Tomatoes|Peppers|Beans, bush|Cucumbers|Summer squash|Leaf lettuce|Kale|Carrots|Peas, vining|Potatoes|Garlic|Bulb onions|Basil|Zinnias|Broccoli|Collards|Sweet potatoes|Okra|Beets|Radishes'.split('|');
  const PAST = { si: n => `Started ${n} indoors`, s: n => `Sowed ${n}`, g: n => `Put ${n} in the greenhouse`, t: n => `Transplanted ${n}`, h: n => `Harvested ${n}` };

  function Today(DATA, E, { now, get }) {
    const { PL, SOIL, TEN, CHORE } = DATA, { NOW, MON, mod, from, to, planted, show, say } = E, cap = t => t[0].toUpperCase() + t.slice(1);
    const slot = t => { const d = new Date(t); return d.getFullYear() * 24 + d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0); }, start = a => +new Date(E.yr(a), E.mo(a), mod(a) % 2 ? 16 : 1, 12);
    const date = t => { const d = new Date(t); return MON[d.getMonth()] + ' ' + d.getDate(); };
    const name = p => cap(say(p)), open = (p, k, a) => p.on[k][mod(a)];
    const until = (p, k, a = NOW) => { let e = a; while (open(p, k, e + 1) && e < a + 23) e++; return e; };
    const anyWay = (p, a) => WAYS.some(k => open(p, k, a)), seasonEnd = p => { let e = NOW; while (anyWay(p, e + 1) && e < NOW + 23) e++; return e; };
    const nextWay = p => { for (let j = 1; j < 24; j++) if (WAYS.some(k => open(p, k, NOW + j) && !open(p, k, NOW + j - 1))) return NOW + j; return null; };
    const ago = t => { const w = Math.round((+now() - t) / WEEK); return w < 1 ? 'this week' : w < 2 ? 'last week' : `${w} weeks ago`; };

    /* ---- the diary, by plant. Something ticked on an older page counts from the middle of those two weeks ---- */
    const when = l => slot(l.at) === l.s ? l.at : start(l.s) + 6 * DAY;
    function history() {
      const H = {}; for (const l of get().log) { const m = /^(si|s|g|t|h)\|(\d+)$/.exec(l.k); if (m && PL[m[2]]) (H[m[2]] ||= []).push({ k: m[1], at: when(l), s: l.f ?? l.s }); } return H;
    }
    let H = history();
    const newest = (p, f) => (H[p.i] || []).filter(f).reduce((b, l) => !b || l.at > b.at ? l : b, null);
    const inBeds = p => newest(p, l => l.k !== 'si' && l.k !== 'h' && +now() - l.at < 330 * DAY), inTray = p => { const t = newest(p, l => l.k === 'si' && +now() - l.at < 150 * DAY), b = inBeds(p); return t && !(b && b.at >= t.at) ? t : null; };
    const mine = p => !!(H[p.i] || get().seed[p.i] || (p.per && planted(p)));

    /* ---- when it's ready: days to harvest, held to the months data.js picks it in ---- */
    const days = (p, k) => { const m = [...(p.d || '').matchAll(/(\d+)(?:–(\d+))?(?: from (transplant|seed|cloves))?/g)]; if (!m.length) return null; const w = m.find(x => x[3] === (k === 't' ? 'transplant' : 'seed')) || (m.length === 1 && (m[0][3] !== 'transplant' || k === 't') ? m[0] : null) || m[m.length - 1]; return (+w[1] + +(w[2] || w[1])) / 2; };
    const ready = (p, b) => { const d = days(p, b.k), t = b.at + (d ?? 45) * DAY; if (p.f) return d ? t : null; for (let j = 0; j < 24; j++) if (p.x[mod(slot(t) + j)].some(c => c === 'h' || c === 'hc')) return j ? start(slot(t) + j) : t; return null; };
    /* seedlings go out once they're old enough (how.js says how long, or 4 weeks) and data.js says it's time */
    const grown = (p, at) => at + (root.WEEKS?.(p) ?? 4) * WEEK, outAt = (p, at) => { const t = grown(p, at); for (let a = slot(t); a < slot(t) + 14; a++) if (open(p, 't', a) || open(p, 'g', a)) { const o = Math.max(t, start(a)), b = open(p, 't', a) && best(p, 't', o); return b && b.stage === 'early' ? +b.from : o; } return null; };
    const outSay = (p, at) => { const t = outAt(p, at); return t === null ? '' : `about ${date(t)}`; };

    /* ---- best, or just allowed. The dates are in best.js, and a plant that isn't in there gets null and nothing changes ---- */
    const best = (p, k, t = +now()) => root.Best?.(p, k, t) || null, off = [0, 6].includes(now().getDay());
    /* a label for the list. Warm soil and warm nights can bring peppers and sweet potatoes forward */
    function stage(p, k) {
      const b = best(p, k); if (!b) return null; if (b.stage === 'early' && ((k === 't' && E.cozy(p)) || (off && root.Best.days(now(), b.from) < 2 && now().getDay() === 6))) b.stage = 'best';
      const by = b.left !== null && b.stage === 'best', soon = by && b.left < 7, tag = b.stage === 'early' ? `Early. Best from ${date(+b.from)}.` : b.stage === 'late' ? b.lateSay : b.say || (soon ? off && b.left < 6 ? 'Last good weekend.' : 'Last good week.' : b.quiet && !(by && b.left < 21) ? '' : by && b.left < 21 ? `Best by ${date(+b.to)}.` : 'Best now.');
      return { ...b, soon, tag };
    }

    /* ---- the weather, and how old it is ---- */
    function weather() {
      const wx = get().wx, f = E.frostSay(), n = f || E.normalFrost(mod(NOW)), hrs = wx ? (+now() - wx.at) / 36e5 : Infinity, d = wx && new Date(wx.at);
      const old = !wx ? 'No forecast yet' : !E.fresh(wx) ? `Last forecast was ${date(wx.at)}` : hrs > 12 ? `Forecast from ${hrs < 24 * 6 && E.iso(d) !== E.iso(now()) ? E.DAY[d.getDay()] : date(wx.at)}` : '';
      return { say: n[0], more: n[1], level: n[2], live: !!f, old, soil: E.soilAt(NOW), soilFrom: E.soilFrom(NOW), ...headline(!!f, n) };
    }
    /* two things worth saying differently at the top: a warm spell with a hard freeze behind it, and how long until frost */
    function headline(live, n) {
      const s = mod(NOW), N = live ? E.nights() : [];
      if (N.length && s >= 2 && s <= 7) { const low = N.reduce((a, b) => b.lo < a.lo ? b : a), cold = N.find(x => x.lo <= 28), warm = cold && cold.n > 2 && get().wx.days.filter(d => d.hi >= 70 && d.d >= E.iso(now()) && d.d < cold.eve).sort((a, b) => b.hi - a.hi)[0]; if (warm) { const w = warm.d === E.iso(now()) ? 'today' : warm.d === E.iso(E.plus(1)) ? 'tomorrow' : E.DAY[new Date(warm.d + 'T12:00').getDay()]; return { head: `${Math.round(warm.hi)}° ${w}. ${low.lo}° ${low.s}.`, tail: 'Don’t fall for it.' }; } }
      if (s >= 13 && s <= 18 && !n[2]) { const w = Math.round((new Date(now().getFullYear(), 0, DATA.CLI.first, 12) - now()) / WEEK); if (w > 2) return { head: `About ${w} weeks to frost.`, tail: live ? 'No freeze this week.' : `The first one is usually around ${E.doy(DATA.CLI.first)}.` }; }
      return {};
    }

    /* ---- chores. The ones about a plant only show up if you have that plant ---- */
    const BRASS = ['Broccoli', 'Cabbage', 'Cauliflower', 'Kale', 'Collards', 'Kohlrabi'], owns = n => { const p = PL.find(q => q.n === n); return !p || !p.per || planted(p); };
    function chores() {
      const wx = get().wx, F = E.frostSay(), live = E.fresh(wx), warm = live ? wx.days.filter(d => d.d >= E.iso(now())).slice(0, 4).filter(d => d.hi >= 50).sort((x, y) => y.hi - x.hi)[0] : null;
      const cole = PL.filter(p => BRASS.includes(p.n)).map(p => [p, inBeds(p)]).filter(([, b]) => b && +now() - b.at < 100 * DAY).sort((x, y) => y[1].at - x[1].at);
      return CHORE[mod(NOW)].map(([title, note, , tag], n) => {
        let why = note, score = note ? 38 : 20;
        if (/^Cover the beds/.test(title)) { if (!F || F[2] < 3 || !/beds/.test(F[0])) return null; why = `${F[0].replace(/^Cover the beds (.*)\.$/, (m, t) => cap(t))}. ${F[1]}`; score = 100; }
        else if (/^Air out/.test(title)) { if (live && !warm) return null; if (warm) { const [y, m, q] = warm.d.split('-').map(Number); why = `${warm.d === E.iso(now()) ? 'Today' : E.DAY[new Date(y, m - 1, q).getDay()]} gets up to ${Math.round(warm.hi)}°.`; score = 44; } else score = 18; }
        else if (/brassicas|heavy feeders/.test(title)) { if (cole.length) { why = `The ${say(cole[0][0])} went in ${ago(cole[0][1].at)}.`; score = 46; } }
        else if (/soil’s temperature/.test(title)) { if (E.reading() !== null) return null; }
        else if (/strawberry/.test(title)) { if (!owns('Strawberries')) return null; }
        else if (/^Rest/.test(title)) score = -100;
        if (!owns(tag)) return null;
        return { id: 'c' + n, k: 'c', name: title, why, score, tag };
      }).filter(Boolean);
    }

    /* ---- when the next row goes in ---- */
    function rows(bed, b) {
      const due = bed.at + b.every * DAY, end = +b.stop + 12 * 36e5; if (due > end) return null; const L = []; for (let t = Math.max(due, +now()); t <= end && L.length < 3; t += b.every * DAY) L.push(t); if (L.length && L.length < 3 && end - L[L.length - 1] > 7 * DAY) L.push(+b.stop);
      return { due: due <= +now() + DAY && +now() <= end, next: due, L, stop: +b.stop, say: due <= +now() + DAY ? `Your last row went in ${date(bed.at)}. Sow more, until ${date(+b.stop)}.` : `You planted some ${ago(bed.at)}. Next row ${date(due)}.` };
    }

    /* ---- can I, should I, what if I wait, and what would change it. For the crops in best.js ---- */
    const span = (a, b) => Math.round((b - a) / DAY) + 1;
    const nextOne = (p, k) => { for (let j = 1; j < 24; j++) if (open(p, k, NOW + j) && !open(p, k, NOW + j - 1)) return NOW + j; return null; };
    /* roughly when you'd pick it. best.js knows how slow spring is; everything else goes by the packet */
    const est = (p, k, at) => root.Best?.pick(p, k, at) ?? ready(p, { k, at });
    const part = t => { const d = new Date(t), n = d.getDate(); return (n < 11 ? 'Early ' : n < 21 ? 'Mid ' : 'Late ') + MON[d.getMonth()]; };
    function timing(id) {
      const x = X[id]; if (!x?.p) return null; const { p, k } = x, many = /s$/.test(p.n.split(',')[0]);
      if (x.gone) return { word: `${x.gone.days} ${x.gone.days === 1 ? 'day' : 'days'} late`, say: `They’d be ready around ${date(x.gone.pick)}. The first freeze is usually around ${E.doy(DATA.CLI.first)}.`, do: `Sow ${many ? 'them' : 'it'}`, strip: [], rows: [], facts: [[date(+x.gone.last), 'Was the last good day'], ['50 days', 'A quick kind might still make it']], change: [] };
      const b = stage(p, k); if (!b) return null; const held = E.hold(p, k, NOW), verb = { si: 'Start', s: 'Sow', g: 'Plant', t: 'Plant' }[k], bed = inBeds(p), row = b.every && b.stop && bed && k !== 'si' ? rows(bed, b) : null;
      const at = b.stage === 'early' ? +b.from : +now(), out = k === 'si' ? outAt(p, at) : null, pick = k === 'si' ? null : est(p, k, at), spring = b.open.getMonth() < 4;
      const word = row?.due ? 'Sow more' : x.wait ? 'Not yet' : b.stage === 'early' ? 'A bit early' : b.stage === 'late' ? b.worse ? b.then[1].startsWith('Too') ? 'Too late' : 'Long shot' : 'Late' : b.say ? 'A gamble' : `${verb} ${many ? 'them' : 'it'} now`;
      const say = row?.due ? `Your last row went in ${date(bed.at)}.` : held ? `${held.say} ${held.again}` : x.held === 'blind' ? 'There’s no fresh forecast, so check tonight’s low before you plant.' : b.stage === 'early' ? `You can. It’s best from ${date(+b.from)}.` : b.stage === 'late' ? b.lateSay : b.say || (b.soon ? `This is the last good ${off && b.left < 6 ? 'weekend' : 'week'}${spring && b.close.getMonth() < 5 ? ' for spring' : ''}.` : b.to ? `It’s good until ${date(+b.to)}.` : `It’s good until ${date(+b.close)}.`);
      const strip = [b.from && ['Early', +b.open, +b.from - DAY], !b.say && ['Best', +(b.from || b.open), +(b.to || b.close)], b.to && root.Best.days(b.to, b.close) > 0 && ['Late', +b.to + DAY, +b.close]].filter(Boolean).map(([t, f, l]) => ({ t, days: span(f, l), from: date(f), to: date(l), on: +now() >= f - DAY / 2 && +now() <= l + DAY / 2, part: Math.min(1, Math.max(0, (+now() - f) / Math.max(DAY, l - f))) }));
      const wait2 = +now() + 14 * DAY, cost = b.miss && b.stage !== 'late' && wait2 > +b.to + DAY ? b.miss : b.stage === 'late' || !b.cost ? '' : b.cost === 'few' ? 'A few days' : (m => m < 508 ? 'A week' : m < 601 ? '10 days' : '2 weeks')((now().getMonth() + 1) * 100 + now().getDate());
      const facts = row?.due ? [] : [b.stage === 'early' || x.wait ? [date(+b.open), 'You’re allowed from'] : null, b.from ? [date(+b.from), 'It’s best from'] : b.to ? [date(+b.to), b.stage === 'late' ? 'Was the last good day' : 'It’s best until'] : null, cost ? [cost, b.cost && cost !== b.miss ? 'Roughly what a two-week wait costs' : 'If you wait two weeks'] : null, out ? [part(out), 'They’d go outside'] : pick ? [part(pick), p.f ? 'First flowers, roughly' : 'First pick, roughly'] : null].filter(Boolean);
      const change = held?.kind === 'frost' || x.held === 'blind' ? ['Every night above 36° for the next week.', 'A row cover buys you 2 to 4°.'] : held?.kind === 'soil' ? [`Soil at ${k === 's' ? SOIL[p.n] : 65}°. Your own thermometer beats the forecast’s.`] : held?.kind === 'nights' ? ['A week of nights near 55°.'] : b.stage === 'early' && k === 't' && ['Peppers', 'Sweet potatoes'].includes(p.n) ? ['Soil at 65° and nights near 55° would bring it forward.'] : k === 's' && b.stage === 'late' && nextOne(p, k) ? [`Nothing this season. Your next chance is ${from(nextOne(p, k))}.`] : [];
      return { word, say, now: row?.due || (!x.wait && b.stage === 'best' && !b.say), do: `${verb} ${many ? 'them' : 'it'}`, strip: row?.due ? [] : strip, facts, change, rows: row?.due ? row.L.map((t, n) => [n ? date(t) : 'Today', n === row.L.length - 1 ? 'The last one.' : n ? 'The next one.' : pick ? `Pick from ${part(pick).replace(/^./, c => c.toLowerCase())}.` : 'This one.']) : [] };
    }

    /* ---- everything for right now ---- */
    let X = {}, list = {};
    function build() {
      H = history(); X = {}; list = {}; const W = weather(), soil = W.soil, put = (k, p, o) => { const id = k + '|' + p.i, n = say(p); return X[id] = { id, k, p, i: p.i, name: name(p), mine: mine(p), job: { si: `Sow ${n} indoors`, s: `Sow ${n}`, g: `Plant ${n} under cover`, t: `Plant out ${n}`, h: `Pick ${n}` }[k], ...o }; };
      for (const k of WAYS) list[k] = PL.filter(p => show(p) && open(p, k, NOW)).map(p => {
        const tray = inTray(p), bed = inBeds(p), recent = bed && +now() - bed.at < 10 * WEEK, end = until(p, k), last = seasonEnd(p) === NOW, own = mine(p), out = get().seed[p.i] === 'buy', b = stage(p, k), buy = k === 't' && !tray, blind = !W.live && k === 't' && TEN.includes(p.n) && b?.stage === 'early', held = E.hold(p, k, NOW) || (blind ? { kind: 'blind', say: `Best from ${date(+b.from)}.`, again: 'Check tonight’s low first.' } : null), wait = held ? `${held.say} ${held.again}` : '', need = SOIL[p.n], old = tray && grown(p, tray.at) <= +now() + WEEK;
        const more = { stage: b?.stage || '', worse: !!b?.worse, tag: b?.tag || '', soon: !!b?.soon, held: held?.kind || '', timed: !!b };
        if (k === 'si' && tray) return put(k, p, { why: `Started ${ago(tray.at)}.`, already: true, score: -90 });
        if (k === 't' && tray && !old) return put(k, p, { why: `Started ${ago(tray.at)}. Ready ${outSay(p, tray.at) || 'soon'}.`, already: true, score: -80 });
        const other = k === 'si' && (open(p, 's', NOW) || open(p, 't', NOW)), row = recent && k !== 'si' && b?.every && b.stop ? rows(bed, b) : null, again = last && nextWay(p), back = again && again - NOW < 7, staple = STAPLE.includes(p.n);
        const score = (own ? out ? 24 : 40 : 0) + (k === 't' && tray ? 60 : 0) + (!last ? 0 : back ? 4 : own || staple ? 14 : 6) + (open(p, k, NOW - 1) ? 0 : 7) + (end === NOW ? 5 : 0) - (recent && !row?.due ? 70 : 0) - (wait ? 30 : 0) + (b ? b.stage === 'best' ? b.soon ? 18 : b.quiet ? 0 : 4 : b.stage === 'early' ? -10 : b.worse ? -26 : -8 : 0) - (other ? 14 : 0) + (staple ? 12 - STAPLE.indexOf(p.n) / 5 : 0) - (p.f ? 3 : 0) - (buy && !p.per && !staple ? 6 : 0);
        const frost = tray && TEN.includes(p.n) && W.live && W.level < 2 ? ' ' + W.say : '';
        const why = recent ? row ? row.say : `You planted some ${ago(bed.at)}.` : blind && tray ? `Started ${ago(tray.at)}. ${wait}` : wait || (k === 't' && tray ? `Started ${ago(tray.at)}.${b?.stage === 'early' ? ` Best from ${date(+b.from)}.` : frost}` : b?.tag ? [b.tag, b.soon ? b.after : k === 'si' ? b.stage === 'best' && outAt(p, +now()) ? `They’d go out about ${date(outAt(p, +now()))}.` : '' : buy ? `Buy ${KIND[p.n] || 'plants, or use your own'}.` : ''].filter(Boolean).join(' ') : last ? back ? `Until ${to(end)}, then again from ${from(again)}.` : 'Last chance this season.' : buy ? `Buy ${KIND[p.n] || 'plants, or use your own'}. Until ${to(end)}.` : k === 's' && need >= 50 ? `Needs ${need}° soil. It’s ${W.soilFrom === 'usual soil' ? 'usually ' : ''}${soil}° now.` : `Until ${to(end)}.`);
        return put(k, p, { why, until: end, last, wait: !!wait, already: !!recent && !row?.due, ready: k === 't' && !!tray, buy, score, ...more, tag: recent ? row?.due ? 'Sow more.' : '' : k === 't' && tray && b?.say ? '' : more.tag, again: !!row?.due });
      });
      list.h = PL.filter(p => show(p) && open(p, 'h', NOW) && !p.any).map(p => {
        const bed = inBeds(p), tray = inTray(p), end = until(p, 'h'), r = bed && ready(p, bed), own = !!(bed || (p.per && planted(p)));
        if (bed ? r === null || r > +now() + 3 * DAY : tray && +now() - tray.at < 60 * DAY) return null;
        return put('h', p, { why: `${end === NOW ? 'Last two weeks' : `Until ${to(end)}`}${own ? '' : ', if you planted any'}.`, until: end, last: end === NOW, mine: own, score: (own ? 60 : 12 + (STAPLE.includes(p.n) ? 3 : 0)) - (end - NOW) });
      }).filter(Boolean);
      /* a window that shut a few days ago. It isn't on the list, but it's worth a mention */
      list.gone = PL.filter(show).map(p => { const g = root.Best?.gone(p, +now()); return g && !(inBeds(p) && +now() - inBeds(p).at < 6 * WEEK) ? put('s', p, { why: `${g.days} ${g.days === 1 ? 'day' : 'days'} late. ${g.say}`, tag: '', gone: g, timed: true, score: -60 }) : null; }).filter(Boolean);
      const rank = x => (x.mine ? 0 : 100) + (STAPLE.includes(x.p.n) ? STAPLE.indexOf(x.p.n) : 50) + (x.p.f ? 10 : 0), H1 = WAYS.flatMap(k => list[k]).filter(x => x.wait && !x.already && !(x.k === 't' && !x.ready && list.s.some(y => y.p === x.p && y.wait))); list.held = H1.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
      list.c = chores().map(c => X[c.id] = { ...c, mine: true, job: c.name });
      for (const k of KINDS) list[k].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      /* indoors leads until the frost is over, then outside does. Anything that can't wait goes above both */
      const hot = k => list[k].some(x => !x.already && !x.wait && (x.score >= 100 || x.ready || (x.mine && x.last && k !== 'h' && k !== 'c')));
      const warm = mod(NOW) >= 7 && mod(NOW) <= 20, L = warm ? ['t', 's', 'g', 'si', 'h', 'c'] : KINDS;
      list.order = L.filter(k => list[k].length).sort((a, b) => hot(b) - hot(a)); return list;
    }
    build();

    /* ---- done. A crop you picked for outside can end up in the greenhouse, so what you did is kept with the pick ---- */
    const picks = () => get().picks || {}, entry = id => { const w = picks()[id], L = get().log; return (w?.did && L.find(l => l.at === w.did && l.k === w.as)) || L.find(l => l.k === id && (l.f ?? l.s) === NOW) || null; };
    const isDone = id => !!entry(id), did = id => entry(id)?.k.split('|')[0], seedy = x => !!x.p && x.k !== 't' && x.k !== 'h';
    const outcome = id => { const l = entry(id), x = X[id]; if (!l || !x) return ''; if (!x.p) return 'Done.'; const k = l.k.split('|')[0]; if (k === 'h') return 'Picked.'; if (k === 'si') { const o = outSay(x.p, l.at); return o ? `Goes outside ${o}.` : 'Started.'; } const r = est(x.p, x.k === 't' ? 't' : 's', l.at); return r ? `${x.p.f ? 'Flowers' : 'Pick'} around ${date(r)}.` : 'In the ground.'; };
    /* what goes in the diary. Same shape it has always been */
    const note = (id, place) => { const x = X[id], k = place || x.k; return x.p ? { k: `${k}|${x.i}`, t: PAST[k](say(x.p)), s: NOW, at: +now() } : { k: id, t: x.name, s: NOW, at: +now() }; };
    /* a pick lasts two weeks, or until the job closes */
    const livePicks = () => Object.fromEntries(Object.entries(picks()).filter(([id, w]) => X[id] && w && +now() - w.at < 14 * DAY));

    /* ---- what's coming. Yours first: seedlings to move, crops to pick, then what opens ---- */
    function ahead(a, all) {
      if (a === NOW) return KINDS.map(k => ({ k, items: list[k].filter(x => (all || x.mine) && !x.already && x.score > -50) })).filter(g => g.items.length);
      const R = {}, put = (k, p, o = {}) => (R[k] ||= []).push({ id: `${k}|${p.i}@${a}`, k, p, i: p.i, name: name(p), mine: mine(p), ...o });
      for (const p of PL) {
        if (!show(p)) continue; const tray = inTray(p), bed = inBeds(p), at = t => Math.max(slot(t), NOW);
        if (tray) { const o = outAt(p, tray.at); if (o && at(o) === a) put('t', p, { yours: true }); }
        if (bed) { const r = ready(p, bed); if (r && at(r) === a) put('h', p, { yours: true }); }
        else if (p.per && planted(p) && !p.any && open(p, 'h', a) && !open(p, 'h', a - 1)) put('h', p, { yours: true });
        if (!all && !mine(p)) continue;
        for (const k of WAYS) if (open(p, k, a) && !open(p, k, a - 1) && !(tray && k !== 's') && !(bed && a < NOW + 5)) put(k, p);
      }
      const C = CHORE[mod(a)].filter(([t, , , tag]) => !/^(Cover the beds|Air out|Rest)/.test(t) && owns(tag)).slice(0, 4).map(([t, , , tag]) => ({ id: `c:${t}@${a}`, k: 'c', name: t, tag, mine: true })); if (C.length) R.c = C;
      return KINDS.filter(k => R[k]).map(k => ({ k, items: R[k].sort((x, y) => !!y.yours - !!x.yours || y.mine - x.mine || x.name.localeCompare(y.name)) }));
    }

    /* ---- seeds, by the next time you could sow them ---- */
    const fromSeed = p => E.fromSeed(p), nextSow = p => { const ks = fromSeed(p) ? ['si', 's', 'g'] : ['t']; for (let a = NOW; a < NOW + 24; a++) if (ks.some(k => open(p, k, a))) return a; return null; };
    function seeds() { const R = new Map(); for (const p of PL) { const a = nextSow(p), want = get().seed[p.i] === 'buy'; if (!want && (a === null || !show(p))) continue; const w = a ?? NOW; if (!R.has(w)) R.set(w, []); R.get(w).push({ i: p.i, p, name: name(p), k: 's', a: w, mine: mine(p) }); } return [...R].sort((x, y) => x[0] - y[0]).map(([a, items]) => ({ a, items: items.sort((x, y) => y.mine - x.mine || x.name.localeCompare(y.name)) })); }
    const toBuy = () => seeds().map(g => ({ a: g.a, items: g.items.filter(x => get().seed[x.i] === 'buy') })).filter(g => g.items.length);

    /* order in time to sow at the best moment. Three weeks is what I allow for the post */
    const orderBy = p => { const n = root.Best?.next(p, +now()); return n && +n.order > +now() ? date(+n.order) : ''; };

    /* ---- the Home Screen widget: today, the frost line, and your next few jobs. Same list as the start screen ---- */
    function widget() {
      const W = weather(), left = x => !isDone(x.id), out = [], add = x => { if (x && !out.includes(x) && out.length < 5) out.push(x); }, fits = L => L.filter(x => left(x) && !x.already && !x.wait && !(x.stage === 'early' && !x.ready) && !x.worse && x.score > -50);
      for (const id of Object.keys(livePicks())) if (left(X[id])) add(X[id]);
      const S = list.order.filter(k => k !== 'h' || list.h.some(x => x.mine)).map(k => fits(k === 'h' ? list.h.filter(x => x.mine) : list[k])); for (let n = 0; n < 3; n++) for (const L of S) add(L.find(x => !out.some(y => y === x || (x.p && y.p === x.p)))); const rest = list.c.find(x => x.score === -100); if (rest && out.length < 4) add(rest);
      const note = x => x.again ? 'Sow more' : x.soon ? x.tag.replace('.', '') : /^Last chance/.test(x.why || '') ? 'Last chance' : x.k === 'h' && x.last ? 'Last two weeks' : x.ready ? x.why.split('. ')[0].replace(/\.$/, '') : x.score === -100 ? 'It’s on the list' : /^Cover the beds/.test(x.name) ? x.why.split('. ')[0] : '';
      return { label: E.DAY[now().getDay()], days: date(now()).replace(/^(\w{3})\w*/, '$1'), tint: '#FFD84D', frost: W.say, more: W.live && W.old ? `${W.more} ${W.old}.` : W.more, level: W.level, soil: W.soil, soilFrom: W.soilFrom, jobs: out.map(x => ({ text: x.job, note: note(x), last: /^Last/.test(note(x)), color: COLOR[x.k], picked: !!picks()[x.id] })), harvest: list.h.filter(x => x.mine && left(x)).length };
    }
    return { NOW, KINDS, KIND, NAME, widget, WHERE, COLOR, build, get list() { return list; }, get X() { return X; }, weather, title: () => date(now()), date, name, mine, known: () => PL.filter(p => H[p.i] || get().seed[p.i]).length, isDone, did, entry, outcome, note, livePicks, seedy, outSay, outAt, ready, inTray, inBeds, ahead, seeds, toBuy, orderBy, timing, stage, when, slot, start };
  }
  root.Today = Today;
  if (typeof module !== 'undefined' && module.exports) module.exports = Today;
})(typeof globalThis !== 'undefined' ? globalThis : this);
