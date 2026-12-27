/* Every number quoted in this section, written as {{v:name}}. tools/numbers/proper-orthogonal-decomposition.js checks them by another route. */
module.exports = ({ FIG, WAKE }) => {
  const { f, pod: { LAM, ALL, share, coef, waves, T } } = FIG, { sqrt, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  LAM.slice(0, 6).forEach((l, j) => put('s' + (j + 1), 100 * l / ALL, j < 2 ? 1 : 2)); [2, 4, 6].forEach(r => { put('c' + r, 100 * share(r), 1); put('e' + r, 100 * sqrt(1 - share(r)), 1); });
  put('l1', LAM[0], 2); put('l2', LAM[1], 2); put('all', ALL, 2); put('tke', ALL / 2, 2); put('area', ALL / 2 / (WAKE.n * WAKE.h ** 2), 3); put('T', T, 2); v.n = String(2 * WAKE.n); put('amp', sqrt(2 * LAM[0]), 2);
  { const { peak, center } = FIG.pod.local; [2, 4, 6].forEach(r => put('loc.' + r, peak(r), 2)); put('loc.r', 100 * peak(2) / peak(0), 0); put('loc.c', center, 2); }
  put('x1', 0.09 * 2 / 4, 3); put('x.n', 2 / 0.05 ** 2, 0);
  { const k = 2 * PI / 0.4; put('g.k', k, 2); put('g.s', -0.02 * k * k, 2); put('g.f', 8 / 0.4, 0); }
  { const Z = waves(), at = m => Z.lam[m - 1]; put('sp.1', at(6)[1] / at(6)[2], 0); put('sp.2', at(14)[1] / at(14)[2], 0); v['sp.B'] = String(Z.B); put('sp.f1', 6 / 64, 3); put('sp.f2', 14 / 64, 3); }
  put('p2', 0.04 * 3 / 4, 3); put('p4.t', 9e12 * 8 / 1e12, 0); { const k = 4 * PI; put('p5.k', k, 2); put('p5.s', -0.01 * k * k, 2); } put('p6.f', 1000 / 256, 2); put('p6.b', (10240 - 128) / 128, 0);
  return v;
};
