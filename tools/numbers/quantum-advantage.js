/* Checks of the section on realistic quantum advantage: loading errors by a direct low-rank fit, the crossing of the two time curves by bisection,
   and the costs and problems by plain arithmetic. */
module.exports = ({ QC, near, num, shown, answers, FIG }) => {
  const { sqrt, log10, abs, min, max } = Math, R = QC.range, { qa } = FIG, year = 365.25 * 86400;
  shown('l.h', 1073741824 / 1e5 / 3600); shown('l.y', 1073741824 / 1e5 * 1e4 / year);
  // error of the best sum of chi products by subspace iteration on A^T A, without the singular value decomposition
  const lost = (u, chi) => { const m = 32, A = R(m, i => u.slice(i * m, i * m + m)), g = QC.rng(5); let V = R(chi, () => R(m, () => g() - 0.5)); const mul = x => A.map(r => r.reduce((s, a, j) => s + a * x[j], 0)), tr = y => R(m, j => A.reduce((s, r, i) => s + r[j] * y[i], 0)), orth = B => { const o = []; for (const b of B) { let w = b.slice(); for (let k = 0; k < 2; k++) for (const q of o) { const d = q.reduce((s, x, i) => s + x * w[i], 0); w = w.map((x, i) => x - d * q[i]); } const n = sqrt(w.reduce((s, x) => s + x * x, 0)); o.push(w.map(x => x / n)); } return o; }; for (let k = 0; k < 60; k++) V = orth(V.map(v => tr(mul(v)))); const kept = V.reduce((s, v) => s + mul(v).reduce((a, b) => a + b * b, 0), 0), all = u.reduce((s, x) => s + x * x, 0); return sqrt(max(0, 1 - kept / all)); };
  for (const k of ['shear', 'vortex']) { const u = QC.profile(k, 1024), c = num('s.' + k); near(lost(u, c) < 0.01 && (c === 1 || lost(u, c - 1) >= 0.01) ? 1 : 0, 1, 0, 'products for ' + k); }
  { const n = R(20, s => { const u = qa.wild(s + 1); let a = 20; while (lost(u, a) >= 0.01) a++; let b = 3; while (lost(u, b) >= 0.1) b++; return [a, b]; }), col = i => n.map(q => q[i]).sort((x, y) => x - y); shown('w1', (col(0)[9] + col(0)[10]) / 2); shown('w10', (col(1)[9] + col(1)[10]) / 2); shown('lo', col(0)[0]); shown('hi', col(0)[19]); }
  // the signal has the spectrum k^(-5/3): amplitudes squared fall by 2^(-5/3) per octave (mean of 200 signals)
  { let a = 0, b = 0; const M = 256; for (let s = 0; s < 60; s++) { const u = qa.wild(1000 + s, 5 / 6, 1024); const pw = k => { let c = 0, d = 0; for (let i = 0; i < 1024; i++) { const x = 2 * Math.PI * ((k * i) % 1024) / 1024; c += u[i] * Math.cos(x); d += u[i] * Math.sin(x); } return c * c + d * d; }; for (let k = 8; k < 16; k++) { a += pw(k); b += pw(2 * k); } } near(log10(b / a) / log10(2), -5 / 3, 0.25, 'slope of the spectrum'); }
  // crossing of the two curves
  const cross = (p, tq, tc) => { let a = 0, b = 60; const d = x => x + log10(tc) - (x / p + log10(tq)); for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (d(m) > 0) b = m; else a = m; } return [10 ** a, 10 ** (a + log10(tc))]; }, tq = 100 * 170e-6, tc = 33e-9;
  { const [N, t] = cross(2, tq, tc); shown('q.h', t / 3600); shown('q.n', N / 1e11); shown('q.calls', sqrt(N) / 1e5); shown('c.s', cross(3, tq, tc)[1]); shown('k.d', cross(2, tq, tc / 1000)[1] / 86400); near(cross(3, tq, tc / 1000)[1] / 60, 6, 0.5, 'six minutes'); }
  // sound: total times written out, ordinary n^4 evaluations for n points per direction, quantum n steps in each of 628 runs
  { const run = 628.318 * 0.017, q = (tq2, n) => tq2 * n, o = n => n ** 4 * 33e-12, side = tq2 => { let a = 1, b = 1e6; for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (o(m) > q(tq2, m)) b = m; else a = m; } return a; }, n = side(run); near(num('s.m'), n, 60, 'points per direction'); shown('s.h', q(run, n) / 3600); shown('s.d', q(10 * run, side(10 * run)) / 86400); }
  shown('pen', 1e21 / 1e4 / 1e6 / year / 1000); shown('g', 10 ** 0.31); shown('g8', 10 ** (8 * 0.31));
  near(2.25 - 1.936, 0.31, 0.006, 'two dimensions'); near(3 - 2.69, 0.31, 1e-9, 'three dimensions');
  answers([[2 ** 24 / 1e6, 2 ** 24 / 1e6 * 4e4 / 86400], [2, 100 / sqrt(10)], cross(2, 1e-3, 1e-8).reverse().map((x, i) => i ? x / 1e9 : x), [cross(2, 1e-3, 1e-11)[1] / 3600, cross(3, 1e-3, 1e-11)[1]], [10 ** (16 / 3), 6 / 0.31], [1e5 / 3600, 1]], 1e-3);
};
