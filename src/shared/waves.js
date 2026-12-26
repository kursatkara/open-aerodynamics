/* ---------- growth of second-mode waves from the table in growth.js: interpolation, N factors, cooled and porous strips ---------- */
/* M and w are taken at the nearest value of the table. R = sqrt(Re_x) of the plate; on a sharp cone Re_x = 3 R² (Mangler). F = omega nu_e/u_e² */
if (typeof module !== 'undefined' && module.exports) globalThis.GROWTH = require('./growth.js');
const WAVES = (() => {
  const { log, exp, sqrt, min, max, abs, floor } = Math, G = GROWTH, near = (l, v) => l.reduce((a, b) => (abs(b - v) < abs(a - v) ? b : a));
  const set = (M, w) => G.set[`${near(G.M, M)},${near(G.w, w)}`], lR = G.R.map(R => log(R));
  // growth per thickness, -al_i delta
  function g(M, w, R, s) {
    const q = set(M, w).g, x = min(lR[lR.length - 1], max(lR[0], log(R))); let i = 0; while (i < lR.length - 2 && lR[i + 1] < x) i++; const t = (x - lR[i]) / (lR[i + 1] - lR[i]), k = (s - G.s[0]) / (G.s[1] - G.s[0]); if (k < 0) return 0; if (k >= G.s.length - 1) return G.low;
    const j = floor(k), u = k - j, at = r => r[j] + u * (r[j + 1] - r[j]); return ((1 - t) * at(q[i]) + t * at(q[i + 1])) / 1e4;
  }
  /* N factor of one frequency along the body: [[Re_x, N], ...]. wall(Re_x) gives the wall temperature at each place, a number or a function;
     the layer follows the local wall temperature at once. The wave starts where it first grows; where it has shrunk below its first amplitude the count starts again from there */
  function run({ M, w, F, cone = true, Rmax = 3000, n = 260, gain }) {
    const R0 = 300, out = [], k = cone ? 6 : 2, c = cone ? 3 : 1, wAt = typeof w === 'function' ? w : () => w; let N = 0, was = null, on = false; for (let i = 0; i <= n; i++) { const R = R0 + (Rmax - R0) * i / n, x = c * R * R, q = wAt(x), d = set(M, q).d; let a = g(M, q, R, F * R * d) / d; if (gain) a = gain(a, x, F * R * d, d); if (a > 0) on = true; const v = k * a; if (on && was != null) N = max(0, N + (v + was) / 2 * (Rmax - R0) / n); if (!on) N = 0; was = v; out.push([x, N]); } return out;
  }
  // the envelope over a list of frequencies and the place where it first reaches Ncr
  function envelope(o, Fs) { const l = Fs.map(F => run({ ...o, F })), e = l[0].map((q, i) => { let b = [-9, 0]; l.forEach((r, j) => { if (r[i][1] > b[0]) b = [r[i][1], Fs[j]]; }); return [q[0], b[0], b[1]]; }); return { curves: l, env: e }; }
  const reach = (env, Ncr) => { const i = env.findIndex(q => q[1] >= Ncr); if (i < 1) return null; const a = env[i - 1], b = env[i], t = (Ncr - a[1]) / (b[1] - a[1]); return { x: a[0] + t * (b[0] - a[0]), F: b[2] }; };
  return { set, g, run, envelope, reach, near: (M, w) => [near(G.M, M), near(G.w, w)] };
})();
if (typeof module !== 'undefined') module.exports = WAVES;
