/* Checks of the section on the SVD: eigenvalues of X^T X by the Jacobi method in place of the SVD of X, closed forms for the 2 x 2
   matrices, and the pressures from their three functions of the angle. */
module.exports = ({ NU, AF, PRES, FIG, near, num, shown, answers }) => {
  const { sqrt, PI, atan, cos, sin, max } = Math, D = PI / 180, sum = l => l.reduce((a, b) => a + b, 0), gram = X => NU.symmetric(NU.mul(NU.t(X), X)).l, X = FIG.svd.CLEAN.X, L = gram(X), t = sum(L);
  shown('e1.s1', sqrt(40)); shown('e1.s2', sqrt(10)); shown('e1.k', 2); shown('e1.rel', sqrt(0.2));
  { const h = sqrt(1.5 ** 2 + 1.44); shown('e2.h', h); shown('e2.1', 2.5 + h); shown('e2.2', 2.5 - h); shown('e2.p', 20 * (2.5 + h)); shown('e2.t', atan(-0.8) / 2 / D); shown('e2.s', sqrt(2.5 + h)); shown('e2.s2', sqrt(2.5 - h)); }
  [0, 1, 2].forEach(k => { shown('s' + (k + 1), sqrt(L[k])); shown('E' + (k + 1), 100 * L[k] / t); }); shown('E12', 100 * (L[0] + L[1]) / t); near(sum(X.flat().map(x => x * x)), t, 1e-6, 'sum of squares');
  // rank three: columns predicted from those at -4, 3 and 12 degrees with 1, cos 2a, sin 2a
  { const at = a => [1, cos(2 * a * D), sin(2 * a * D)], B = NU.t([-4, 3, 12].map(at)), w = NU.lsq(B, at(8)).x; let e = 0; X.forEach(r => { e = max(e, Math.abs(r[12] - w[0] * r[0] - w[1] * r[7] - w[2] * r[16])); }); near(e, 0, 1e-9, 'rank three'); }
  { const M = X.map(r => { const m = sum(r) / 17; return r.map(v => v - m); }), l = gram(M); shown('c1', 100 * l[0] / sum(l)); shown('c2', 100 * l[1] / sum(l)); near(l[2] / l[0], 0, 1e-12, 'rank two without the mean'); }
  { const N = PRES.matrix({ noise: 0.2 }).X, q = NU.symmetric(NU.mul(NU.t(N), N)), V = q.V, p = r => { const Z = NU.mul(NU.mul(N, V.map(z => z.slice(0, r))), NU.t(V.map(z => z.slice(0, r)))); return sqrt(sum(Z.flatMap((z, i) => z.map((x, j) => (x - X[i][j]) ** 2))) / 1700); }; shown('n.3', p(3)); shown('n.17', p(17)); shown('n.gain', p(17) / p(3)); shown('n.s3', sqrt(q.l[2])); shown('n.s4', sqrt(q.l[3])); }
  shown('n.floor', 0.2 * (10 + sqrt(17))); { const b = 0.17, o = sqrt(2 * (b + 1) + 8 * b / (b + 1 + sqrt(b * b + 14 * b + 1))); shown('n.om', o); shown('n.th', o * 2); near(PRES.omega(1), 4 / sqrt(3), 1e-12, 'Gavish and Donoho, square matrix'); }
  FIG.svd.FR.forEach((q, i) => { const M = q.X.map(r => { const m = sum(r) / 60; return r.map(v => v - m); }), l = gram(M), T = sum(l); let k = 0, a = 0; while (a < 0.99 * T) a += l[k++]; shown('fr' + i, k); });
  const h = sqrt(15.25); answers([[2, sqrt(2)], [3, sqrt(10 / 179)], [6.5 + h, atan(-6 / 5) / 2 / D], [39.92], [2, 3], [0.4, 0.4619]], 2e-3);
};
