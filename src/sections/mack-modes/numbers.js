/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/mack-modes.js compares them with independent calculations. */
module.exports = ({ GAS, MACK, GROWTH, FIG }) => {
  const { f, mm: { inside, mode, reachCone, layer } } = FIG, { PI, exp, sqrt, abs, log } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  const m = mode(); put('i.l', m.lam / m.L.delta, 1); put('i.g', exp(-m.al[1] * m.lam), 2);
  [2, 4, 6, 10].forEach(M => { const o = inside(M, 1), d = o.L.delta; put(`g${M}.y`, o.gip[0] / d, 2); put(`g${M}.c`, o.gip[1], 2); put(`g${M}.m`, o.wall, 2); if (o.ya) put(`g${M}.a`, o.ya / d, 2); });
  { const l = [5, 6, 7, 8].map(M => 2 * PI / inside(M, 1).al / layer(M, 1).delta); put('q.lo', Math.min(...l), 1); put('q.hi', Math.max(...l), 1); }
  { const l = 2.4 * 1.2; put('e1.l', l, 2); put('e1.f', 0.92 * 860 / l, 0); put('e1.h', l / 2, 1); }
  /* cold against insulated wall at Mach 6 and R = 2000, from the table */
  { const top = w => { const q = GROWTH.set[`6,${w}`], r = q.g[GROWTH.R.indexOf(2000)], g = Math.max(...r); return { g: g / 1e4, s: GROWTH.s[r.indexOf(g)], d: q.d }; }, a = top(1), c = top(0.2); put('c.g1', a.g, 3); put('c.g2', c.g, 3); put('c.d', a.d / c.d, 1); put('c.k', c.g / c.d / (a.g / a.d), 1); put('c.f', c.s / c.d / (a.s / a.d), 1); put('p6.a', a.d, 1); put('p6.c', c.d, 2); put('p6.s', a.s, 1); put('p6.t', c.s, 1); }
  /* the test cases of Malik */
  const of = (M, T0, tw = null) => MACK.layer({ M, Te: T0 / (1 + 0.2 * M * M), tw, Pr: 0.7 }), sh = (k, z, d) => { put(k + '.r', z[0], d); put(k + '.i', abs(z[1]), d); };
  sh('v1', MACK.time(of(0.5, 500 / 1.8), { R: 2000, al: 0.1 }, [0.0291, 0.0022]), 4); sh('v2', MACK.time(of(2.5, 600 / 1.8), { R: 3000, al: 0.06, be: 0.1 }, [0.0367, 0.0006]), 4); sh('v3', MACK.time(of(10, 4200 / 1.8), { R: 1000, al: 0.12 }, [0.1159, 0.0002]), 4); sh('v4', MACK.time(of(10, 4200 / 1.8, 0.1), { R: 2000, al: 0.105 }, [0.0975, 0.002]), 4);
  { const a = MACK.space(of(4.5, 1100 / 1.8), { R: 1500, om: 0.23 }, [0.254, -0.003]); sh('v5', a, 4); put('v5.d', 100 * (-a[1] / 0.0024921 - 1), 0); }
  { const top = o => { const L = MACK.layer({ M: 6, Te: 60, Pr: 0.72, ...o }); let b = 0, g = [2.4 / L.delta / 0.927, -0.0037]; for (let s = 2.2; s <= 2.6; s += 0.05) { const a = MACK.space(L, { R: 2000, om: s / L.delta }, [s / L.delta / 0.927, g[1]]); if (a && -a[1] > b) b = -a[1]; } return 1000 * b; }; put('s.a', top({}), 2); put('s.b', top({ Pr: 0.7 }), 2); put('s.c', top({ Te: 80 }), 2); }
  /* with a bulk viscosity of 0.8 mu, from the matrix solver (tools/numbers/mack-modes.py), because mack.js has none */
  put('v5.b', 0.0024921, 4); put('s.d', 3.5104, 2);
  { let lo = 2, hi = 3; for (let i = 0; i < 12; i++) { const M = (lo + hi) / 2; if (inside(M, 1).wall > -1) lo = M; else hi = M; } put('g.o', lo, 1); }
  /* the cone: from values at the edge to those of the free stream */
  { const q = GAS.coneShock(6, 5 * PI / 180, 1.4), Me = q.Mc, T1 = 72 * (1 + 0.2 * Me * Me) / 8.2, mu = T => T ** 1.5 / (T + 110.4), t = 72 / T1, p = q.pc1, r = p * Me / 6 / sqrt(t) * mu(T1) / mu(72), e = reachCone(); put('k.M', Me, 2); put('k.r', r, 3); put('k.x', e.x, 1); put('k.X', e.x / r, 1); put('k.F', e.F, 2); put('k.G', e.F * r * Me / 6 * sqrt(t), 2); }
  /* practice */
  put('p1.l', 3.6, 1); put('p1.f', 0.92 * 900 / 3.6, 0);
  { const T = 1 + sqrt(0.72) * 9.8; put('p2.T', T, 2); put('p2.a', sqrt(T), 2); put('p2.m', -0.94 * 7 / sqrt(T), 2); put('p2.c', -0.94 * 7 / sqrt(2), 2); }
  { const J = (m => 0.5 * (m * sqrt(m * m - 1) - log(m + sqrt(m * m - 1))))(2.12), I = 0.52 / 1.12 * J; put('p3.J', J, 3); put('p3.I', I, 3); put('p3.a', PI / 2 / I, 2); put('p3.l', 4 * I, 2); }
  put('p4.A', exp(6), 0); put('p4.x', 200, 0);
  { const R = 2.4 / (19.5 * 0.7e-4); put('p5.R', R, 0); put('p5.x', 3 * R * R / 1e6, 2); }
  { const a = +v['p6.a'], c = +v['p6.c']; put('p6.f', (+v['p6.t'] / c) / (+v['p6.s'] / a), 2); put('p6.k', 200 * (+v['p6.t'] / c) / (+v['p6.s'] / a), 0); }
  return v;
};
