/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/turbulence-statistics.js compares them with independent calculations. */
module.exports = ({ FIG, TURB, HIT, SIMERR }) => {
  const { f } = FIG, { sqrt, log, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const l = [8.1, 9.6, 11.2, 10.4, 7.9, 9.2], m = l.reduce((a, b) => a + b) / 6, s = l.reduce((a, b) => a + (b - m) ** 2, 0), d = sqrt(s / 5); put('e1.m', m, 2); put('e1.s', s, 2); put('e1.d', d, 2); put('e1.i', 100 * d / m, 0); }
  { const t = 6.2 / log(2); put('e2.t', t, 1); put('e2.l', 9 * t, 0); } put('e3.t', 2 * 0.015 * 144, 2); put('e3.n', 288, 0);
  { const e = 8 / 15, h = (1.5e-5 ** 3 / e) ** 0.25, n = (15 / 2 / h) ** 3; put('e4.e', e, 2); put('e4.h', h * 1e3, 2); { const d = Math.floor(Math.log10(n)); put('e4.n', n / 10 ** d, 1); put('e4.p', d, 0); } put('e4.r', 30 / 1.5e-5 / 1e6, 0); }
  { const k = 10 * PI / 12, e = 12 * 0.02 / 2 / PI; put('e5.k', k, 2); put('e5.e', e, 4); put('e5.d', (e / 0.49) ** 1.5 * k ** 2.5, 3); }
  { const e = 1.25 * 0.016 / 0.01, h = (1.5e-5 ** 3 / e) ** 0.25; put('e6.e', e, 1); put('e6.h', h * 1e3, 2); put('e6.r', 0.01 / h, 0); }
  put('e7.a', 15 * 0.1, 1); put('e7.b', 10, 0); put('e7.c', 5, 0); put('i.L', PI / 2 * TURB.spectrum(1e8).E11(1e-3) * 1.5, 2);
  put('d.R', HIT.Rl, 0); put('d.s', HIT.sur, 2); put('d.k', HIT.skew, 2); put('d.f', HIT.flat, 1);
  put('p1.t', 1.8 * 14, 1); put('p1.e', 100 * 0.17 * sqrt(2 * 1.8 / 600), 2); put('p2.t', 2 * 0.004 * 0.08 ** 2 / 0.005 ** 2, 2); { const L = 0.35, u = 3, e = 27 / L; put('p3.e', e, 1); put('p3.h', (1.5e-5 ** 3 / e) ** 0.25 * 1e6, 0); }
  put('p4.s', 10 ** (5 / 3), 1); { const e = 15 * 1.5e-5 * 210 ** 2, l = 0.6 * sqrt(15 * 1.5e-5 / e); put('p5.e', e, 2); put('p5.l', l * 1e3, 2); put('p5.R', 0.6 * l / 1.5e-5, 0); } put('p6.M', 100, 0); put('p6.f', 100 / 200, 1);
  { const E = SIMERR.hit, at = (k, q) => E[q][E.names.indexOf(k)]; put('h.k', at('skew', 'v'), 2); put('h.sk', at('skew', 's'), 2); put('h.sf', at('flat', 's'), 1); put('h.sR', at('Rl', 's'), 0); put('h.n', E.n, 0); }
  return v;
};
