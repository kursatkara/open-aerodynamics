/* Sparse identification of nonlinear dynamics (SINDy) for two variables x and y. Used by the section on governing equations and its playground.
     SINDY.names            the ten polynomials in x and y up to order 3, SINDY.tex the same in TeX, SINDY.terms(x, y) their values
     SINDY.run(f, u, h, n)  n + 1 states of u' = f(x, y), a time h apart, by Runge-Kutta
     SINDY.law(c)           the function f(x, y) = [c[0] . terms, c[1] . terms]
     SINDY.noisy(U, s, seed)    normal errors of the standard deviation s in both variables
     SINDY.smooth(v, h, k)  { v, d }: value and derivative from a parabola through the 2k + 1 neighbors (at the ends: the nearest full window);
                            k = 0: the values themselves and central differences
     SINDY.sparse(L, r, cut, keep)  least squares, then terms with |c| < cut are set to zero and the rest is fitted again, until nothing changes
     SINDY.fit(U, h, o)     { c: [cx, cy], X, D }: the law from the states U. o = { cut, k, weak, use }: smoothing k, or the weak form with test
                            functions of the half width weak (in steps); use = list of the terms allowed. The states without a full window
                            around them (the first and last k, at least one) have no good derivative and do not take part */
if (typeof module !== 'undefined' && module.exports) globalThis.NU = require('./numerics.js');
const SINDY = (() => {
  const { abs, max, min, sqrt } = Math, names = ['1', 'x', 'y', 'x²', 'xy', 'y²', 'x³', 'x²y', 'xy²', 'y³'], tex = ['1', 'x', 'y', 'x^2', 'xy', 'y^2', 'x^3', 'x^2y', 'xy^2', 'y^3'];
  const terms = (x, y) => [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y], law = c => (x, y) => { const t = terms(x, y); let a = 0, b = 0; for (let i = 0; i < 10; i++) { a += c[0][i] * t[i]; b += c[1][i] * t[i]; } return [a, b]; };
  function run(f, u, h, n, sub = 4) { const q = h / sub, o = [u.slice()]; let [x, y] = u; for (let i = 0; i < n; i++) { for (let j = 0; j < sub; j++) { const a = f(x, y), b = f(x + q / 2 * a[0], y + q / 2 * a[1]), c = f(x + q / 2 * b[0], y + q / 2 * b[1]), d = f(x + q * c[0], y + q * c[1]); x += q / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]); y += q / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]); if (!(abs(x) + abs(y) < 1e3)) return o; } o.push([x, y]); } return o; }
  const noisy = (U, s, seed) => { const g = NU.normal(seed); return U.map(u => [u[0] + s * g(), u[1] + s * g()]); };
  function smooth(v, h, k) {
    const n = v.length; if (!k) return { v: v.slice(), d: v.map((_, i) => (i === 0 ? (-3 * v[0] + 4 * v[1] - v[2]) / 2 / h : i === n - 1 ? (3 * v[i] - 4 * v[i - 1] + v[i - 2]) / 2 / h : (v[i + 1] - v[i - 1]) / 2 / h)) };
    let s2 = 0, s4 = 0; for (let j = 1; j <= k; j++) { s2 += 2 * j * j; s4 += 2 * j ** 4; } const m = 2 * k + 1, det = m * s4 - s2 * s2, V = [], D = [];
    for (let i = 0; i < n; i++) { const c = min(n - 1 - k, max(k, i)); let a = 0, b = 0, q = 0; for (let j = -k; j <= k; j++) { const w = v[c + j]; a += w; b += j * w; q += j * j * w; } const p2 = (m * q - s2 * a) / det, p0 = (a - p2 * s2) / m, p1 = b / s2, z = i - c; V.push(p0 + p1 * z + p2 * z * z); D.push((p1 + 2 * p2 * z) / h); } return { v: V, d: D };
  }
  const solve = (L, r, on) => { const A = L.map(q => on.map(j => q[j])), n = on.length, G = on.map((_, i) => on.map((__, j) => { let s = 0; for (const q of A) s += q[i] * q[j]; return s; })), b = on.map((_, i) => { let s = 0; for (let k = 0; k < A.length; k++) s += A[k][i] * r[k]; return s; }), d = G.map((q, i) => sqrt(q[i]) || 1), M = G.map((q, i) => q.map((v, j) => v / d[i] / d[j] + (i === j ? 1e-12 : 0))); return n ? Array.from(NU.cholSolve(NU.chol(M), b.map((v, i) => v / d[i]))).map((v, i) => v / d[i]) : []; };
  function sparse(L, r, cut, use) { let on = (use || [...Array(L[0].length).keys()]).slice(); const c = new Array(L[0].length).fill(0); for (let t = 0; t < 20; t++) { const v = solve(L, r, on); c.fill(0); on.forEach((j, i) => { c[j] = v[i]; }); const next = on.filter(j => abs(c[j]) >= cut); if (next.length === on.length) break; on = next; if (!on.length) { c.fill(0); break; } } return c; }
  function fit(U, h, { cut = 0.05, k = 0, weak = 0, use } = {}) {
    const x = U.map(u => u[0]), y = U.map(u => u[1]);
    if (weak) { const w = weak, P = [], Q = []; for (let j = -w; j <= w; j++) { const z = j / w; P.push((1 - z * z) ** 3); Q.push(-6 * z * (1 - z * z) ** 2 / w / h); } const T = U.map(u => terms(u[0], u[1])), L = [], rx = [], ry = []; for (let c = w; c < U.length - w; c += max(1, Math.round(w / 6))) { const q = new Array(10).fill(0); let a = 0, b = 0; for (let j = 0; j <= 2 * w; j++) { const t = T[c - w + j]; for (let i = 0; i < 10; i++) q[i] += P[j] * t[i]; a -= Q[j] * x[c - w + j]; b -= Q[j] * y[c - w + j]; } L.push(q); rx.push(a); ry.push(b); } return { c: [sparse(L, rx, cut, use), sparse(L, ry, cut, use)], full: [sparse(L, rx, 0), sparse(L, ry, 0)] }; }
    const mid = ({ v, d }, e = max(1, k)) => ({ v: v.slice(e, -e), d: d.slice(e, -e) }), X = mid(smooth(x, h, k)), Y = mid(smooth(y, h, k)), L = X.v.map((v, i) => terms(v, Y.v[i])); return { c: [sparse(L, X.d, cut, use), sparse(L, Y.d, cut, use)], full: [sparse(L, X.d, 0), sparse(L, Y.d, 0)], X, Y, L };
  }
  return { names, tex, terms, law, run, noisy, smooth, sparse, solve, fit };
})();
if (typeof module !== 'undefined') module.exports = SINDY;
