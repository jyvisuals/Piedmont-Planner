// A phone-sized browser that gets touched like a phone. ui.mjs and posters.mjs both drive the app with it. No test framework.
//   PW_EXECUTABLE_PATH picks the browser. The first argument is a folder for screenshots.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('playwright-core')); }
const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url))), out = process.argv[2], MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
export const Planner = createRequire(import.meta.url)('../../phone/engine.js');
if (out) { fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); }
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, r)); const URL0 = `http://localhost:${server.address().port}/phone/`;
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
let shots = 0, checks = 0; const fails = [], errs = [];
export const ok = (c, m, got) => { checks++; if (!c) { fails.push(m); console.log('FAIL', m, got === undefined ? '' : JSON.stringify(got)); } };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const forecast = (when, lows, more = {}) => { const o = new Date(when); return { at: +o, from: 'test', past: [], soil: null, days: lows.map((lo, i) => { const d = new Date(o); d.setHours(12); d.setDate(d.getDate() + i); return { d: iso(d), lo, hi: lo + 20, rain: 0 }; }), ...more }; };

export async function open({ when = '2026-12-24T09:00:00', w = 390, h = 740, weather = null, saved, meteo, inPhone, first, start = 'page', less, big } = {}) {
  const cx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York', reducedMotion: less ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] }), pg = await cx.newPage(); pg.setDefaultTimeout(5000);
  pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => m.type() === 'error' && !/open-meteo|ERR_FAILED/.test(m.text() + m.location().url) && errs.push(m.text()));
  await cx.route('https://api.open-meteo.com/**', r => meteo ? r.fulfill({ status: meteo.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(meteo.body) }) : r.abort());
  await pg.addInitScript(({ when, weather, saved, inPhone, first }) => { if (!first) { if (inPhone) saved = { 'pp-peek': 1, ...saved }; else localStorage.setItem('pp-peek', '1'); } window.__plannerNow = +new Date(when); if (weather) window.__plannerWeather = weather; if (inPhone) { window.__sent = []; window.webkit = { messageHandlers: { planner: { postMessage: m => window.__sent.push(m) } } }; window.__plannerSaved = saved || {}; } else if (saved && !localStorage.getItem('pp-log')) for (const k in saved) localStorage.setItem(k, JSON.stringify(saved[k])); }, { when, weather, saved, inPhone, first });
  const show = async () => { if (big) { await pg.addStyleTag({ content: `html{font-size:${big}px}` }), await pg.evaluate(() => dispatchEvent(new Event("resize"))); } if (start !== 'today') await pg.evaluate(v => window.plannerApp.show(v), start); await pg.waitForTimeout(350); };
  await pg.goto(URL0); await pg.waitForTimeout(200); await show();
  const c = await cx.newCDPSession(pg), at = () => pg.getAttribute('#ruler', 'aria-valuetext');
  const T = { pg, cx, at, reload: async () => { await pg.reload(); await pg.waitForTimeout(200); await show(); }, tap: s => pg.tap(s), wait: n => pg.waitForTimeout(n), ev: (f, a) => pg.evaluate(f, a), page: async s => `.pg[aria-label^="${await at()}"]:not(:empty) ${s}`,
    shot: async n => { await pg.waitForTimeout(350); if (out) await pg.screenshot({ path: path.join(out, `${String(shots++).padStart(2, '0')}-${n}.png`) }); },
    touch: async (pts, hold) => { const P = p => [{ x: p[0], y: p[1] }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(pts[0]) }); for (let i = 1; i < pts.length; i++) for (let j = 1; j <= 8; j++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P([0, 1].map(k => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * j / 8)) }); await pg.waitForTimeout(16); } if (hold) await hold(); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(900); },
    menu: async () => { if (!(await T.out())) await T.touch([[190, 420], [190, 640]]); }, out: () => pg.evaluate(() => document.querySelector('#bar').getBoundingClientRect().top > -3),
    pull: async (from, to) => T.touch([[190, from], [190, to]]), close: async () => { await pg.tap('#sheet .cl'); await pg.waitForTimeout(350); }, plant: n => pg.evaluate(n => { const i = DATA.PL.findIndex(p => p.n === n); document.querySelector(`.rw[data-p="${i}"]`).click(); }, n), done: () => cx.close() };
  return T;
}
export const text = (T, s) => T.pg.textContent(s);
/* nothing white, nothing too small to touch, nothing off the side */
export const sound = async (T, where) => {
  const r = await T.ev(() => {
    const o = { white: [], small: [], wide: [] }, seen = e => e.checkVisibility() && e.getClientRects().length, tag = e => `${e.tagName}.${e.className} ${(e.textContent || '').trim().slice(0, 24)}`;
    for (const e of document.querySelectorAll('#app, #app *')) { if (!seen(e) || e.closest('svg')) continue; const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); if ((c[3] ?? 1) > .5 && Math.min(c[0], c[1], c[2]) > 232) o.white.push(tag(e)); }
    for (const b of document.querySelectorAll('#main button, #sheet.on button, #sheet.on a, #sheet.on summary')) { if (!seen(b)) continue; const r = b.getBoundingClientRect(); if (r.height < 47.5 || r.width < 47.5) o.small.push(`${tag(b)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
    for (const s of document.querySelectorAll('.ps .bg, .ps .fx9 b, .ps .wr button, .ps .go1, .pg .top b, .pg .top span, .it .nm, .acts button, .key button')) if (seen(s) && s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).display !== 'inline') o.wide.push(`${tag(s)} spills`);
    for (const s of document.querySelectorAll('.ps .sc, #main, .pg:not(:empty), .rows, #sheet.on .scroll, #book')) if (s.scrollWidth > s.clientWidth + 1) o.wide.push(tag(s)); return o;
  });
  ok(!r.white.length, `${where}: nothing white`, r.white.slice(0, 4)); ok(!r.small.length, `${where}: everything is big enough to touch`, r.small.slice(0, 4)); ok(!r.wide.length, `${where}: fits across`, r.wide);
};
export async function finish() { ok(!errs.length, 'no errors in the console', errs); await browser.close(); server.close(); console.log(`${checks - fails.length} of ${checks} checks passed`); process.exit(fails.length ? 1 : 0); }
