/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/laminar-boundary-layers.js compares them with independent calculations. */
module.exports = ({ FIG, BL }) => {
  const { f, sol } = FIG, { sqrt, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, B = sol(0), S1 = sol(1), Ss = sol(BL.SEP);
  put('b.H', B.H, 2); put('b.f', B.fw, 4); { const V = 12, L = 0.4, nu = 1.51e-5, R = V * L / nu, t = 0.5 * 1.2 * V * V * 0.664 / sqrt(R); put('e2.R', R / 1e5, 2); put('e2.d', 4.91 * L / sqrt(R) * 1e3, 2); put('e2.t', t, 3); put('e2.D', 4 * 0.12 * t, 3); put('e2.g', 4 * 0.12 * t / 9.81 * 1e3, 1); }
  put('e3.x', BL.howarth.sep, 3); put('e3.u', 100 * BL.howarth.sep, 0); put('s.f1', S1.fw, 4); put('s.H1', S1.H, 2); put('s.m', BL.SEP, 4); put('s.Hs', Ss.H, 1); put('s.th1', S1.th, 3); put('s.tw', sqrt(0.075), 3);
  put('c.T3', 2.8, 1); put('c.d3', (4.91 + 0.477 * 9) / 4.91, 1); put('c.d6', (4.91 + 0.477 * 36) / 4.91, 1); const T = r => 216.7 * (1 + r * 0.8); put('e4.a', T(0.84), 0); put('e4.b', T(0.89), 0); put('e4.c', T(1), 0);
  put('e5.a', 1e6 ** -0.375, 4); put('e5.am', 1e6 ** -0.375 * 1e3, 1); put('e5.b', 1e6 ** -0.625 * 1e4, 2); v['e5.b'] = f(1e6 ** -0.625, 5); put('e5.bm', 1e6 ** -0.625 * 1e3, 2);
  put('p1.d', 4.91 * 600 / sqrt(4e5), 2); put('p1.s', 1.721 * 600 / sqrt(4e5), 2); put('p2.f', 2 ** 1.5, 2); put('p3.t', 2 / PI - 0.5, 4); put('p3.H', (1 - 2 / PI) / (2 / PI - 0.5), 2); put('p4.t', sqrt(0.075 * 1.5e-5 / 600) * 1e3, 4);
  { const z = (1 + 0.09 * 11 / 0.9) ** (-1 / 11); put('p5.z', z, 3); put('p5.x', 1 - z, 3); put('p5.u', z * z, 3); } put('p6.d', 500 * (4.91 + 0.477 * 25) / sqrt(2e6), 2);
  return v;
};
