// The phone app's screens, driven by real touches in a phone-sized browser. No test framework.
//   node tests/phone/ui.mjs [folder for screenshots]        PW_EXECUTABLE_PATH picks the browser
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('playwright-core')); }
const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url))), out = process.argv[2], MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const Planner = createRequire(import.meta.url)('../../phone/engine.js');
if (out) { fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); }
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, r)); const URL0 = `http://localhost:${server.address().port}/phone/`;
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
let shots = 0, checks = 0; const fails = [], errs = [];
const ok = (c, m, got) => { checks++; if (!c) { fails.push(m); console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const forecast = (when, lows, more = {}) => { const o = new Date(when); return { at: +o, from: 'test', past: [], soil: null, days: lows.map((lo, i) => { const d = new Date(o); d.setHours(12); d.setDate(d.getDate() + i); return { d: iso(d), lo, hi: lo + 20, rain: 0 }; }), ...more }; };

async function open({ when = '2026-12-24T09:00:00', w = 390, h = 740, weather = null, saved, meteo, inPhone, first } = {}) {
  const cx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York', permissions: ['clipboard-read', 'clipboard-write'] }), pg = await cx.newPage(); pg.setDefaultTimeout(5000);
  pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => m.type() === 'error' && !/open-meteo|ERR_FAILED/.test(m.text() + m.location().url) && errs.push(m.text()));
  await cx.route('https://api.open-meteo.com/**', r => meteo ? r.fulfill({ status: meteo.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(meteo.body) }) : r.abort());
  await pg.addInitScript(({ when, weather, saved, inPhone, first }) => { if (!first) { if (inPhone) saved = { 'pp-peek': 1, ...saved }; else localStorage.setItem('pp-peek', '1'); } window.__plannerNow = +new Date(when); if (weather) window.__plannerWeather = weather; if (inPhone) { window.__sent = []; window.webkit = { messageHandlers: { planner: { postMessage: m => window.__sent.push(m) } } }; window.__plannerSaved = saved || {}; } else if (saved && !localStorage.getItem('pp-log')) for (const k in saved) localStorage.setItem(k, JSON.stringify(saved[k])); }, { when, weather, saved, inPhone, first });
  await pg.goto(URL0); await pg.waitForTimeout(350);
  const c = await cx.newCDPSession(pg), at = () => pg.getAttribute('#ruler', 'aria-valuetext');
  const T = { pg, cx, at, tap: s => pg.tap(s), wait: n => pg.waitForTimeout(n), ev: (f, a) => pg.evaluate(f, a), page: async s => `.pg[aria-label^="${await at()}"]:not(:empty) ${s}`,
    shot: async n => { await pg.waitForTimeout(350); if (out) await pg.screenshot({ path: path.join(out, `${String(shots++).padStart(2, '0')}-${n}.png`) }); },
    touch: async (pts, hold) => { const P = p => [{ x: p[0], y: p[1] }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(pts[0]) }); for (let i = 1; i < pts.length; i++) for (let j = 1; j <= 8; j++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P([0, 1].map(k => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * j / 8)) }); await pg.waitForTimeout(16); } if (hold) await hold(); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(900); },
    menu: async () => { if (!(await T.out())) await T.touch([[190, 420], [190, 640]]); }, out: () => pg.evaluate(() => document.querySelector('#bar').getBoundingClientRect().top > -3),
    pull: async (from, to) => T.touch([[190, from], [190, to]]), close: async () => { await pg.tap('#sheet .cl'); await pg.waitForTimeout(350); }, plant: n => pg.evaluate(n => { const i = DATA.PL.findIndex(p => p.n === n); document.querySelector(`.rw[data-p="${i}"]`).click(); }, n), done: () => cx.close() };
  return T;
}
const text = (T, s) => T.pg.textContent(s);

{ // today, frost and soil, marking things done
  const T = await open(); ok(await T.at() === 'Late December', 'opens on today', await T.at()); await T.shot('today');
  let t = await text(T, await T.page('')); for (const s of ['Kale', 'Under cover', 'Pick any time: rosemary, sage and thyme.', 'Freezing nights are normal.']) ok(t.includes(s), 'today shows ' + s);
  await T.tap(await T.page('[data-tk^="h|"]')); ok(await T.pg.getAttribute(await T.page('[data-tk^="h|"]'), 'aria-pressed') === 'true', 'a job can be marked done');
  await T.tap(await T.page('[data-wx]')); await T.shot('frost'); ok((await text(T, '#sheet')).includes('No fresh forecast right now'), 'says so when there is no forecast');
  for (let i = 0; i < 3; i++) await T.tap('#up'); await T.tap('#keep'); ok(/You measured 45°/.test(await text(T, '#sheet')), 'soil reading sticks'); await T.close(); ok((await text(T, await T.page('.wx'))).includes('45°'), 'soil reading shows on the page');
  await T.pg.reload(); await T.wait(300); ok((await text(T, await T.page('.wx'))).includes('45°') && await T.pg.getAttribute(await T.page('[data-tk^="h|"]'), 'aria-pressed') === 'true', 'everything survives a reload');
  // the menu: tucked away, down when you scroll up, gone when you scroll down
  ok(!(await T.out()), 'the menu starts out of the way'); ok(await T.ev(() => Math.abs(document.querySelector('.pg:not(:empty) .top').getBoundingClientRect().top - document.querySelector('#main').getBoundingClientRect().top) < 2 || [...document.querySelectorAll('.pg .top')].some(e => { const b = e.getBoundingClientRect(); return b.left === 0 && Math.abs(b.top) < 2; })), 'the page starts at its very top');
  await T.menu(); ok(await T.out(), 'pulling down brings the menu'); await T.shot('menu-top'); await T.pull(560, 330); ok(!(await T.out()), 'scrolling down puts it away');
  await T.pull(600, 100); await T.pull(600, 100); ok(!(await T.out()), 'still away further down'); await T.pull(300, 560); ok(await T.out(), 'it comes back in the middle of a page'); await T.shot('menu-middle'); await T.pull(500, 440); ok(await T.ev(() => { const t = document.querySelector('#bar').getBoundingClientRect(); return t.top > -3 || t.bottom < 3; }), 'it never stops half out');
  // getting around
  await T.touch([[340, 400], [50, 400]]); ok(await T.at() === 'Early January 2027', 'a swipe turns the page', await T.at()); ok(!(await T.ev(() => document.querySelector('#home').hidden)), 'the way back to today appears');
  const R = (await T.menu(), await T.pg.locator('#ruler').boundingBox()), X = j => R.x + R.width * (j + .5) / 24; await T.touch([[X(4), R.y + 30], [X(11), R.y + 30]], () => T.shot('dragging')); const spot = await T.at(); ok(/April|May|June/.test(spot), 'dragging the months moves the year', spot);
  await T.shot('spring'); await T.menu(); await T.tap('#key [data-key=s]'); await T.shot('spring-sow'); await T.tap('[data-view=year]'); await T.wait(300); ok(!(await T.out()), 'choosing a view puts the menu away'); ok(await T.ev(() => { const b = document.querySelector('#ruler').getBoundingClientRect(); return b.top >= -4 && b.bottom < 60; }), 'the months stay over the year'); await T.shot('year-sow'); await T.menu(); await T.shot('year-menu'); await T.tap('#key [data-key=s]'); await T.shot('year');
  const before = await text(T, '.rows h2'); await T.menu(); await T.tap('#key [data-key=f]'); ok(await text(T, '.rows h2') !== before, 'flowers can be hidden'); await T.tap('#key [data-key=f]');
  const y0 = await T.at(); await T.touch([[300, 300], [200, 302]]); ok(await T.at() !== y0, 'the year can be swiped'); await T.tap('#home'); await T.wait(300); ok(await T.at() === 'Late December', 'back to now');
  // finding
  await T.menu(); await T.tap('#look'); await T.pg.keyboard.type('lacin'); await T.shot('find'); ok(/Kale/.test(await text(T, '#hits')), 'finds a plant by variety'); await T.pg.fill('#q', 'xyz'); await T.shot('find-nothing'); await T.pg.fill('#q', 'leek'); await T.pg.locator('#hits .rw').last().tap(); await T.shot('leeks'); await T.close();
  for (const n of ['Kale', 'Tomatoes', 'Peaches', 'Willow', 'Rosemary', 'Zinnias']) { await T.plant(n); await T.shot(n); if (n === 'Kale') { t = await text(T, '#sheet'); ok(/Harvest until May 31\. Keep it covered through February 15\./.test(t) && /Under cover/.test(t) && /★/.test(t) && /Checked in December 2026/.test(t), 'plant page shows cover, state picks and the audit'); await T.ev(() => { document.querySelectorAll('#sheet details').forEach(d => { d.open = true; }); document.querySelector('#sheet .scroll').scrollTop = 1e5; }); await T.shot('Kale-end'); } await T.close(); }
  await T.menu(); await T.tap('[data-view=seeds]'); await T.shot('seeds'); await T.pg.locator('#v [data-seed$=":buy"]').first().tap();
  // backup and restore
  await T.menu(); await T.tap('[data-view=diary]'); await T.shot('diary'); await T.pg.fill('#own', 'Planted <b>garlic</b>'); await T.pg.locator('.add').evaluate(f => f.requestSubmit()); ok((await text(T, '#v')).includes('Planted <b>garlic</b>'), 'a note is kept as plain text');
  await T.tap('#out'); await T.wait(200); const copy = await T.ev(() => navigator.clipboard.readText()); ok(JSON.parse(copy).data['pp-log'].length === 2, 'the copy holds the diary', copy.slice(0, 200)); await T.shot('backup');
  await T.ev(() => localStorage.clear()); await T.pg.reload(); await T.wait(300); await T.menu(); await T.tap('[data-view=diary]'); await T.tap('#in'); await T.pg.fill('#paste', 'nonsense'); await T.tap('#use'); ok((await text(T, '#bk')).includes('Nothing changed'), 'a bad copy changes nothing'); await T.shot('restore-bad');
  await T.pg.fill('#paste', copy); await T.tap('#use'); await T.wait(200); ok((await text(T, '#v')).includes('Planted <b>garlic</b>') && (await text(T, '#bk')).includes('2 things'), 'a good copy comes back'); await T.shot('restore');
  // every page, every plant
  await T.menu(); await T.tap('[data-view=page]'); await T.wait(200);
  ok((await T.ev(() => { const P = document.querySelector('#pages'), o = []; P.style.scrollSnapType = 'none'; for (let j = 0; j < P.children.length; j++) { P.scrollLeft = j * P.clientWidth; P.onscroll(); const e = P.children[j]; if (!e.firstChild) o.push('empty ' + j); if (e.scrollWidth > e.clientWidth) o.push('wide ' + j); } return o.concat(P.children.length < 50 ? 'too few pages' : []); })).length === 0, 'every page fills and fits');
  await T.menu(); await T.tap('[data-view=year]'); await T.wait(200); const wide = await T.ev(() => { const o = []; DATA.PL.forEach((p, i) => { document.querySelector(`.rw[data-p="${i}"]`).click(); const s = document.querySelector('#sheet .scroll'); s.querySelectorAll('details').forEach(d => { d.open = true; }); if (s.scrollWidth > s.clientWidth || /undefined|NaN|\[object/.test(s.textContent)) o.push(p.n); document.querySelector('#sheet .cl').click(); }); return o; }); ok(!wide.length, 'every plant page opens and fits', wide);
  await T.done();
}
{ // weather by season
  const row = async o => { const T = await open(o); const r = await text(T, await T.page('.wx')); return [T, r]; }; let T, r;
  [T, r] = await row({ weather: forecast('2026-12-24T09:00', [40, 22, 30, 40, 41, 42, 43, 44]) }); ok(r.includes('Cover the beds tonight.'), 'hard freeze', r); await T.shot('freeze'); await T.tap(await T.page('[data-wx]')); await T.shot('freeze-sheet'); await T.done();
  const normal = Planner(globalThis.DATA || (createRequire(import.meta.url)('../../phone/data.js'), globalThis.DATA), { now: () => new Date('2027-04-20T09:00'), get: () => ({ log: [], grown: {}, flowers: true }) });
  const past = []; for (let n = 25; n < 110; n++) { const d = new Date(2027, 0, n), m = normal.normalMean(n) + (n > 60 ? 5 : 0); past.push({ d: iso(d), lo: m - 11, hi: m + 11, rain: n > 105 ? .3 : .05 }); }
  [T, r] = await row({ when: '2027-04-20T09:00:00', weather: forecast('2027-04-20T09:00', [50, 34, 50, 52, 55, 50, 50, 50], { past, soil: 57.6 }) }); ok(r.includes('Cover the tender plants tonight.') && r.includes('58°') && r.includes('soil now'), 'late frost and live soil', r); await T.shot('late-frost');
  for (const k of ['s', 't']) await T.tap(await T.page(`[data-open=${k}]`)); const pageText = await text(T, await T.page('')); ok(/Hold off\. 34° tonight\./.test(pageText) && /Wait\. Needs 60° soil\./.test(pageText), 'jobs say when to wait'); await T.tap(await T.page('[data-wx]')); const s = await text(T, '#sheet'); ok(/Spring is running about \d+ days early\./.test(s) && /warmer than usual/.test(s) && /in the past week/.test(s), 'this year so far', s.slice(0, 500)); await T.ev(() => { document.querySelector('#sheet .scroll').scrollTop = 420; }); await T.shot('spring-early'); await T.done();
  [T, r] = await row({ weather: forecast('2026-12-19T09:00', [20, 20, 20, 20, 20, 20, 20, 20]) }); ok(r.includes('Freezing nights are normal.'), 'an old forecast is ignored', r); await T.done();
  // straight from Open-Meteo on the web, and quietly without it
  const time = [], lo = [], hi = [], rain = []; for (let i = -92; i < 9; i++) { const d = new Date('2026-12-24T12:00'); d.setDate(d.getDate() + i); time.push(iso(d)); lo.push(i === 1 ? 19 : 35); hi.push(55); rain.push(.1); }
  [T, r] = await row({ meteo: { body: { daily: { time, temperature_2m_min: lo, temperature_2m_max: hi, precipitation_sum: rain } } } }); ok(r.includes('Cover the beds tonight.') && r.includes('19°'), 'live forecast lands on the page', r); await T.done();
  [T, r] = await row({ meteo: { status: 400, body: { error: true, reason: 'no' } } }); ok(r.includes('Freezing nights are normal.'), 'a refused forecast is quiet', r); await T.done();
}
{ // inside the iPhone app: saves go to the phone, and the phone talks back
  const T = await open({ inPhone: true, saved: { 'pp-log': [{ k: 'own1', t: 'From the phone', s: 2026 * 24 + 23, at: 1 }] } }); const sent = k => T.ev(k => window.__sent.filter(m => m.do === k), k);
  ok((await sent('weather')).length === 1, 'asks the phone for weather'); await T.tap(await T.page('[data-tk^="h|"]')); const saves = await sent('save'); ok(saves.some(m => m.key === 'pp-log' && JSON.parse(m.value).length === 2), 'saves go to the phone', saves.map(m => m.key)); ok((await sent('tap')).length === 1, 'asks for a tap you can feel'); ok(await T.ev(() => localStorage.length) === 0, 'nothing is left in the browser');
  await T.ev(x => window.plannerApp.weather(x), forecast('2026-12-24T09:00', [40, 18, 30, 40])); ok((await text(T, await T.page('.wx'))).includes('Down to 18°'), 'the phone can hand over weather');
  await T.tap(await T.page('[data-wx]')); await T.shot('phone-frost'); await T.tap('#ring'); ok((await sent('alerts'))[0]?.on === true, 'alerts can be turned on'); await T.ev(() => window.plannerApp.alerts(true)); ok((await text(T, '#ring')).includes('are on'), 'and it shows'); await T.close();
  await T.menu(); await T.tap('[data-view=diary]'); ok((await text(T, '#v')).includes('From the phone'), 'the saved diary is there'); await T.tap('#out'); const share = (await sent('share'))[0]; ok(/^Piedmont Planner 2026-12-24\.json$/.test(share?.name) && JSON.parse(share.text).data['pp-log'].length === 2, 'sharing a copy'); await T.tap('#in'); await T.tap('#pick'); ok((await sent('pick')).length === 1, 'picking a copy'); await T.shot('phone-restore');
  await T.ev(t => window.plannerApp.restore(t), JSON.stringify({ app: 'Piedmont Planner', data: { 'pp-log': [{ k: 'own2', t: 'Restored', s: 2026 * 24 + 23, at: 2 }, { k: 'h|999', t: 'bad', s: 1, at: 1 }, null, 5], 'pp-seed': { 0: 'buy', 900: 'buy', 1: 'lies' }, 'pp-grown': [], 'pp-soil': 'no' } })); ok((await text(T, '#v')).includes('Restored') && (await text(T, '#bk')).includes('1 thing '), 'a messy copy keeps only what makes sense', await text(T, '#bk')); await T.done();
}
for (const [w, h] of [[360, 600], [430, 860]]) { const T = await open({ w, h }); await T.shot(w + '-page'); await T.touch([[150, 300], [150, 520]]); await T.shot(w + '-menu'); await T.tap('[data-view=year]'); await T.shot(w + '-year'); await T.touch([[150, 300], [150, 520]]); await T.tap('#look'); await T.pg.keyboard.type('pe'); await T.shot(w + '-find'); await T.pg.setViewportSize({ width: w, height: 360 }); await T.shot(w + '-keyboard'); const b = await T.pg.locator('#q').boundingBox(); ok(b && b.y + b.height <= 361, 'the search box stays above the keyboard', b); await T.done(); }
{ const T = await open({ first: true }); ok(await T.out(), 'the first time, the menu shows itself'); await T.shot('first-time'); await T.wait(2300); ok(!(await T.out()), 'and then tucks away'); await T.pg.reload(); await T.wait(300); ok(!(await T.out()), 'only once'); await T.done(); }
ok(!errs.length, 'no errors in the console', errs); await browser.close(); server.close();
console.log(`${checks - fails.length} of ${checks} checks passed`); process.exit(fails.length ? 1 : 0);
