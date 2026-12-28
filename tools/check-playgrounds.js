#!/usr/bin/env node
/* Checks what the figures say and draw where a formula, a limit or a scale decides it: the states at the limits of a nozzle, results that hold only in
   level flight or for long records, the ground in an entry, and drawings in proportion. Then, for every playground: the text under the figure without
   scripts, the warnings at a limit, the address of a case, typed values, and that nothing can be changed by dragging alone. The formulas are compared
   with separate calculations in tools/numbers/playgrounds.js.   node tools/check-playgrounds.js [slug ...] */
const path = require('path'), { chromium } = require('playwright'), { OUT, site, sections, load, loadPlay } = require('./build.js'), { serve, LETTERS } = require('./serve.js');
const bad = [], only = process.argv.slice(2), take = s => !only.length || only.includes(s); let done = 0; const ok = (c, t) => { done++; if (!c) bad.push(t); }, near = (a, b, tol, t) => ok(Math.abs(a - b) <= tol, `${t}: ${a}, expected ${b}`);

/* ---------- playgrounds: say(v) = all words of the figure and the note, marks(v) = what is drawn ---------- */
const TESTS = {
  'converging-diverging-nozzle': async ({ say, play }) => {
    const k = await play(() => critical(2, 1.4)), at = async (pb, want) => { const t = await say({ Ae: 2, pb }); ok(t.includes(want), `nozzle at ${pb}: ${t.slice(0, 80)}, expected ${want}`); return t; }, e = 1e-5;
    near(k.p1, 0.937162, 1e-6, 'first limit'); near(k.p5, 0.513401, 1e-6, 'second limit'); near(k.p6, 0.093933, 1e-6, 'third limit');
    await at(k.p1, 'Choked: M = 1 at the throat only'); await at(k.p1 + e, 'Subsonic throughout'); await at(k.p1 - e, 'normal shock in the diverging section'); await at(k.p5 + e, 'normal shock in the diverging section');
    const t = await at(k.p5, 'A normal shock at the exit'); ok(/2\.000/.test(t) && !/none inside/.test(t), 'a shock at the exit is called "none"'); await at(k.p5 - e, 'Overexpanded'); await at(k.p6, 'Design condition'); await at(k.p6 + e, 'Overexpanded'); await at(k.p6 - e, 'Underexpanded');
    const l = await play(() => { const g = Play.list[0].play; return [g.lesson[1].set, g.steps[0].set, g.lesson[4].set, g.steps[3].from]; }), w = ['Choked: M = 1', 'Choked: M = 1', 'Design condition', 'Design condition']; for (let i = 0; i < 4; i++) { const t = await say(l[i]); ok(t.includes(w[i]), `nozzle, tutorial state ${i + 1}: ${t.slice(0, 60)}`); } },
  'rotor-power': async ({ say, play }) => {
    const [a, b, c, d] = await play(() => { const v = Object.fromEntries(Play.list[0].params.map(p => [p.name, p.v])), S = Play.list[0].theory.solve; return [{}, { C: 4 }, { C: -3 }, { C: -8, R: 0.35 }].map(q => { const s = S({ ...v, ...q }); return { t: s.t, e: s.end.P, f: s.far.V, ring: s.now.ring, P: s.now.P }; }); });
    near(a.t, 0.3 * 1.5 * 200 * 3600 * 0.7 / a.P, 1, 'hover time'); ok(b.t === null && c.t === null && b.e === a.e && b.f === a.f, 'a flight time is given for a climb'); ok(c.ring, 'no warning at 3 m/s of descent'); ok(d.P < 0 && /windmill state/.test(await say({ C: -8, R: 0.35 })), 'windmill state'); const t = await say({ C: 4 }); ok(/level flight only/.test(t) && !/Infinity|−\d+ min/.test(t), 'words in a climb'); },
  'how-long-to-average': async ({ play }) => {
    const l = await play(() => { const v = Object.fromEntries(Play.list[0].params.map(p => [p.name, p.v])); return [[5, 20], [10, 20], [20, 20], [40, 20], [60, 20], [60, 1], [600, 1]].map(([T, ts]) => { const W = Play.list[0].theory.solve({ ...v, T, ts }); return [T, ts, W.sd, W.N * W.dt]; }); });
    l.forEach(([T, q, sd, len]) => { near(len, T, 1e-9, 'length of the record'); const x = T / q; near(sd / Math.sqrt(2 / x * (1 - (1 - Math.exp(-x)) / x)), 1, 0.12, `scatter for ${T} s and ${q} s`); }); },
  'atmospheric-entry': async ({ say, play }) => {
    const v = { p: 'Mars', V: 11, g: 60, B: 1000 }, r = await play(v => { const o = Object.fromEntries(Play.list[0].params.map(p => [p.name, p.v])), S = Play.list[0].theory.entry({ ...o, ...v }); return [S.low, S.k.ha, S.k.hq, S.end[1]]; }, v); ok(Math.min(...r) >= 0 && r[3] === 0, `below the ground: ${r}`); ok(/hits the ground/.test(await say(v)), 'an impact is not named'); },
  'hover-in-gusts': async ({ say }) => { const t = await say({}); ok(/one minute/.test(t) && /not a safe distance/.test(t) && !/stays within/.test(t), 'a distance reads like a limit'); },
  'hover-in-airwake': async ({ say }) => ok(/not a limit for a landing/.test(await say({})), 'a height reads like a limit'),
  'flight-deck': async ({ say }) => { const t = await say({}); ok(/mean of the disk/.test(t) && !/at a point|a point in it/.test(t), 'a mean over the disk is called a value at a point'); },
  'boundary-layer': async ({ say }) => { ok(/still laminar at this Reynolds number/.test(await say({ body: 'Cylinder', Re: 5, trip: 1 })), 'cylinder at Re = 100 000'); ok(!/still laminar at this/.test(await say({ body: 'Cylinder', Re: 6, trip: 1 })), 'cylinder at Re = 1 000 000'); },
  'pitot-tube-venturi': async ({ marks }) => {
    const h = async v => (await marks(v)).filter(m => m.c === 'water' || (m.o && m.o.c === 'water')).map(m => m.pts[0][1] - m.pts[m.pts.length - 1][1]), a = await h({ V: 10 }), b = await h({ V: 20 }), c = await h({ V: 40 }); ok(a.length === 2, 'two tubes');
    [0, 1].forEach(i => { near(b[i] / a[i], 4, 0.08, 'height of the water, 20 and 10 m/s'); near(c[i] / b[i], 4, 0.08, 'height of the water, 40 and 20 m/s'); }); (await h({ V: 40, r: 0.35, x: 0.5, rho: 1.3 })).forEach(q => ok(q > 60 && q <= 260, `height of the water ${q}`)); },
  'two-rotors': async ({ marks }) => {
    for (const [x, y] of [[2, 0], [0, 2], [1.2, 1.6], [4, 3], [0, 0]]) { const l = (await marks({ x, y, z: 0.5 })).filter(m => m.pts && m.pts.length > 20).map(m => { const X = m.pts.map(p => p[0]), Y = m.pts.map(p => p[1]), [a, b, c, d] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; return { x: (a + b) / 2, y: (c + d) / 2, w: b - a, h: d - c }; }).filter(q => q.y > 560 && Math.abs(q.w - q.h) < 1.5 && q.x < 700);
      ok(l.length === 2, `two circles: ${l.length}`); if (l.length === 2) { near(Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) / (l[0].w / 2), Math.hypot(x, y), 0.03, `rotors at ${x}, ${y}`); ok(l.every(q => q.y - q.h / 2 > 570 && q.y + q.h / 2 < 850), `the rotors at ${x}, ${y} leave their place`); } } }
};

/* ---------- the formulas of the playgrounds against separate calculations ---------- */
{ const made = {}, get = slug => made[slug] || (made[slug] = loadPlay(site.playgrounds.find(P => P.slug === slug))), facts = (slug, v) => { const L = get(slug); return L.build(L.list[0].id, v, null, []).facts; }, number = t => parseFloat(String(t).replace(/−/g, '-').replace(/[^\d.eE-]/g, m => (m === '-' ? m : ' ')).replace(/(\d) (?=\d{3}\b)/g, '$1').trim().split(/\s+/)[0]);
  const find = (slug, v, name, k = 0) => { const l = facts(slug, v).filter(q => q[0].trim() === name); if (!l[k]) throw new Error(`${slug}: no result "${name}"`); return l[k][1]; };
  if (!only.length || only.some(s => site.playgrounds.some(P => P.slug === s))) require('./numbers/playgrounds.js')({ setup: (slug, f) => f(get(slug).list[0].theory), value: (slug, v, name) => number(find(slug, v, name)),
    shown: (slug, v, name, x, tol, k) => { if (!take(slug)) return; const t = find(slug, v, name, k), y = number(t), d = (/\.(\d+)/.exec(t) || ['', ''])[1].length; near(y, x, tol === undefined ? 0.501 * 10 ** -d : tol, `${slug} at ${JSON.stringify(v).slice(0, 90)}, ${name}`); } }); }

/* ---------- figures in sections ---------- */
const lib = s => load(sections.find(S => S.slug === s)).FIG, points = d => [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);
{ const F = lib('normal-shock-waves'); for (let p = 2; p <= 100; p += 7) for (let T = 1; T <= 6; T += 0.5) { const s = F.svg('tube', { p, T }), l = [...s.matchAll(/<(?:path|polyline)[^>]*(?:d|points)="([^"]+)"[^>]*>/g)].filter(m => /--accent/.test(m[0])).map(m => points(m[1])).filter(q => q.length > 10)[0]; ok(l && l.every((q, i) => q[0] <= 460.01 && (!i || q[0] >= l[i - 1][0] - 0.02)), `shock tube at p4/p1 = ${p}, T4/T1 = ${T}: the pressure line leaves the tube or turns back`); } }

// a shock never stands higher than the zone of supersonic flow that it ends
{ const F = lib('transonic-flow'), s = F.svg('pockets', {}), all = [...s.matchAll(/<(?:path|polyline|polygon)[^>]*(?:d|points)="([^"]+)"[^>]*>/g)].map(m => ({ t: m[0], p: points(m[1]) })), zones = all.filter(m => /fill:var\(--line\)/.test(m.t)), reds = all.filter(m => /--comp/.test(m.t)); ok(zones.length === 4 && reds.length === 4, `transonic zones ${zones.length}, shocks ${reds.length}`);
  reds.forEach(r => { const y0 = r.p[0][1], up = Math.sign(r.p[r.p.length - 1][1] - y0), z = zones.find(q => Math.sign(q.p[5][1] - q.p[0][1]) === up && Math.min(...q.p.map(a => a[0])) < r.p[0][0] && Math.max(...q.p.map(a => a[0])) > r.p[0][0] - 12); ok(z && r.p.slice(1).every(a => { let h = 0; for (let i = 1; i < z.p.length; i++) { const [b, c] = [z.p[i - 1], z.p[i]]; if (Math.min(b[0], c[0]) <= a[0] + 1.5 && Math.max(b[0], c[0]) >= a[0] - 1.5) h = Math.max(h, Math.abs(b[1] - y0) , Math.abs(c[1] - y0)); } return Math.abs(a[1] - y0) <= h + 1; }), 'a shock stands outside the supersonic zone'); }); }

/* ---------- every playground: text, warnings, addresses, typed values, handles ---------- */
// [slug, values, words of the warning, or null where none may stand]. The first six are the cases of finding PG-01.
const WARN = [
  ['rotor-power', { m: 8, n: 1, R: 0.08 }, 'faster than sound'], ['rotor-power', { m: 8, n: 4, R: 0.08 }, 'blade tips'], ['rotor-power', { m: 3 }, ''],
  ['climb-cruise-glide', { V: 22 }, 'cannot fly this slowly'], ['climb-cruise-glide', { V: 30, W: 13, h: 3 }, 'slowest speed here'], ['climb-cruise-glide', { V: 45, h: 8 }, ''],
  ['flat-plate', { V: 60 }, 'above 5 × 10⁵'], ['flat-plate', { V: 0.03 }, 'below 1000'], ['flat-plate', { dT: 45 }, 'density of air changes'], ['flat-plate', {}, null], ['high-speed-plate', { Re: 50 }, 'above 3 × 10⁶'], ['high-speed-plate', { M: 9, Re: 1 }, 'interaction parameter'], ['high-speed-plate', { M: 6, Te: 220 }, 'hottest air'], ['high-speed-plate', {}, null],
  ['the-tower-that-sways', { U: 100 }, 'only the part across the wind'], ['the-tower-that-sways', { U: 40 }, 'of the width'], ['low-speed-wind-tunnel', { dp: 8000 }, 'no longer incompressible'], ['low-speed-wind-tunnel', { dp: 2200 }, ''],['viscous-airfoil', { a: 18 }, 'has separated on the upper side'], ['finite-wing', { AR: 8, taper: 0.1, CL: 1.2 }, 'stall at a cl'], ['rotor-noise', { R: 0.06, M: 0.1, T: 20 }, 'cannot be built'], ['rotor-noise', { M: 0.85, T: 1, R: 0.4 }, 'Thickness noise'], ['atmospheric-entry', { V: 14, Rn: 6 }, 'Radiation'], ['converging-diverging-nozzle', { pb: 0.05, Ae: 6 }, 'separate from the wall'],
  ['hot-skin', { M: 15, h: 40 }, 'dissociates'], ['hot-skin', {}, ''], ['capsule-swing', { C: 0.8, a0: 30 }, 'The swing reaches'], ['capsule-swing', {}, ''], ['pitot-tube-venturi', { V: 40, r: 0.35 }, 'Mach number in the throat'], ['pitot-tube-venturi', {}, ''], ['gust-encounter', { V: 250 }, 'flight Mach number'], ['gust-encounter', {}, ''], ['rotor-power', { V: 25, m: 0.5, f: 0.05, R: 0.35 }, 'of the speed of its blade tips'],
  ['mack-mode', { M: 4 }, 'oblique waves'], ['mack-mode', {}, ''], ['blunt-cone', { r: 5, U: 30 }, 'Oblique waves'], ['blunt-cone', {}, ''], ['viscous-airfoil', {}, null], ['finite-wing', {}, null], ['rotor-noise', {}, null], ['atmospheric-entry', {}, null], ['converging-diverging-nozzle', { pb: 1 }, null], ['converging-diverging-nozzle', { pb: 0.15 }, null]];
// Values that a handle changes without a control or a number field for them: field names over all choices of the state after the change
const dragOnly = () => {
  const g = Play.list[0], open = g.params.filter(p => !p.hidden), seen = new Set(open.map(p => p.name)), out = new Set(), make = v => { try { return Play.build(g.id, v, null, []); } catch (e) { return null; } }, states = [{}]; if (!g.params.some(p => p.hidden)) return [];
  const one = f => open.flatMap(p => f(p).map(x => ({ [p.name]: x }))), pick = one(p => p.of || (typeof p.v === 'boolean' ? [!p.v] : [])), most = one(p => (p.lo != null ? [p.hi] : [])); states.push(...pick, ...most, ...pick.flatMap(a => most.map(b => ({ ...a, ...b })))); const known = new Set();
  for (const s of states) { const b = make(s); (b && b.handles ? b.handles : []).forEach(h => { let q = h.to(h.x + 60, h.y - 40); if (typeof q !== 'object') q = { [h.name]: q }; const l = Object.keys(q).filter(k => !seen.has(k) && q[k] !== b.v[k]); if (!l.length || known.has(h.name + l) || !make({ ...b.v, ...q })) return; known.add(h.name + l);
    const after = { ...b.v, ...q }, F = new Set([after, ...open.filter(p => p.of).flatMap(p => p.of.map(x => ({ ...after, [p.name]: x })))].flatMap(v => { const c = make(v); return c ? c.fields.map(f => f.name) : []; })); l.filter(k => !F.has(k)).forEach(k => out.add(`${h.name} changes ${k}`)); }); }
  return [...out];
};
// other values for as many parameters as possible, one after the other, where the theory has an answer
const another = () => { const g = Play.list[0], v = {}; g.params.forEach(p => { const x = p.of ? p.of[p.of.length - 1] : p.text ? '4415' : p.lo == null ? (typeof p.v === 'boolean' ? !p.v : p.v) : p.whole ? Math.min(p.hi, p.v + p.step) : +(p.v + 0.137 * ((p.v > (p.lo + p.hi) / 2 ? p.lo : p.hi) - p.v)).toFixed(3); try { Play.build(g.id, { ...v, [p.name]: x }, null, []); v[p.name] = x; } catch (e) { /* not this one */ } }); PlayPage.show({ ...PlayPage.now.v, ...v }, true); return { to: PlayPage.address(), v: PlayPage.now.v, n: Object.keys(v).length }; };
const typed = async () => {
  const out = [], { now } = PlayPage, wait = () => new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q))), g = Play.list[0];
  for (const p of g.params.filter(p => p.lo != null && !p.hidden)) for (const x of [p.lo - 1, p.hi + 1]) {
    const t = document.getElementById('pg_' + p.name), was = now.v[p.name], say = document.getElementById('pg_' + p.name + '_say'); t.value = x; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(); if (now.v[p.name] !== was) out.push(`${p.name} is applied while it is typed`);
    t.dispatchEvent(new Event('change', { bubbles: true })); await wait(); const end = String(x < p.lo ? p.lo : p.hi).replace('-', '−'); if (!say.textContent.includes(`It is set to ${end}.`) || !say.getClientRects().length || say.getAttribute('role') !== 'status') out.push(`${p.name} = ${x}: no message with its range, "${say.textContent}"`);
  }
  return out;
};
async function everyPage(url, b) {
  const near2 = (p, w) => p.evaluate(w => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = s => { c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, lum = a => a.map(x => (x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0), back = getComputedStyle(document.body).backgroundColor, out = [];
    [...document.querySelectorAll('#pg_text *, #pg_note')].filter(e => e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('sub')).forEach(e => { const s = getComputedStyle(e), [x, y] = [lum(rgb(s.color)), lum(rgb(back))].sort((a, b) => b - a), k = (x + 0.05) / (y + 0.05); if (parseFloat(s.fontSize) < 13 || k < 4.5) out.push(`${e.tagName} ${s.fontSize} ${k.toFixed(1)}:1`); }); return [...new Set(out)].concat(document.documentElement.scrollWidth > innerWidth ? [`wider than ${w} px`] : []); }, w);
  const plain = await b.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' }), slugs = site.playgrounds.map(P => P.slug).filter(take), text = o => o.replace(/\s+/g, ' ').trim();
  const ctxs = await Promise.all([[390, 'light'], [820, 'dark'], [1280, 'light']].map(([w, colorScheme]) => b.newContext({ viewport: { width: w, height: 900 }, colorScheme, serviceWorkers: 'block' }).then(c => { c.w = w; return c; })));
  await Promise.all(ctxs.map(async ctx => { while (slugs.length) {
    const s = slugs.shift(), at = `${url}playgrounds/${s}.html`, no = t => ok(false, `${s}: ${t}`), q = await plain.newPage(), p = await ctx.newPage(); p.on('pageerror', e => no(e.message));
    try {
      await q.goto(at); const st = await q.$eval('#pg_text', e => ({ t: e.textContent, n: e.querySelectorAll('#pg_out tr').length, v: e.querySelectorAll('[data-is]').length })), words = text(st.t).split(' ').length; ok(words >= 80 && st.n && st.v && !/undefined|NaN|\[\[|\{\{/.test(st.t), `${s}: ${words} words without scripts, ${st.n} results`); ok(/compared|Compared/.test(st.t) && /Status of the section/.test(st.t), `${s}: no comparison or status`);
      await p.goto(at); await p.evaluate(() => document.fonts.ready); const off = await p.$$eval('#pg_out tr', l => l.filter(r => r.cells[1].textContent !== r.cells[2].textContent).map(r => r.textContent)); ok(!off.length, `${s}: the results made by the build differ from the page: ${off}`); (await near2(p, ctx.w)).forEach(t => no(t)); ok(!(await p.evaluate(() => location.hash)), `${s}: an address with a case at the start`);
      const skew = await p.$$eval('#pg_text table', l => l.flatMap(t => [...t.tBodies[0].rows].flatMap(r => [...r.cells].map((c, i) => [c, t.tHead.rows[0].cells[i]]).filter(([c, h]) => Math.abs(c.getBoundingClientRect().left - h.getBoundingClientRect().left) > 1.5).map(([c]) => c.textContent)))); ok(!skew.length, `${s}: cells that do not stand under their heading at ${ctx.w} px: ${skew.slice(0, 4)}`);
      // on a phone the figure stays at the top while the page moves under it: nothing of the page may lie over it
      if (ctx.w === 390) { const over = await p.evaluate(async () => { const out = new Set(), fig = document.getElementById('pg_fig'), wait = () => new Promise(q => requestAnimationFrame(q)); for (let y = 0; y < document.body.scrollHeight; y += 220) { scrollTo(0, y); await wait(); const r = fig.getBoundingClientRect(); if (getComputedStyle(fig).position !== 'sticky') { out.add('the figure is not fixed'); break; } for (let i = 1; i < 12; i++) for (let j = 1; j < 9; j++) { const e = document.elementFromPoint(r.left + r.width * i / 12, r.top + r.height * j / 9); if (e && !fig.contains(e) && !e.closest('.bar')) out.add(e.id || e.className || e.tagName); } } scrollTo(0, 0); return [...out]; }); ok(!over.length, `${s}: over the figure on a phone: ${over}`); }
      const grips = await p.$$eval('.reach', l => l.map(c => c.getBoundingClientRect().width)); ok(grips.every(w => w >= 24), `${s}: a handle of ${Math.min(...grips)} px at ${ctx.w} px`);
      (await p.evaluate(dragOnly)).forEach(t => no(`only by dragging: ${t}`)); (await p.evaluate(typed)).forEach(t => no(t));
      await p.goto(at + '#none'); const a = await p.evaluate(another); await p.goto('about:blank'); await p.goto(a.to); const c = await p.evaluate(() => ({ v: PlayPage.now.v, say: document.getElementById('pg_link').textContent })); ok(a.n > 1 && !c.say && Object.keys(a.v).every(k => typeof a.v[k] === 'object' || c.v[k] === a.v[k] || Math.abs(c.v[k] - a.v[k]) < 1e-9), `${s}: a link to a case gives other values: ${a.to.split('#')[1]} ${c.say}`);
    } catch (e) { no(e.message.split('\n')[0]); } await p.close(); await q.close();
  } }));
  const p = await ctxs[2].newPage(), hash = v => '#' + new URLSearchParams(v);
  for (const [s, v, want] of WARN.filter(w => take(w[0]))) { await p.goto('about:blank'); await p.goto(`${url}playgrounds/${s}.html${hash(v)}`); const t = await p.$eval('#pg_warn', e => (e.hidden ? null : e.textContent)); ok(want ? t && t.includes(want) : t === null, `${s} at ${JSON.stringify(v)}: the warning reads ${t}`); }
  // the files with commas: both buttons save one, every row is complete, and the wall shear of the second file is the slope of the profile in the first
  for (const [s, v, mu] of [['flat-plate', { V: 5 }, 1.204 * 1.506e-5], ['high-speed-plate', { wall: 'Given temperature', Tw: 200 }, 1.458e-6 * 200 ** 1.5 / 310.4]].filter(w => take(w[0]))) {
    const at = `${url}playgrounds/${s}.html${hash(v)}`, got = []; await p.goto('about:blank'); await p.goto(at);
    for (let i = 0; i < 2; i++) { const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#pg_save button').nth(i).click()]), l = require('fs').readFileSync(await d.path(), 'utf8').trim().split('\n'), n = l.findIndex(q => q[0] !== '#'), cols = l[n].split(','), rows = l.slice(n + 1).map(q => q.split(',').map(Number)); got.push(rows.map(q => Object.fromEntries(cols.map((c, j) => [c, q[j]]))));
      ok(/\.csv$/.test(d.suggestedFilename()) && n > 5 && rows.length >= 100 && l.slice(n + 1).every(q => q.split(',').length === cols.length && !/,,|,$|NaN/.test(q)) && rows.flat().every(isFinite), `${s}: the file ${d.suggestedFilename()} has a wrong row`);
      const link = l.find(q => q.startsWith('# case: ')); ok(link && Object.entries(v).every(([k, x]) => new URLSearchParams(link.split('#')[2]).get(k) === String(x)), `${s}: the file names another case: ${link}`); }
    const [a, b] = got, tau = mu * (a[1].u_m_s - a[0].u_m_s) / (a[1].y_m - a[0].y_m), half = b.find(q => Math.abs(q.x_m / b[b.length - 1].x_m - 0.5) < 1e-6); ok(Math.abs(tau / half.tau_w_Pa - 1) < 0.02, `${s}: the wall shear is ${half.tau_w_Pa} in one file and ${tau} from the slope in the other`); }
  // results that belong to one state only: every present value has its row, under the column "Now"
  for (const [s, v] of [['converging-diverging-nozzle', { pb: 0.02, Ae: 6 }], ['shock-reflection-interaction', {}], ['fanno-rayleigh-flow', {}], ['boundary-layer', {}]].filter(w => take(w[0]))) {
    await p.goto('about:blank'); await p.goto(`${url}playgrounds/${s}.html${hash(v)}`); const kinds = await p.evaluate(() => { const q = Play.list[0].params.find(q => q.of); return q ? q.of.map(x => [q.name, x]) : []; });
    for (const [k, x] of [[], ...(Object.keys(v).length ? [] : kinds)]) { if (k) { await p.goto('about:blank'); await p.goto(`${url}playgrounds/${s}.html${hash({ [k]: x })}`); } const t = await p.evaluate(() => { const w = e => e.textContent.replace(/\s/g, ''), q = document.createElement('p'), as = t => { q.innerHTML = Play.words(t); return w(q); }; return { want: PlayPage.now.facts.map(f => as(f[0].trim()) + '=' + as(f[1])).sort(), is: [...document.getElementById('pg_out').rows].map(r => w(r.cells[0]) + '=' + w(r.cells[2])) }; }), miss = t.want.filter(x => !t.is.includes(x)); ok(t.want.length && !miss.length, `${s} ${k ? x : JSON.stringify(v)}: not in the table of results: ${miss}`); }
  }
  { const L = loadPlay(site.playgrounds.find(P => P.slug === 'oblique-shocks-expansion-fans')), say = v => L.build(L.list[0].id, v, null, []).note; [[{ M: 5, t1: -30, t2: -25 }, 'lower the Mach number'], [{ M: 2, t1: 25, t2: 0 }, 'at most 23.0°'], [{ M: 1.1, t1: 1.5, t2: -5 }, 'subsonic']].forEach(([v, w]) => ok(say(v).includes(w), `oblique shocks at ${JSON.stringify(v)}: ${say(v)}`)); }
  if (take('finite-wing')) {      // the result is said once, after a pause, and the address follows; a wrong address does no harm
    await p.goto('about:blank'); await p.goto(url + 'playgrounds/finite-wing.html'); await p.waitForTimeout(900); const said = await p.evaluate(async () => { const e = document.getElementById('pg_said'), r = document.querySelector('#pg_controls input[type=range]'); let n = 0; new MutationObserver(() => n++).observe(e, { childList: true, subtree: true, characterData: true }); for (let i = 0; i < 12; i++) { r.value = 6 + i / 2; r.dispatchEvent(new Event('input')); await new Promise(q => setTimeout(q, 60)); } const early = n; await new Promise(q => setTimeout(q, 1100)); return { early, n, t: e.textContent, h: location.hash, role: e.getAttribute('role'), note: document.getElementById('pg_note').textContent }; });
    ok(said.early === 0 && said.n === 1 && said.role === 'status' && said.t === said.note && said.h === '#AR=11.5', `the result is said ${said.n} times, ${said.early} of them while the slider moves; address ${said.h}`);
    await p.goto('about:blank'); await p.goto(url + 'playgrounds/finite-wing.html#AR=99&shape=Round&CL=x&nope=%3Cb%3E1'); const w = await p.evaluate(() => ({ v: PlayPage.now.v, t: document.getElementById('pg_link').textContent })); ok(w.v.AR === 20 && w.v.shape === 'Tapered' && w.v.CL === 0.5 && /range here is 4 to 20/.test(w.t) && /nope/.test(w.t), `a wrong address: ${JSON.stringify(w)}`);
    await p.fill('#pg_AR', '12'); await p.press('#pg_AR', 'Enter'); await p.waitForTimeout(100); ok(await p.evaluate(() => PlayPage.now.v.AR) === 12, 'Enter does not apply a typed value'); await p.press('#pg_AR', 'ArrowUp'); await p.waitForTimeout(100); ok(await p.evaluate(() => PlayPage.now.v.AR) === 12.5, 'an arrow key does not step a value');
  }
  // without dragging: an element, a point of the airfoil and a sensor by their fields
  for (const [s, id, x, get] of [['potential-flow-builder', 'pg_x1', '1.25', v => v.x1 === 1.25], ['panel-method', 'pg_u2', '0.1', v => v.u2 === 0.1], ['few-sensors', 'pg_x0', '3', v => v.x0 === 32 && v.place === 'By hand']].filter(q => take(q[0]))) { await p.goto(`${url}playgrounds/${s}.html`); await p.fill('#' + id, x); await p.press('#' + id, 'Enter'); await p.waitForTimeout(150); ok(get(await p.evaluate(() => PlayPage.now.v)), `${s}: the field ${id} does not move its point`); }
}

(async () => {
  const { url, close } = await serve(OUT), b = await chromium.launch(LETTERS), c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await Promise.all(Object.entries(TESTS).filter(([s]) => take(s)).map(async ([slug, test]) => {
    const p = await c.newPage(); p.on('pageerror', e => bad.push(`${slug}: ${e.message}`)); await p.goto(`${url}playgrounds/${slug}.html`);
    const build = (v, what) => p.evaluate(([v, what]) => { const g = Play.list[0], x = document.createElement('canvas').getContext('2d'), W = (t, s) => { x.font = '100px "Source Sans 3"'; return x.measureText(t).width * s / 100; }, r = Play.build(g.id, { ...Object.fromEntries(g.params.map(p => [p.name, p.v])), ...v }, W, []); return what === 'say' ? [r.note, ...r.marks.map(m => m.text).filter(Boolean)].join(' | ') : JSON.parse(JSON.stringify(r.marks)); }, [v, what]);
    await test({ say: async v => { const t = await build(v, 'say'), i = t.indexOf(' | '); return t.slice(i + 3) + ' | ' + t.slice(0, i); }, marks: v => build(v, 'marks'), play: (f, a) => p.evaluate(f, a) }).catch(e => bad.push(`${slug}: ${e.message.split('\n')[0]}`)); await p.close();
  }));
  await everyPage(url, b); await scales(c, url); await b.close(); await close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-playgrounds: ${done} checks passed`);
})().catch(e => { console.error(bad.join('\n')); console.error(e); process.exit(1); });

/* ---------- scales and limits: every field of colors has a key with three labels, every set of arrows a key arrow, every loop of a stall heads, and a curve
   that leaves its axes is marked there. Looked at with the first values, at both ends of every slider and in every step of the tutorial ---------- */
async function scales(c, url) {
  // sets of small arrows of one length: heads that show the direction along a streamline or a path, without a value
  const DIRECTION = ['fanno-rayleigh-flow', 'potential-flow-builder'], HEADS = ['dynamic-stall'];
  const LEAVE = [['hot-skin', { M: 15, h: 15 }, 0], ['pressure-modes', { t: 6 }, 1], ['jet-flap', {}, 1], ['linearize-burgers', { Re: 15, T: 2.3, order: 5 }, 1], ['train-the-closure', { r: 4 }, 1], ['curve-fitting', { d: 9 }, 1], ['wake-control', { K: 1.5 }, 1], ['two-neurons', { v2: 2 }, 1]];
  const slugs = require('../src/site.json').playgrounds.map(p => p.slug), todo = slugs.slice(), open = async s => { const p = await c.newPage(); await p.goto(`${url}playgrounds/${s}.html`); return p; };
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) {
    const s = todo.shift(), p = await open(s), r = await p.evaluate(() => {
      const g = Play.list[0], d = Object.fromEntries(g.params.map(q => [q.name, q.v])), W = (t, z) => t.length * z / 2, sets = [{}], out = [], t0 = Date.now();
      for (const k of ['steps', 'lesson']) for (const q of g.play[k] || []) sets.push({ ...q.from, ...q.set }); g.params.forEach(q => { if (!q.hidden && q.lo != null) { const [a, b] = q.slide || [q.lo, q.hi]; sets.push({ [q.name]: a }, { [q.name]: b }); } });
      for (const v of sets) { if (Date.now() - t0 > 15000 && out.length) break; let m; try { m = Play.build(g.id, { ...d, ...v }, W, []).marks; } catch (e) { continue; }      // a combination that the playground refuses
        const n = {}; /* long arrows of width 3 are axes */ m.forEach(q => { if (q.arrow && q.key !== 'arrow' && !(q.w === 3 && Math.hypot(q.arrow[1][0] - q.arrow[0][0], q.arrow[1][1] - q.arrow[0][1]) > 100)) n[q.c] = (n[q.c] || 0) + 1; }); const key = k => m.filter(q => q.key === k);
        out.push({ v: JSON.stringify(v), field: new Set(m.filter(q => q.area && q.key !== 'color' && /color-mix/.test(q.c)).map(q => q.c)).size, labels: key('color').filter(q => q.text).length, arrows: Math.max(0, ...Object.values(n)), arrow: key('arrow').length, heads: key('head').length }); }
      return out; }); await p.close();
    const no = (f, t) => { const q = r.find(f); ok(!q, `${s}: ${t} ${q && q.v}`); };
    no(q => q.field >= 5 && q.labels < 3, 'a field of colors without a key at'); if (!DIRECTION.includes(s)) no(q => q.arrows >= 8 && !q.arrow, 'a set of arrows without a key arrow at'); if (HEADS.includes(s)) no(q => q.heads < 2, 'a loop without heads at');
  } }));
  await Promise.all(LEAVE.map(async ([s, v, must]) => { const p = await open(s), q = await p.evaluate(v => { const g = Play.list[0], d = Object.fromEntries(g.params.map(q => [q.name, q.v])), m = Play.build(g.id, { ...d, ...v }, (t, z) => t.length * z / 2, []).marks;
      // the longest run of equal heights at the upper edge of a curve that also has other heights
      const flat = m.filter(q => q.pts && !q.area && q.pts.length > 20).map(q => { const y = q.pts.map(a => a[1]), top = Math.min(...y); let n = 0, best = 0; y.forEach(a => { n = Math.abs(a - top) < 0.01 ? n + 1 : 0; best = Math.max(best, n); }); return Math.max(...y) - top > 20 ? best : 0; });
      return { marks: m.filter(q => q.key === 'limit').length, inside: m.filter(q => q.pts && !q.area && q.pts.length > 20 && q.pts.every(a => a[1] > 0 && a[1] < 900)).length, flat: Math.max(0, ...flat) }; }, v); await p.close();
    ok(q.marks || (!must && q.inside), `${s}: no curve and no mark at the limit`); if (must) ok(q.flat < 4, `${s}: a curve is flat along the limit, ${q.flat} points`); }));
  // the fields in sections
  for (const [s, l] of [['mack-modes', 'field'], ['subgrid-models', 'field'], ['flow-over-a-flight-deck', 'deck top'], ['wind-over-the-deck', 'maps lift modes'], ['blade-element-theory', 'forward'], ['proper-orthogonal-decomposition', 'split modes rebuild'],
    ['dynamic-mode-decomposition', 'modes'], ['flow-from-sensors', 'rebuilt places live'], ['autoencoders', 'fields']]) { const F = lib(s); l.split(' ').forEach(k => ok((F.svg(k, {}).match(/height="[67]" style="fill:color-mix/g) || []).length >= 4, `${s}, ${k}: a field without a key`)); }
}
