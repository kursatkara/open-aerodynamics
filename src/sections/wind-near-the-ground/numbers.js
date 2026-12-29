/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/wind-near-the-ground.js compares them with independent calculations. */
module.exports = ({ FIG, WIND, SIMERR }) => {
  const { f } = FIG, { log, sqrt, PI, sin, exp } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, W = WIND, sp = (z, U, zr, z0, L) => W.speed(z, { U, zr, z0, L });
  W.GROUND.forEach(([, z0], i) => put('a.' + i, W.alpha(30, z0), 2)); { const u = sp(80, 6, 10, 0.01); put('e1.u', u, 1); put('e1.p', (u / 6) ** 3, 1); }
  { const u = sp(2, 8, 10, 0.05), I = W.alpha(10, 0.05), J = W.alpha(2, 0.05); put('e2.a', 100 * I, 0); put('e2.s', 8 * I, 2); put('e2.u', u, 2); put('e2.b', 100 * J, 0); put('e2.t', u * J, 2); } put('g.d', W.peak(600, 0.2), 1);
  { const u = sp(50, 7, 10, 0.05), I = W.alpha(50, 0.05); put('e3.a', 7 * (1 + 3 * W.alpha(10, 0.05)), 1); put('e3.u', u, 1); put('e3.i', I, 3); put('e3.b', u * (1 + 3 * I), 1); }
  put('e4.a', sp(80, 4, 10, 0.05), 1); put('e4.b', 4 * (log(1600) + 8) / (log(200) + 1), 1); { const d = W.inner(500, 0.5); put('e5.d', d, 0); put('e5.t', d / 10, 1); } { const a = sp(100, 8, 10, 0.03); put('e6.a', a, 1); put('e6.b', sp(10, a, 100, 0.5), 1); }
  { const q = W.above(8, 4, 2); put('e7.s', 100 * q, 1); put('e7.h', 8760 * q, 0); put('e7.c', W.cube(2), 2); } put('k.s', sqrt(105 / 33 * 1.5), 2); put('e8.t', 44, 0); put('e8.l', 440, 0); put('e8.h', 2.5, 1);
  { const c = 2 * 7.29e-5 * sin(40 * PI / 180), d = 0.2 * 0.5 / c; put('e9.f', c * 1e5, 2); put('e9.d', d, 0); put('e9.s', d / 10, 0); }
  { const u = 0.4 * 2 / log(4), z0 = 10 / exp(0.4 * 7 / u); put('p1.u', u, 3); put('p1.z', z0, 3); } { const a = log(9 / 6.5) / log(5); put('p2.a', a, 3); put('p2.u', 9 * (120 / 50) ** a, 1); } { const I = W.alpha(30, 0.05); put('p3.i', 100 * I, 1); put('p3.g', 12 * (1 + 3.5 * I), 1); }
  put('p4.i', 100 * 1.8 / 9, 0); put('p4.g', (14.4 / 9 - 1) / 0.2, 1); put('p5.u', 3 * (log(1000) + 5 * 0.5) / (log(200) + 5 * 0.1), 1); put('p5.n', sp(50, 3, 10, 0.05), 1); { const q = exp(-PI / 4 * (5 / 3.5) ** 2); put('p6.s', 100 * q, 1); put('p6.h', 8760 * q, 0); }
  { const E = SIMERR.abl4, r = (s, a) => 100 * Math.max(...s.map((q, i) => q / a[i])); put('l.u', r(E.sU, E.U), 1); put('l.s', r(E.suu, E.uu), 0); }
  return v;
};
