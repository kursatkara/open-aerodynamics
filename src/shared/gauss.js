/* Gaussian processes in one variable, with one or two levels of data. Used by the section on Gaussian processes and its playground. The squared
   exponential covariance k(a, b) = s² exp(-(a - b)² / 2 l²), or with smooth: false the Matérn covariance of order 3/2.
     GP.fit(x, y, { l, s, e, mean, smooth })   data y at x with the noise e (standard deviation), prior mean 0 or a number
        .at(t)      { m, v }: mean and variance of the function at t       .cov(a, b)   covariance after the data
        .lml        logarithm of the likelihood of the data                 .loo         { m, v } of each point from the others
     GP.draws(g, T, n, seed)     n random functions at the points T from the process g (GP.fit([], [], ...) is the prior)
     GP.best(x, y, grid, fixed)  the l and s of a grid with the largest likelihood
     GP.two(x, y, low, o)        two levels: y = rho low(x) + d(x), with a Gaussian process for d; rho follows by generalized least squares,
                                 and its uncertainty is part of the variance. low is a function that is known exactly
     GP.gain(g, t, best)         the expected improvement over best at t, for a maximum */
if (typeof module !== 'undefined' && module.exports) globalThis.NU = require('./numerics.js');
const GP = (() => {
  const { exp, sqrt, log, abs, PI, max } = Math;
  function fit(x, y, { l = 1, s = 1, e = 0, mean = 0, smooth = true } = {}) {
    const k = (a, b) => { const r = abs(a - b) / l; return s * s * (smooth ? exp(-r * r / 2) : (1 + sqrt(3) * r) * exp(-sqrt(3) * r)); }, n = x.length, K = x.map((a, i) => x.map((b, j) => k(a, b) + (i === j ? e * e + 1e-10 * s * s : 0))), L = n ? NU.chol(K) : null, d = y.map(v => v - mean), w = n ? Array.from(NU.cholSolve(L, d)) : [];
    const kx = t => x.map(a => k(a, t)), dot = (a, b) => a.reduce((q, v, i) => q + v * b[i], 0), half = t => NU.low(L, kx(t));
    const g = { k, x, y, L, w, l, s, e, mean, at: t => { const q = kx(t), h = n ? NU.low(L, q) : []; return { m: mean + dot(q, w), v: max(0, s * s - dot(Array.from(h), h)) }; }, cov: (a, b) => k(a, b) - (n ? NU.dot(half(a), half(b)) : 0) };
    g.lml = n ? -dot(d, w) / 2 - L.reduce((q, r, i) => q + log(r[i]), 0) - n / 2 * log(2 * PI) : 0;
    Object.defineProperty(g, 'loo', { get: () => { const I = x.map((_, i) => NU.cholSolve(L, x.map((_, j) => +(i === j)))); return x.map((_, i) => ({ m: y[i] - w[i] / I[i][i], v: 1 / I[i][i] })); } }); return g;
  }
  function draws(g, T, n, seed) { const r = NU.normal(seed), m = T.map(t => g.at(t).m), H = T.map(t => (g.x.length ? NU.low(g.L, g.x.map(a => g.k(a, t))) : [])), C = T.map((a, i) => T.map((b, j) => g.k(a, b) - (H[i].length ? NU.dot(H[i], H[j]) : 0) + (i === j ? 1e-6 * g.s * g.s : 0))), L = NU.chol(C); return Array.from({ length: n }, () => { const z = T.map(() => r()); return T.map((_, i) => { let q = m[i]; for (let j = 0; j <= i; j++) q += L[i][j] * z[j]; return q; }); }); }
  const best = (x, y, { l, s }, fixed = {}) => { let b = null; for (const a of l) for (const c of s) { const g = fit(x, y, { ...fixed, l: a, s: c }); if (!b || g.lml > b.lml) b = g; } return b; };
  function two(x, y, low, o) {
    const f = x.map(low), u = fit(x, f, { ...o, mean: 0 }), v = fit(x, y, { ...o, mean: 0 }), A = NU.dot(f, u.w), rho = NU.dot(f, v.w) / A, d = fit(x, y.map((q, i) => q - rho * f[i]), { ...o, mean: 0 });
    return { rho, d, x, y, sd: sqrt(1 / A), lml: d.lml - log(A) / 2 + log(2 * PI) / 2, at: t => { const q = d.at(t), h = low(t) - u.at(t).m; return { m: rho * low(t) + q.m, v: q.v + h * h / A }; } };
  }
  const pdf = z => exp(-z * z / 2) / sqrt(2 * PI);
  function cdf(z) { let s = z, q = z; if (abs(z) > 8) return z > 0 ? 1 : 0; for (let k = 1; k < 200; k++) { q *= z * z / (2 * k + 1); s += q; if (abs(q) < 1e-17 * abs(s)) break; } return 0.5 + pdf(z) * s; }
  const gain = (g, t, top) => { const { m, v } = g.at(t), s = sqrt(v); if (s < 1e-9) return max(0, m - top); const z = (m - top) / s; return (m - top) * cdf(z) + s * pdf(z); };
  return { fit, draws, best, two, gain, pdf, cdf };
})();
if (typeof module !== 'undefined') module.exports = GP;
