/* Every number quoted in this section, written as {{v:name}}. tools/numbers/jets-and-actuators.js checks them by another route. */
module.exports = ({ FIG, CT }) => {
  const { f, jets: { FREQ, LB } } = FIG, { PI, sqrt } = Math, RD = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const V = 60, U = 200, b = 0.001, c = 1, q = 0.6 * V * V, m = 1.2 * U * b; put('e1.m', m, 2); put('e1.J', m * U, 0); put('e1.q', q * c, 0); put('e1.c', m * U / q, 3); put('e1.P', m * U * U / 2 / 1000, 1); put('e1.def', 1.2 * V * V * 0.002, 1); put('e1.ex', m * (U - V), 0); put('e1.cP', m * U * U / 2 / (q * V), 3); }
  { const j = CT.flapped(1, 0, 45 * RD); put('e2.cl', j.cl, 2); put('e2.r', j.react, 2); put('e2.g', j.cl / j.react, 1); put('e2.s', CT.spence(1)[1] * 45 * RD, 2); put('e2.la', CT.spence(1)[0], 2); put('e2.ld', CT.spence(1)[1], 2); }
  put('t.err', 100 * Math.max(...[0.5, 1, 2, 3, 4].map(c => Math.abs(CT.jet(c).ld / CT.spence(c)[1] - 1))), 1); put('t.err1', 100 * (1 - CT.jet(0.1).ld / CT.spence(0.1)[1]), 0);
  put('e3.dp', 48 / 0.02, 0); put('e3.cp', 48 / 0.02 / 2160, 1);
  FREQ.forEach((q, i) => put('f.m' + i, q[0], 2)); put('f.k', FREQ[2][1] / FREQ[2][0], 0); put('f.22', 0.015 * LB, 1);
  { const T = 293 / (1 + 0.2 * 0.627 ** 2), U = 0.627 * sqrt(1.4 * 287 * T); put('e4.U', U, 0); put('e4.St', 350 * 0.00635 / U, 4); put('e4.n', U / 350 / 0.00635, 0); }
  { const V = 40, q = 0.6 * V * V * 0.8, J = 0.05 * q; put('p1.J', J, 1); put('p1.U', sqrt(J / 1.2 / 0.0008), 0); put('p1.m', J / sqrt(J / 1.2 / 0.0008), 3); }
  { const s = CT.spence(0.5); put('p2.la', s[0], 2); put('p2.ld', s[1], 2); put('p2.cl', s[0] * 4 * RD + s[1] * 30 * RD, 2); put('p2.r', 0.5 * 34 * RD, 2); }
  put('p3.R', 1000 * 30 / 1500, 0); put('p3.b', 30 / 1.2 / 150 ** 2 * 1000, 2);
  put('p4.f', FREQ[2][1] / FREQ[2][0] * 3, 0); put('p4.F', FREQ[2][1] / FREQ[2][0] * 3 * 0.25 / 50, 2);
  put('p5.cl', 2 * sqrt(PI * 0.04) * 40 * RD, 2); put('p5.g', 2 * sqrt(PI / 0.04), 1);
  { const P = u => 0.03 / 2 / 0.7 * u; put('p6.a', P(4) * 1000, 1); put('p6.b', P(2) * 1000, 1); }
  return v;
};
