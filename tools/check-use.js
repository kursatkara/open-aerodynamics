#!/usr/bin/env node
/* Uses the site as a reader does, in Chromium, and fails on what the other checks do not see:
     practice     the right answer is accepted, and so is the rounded one that the solution shows; hints and solutions hold no source text
                  and stay inside their window, also on a phone
     figures      every control of a figure in a section at both ends, alone and in pairs; the labels of the controls do not touch
     playgrounds  every control at its ends, in the middle and with a typed fraction, all pairs, and all questions, tutorials and runs
   With slugs of sections or playgrounds as arguments only these are tested.   node tools/check-use.js [slug ...] */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { OUT, ROOT, sections, reviews, dirOf, folder, load, site } = require('./build.js'), { serve, LETTERS } = require('./serve.js');
const bad = [], only = process.argv.slice(2), take = x => !only.length || only.includes(x.slug); let done = 0;

// a number in bold in the solution that is within 6% of the answer has to be accepted
for (const S of [...sections, ...reviews].filter(take)) {
  const { v } = load(S), P = JSON.parse(fs.readFileSync(path.join(ROOT, dirOf(S), 'practice.json'), 'utf8'));
  P.forEach((p, i) => {
    const t = p.solution.replace(/\{\{v:([^}]+)\}\}/g, (m, k) => v[k]).replace(/−/g, '-').replace(/\\,|\{,\}| /g, ''), l = [];
    for (const [, x, e] of t.matchAll(/(-?\d*\.?\d+)(?:(?:\\times|\\cdot)10\^\{?(-?\d+)\}?)?/g)) { l.push(+x); if (e) l.push(x * 10 ** e); }
    p.parts.forEach((q, j) => { done++; const off = Math.min(...l.map(x => Math.abs(x - q.ans) / Math.abs(q.ans || 1))); if (off > q.tol && off < 0.06) bad.push(`${S.slug}: problem ${i + 1}, part ${j + 1}: the solution shows a value that is ${(100 * off).toFixed(1)}% off, and only ${100 * q.tol}% is accepted`); });
  });
}

const practice = () => {
  const out = [], dlg = document.getElementById('dlg');
  for (const a of document.querySelectorAll('.prob')) {
    const k = a.dataset.n, look = what => {
      const d = dlg.getBoundingClientRect(); if (!dlg.open) out.push(what + ' does not open'); if (dlg.scrollWidth > dlg.clientWidth + 1) out.push(`${what} is ${dlg.scrollWidth - dlg.clientWidth} px too wide`);
      const raw = /.{0,20}(\{\{|\\\(|\\\[|undefined|NaN).{0,20}/.exec(dlg.textContent); if (raw || d.left < -1 || d.right > innerWidth + 1) out.push(`${what}: ${raw ? raw[0] : 'leaves the screen'}`); dlg.close(); };
    a.querySelectorAll('.ans input').forEach(i => { i.value = i.dataset.a; }); a.querySelector('.go').click(); if (!/^Correct\.( One question on this result)?$/.test(a.querySelector('.fb').textContent)) out.push(`problem ${k} refuses its answer`);
    for (let i = document.getElementById('hints' + k).content.children.length; i > 0; i--) { a.querySelector('.hint').click(); look(`problem ${k}, a hint`); } a.querySelector('.sol').click(); if (document.getElementById('bAnyway')) out.push(`problem ${k} hides its solution after an attempt`); look(`problem ${k}, solution`);
  }
  return out;
};
const figures = () => {
  const out = [];
  for (const name in FIG.list) { const l = FIG.list[name].specs || [], one = S => { try { if (/NaN|undefined|Infinity/.test(FIG.svg(name, S))) out.push(`figure ${name}: not a number at ${JSON.stringify(S)}`); } catch (e) { out.push(`figure ${name}: ${e.message} at ${JSON.stringify(S)}`); } };
    one({}); l.forEach((s, i) => [s.min, s.max].forEach(x => { one({ [s.k]: x }); l.slice(i + 1).forEach(q => [q.min, q.max].forEach(y => one({ [s.k]: x, [q.k]: y }))); })); }
  Reader.figs.filter(F => F.draw).forEach(F => F.el.querySelectorAll('.ctl').forEach(c => { const i = c.querySelector('input'); i.value = i.max; i.dispatchEvent(new Event('input')); F.draw(); if (/undefined|NaN/.test(c.textContent)) out.push(`the label of a control reads ${c.textContent.trim()}`); }));
  const labels = view => Reader[view].forEach(s => { if (view === 'slides') Reader.go(s.id, true); const z = s.p.getBoundingClientRect().width / s.w; s.p.querySelectorAll('.rail').forEach(g => { const l = [...g.querySelectorAll('.ctl label')].map(e => { const r = document.createRange(); r.selectNodeContents(e); const q = [...r.getClientRects()]; return { t: e.textContent, a: Math.min(...q.map(c => c.left)), b: Math.max(...q.map(c => c.right)), y: q[0].top }; }); l.forEach((e, i) => { const n = l[i + 1]; if (n && Math.abs(n.y - e.y) < 5 ? n.a - e.b < 3 * z : e.b > g.getBoundingClientRect().right) out.push(`${s.id}: the label "${e.t}" is too long`); }); }); });
  labels('notes'); document.getElementById('vSlides').click(); labels('slides'); return out;
};
const play = () => {
  const g = Play.list[0], out = new Set(), c = document.createElement('canvas').getContext('2d'), W = (t, s) => { c.font = '100px "Source Sans 3"'; return c.measureText(t).width * s / 100; }, first = Object.fromEntries(g.params.map(p => [p.name, p.v])); let n = 0;
  const one = (v, why) => { n++; try { const b = Play.build(g.id, { ...first, ...v }, W, []), t = [b.note, ...b.marks.map(m => m.text)].join('|'); if (/NaN|undefined|Infinity/.test(t) || /null/.test(JSON.stringify(b.marks.map(m => [m.pts || 0, m.arrow || 0, m.x || 0, m.y || 0])))) out.add('not a number at ' + why); } catch (e) { if (!e.theory) out.add(`${e.message} at ${why}`); } };
  const ends = g.params.map(p => { if (p.hidden) return [p.v]; if (p.of) return p.of; if (p.text) return [p.v]; if (p.lo == null) return [true, false]; const [a, b, s] = p.slide || [p.lo, p.hi, p.step], at = k => +(a + Math.round((b - a) * k / s) * s).toFixed(9); return [a, b, at(0.5), at(0.23)]; });
  one({}, 'the start'); g.params.forEach((p, i) => { ends[i].forEach(x => one({ [p.name]: x }, `${p.name} = ${x}`)); if (p.lo != null && !p.hidden) one({ [p.name]: p.lo + 0.4321 * (p.hi - p.lo) }, `${p.name} with a fraction`); });
  const t0 = performance.now(); g.params.forEach((p, i) => g.params.forEach((q, j) => { if (j > i) ends[i].forEach(x => ends[j].forEach(y => { if (performance.now() - t0 < 20000) one({ [p.name]: x, [q.name]: y }, `${p.name} = ${x}, ${q.name} = ${y}`); })); }));
  const { steps = [], lesson = [], runs = [] } = g.play; steps.forEach((s, i) => { one({ ...s.from }, `question ${i + 1}`); one({ ...s.from, ...s.set }, `the answer of question ${i + 1}`); if (!(s.right >= 0 && s.right < s.pick.length)) out.add(`question ${i + 1} has no right answer`); });
  let v = {}; lesson.forEach((s, i) => { v = { ...v, ...s.from, ...s.set }; one(v, `step ${i + 1} of the tutorial`); }); runs.forEach(r => { let w = { ...first }; r.path(w).forEach(s => { w = { ...w, ...s.set }; one(w, `"${r.name}"`); }); });
  return { n, out: [...out].slice(0, 5) };
};
(async () => {
  const { url, close } = await serve(OUT), browser = await chromium.launch(LETTERS), at = w => browser.newContext({ viewport: { width: w, height: w === 390 ? 800 : 1366 }, serviceWorkers: 'block' }), wide = await at(1024), phone = await at(390);
  const jobs = [...sections.filter(take).flatMap(S => [[wide, `learn/${S.slug}.html`, [practice, figures]], [phone, `learn/${S.slug}.html`, [practice]]]), ...reviews.filter(take).flatMap(S => [wide, phone].map(c => [c, `${folder(S)}/${S.slug}.html`, [practice]])), ...site.playgrounds.filter(take).map(P => [wide, `playgrounds/${P.slug}.html`, [play]])];
  await Promise.all([1, 2, 3].map(async () => { while (jobs.length) { const [ctx, f, tests] = jobs.shift(), p = await ctx.newPage(), say = t => bad.push(`${f}${ctx === phone ? ' (phone)' : ''}: ${t}`); p.on('pageerror', e => say(e.message)); await p.goto(url + f); await p.evaluate(() => window.Reader && Reader.ready);
    for (const t of tests) { const r = await p.evaluate(t); done += r.n || 1; (r.out || r).forEach(say); } await p.close(); } }));
  await browser.close(); await close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-use: ${done} checks passed`);
})().catch(e => { console.error(bad.join('\n')); console.error(e); process.exit(1); });
