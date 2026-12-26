/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/wind-tunnels-and-measurement.js compares them with independent calculations. */
module.exports = ({ FIG }) => {
  const { f, tunnels: { walls, t95 } } = FIG, { PI, sqrt, hypot } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const dp = 998 * 9.807 * 0.15, k = 1 - 1 / 81, V = sqrt(2 * dp / (1.225 * k)); put('e1.dp', dp, 0); put('e1.k', k, 4); put('e1.V', V, 1); put('e1.m', 1.225 * V * 0.8, 1); put('e1.err', 100 * (1 - sqrt(k)), 1); }
  { const V = sqrt(8000 / 0.909), M = V / 328.6; put('e2.V', V, 1); put('e2.Ve', sqrt(8000 / 1.225), 1); put('e2.M', M, 2); const c = m => m * m / 4 + m ** 4 / 40; put('e2.c', 100 * c(0.3), 1); put('e2.cV', 100 * (sqrt(1 + c(0.3)) - 1), 1); put('e2.cor', 100 * (1 - 1 / sqrt(1 + c(M))), 1); }
  { const x = [0.652, 0.648, 0.661, 0.655, 0.649], m = x.reduce((a, b) => a + b) / 5, s = sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / 4); put('e3.m', m, 3); put('e3.s', s, 4); put('e3.u', s / sqrt(5), 4); put('e3.U', t95(5) * s / sqrt(5), 3); }
  { put('e4.a', hypot(1, 0.25), 2); const a = 40 / 60, b = 1.2, c = 0.25, r = hypot(a, b, c); put('e4.L', a, 2); put('e4.q', b, 2); put('e4.S', c, 2); put('e4.r', r, 2); put('e4.u', 0.006 * r, 4); }
  { const W = walls(0.25, 0.12, 1, 0.01); put('e5.s', W.s, 5); put('e5.es', W.es, 5); put('e5.ew', W.ew, 5); put('e5.e', W.e, 5); put('e5.cl', W.cl, 3); put('e5.pc', 100 * (1 - W.cl), 1); }
  put('e6.T', 0.01 * 1e4, 0); put('e6.N', 1e4, 0); v['e6.N'] = '10 000';
  { const p = 0.99 * 0.6125 * 3600; put('p1.p', p, 0); put('p1.h', 1000 * p / (998 * 9.807), 0); }
  put('p2.V', sqrt(5000 / 0.736), 1); put('p2.Ve', sqrt(5000 / 1.225), 1);
  { const k = 0.6125 * 125000 * 0.96 / 1000; put('p3.k', k, 1); put('p3.a', k / 4, 1); put('p3.b', k / 4 * 1.6 ** 3, 1); }
  { const c = 12 / 270, r = hypot(100 / 60, 1, 0.2); put('p4.cd', c, 4); put('p4.a', 100 / 60, 2); put('p4.b', 1, 2); put('p4.c', 0.2, 2); put('p4.r', r, 2); put('p4.u', c * r / 100, 5); }
  { const s = PI * PI / 3 * 0.0016, w = 0.024; put('p5.s', s, 5); put('p5.w', w, 5); put('p5.e', 100 * (s + w), 2); put('p5.cd', 1.2 * (1 - 3 * s - 2 * w), 3); }
  put('p6.u', 15 / sqrt(1500), 3); put('p6.T', 0.04 * 22500, 0);
  return v;
};
