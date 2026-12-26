/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/damping-from-flight-data.js compares them with independent calculations. */
module.exports = ({ ENTRY, FIG }) => {
  const { f, data: { MODEL, TRUE, LONG, crit, shot, dev, info, plus, chain, cycle, part, about } } = FIG, { PI, sqrt, exp, log } = Math, { perD, inverse } = ENTRY, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  /* the shot of the first figure */
  { const { fit } = shot(30, 0.5, 3); put('s.C0', fit.p[3], 2); put('s.d0', dev(fit, 3), 2); put('s.d2', dev(fit, 4), 2); put('s.m%', 100 * dev(fit, 2) / 0.09, 1); put('s.chi', fit.chi2, 0); put('s.r', fit.cov[3][4] / dev(fit, 3) / dev(fit, 4), 2); }
  /* example 1: growth of one swing in the range and in flight */
  { const g = (k, i, K, CD, m) => PI * CD * K * sqrt(k * i / m); const kr = 1.2 * 0.00385 * 0.07 / (2 * 0.584), ir = 1.55e-4 / (0.584 * 0.0049), S = PI * 0.81 / 4, kf = 0.02 * S * 0.9 / 100, jf = 2.4 / 40.5; put('e1.kr', kr * 1e4, 2); put('e1.kf', kf * 1e4, 2); put('e1.ir', ir, 3); put('e1.jf', jf, 3); put('e1.r', 100 * (exp(g(kr, ir, 2, 1.58, 0.09)) - 1), 1); put('e1.f', 100 * (exp(g(kf, jf, 2, 1.5, 0.1)) - 1), 1); }
  /* example 2: how sure */
  { const s = about(30, 0.5, 8, LONG); put('e2.s', s, 3); put('e2.k', perD(MODEL).kI * 1e3, 2); put('e2.half', about(30, 0.5, 4, LONG), 3); }
  /* two shots */
  { const A = info(4), B = info(20), c = [A, B, plus(A, B)].map(inverse); put('t.a2', sqrt(c[0][2][2]), 3); put('t.b0', sqrt(c[1][1][1]), 3); put('t.c0', sqrt(c[2][1][1]), 3); put('t.c2', sqrt(c[2][2][2]), 3); }
  /* the posterior */
  { const c = chain(0.5, 3), A = c.out.map(cycle); put('b.mid', part(A, 0.5), 0); put('b.lo', part(A, 0.025), 0); put('b.none', 100 * A.filter(a => !isFinite(a)).length / A.length, 0); put('b.rate', 100 * c.rate, 0); put('b.true', cycle(TRUE), 1); put('b.lin', cycle(c.fit.p), 0); }
  /* simulation */
  put('n.C', 2 * 0.1 * 0.09, 3); put('n.D', 0.01 / (2 * 0.09), 3); put('n.us', 0.01 / (2 * 0.09) * 0.07 / 858 * 1e6, 1);
  { const wr = 1 / 0.08 ** 2, ws = 1 / (0.01 ** 2 + 0.06 ** 2); put('f.s', 1 / sqrt(wr + ws), 3); put('f.C', (0.3 * wr + 0.38 * ws) / (wr + ws), 3); put('f.wr', wr, 0); put('f.ws', ws, 0); put('f.naive', (0.3 * wr + 0.38 * 1e4) / (wr + 1e4), 3); put('f.sn', 1 / sqrt(wr + 1e4), 3); }
  /* practice */
  { const d = PI * 1.6 * 1.8 * sqrt(1.5e-4 * 0.06 / 0.12); put('p1.d', d, 4); put('p1.G', 100 * (exp(d) - 1), 1); put('p1.n', log(2) / d, 1); }
  { const n = 24 * (4 * 0.3 / (5.1e-3 * 10 * 2000 * 0.01)) ** 2; put('p2.n', n, 1); put('p2.h', 4 * n, 0); }
  { put('p3.C2', (-0.04 - 0.26) / ((2.56 - 0.16) / 4), 2); put('p3.C0', 0.26 + 0.5 * 0.04, 2); }
  { put('p4.f', 20 * sqrt((0.28 + 0.342) / 0.5), 1); put('p4.a', 20 * sqrt(0.28 / 0.5), 1); }
  { put('p5.x', 500 * 2e-4, 2); put('p5.t', 0.005 / 0.2 / 500 * 1e6, 0); }
  { const a = 1 / 0.06 ** 2, b = 1 / (0.01 ** 2 + 0.08 ** 2); put('p6.a', a, 0); put('p6.b', b, 0); put('p6.C', (0.1 * a + 0.2 * b) / (a + b), 3); put('p6.s', 1 / sqrt(a + b), 3); }
  { const s = x => sqrt(0.058 ** 2 + x * x * 0.137 ** 2 - 2 * x * 0.96 * 0.058 * 0.137), x = 0.96 * 0.058 / 0.137; put('p7.s', s(0.25), 3); put('p7.x', x, 3); put('p7.A', 20 * sqrt(x), 1); put('p7.min', s(x), 3); }
  { put('p8.r', 44 / 25, 2); put('p8.s', 0.5 * sqrt(44 / 25), 2); put('p8.C', 0.058 * sqrt(44 / 25), 3); put('p8.z', 19 / sqrt(50), 1); }
  put('crit', crit, 3);
  return v;
};
