/* The garden logic, with nothing about screens in it.
   The page uses it, the tests use it, and the iPhone app runs this same file for its widget and frost alerts.

   Planner(DATA, { now, get }) where
     now()  returns the current Date
     get()  returns { wx, dirt, grown, flowers, log, seed }, the things a person or the weather can change */
(function (root) {
  'use strict';
  const MON = 'January February March April May June July August September October November December'.split(' ');
  const LAST = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const DAY = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  const HOUR = 36e5, DAYMS = 864e5;
  const mod = n => ((n % 24) + 24) % 24;

  const GROUPS = [
    { k: 'si', codes: ['si'], verb: 'Start indoors', past: 'Started indoors', key: 'Indoors', at: 'start indoors', hex: '#6DB3FF' },
    { k: 's', codes: ['s', 'B'], verb: 'Sow outdoors', past: 'Sowed', key: 'Sow', at: 'sow', hex: '#74C947' },
    { k: 'g', codes: ['sg', 'tg'], verb: 'Greenhouse', past: 'Put in the greenhouse', key: 'Green&shy;house', at: 'greenhouse', hex: '#4CC9BD' },
    { k: 't', codes: ['t'], verb: 'Transplant', past: 'Transplanted', key: 'Trans&shy;plant', at: 'transplant', hex: '#B49CFF' },
    { k: 'h', codes: ['h', 'hc'], verb: 'Harvest', past: 'Harvested', key: 'Harvest', at: 'harvest', hex: '#FFC02E' }];

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const slotOf = d => d.getFullYear() * 24 + d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0);
  const dayOfYear = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / DAYMS) + 1;

  function Planner(DATA, opts) {
    const { PL, CLI, SOIL, TEN, CHORE } = DATA, G = GROUPS, GK = Object.fromEntries(G.map(g => [g.k, g]));
    const now = opts.now, get = opts.get, NOW = slotOf(now());

    /* ---- time: half-months counted from year 0, so this December and next are different pages ---- */
    const mo = a => mod(a) >> 1, yr = a => Math.floor(a / 24);
    const end = a => mo(a) === 1 && new Date(yr(a), 2, 0).getDate() === 29 ? 29 : LAST[mo(a)];
    const label = (a, y = 1) => (mod(a) % 2 ? 'Late ' : 'Early ') + MON[mo(a)] + (y && yr(a) !== yr(NOW) ? ' ' + yr(a) : '');
    const low = (a, y) => label(a, y).replace(/^./, c => c.toLowerCase());
    const from = a => MON[mo(a)] + ' ' + (mod(a) % 2 ? 16 : 1), to = a => MON[mo(a)] + ' ' + (mod(a) % 2 ? end(a) : 15);
    const days = a => mod(a) % 2 ? '16–' + end(a) : '1–15';
    const cut = s => s.replace(/^(\w{3})\w+/, '$1');
    const doy = n => { const d = new Date(2027, 0, n); return MON[d.getMonth()] + ' ' + d.getDate(); };
    const plus = n => { const d = new Date(now()); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

    /* ---- plants ---- */
    const planted = p => p.per ? get().grown[p.n] ?? !!p.own : false;
    const setOn = p => { p.on = {}; for (const g of G) p.on[g.k] = p.x.map(c => (g.k === 'h' ? !p.hn || planted(p) : !planted(p)) && c.some(q => g.codes.includes(q))); };
    PL.forEach((p, i) => { p.i = i; p.x = p.m.map(c => c ? c.split('/') : []); p.any = p.x.every(c => c.includes('h')); });
    PL.forEach(setOn);
    const covered = (p, a) => p.x[mod(a)].includes('hc') && !p.x[mod(a)].includes('h');
    const show = p => get().flowers || !p.f;
    const byName = (a, b) => a.n.localeCompare(b.n);
    const say = p => { const n = p.n.includes(', ') ? p.n.toLowerCase().split(', ').reverse().join(' ') : p.n; return /^(Brussels|Chinese)/.test(n) ? n : n[0].toLowerCase() + n.slice(1); };
    const endOf = (p, k, a) => { let e = a, n = 0; while (p.on[k][mod(e + 1)] && n++ < 23) e++; return e; };
    const nextOf = (p, k, a) => { for (let j = 1; j < 24; j++) if (p.on[k][mod(a + j)] && !p.on[k][mod(a + j - 1)]) return j; return 99; };
    const runs = arr => { if (arr.every(Boolean)) return [[0, 24]]; const o = []; for (let i = 0; i < 24; i++) if (arr[i] && !arr[mod(i - 1)]) { let n = 1; while (arr[mod(i + n)]) n++; o.push([i, n]); } return o; };
    const fromSeed = p => p.x.some(c => c.some(q => q === 'si' || q === 's' || q === 'B' || q === 'sg' || q === 'tg'));
    /* everything one kind of job covers in one half-month, most urgent first. Evergreen herbs are left out: they're always ready */
    const jobs = (k, a) => PL.filter(p => show(p) && p.on[k][mod(a)] && !(k === 'h' && p.any))
      .map(p => ({ p, last: !p.on[k][mod(a + 1)], fresh: !p.on[k][mod(a - 1)] }))
      .sort((x, y) => (x.last ? 0 : x.fresh ? 1 : 2) - (y.last ? 0 : y.fresh ? 1 : 2) || byName(x.p, y.p));
    /* it's only a last chance if nothing else would work in the next three months */
    const final = (p, k, a) => { for (let j = 1; j < 7; j++) if ((k === 'h' ? ['h'] : ['si', 's', 'g', 't']).some(q => p.on[q][mod(a + j)])) return false; return true; };
    const anytime = () => PL.filter(p => p.any && show(p)).sort(byName);
    const hits = (l, key, a) => l.k === key && (l.f ?? l.s) === a, did = (key, a) => get().log.some(l => hits(l, key, a));

    /* ---- weather. One shape for every source:
       { at, from, days: [{ d, lo, hi, rain }], past: [{ d, lo, hi, rain }], soil }  in °F and inches ---- */
    const fresh = wx => wx && Array.isArray(wx.days) && now() - wx.at < 3 * DAYMS && wx.at - now() < DAYMS;
    /* a day's low nearly always comes around dawn, so it belongs to the night before */
    const nights = () => {
      const wx = get().wx, o = []; if (!fresh(wx)) return o;
      for (let n = 1; n < 9; n++) {
        const x = wx.days.find(k => k.d === iso(plus(n))); if (!x || x.lo === null || !Number.isFinite(+x.lo)) continue;
        const eve = plus(n - 1), name = n === 1 ? 'tonight' : (n === 8 ? 'next ' : '') + DAY[eve.getDay()] + ' night';
        o.push({ n, lo: Math.round(+x.lo), s: name, t: name[0].toUpperCase() + name.slice(1), eve: iso(eve) });
      }
      return o;
    };
    const COVER = 25, NIP = 36;
    const tenderOut = d => { const i = mod(slotOf(d)); return i >= 7 && i <= 20; };
    const shade = t => t <= COVER ? 3 : t <= 32 ? 2 : t <= NIP ? 1 : 0;
    const normalFrost = i => i >= 5 && i <= 7 ? [`Last freeze is usually ${doy(CLI.last)}.`, `1 year in 10, it’s after ${doy(CLI.last9)}.`, 1]
      : i === 19 || i === 20 ? [`First freeze is usually ${doy(CLI.first)}.`, `1 year in 10, it comes before ${doy(CLI.first9)}.`, 1]
      : i >= 8 && i <= 18 ? ['No freeze expected.', `The usual low is ${CLI.low[i]}°.`, 0] : ['Freezing nights are normal.', `The usual low is ${CLI.low[i]}°.`, 2];
    const frostSay = () => {
      const N = nights(); if (!N.length) return null;
      const cold = N.find(x => x.lo <= COVER), nip = N.find(x => x.lo <= NIP && tenderOut(plus(x.n))), min = N.reduce((a, b) => b.lo < a.lo ? b : a), last = N[N.length - 1];
      if (cold) return [`Cover the beds ${cold.s}.`, `Down to ${cold.lo}°.`, 3];
      if (nip) return [`Cover the tender plants ${nip.s}.`, `Down to ${nip.lo}°.`, 3];
      if (min.lo <= 28) return [`${min.lo}° ${min.s}.`, 'Keep the covers handy.', 2];
      if (min.lo <= 32) return [`Freezing ${min.s}, ${min.lo}°.`, 'Winter crops can take it. No covers needed.', 2];
      return [`No freeze through ${last.s}.`, `The lowest is ${min.lo}°, ${min.s}.`, min.lo <= NIP ? 1 : 0];
    };
    /* one alert when it's time to cover, at 4 in the afternoon, however many cold nights follow. It says how long to leave them on,
       and an old forecast owns up to its age. `from` is when the cold spell's first alert was due, so the phone can tell if you've had it */
    const alerts = () => {
      const N = nights(), wx = get().wx, o = []; if (!N.length) return o;
      const lows = Object.fromEntries([...(Array.isArray(wx.past) ? wx.past : []), ...wx.days].filter(d => Number.isFinite(d?.lo)).map(d => [d.d, Math.round(d.lo)]));
      const level = n => { const d = plus(n), lo = lows[iso(d)]; return lo === undefined ? 0 : lo <= COVER ? 2 : lo <= NIP && tenderOut(d) ? 1 : 0; }, four = n => { const d = plus(n - 1); d.setHours(16, 0, 0, 0); return +d; }, made = new Date(wx.at);
      for (const x of N) {
        const L = level(x.n); if (!L || four(x.n) <= +now()) continue; let first = x.n, last = x.n; while (level(first - 1) >= L && first > -60) first--; while (level(last + 1)) last++;
        const from = four(first); if (o.some(y => y.from === from)) continue; const end = N.find(y => y.n === last);
        o.push({ id: 'frost-' + x.eve, at: four(x.n), from, title: L > 1 ? 'Cover the beds tonight' : 'Cover the tender plants tonight', body: `Down to ${x.lo}°.${last > x.n && end ? ` Leave them on through ${DAY[plus(last - 1).getDay()]} night.` : ''}${iso(made) === iso(new Date(four(x.n))) ? '' : ` That’s ${DAY[made.getDay()]}’s forecast.`}` });
      }
      return o;
    };

    /* soil: your own thermometer wins for ten days, then today's model, then what's normal */
    const reading = () => { const d = get().dirt; return d && now() - d.at < 10 * DAYMS ? d.t : null; };
    const modelled = () => { const wx = get().wx; return fresh(wx) && Number.isFinite(wx.soil) ? Math.round(wx.soil) : null; };
    const soilAt = a => a === NOW ? reading() ?? modelled() ?? CLI.mean[mod(a)] : CLI.mean[mod(a)];
    const soilFrom = a => a !== NOW ? 'usual soil' : reading() !== null ? 'your soil' : modelled() !== null ? 'soil now' : 'usual soil';

    /* how this year compares: warmth added up since March 1, in days ahead of or behind normal */
    const START = [1]; for (let m = 0; m < 12; m++) { START.push(START[START.length - 1] + 15, START[START.length - 1] + LAST[m]); }
    const normalMean = n => { const mid = i => (START[i] + START[i + 1] - 1) / 2; let i = 0; while (i < 23 && mid(i + 1) <= n) i++; if (n < mid(0) || i === 23) return CLI.mean[n < mid(0) ? 0 : 23]; const f = (n - mid(i)) / (mid(i + 1) - mid(i)); return CLI.mean[i] + (CLI.mean[i + 1] - CLI.mean[i]) * f; };
    const season = () => {
      const wx = get().wx; if (!fresh(wx) || !Array.isArray(wx.past) || wx.past.length < 7) return null;
      const past = wx.past.filter(x => Number.isFinite(x.lo) && Number.isFinite(x.hi)).map(x => { const [y, m, d] = x.d.split('-').map(Number); return { n: dayOfYear(new Date(y, m - 1, d)), y, mean: (x.lo + x.hi) / 2 }; });
      const two = past.slice(-14), diff = two.reduce((t, x) => t + x.mean - normalMean(x.n), 0) / two.length, out = { warm: Math.round(diff) };
      const spring = past.filter(x => x.y === now().getFullYear() && x.n >= 60), last = spring[spring.length - 1];
      if (last && last.n >= 72 && last.n <= 151 && spring.length === last.n - 59) {
        const got = spring.reduce((t, x) => t + Math.max(0, x.mean - 40), 0); let sum = 0, n = 59;
        while (sum < got && n < 200) { n++; sum += Math.max(0, normalMean(n) - 40); }
        out.ahead = n - last.n;
      }
      return out;
    };
    const rain = () => { const wx = get().wx; if (!fresh(wx) || !Array.isArray(wx.past) || wx.past.length < 7) return null; const add = l => Math.round(l.reduce((t, x) => t + (+x.rain || 0), 0) * 10) / 10; return { week: add(wx.past.slice(-7)), next: add(wx.days.filter(x => x.d >= iso(now())).slice(0, 3)) }; };

    /* peppers and sweet potatoes want warm soil and warm nights, not just no frost. Only checked when there's real weather to check */
    const HEAT = { 'Peppers': [65, 55], 'Sweet potatoes': [65, 55] };
    const sevenNights = () => { const N = nights().slice(0, 7); return N.length < 5 ? null : Math.round(N.reduce((t, n) => t + n.lo, 0) / N.length); };
    const cozy = p => { const h = HEAT[p.n], n = h && sevenNights(); return !!h && n !== null && soilFrom(NOW) !== 'usual soil' && soilAt(NOW) >= h[0] && n >= h[1]; };
    /* the first weekend at least n days off */
    const again = (n = 0) => { const d = now().getDay(), off = d === 0 || d === 6, first = off ? 0 : 6 - d, week = off ? (d === 0 ? 6 : 7) : first + 7; return !off && n <= first + 1 ? 'Look again this weekend.' : n <= week + 1 ? 'Look again next weekend.' : `Look again ${doy(dayOfYear(plus(week + 7)))}.`; };
    /* what stands in the way of planting this today, if anything: a cold night, cold soil or cold nights in a row */
    const hold = (p, k, a) => {
      if (a !== NOW) return null; const who = p.n.split(',')[0], many = /s$/.test(who) && who !== 'Asparagus', cold = need => `Soil’s ${soilFrom(NOW) === 'usual soil' ? 'usually ' : ''}${soilAt(NOW)}°. ${who} ${many ? 'want' : 'wants'} ${need}°.`;
      if (k === 't' && TEN.includes(p.n)) { const N = nights().filter(n => n.lo <= NIP); if (N.length) return { kind: 'frost', say: `${N[0].lo}° ${N[0].s}.`, again: again(N[N.length - 1].n) }; }
      if (k === 't' && HEAT[p.n]) { const [need, night] = HEAT[p.n], n = sevenNights(); if (soilFrom(NOW) !== 'usual soil' && soilAt(NOW) < need) return { kind: 'soil', say: cold(need), again: again() }; if (n !== null && n < night) return { kind: 'nights', say: `Nights are around ${n}°. ${who} like ${night}°.`, again: again() }; }
      if (k === 's' && SOIL[p.n] > soilAt(a)) return { kind: 'soil', say: cold(SOIL[p.n]), again: again() };
      return null;
    };
    const wait = (p, k, a) => { const h = hold(p, k, a); return h ? `${h.say} ${h.again}` : ''; };

    return { NOW, G, GK, MON, DAY, mod, mo, yr, label, low, from, to, days, cut, doy, iso, plus, planted, setOn, covered, show, byName, say, endOf, nextOf, runs, fromSeed, jobs, anytime, final, hits, did, fresh, nights, shade, normalFrost, frostSay, alerts, reading, modelled, soilAt, soilFrom, normalMean, season, rain, hold, wait, cozy, again, COVER, NIP };
  }

  /* a color for each month, January first */
  Planner.TINT = ['#9CCBFF', '#C3BBFF', '#FFBAD6', '#FF9FBA', '#FFD84D', '#FFBE3D', '#FF9A4D', '#FF8467', '#FFA97A', '#F7A04B', '#E3B689', '#A9C0F0'];

  /* Open-Meteo's answer in our shape. Four-inch soil sits between its 6 cm and 18 cm layers */
  Planner.HOME = { lat: 35.91, lon: -79.075, place: 'Carrboro' };
  Planner.weatherURL = (at = Planner.HOME) => `https://api.open-meteo.com/v1/forecast?latitude=${at.lat}&longitude=${at.lon}&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&hourly=soil_temperature_6cm,soil_temperature_18cm&temperature_unit=fahrenheit&precipitation_unit=inch&timezone=America%2FNew_York&past_days=92&forecast_days=9`;
  Planner.fromOpenMeteo = (raw, when) => {
    const j = typeof raw === 'string' ? JSON.parse(raw) : raw, D = j && j.daily; if (!D || !Array.isArray(D.time) || !Array.isArray(D.temperature_2m_min)) throw new Error('No daily forecast in that answer');
    const today = iso(when), all = D.time.map((d, i) => ({ d, lo: D.temperature_2m_min[i], hi: D.temperature_2m_max[i], rain: D.precipitation_sum ? D.precipitation_sum[i] : null })).filter(x => Number.isFinite(x.lo) && Number.isFinite(x.hi));
    const days = all.filter(x => x.d >= today); if (days.length < 2) throw new Error('That forecast has already passed');
    let soil = null; const H = j.hourly;
    if (H && Array.isArray(H.time) && H.soil_temperature_6cm && H.soil_temperature_18cm) {
      const upTo = `${today}T${String(when.getHours()).padStart(2, '0')}:59`, v = []; H.time.forEach((t, i) => { const a = H.soil_temperature_6cm[i], b = H.soil_temperature_18cm[i]; if (t <= upTo && Number.isFinite(a) && Number.isFinite(b)) v.push(a * 2 / 3 + b / 3); });
      const day = v.slice(-24); if (day.length >= 12) soil = Math.round(day.reduce((a, b) => a + b, 0) / day.length * 10) / 10;
    }
    return { at: +when, from: 'Open-Meteo', days, past: all.filter(x => x.d < today), soil };
  };
  root.Planner = Planner;
  if (typeof module !== 'undefined' && module.exports) module.exports = Planner;
})(typeof globalThis !== 'undefined' ? globalThis : this);
