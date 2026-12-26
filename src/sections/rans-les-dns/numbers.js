/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/rans-les-dns.js compares them with independent calculations. */
module.exports = ({ FIG, TURB, CHAN }) => {
  const { f } = FIG, { sqrt, log, log2, round } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sci = (x, d = 1) => { const e = Math.floor(Math.log10(x)); return `${f(x / 10 ** e, d)} × 10${String(e).split('').map(c => SUP[+c]).join('')}`; };
  const n8 = round(1 / TURB.cell(0.8)), n9 = round(1 / TURB.cell(0.9)); put('s.n', n8, 0); put('s.m', n9, 0); put('s.q', (n9 / n8) ** 3, 0);
  { const n = 0.09 * 36 / 0.53; put('e1.n', n, 1); v['e1.r'] = sci(n / 1.5e-5); const L = 6 ** 1.5 / 0.53, h = L / n8; put('e2.L', L, 1); put('e2.h', h, 1); put('e2.n', 1.6e6 / h ** 3 / 1e6, 2); put('e2.m', 1.6e6 / (L / n9) ** 3 / 1e6, 1); }
  put('e3.n', 5 ** 2.25, 0); { const N = TURB.plate(1e7); put('e4.w', N.wm / 1e6, 0); put('e4.r', N.wall / 1e6, 0); }
  { const p = log2(3.5); put('e5.p', p, 2); put('e5.f', 0.0209 - 0.0002 / 2.5, 5); put('e5.g', 125 * 0.0002 / 0.0209 / 2.5, 2); }
  { const C = CHAN.dns, i = C.y.findIndex(y => y > 15), k = (C.uu[i] + C.vv[i] + C.ww[i]) / 3; put('a.y', C.y[i], 0); put('a.u', C.uu[i] / k, 2); put('a.v', C.vv[i] / k, 2); put('a.w', C.ww[i] / k, 2); }
  put('c.n', 1 / 0.92, 2); put('e6.k', sqrt(1.3 * 0.3 * 0.48), 3); put('e7.d', 0.65 * 8, 1); put('e7.p', 100 * 0.65 * 8 / 20, 0); put('e7.x', 20 / 0.65, 0);
  { const n = 0.09 * 0.36 / 0.2; put('p1.n', n, 3); put('p1.t', n * 25, 2); const L = 0.12 ** 1.5 / 0.02; put('p2.L', L, 2); put('p2.h', 100 * L / n8, 0); put('p2.N', 60 / (L / n8) ** 3 / 1e3, 0); }
  put('p3.a', 4 ** 3, 0); put('p3.b', 4 ** 2.25, 1); { const p = log2((0.442 - 0.418) / (0.418 - 0.412)), q = 0.412 - 0.006 / (2 ** p - 1); put('p4.p', p, 1); put('p4.f', q, 3); put('p4.g', 125 * 0.006 / 0.412 / (2 ** p - 1), 2); }
  { const x = 1 + 0.92 * 5, n = 1 / 0.92; put('p5.k', x ** -n, 3); put('p5.e', x ** (-n - 1), 4); const N = TURB.plate(3e6); put('p6.w', N.wm / 1e6, 1); put('p6.r', N.wall / 1e6, 1); }
  return v;
};
