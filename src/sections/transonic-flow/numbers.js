/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/transonic-flow.js compares them with independent calculations. */
module.exports = ({ GAS, FIG }) => {
  const { f, tr: { pg, kt, la, crit, mcr, least, simK, sameK } } = FIG, { sqrt, PI, cos } = Math, rad = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('k.m0', 0.8, 2); put('k.m1', 0.87, 2); put('k.m2', 0.9, 2); put('c.6', crit(0.6), 2); put('c.7', crit(0.7), 2); put('c.8', crit(0.8), 2);
  put('e1.cl', 0.45 / 0.8, 4); put('e1.pg', pg(-0.7, 0.6), 3); put('e1.kt', kt(-0.7, 0.6), 3); put('e1.la', la(-0.7, 0.6), 3);      // example 1: corrections
  for (const t of [6, 12, 18]) { const c = least(t / 100); put('e2.c' + t, c, 3); put('e2.p' + t, mcr(pg, c), 3); put('e2.k' + t, mcr(kt, c), 3); }      // example 2: critical Mach numbers
  const korn = (k, L, t, c) => k / cos(L) - t / cos(L) ** 2 - c / 10 / cos(L) ** 3, thick = (k, L, M, c) => cos(L) ** 2 * (k / cos(L) - c / 10 / cos(L) ** 3 - M), shift = (0.1 / 80) ** (1 / 3);
  { const L = 27 * rad; put('e3.a', 0.95 / cos(L), 4); put('e3.b', 0.055 / cos(L) ** 3, 4); put('e3.t', thick(0.95, L, 0.8, 0.55), 3); put('e3.t0', 0.095, 3); }      // example 3: airliner wing
  { const m = 0.8 - shift; put('e4.m', m, 3); put('e4.d', 20 * (0.82 - m) ** 4, 4); put('e4.d0', 20 * shift ** 4, 4); put('e4.s', shift, 3); }      // example 4: wave drag
  { const K = simK(0.87, 0.06), M = sameK(K, 0.12); put('e5.K', K, 3); put('e5.M', M, 3); put('e5.r', 2 ** (5 / 3) * (0.87 / M) ** (2 / 3), 2); }      // example 5: similarity
  put('g.f', 0.07 * 240 / 4, 1); put('g.p', 1 + 7 / 6 * (1.69 - 1), 2);
  /* practice */
  { const b = sqrt(1 - 0.65 ** 2); put('p1.b', b, 3); put('p1.cl', 0.5 / b, 3); put('p1.s', 2 * PI / b, 2); put('p1.d', 2 * PI / b * rad, 4); }
  put('p2.k', kt(-0.9, 0.7), 3); put('p2.p', pg(-0.9, 0.7), 3); put('p2.b', sqrt(0.51), 4); put('p2.c', crit(0.7), 3);
  put('p3.c', crit(0.75), 3); { const M = 0.75, c = crit(0.75) * sqrt(1 - M * M); put('p3.i', c, 3); }
  put('p4.M', mcr(pg, -0.8), 3); put('p4.a', pg(-0.8, 0.6), 3); put('p4.b', crit(0.6), 3); put('p4.c', pg(-0.8, 0.65), 3); put('p4.d', crit(0.65), 3); put('p4.k', mcr(kt, -0.8), 3);
  put('p5.a', korn(0.87, 0, 0.12, 0.4), 2); put('p5.b', korn(0.95, 0, 0.12, 0.4), 2); put('p5.d', 20 * (0.76 - korn(0.87, 0, 0.12, 0.4) + shift) ** 4, 4);
  { const L = 35 * rad; put('p6.a', 0.95 / cos(L), 4); put('p6.b', 0.05 / cos(L) ** 3, 4); put('p6.t', thick(0.95, L, 0.85, 0.5), 3); put('p6.n', 0.85 * cos(L), 3); }
  { const K = simK(0.82, 0.1), M = sameK(K, 0.05); put('p7.K', K, 3); put('p7.M', M, 3); put('p7.r', 2 ** (-5 / 3) * (0.82 / M) ** (2 / 3), 3); }
  { put('p8.p', 1 + 7 / 6 * (1.35 ** 2 - 1), 3); put('p8.f', 0.065 * 235 / 3.5, 2); put('p8.T', 3.5 / 0.065 / 235, 3); }
  return v;
};
