// The start screen, by touch: pick, check seeds, do them one at a time, and what lands in the diary.
//   node tests/phone/posters.mjs [folder for screenshots]
import { open, ok, text, forecast, finish } from './harness.mjs';
const today = o => open({ start: 'today', ...o }), at = t => +new Date(t), saved = (T, k) => T.ev(k => JSON.parse(localStorage.getItem(k)), k), id = (T, n) => T.ev(n => DATA.PL.findIndex(p => p.n === n), n);
const pick = async (T, k, n) => { const s = `[data-a=pick][data-v="${k}|${await id(T, n)}"]`; await T.pg.locator(s).scrollIntoViewIfNeeded(); await T.tap(s); };
/* nothing white, nothing too small to touch, nothing off the side */
const sound = async (T, where) => {
  const r = await T.ev(() => {
    const o = { white: [], small: [], wide: [] }, seen = e => e.checkVisibility() && e.getClientRects().length, tag = e => `${e.tagName}.${e.className} ${(e.textContent || '').trim().slice(0, 24)}`;
    for (const e of document.querySelectorAll('#app, #app *')) { if (!seen(e) || e.closest('svg')) continue; const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); if ((c[3] ?? 1) > .5 && Math.min(c[0], c[1], c[2]) > 232) o.white.push(tag(e)); }
    for (const b of document.querySelectorAll('#main button, #sheet.on button')) { if (!seen(b)) continue; const r = b.getBoundingClientRect(); if (r.height < 47.5 || r.width < 47.5) o.small.push(`${tag(b)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
    for (const s of document.querySelectorAll('.ps .bg, .ps .fx9 b, .ps .wr button, .ps .go1')) if (seen(s) && s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).display !== 'inline') o.wide.push(`${tag(s)} spills`);
    for (const s of document.querySelectorAll('.ps .sc, #main')) if (s.scrollWidth > s.clientWidth + 1) o.wide.push(tag(s)); return o;
  });
  ok(!r.white.length, `${where}: nothing white`, r.white.slice(0, 4)); ok(!r.small.length, `${where}: everything is big enough to touch`, r.small.slice(0, 4)); ok(!r.wide.length, `${where}: fits across`, r.wide);
};

{ // look over what could go indoors, tap a few, go through them, and see when they go out
  const T = await today({ when: '2027-03-06T09:00:00', weather: forecast('2027-03-06T08:00', [40, 38, 36, 39, 41, 44, 45, 42]) }); ok((await text(T, '.hd1')).includes('March 6') && (await text(T, '.hd1')).includes('No freeze through'), 'opens on today and the weather', await text(T, '.hd1')); await T.shot('march'); await sound(T, 'pick');
  ok((await text(T, '#p-si')).includes('Sow indoors') && await T.pg.locator('#p-si [data-a=pick]').count() === 15, 'everything you can sow indoors is there');
  await pick(T, 'si', 'Tomatoes'); await pick(T, 'si', 'Peppers'); await T.shot('march-picked'); ok((await text(T, '#pb')).includes('Next, 2'), 'the picks add up'); await T.pg.reload(); await T.wait(300); ok((await text(T, '#pb')).includes('Next, 2'), 'picks survive closing the app');
  await T.tap('#pb button'); await T.shot('march-seeds'); await sound(T, 'seeds'); await T.tap('.sd1 [data-a=got] >> nth=0'); await T.tap('.sd1 [data-a=got] >> nth=1'); await T.tap('.bar button'); await T.shot('march-tomatoes'); await sound(T, 'planting');
  const how = await text(T, '.ho'); ok(/½ inch deep/.test(how) && /weeks indoors/.test(how), 'the planting steps are right there', how.slice(0, 120));
  await T.tap('.go1'); ok((await text(T, '.bar')).includes('Goes outside about April 16'), 'one tap, done, and it says when they go out', await text(T, '.bar')); await T.shot('march-done');
  await T.tap('.ud'); ok((await saved(T, 'pp-log')).length === 0, 'undo takes it back out of the diary'); await T.tap('.go1'); await T.tap('.bar button:last-child'); await T.tap('.go1'); await T.tap('.bar button:last-child'); await T.shot('march-end'); await sound(T, 'all done');
  const end = await text(T, '.ps'); ok(/All done/.test(end) && /April 16/.test(end) && /May 1/.test(end), 'the end says when each one goes outside'); const log = await saved(T, 'pp-log'), tom = await id(T, 'Tomatoes'); ok(log.length === 2 && log[0].k === 'si|' + tom && log[0].t === 'Started tomatoes indoors' && log[0].s === 2027 * 24 + 4, 'the diary has both, in the shape it always had', log); ok((await saved(T, 'pp-seed'))[tom] === 'have', 'and it knows you have the seeds');
  await T.tap('.go1'); ok(!(await text(T, '#pb')), 'closing clears the picks'); ok(await T.pg.locator('#p-si .did button').count() === 2, 'what you did is crossed off'); await T.shot('march-after');
  await T.ev(() => window.plannerApp.show('diary')); ok(/Started tomatoes indoors/.test(await text(T, '#v')) && /Started peppers indoors/.test(await text(T, '#v')), 'the diary page shows them'); await T.ev(() => window.plannerApp.show('page')); await T.wait(300); await T.tap(await T.page("[data-open=si]")); ok((await T.pg.getAttribute(await T.page(`[data-tk="si|${tom}"]`), 'aria-pressed')) === 'true', 'so does the two-week page'); await T.done();
}
{ // pick what to sow outside, find the seeds, pocket them, and say where each one went
  const T = await today({ when: '2027-03-06T09:00:00' }); for (const n of ['Beets', 'Radishes', 'Kale']) await pick(T, 's', n); await T.tap('#pb button'); const beets = await id(T, 'Beets'), kale = await id(T, 'Kale');
  await T.tap(`[data-a=want][data-v="${kale}"]`); ok((await text(T, '.bar')).includes('Next, 2'), 'what you’re out of drops off the list'); await T.shot('pocket'); await T.tap('.bar button'); ok((await text(T, '.wr')).includes('OutsideGreenhouseIndoors'), 'it asks where it went'); await T.shot('where'); await T.tap('.wr button >> nth=1'); await T.tap('.bar button:last-child'); await T.tap('.wr button >> nth=0'); await T.tap('.bar button:last-child');
  const log = await saved(T, 'pp-log'); ok(log.map(l => l.k).join() === `g|${beets},s|${await id(T, 'Radishes')}`, 'greenhouse and outside are kept apart', log.map(l => l.k)); ok((await saved(T, 'pp-seed'))[kale] === 'buy', 'kale is on the order list'); await T.tap('.go1'); await T.tap('[data-a=hop], #p-o .hero'); await T.done();
}
{ // the test from the brief: April 17, one thumb, five seconds
  const probe = await today({ when: '2027-04-17T09:00:00' }), tom = await id(probe, 'Tomatoes'); await sound(probe, 'April'); await probe.done();
  const T = await today({ when: '2027-04-17T09:00:00', weather: forecast('2027-04-17T08:00', [50, 48, 51, 52, 55, 50, 50, 50]), saved: { 'pp-log': [{ k: 'si|' + tom, t: 'Started tomatoes indoors', s: 2027 * 24 + 4, at: at('2027-03-06T10:00') }] } }), b = await T.pg.locator('.po .hero').first().boundingBox();
  ok((await text(T, '.po .hero')).startsWith('Tomatoes') && (await text(T, '.po h2')).includes('Plant out') && b.y + b.height < 740, 'the next job is the biggest thing on the first screen', b); await T.shot('april-17');
  await T.tap('.po .hero'); const n = await T.pg.locator('#pb button').boundingBox(); ok(n.y > 640, 'next is under your thumb', n); await T.tap('#pb button'); await T.shot('april-17-how'); const g = await T.pg.locator('.go1').boundingBox(); ok(g.height >= 60 && g.y > 600, 'so is the button that ticks it', g); await T.tap('.go1'); ok((await saved(T, 'pp-log')).at(-1).k === 't|' + tom, 'three taps and it’s in the diary'); ok((await text(T, '.bar')).includes('Pick around'), 'it says when to pick', await text(T, '.bar')); await T.done();
}
{ // looking ahead, and the menu
  const T = await today(); await T.shot('december'); ok(await text(T, '#t1 .rest') === 'RestIt’s on the official list.', 'rest is still on the official list'); ok(!(await T.out()), 'the menu starts out of the way'); await T.menu(); ok(await T.out(), 'scrolling up brings it'); await T.shot('december-menu'); await sound(T, 'menu'); await T.tap('#jump [data-j=c]'); await T.wait(700); ok(await T.ev(() => Math.abs(document.querySelector('#p-c h2').getBoundingClientRect().top - document.querySelector('#main').getBoundingClientRect().top) < 90), 'a picture jumps to its section'); await T.shot('december-chores');
  await T.pg.locator('#p-a .mo').scrollIntoViewIfNeeded(); await T.tap('#p-a .mo'); const a = await text(T, '.ps'); ok(['Now', 'January 1', 'February 1', 'March 1', 'April 1'].every(s => a.includes(s)), 'the next few months are there'); await T.shot('ahead'); await sound(T, 'coming up'); await T.tap('.fw [data-a=about] >> nth=0'); await T.wait(350); ok(await T.ev(() => document.querySelector('#sheet').classList.contains('on')), 'any plant opens its page'); await T.close(); ok((await text(T, '.ps')).includes('Coming up'), 'and closing comes back to where you were'); await T.done();
}
{ // tonight's freeze, and old weather
  const T = await today({ weather: forecast('2026-12-24T07:00', [40, 22, 30, 40, 41, 42, 43, 44]) }); ok((await text(T, '.hd1')).includes('Cover the beds tonight.') && (await text(T, '.po .hero')).startsWith('Cover the beds'), 'a hard freeze is the first job'); await T.shot('freeze'); await T.tap('.wl'); await T.wait(350); ok((await text(T, '#sheet')).includes('The next'), 'the weather line opens frost and soil'); await T.close(); await T.done();
  const O = await today({ weather: forecast('2026-12-22T08:00', [40, 41, 42, 43, 44, 45, 46, 47]) }); ok(await text(O, '.old') === 'Forecast from Tuesday', 'old weather says so'); await O.shot('old-weather'); await O.ev(x => window.plannerApp.weather(x), forecast('2026-12-24T08:59', [40, 41, 42, 43, 44, 45, 46, 47])); ok(!(await O.pg.locator('.old').count()), 'and stops saying so when fresh weather lands'); await O.done();
}
{ // inside the iPhone app, an old diary comes along and saves go to the phone
  const T = await today({ inPhone: true, saved: { 'pp-log': [{ k: 'own1', t: 'From last year', s: 2025 * 24 + 5, at: 1 }, { k: 'h|1', t: 'x', s: 2026 * 24 + 23, at: 2 }] } }); await T.tap('.po .hero'); await T.tap('#pb button'); await T.tap('.bar button'); await T.tap('.go1'); const s = await T.ev(() => window.__sent.filter(m => m.do === 'save').map(m => [m.key, m.value])), log = JSON.parse(s.filter(x => x[0] === 'pp-log').at(-1)[1]); ok(log.length === 3 && log[0].t === 'From last year' && log[1].at === 2, 'nothing old is lost', log); ok(s.some(x => x[0] === 'pp-picks') && await T.ev(() => localStorage.length) === 0, 'picks are kept on the phone too'); ok((await T.ev(() => window.__sent.filter(m => m.do === 'tap').length)) >= 2, 'you can feel each tap'); await T.done();
}
/* small phones, big phones, big text, less motion */
for (const [w, h, big] of [[375, 560], [440, 860], [390, 740, 21], [360, 640, 23]]) {
  const T = await today({ when: '2027-03-06T09:00:00', w, h, big, less: true }), n = `${w}${big ? ' with big text' : ''}`; await T.shot(`size-${w}-${big || 16}`); await sound(T, n + ' pick'); await pick(T, 'si', 'Tomatoes'); await pick(T, 's', 'Beets'); await pick(T, 'si', 'Chinese cabbage'); await T.tap('#pb button'); await sound(T, n + ' seeds'); await T.shot(`size-${w}-${big || 16}-seeds`); await T.tap('.bar button'); await sound(T, n + ' planting'); await T.shot(`size-${w}-${big || 16}-plant`); await T.tap('.go1'); await sound(T, n + ' done'); await T.tap('.bar button:last-child'); await sound(T, n + ' where'); await T.shot(`size-${w}-${big || 16}-where`); await T.done();
}
await finish();
