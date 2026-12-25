/* The start screen: everything you could do today in big type. Pick a few, check your seeds, then go through them one at a time.
   today.js decides what's here. This only draws it and passes on what you tap.

   Posters(v, T, on) where v is the page, T is Today(...) and on holds what the app does with a tap:
     picks(), setPicks(x), seed(i), setSeed(i, 'have'|'buy'|null), write(entry), erase(entry), buzz(), plant(i), frost(), view(name), step(name) */
function Posters(v, T, on) {
  'use strict';
  const $ = (s, r = v) => r.querySelector(s), $$ = (s, r = v) => [...r.querySelectorAll(s)], calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), k = c => `style="--k:${c}"`, { NAME, COLOR, WHERE, NOW } = T;
  const art = p => `<svg viewBox="-12 -12 224 224" aria-hidden="true"><g class="ol">${p}</g>${p}</svg>`, pic = x => art(x.p ? PIC(x.p) : CHOREPIC(x.name)), ic = x => `<i class="ic1">${typeof x === 'string' ? art(x) : pic(x)}</i>`;
  const live = document.getElementById('live'), say = t => { live.textContent = ''; live.textContent = t; };
  let step = 'home', cur = null, ask = null, from9 = ['home', null], all = null, far = 0, order = null, seen = 0;

  /* ---- picks ---- */
  const has = id => !!on.picks()[id], done = id => T.isDone(id), picked = () => T.KINDS.flatMap(q => Object.keys(on.picks()).map(id => T.X[id]).filter(x => x?.k === q));
  const seeds = () => picked().filter(T.seedy), need = x => T.seedy(x) && on.seed(x.i) === 'buy' && !done(x.id), jobs = () => picked().filter(x => !need(x)), left = () => jobs().filter(x => !done(x.id));
  const setPick = (id, w) => { const P = { ...on.picks() }; if (w) P[id] = w; else delete P[id]; on.setPicks(P); };

  /* until it knows a few of your plants, coming up shows them all */
  const every = () => all ?? T.known() < 6;

  /* ---- pieces ---- */
  const mon = t => t.replace(/\b(January|February|March|April|June|July|August|September|October|November|December)\b/g, m => m.slice(0, 3)).replace(/^(Until \w+ \d+)\.$/, '$1');
  /* a label like Best now or Early, then the rest of the reason */
  const bare = t => t.replace(/\.$/, ''), rest = x => x.tag && x.why.startsWith(x.tag) ? x.why.slice(x.tag.length).trim() : x.why;
  const lab = x => x.held ? x.stage === 'early' && x.held !== 'blind' ? bare(x.tag.replace('Early. ', '')) : '' : bare(x.tag || '');
  const brief = x => x.held ? mon(bare(x.why.replace(/^Started [^.]*\. /, '').replace(/ (Look again|Check tonight).*$/, '').replace(/(°)\. .* wants? (\d+°)\.$/, '$1, needs $2'))) : x.gone ? `${x.gone.days} ${x.gone.days === 1 ? 'day' : 'days'} late` : x.again ? 'Sow more' : x.tag ? mon(bare(x.tag)) : mon(!x.p ? x.why.length > 34 ? x.why.replace(/^(.*?\.) .*$/, '$1') : x.why : x.last ? x.k === 'h' ? 'Last two weeks' : /then again/.test(x.why) ? x.why.replace(/, then.*/, '.') : 'Last chance' : x.until !== undefined && !x.ready && !x.already && !x.wait ? `Until ${T.date(T.start(x.until + 1) - 864e5)}.` : x.why);
  const at = (x, o) => o ? `data-a="${o.a}" data-v="${esc(o.v ?? x.i)}"${o.on === undefined ? '' : ` aria-pressed="${o.on}"`}${o.say ? ` aria-label="${esc(o.say)}"` : ''}` : `data-a="pick" data-v="${esc(x.id)}" aria-pressed="${has(x.id)}" aria-label="${esc(x.name + (x.why ? '. ' + x.why : ''))}"`, lit = (x, o) => (o ? o.on : has(x.id)) ? ' on' : '';
  const hero = (x, o) => `<button class="hero${lit(x, o)}" ${at(x, o)} data-fit="${!x.p && x.k === 'c' ? '5.25 2.5 3' : x.name.includes(' ') ? '7 3 2' : '10 3 1'}"><span class="bg fz">${esc(x.name)}</span>${lab(x) ? `<b class="tg">${esc(lab(x))}</b>` : ''}<span class="wy">${ic(x)}<span>${esc((x.held ? x.why : rest(x)) || (x.stage === 'early' ? 'You can, but there’s no rush.' : x.until !== undefined ? `Until ${T.date(T.start(x.until + 1) - 864e5)}.` : ''))}</span></span></button>`;
  const line = (x, o) => `<button class="ln1${x.p ? x.name.length > 6 ? x.name.length > 12 ? ' sm9 lo9' : ' sm9' : '' : ' lg'}${lit(x, o)}" ${at(x, o)}><span class="bg">${esc(x.name)}</span><small><span${brief(x).length < 14 ? ' class="nw"' : ''}>${esc(brief(x))}</span>${ic(x)}</small></button>`;
  const flow = (L, o = () => null, big = 0) => `<div class="fw">${L.map((x, i) => { const q = o(x); return `<button class="${i < big ? 'm' : ''}${lit(x, q)}" ${at(x, q)}><span>${ic(x)}<span class="${i < big ? 'bg' : ''}">${esc(x.name)}${x.already && !q ? '<em>, growing</em>' : !x.held && (x.stage === 'early' || x.stage === 'late') ? `<em>, ${x.stage}</em>` : ''}</span></span></button>`; }).join('')}</div>`;
  const open = x => ({ a: x.p ? 'about' : 'none', v: x.p ? x.i : '' }), names = L => `<div class="fw">${L.map(x => x.p ? `<button ${at(x, open(x))}><span>${ic(x)}<span>${esc(x.name)}</span></span></button>` : `<span><span>${ic(x)}<span>${esc(x.name)}</span></span></span>`).join('')}</div>`;
  const bar = (mini, inner) => `<div class="bar">${mini}${inner}</div>`, mini = L => `<span class="mini" aria-hidden="true">${L.slice(-7).map(pic).join('')}</span>`;
  const steps = at => { const n = seeds().filter(x => !done(x.id)).length, m = left().length; return `<nav class="steps" aria-label="Steps">${[['home', 'Pick'], ['seeds', n ? `Seeds, ${n}` : 'Seeds'], ['plant', m ? `Do, ${m}` : 'Do']].map(([to, t]) => `<button data-a="go" data-v="${to}"${to === at ? ' aria-current="step"' : ''}>${t}</button>`).join('')}</nav>`; };
  const head = (t, c, to = 'home') => `<header class="hd9" ${k(c)}><button class="bk9" data-a="go" data-v="${to}" aria-label="Back">‹</button><h1 tabindex="-1">${esc(t)}</h1></header>`;
  const wrap = (top, body, foot = '') => `<div class="col">${top}<div class="sc" data-keep="m">${body}</div>${foot}</div>`;

  function poster(q) {
    const L0 = T.list[q], D = L0.filter(x => done(x.id)), rest = L0.find(x => x.score === -100), L = L0.filter(x => !done(x.id) && x !== rest), soon = x => x.already ? 3 : x.wait ? 2 : (x.stage === 'early' && !x.ready) || x.worse ? 1 : 0, A = [0, 1, 2, 3].flatMap(n => L.filter(x => soon(x) === n)), [a, b, c, ...r] = A;
    const any = q === 'h' ? anytime() : '', gone = q === 's' ? T.list.gone.map(x => line(x, now9(x))).join('') : '';
    return `<section class="po" id="p-${q}" ${k(COLOR[q])}><h2><i>${art(DO[q])}</i>${NAME[q]}<span>${A.length || ''}</span></h2>${a ? hero(a) : '<p class="no">That’s all of them.</p>'}${[b, c].filter(Boolean).map(x => line(x)).join('')}${r.length ? flow(r, undefined, q === 'c' ? 0 : Math.min(4, r.filter(x => !x.already).length)) : ''}${gone ? `<div class="gn9">${gone}</div>` : ''}${any}${rest ? `<p class="ln1 lg rest"><span class="bg">Rest</span><small><span>${esc(rest.why)}</span>${ic(rest)}</small></p>` : ''}${D.length ? `<div class="fw did">${D.map(x => `<button data-a="cur" data-v="${esc(x.id)}" aria-label="${esc(x.job)}, done"><span><i class="tk"></i><span>${esc(x.name)}</span></span></button>`).join('')}</div>` : ''}</section>`;
  }
  /* what's allowed but shouldn't go in yet. Tapping one says why, and lets you do it anyway. They're all still in their own lists too */
  const now9 = x => ({ a: 'when', v: x.id, on: has(x.id), say: `${x.name}. ${x.why}` });
  function notyet() {
    const L = T.list.held.filter(x => !done(x.id)), [a, ...m] = L; if (!a) return '';
    return `<section class="po nb9" id="p-n" style="--k:#FFD84D"><h2>Not yet<span>${L.length}</span></h2>${hero(a, now9(a))}${m.slice(0, 3).map(x => line(x, now9(x))).join('')}${m.length > 3 ? flow(m.slice(3), now9) : ''}</section>`;
  }
  /* it goes first when a cold night is the reason and it's about something you'd likely be planting */
  const lead = () => { const a = T.list.held.find(x => !done(x.id)); return !!a && (a.held === 'frost' || a.held === 'blind'); };
  const anytime = () => { const n = on.anytime(); return n ? `<p class="no">Pick any time: ${esc(n)}.</p>` : ''; };
  const homeBar = () => { const P = picked().filter(x => !done(x.id)); return P.length ? bar(mini(P), `<button data-a="go" data-v="${seeds().some(x => !done(x.id)) ? 'seeds' : 'plant'}" aria-label="Next, ${P.length} picked">Next, ${P.length} ›</button>`) : ''; };

  /* ---- screens ---- */
  const S = {
    home() {
      const W = T.weather(), buy = T.toBuy(), B = buy.flatMap(q => q.items), nx = [1, 2, 3, 4].map(j => NOW + j).find(a => T.ahead(a, every()).some(q => q.k !== 'c')), M = nx ? T.ahead(nx, every()).filter(q => q.k !== 'c').flatMap(q => q.items).filter((x, n, L) => L.findIndex(y => y.i === x.i) === n) : [], link = (a, w) => () => ({ a, v: w });
      order ||= T.list.order; const K = order.filter(q => T.list[q].length), P = K.map(poster), ny = notyet(); P.splice(lead() ? 0 : 1, 0, ny);
      return `<div class="col"><div class="sc" id="t1" data-keep="h"><div class="in"><header class="hd1 w${W.level}" data-fit="5.5 3 1"><h1 class="bg fz" tabindex="-1">${esc(T.title())}</h1><button class="wl" data-a="frost"><span><b>${esc(W.head || W.say)}</b> ${W.live || W.head ? esc(W.head ? W.tail : W.more) + ' ' : ''}${W.soilFrom === 'usual soil' ? 'Soil’s usually' : 'Soil'} ${W.soil}°.</span><span aria-hidden="true">›</span></button>${W.old ? `<p class="old">${esc(W.old)}${W.live ? '' : '. Going by the calendar'}</p>` : ''}</header>${P.join('')}
      <section class="po" id="p-o" ${k(COLOR.o)}><h2><i>${art(DO.order)}</i>Order seeds<span>${B.length || ''}</span></h2>${B.length ? hero({ ...B[0], why: buy[0].a === NOW ? 'You could plant them now.' : T.orderBy(B[0].p) ? `Order by ${T.orderBy(B[0].p)}.` : `You’d plant them from ${on.from(buy[0].a)}.` }, { a: 'view', v: 'seeds' }) + (B.length > 1 ? flow(B.slice(1), link('view', 'seeds'), 3) : '') : '<p class="no">Nothing on your list.</p>'}<button class="mo" data-a="view" data-v="seeds">See what you’ll need, and when<span aria-hidden="true">›</span></button></section>
      <section class="po" id="p-a" ${k(COLOR.a)}><h2><i>${art(DO.ahead)}</i>Coming up</h2>${nx ? `<button class="hero nb" data-a="go" data-v="ahead" data-fit="7 3 1"><span class="bg fz">${on.from(nx)}</span></button>${flow(M.slice(0, 12), link('go', 'ahead'), 3)}` : ''}<button class="mo" data-a="go" data-v="ahead">See the next few months<span aria-hidden="true">›</span></button></section></div></div><div id="pb">${homeBar()}</div></div>`;
    },
    seeds() {
      const L = seeds().filter(x => !done(x.id)), n = left().length;
      return wrap(steps('seeds'), L.length ? '<h1 class="say9" tabindex="-1">Dig through your seeds. What have you got?</h1>' + L.map(x => { const s = on.seed(x.i); return `<div class="sd1" ${k(COLOR[x.k])} role="group" aria-label="${esc(x.name)}"><div>${ic(x)}<span class="bg">${esc(x.name)}</span></div><button data-a="got" data-v="${x.i}" aria-pressed="${s === 'have'}">Got it</button><button data-a="want" data-v="${x.i}" aria-pressed="${s === 'buy'}">Need it</button></div>`; }).join('') : '<h1 class="em9" tabindex="-1">No seeds to find. Nice.</h1>', n ? bar(mini(left()), `<button data-a="go" data-v="plant">Next, ${n} ›</button>`) : '');
    },
    plant() {
      let L = jobs(); if (cur && cur !== 'end' && T.X[cur] && !L.some(x => x.id === cur)) L = [T.X[cur], ...L];
      if (!L.length) return wrap(steps('plant'), '<h1 class="em9" tabindex="-1">Pick something first.</h1>');
      if (cur !== 'end' && !L.some(x => x.id === cur)) cur = (L.find(x => !done(x.id)) || { id: 'end' }).id; if (cur === 'end' && L.some(x => !done(x.id))) cur = L.find(x => !done(x.id)).id;
      const strip = `<div class="strip hs" data-keep="st" role="group" aria-label="Your picks">${L.map(x => `<button class="${done(x.id) ? 'dn9' : ''}" ${k(COLOR[T.did(x.id) || x.k])} data-a="cur" data-v="${esc(x.id)}"${cur === x.id ? ' aria-current="true"' : ''} aria-label="${esc(x.job)}${done(x.id) ? ', done' : ''}">${pic(x)}</button>`).join('')}</div>`;
      if (cur === 'end') {
        const by = new Map(); for (const x of L) { const l = T.entry(x.id), o = l && T.did(x.id) === 'si' && x.p && T.outAt(x.p, l.at); if (o) { const t = T.date(o); (by.get(t) || by.set(t, { o, X: [] }).get(t)).X.push(x); } }
        return `<div class="col">${steps('plant')}${strip}<div class="sc" data-keep="e"><header class="hd1" data-fit="8 4 1"><h1 class="bg fz" tabindex="-1">All done</h1><p>It’s in the diary. Put the phone away.</p></header>${by.size ? '<h2 class="part">These go outside</h2>' + [...by].sort((a, b) => a[1].o - b[1].o).map(([t, { X }]) => `<div class="when" data-fit="5.5 3 1"><span class="bg fz">${t}</span>${names(X)}</div>`).join('') : ''}<h2 class="part">What you did</h2>${L.map(x => `<div class="wy1" ${k(COLOR[T.did(x.id) || x.k])}><div class="ln1"><span class="bg">${esc(x.name)}</span><small><span>${esc(T.outcome(x.id))}</span>${ic(x)}</small></div></div>`).join('')}</div><button class="go1" data-a="close">Close</button></div>`;
      }
      const x = T.X[cur], dn = done(x.id), next = L.find(y => !done(y.id) && y.id !== x.id), sow = x.k === 's' || x.k === 'g';
      const foot = dn ? bar(`<p><b>Done</b>${esc(T.outcome(x.id))}</p>`, `<button class="ud" data-a="undo" data-v="${esc(x.id)}">Undo</button><button data-a="cur" data-v="${next ? esc(next.id) : 'end'}">${next ? 'Next ›' : 'Finish ›'}</button>`) : sow ? `<div class="wr"><p id="wq">Planted? Tap where.</p>${['s', 'g', 'si'].map(p => `<button data-a="done" data-v="${esc(x.id)}/${p}" ${k(COLOR[p])} aria-describedby="wq">${WHERE[p]}</button>`).join('')}</div>` : `<button class="go1" data-a="done" data-v="${esc(x.id)}">${{ si: 'They’re in the tray', t: 'They’re in the ground', h: 'Picked', c: 'Did it' }[x.k]}</button>`;
      return `<div class="col">${steps('plant')}${strip}<div class="sc hue" ${k(COLOR[x.k])} data-keep="p${esc(x.id)}"><header class="pt1" data-fit="${!x.p ? '6 2.75 3' : x.name.includes(' ') ? '6 3 2' : '8.5 3 1'}"><p>${ic(x)}${NAME[x.k]}</p><h1 class="bg fz" tabindex="-1">${esc(x.name)}</h1></header>${how(x)}${x.timed && !dn ? `<button class="mo" data-a="when" data-v="${esc(x.id)}">Is now a good time?<span aria-hidden="true">›</span></button>` : ''}${x.p ? `<button class="mo" data-a="about" data-v="${x.i}">Dates, varieties and sources<span aria-hidden="true">›</span></button>` : ''}${dn || !has(x.id) ? '' : `<button class="nt" data-a="skip" data-v="${esc(x.id)}">Not today</button>`}</div>${foot}</div>`;
    },
    /* can I, should I, what if I wait, and what would change it */
    when() {
      const x = T.X[ask], w = x && T.timing(ask); if (!w) { step = 'home'; return S.home(); }
      const me = Math.max(0, w.strip.findIndex(s => s.on)), wide = s => Math.max(1, Math.sqrt((s.days || 1) / 12)), W = w.strip.map(s => wide(s)), sum = W.reduce((a, b) => a + b, 0), here = w.strip.length ? (W.slice(0, me).reduce((a, b) => a + b, 0) + W[me] * w.strip[me].part) / sum : 0;
      return `<div class="col" ${k(COLOR[x.k])}><header class="hd9"><button class="bk9" data-a="unask" aria-label="Back">‹</button><p class="tl9">${ic(x)}${NAME[x.k]}</p></header><div class="sc hue" data-keep="w"><header class="pt1" data-fit="${x.name.includes(' ') ? '6 3 2' : '8.5 3 1'}"><h1 class="bg fz" tabindex="-1">${esc(x.name)}</h1></header>
      <div class="vd9" data-fit="6 3 1"><span class="bg fz">${esc(w.word)}</span><p>${esc(w.say)}</p></div>
      ${w.strip.length > 1 ? `<div class="sea9"><b class="me9" style="--x:${here.toFixed(3)}" aria-hidden="true">Today</b><ol>${w.strip.map((s, n) => `<li class="${s.t === 'Best' ? 'be9' : 'la9'}" style="--w:${W[n].toFixed(2)}"${s.on ? ' aria-current="date"' : ''}><b>${s.t}</b><span class="vh">${s.from} to ${s.to}${s.on ? ', today' : ''}</span><small aria-hidden="true">${n === w.strip.length - 1 && s.t !== 'Best' ? 'To ' + s.to : s.t === 'Early' ? s.from : `${s.from} to ${s.to}`}</small></li>`).join('')}</ol></div>` : ''}
      ${w.facts.length ? `<div class="fx9 an9">${w.facts.map(([a, b]) => `<p><b>${esc(a)}</b>${esc(b)}</p>`).join('')}</div>` : ''}${w.rows.map(([a, b]) => `<div class="st9"><span class="bg">${esc(a)}</span><p>${esc(b)}</p></div>`).join('')}
      ${w.change.length ? `<div class="gk"><h2>What would change this?</h2>${w.change.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}<button class="mo" data-a="about" data-v="${x.i}">Dates, varieties and sources<span aria-hidden="true">›</span></button></div>${x.gone ? '' : `<button class="go1" data-a="anyway" data-v="${esc(x.id)}" aria-pressed="${has(x.id)}">${has(x.id) ? 'Take it off my list' : w.now ? 'Add it to my list' : esc(w.do) + ' anyway'}</button>`}</div>`;
    },
    /* what you'll need, by when you'd plant it. Tap what you're out of */
    order() {
      const G = T.seeds(), near = far ? G : G.filter(g => g.a < NOW + 10), more = G.length - near.length, n = G.flatMap(g => g.items).filter(x => on.seed(x.i) === 'buy').length;
      return `<div class="col"><div class="sc" id="t1" data-keep="o"><div class="in"><header class="hd1" data-fit="6 3 1"><h1 class="bg fz" tabindex="-1">Order seeds</h1><p>Tap what you’re out of. The date is when you’d plant it.</p></header>${near.map(g => `<h2 class="dt1">${g.a === NOW ? 'Now' : on.from(g.a)}</h2><div class="or">${flow(g.items.map(x => ({ ...x, name: on.buyName(x.p) })), x => ({ a: 'want', v: x.i, on: on.seed(x.i) === 'buy' }))}</div>`).join('')}${more ? '<button class="mo" data-a="far">Show the rest of the year<span aria-hidden="true">›</span></button>' : ''}</div></div>${n ? bar(`<p>${n} on your list</p>`, '<button data-a="go" data-v="list">Order list ›</button>') : ''}</div>`;
    },
    list() {
      const L = T.toBuy(); return wrap(head('Order list', COLOR.o, 'order'), L.length ? L.map(g => `<h2 class="dt1">${g.a === NOW ? 'Now' : `By ${on.from(g.a)}`}</h2>${g.items.map(x => `<div class="sd1 one" ${k(COLOR.o)}><button class="nm9" data-a="about" data-v="${x.i}">${ic(x)}<span><span class="bg">${esc(on.buyName(x.p))}</span>${T.orderBy(x.p) ? `<small><b>Order by ${T.orderBy(x.p)}</b></small>` : ''}${x.p.v.length ? `<small>${esc(x.p.v.slice(0, 3).map(v => v[0]).join(', '))}</small>` : ''}</span></button><button data-a="have" data-v="${x.i}" aria-label="Got ${esc(x.name)}">Got it</button></div>`).join('')}`).join('') : '<p class="em9">Nothing to order.</p>', L.length ? '<button class="go1" data-a="copy">Copy the list</button>' : '');
    },
    ahead() {
      const known = T.known();
      return wrap(head('Coming up', COLOR.a), Array.from({ length: 9 }, (_, i) => NOW + i).map(a => { const R = T.ahead(a, every()); return `<h2 class="dt1">${a === NOW ? 'Now' : on.from(a)}</h2>${R.length ? R.map(q => `<div class="wy1" ${k(COLOR[q.k])}><h3>${ic(DO[q.k])}${NAME[q.k]}</h3>${names(q.items)}</div>`).join('') : '<p class="no">Nothing new.</p>'}`; }).join('') + (known ? `<button class="mo" data-a="flip">${every() ? 'Only what you grow' : 'Show every plant'}<span aria-hidden="true">›</span></button>` : ''));
    }
  };
  /* how to do it: a drawing, the numbers, the steps, and what's worth knowing */
  function how(x) {
    if (!x.p) return `<div class="ho"><p class="wy2">${esc(x.why || 'You know what to do.')}</p></div>`; const h = HOWTO(x.p, x.k), note = x.wait || x.stage === 'early' || x.stage === 'late' ? x.tag && !x.wait ? x.tag : x.why : '';
    return `<div class="ho">${note ? `<p class="wy2 wt">${esc(note)}</p>` : ''}${h.scene ? `<div class="sn${x.k === 'si' ? ' ins' : ''}">${h.scene}</div>` : ''}${h.facts.length ? `<div class="fx9">${h.facts.map(([a, b]) => `<p><b>${esc(a)}</b>${esc(b)}</p>`).join('')}</div>` : ''}${h.steps.length ? `<ol>${h.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : x.k === 'h' && !h.tips.length ? `<p class="wy2">${esc(x.why)}</p>` : ''}${h.tips.length ? `<div class="gk"><h2>Good to know</h2>${h.tips.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}</div>`;
  }

  /* ---- names grow until they fill the poster ---- */
  const fit = () => $$('.ps [data-fit]').forEach(e => { const [a, b, rows] = e.dataset.fit.split(' ').map(Number), t = $('.fz', e); if (!t || !t.clientWidth) return; let f = a; e.style.setProperty('--f', f + 'rem'); const c = getComputedStyle(t), pad = () => parseFloat(c.paddingTop) + parseFloat(c.paddingBottom), bad = () => t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().height - pad() > parseFloat(c.lineHeight) * rows + 6; while (f > b && bad()) e.style.setProperty('--f', (f -= .25) + 'rem'); });
  document.fonts?.load('900 40px "Big Shoulders Display"').then(() => $('.ps') && fit(), () => {}); document.fonts?.ready.then(() => $('.ps') && fit());

  /* ---- drawing. Where you were reading and what you had hold of both stay put ---- */
  function draw(fresh) {
    const keep = Object.fromEntries($$('.ps [data-keep]').map(e => [e.dataset.keep, [e.scrollTop, e.scrollLeft]])), f = document.activeElement, mark = v.contains(f) && f.dataset.a ? [f.dataset.a, f.dataset.v ?? ''] : null;
    T.build(); v.innerHTML = `<div class="view ps">${S[step]()}</div>`; on.step(step); fit();
    for (const e of $$('.ps [data-keep]')) { const s = keep[e.dataset.keep] ?? (e.dataset.keep === 'h' ? [seen, 0] : null); if (s && (!fresh || e.dataset.keep === 'h' || e.dataset.keep === 'st')) { e.scrollTop = s[0]; e.scrollLeft = s[1]; } }
    const c = $('.strip [aria-current]'), s = $('.strip'); if (c && (c.offsetLeft < s.scrollLeft || c.offsetLeft + 60 > s.scrollLeft + s.clientWidth)) s.scrollLeft = c.offsetLeft - 90;
    if (step === 'home' || step === 'order') on.top();
    if (fresh) $('.ps h1')?.focus({ preventScroll: true }); else if (mark) $$('.ps [data-a]').find(b => b.dataset.a === mark[0] && (b.dataset.v ?? '') === mark[1])?.focus({ preventScroll: true });
  }
  const act = {
    go(to) { step = to; if (to === 'plant') cur = null; draw(1); },
    pick(id, b) { const x = T.X[id]; if (!x) return; setPick(id, has(id) ? null : { at: on.now() }); on.buzz(); const y = has(id); for (const e of $$('.ps [aria-pressed][data-v]').filter(e => e.dataset.v === id)) { if (e.dataset.a === 'pick' || e.dataset.a === 'when') { e.classList.toggle('on', y); e.setAttribute('aria-pressed', y); } } $('#pb').innerHTML = homeBar(); say(`${x.job}, ${y ? 'picked' : 'not picked'}`); },
    when(id) { if (step !== 'when') from9 = [step, cur]; ask = id; step = 'when'; draw(1); }, unask() { [step, cur] = from9; ask = null; draw(1); },
    anyway(id) { setPick(id, has(id) ? null : { at: on.now() }); on.buzz(); say(has(id) ? 'On your list' : 'Off your list'); act.unask(); },
    got(i) { on.setSeed(+i, on.seed(+i) === 'have' ? null : 'have'); on.buzz(); draw(); }, have(i) { on.setSeed(+i, 'have'); on.buzz(); say('Got it'); draw(); }, far() { far = 1; draw(); },
    async copy(_, b) { const t = T.toBuy().flatMap(g => g.items).map(x => on.buyName(x.p) + (x.p.v.length ? ': ' + x.p.v.slice(0, 3).map(v => v[0]).join(', ') : '')).join('\n'); if (await on.copied(t)) b.textContent = 'Copied'; else { b.insertAdjacentHTML('beforebegin', `<textarea readonly rows="6" class="cp9" aria-label="Order list to copy">${esc(t)}</textarea>`); b.remove(); $('.cp9').select(); } },
    want(i) { on.setSeed(+i, on.seed(+i) === 'buy' ? null : 'buy'); on.buzz(); say(on.seed(+i) === 'buy' ? 'On your order list' : 'Off your order list'); draw(); },
    done(w) { const [id, place] = w.split('/'), e = T.note(id, place); on.write(e); setPick(id, { ...(on.picks()[id] || { at: on.now() }), did: e.at, as: e.k }); if (T.seedy(T.X[id]) && on.seed(T.X[id].i) !== 'have') on.setSeed(T.X[id].i, 'have'); on.buzz(); say(`Done. ${T.outcome(id)}`); draw(); $('.bar button:last-child')?.focus({ preventScroll: true }); },
    undo(id) { const e = T.entry(id); if (e) on.erase(e); const w = on.picks()[id]; if (w) setPick(id, { at: w.at }); say('Undone'); draw(); },
    cur(id) { step = 'plant'; cur = id; draw(1); }, skip(id) { setPick(id, null); cur = null; say('Not today'); draw(1); },
    close() { const P = Object.fromEntries(Object.entries(on.picks()).filter(([id]) => !done(id))); on.setPicks(P); seen = 0; order = null; step = 'home'; cur = null; draw(1); },
    about(i) { on.plant(+i); }, frost() { on.frost(); }, view(n) { on.view(n); }, flip() { all = !every(); draw(1); }, none() {}
  };
  v.addEventListener('click', e => { const b = e.target.closest('.ps [data-a]'); if (b) act[b.dataset.a]?.(b.dataset.v, b); });
  v.addEventListener('scroll', e => { if (e.target.id === 't1' && step === 'home') seen = e.target.scrollTop; }, { capture: true, passive: true });
  addEventListener('resize', () => $('.ps') && fit());

  return { draw,
    /* a forecast can land after the page is up. If you're still at the top, tonight's freeze goes first */
    weather() { if (step === 'home' && !$('.ps [data-a=pick][aria-pressed=true]') && seen < 200) order = null; draw(); }, show(to) { step = to; cur = null; draw(1); }, back() { if (step === 'when') return act.unask(); const root = step === 'list' ? 'order' : 'home'; if (step !== root && step !== 'order') act.go(root); }, kinds: () => (order || T.list.order).filter(q => T.list[q].length), art,
    hop(q) { const e = $('#p-' + q), sc = $('#t1'); if (e) sc.scrollTo({ top: sc.scrollTop + e.getBoundingClientRect().top - sc.getBoundingClientRect().top, behavior: calm() ? 'auto' : 'smooth' }); } };
}
if (typeof globalThis !== 'undefined') globalThis.Posters = Posters;
