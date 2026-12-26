/* Every number quoted in this section, written as {{v:name}}. tools/numbers/least-squares.js checks them by another route. */
module.exports = ({ FIG, NU, LADSON }) => {
  const { f, ls: { fit, plain, polar, T95 } } = FIG, { sqrt } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const R = plain([0, 2, 4, 6], [0.21, 0.44, 0.64, 0.87], 1), [b, a] = R.x; put('e1.a', a, 3); put('e1.b', b, 3); put('e1.a0', -b / a, 2); put('e1.rad', a * 180 / Math.PI, 2); put('e1.2pi%', 100 * (1 - a * 180 / Math.PI / (2 * Math.PI)), 1);
    put('e3.ss', 1e4 * R.ss, 1); put('e3.s', R.s, 4); put('e3.se', R.se[1], 4); put('e3.t', T95[2], 2); put('e3.ci', T95[2] * R.se[1], 3); put('e3.lo', a - T95[2] * R.se[1], 3); put('e3.hi', a + T95[2] * R.se[1], 3); }
  { const [x, y] = polar(12.5), R = plain(x, y, 2), F = fit(x, y, 2), G = fit(x, y, 7), H = fit(...polar(17.5), 2); v.n = String(x.length); put('e2.c0', R.x[0], 1); put('e2.c1', R.x[1], 1); put('e2.c1a', -R.x[1], 1); put('e2.c2', R.x[2], 1); put('e2.s0', R.se[0], 1); put('e2.s1', R.se[1], 1); put('e2.s2', R.se[2], 1); put('e2.s', R.s, 1); put('e2.rms', F.rms, 1);
    [0, 1, 2, 3, 5, 7].forEach(d => { const q = fit(x, y, d); put('r' + d, q.rms, 1); put('l' + d, q.loo, d === 7 ? 0 : 1); }); put('e2.15', F.at(1.528), 0); put('e2.m15', 1e4 * LADSON[12][2], 0); put('e2.cd1', F.at(1), 0);
    const A = d => x.map(q => Array.from({ length: d + 1 }, (_, k) => q ** k)), kap = M => { const s = NU.svd(M).s; return s[0] / s[s.length - 1]; }; put('k7', kap(A(7)), 0); put('k2', kap(A(2)), 0); v.k7s = (kap(A(7)) ** 2 / 1e7).toFixed(1); }
  { const [x, y] = polar(12.5); let best = [1e9]; for (let l = -6; l < 2; l += 0.05) { const q = fit(x, y, 7, 10 ** l); if (q.loo < best[0]) best = [q.loo, l, q.rms, q.size]; } put('rg.loo', best[0], 1); put('rg.l', best[1], 1); put('rg.rms', best[2], 1); put('rg.size', best[3], 0); put('rg.size0', fit(x, y, 7).size, 0); }
  /* practice */
  put('p1.x', (0.0082 / 1 + 0.0088 / 4) / (1 + 1 / 4), 5); put('p1.s', 2 / sqrt(5), 2);
  { const x = [0.16, 0.36, 0.64], y = [6, 11, 21], k = NU.dot(x, y) / NU.dot(x, x); put('p2.k', k, 1); put('p2.xy', NU.dot(x, y), 2); put('p2.xx', NU.dot(x, x), 4); }
  { const R = plain([-2, 0, 2, 4, 6], [-0.03, 0.18, 0.41, 0.63, 0.83], 1); put('p3.a', R.x[1], 4); put('p3.b', R.x[0], 4); put('p3.a0', -R.x[0] / R.x[1], 2); put('p3.s', R.s, 4); put('p3.se', 1e3 * R.se[1], 2); }
  { const k = M => { const s = NU.svd(M).s; return s[0] / s[1]; }; put('p4.k', k([[1, 10], [1, 11], [1, 12]]), 0); put('p4.c', k([[1, -1], [1, 0], [1, 1]]), 3); }
  { const F = fit([0, 2, 4, 6], [0.21, 0.44, 0.64, 0.87], 1); put('p5.loo', F.loo, 4); put('p5.rms', F.rms, 4); }
  put('p6.a', 2.18 / 22, 4);
  return v;
};
