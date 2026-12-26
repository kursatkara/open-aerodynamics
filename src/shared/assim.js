/* Data assimilation with an ensemble Kalman filter, for two small models:
   chaos: the Lorenz system, measured in one or three variables; the ensemble corrects the others through its covariances.
   twin: an aircraft in gusts whose lift slope falls when ice forms; the filter finds the slope from noisy accelerations. */
const DA = (() => {
  const { sqrt, exp, sin, cos, log, PI, max, min, abs, round } = Math, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const rng = seed => { let s = (seed * 2654435761 + 12345) >>> 0; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => sqrt(-2 * log(1 - u())) * cos(2 * PI * u()); };
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  /* One analysis step with a single reading y = h(x) + noise of standard deviation sd. X: list of members (arrays). Each member sees the reading with its own noise.
     Gain of variable i: K_i = cov(x_i, h) / (var(h) + sd²). inflate spreads the members around their mean first. Returns the new members, the gain, the difference y − mean h and its expected size. */
  function analyse(X, h, y, sd, normal, inflate = 1) {
    const m = X.length, k = X[0].length, c = range(k, i => mean(X.map(x => x[i]))), Z = X.map(x => x.map((q, i) => c[i] + inflate * (q - c[i]))), H = Z.map(h), hm = mean(H), S = H.reduce((s, q) => s + (q - hm) ** 2, 0) / (m - 1) + sd * sd, K = range(k, i => Z.reduce((s, z, j) => s + (z[i] - c[i]) * (H[j] - hm), 0) / (m - 1) / S), e = range(m, () => sd * normal()), em = mean(e);
    return { X: Z.map((z, j) => z.map((q, i) => q + K[i] * (y + e[j] - em - H[j]))), K, d: y - hm, s: sqrt(S) };
  }
  const lor = (s, r) => [10 * (s[1] - s[0]), s[0] * (r - s[2]) - s[1], s[0] * s[1] - 8 / 3 * s[2]], ax = (a, h, b) => a.map((q, i) => q + h * b[i]), rk = (f, s, h) => { const a = f(s), b = f(ax(s, h / 2, a)), c = f(ax(s, h / 2, b)), d = f(ax(s, h, c)); return s.map((q, i) => q + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); };
  /* Truth with r = 28; the model may use another r. Every gap time units x is read with noise sd. */
  function chaos({ m = 20, gap = 0.2, sd = 1, inflate = 1.05, T = 30, r = 28, seed = 1, h = 0.01, all = false } = {}) {
    const N = rng(seed), n = round(T / h), k = round(gap / h); let t = [1, 1, 28]; for (let i = 0; i < 2000 + 137 * seed; i++) t = rk(s => lor(s, 28), t, h); const first = t.map(q => q + 2 * N()); let X = range(m, () => first.map(q => q + 2 * N())), free = first; const out = [];
    for (let i = 1; i <= n; i++) { t = rk(s => lor(s, 28), t, h); free = rk(s => lor(s, r), free, h); X = X.map(x => rk(s => lor(s, r), x, h)); let y = null, d = null, s = null; if (i % k === 0) (all ? [0, 1, 2] : [0]).forEach((v, w) => { const q = t[v] + sd * N(), A = analyse(X, x => x[v], q, sd, N, w ? 1 : inflate); X = A.X; if (!w) { y = q; d = A.d; s = A.s; } }); const c = range(3, j => mean(X.map(x => x[j]))), dist = a => sqrt(a.reduce((s, q, j) => s + (q - t[j]) ** 2, 0) / 3), sp = sqrt(mean(range(3, j => X.reduce((s, x) => s + (x[j] - c[j]) ** 2, 0) / (m - 1)))); out.push({ t: i * h, x: t, c, free, y, d, s, e: dist(c), f: dist(free), spread: sp }); }
    const L = out.filter(o => o.t > 5), rms = g => sqrt(mean(L.map(o => g(o) ** 2))), R = L.filter(o => o.d !== null); return { out, e: rms(o => o.e), f: rms(o => o.f), spread: rms(o => o.spread), ratio: mean(R.map(o => (o.d / o.s) ** 2)) };
  }
  /* Lift coefficient c = a α + b + noise, read once per second. Ice lowers the lift slope a from 5.0 to 3.5 per radian between 200 and 400 s. b: a constant error of the sensor.
     α = 4° + amp (two sine waves). The filter lets a wander by q, and b by qb, per square root of a second. */
  const slope = t => 5 - 1.5 * max(0, min(1, (t - 200) / 200));
  function twin({ q = 0.03, qb = 0, amp = 0.5, m = 200, sd = 0.02, bias = 0.02, T = 600, seed = 1, sa = 0.2, sb = 0.05 } = {}) {
    const N = rng(seed), W = rng(seed + 100), al = t => (4 + amp * (sin(2 * PI * t / 23) + 0.5 * sin(2 * PI * t / 9.1))) * PI / 180; let X = range(m, () => [5 + sa * W(), sb * W()]); const out = [];
    for (let t = 1; t <= T; t++) { const A = al(t), y = slope(t) * A + bias + sd * N(), G = analyse(X.map(x => [x[0] + q * W(), x[1] + qb * W()]), x => x[0] * A + x[1], y, sd, W); X = G.X; const a = mean(X.map(x => x[0])), b = mean(X.map(x => x[1])), s = i => sqrt(X.reduce((z, x) => z + (x[i] - (i ? b : a)) ** 2, 0) / (m - 1)); out.push({ t, al: A, y, a, sa: s(0), b, sb: s(1), true: slope(t), d: G.d, s: G.s }); }
    const rms = L => sqrt(mean(L.map(o => (o.a - o.true) ** 2))); return { out, rms: rms(out.filter(o => o.t > 50)), late: rms(out.filter(o => o.t > 450)), ratio: mean(out.filter(o => o.t > 50).map(o => (o.d / o.s) ** 2)), ratioIce: mean(out.filter(o => o.t > 250 && o.t < 450).map(o => (o.d / o.s) ** 2)) };
  }
  /* Medians of chaos over the random starts 1 to 100: error e, spread s, consistency k with its range from 10% to 90% (k1, k9), error without readings f. */
  const TABLE = {size: [{m: 3, e: 10.47, s: 1.19, k: 74.235, k1: 36.447, k9: 105.573, f: 12.036}, {m: 5, e: 5.963, s: 1.447, k: 17.497, k1: 1.445, k9: 48.984, f: 12.036}, {m: 10, e: 1.859, s: 1.606, k: 1.275, k1: 0.93, k9: 9.897, f: 12.036}, {m: 20, e: 1.674, s: 1.699, k: 0.997, k1: 0.759, k9: 1.886, f: 12.036}, {m: 40, e: 1.714, s: 1.734, k: 0.934, k1: 0.741, k9: 1.56, f: 12.036}], gap: [{gap: 0.05, e: 0.675, s: 0.751, k: 0.92, k1: 0.846, k9: 1.013, f: 12.036}, {gap: 0.1, e: 0.945, s: 1, k: 0.919, k1: 0.798, k9: 1.048, f: 12.036}, {gap: 0.2, e: 1.674, s: 1.699, k: 0.997, k1: 0.759, k9: 1.886, f: 12.036}, {gap: 0.4, e: 4.435, s: 4.024, k: 1.22, k1: 0.741, k9: 8.34, f: 12.036}, {gap: 0.7, e: 7.664, s: 5.81, k: 5.73, k1: 1.338, k9: 18.313, f: 12.036}, {gap: 1, e: 7.729, s: 6.327, k: 1.683, k1: 1.009, k9: 4.669, f: 12.036}], wrong: {r: 34, e: 4.453, s: 2.539, k: 2.596, k1: 1.693, k9: 13.514, f: 13.283}};
  return { TABLE, slope, twin, rng, mean, analyse, chaos, rk, range };
})();
if (typeof module !== 'undefined') module.exports = DA;
