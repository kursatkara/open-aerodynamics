/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/trusting-a-simulation.js compares them with independent calculations. */
module.exports = ({ FIG, TRUST, CHAN }) => {
  const { f } = FIG, { sqrt, log, exp } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, u = TRUST.record(), w = u.slice(600), n = w.length;
  const bias = t => 10 / 300 * exp(-t / 20) * (1 - exp(-15)); put('e1.s', 0.1 * TRUST.exact(3000, 0.1), 3); put('e1.a', bias(0), 3); put('e1.b', bias(30), 3); put('e1.c', bias(60), 4); put('w.t', TRUST.start(u) / 10, 0);
  { const s = 100 * TRUST.error(w, 1), t = 10 * TRUST.exact(n, 0.1); put('b.u', 100 / sqrt(18), 0); put('b.s', s, 2); put('b.t', t, 2); put('b.r', t / s, 1); }
  { const m = [1.31, 1.27, 1.35, 1.30, 1.28, 1.33, 1.29, 1.35], a = TRUST.mean(m), e = TRUST.error(m, 1); put('e2.m', a, 2); put('e2.s', e * sqrt(8), 3); put('e2.e', e, 4); put('e2.c', 2.36 * e, 2); }
  put('e3.d', 160 * log(10), 0); put('e3.s', 70 * log(10), 0); put('e4.s', 0.25 / sqrt(2), 3); put('e4.r', 12800 / 50, 0); put('e4.t', 4 * (10 / (0.25 / sqrt(2))) ** 2, 0);
  { const g = TRUST.orders({ s: 0.005 }).filter(x => x !== null).sort((a, b) => a - b), k = TRUST.orders({ s: 0.02 }); put('n.a', g[Math.floor(0.1 * (g.length - 1))], 1); put('n.b', g[Math.floor(0.9 * (g.length - 1))], 1); put('n.c', k.length / k.filter(x => x === null).length, 0); }
  put('e5.f', 1.312 - 0.028 / 3, 3); put('e5.s', sqrt(17) / 3 * 0.004, 4); put('e5.c', 0.028 / 3, 4); put('e5.r', 0.028 / sqrt(17) / 0.004, 1);
  { const D = g => { const C = CHAN[g], l = C.y.map((y, i) => [y / 5208.33, C.U[i] - log(y) / 0.384 - 4.27]).filter(q => q[0] > 0.15 && q[0] < 0.5); return l.reduce((a, b) => a + b[1], 0) / l.length; }, at = g => { const C = CHAN[g], i = C.y.findIndex(q => q > 520.833), t = (520.833 - C.y[i - 1]) / (C.y[i] - C.y[i - 1]); return C.uu[i - 1] + t * (C.uu[i] - C.uu[i - 1]); }; put('c.a', D('g24'), 2); put('c.b', D('g40'), 2); put('c.c', D('g72'), 2); put('c.f', at('g24'), 1); put('c.h', at('g72'), 1); }
  { const q = sqrt(0.015 ** 2 + 0.025 ** 2 + 0.02 ** 2); put('e6.e', -0.07, 2); put('e6.u', q, 3); put('e6.a', -0.07 - 2 * q, 2); put('e6.b', -0.07 + 2 * q, 3); }
  put('p1.a', 1152, 0); put('p1.b', 4608, 0); put('p2.m', 0.5, 2); put('p2.s', sqrt(0.0054 / 20), 4); put('p3.s', 0.01, 3); put('p3.r', 1.8, 1); put('p4.f', 6, 2); put('p4.s', sqrt(17) / 60, 3); put('p5.a', 0.07, 2); put('p5.b', sqrt(0.0013), 3); put('p6.a', -0.32, 2); put('p6.b', -0.08, 2);
  return v;
};
