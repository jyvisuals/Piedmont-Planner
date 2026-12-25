/* The screens. All the garden logic is in engine.js and all the plants are in data.js. */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], v = $('#v');
const TINT = Planner.TINT;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* where things are kept: the iPhone app hands over its own copy, everyone else uses the browser */
const phone = window.webkit?.messageHandlers?.planner, tell = m => { try { phone?.postMessage(m); } catch {} };
const kept = window.__plannerSaved && typeof window.__plannerSaved === 'object' ? window.__plannerSaved : null;
const box = {
  get(k, d) { if (kept) return kept[k] ?? d; try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, x) { if (kept) { kept[k] = x; tell({ do: 'save', key: k, value: JSON.stringify(x) }); return; } try { localStorage.setItem(k, JSON.stringify(x)); } catch {} }
};
/* tests can set the clock with window.__plannerNow */
const clock = () => new Date(window.__plannerNow ?? Date.now());
/* the iPhone passes on the text size from Settings. Past 1.6 the big type is already as big as it gets */
const textSize = x => { if (x > 0) document.documentElement.style.fontSize = 16 * Math.max(.85, Math.min(1.6, x)) + 'px'; }; textSize(window.__plannerText);

let flowers = box.get('pp-flowers', true), log = box.get('pp-log', []), seed = box.get('pp-seed', {}), grown = box.get('pp-grown', {}), dirt = box.get('pp-soil', null), wx = window.__plannerWeather || DATA.WX0 || box.get('pp-wx', null), picks = box.get('pp-picks', {});
const { PL, EV, CHORE, CLI, SOIL, TEN, ART, ARTOF } = DATA;
const E = Planner(DATA, { now: clock, get: () => ({ wx, dirt, grown, flowers, log, seed }) });
const { NOW, G, GK, MON, DAY, mod, mo, yr, label, low, from, to, days, cut, doy, iso, planted, setOn, covered, show, byName, say, endOf, nextOf, runs, fromSeed, jobs, anytime, hits, did, nights, shade, normalFrost, frostSay, soilAt, soilFrom, reading } = E;
/* pages run from a year ago to a bit past next year, and stretch back to the oldest thing in the diary */
const FIRST = Math.max(NOW - 24 * 6, Math.min(NOW - 24, ...log.map(l => l.s))), COUNT = NOW - FIRST + 30;
let cur = NOW, W = NOW - NOW % 2 - 2, view = 'today', only = null, q = '', wideOpen = {};
const save = () => { box.set('pp-log', log); box.set('pp-seed', seed); box.set('pp-flowers', flowers); box.set('pp-grown', grown); box.set('pp-soil', dirt); };
const tick = (key, text, a) => { if (did(key, a)) log = log.filter(l => !hits(l, key, a)); else log.push(a > NOW ? { k: key, t: text, s: NOW, f: a, at: +clock() } : { k: key, t: text, s: a, at: +clock() }); tell({ do: 'tap' }); save(); };
const what = l => { const [k, i] = l.k.split('|'); if (!GK[k]) return l.t; const n = say(PL[i]); return { si: `Started ${n} indoors`, s: `Sowed ${n}`, g: `Put ${n} in the greenhouse`, t: `Transplanted ${n}`, h: `Harvested ${n}` }[k]; };
/* a year in one strip: January to December, twice, so it can slide forever */
const strip = (p, h, one) => { const at = i => G.filter(g => p.on[g.k][mod(i)] && (!one || one === g.k)), key = i => at(i).map(g => g.k).join() + covered(p, i); let s = '';
  for (let i = 0; i < 48;) { let n = 1; while (i + n < 48 && key(i + n) === key(i)) n++; const c = at(i); const hc = c.some(g => g.k === 'h') && covered(p, i); c.forEach((g, z) => { s += `<rect x="${i * 10}" y="${(z * h / c.length).toFixed(1)}" width="${n * 10 + .3}" height="${(h / c.length + .2).toFixed(1)}" fill="${g.k === 'h' && hc ? '#FFE08F' : g.hex}"/>`; }); i += n; }
  const dots = log.filter(l => l.k.endsWith('|' + p.i)).map(l => `<i style="--s:${l.s - NOW}"></i>`).join('');
  return `<span class="sp"><span class="cl2"><svg class="tr" viewBox="0 0 480 ${h}" height="${h}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><rect width="480" height="${h}" fill="#14121A" fill-opacity=".16"/>${s}</svg>${dots ? `<span class="fx2">${dots}</span>` : ''}</span></span>`; };

/* what you could do today, and the screens for it */
const T = Today(DATA, E, { now: clock, get: () => ({ wx, log, seed, grown, flowers, picks }) }); picks = Object.fromEntries(Object.entries(T.livePicks()).filter(([id, w]) => !(w.did && +clock() - w.did > 12 * 36e5)));
const posters = Posters(v, T, {
  now: () => +clock(), from, buzz: () => tell({ do: 'tap' }), picks: () => picks, setPicks: x => { picks = x; box.set('pp-picks', picks); },
  seed: i => seed[i], setSeed: (i, x) => { if (x) seed[i] = x; else delete seed[i]; save(); }, write: e => { log.push(e); save(); }, erase: e => { log = log.filter(l => l !== e); save(); },
  anytime: () => anytime().filter(planted).map(say).join(', ').replace(/, ([^,]*)$/, ' and $1'), plant: i => plant(i), frost: () => wxSheet(NOW), view: n => { view = n; draw(); }, top: () => hideMenu(),
  copied: async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }, buyName: p => buyName(p),
  step: s => { barBox.hidden = s !== 'home' && s !== 'order'; topColor(s !== 'home' ? s === 'ahead' ? '#D9D5E3' : '#FFD84D' : ['#FFD84D', '#FFD84D', '#9CC4FF', '#FFD84D'][T.weather().level]); sizeUp(); slide(tuck); }
});
/* the row of pictures in the menu jumps to a kind of job */
const jump = $('#jump');
function drawJump() { jump.innerHTML = [...posters.kinds(), 'o', 'a'].map(k => `<button data-j="${k}" style="--k:${T.COLOR[k]}" aria-label="${{ ...T.NAME, o: 'Order seeds', a: 'Coming up' }[k]}">${posters.art(DO[{ o: 'order', a: 'ahead' }[k] || k])}</button>`).join(''); $$('button', jump).forEach(b => b.onclick = () => { hideMenu(1); posters.hop(b.dataset.j); }); }

/* seeds: what opens in the month after a page */
const { KIND } = T;
const buyName = p => p.n === 'Potatoes' ? 'Seed potatoes' : KIND[p.n] ? `${p.n}, ${KIND[p.n]}` : fromSeed(p) ? p.n : `${p.n}, plants`;
const startsAt = (p, i) => (fromSeed(p) ? ['si', 's', 'g'] : ['t']).some(k => p.on[k][mod(i)] && !p.on[k][mod(i - 1)]);
const upcoming = a => { const o = []; for (const j of [1, 2]) PL.filter(p => show(p) && startsAt(p, a + j) && !o.some(x => x.p === p)).sort(byName).forEach(p => o.push({ p, a: a + j })); return o; };
const buying = () => PL.filter(p => seed[p.i] === 'buy').sort(byName);
const haveBuy = p => `<div class="two" role="group" aria-label="${esc(p.n)}"><button data-seed="${p.i}:have" aria-pressed="${seed[p.i] === 'have'}">Have</button><button data-seed="${p.i}:buy" aria-pressed="${seed[p.i] === 'buy'}">Buy</button></div>`;

/* ---- the page view ---- */
const wxRow = a => { const f = (a === NOW && frostSay()) || normalFrost(mod(a)); return `<button class="wx" data-wx><span class="w${f[2]}">${esc(f[0])}<small>${esc(f[1])}</small></span><span>${soilAt(a)}°<small>${soilFrom(a)}</small></span></button>`; };
/* the color key: counts for wherever you are in the year, always in the same six places */
const keyBox = $('#key'), topColor = c => $('#app').style.setProperty('--tint', c); /* runs up behind the clock on an iPhone */
function drawKey() {
  topColor(TINT[mo(cur)]);
  const yv = view === 'year', cells = G.map(g => [g.k, g.key, jobs(g.k, cur).length]).concat(yv ? [['f', 'Flowers', flowers ? 'On' : 'Off']] : [['c', 'Chores', CHORE[mod(cur)].length]]);
  if (keyBox.dataset.v !== view) { keyBox.dataset.v = view; keyBox.innerHTML = cells.map(c => `<button class="g-${c[0]}" data-key="${c[0]}"><b></b>${c[1]}</button>`).join(''); $$('button', keyBox).forEach(b => b.onclick = () => pickKey(b.dataset.key)); }
  $$('button', keyBox).forEach((b, n) => { const [k, , z] = cells[n], t = $('b', b); if (t.textContent !== '' + z) t.textContent = z; b.classList.toggle('z', k === 'f' ? !flowers : !z); b.setAttribute('aria-pressed', k === 'f' ? flowers : only === k); }); keyBox.classList.toggle('f', !!only);
}
function pickKey(k) {
  if (k === 'f') { flowers = !flowers; save(); drawKey(); return yearList(); }
  only = only === k ? null : k; drawKey(); if (view === 'year') { yearList(); toTop(); return; }
  const j = cur - FIRST, P = $('#pages').children, e = P[j]; [...P].forEach((x, n) => { if (n !== j) x.innerHTML = ''; }); drawPage(j, 1); toTop(); near(j);
}
function pageHTML(a) {
  const i = mod(a), past = a < NOW, mine = log.filter(l => l.s === a);
  const row = (key, name, sub, flag, pid) => `<div class="it${did(key, a) ? ' dn' : ''}"><button data-tk="${esc(key)}" data-tx="${esc(name)}" aria-pressed="${did(key, a)}" aria-label="Done: ${esc(name)}"><span class="ck"></span></button>${pid === undefined ? `<div class="nm"><span>${esc(name)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>` : `<button class="nm" data-p="${pid}"><span>${esc(name)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`}${flag}</div>`;
  const groups = G.filter(g => !only || only === g.k).map(g => {
    const all = jobs(g.k, a);
    if (!all.length) { if (!only) return ''; const nx = Math.min(...PL.filter(show).map(p => nextOf(p, g.k, a))); return `<section><h2 class="g-${g.k}"><span>${g.verb}</span><span>0</span></h2><p class="say">Nothing in ${low(a, 0)}.${nx < 99 ? ` It starts again ${from(a + nx)}.` : ''}</p></section>`; }
    const open = only || wideOpen[a + g.k] || all.length < 9, some = open ? all : all.slice(0, 6);
    return `<section><h2 class="g-${g.k}"><span>${g.verb}</span><span>${all.length}</span></h2>${some.map(x => { const was = log.filter(l => l.k === g.k + '|' + x.p.i && l.s < a && l.s > a - 12).sort((m, n) => n.s - m.s)[0]; const early = log.find(l => l.f === a && l.k === g.k + '|' + x.p.i); const stop = E.wait(x.p, g.k, a), cover = g.k === 'h' && covered(x.p, a); return row(g.k + '|' + x.p.i, x.p.n, stop || (early ? `Done early, ${low(early.s)}` : was ? `${g.k === 'g' ? 'Did this' : g.past} ${low(was.s)}` : cover ? 'Under cover' : g.k === 'h' && x.p.hn ? x.p.hn : ''), did(g.k + '|' + x.p.i, a) ? '' : x.last ? E.final(x.p, g.k, a) ? '<span class="flag l">Last chance</span>' : `<span class="flag n">Until ${cut(to(a))}</span>` : x.fresh ? '<span class="flag n">New</span>' : '', x.p.i); }).join('')}${open ? '' : `<button class="more" data-open="${g.k}">Show ${all.length - 6} more to ${g.k === 'g' ? 'put in' : g.at}</button>`}${g.k === 'h' && anytime().length ? `<p class="say" style="font-size:1.0625rem">Pick any time: ${esc(anytime().map(say).join(', ').replace(/, ([^,]*)$/, ' and $1'))}.</p>` : ''}</section>`; }).join('');
  const chores = !only || only === 'c' ? `<section><h2 class="bk"><span>Garden chores</span><span>${CHORE[i].length}</span></h2>${CHORE[i].map((c, n) => { const of = PL.find(p => p.n === c[3]); return row('c' + n, c[0], c[1], '', of ? of.i : undefined); }).join('')}</section>` : '';
  const up = past || only ? [] : upcoming(a), more = wideOpen[a + 'up'] || up.length < 9, n = buying().length;
  const seeds = up.length || (!only && !past && n) ? `<section><h2 class="g-c"><span>Got seed for what’s next?</span></h2>${(more ? up : up.slice(0, 6)).map(u => `<div class="it" style="grid-template-columns:1fr auto"><button class="nm" data-p="${u.p.i}"><span>${esc(buyName(u.p))}</span><small>For ${from(u.a)}</small></button>${haveBuy(u.p)}</div>`).join('')}${more ? '' : `<button class="more" data-open="up">Show ${up.length - 6} more</button>`}${n ? `<button class="wide" data-shop>${n} to buy</button>` : ''}</section>` : '';
  const own = mine.filter(l => l.k.startsWith('own')), wrote = only ? '' : `<section><h2 class="g-c"><span>${past ? 'Forgot something?' : 'Did something else?'}</span></h2>${own.map(l => `<div class="it" style="grid-template-columns:1fr auto"><div class="nm"><span>${esc(l.t)}</span></div><button class="rm" data-rm="${esc(l.k)}">Remove</button></div>`).join('')}<form class="add"><input type="text" id="own${a}" maxlength="140" autocomplete="off" aria-label="Something else you did" placeholder="Fixed the gate"><button>Add</button></form></section>`;
  const back = past && mine.length && !only ? `<section><h2 class="bk"><span>What we did</span><span>${mine.length}</span></h2><ul>${mine.map(l => `<li class="it" style="grid-template-columns:1fr;font-size:1.25rem;font-weight:700">${esc(what(l))}</li>`).join('')}</ul></section>` : '';
  return `<div class="in"><div class="top" style="background:${TINT[mo(a)]}"><span>${label(a)}</span><b>${days(a)}</b></div>${only ? '' : wxRow(a)}${back}${groups}${chores}${seeds}${wrote}<div class="nx"><button data-go="-1">&lsaquo; ${label(a - 1, 0)}</button><button data-go="1">${label(a + 1, 0)} &rsaquo;</button></div></div>`;
}
function drawPage(j, force) {
  const e = $('#pages')?.children[j]; if (!e || (e.firstChild && !force)) return; const a = FIRST + j, y = e.firstChild ? e.scrollTop : off; e.innerHTML = pageHTML(a); setY(e, y);
  $$('[data-p]', e).forEach(b => b.onclick = () => plant(+b.dataset.p));
  $$('[data-tk]', e).forEach(b => b.onclick = () => { const k = b.dataset.tk; tick(k, GK[k.split('|')[0]]?.past || b.dataset.tx, a); drawPage(j, 1); });
  $$('[data-open]', e).forEach(b => b.onclick = () => { wideOpen[a + b.dataset.open] = 1; drawPage(j, 1); });
  $$('[data-go]', e).forEach(b => b.onclick = () => { const t = j + +b.dataset.go; if (t < 0 || t >= COUNT) return; drawPage(t); setY($('#pages').children[t], off); $('#pages').scrollTo({ left: t * v.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
  $$('[data-wx]', e).forEach(b => b.onclick = () => wxSheet(a)); $$('[data-shop]', e).forEach(b => b.onclick = () => { view = 'seeds'; draw(); });
  $$('[data-seed]', e).forEach(b => b.onclick = () => { setSeed(b.dataset.seed); drawPage(j, 1); });
  $$('[data-rm]', e).forEach(b => b.onclick = () => { log = log.filter(l => l.k !== b.dataset.rm); save(); drawPage(j, 1); });
  $$('.add', e).forEach(f => f.onsubmit = ev => { ev.preventDefault(); const t = $('input', f).value.trim(); if (t) { log.push({ k: 'own' + Date.now(), t, s: a, at: +clock() }); save(); drawPage(j, 1); } });
}
const near = j => { for (const k of [j, j - 1, j + 1]) { drawPage(k); const e = $('#pages').children[k]; if (e && FIRST + k !== cur && e.scrollTop <= tuck && e.scrollTop !== off) setY(e, off); } };
const setSeed = s => { const [i, k] = s.split(':'); seed[i] === k ? delete seed[i] : seed[i] = k; save(); };
function pageView() {
  v.innerHTML = `<div class="view"><div id="pages">${'<div class="pg scroll"></div>'.repeat(COUNT)}</div></div>`; const P = $('#pages'), j0 = cur - FIRST;
  [...P.children].forEach((e, j) => e.setAttribute('aria-label', label(FIRST + j))); near(j0); P.scrollLeft = j0 * P.clientWidth;
  P.onscroll = () => { const j = Math.max(0, Math.min(COUNT - 1, Math.round(P.scrollLeft / P.clientWidth))); near(j); if (FIRST + j !== cur) { cur = FIRST + j; bar(); const e = P.children[j]; if (e.scrollTop <= tuck) setY(e, off); } };
}
function goTo(a) { cur = Math.max(FIRST, Math.min(FIRST + COUNT - 1, a)); if (view === 'page') { const j = cur - FIRST, P = $('#pages'); near(j); setY(P.children[j], off); P.scrollLeft = j * P.clientWidth; bar(); } else { bar(); yearList(); } }

/* ---- the year view ---- */
/* how well a plant fits what was typed: 3 the name starts with it, 2 a word in the name does, 1 a variety does */
const fits = (p, t) => { const w = s => s.toLowerCase().split(/[^a-z0-9’'-]+/).some((x, n, l) => l.slice(n).join(' ').startsWith(t)); return p.n.toLowerCase().startsWith(t) ? 3 : w(p.n + ' ' + p.a) ? 2 : t.length > 2 && p.v.some(x => w(x[0])) ? 1 : 0; };
const doing = p => G.filter(g => (!only || only === g.k) && p.on[g.k][mod(cur)]);
/* keep it covered: the whole time, or only until spring */
const coverTo = p => { let e = NOW; while (covered(p, e + 1) && e < NOW + 23) e++; return e === endOf(p, 'h', NOW) ? ', under cover' : `. Keep it covered through ${to(e)}`; };
const status = p => { const d = doing(p), end = d.filter(g => !p.on[g.k][mod(cur + 1)] && E.final(p, g.k, cur)); if (!d.length) return ''; const s = p.any && d.every(g => g.k === 'h') ? 'pick any time' : end.length ? 'last chance to ' + end.map(g => g.k === 'g' ? 'use the greenhouse' : g.at).join(', ') : d.map(g => g.at).join(', '); return s[0].toUpperCase() + s.slice(1); };
function yearView() {
  if (only === 'c') only = null;
  v.innerHTML = '<div class="view yr"><div class="rows scroll"></div></div>'; drawKey(); yearList(); swipeYear($('.yr'));
}
function yearList() {
  const L = PL.filter(p => show(p) && (!only || p.on[only].some(Boolean))), wait = p => doing(p).length ? 0 : Math.min(...(only ? [only] : G.map(g => g.k)).map(k => nextOf(p, k, cur)));
  const S = [[label(cur), p => !wait(p)], [cur === NOW ? 'Next two months' : 'The two months after', p => wait(p) > 0 && wait(p) <= 4], ['Later', p => wait(p) > 4]], R = $('.rows'), y = R.firstChild ? R.scrollTop : off;
  R.innerHTML = '<div class="in">' + S.map(([t, f]) => { const a = L.filter(f).sort((m, n) => wait(m) - wait(n) || byName(m, n)); return a.length ? `<h2${t === label(cur) ? ` style="background:${TINT[mo(cur)]}"` : ''}>${t === label(cur) ? head(a.length) : `<span>${t}</span><span>${a.length}</span>`}</h2>${a.map(p => { const w = wait(p), g = w && w < 99 ? G.find(g => (!only || only === g.k) && nextOf(p, g.k, cur) === w) : null; return `<button class="rw${w ? ' off' : ''}" data-p="${p.i}"><span><b>${esc(p.n)}</b><em>${w ? (g ? `${g.verb === 'Greenhouse' ? 'Greenhouse' : g.verb} ${cut(from(cur + w))}` : '') : status(p)}</em></span>${strip(p, 20, only)}</button>`; }).join('')}` : ''; }).join('') + '</div>';
  setY(R, y); $$('[data-p]', R).forEach(b => b.onclick = () => plant(+b.dataset.p));
}
/* while a finger drags the months, only words and weights change; the list re-sorts on release */
const live = () => $$('.rw').forEach(b => { const p = PL[b.dataset.p], s = status(p); $('em', b).textContent = s; b.classList.toggle('off', !s); });
const head = n => `<span>${label(cur)}</span><span>${n}</span>`;
const liveHead = () => { const h = $('.rows h2'); if (h) { h.innerHTML = head($$('.rw:not(.off)').length); h.style.background = TINT[mo(cur)]; } };

/* swipe the year: the strips and months slide under the finger, the black frame stays put */
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function swipeYear(el) {
  let g = null, raf = 0, ate = 0;
  const move = (w, x) => { place(w, x); const a = Math.max(FIRST, Math.min(FIRST + COUNT - 1, Math.round(w + x))); say2(a, x); if (a !== cur) { cur = a; W = Math.round(w); bar(1); live(); liveHead(); } };
  const settle = row => {
    tip.hidden = true; home.style.visibility = ''; el.classList.remove('pan'); bar(); const R = $('.rows'), top = R.scrollTop < tuck + 50, was = new Map($$('.rw').map(b => [b.dataset.p, b.getBoundingClientRect().top])); yearList();
    const mine = row && $(`.rw[data-p="${row}"]`); setY(R, top ? off : !mine ? R.scrollTop : R.scrollTop + mine.getBoundingClientRect().top - was.get(row));
    if (calm()) return; const box = R.getBoundingClientRect(), seen = y => y > box.top - 60 && y < box.bottom;
    $$('.rw').forEach(b => { const y = b.getBoundingClientRect().top, o = was.get(b.dataset.p); if (o === undefined || Math.abs(o - y) < 2 || !seen(y)) return; b.animate(seen(o) ? [{ transform: `translateY(${o - y}px)` }, { transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  };
  el.addEventListener('pointerdown', e => { if (!e.isPrimary) return; ate = 0; const flying = raf; if (raf) { cancelAnimationFrame(raf); raf = 0; } g = { x: e.clientX, y: e.clientY, w: flying ? g2.w : W, f: flying ? g2.x : cur - W, on: 0, pts: [], row: e.target.closest('.rw')?.dataset.p }; if (flying) { g.on = 1; ate = 1; el.setPointerCapture(e.pointerId); } });
  let g2 = null;
  el.addEventListener('pointermove', e => {
    if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) return; g.on = 1; ate = 1; g.x = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add('pan'); return; }
    const slot = el.clientWidth / 24; g.pts.push([e.timeStamp, e.clientX]); g.pts = g.pts.filter(p => e.timeStamp - p[0] < 90);
    g.now = Math.max(FIRST - g.f, Math.min(FIRST + COUNT - 1 - g.f, g.w - (e.clientX - g.x) / slot)); move(g.now, g.f);
  });
  const up = () => {
    if (!g) return; const d = g; g = null; if (!d.on) return; setTimeout(() => { ate = 0; }, 350); const slot = el.clientWidth / 24, a = d.pts[0], z = d.pts[d.pts.length - 1], v = a && z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : 0, w0 = d.now ?? d.w;
    const to = Math.max(FIRST, Math.min(FIRST + COUNT - 1, Math.round(w0 + d.f - Math.max(-90, Math.min(90, v * 70)) / slot))), home = Math.floor(d.f / 2) * 2, w1 = to - to % 2 - home, x1 = to - w1, t0 = performance.now(), T = calm() ? 0 : 260;
    const step = t => { if (!el.isConnected) return; const k = T ? Math.min(1, Math.max(0, (t - t0) / T)) : 1, q = 1 - (1 - k) ** 3; g2 = { w: w0 + (w1 - w0) * q, x: d.f + (x1 - d.f) * q }; move(g2.w, g2.x); if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; cur = to; W = w1; settle(d.row); } }; raf = requestAnimationFrame(step);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('click', e => { if (ate) { e.stopPropagation(); e.preventDefault(); ate = 0; } }, true);
}

/* ---- the month bar ---- */
const ruler = $('#ruler'), tip = $('#tip'), home = $('#home');
home.onclick = () => { if (view === 'year') W = NOW - NOW % 2 - 2; goTo(NOW); toTop(); };
const place = (w, x) => { const c = $('#app').style; c.setProperty('--w', mod(w)); c.setProperty('--n', w - NOW); c.setProperty('--x', x / 24 * 100); };
function bar(still) {
  if (cur < W) W = cur - cur % 2; if (cur >= W + 24) W = cur - cur % 2 - 22;
  if (!ruler.firstChild) ruler.innerHTML = `<div class="cl2"><div class="tr">${[...Array(24)].map((_, j) => `<span style="background:${TINT[j % 12]}"><b>${MON[j % 12][0]}</b></span>`).join('')}</div><div class="fx2"><u></u></div></div><i></i>`;
  if (!still) place(W, cur - W); $$('#ruler span').forEach((e, j) => e.classList.toggle('on', j % 12 === mo(cur))); ruler.hidden = keyBox.hidden = view !== 'page' && view !== 'year'; jump.hidden = view !== 'today'; if (view === 'today') drawJump(); else barBox.hidden = false; home.hidden = ruler.hidden || cur === NOW; if (!ruler.hidden) drawKey(); else if (view !== 'today') topColor(view === 'seeds' ? '#FFD84D' : '#FF9FBA'); barBox.dataset.v = view; ruler.setAttribute('aria-valuemin', 0); ruler.setAttribute('aria-valuemax', COUNT - 1); ruler.setAttribute('aria-valuenow', cur - FIRST); ruler.setAttribute('aria-valuetext', label(cur));
  $$('#tabs [data-view]').forEach(b => b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
/* ---- the menu: views, filters and months. It lives above the top of whatever you're reading.
   Scroll up and it slides down over the page. Scroll down and it goes. On the year, the months stay, because they label the strips ---- */
const barBox = $('#bar');
let off = 0, tuck = 0, touching = 0, still = 0; /* off: how far it's slid away. tuck: all the way */
const lastY = new WeakMap(), setY = (e, y) => { e.scrollTop = y; lastY.set(e, e.scrollTop); };
const pane = () => view === 'today' || view === 'seeds' ? $('#t1') : view === 'page' ? $('#pages')?.children[cur - FIRST] : $(view === 'year' ? '.rows' : '#book');
const slide = (n, ease) => { off = n; barBox.classList.toggle('ease', !!ease); barBox.style.transform = `translateY(${-n}px)`; };
const sizeUp = () => { const h = barBox.offsetHeight, pin = view === 'year' ? ruler.offsetHeight + 3 : 0, c = $('#main').style; tuck = h - pin; c.setProperty('--bar', h + 'px'); c.setProperty('--tuck', tuck + 'px'); c.setProperty('--pin', pin + 'px'); };
const toTop = () => { const e = pane(); if (e) setY(e, off); };
const hideMenu = ease => { const e = pane(); slide(tuck, ease); if (e && e.scrollTop < tuck) setY(e, tuck); };
const showMenu = () => slide(0, 1);
$('#main').addEventListener('scroll', ev => {
  const e = ev.target; if (e !== pane()) return;
  const y = Math.max(0, Math.min(e.scrollHeight - e.clientHeight, e.scrollTop)), d = y - (lastY.get(e) ?? y); lastY.set(e, y);
  const to = Math.max(0, Math.min(tuck, y, off + d)); if (to !== off) slide(to); clearTimeout(still); still = setTimeout(rest, 130);
}, true);
/* never leave it half out */
function rest() {
  const e = pane(); if (touching || !e || off <= 0 || off >= tuck) return; const to = off < tuck * .6 ? 0 : tuck;
  if (e.scrollTop <= tuck) e.scrollTo({ top: to, behavior: calm() ? 'auto' : 'smooth' }); else slide(to, 1);
}
$('#main').addEventListener('touchstart', () => { touching = 1; barBox.classList.remove('ease'); }, { passive: true });
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (e.touches.length) return; touching = 0; clearTimeout(still); still = setTimeout(rest, 130); }, { passive: true });
barBox.addEventListener('focusin', e => { if (off && e.target.matches(':focus-visible')) showMenu(); });
/* the very first time, show where it lives and then tuck it away */
function peek() {
  if (box.get('pp-peek', 0)) return; box.set('pp-peek', 1); slide(0); toTop(); let left = 0; addEventListener('pointerdown', () => { left = 1; }, { once: true });
  setTimeout(() => { const e = pane(); if (left || !e || off || e.scrollTop) return; e.scrollTo({ top: tuck, behavior: calm() ? 'auto' : 'smooth' }); }, 1600);
}
document.fonts?.ready.then(() => { const away = off >= tuck; sizeUp(); if (away) hideMenu(); });

let drag = 0;
const say2 = (a, j) => { const w = ruler.clientWidth; tip.hidden = false; home.style.visibility = 'hidden'; tip.textContent = label(a); tip.style.left = Math.max(104, Math.min(w - 104, (j + .5) / 24 * w)) + 'px'; };
const hit = e => { const b = ruler.getBoundingClientRect(), j = Math.max(0, Math.min(23, Math.floor((e.clientX - b.left) / b.width * 24))), a = W + j; say2(a, j); if (a === cur || a >= FIRST + COUNT) return; cur = a; if (view === 'page') goTo(a); else { bar(); live(); liveHead(); } };
ruler.onpointerdown = e => { drag = 1; ruler.setPointerCapture(e.pointerId); if (view === 'page') $('#pages').style.scrollSnapType = 'none'; hit(e); };
ruler.onpointermove = e => drag && hit(e);
ruler.onpointerup = ruler.onpointercancel = () => { if (!drag) return; drag = 0; tip.hidden = true; home.style.visibility = ''; if (view === 'page') { const P = $('#pages'); P.style.scrollSnapType = ''; P.scrollLeft = (cur - FIRST) * P.clientWidth; } else { yearList(); toTop(); } };
ruler.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); goTo(cur + d); } };
$$('#tabs [data-view]').forEach(b => b.onclick = () => { if (b.dataset.view === view) { if (view === 'today') { setY(pane(), off); hideMenu(1); } else if (view === 'page') goTo(NOW); else if (view !== 'year') toTop(); else { only = null; cur = NOW; W = NOW - NOW % 2 - 2; bar(); yearView(); } return; } view = b.dataset.view; draw(); });

/* ---- find: the box sits by the thumb and the best match sits right above it ---- */
const found = $('#hits'), fq = $('#q');
function finding(on) { $('#find').hidden = found.hidden = !on; if (on) { topColor('#D9D5E3'); fq.value = q = ''; showHits(); fq.focus(); } else { fq.blur(); fit(); bar(); } }
function showHits() {
  const t = q.trim().toLowerCase(), L = PL.filter(p => !t || fits(p, t)).sort((a, b) => t ? fits(a, t) - fits(b, t) || byName(b, a) : byName(a, b)), was = cur; cur = NOW;
  const o = only; only = null; found.innerHTML = L.map(p => { const v = t && fits(p, t) === 1 && p.v.find(x => x[0].toLowerCase().includes(t)); const n = Math.min(...G.map(g => nextOf(p, g.k, NOW))), g = G.find(g => nextOf(p, g.k, NOW) === n); return `<button class="rw" data-p="${p.i}"><span><b>${esc(p.n)}</b><em>${v ? esc(v[0]) : status(p) || (n < 99 ? `${g.verb} ${cut(from(NOW + n))}` : '')}</em></span>${strip(p, 20)}</button>`; }).join('') || `<p class="none">No plant or variety called “${esc(q)}.”</p>`; only = o; cur = was;
  found.scrollTop = t ? found.scrollHeight : 0; $$('[data-p]', found).forEach(b => b.onclick = () => { finding(0); plant(+b.dataset.p); });
}
$('#look').onclick = () => finding(1); $('#done').onclick = () => finding(0); $('#find').onsubmit = e => { e.preventDefault(); const b = $('.rw:last-child', found); if (q.trim() && b) b.click(); else finding(0); };
fq.oninput = () => { q = fq.value; showHits(); };
/* when a phone's keyboard covers the bottom, shrink the app so the box stays above it */
const vv = window.visualViewport, fit = () => { const up = vv && !found.hidden && vv.height < innerHeight - 90; $('#app').style.height = up ? vv.height + 'px' : ''; if (up) { scrollTo(0, 0); if (q) found.scrollTop = found.scrollHeight; } };
if (vv) vv.addEventListener('resize', fit);

/* ---- frost and soil page ---- */
function wxSheet(a) {
  const i = mod(a), N = nights(), t = soilAt(NOW), src = soilFrom(NOW), L = [35, 40, 50, 60], when = new Date(wx?.at || 0), sea = E.season(), wet = E.rain(), plain = k => low(k, 0).replace(/ \d{4}$/, '');
  const names = d => PL.filter(p => SOIL[p.n] === d && show(p)).map(p => say(p)).filter((x, n, l) => l.indexOf(x) === n).join(', '), warm = d => { for (let k = 0; k < 24; k++) if (CLI.mean[k] >= d) return plain(k); };
  const deg = n => Math.abs(n) + '°', dayn = n => Math.abs(n) + (Math.abs(n) === 1 ? ' day' : ' days');
  const year = sea ? [sea.ahead !== undefined ? (Math.abs(sea.ahead) < 3 ? 'Spring is right on time.' : `Spring is running about ${dayn(sea.ahead)} ${sea.ahead > 0 ? 'early' : 'late'}.`) : '', Math.abs(sea.warm) < 2 ? 'The last two weeks were about normal.' : `The last two weeks ran ${deg(sea.warm)} ${sea.warm > 0 ? 'warmer' : 'colder'} than usual.`].filter(Boolean).join(' ') : '';
  const rainSay = wet ? `${wet.week} ${wet.week === 1 ? 'inch' : 'inches'} in the past week, ${wet.next || 'none'} on the way in the next three days.${i >= 6 && i <= 19 ? (wet.week + wet.next < .7 ? ' Beds want about an inch a week, so water deeply.' : wet.week >= 1 ? ' That’s enough. Skip the watering.' : '') : ''}` : '';
  let set = t;
  openSheet(`<h1>Frost and soil</h1>
  ${N.length ? `<h2>The next ${N.length} nights</h2>${N.map(x => `<div class="nt"><span>${esc(x.t.replace(' night', ''))}</span><i class="w${shade(x.lo)}" style="width:${Math.max(18, Math.min(100, (x.lo - 5) * 1.45))}%;${shade(x.lo) ? '' : 'background:#FFC02E'}">${x.lo}°</i></div>`).join('')}<p style="padding-top:8px;font-size:1.0625rem">Carrboro forecast from ${MON[when.getMonth()]} ${when.getDate()}. Dark blue means cover the beds.</p>` : `<p class="say">No fresh forecast right now, so these are the usual numbers for Chapel Hill.</p>`}
  ${phone ? `<div class="acts" style="padding-top:14px"><button id="ring" aria-pressed="${!!window.__plannerAlerts}">${window.__plannerAlerts ? 'Frost alerts are on' : 'Turn on frost alerts'}</button></div>` : ''}
  ${year || rainSay ? `<h2>This year so far</h2><ul>${year ? `<li>${esc(year)}</li>` : ''}${rainSay ? `<li>${esc(rainSay)}</li>` : ''}</ul>` : ''}
  <h2>What’s usual</h2><ul><li>Last freeze: <b>${doy(CLI.last)}</b>. 9 years in 10, it’s over by ${doy(CLI.last9)}.</li><li>First freeze: <b>${doy(CLI.first)}</b>. 9 years in 10, it holds off until ${doy(CLI.first9)}.</li><li>Low in ${plain(a)}: <b>${CLI.low[i]}°</b></li></ul>
  <h2>How warm is your soil?</h2><p>${src === 'your soil' ? `You measured ${dirt.t}° on ${MON[new Date(dirt.at).getMonth()]} ${new Date(dirt.at).getDate()}.` : src === 'soil now' ? `About ${t}° four inches down today, from the weather model. Your thermometer beats it.` : `Usually near ${t}° now. Take it at four inches and set it here.`}</p>
  <div class="st"><button id="dn" aria-label="Colder">−</button><output id="deg">${set}°</output><button id="up" aria-label="Warmer">+</button></div><button class="wide" id="keep">Save today’s reading</button>
  <h2>What will sprout at ${t}°</h2>${L.map(d => `<div class="ld ${t >= d ? '' : 'no'}"><b>${d}°</b><div><strong>${t >= d ? 'Warm enough' : `Wait. Usually ${warm(d)}.`}</strong>${esc(names(d))}</div></div>`).join('')}
  <details><summary><span>Where this comes from</span></summary><p>Usual lows and freeze dates are the Chapel Hill weather station, 1991 to 2020. The usual soil number is an estimate from normal air temperatures. Sprouting temperatures are the coldest each seed will manage. Warmer is faster.</p><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Forecast and soil: Open-Meteo</a><a href="https://extension.oregonstate.edu/catalog/soil-temperature-conditions-vegetable-seed-germination" target="_blank" rel="noopener noreferrer">Oregon State seed table</a><a href="https://ucanr.edu/node/166690" target="_blank" rel="noopener noreferrer">UC seed table</a><a href="https://econet.climate.ncsu.edu/stations/?id=chap" target="_blank" rel="noopener noreferrer">Live soil sensor, Horace Williams Airport</a></details>`, 'Frost and soil');
  const step = n => { set = Math.max(20, Math.min(110, set + n)); $('#deg').textContent = set + '°'; }; $('#dn').onclick = () => step(-1); $('#up').onclick = () => step(1);
  $('#keep').onclick = () => { dirt = { t: set, at: +clock() }; save(); wxSheet(a); };
  if ($('#ring')) $('#ring').onclick = () => tell({ do: 'alerts', on: !window.__plannerAlerts });
}

/* ---- plant pages, seeds, diary ---- */
const sheet = $('#sheet');
function openSheet(html, name, close = 'Close') { const top = sheet.classList.contains('on') && sheet.dataset.n === name ? $('.scroll', sheet).scrollTop : 0; sheet.dataset.n = name; sheet.setAttribute('aria-label', name); sheet.innerHTML = `<div class="scroll">${html}</div><button class="cl">${close}</button>`; $('.scroll', sheet).scrollTop = top; sheet.offsetHeight; sheet.classList.add('on'); $('.cl', sheet).onclick = shut; }
function shut() { sheet.classList.remove('on'); if (view === 'page') { const j = cur - FIRST; [j - 1, j, j + 1].forEach(k => drawPage(k, 1)); bar(); } else if (view === 'year') { bar(); yearList(); } else if (view === 'today' || view === 'seeds') posters.draw(); else VIEWS[view](); }
/* the best stretch inside each window, for the crops in best.js */
function bestSay(p) {
  const L = Object.entries(globalThis.Best?.TABLE[p.n] || {}).flatMap(([k, S]) => S.filter(e => e.from || e.to).map(e => [k, e])), day = s => { const [m, d] = s.split('-'); return `${MON[m - 1]} ${d}`; };
  return L.length ? `<h2>When it’s best</h2><ul>${L.map(([k, e]) => `<li>${GK[k].verb} ${day(e.from || e.open)} to ${day(e.to || e.close)}</li>`).join('')}</ul>` : '';
}
function plant(i) {
  const p = PL[i], h = mod(NOW), on = G.filter(g => p.on[g.k][h]), nx = G.map(g => [nextOf(p, g.k, NOW), g]).sort((a, b) => a[0] - b[0])[0];
  const ask = Math.min(cur, NOW), act = G.filter(g => p.on[g.k][mod(ask)] || (ask === NOW && p.on[g.k][mod(ask + 1)])), hist = log.filter(l => l.k.endsWith('|' + i)).sort((a, b) => b.s - a.s), star = runs(p.x.map(c => c.includes('*'))), d = !p.d ? '' : p.d === 'Perennial' ? (p.k === 'trees' ? '' : 'Comes back every year.') : /from/.test(p.d) ? p.d.replace(/([\d–]+) from/g, '$1 days from') + '.' : p.d + ' days to harvest.', art = ART[ARTOF[p.a]];
  sheet.style.setProperty('--tint', on.length ? on[0].hex : '#D9D5E3');
  const near = s => { let a = NOW - mod(NOW) + s; if (a + 1 < NOW) a += 24; return a; };
  const need = p.x.some(c => c.includes('s')) && SOIL[p.n], warm = need && CLI.mean.findIndex(t => t >= need);
  openSheet(`<div class="hd"><div><h1>${esc(p.n)}</h1><p class="fx">${p.sp ? (+p.sp.split('–')[0] >= 48 ? p.sp.split('–').map(x => x / 12).join('–') + ' feet' : esc(p.sp) + ' inches') + ' apart. ' : ''}${esc(d)}${p.y ? ' ' + esc(p.y) : ''}</p></div>${art ? `<svg viewBox="0 0 200 200" aria-hidden="true">${art}</svg>` : ''}</div>
  <div class="now">${on.length ? on.map(g => p.any && g.k === 'h' ? '<p>Pick it any time.</p>' : `<p>${g.k === 'g' ? 'Plant in the greenhouse' : g.verb} until ${to(endOf(p, g.k, NOW))}${g.k === 'h' && covered(p, NOW) ? coverTo(p) : ''}.</p>`).join('') : `<p>Nothing to do right now.</p>${nx[0] < 99 ? `<p>${nx[1].k === 'g' ? 'Plant in the greenhouse' : nx[1].verb} from ${from(NOW + nx[0])}.</p>` : ''}`}</div>
  ${need ? `<p style="padding-bottom:14px">${need <= 40 ? `Sprouts in soil as cold as ${need}°.` : `Seed needs ${need}° soil. That’s usually ${low(warm, 0).replace(/ \d{4}$/, '')}.`}</p>` : ''}${TEN.includes(p.n) ? '<p style="padding-bottom:14px">Frost kills it.</p>' : ''}
  <div class="mo"><div class="tr">${[...Array(24)].map((_, j) => `<span>${MON[j % 12][0]}</span>`).join('')}</div></div>${strip(p, 34)}
  <div class="sch">${G.filter(g => p.on[g.k].some(Boolean)).map(g => `<i class="g-${g.k}"></i><b>${g.verb}</b><span>${runs(g.k === 'h' ? p.x.map((c, z) => p.on.h[z] && !covered(p, z)) : p.on[g.k]).map(([a, n]) => n > 23 ? 'All year' : `<button data-at="${near(a)}">${cut(from(a))} to ${cut(to(a + n - 1))}</button>`).join('')}</span>`).join('')}${p.on.h.some((v, z) => v && covered(p, z)) ? `<i style="background:#FFE08F"></i><b>Under cover</b><span>${runs(p.x.map((c, z) => p.on.h[z] && covered(p, z))).map(([a, n]) => `<button data-at="${near(a)}">${cut(from(a))} to ${cut(to(a + n - 1))}</button>`).join('')}</span>` : ''}</div>
  ${bestSay(p)}
  ${star.length ? `<p style="padding-top:6px;font-size:1.0625rem">Needs extra care ${star.map(([a, n]) => `${from(a)} to ${to(a + n - 1)}`).join(' and ')}, usually because of heat.</p>` : ''}
  ${p.per ? `<h2>Already growing?</h2><div class="acts"><button data-own="1" aria-pressed="${planted(p)}">It’s in the ground</button><button data-own="0" aria-pressed="${!planted(p)}">Not yet</button></div>` : ''}
  ${act.length ? `<h2>${ask === NOW ? 'Did you do it?' : `Did you do it in ${low(ask)}?`}</h2><div class="acts">${act.map(g => `<button data-did="${g.k}" aria-pressed="${did(g.k + '|' + i, ask)}">${g.past}</button>`).join('')}</div>` : ''}
  ${hist.length ? `<h2>What we did</h2><ul>${hist.map(l => `<li>${GK[l.k.split('|')[0]].past}, ${low(l.s)}</li>`).join('')}</ul>` : ''}
  ${planted(p) ? '' : `<h2>${KIND[p.n] ? KIND[p.n][0].toUpperCase() + KIND[p.n].slice(1) : fromSeed(p) ? 'Seed' : 'Plants'}</h2><div class="acts"><button data-seed="${i}:have" aria-pressed="${seed[i] === 'have'}">Have ${KIND[p.n] || !fromSeed(p) ? 'them' : 'it'}</button><button data-seed="${i}:buy" aria-pressed="${seed[i] === 'buy'}">Need to buy</button></div>`}
  ${p.v.length ? `<h2>Varieties that do well</h2>${p.v.some(v => v[2]) ? '<p style="padding-bottom:6px;font-size:1.0625rem">A star means the state handbook lists it for North Carolina.</p>' : ''}<ul>${p.v.map(([a, b, st]) => `<li><b>${st ? '★ ' : ''}${esc(a)}</b>${b && b !== 'on the state list' ? `<br>${esc(b[0].toUpperCase() + b.slice(1))}` : ''}</li>`).join('')}</ul>` : ''}
  ${p.t.length ? `<h2>Growing tips</h2><ul class="tips">${p.t.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
  <details><summary><span>How sure are we?</span><span>${p.s ? p.s + ' out of 5' : ''}</span></summary>${p.chk ? `<p>Checked in December 2026 against ${p.chk === 1 ? 'one local guide' : (p.chk === 2 ? 'two' : 'three') + ' local guides'}, plus freeze dates and soil.</p>` : p.i < 77 ? '<p>Checked in December 2026 against freeze dates and soil. The local guides don’t cover this one.</p>' : ''}${p.w ? `<p>${esc(p.w)}</p>` : p.i < 77 ? '<p>These dates held up, so nothing changed.</p>' : ''}${p.o ? `<p>${esc(p.o)}</p>` : ''}${globalThis.Best?.TABLE[p.n] ? '<p>The best dates come from 17 years of weather here, plus the state extension guides. They’re about weather, not harvests.</p>' : ''}${p.e.map(e => `<a href="${esc(EV[e][1])}" target="_blank" rel="noopener noreferrer">${esc(EV[e][0])}</a>`).join('')}</details>`, p.n);
  $$('[data-own]', sheet).forEach(b => b.onclick = () => { grown[p.n] = b.dataset.own === '1'; if (grown[p.n]) delete seed[i]; setOn(p); save(); plant(i); });
  $$('[data-did]', sheet).forEach(b => b.onclick = () => { tick(b.dataset.did + '|' + i, GK[b.dataset.did].past, ask); plant(i); });
  $$('[data-seed]', sheet).forEach(b => b.onclick = () => { setSeed(b.dataset.seed); plant(i); });
  $$('[data-at]', sheet).forEach(b => b.onclick = () => { sheet.classList.remove('on'); const a = +b.dataset.at; cur = Math.max(FIRST, Math.min(FIRST + COUNT - 1, a)); if (view === 'page') { drawPage(cur - FIRST, 1); goTo(cur); } else if (view === 'year') { bar(); yearList(); } else { view = 'page'; draw(); } });
}
function diaryView() {
  const y = $('#book') ? $('#book').scrollTop : off, S = [...new Set(log.map(l => l.s))].sort((a, b) => b - a), Y = yr(NOW), n = log.filter(l => yr(l.s) === Y).length;
  const day = l => { const d = new Date(l.at), a = d.getFullYear() * 24 + d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0); return a === l.s ? MON[d.getMonth()] + ' ' + d.getDate() : ''; };
  v.innerHTML = `<div class="view"><div class="pg scroll" id="book"><div class="in"><div class="top" style="background:#FF9FBA"><span>${n === 1 ? 'Thing' : 'Things'} we did in ${Y}</span><b>${n}</b></div>
  <section><form class="add"><input type="text" id="own" maxlength="140" autocomplete="off" aria-label="Something you did today" placeholder="What did you do today?"><button>Add</button></form></section>
  ${S.map(a => `<section><h2 class="g-c" style="padding:0;display:block"><button data-at="${a}" style="width:100%;min-height:48px;padding:0 18px;display:flex;justify-content:space-between;align-items:center"><span>${label(a)}</span><span>${log.filter(l => l.s === a).length}</span></button></h2>${log.filter(l => l.s === a).sort((m, k) => k.at - m.at).map(l => `<div class="it" style="grid-template-columns:1fr auto"><div class="nm"><span>${esc(what(l))}</span>${day(l) ? `<small>${day(l)}</small>` : ''}</div><button class="rm" data-rm="${l.at}" aria-label="Remove ${esc(what(l))}">Remove</button></div>`).join('')}</section>`).join('') || '<section><p class="say">Nothing yet. Tick anything off and it lands here with the date.</p></section>'}
  <section><h2 class="g-c"><span>Keep it safe</span></h2><p class="say" style="font-size:1.0625rem">${phone ? 'Saved on this iPhone, and in its backups.' : 'Kept in this browser on this device, so save a copy now and then.'}</p><div class="acts" style="padding-bottom:12px"><button id="out">Save a copy</button><button id="in">Bring one back</button></div><div id="bk"></div></section></div></div></div>`;
  setY($('#book'), y); $('.add').onsubmit = e => { e.preventDefault(); const t = $('#own').value.trim(); if (t) { log.push({ k: 'own' + Date.now(), t, s: NOW, at: +clock() }); tell({ do: 'tap' }); save(); diaryView(); } };
  $$('[data-rm]').forEach(b => b.onclick = () => { log = log.filter(l => l.at !== +b.dataset.rm); save(); diaryView(); });
  $$('#book [data-at]').forEach(b => b.onclick = () => { cur = Math.max(FIRST, +b.dataset.at); view = 'page'; draw(); });
  $('#out').onclick = saveCopy; $('#in').onclick = () => bringBack();
}
/* ---- backup: one small text file with the diary, seeds, plants in the ground and soil reading ---- */
const copyText = () => JSON.stringify({ app: 'Piedmont Planner', made: iso(clock()), plants: PL.length, data: { 'pp-log': log, 'pp-seed': seed, 'pp-grown': grown, 'pp-soil': dirt, 'pp-flowers': flowers } });
async function saveCopy() {
  const t = copyText(), name = `Piedmont Planner ${iso(clock())}.json`;
  if (phone) return tell({ do: 'share', name, text: t });
  const B = $('#bk'); B.innerHTML = '<p class="say" style="font-size:1.0625rem"></p>'; const say3 = x => { $('p', B).textContent = x; };
  try { await navigator.clipboard.writeText(t); say3('Copied. Paste it somewhere safe, like a note to yourself.'); } catch { B.innerHTML = `<p class="say" style="font-size:1.0625rem">Copy all of this and keep it somewhere safe.</p><textarea readonly rows="5" aria-label="Your garden data" class="tx">${esc(t)}</textarea>`; $('textarea', B).select(); }
}
function bringBack(given) {
  const B = $('#bk'); if (!B) return;
  if (given === undefined) {
    B.innerHTML = `<p class="say" style="font-size:1.0625rem">${phone ? 'Pick the file, or paste your copy here.' : 'Paste your copy here.'} It replaces what’s in the app now.</p>${phone ? '<div class="acts" style="padding-bottom:12px"><button id="pick">Pick a file</button></div>' : ''}<textarea rows="4" aria-label="Paste your copy" class="tx" id="paste"></textarea><button class="wide" id="use">Use this copy</button>`;
    $('#use').onclick = () => bringBack($('#paste').value); if (phone) $('#pick').onclick = () => tell({ do: 'pick' }); $('#use').scrollIntoView({ block: 'end' }); return;
  }
  const no = x => { let p = $('.no', B); if (!p) { p = document.createElement('p'); p.className = 'say no'; B.append(p); } p.textContent = x; };
  let j; try { j = JSON.parse(given); } catch { return no('That isn’t a Piedmont Planner copy. Nothing changed.'); }
  const d = j && j.app === 'Piedmont Planner' && j.data; if (!d || !Array.isArray(d['pp-log'])) return no('That isn’t a Piedmont Planner copy. Nothing changed.');
  /* keep only entries this version understands, so a bad file can't break the diary */
  log = d['pp-log'].filter(l => l && typeof l.k === 'string' && Number.isInteger(l.s) && Number.isFinite(l.at) && (!GK[l.k.split('|')[0]] || PL[+l.k.split('|')[1]])).map(l => ({ ...l, t: String(l.t ?? '') }));
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  seed = Object.fromEntries(Object.entries(obj(d['pp-seed'])).filter(([k, v]) => PL[k] && (v === 'have' || v === 'buy'))); grown = Object.fromEntries(Object.entries(obj(d['pp-grown'])).filter(([k, v]) => typeof v === 'boolean'));
  dirt = d['pp-soil'] && Number.isFinite(d['pp-soil'].t) && Number.isFinite(d['pp-soil'].at) ? { t: d['pp-soil'].t, at: d['pp-soil'].at } : null; flowers = d['pp-flowers'] !== false;
  PL.forEach(setOn); save(); diaryView(); $('#bk').innerHTML = `<p class="say" style="font-size:1.0625rem">Done. ${log.length} ${log.length === 1 ? 'thing' : 'things'} in the diary.</p>`;
}
const VIEWS = { today: () => posters.show('home'), page: () => pageView(), year: () => yearView(), seeds: () => posters.show('order'), diary: () => diaryView() };
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (sheet.classList.contains('on')) shut(); else if (!found.hidden) finding(0); else if (view === 'today' || view === 'seeds') posters.back(); });
function draw() { v.innerHTML = ''; bar(); sizeUp(); off = tuck; VIEWS[view](); hideMenu(1); }
draw(); peek();

/* ---- weather: from the iPhone app, or straight from Open-Meteo, or from a copy saved for this page ---- */
function setWeather(x) { if (!x || !Array.isArray(x.days) || !Number.isFinite(x.at) || x.at <= (wx?.at || 0)) return; wx = x; if (!phone) box.set('pp-wx', x); if (sheet.classList.contains('on')) { if (sheet.dataset.n === 'Frost and soil') wxSheet(NOW); return; } if (view === 'page') drawPage(NOW - FIRST, 1); else if (view === 'today') { posters.weather(); drawJump(); } }
const old = () => +clock() - (wx?.at || 0) > 3 * 36e5;
async function getWeather() {
  if (phone) return tell({ do: 'weather' });
  if (window.claude?.use) { try { const db = await window.claude.use('db'); db?.doc('weather/carrboro').onSnapshot(s => { const d = s.exists && s.data(); if (d) setWeather(d); }, () => {}); } catch {} return; }
  if (!old() || !/^https?:$/.test(location.protocol)) return;
  try { const r = await fetch(Planner.weatherURL()); if (r.ok) setWeather(Planner.fromOpenMeteo(await r.json(), clock())); } catch {}
}
getWeather();
/* the iPhone app calls these */
window.plannerApp = {
  weather: x => setWeather(x),
  alerts: on => { window.__plannerAlerts = !!on; if (sheet.classList.contains('on') && sheet.dataset.n === 'Frost and soil') wxSheet(NOW); },
  restore: t => { view = 'diary'; draw(); bringBack(t); },
  text: x => { textSize(x); sizeUp(); hideMenu(); dispatchEvent(new Event('resize')); },
  show: v => { if (VIEWS[v]) { if (sheet.classList.contains('on')) sheet.classList.remove('on'); view = v; cur = NOW; draw(); } }
};
/* left open overnight, start fresh on the new day. Otherwise just look for newer weather */
const born = iso(clock());
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (iso(clock()) !== born && !window.claude) location.reload(); else if (old()) getWeather(); });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; sizeUp(); hideMenu(); if (view === 'page') { const P = $('#pages'); P.scrollLeft = (cur - FIRST) * P.clientWidth; } } });
}
