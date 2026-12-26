#!/usr/bin/env node
/* A check of the simple model of the section on nose bluntness: the same edge of the layer (nose.js), but the growth of each wave from the
   stability equations at the Mach number and temperature of each place, not from the table. Pr = 0.70 as in the published calculation.
     node tools/numbers/blunt-cone-direct.js 65000      one nose Reynolds number: prints the places where N = 4.5 and N = 10 are reached
   The results are kept in receptivity-and-nose-bluntness.json. About a minute for each nose. */
const path = require('path'), at = f => path.join(__dirname, '../../src/shared', f); globalThis.WAVES = require(at('waves.js'));
const NOSE = require(at('nose.js')), MACK = require(at('mack.js')), Rn = +process.argv[2], to = Rn > 1e5 ? 5e7 : Rn > 5e4 ? 3e7 : 2e7;
const l = NOSE.along(NOSE.flow({}), Rn, to, 90).filter(e => e.M > 3.6), Fs = Array.from({ length: 28 }, (_, i) => 0.3e-4 * 1.07 ** i), env = l.map(() => 0);
for (const F of Fs) {
  let N = 0, was = null; l.forEach((e, i) => {
    const L = MACK.layer({ M: Math.round(e.M * 50) / 50, Te: Math.round(e.T / 2) * 2, Pr: 0.7 }), R = Math.sqrt(e.X * e.re / 3), om = F * e.nu / e.u ** 2 * R, s = om * L.delta; let g = s < 3.4 ? 0 : -0.004;      // far from the peak of the second mode the waves do not grow
    if (s > 0.6 && s < 3.4) { let best = -0.003; for (const c of s > 1.7 ? [0.92, 0.94] : [0.89, 0.91]) for (const ai of s > 1.7 ? [-0.0035, -0.001] : [-0.0004]) { const a = MACK.space(L, { R, om }, [om / c, ai]); if (a && isFinite(a[0]) && om / a[0] > 0.85 && om / a[0] < 0.985 && Math.abs(a[1]) < 0.02) best = Math.max(best, -a[1]); } g = best; }
    const v = 3 * R * g; if (was != null) N = Math.max(0, N + (v + was) / 2 * Math.log(e.X / l[i - 1].X)); was = v; env[i] = Math.max(env[i], N);
  });
}
const reach = c => { const i = env.findIndex(v => v >= c), t = (c - env[i - 1]) / (env[i] - env[i - 1]); return +(l[i - 1].X * (l[i].X / l[i - 1].X) ** t / 1e6).toFixed(2); };
console.log(JSON.stringify({ Rn, N4: reach(4.5), N10: reach(10) }));
