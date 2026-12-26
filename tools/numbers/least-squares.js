/* Checks of the section on least squares: normal equations solved by Cramer's rule or elimination in place of the QR factorization,
   and leave-one-out errors by really leaving out each point. */
module.exports = ({ LADSON, P, near, num, shown, answers }) => {
  const { sqrt, abs, PI } = Math, sum = (l, g) => l.reduce((s, q, i) => s + g(q, i), 0);
  function gauss(M, b) { const n = b.length, A = M.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c; r < n; r++) if (abs(A[r][c]) > abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= k * A[c][j]; } } return A.map((r, i) => r[n] / r[i]); }
  const pol = (x, y, d, lam = 0) => { const M = [], b = []; for (let i = 0; i <= d; i++) { M.push(Array.from({ length: d + 1 }, (_, j) => sum(x, q => q ** (i + j)) + (i === j && i ? lam : 0))); b.push(sum(x, (q, k) => q ** i * y[k])); } return gauss(M, b); }, at = (c, x) => c.reduce((s, q, k) => s + q * x ** k, 0);
  const rms = (x, y, c) => sqrt(sum(x, (q, i) => (y[i] - at(c, q)) ** 2) / x.length), loo = (x, y, d, lam) => sqrt(sum(x, (q, i) => (y[i] - at(pol(x.filter((_, j) => j !== i), y.filter((_, j) => j !== i), d, lam), q)) ** 2) / x.length);
  const L = LADSON.filter(q => q[0] < 12.5), z = v => (v - (1.2720 - 0.4466) / 2) / ((1.2720 + 0.4466) / 2), x = L.map(q => q[1]), zx = x.map(z), y = L.map(q => 1e4 * q[2]);
  { const a = [0, 2, 4, 6], c = [0.21, 0.44, 0.64, 0.87], [b0, b1] = pol(a, c, 1), ss = sum(a, (q, i) => (c[i] - b0 - b1 * q) ** 2), s = sqrt(ss / 2), se = s / sqrt(20); shown('e1.a', b1); shown('e1.b', b0); shown('e1.a0', -b0 / b1); shown('e1.rad', b1 * 180 / PI); shown('e1.2pi%', 100 * (1 - b1 * 180 / PI / 2 / PI)); shown('e3.ss', 1e4 * ss); shown('e3.s', s); shown('e3.se', se); shown('e3.ci', 4.3027 * se); shown('e3.lo', b1 - 4.3027 * se); shown('e3.hi', b1 + 4.3027 * se);
    near(num('p5.loo'), loo(a, c, 1), 6e-5, 'leave one out, line'); shown('p5.rms', sqrt(ss / 4)); }
  { const c = pol(x, y, 2); shown('e2.c0', c[0]); shown('e2.c1', c[1]); shown('e2.c2', c[2]); shown('e2.rms', rms(x, y, c)); shown('e2.s', rms(x, y, c) * sqrt(10 / 7)); shown('e2.15', at(c, 1.528)); shown('e2.cd1', at(c, 1)); for (const d of [0, 1, 2, 3, 5, 7]) { const k = pol(zx, y, d); shown('r' + d, rms(zx, y, k)); near(num('l' + d), loo(zx, y, d), d === 7 ? 0.6 : 0.06, 'leave one out, degree ' + d); }
    const S = [0, 1, 2].map(i => gauss([0, 1, 2].map(p => [0, 1, 2].map(q => sum(x, v => v ** (p + q)))), [0, 1, 2].map(q => +(q === i)))[i]); S.forEach((q, i) => shown('e2.s' + i, sqrt(q) * rms(x, y, c) * sqrt(10 / 7))); }
  { const l = 10 ** num('rg.l'), k = pol(zx, y, 7, l); near(rms(zx, y, k), num('rg.rms'), 0.1, 'ridge'); near(loo(zx, y, 7, l), num('rg.loo'), 0.3, 'ridge, leave one out'); }      // left out for real, the penalty has a little more weight, and the column scale stays
  near(num('k7') ** 2 / 1e7, num('k7s'), 0.06, 'condition number squared');
  const p3 = pol([-2, 0, 2, 4, 6], [-0.03, 0.18, 0.41, 0.63, 0.83], 1), ss3 = sum([-2, 0, 2, 4, 6], (q, i) => ([-0.03, 0.18, 0.41, 0.63, 0.83][i] - at(p3, q)) ** 2); shown('p3.a', p3[1]); shown('p3.b', p3[0]);
  const e = (184 * 2, (tr, det) => { const r = sqrt(tr * tr / 4 - det); return sqrt((tr / 2 + r) / (tr / 2 - r)); });
  answers([[0.00832, 2 / sqrt(5)], [(0.16 * 6 + 0.36 * 11 + 0.64 * 21) / (0.0256 + 0.1296 + 0.4096)], [-p3[0] / p3[1], 1e3 * sqrt(ss3 / 3 / 40)], [e(368, 6), sqrt(1.5)], [loo([0, 2, 4, 6], [0.21, 0.44, 0.64, 0.87], 1)], [20, 2.18 / 22]], 3e-3);
};
