/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/receptivity-and-nose-bluntness.js compares them with independent calculations. */
module.exports = ({ MODES, NOSE, FIG }) => {
  const { f, nb: { flow, cone, ratio, PUB } } = FIG, { log, exp, sin, sqrt } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, ps = ['a', 'b', 'c', 'd', 'e'];
  put('m.f', 7 / 6, 2); put('m.s', 5 / 6, 2); put('m.F', MODES.Q[0][1], 2); put('m.S', MODES.S[0][1], 2); { const b = MODES.S.reduce((a, q) => (q[2] > a[2] ? q : a)); put('m.R', b[0], 0); put('m.c', b[1], 2); }
  /* Example 1 and the figure: transition level 0.1, coefficient 4 */
  { const N = e => log(0.1 / (4 * e)), a = cone(0).at(N(1e-6)), b = cone(0).at(N(1e-4)); put('e1.q', N(1e-6), 1); put('e1.n', N(1e-4), 1); put('e1.d', log(100), 1); put('e1.x', a.X / 1e6, 1); put('e1.y', b.X / 1e6, 1); put('e1.r', b.X / a.X * 100, 0); }
  /* the blunt cone */
  const q = flow(); put('b.l', NOSE.loss(36), 4); put('b.L', 1 / NOSE.loss(36), 0); put('b.M', q.blunt.M, 2); put('b.S', q.sharp.M, 2); put('b.p', q.p, 2); put('b.u', q.blunt.u, 2); put('b.r', q.blunt.rho, 2); put('b.R', q.blunt.re, 2); put('b.Q', q.sharp.re, 2); put('b.k', q.sharp.re / q.blunt.re, 0); put('b.b', q.b * 180 / Math.PI, 1);
  { let lo = 0.5, hi = 6; for (let i = 0; i < 60; i++) { const y = (lo + hi) / 2; if (q.edge(y).M < 4.8) lo = y; else hi = y; } const e = q.edge(lo), K = (lo * lo * sqrt(3 * e.re) / (2 * sin(q.th) * e.rho * e.u * NOSE.FLOW)) ** (2 / 3); put('w.y', lo, 1); put('w.K', K, 1); put('w.m', NOSE.FLOW, 1); const Rn = 25.6e6 * 0.00127, X = K * Rn ** (1 / 3); put('e2.n', Rn / 1000, 1); put('e2.r', X, 0); put('e2.x', X * 1.27, 0); put('e2.2', 2 ** (4 / 3), 1); const r3 = 65000; put('e2.y', K * r3 ** (1 / 3) * 2.54, 0); }
  /* the shift of transition: this model against the published calculation */
  PUB.forEach((p, i) => { if (i < 2) return; put(`t.${ps[i]}4`, ratio(p[0], 4.5), 2); put(`t.${ps[i]}10`, ratio(p[0], 10), 2); });
  // the same with the stability equations solved at each place: results of tools/numbers/blunt-cone-direct.js for the noses 0, 32500, 65000 and 130000
  { const N4 = [3.69, 8.1, 14.23, 26.58], N10 = [11.96, 16.7, 24.17, 40.12]; ['c', 'd', 'e'].forEach((k, i) => { put(`d.${k}4`, N4[i + 1] / N4[0], 2); put(`d.${k}10`, N10[i + 1] / N10[0], 2); }); put('d.x', N10[0], 1); }
  put('t.x', cone(0).at(10).X / 1e6, 1);
  /* Example 3 */
  { const N = C => log(0.1 / (C * 1e-6)); put('e3.a', N(4.23), 1); put('e3.b', N(1.85e-3), 1); put('e3.d', log(4.23 / 1.85e-3), 1); put('e3.k', 4.23 / 1.85e-3, 0); }
  /* practice */
  put('p1.f', 1 + 1 / 7, 3); put('p1.s', 1 - 1 / 7, 3); put('p1.l', (1 + 1 / 7) * 900 / 200, 2); put('p1.k', (1 - 1 / 7) * 900 / 200, 2);
  put('p2.d', log(30), 2); put('p2.n', 11 - log(30), 1);
  { const l = NOSE.loss(64), P = l * 13.8 ** 3.5, g = (P / 1.9) ** (1 / 3.5); put('p3.l', l, 5); put('p3.P', P, 1); put('p3.g', g, 2); put('p3.M', sqrt(5 * (g - 1)), 2); }
  put('p4.a', 2 ** (4 / 3), 2); put('p4.b', 2 ** (1 / 3), 2);
  put('p5.n', log(0.1 / 1.85e-8), 1); put('p5.a', 1.85e-8 * exp(10) * 1e4, 1);
  put('p6.a', 1.3e5 / 30e6 * 1000, 1); put('p6.b', 1.3e5 / 5e6 * 1000, 0);
  return v;
};
