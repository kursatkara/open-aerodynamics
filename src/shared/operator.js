/* Burgers' equation u_t + u u_x = nu u_xx on a periodic length 1, and a small Fourier neural operator that maps u(x, 0) to u(x, T). Used by the section on
   neural operators and its playground. The weights are in operator-data.js, written by tools/make-operator.py.
     OPER.initial(seed, kmax, size)   function of x: random sum of kmax waves with the root mean square value size
     OPER.solve(u, { nu, T, steps })  accurate solution on the points of u (a power of two), pseudo-spectral
     OPER.simple(u, { nu, T, steps }) central differences and three-stage Runge-Kutta steps, the cheap solver of the comparison
     OPER.net(u)                      the trained operator, for any number of points from 20 on
     OPER.sym(u)                      the same, with the mean velocity taken out before and put back after
     OPER.error(p, y)                 relative error in the root mean square */
if (typeof module !== 'undefined' && module.exports) { globalThis.NU = require('./numerics.js'); globalThis.OPDATA = require('./operator-data.js'); }
const OPER = (() => {
  const { PI, cos, sin, exp, sqrt, abs, round } = Math, NUE = 0.005, TE = 0.25;
  function initial(seed, kmax = 4, size = 0.5) { const g = NU.normal(seed), a = Array.from({ length: kmax }, () => [g(), g()]), s = size / sqrt(a.reduce((q, [b, c]) => q + b * b + c * c, 0) / 2); return x => s * a.reduce((q, [b, c], i) => q + b * cos(2 * PI * (i + 1) * x) + c * sin(2 * PI * (i + 1) * x), 0); }
  const grid = (f, N) => Float64Array.from({ length: N }, (_, i) => f(i / N));
  const TURN = {}, turns = L => TURN[L] || (TURN[L] = Float64Array.from({ length: L }, (_, i) => (i % 2 ? sin : cos)(2 * PI / L * (i >> 1))));      // cos and sin of the angles of one stage
  function fft(re, im, inv) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let L = 2; L <= n; L <<= 1) { const t = turns(L), o = inv ? 1 : -1; for (let k = 0; k < L / 2; k++) { const c = t[2 * k], s = o * t[2 * k + 1]; for (let i = k; i < n; i += L) { const j = i + L / 2, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
  function solve(u, { nu = NUE, T = TE, steps = 250 } = {}) {
    const N = u.length, h = T / steps, k = Array.from({ length: N }, (_, i) => 2 * PI * (i <= N / 2 ? i : i - N)), E = k.map(q => exp(-nu * q * q * h)), H = k.map(q => exp(-nu * q * q * h / 2)), z = () => new Float64Array(N), re = Float64Array.from(u), im = z(); fft(re, im);
    const p = z(), q = z(), f = (a, b, [x, y]) => { p.set(a); q.set(b); fft(p, q, true); for (let i = 0; i < N; i++) { p[i] = p[i] * p[i]; q[i] = 0; } fft(p, q); for (let i = 0; i < N; i++) if (abs(k[i]) < 2 * PI * N / 3 && i !== N / 2) { x[i] = 0.5 * h * k[i] * q[i]; y[i] = -0.5 * h * k[i] * p[i]; } };
    const V = [re, im], [a, b, c, d, m] = [0, 0, 0, 0, 0].map(() => [z(), z()]);      // the four stages, and the state at which the next one is taken
    for (let s = 0; s < steps; s++) {
      f(re, im, a); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) m[j][i] = H[i] * (V[j][i] + a[j][i] / 2);
      f(m[0], m[1], b); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) m[j][i] = H[i] * V[j][i] + b[j][i] / 2;
      f(m[0], m[1], c); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) m[j][i] = E[i] * V[j][i] + H[i] * c[j][i];
      f(m[0], m[1], d); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) V[j][i] = E[i] * V[j][i] + (E[i] * a[j][i] + 2 * H[i] * (b[j][i] + c[j][i]) + d[j][i]) / 6;
    }
    fft(re, im, true); return re;
  }
  function simple(u, { nu = NUE, T = TE, steps = 32 } = {}) { const N = u.length, h = T / steps, a = N / 4, b = nu * N * N, f = v => v.map((q, i) => { const l = v[i ? i - 1 : N - 1], r = v[i + 1 < N ? i + 1 : 0]; return -a * (r * r - l * l) + b * (r - 2 * q + l); }); let v = Float64Array.from(u); for (let s = 0; s < steps; s++) { let k = f(v), w = v.map((q, i) => q + h / 3 * k[i]); k = f(w); w = v.map((q, i) => q + h / 2 * k[i]); k = f(w); v = v.map((q, i) => q + h * k[i]); } return v; }
  let W = null; const W12 = 12, MO = 10, gelu = x => 0.5 * x * (1 + erf(x / Math.SQRT2));
  function erf(x) { const t = 1 / (1 + 0.5 * abs(x)), r = t * exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? 1 - r : r - 1; }
  const load = () => W || (W = OPDATA.weights.map(([s, b]) => { const c = atob(b), o = new Float64Array(c.length / 2); for (let i = 0; i < o.length; i++) { let v = c.charCodeAt(2 * i) | (c.charCodeAt(2 * i + 1) << 8); if (v > 32767) v -= 65536; o[i] = v * s / 32767; } return o; }));
  function net(u) {
    const w = load(), N = u.length, C = W12; let v = Array.from({ length: C }, (_, c) => Float64Array.from(u, q => w[0][c] * q + w[1][c]));
    const cs = Array.from({ length: N }, (_, i) => cos(2 * PI * i / N)), sn = Array.from({ length: N }, (_, i) => sin(2 * PI * i / N)), mix = (A, b, x) => Array.from({ length: C }, (_, d) => { const o = new Float64Array(N).fill(b[d]); for (let c = 0; c < C; c++) { const a = A[d * C + c]; for (let i = 0; i < N; i++) o[i] += a * x[c][i]; } return o; });
    for (let L = 0; L < 3; L++) {
      const R = w[2 + 3 * L], F = v.map(x => Array.from({ length: MO }, (_, k) => { let a = 0, b = 0; for (let i = 0; i < N; i++) { const j = k * i % N; a += x[i] * cs[j]; b -= x[i] * sn[j]; } return [a / N, b / N]; })), o = mix(w[3 + 3 * L], w[4 + 3 * L], v);
      for (let d = 0; d < C; d++) for (let k = 0; k < MO; k++) { let a = 0, b = 0; for (let c = 0; c < C; c++) { const p = R[2 * ((k * C + c) * C + d)], q = R[2 * ((k * C + c) * C + d) + 1], [x, y] = F[c][k]; a += x * p - y * q; b += x * q + y * p; } const z = k ? 2 : 1; for (let i = 0; i < N; i++) { const j = k * i % N; o[d][i] += z * (a * cs[j] - b * sn[j]); } }
      v = o.map(x => x.map(gelu));
    }
    v = mix(w[11], w[12], v).map(x => x.map(gelu)); return Float64Array.from({ length: N }, (_, i) => v.reduce((s, x, c) => s + w[13][c] * x[i], w[14][0]));
  }
  // u - c moves with the velocity c: solve for zero mean, then shift by c T (interpolation by Fourier series)
  function shift(u, d) { const N = u.length, re = Float64Array.from(u), im = new Float64Array(N); fft(re, im); for (let i = 0; i < N; i++) { const k = i < N / 2 ? i : i - N, a = -2 * PI * k * d, c = cos(a), s = i === N / 2 ? 0 : sin(a), x = re[i]; re[i] = x * c - im[i] * s; im[i] = x * s + im[i] * c; } fft(re, im, true); return re; }
  function sym(u, T = TE) { const c = u.reduce((a, b) => a + b, 0) / u.length; return shift(net(u.map(q => q - c)), c * T).map(q => q + c); }
  const error = (p, y) => sqrt(p.reduce((s, q, i) => s + (q - y[i]) ** 2, 0) / y.reduce((s, q) => s + q * q, 0));
  return { initial, grid, solve, simple, net, sym, shift, error, nu: NUE, T: TE, width: W12, modes: MO, erf };
})();
if (typeof module !== 'undefined') module.exports = OPER;
