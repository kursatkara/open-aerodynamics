/* Error bars of simulations, in the browser and in Node. Times in units of the integral time scale, values in units of the true mean.
   record(o)          a drag record of n values in steps dt: true mean 1, rms value s, correlation exp(-t), and a start-up part a exp(-t/b)
   mean(u, i, j)      mean of the values i to j-1; batches(u, m) = means of pieces of m values
   error(u, m)        standard error of the mean from pieces of m values
   expected(m, n, dt) the value that error() has on average for this record, in units of the rms value; exact(n, dt) = the true standard error
   start(u)           first value to keep: the smallest standard error of the rest (K. P. White's marginal standard error rule), at most half is cut
   orders(o)          observed orders of accuracy from three grids 1, 2, 4 with noise s: grid error e h^2 on top of 1, m samples; null = no order exists */
const TRUST = (() => {
  const { exp, sqrt, log, cos, PI } = Math;
  const normal = seed => { let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => sqrt(-2 * log(1 - r())) * cos(2 * PI * r()); };
  function record({ n = 4000, dt = 0.1, s = 0.1, a = 0.5, b = 20, seed = 4 } = {}) { const z = normal(seed), r = exp(-dt), q = sqrt(1 - r * r); let v = z(); return Array.from({ length: n }, (_, i) => { const o = 1 + s * v + a * exp(-i * dt / b); v = r * v + q * z(); return o; }); }
  const mean = (u, i = 0, j = u.length) => { let s = 0; for (let k = i; k < j; k++) s += u[k]; return s / (j - i); };
  const batches = (u, m) => Array.from({ length: Math.floor(u.length / m) }, (_, k) => mean(u, k * m, (k + 1) * m));
  const error = (u, m) => { const b = batches(u, m), a = mean(b); return sqrt(b.reduce((s, v) => s + (v - a) ** 2, 0) / (b.length - 1) / b.length); };
  const vm = (m, dt) => { const r = exp(-dt); return ((1 + r) / (1 - r) - 2 * r * (1 - r ** m) / (m * (1 - r) ** 2)) / m; };
  const exact = (n, dt) => sqrt(vm(n, dt)), expected = (m, n, dt) => { const k = Math.floor(n / m); return sqrt((vm(m, dt) - vm(n, dt)) / (k - 1)); };
  function start(u, step = 10) { const n = u.length; let best = Infinity, at = 0, s = 0, q = 0, k = 0; for (let i = n - 1; i >= 0; i--) { s += u[i]; q += u[i] * u[i]; k++; if (i <= n / 2 && i % step === 0) { const g = (q / k - (s / k) ** 2) / k; if (g < best) { best = g; at = i; } } } return at; }
  function orders({ s = 0.005, e = 0.01, m = 1000, seed = 3 } = {}) { const z = normal(seed); return Array.from({ length: m }, () => { const f = [1, 2, 4].map(h => 1 + e * h * h + s * z()), q = (f[2] - f[1]) / (f[1] - f[0]); return q > 0 ? Math.log2(q) : null; }); }
  return { record, mean, batches, error, exact, expected, start, orders };
})();
if (typeof module !== 'undefined') module.exports = TRUST;
