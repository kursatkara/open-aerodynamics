#!/usr/bin/env node
/* Runs the coupled solver of src/shared/viscous.js for the section on surrogate models, trains the networks of that section on the results, and
   writes both into src/shared/surrogates.js. NACA 4-digit airfoils with the largest camber at 0.4 c, Re = 3 million, transition fixed at 5% on both
   sides. An airfoil is given by its angle of attack in degrees, its camber m and its thickness t, both in parts of the chord.
     node tools/make-surrogates.js      about four minutes on four cores; run it after a change to viscous.js or mlp.js */
const path = require('path'), fs = require('fs'), os = require('os'), { Worker, isMainThread, parentPort } = require('worker_threads'), dir = path.join(__dirname, '../src/shared/');
const VI = require(dir + 'viscous.js'), AF = require(dir + 'airfoil.js'), NU = require(dir + 'numerics.js'), MLP = require(dir + 'mlp.js'), D = Math.PI / 180, { sqrt, abs, min } = Math;
const opt = { trips: [0.05, 0.05] }, RE = 3e6;
/* Inside the box of the training runs directly, elsewhere from an easier angle in steps that are halved where the iteration fails: near the stall a direct
   solution can end on another branch. */
function solve([a, m, t]) {
  const inside = a >= 0 && a <= 10 && m <= 0.06 && t >= 0.09 && t <= 0.18;
  for (const n of [160, 140, 180]) {
    const A = VI.airfoil(VI.outline(AF.naca(m, 0.4, t), n)); let q = null, b = a; if (inside) { q = A.solve(a * D, RE, opt); if (q.ok) return [q.cl, q.cd]; q = null; }
    for (const c of [2, 4, 0]) { const w = A.solve(c * D, RE, opt); if (w.ok) { q = w; b = c; break; } } if (!q) continue;
    let h = 0.5; for (let k = 0; k < 60 && abs(a - b) > 1e-9; k++) { const c = b + (a > b ? 1 : -1) * min(h, abs(a - b)), w = A.solve(c * D, RE, { ...opt, start: q.state }); if (w.ok && abs(w.cl - q.cl) < 0.15) { b = c; q = w; h = min(0.5, 2 * h); } else if ((h /= 2) < 0.03) break; } if (abs(a - b) < 1e-9) return [q.cl, q.cd];
  } return null;
}
if (!isMainThread) parentPort.on('message', ([i, q]) => parentPort.postMessage([i, solve(q)]));
else (async () => {
  const pool = Array.from({ length: min(4, os.cpus().length) }, () => new Worker(__filename));
  const all = P => new Promise(ok => { const out = []; let k = 0, left = P.length; pool.forEach(w => { w.removeAllListeners('message'); const next = () => { if (k < P.length) w.postMessage([k, P[k++]]); }; w.on('message', ([i, r]) => { out[i] = r && [...P[i], +r[0].toFixed(4), +(1e4 * r[1]).toFixed(2)]; if (!--left) ok(out); else next(); }); next(); }); });      // drag in counts
  const halton = (i, b) => { let f = 1, r = 0; for (; i; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; }, box = u => [+(10 * u[0]).toFixed(2), +(0.06 * u[1]).toFixed(4), +(0.09 + 0.09 * u[2]).toFixed(4)], list = (n, g) => Array.from({ length: n }, (_, i) => g(i)), rand = NU.random(7);
  const asked = [...list(320, i => box([halton(i + 1, 2), halton(i + 1, 3), halton(i + 1, 5)])), ...list(80, () => box([rand(), rand(), rand()]))], got = await all(asked), train = got.slice(0, 320).filter(Boolean), test = got.slice(320).filter(Boolean), lost = asked.filter((_, i) => !got[i]); console.log('runs', train.length, test.length, 'without a solution', lost.length);
  const family = (await all(list(88, i => { const k = Math.floor(i / 11) + 21; return [i % 11, ...box([0, halton(k, 2), halton(k, 3)]).slice(1)]; }))).filter(Boolean); console.log('family', family.length);
  const FOILS = { '0012': [0, 0.12], '2412': [0.02, 0.12], '4415': [0.04, 0.15], '6409': [0.06, 0.09], '9406': [0.09, 0.06], '2421': [0.02, 0.21] }, angles = list(23, i => i - 6), P = Object.entries(FOILS).flatMap(([, [m, t]]) => angles.map(a => [a, m, t])), F = await all(P), foils = Object.fromEntries(Object.keys(FOILS).map((k, i) => [k, F.slice(23 * i, 23 * i + 23).map(q => q && [q[0], q[3], q[4]]).filter(Boolean)])); console.log('polars', F.filter(Boolean).length, 'of', F.length);
  const scale = q => [q[0] / 5 - 1, q[1] / 0.03 - 1, (q[2] - 0.135) / 0.045], fit = (T, k, seed, h = 8) => { const y = T.map(q => q[k]), n = T.length, m = y.reduce((s, v) => s + v, 0) / n, s = sqrt(y.reduce((a, v) => a + (v - m) ** 2, 0) / n), N = MLP.make([3, h, 1], seed); MLP.fit(N, T.map(scale), y.map(v => [(v - m) / s]), 100, 1e-3); return { m: +m.toPrecision(7), s: +s.toPrecision(7), p: Array.from(N.p, v => +v.toFixed(4)) }; };
  const three = T => ({ l: [1, 2, 3].map(z => fit(T, 3, z)), d: [1, 2, 3].map(z => fit(T, 4, z)) }), mean = (L, q) => L.reduce((s, N) => s + N.m + N.s * MLP.run({ n: [3, 8, 1], p: N.p }, scale(q))[0], 0) / L.length;
  const best = (E, B) => { let b = [-1]; const n = 40; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) { const q = [i, j, k].map((v, c) => +(B[c][0] + (B[c][1] - B[c][0]) * v / n).toFixed(5)), d = mean(E.d, q); if (d > 20) { const v = mean(E.l, q) / d * 1e4; if (v > b[0]) b = [v, ...q]; } } return b; };
  const IN = [[0, 10], [0, 0.06], [0.09, 0.18]], OUT = [[0, 14], [0, 0.09], [0.06, 0.21]], sizes = [20, 40, 80, 160, train.length], nets = {}, optima = [];
  for (const n of sizes) { const E = nets[n] = three(train.slice(0, n)); for (const [w, B] of [['in', IN], ['out', OUT]]) { const o = best(E, B); optima.push([n, w, +o[0].toFixed(1), ...o.slice(1)]); } }
  const seen = await all(optima.map(o => o.slice(3))); optima.forEach((o, i) => o.push(seen[i] ? +(1e4 * seen[i][3] / seen[i][4]).toFixed(1) : null)); console.log(optima.map(o => o.join(' ')).join('\n'));
  // from 20 runs on, the optimum is computed with the solver, added to the data, and the networks are trained again
  let T = train.slice(0, 20); const loop = []; for (let k = 0; k < 8; k++) { const o = best(three(T), IN), [r] = await all([o.slice(1)]); loop.push([T.length, +o[0].toFixed(1), ...o.slice(1), r ? +(1e4 * r[3] / r[4]).toFixed(1) : null]); if (r) T = [...T, r]; } console.log(loop.map(o => o.join(' ')).join('\n')); pool.forEach(w => w.terminate());
  require('./seal.js').write(dir + 'surrogates.js', `/* Written by tools/make-surrogates.js with viscous.js and mlp.js. Do not edit. Each run is [α in degrees, camber m, thickness t, cl, drag in counts],
   1 count = 0.0001. train, test: runs in the box 0..10 degrees, m = 0..0.06, t = 0.09..0.18; lost: where the solver found no solution. family: 8 airfoils
   at 11 angles. foils: polars [α, cl, counts]. nets[n]: three networks for lift (l) and three for drag (d) from the first n runs of train, each with one
   hidden layer of 8 units: value = m + s * output. optima: [n, box, predicted lift/drag, α, m, t, lift/drag from the solver]; the box "out" is 0..14
   degrees, m = 0..0.09, t = 0.06..0.21. loop: [runs, predicted, α, m, t, solver], where each optimum is added to the runs before the next training. */
const SURR = ${JSON.stringify({ train, test, lost, family, foils, nets, optima, loop }).replace(/"(train|test|lost|family|foils|nets|optima|loop)":/g, '\n$1: ')} };
if (typeof module !== 'undefined') module.exports = SURR;\n`.replace('} };\nif', '};\nif'));
})();
