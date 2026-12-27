#!/usr/bin/env node
/* Checks what the figures say and draw where a formula, a limit or a scale decides it: the states at the limits of a nozzle, results that hold only in
   level flight or for long records, the ground in an entry, and drawings in proportion.   node tools/check-playgrounds.js */
const path = require('path'), { chromium } = require('playwright'), { OUT, sections, load } = require('./build.js'), { serve } = require('./serve.js');
const bad = []; let done = 0; const ok = (c, t) => { done++; if (!c) bad.push(t); }, near = (a, b, tol, t) => ok(Math.abs(a - b) <= tol, `${t}: ${a}, expected ${b}`);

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

/* ---------- figures in sections ---------- */
const lib = s => load(sections.find(S => S.slug === s)).FIG, points = d => [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);
{ const F = lib('normal-shock-waves'); for (let p = 2; p <= 100; p += 7) for (let T = 1; T <= 6; T += 0.5) { const s = F.svg('tube', { p, T }), l = [...s.matchAll(/<(?:path|polyline)[^>]*(?:d|points)="([^"]+)"[^>]*>/g)].filter(m => /--accent/.test(m[0])).map(m => points(m[1])).filter(q => q.length > 10)[0]; ok(l && l.every((q, i) => q[0] <= 460.01 && (!i || q[0] >= l[i - 1][0] - 0.02)), `shock tube at p4/p1 = ${p}, T4/T1 = ${T}: the pressure line leaves the tube or turns back`); } }

// a shock never stands higher than the zone of supersonic flow that it ends
{ const F = lib('transonic-flow'), s = F.svg('pockets', {}), all = [...s.matchAll(/<(?:path|polyline|polygon)[^>]*(?:d|points)="([^"]+)"[^>]*>/g)].map(m => ({ t: m[0], p: points(m[1]) })), zones = all.filter(m => /fill:var\(--line\)/.test(m.t)), reds = all.filter(m => /--comp/.test(m.t)); ok(zones.length === 4 && reds.length === 4, `transonic zones ${zones.length}, shocks ${reds.length}`);
  reds.forEach(r => { const y0 = r.p[0][1], up = Math.sign(r.p[r.p.length - 1][1] - y0), z = zones.find(q => Math.sign(q.p[5][1] - q.p[0][1]) === up && Math.min(...q.p.map(a => a[0])) < r.p[0][0] && Math.max(...q.p.map(a => a[0])) > r.p[0][0] - 12); ok(z && r.p.slice(1).every(a => { let h = 0; for (let i = 1; i < z.p.length; i++) { const [b, c] = [z.p[i - 1], z.p[i]]; if (Math.min(b[0], c[0]) <= a[0] + 1.5 && Math.max(b[0], c[0]) >= a[0] - 1.5) h = Math.max(h, Math.abs(b[1] - y0) , Math.abs(c[1] - y0)); } return Math.abs(a[1] - y0) <= h + 1; }), 'a shock stands outside the supersonic zone'); }); }

(async () => {
  const { url, close } = await serve(OUT), b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await Promise.all(Object.entries(TESTS).map(async ([slug, test]) => {
    const p = await c.newPage(); p.on('pageerror', e => bad.push(`${slug}: ${e.message}`)); await p.goto(`${url}playgrounds/${slug}.html`);
    const build = (v, what) => p.evaluate(([v, what]) => { const g = Play.list[0], x = document.createElement('canvas').getContext('2d'), W = (t, s) => { x.font = '100px "Source Sans 3"'; return x.measureText(t).width * s / 100; }, r = Play.build(g.id, { ...Object.fromEntries(g.params.map(p => [p.name, p.v])), ...v }, W, []); return what === 'say' ? [r.note, ...r.marks.map(m => m.text).filter(Boolean)].join(' | ') : JSON.parse(JSON.stringify(r.marks)); }, [v, what]);
    await test({ say: async v => { const t = await build(v, 'say'), i = t.indexOf(' | '); return t.slice(i + 3) + ' | ' + t.slice(0, i); }, marks: v => build(v, 'marks'), play: (f, a) => p.evaluate(f, a) }).catch(e => bad.push(`${slug}: ${e.message.split('\n')[0]}`)); await p.close();
  }));
  await b.close(); await close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-playgrounds: ${done} checks passed`);
})().catch(e => { console.error(bad.join('\n')); console.error(e); process.exit(1); });
