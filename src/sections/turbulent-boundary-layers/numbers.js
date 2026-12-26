/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/turbulent-boundary-layers.js compares them with independent calculations. */
module.exports = ({ FIG, BL }) => {
  const { f, turb: { shape, BD } } = FIG, { sqrt, log, exp, log10 } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, K = 0.41, B = 5, q = shape(1000);
  put('i.R', 100 * Math.round(q.Rt / 100), 0); put('i.s', 1000 / q.U / (0.33206 * 4.91), 0); put('s.mm', 11 * 1.5e-5 / (50 * sqrt(0.0015)) * 1e3, 2); put('o.B', BD, 1);
  { const u = 70 * sqrt(0.0015), l = 1.5e-5 / u, y = 1e-3 / l, p = log(Math.round(y)) / K + B; put('e1.u', u, 2); put('e1.l', l * 1e6, 1); put('e1.y', y, 0); put('e1.p', p, 1); put('e1.v', p * u, 1); put('e1.q', 100 * p * u / 70, 0); put('e1.s', 5 * l * 1e6, 0); put('e6.x', 50 * l * 1e3, 2); put('e6.z', 20 * l * 1e3, 2); put('e6.n', 0.1 / (1000 * l * l) / 1e6, 1); }
  { const R = 28 * 5.5 / 1.6e-5, a = 0.074 * R ** -0.2, b = BL.mixed(R, 2e6), D = c => 0.5 * 1.1 * 784 * 7 * c; put('e2.R', R / 1e6, 2); put('e2.a', a, 5); put('e2.b', b, 5); put('e2.D', D(a), 1); put('e2.E', D(b), 1); put('e2.p', 100 * (1 - b / a), 0); put('e2.x', 2e6 * 1.6e-5 / 28, 1); }
  { const u = 240 * sqrt(0.00095); put('e3.u', u, 1); put('e3.k', 5 * 3.5e-5 / u * 1e6, 0); }
  const cell = (V, x, nu) => { const R = V * x / nu, c = 0.0592 * R ** -0.2, u = V * sqrt(c / 2); return { R, c, u, y: nu / u, d: 0.37 * x * R ** -0.2 }; }; { const q = cell(45, 0.25, 1.5e-5), p = cell(50, 0.6, 1.5e-5); put('e4.R', q.R / 1e5, 1); put('e4.c', q.c, 5); put('e4.u', q.u, 2); put('e4.y', q.y * 1e6, 1); put('e4.d', q.d * 1e3, 1); put('e4.n', log(1 + 0.2 * q.d / q.y) / log(1.2), 0); put('p4.c', p.c, 5); put('p4.u', p.u, 2); put('p4.y', p.y * 1e6, 2); put('p4.z', p.y * 1e5, 3); }
  { const s = T => log(T) / K + 7.7, a = s(2000), b = s(20000); put('e5.a', a, 1); put('e5.b', b, 1); put('e5.c', 2 / a / a, 5); put('e5.d', 2 / b / b, 5); put('e5.p', 100 * (1 - (a / b) ** 2), 0); }
  { const g = u => u * (log(2e-3 * u / 1.5e-5) / K + B) - 30, d = u => log(2e-3 * u / 1.5e-5) / K + B + 1 / K, u1 = 1.2 - g(1.2) / d(1.2), u2 = u1 - g(u1) / d(u1); put('e7.f', g(1.2), 2); put('e7.d', d(1.2), 1); put('e7.u', u1, 2); put('e7.w', u2, 2); put('e7.y', 2e-3 * u2 / 1.5e-5, 0); }
  { const r = 4e6 ** 0.2, c = BL.schlichting(2e8), qd = 0.19 * 235 ** 2 / 1e3; put('p1.d', 740 / r, 1); put('p1.c', 0.0592 / r, 5); put('p2.c', c, 5); put('p2.q', qd, 2); put('p2.D', qd * 850 * c, 1); }
  { const p = exp(K * 13); put('p3.p', p, 0); put('p3.y', p * 1.5e-2, 2); put('p5.y', sqrt(2) / K, 2); const R = exp(K * (sqrt(800) - 7.7)); put('p6.R', R, 0); put('p6.d', R * 1e-2, 1); }
  return v;
};
