/* Every number quoted in this section, written as {{v:name}}. tools/numbers/gusts.js checks them by another route. */
module.exports = ({ FIG, UN }) => {
  const { f, gust: { CRAFT, sharp, rise, response, pass, sizeS } } = FIG, { PI, atan, max, sqrt } = Math, RD = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  CRAFT.forEach((c, i) => { put('n' + i, sharp(c), 2); put('g' + i, c[5] / c[2], 3); put('a' + i, atan(c[5] / c[2]) / RD, 1); });
  { const m = 2 * 800 / (1.1 * 1.5 * 4.8 * 9.81), K = 0.88 * m / (5.3 + m); put('e2.m', m, 1); put('e2.K', K, 2); put('e2.n', K * sharp(CRAFT[1]), 2); }
  put('k.2', UN.kussner(2), 2); put('k.10', UN.kussner(10), 2); put('w.2', UN.wagner(2), 2); { let a = 8, b = 20; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (UN.kussnerExact(m) < 0.9) a = m; else b = m; } put('k.90', a / 2, 0); }
  put('c20', max(...rise(20).map(q => q[1])) / 2 / PI, 2); put('p20', 0.88 * 20 / 25.3, 2);
  { const k = PI * 0.3 / 1.5; put('e3.k', k, 3); put('e3.S', sizeS(k), 3); put('e3.cl', 2 * PI * 0.1 * sizeS(k), 3); put('e3.q', 2 * PI * 0.1, 3); put('e3.l', 1 / sqrt(1 + 2 * PI * k), 3); }
  { const R = pass(0.8, 0.25), l = R.cl.filter((q, i) => R.t[i] > 4); put('v.min', Math.min(...l), 2); put('v.max', max(...l), 2); }
  [1, 5, 20, 100].forEach(L => put('r' + L, response(L), 2)); put('e4', 2 * PI * 0.12 * response(5), 3); put('e4.q', 2 * PI * 0.12, 3);
  put('p1.G', 4 / 12, 3); put('p1.a', atan(1 / 3) / RD, 1);
  { const m = 2 * 5000 / (0.6 * 4 * 5.2 * 9.81), K = 0.88 * m / (5.3 + m), n = 0.6 * 200 * 5.2 * 12 / 10000; put('p2.m', m, 1); put('p2.K', K, 3); put('p2.s', n, 3); put('p2.n', K * n, 3); }
  put('p3.f', UN.kussner(4), 3); put('p3.t', 4 / 60, 4);
  { const k = PI * 0.2 / 0.4; put('p4.k', k, 3); put('p4.S', 1 / sqrt(1 + 2 * PI * k), 3); put('p4.cl', 2 * PI * 0.08 / sqrt(1 + 2 * PI * k), 3); put('p4.x', sizeS(k), 3); }
  { const K = m => 0.88 * m / (5.3 + m); put('p5.a', K(15), 3); put('p5.b', K(30), 3); put('p5.r', K(30) / K(15) / 2, 3); }
  { put('p6.q', 2 * PI * 0.15, 3); put('p6.r', response(20), 3); put('p6.cl', 2 * PI * 0.15 * response(20), 3); }
  return v;
};
