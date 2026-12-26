/* Every number quoted in this section, written as {{v:name}}. tools/numbers/svd-and-pca.js checks them by another route. */
module.exports = ({ FIG, NU, PRES }) => {
  const { f, svd: { CLEAN, SC, FR, need, COV } } = FIG, { sqrt, atan2, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, e2 = s => s.map(x => x * x), sum = l => l.reduce((a, b) => a + b, 0);
  { const s = NU.svd([[4, 0], [3, 5]]).s; put('e1.s1', s[0], 3); put('e1.s2', s[1], 3); put('e1.k', s[0] / s[1], 0); put('e1.rel', s[1] / sqrt(50), 3); }
  { const [a, b, c] = COV, h = sqrt(((a - b) / 2) ** 2 + c * c), l = (a + b) / 2 + h, q = (a + b) / 2 - h; put('e2.h', h, 3); put('e2.1', l, 2); put('e2.2', q, 2); put('e2.p', 100 * l / (a + b), 0); put('e2.t', 90 / PI * atan2(2 * c, a - b), 1); put('e2.s', sqrt(l), 2); put('e2.s2', sqrt(q), 2); }
  { const E = e2(SC.s), t = sum(E), C = PRES.center(CLEAN.X), Q = NU.svd(C.M), W = e2(Q.s), w = sum(W); v.n = String(CLEAN.A.length); [0, 1, 2].forEach(k => { put('s' + (k + 1), SC.s[k], 2); put('E' + (k + 1), 100 * E[k] / t, k ? 2 : 1); }); put('E12', 100 * (E[0] + E[1]) / t, 2); put('c1', 100 * W[0] / w, 1); put('c2', 100 * W[1] / w, 1); v.s4 = SC.s[3].toExponential(0).replace(/e-(\d+)/, '\\times10^{-$1}'); }
  { const n = 0.2, P = PRES.matrix({ noise: n }), R = NU.svd(P.X), err = r => { let e = 0; P.X.forEach((q, i) => q.forEach((x, c) => { let z = 0; for (let k = 0; k < r; k++) z += R.s[k] * R.U[k][i] * R.V[k][c]; e += (z - CLEAN.X[i][c]) ** 2; })); return sqrt(e / 1700); }; put('n.3', err(3), 3); put('n.17', err(17), 3); put('n.gain', err(17) / err(3), 1); put('n.floor', n * (10 + sqrt(17)), 2); put('n.th', PRES.threshold(100, 17, n), 2); put('n.om', PRES.omega(0.17), 2); put('n.s4', R.s[3], 2); put('n.s3', R.s[2], 2); }
  FR.forEach((q, i) => put('fr' + i, need(q.s, 0.99), 0));
  put('p1.a', 2, 0); put('p1.b', sqrt(2), 3);
  { const s = [144, 25, 9, 1], t = 179; put('p2.1', 100 * 144 / t, 1); put('p2.2', 100 * 169 / t, 1); put('p2.3', 100 * 178 / t, 1); put('p2.e', sqrt(10 / t), 3); }
  { const h = sqrt(6.25 + 9); put('p3.h', h, 3); put('p3.1', 6.5 + h, 2); put('p3.2', 6.5 - h, 2); put('p3.p', 100 * (6.5 + h) / 13, 0); put('p3.t', 90 / PI * atan2(-6, 5), 1); }
  put('p4', 2e5 * 400 / (10 * (2e5 + 401)), 1); put('p6.f', 0.4, 1); put('p6.t', 4 / sqrt(3) * 10 * 0.02, 3);
  return v;
};
