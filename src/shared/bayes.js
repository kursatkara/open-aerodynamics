/* Bayesian estimation for a pitch oscillation. Used by the section on Bayesian estimation and its playground.
   A model is held at an angle, let go, and its angle is measured every STEP seconds. Angles in degrees, frequency in hertz.
     BAYES.swing([A, fr, z], t)             the linear oscillation: amplitude A, natural frequency fr, damping ratio z, released at rest
     BAYES.cubic([A, fr, z0, z2], T)        the damping ratio z0 + z2 theta^2, integrated with Runge-Kutta, at the times T (equal steps from 0)
     BAYES.measure(T, clean, s, seed)       clean values with normal errors of the standard deviation s
     BAYES.peak(model, T, y, s, p, prior)   the most probable parameters and the covariance there { p, C, chi, se }, by Gauss-Newton steps;
                                            model(p, T) returns a list; prior = [[mean, sd] or null, ...]; chi = sum of squares / s^2
     BAYES.chain(logp, p, C, n, seed)       Metropolis: { P, rate, L }, n points of a random walk with the steps 2.4/sqrt(d) times a draw from C
     BAYES.stats(x)                         { m, sd, lo, hi, tau, ess }: mean, 95% interval, correlation time and effective number of samples */
if (typeof module !== 'undefined' && module.exports) globalThis.NU = require('./numerics.js');
const BAYES = (() => {
  const { exp, log, sqrt, cos, sin, abs, PI, min, max, round } = Math, STEP = 0.05;
  const swing = ([A, fr, z], t) => { const w = 2 * PI * fr, q = sqrt(max(1e-9, 1 - z * z)); return A * exp(-z * w * t) * (cos(w * q * t) + z / q * sin(w * q * t)); };
  function cubic([A, fr, z0, z2], T, sub = 5) {
    const w = 2 * PI * fr, h = T.length > 1 ? (T[1] - T[0]) / sub : 0, a = (x, v) => -2 * w * (z0 + z2 * x * x) * v - w * w * x; let x = A, v = 0; const out = [x];
    for (let i = 1; i < T.length; i++) { for (let k = 0; k < sub; k++) { const k1 = a(x, v), v2 = v + h / 2 * k1, k2 = a(x + h / 2 * v, v2), v3 = v + h / 2 * k2, k3 = a(x + h / 2 * v2, v3), v4 = v + h * k3, k4 = a(x + h * v3, v4); x += h / 6 * (v + 2 * v2 + 2 * v3 + v4); v += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); } out.push(x); } return out;
  }
  const measure = (T, clean, s, seed) => { const g = NU.normal(seed); return clean.map(y => y + s * g()); }, times = n => Array.from({ length: n }, (_, i) => i * STEP);
  const chi = (model, T, y, s, p) => model(p, T).reduce((q, m, i) => q + ((y[i] - m) / s) ** 2, 0), pen = (p, prior) => p.reduce((q, v, j) => q + (prior && prior[j] ? ((v - prior[j][0]) / prior[j][1]) ** 2 : 0), 0);
  function peak(model, T, y, s, p, prior) {
    p = p.slice(); const n = p.length; let H, e = chi(model, T, y, s, p) + pen(p, prior);
    const curve = () => { const m = model(p, T), J = p.map((v, j) => { const h = 1e-5 * max(1e-2, abs(v)), q = p.slice(), r = p.slice(); q[j] += h; r[j] -= h; const a = model(q, T), b = model(r, T); return a.map((x, i) => (x - b[i]) / 2 / h / s); }), R = y.map((v, i) => (v - m[i]) / s), pr = j => (prior && prior[j] ? 1 / prior[j][1] ** 2 : 0); H = J.map((a, i) => J.map((b, j) => NU.dot(a, b) + (i === j ? pr(i) : 0))); return J.map((a, j) => NU.dot(a, R) - (pr(j) ? (p[j] - prior[j][0]) * pr(j) : 0)); };
    for (let k = 0; k < 40; k++) { const g = curve(), d = NU.cholSolve(NU.chol(H), g); let f = 1, better = false; for (let i = 0; i < 12; i++, f /= 2) { const q = p.map((v, j) => v + f * d[j]), c = chi(model, T, y, s, q) + pen(q, prior); if (c <= e) { better = e - c > 1e-10 * (1 + e); p = q; e = c; break; } } if (!better) break; }
    curve(); const L = NU.chol(H), C = p.map((_, i) => Array.from(NU.cholSolve(L, p.map((_, j) => +(i === j))))); return { p, C, chi: chi(model, T, y, s, p), se: C.map((r, i) => sqrt(r[i])), H, logdet: -2 * L.reduce((q, r, i) => q + log(r[i]), 0) };
  }
  function chain(logp, p, C, n, seed, scale = 1) {
    const u = NU.random(seed), g = NU.normal(seed + 7919), d = p.length, L = NU.chol(C), k = 2.4 / sqrt(d) * scale; let x = p.slice(), e = logp(x), ok = 0; const P = [x], E = [e], tries = [];
    for (let i = 1; i < n; i++) { const z = x.map(() => g()), q = x.map((v, a) => { let s = v; for (let b = 0; b <= a; b++) s += k * L[a][b] * z[b]; return s; }), c = logp(q), yes = log(u()) < c - e; tries.push([q, yes]); if (yes) { x = q; e = c; ok++; } P.push(x); E.push(e); } return { P, E, tries, rate: ok / (n - 1), L };
  }
  function stats(x) {
    const n = x.length, m = x.reduce((a, b) => a + b, 0) / n, v = x.reduce((a, b) => a + (b - m) ** 2, 0) / n, o = x.slice().sort((a, b) => a - b), q = p => { const i = p * (n - 1), k = Math.floor(i); return o[k] + (i - k) * (o[min(n - 1, k + 1)] - o[k]); };
    let tau = 1; for (let k = 1; k < n / 3; k++) { let s = 0; for (let i = 0; i + k < n; i++) s += (x[i] - m) * (x[i + k] - m); const r = s / n / (v || 1); if (r < 0.02) break; tau += 2 * r; } return { m, sd: sqrt(v), lo: q(0.025), hi: q(0.975), tau, ess: n / tau };
  }
  return { STEP, swing, line: (p, T) => T.map(t => swing(p, t)), cubic, measure, times, chi, pen, peak, chain, stats };
})();
if (typeof module !== 'undefined') module.exports = BAYES;
