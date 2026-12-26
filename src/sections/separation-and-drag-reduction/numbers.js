/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/separation-and-drag-reduction.js compares them with independent calculations. */
module.exports = ({ FIG, BL }) => {
  const { f, sepa: { slow, cooke, turn } } = FIG, { sqrt, PI, atan } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  const lim = (n, x) => { put('h.x' + n, x, 2); put('h.u' + n, 1 - x, 2); put('h.c' + n, 1 - (1 - x) ** 2, 2); }; lim('', BL.howarth.sep); lim('6', 0.8 * slow(0.8, 1e6, 0.0001, 400).off); lim('7', 0.8 * slow(0.8, 1e7, 0.0001, 400).off);
  put('e1.u', 1 / 1.3, 3); put('e1.l', 1 - 1 / 1.3, 3); { const q = 0.6 * 3600 * PI * 0.0427 ** 2 / 4, m = 0.0459; put('e2.q', q, 2); put('e2.a', q / 2, 2); put('e2.b', q / 4, 2); put('e2.c', q / 2 / m, 0); put('e2.d', q / 4 / m, 0); put('e2.R', 60 * 0.0427 / 1.5e-5 / 1e5, 1); } put('e3.c', 6 / 0.007, 0);
  put('e4.m', 0.12, 2); put('e4.P', 0.06 * 3600 / 0.6, 0); put('e4.D', 7.2, 1); put('e5.a', 15 * 35 / 7.4, 0); put('e5.b', 150, 0);
  { const c = cooke(-0.05), t = c.g0 / c.fw; put('k.a', Math.abs(turn(0.2, 1)), 1); put('k.b', turn(-0.05, 1), 1); put('k.f', c.fw, 3); put('k.g', c.g0, 3); put('k.t', t, 2); put('k.B', atan(t) * D, 1); put('k.d', atan(t) * D - 45, 1); }
  put('e8.l', 6 / 2800, 5); put('e8.p', 100 * (1 - 6 / 2800 / 0.0082), 0); put('e8.q', 100 * (1 - 6e-5 / 0.0037), 0);
  put('p1.R', 1.2, 1); put('p1.D', 135 * 1.44, 1); put('p2.D', 25.92, 1); put('p2.P', 0.04 * 25.92 * 12, 1); put('p3.d', 0.6, 2); { const u = 80 * sqrt(0.0014); put('p4.u', u, 2); put('p4.s', 15 * 15 / u, 0); } put('p5.e', atan(2) * D, 1); put('p5.w', atan(2 * 0.5705 / 1.2326) * D, 1); put('p6.c', 0.0012 + 0.7 * 0.0059, 5); put('p6.r', 100 * 0.3 * 0.0059 / 0.0071, 0);
  return v;
};
