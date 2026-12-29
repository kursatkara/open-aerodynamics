/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/buildings-in-the-wind.js compares them with independent calculations. */
module.exports = ({ FIG, BLUFF, BLES, SIMERR }) => {
  const { f } = FIG, { exp, PI, sqrt, log } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, q = U => 0.5 * BLUFF.RHO * U * U, C = BLES.cube, T = BLES.tower, ray = (u, m) => exp(-PI / 4 * (u / m) ** 2);
  put('c.n', C.n, 0); put('c.j', C.n / C.z0, 0); put('c.s', C.stag, 2); put('c.r', C.wake, 1); v['c.t'] = C.roof ? f(C.roof, 1) : 'none';
  put('e1.q', q(30), 0); put('e1.f', 1.8 * q(30) * 3, 0); put('e1.g', q(30) * 3, 0);
  { const B = BLUFF.base({ h: 100, b: 30, U: 35, a: 0.2, cf: 1.3 }); put('e2.q', q(35), 0); put('e2.f', B.F / 1e6, 2); put('e2.m', B.M / 1e6, 0); put('e2.r', 2 ** 2.4, 1); put('e2.g', 1 + 7 * 0.19, 1); put('e2.p', B.F / 1e6 * (1 + 7 * 0.19), 1); }
  { const f1 = BLUFF.first(300); put('e3.a', 10, 0); put('e3.f', f1, 3); put('e3.b', f1 * 40 / 0.12, 0); put('e3.c', f1 * 20 / 0.12, 0); }
  put('t.z', T.z * 25, 1); put('t.max', T.max, 1); put('t.roof', T.roof, 1); put('t.low', T.roof / T.max, 2); v['t.area'] = f(100 * T.area, 0) + '%'; put('t.st', T.st, 2); put('t.cyc', T.cycles, 0);
  put('e4.a', 100 * ray(5, 3), 0); put('e4.b', 100 * ray(5, 4.5), 0); { const fr = 0.1 * 20 / 25; put('e5.f', fr, 2); put('e5.n', 600 * fr, 0); put('e5.t', 200 / fr / 60, 0); put('e5.m', 200 / (0.1 * 10 / 0.1), 0); }
  put('s.bc', 100 / 36, 1); put('s.bt', 100 * 400 / 9600, 1); v['s.lc'] = '2.5h, 5h'; v['s.lt'] = '1.4h, 1h'; v['s.oc'] = f(C.behind, 0) + 'h'; v['s.ot'] = f(T.behind, 1) + 'h'; put('s.k', 2, 0);
  put('e6.a', 60 * 8e3 / 1e6, 2); put('e6.b', 2820 * 125 / 1e6, 2); put('e6.c', 0.8325, 2); put('e6.d', 2880 * 8e3 / 1e6, 0);
  put('p1.q', q(25), 0); put('p1.f', q(25) * 0.12, 1); put('p1.m', q(25) / 9.81, 1); { const B = BLUFF.base({ h: 60, b: 20, U: 28, a: 0.25, cf: 1.3 }); put('p2.f', B.F / 1e3, 0); put('p2.m', B.M / 1e6, 1); } put('p3.u', 3.75, 2); put('p3.f', 8, 0);
  { const a = (2 * PI * 0.2) ** 2 * 0.08; put('p4.a', a, 3); put('p4.g', a / 9.81e-3, 1); } put('p5.s', 100 * ray(5, 4.2), 0); { const u = 5 * sqrt(PI / 4 / log(5)); put('p5.u', u, 2); put('p5.r', u / 2.8, 2); } put('p6.b', 100 / 66, 1); put('p6.n', 1.056, 2);
  { const E = SIMERR, sd = i => { const l = [E.pub.cube[i], ...E.cube.v.map(q => q[i])], m = l.reduce((a, b) => a + b, 0) / l.length; return sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / (l.length - 1)); }; put('c.e1', sd(1), 1); put('c.e2', sd(2), 1); }
  return v;
};
