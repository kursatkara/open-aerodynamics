/* Numerical schemes for LES, in the browser and in Node. The grid has the spacing 1 and x = k h.
   k(name, x)             modified wavenumber k'h = re - i im of a first derivative. c2, c4: central, second and fourth order; k6: compact, sixth order
                          (Lele); u1, u3: upwind, first and third order. im > 0 damps a wave that moves to the right.
   points(name, e)        cells per wavelength at which the relative error of the wave speed is e
   packet(name, M, L)     a wave packet with M cells per wavelength on 256 periodic cells, after the distance L in cells: { num, exact }, exact in time
   asymptotic(p, q, e)    cells per wavelength for the error e after q wavelengths, leading term of a central scheme of the order p = 2, 4, 6
   burgers(form, o)       inviscid Burgers equation, central differences, RK4: energy against time and the last field. form = adv, div or skew
   shock(T)               energy of the solution of the same problem with shocks, by Godunov's method on 1000 cells
   run(o)                 cost of an explicit LES: steps, cell updates, hours on one processor */
const SCHEMES = (() => {
  const { sin, cos, exp, PI, sqrt, abs } = Math, N = 256;
  function k(s, x) {
    switch (s) {
      case 'c2': return { re: sin(x), im: 0 };
      case 'c4': return { re: (8 * sin(x) - sin(2 * x)) / 6, im: 0 };
      case 'k6': return { re: (14 / 9 * sin(x) + sin(2 * x) / 18) / (1 + 2 / 3 * cos(x)), im: 0 };
      case 'u1': return { re: sin(x), im: 1 - cos(x) };
      case 'u3': return { re: (8 * sin(x) - sin(2 * x)) / 6, im: (3 - 4 * cos(x) + cos(2 * x)) / 6 };
      default: return { re: x, im: 0 };
    }
  }
  function points(s, e) { let a = 1e-3, b = 3; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (1 - k(s, m).re / m > e) b = m; else a = m; } return 2 * PI / a; }
  function packet(s, M, L) {
    const w = 14, c = N / 2, f = Array.from({ length: N }, (_, i) => exp(-(((i - c) / w) ** 2) / 2) * cos(2 * PI * (i - c) / M)), num = new Float64Array(N), exact = new Float64Array(N);
    for (let m = 0; m <= N / 2; m++) {
      const x = 2 * PI * m / N; let a = 0, b = 0; for (let i = 0; i < N; i++) { a += f[i] * cos(x * i); b += f[i] * sin(x * i); } a *= (m && m < N / 2 ? 2 : 1) / N; b *= 2 / N; if (abs(a) + abs(b) < 1e-9) continue;
      const q = k(s, x), g = exp(-q.im * L); for (let i = 0; i < N; i++) { const t = x * i; num[i] += g * (a * cos(t - q.re * L) + b * sin(t - q.re * L)); exact[i] += a * cos(t - x * L) + b * sin(t - x * L); }
    }
    return { num: Array.from(num), exact: Array.from(exact) };
  }
  const C = { 2: 6, 4: 30, 6: 140 }, asymptotic = (p, q, e) => 2 * PI * (2 * PI * q / (C[p] * e)) ** (1 / p);
  function burgers(form, { n = 64, T = 3, dt = 0.01 } = {}) {
    const h = 2 * PI / n, w = { adv: [1, 0], div: [0, 1], skew: [1 / 3, 2 / 3] }[form], rhs = u => u.map((v, i) => { const a = u[(i + 1) % n], b = u[(i + n - 1) % n]; return -(w[0] * v * (a - b) + w[1] * (a * a - b * b) / 2) / 2 / h; });
    let u = Array.from({ length: n }, (_, i) => sin(i * h) + 0.4 * sin(2 * i * h + 1)); const E = () => u.reduce((s, v) => s + v * v, 0), E0 = E(), out = [[0, 1]], add = (a, b, c) => a.map((v, i) => v + c * b[i]);
    for (let t = 0; t < T - 1e-9; t += dt) { const a = rhs(u), b = rhs(add(u, a, dt / 2)), c = rhs(add(u, b, dt / 2)), d = rhs(add(u, c, dt)); u = u.map((v, i) => v + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); const e = E() / E0; out.push([t + dt, e]); if (!(e < 50)) break; }
    return { E: out, u };
  }
  function shock(T = 3, n = 1000) {     // Godunov's method on a fine grid: energy of the solution with shocks
    const h = 2 * PI / n, dt = 0.5 * h; let u = Array.from({ length: n }, (_, i) => sin(i * h) + 0.4 * sin(2 * i * h + 1)); const E = () => u.reduce((s, v) => s + v * v, 0), E0 = E(), out = [[0, 1]], F = (a, b) => (a > b ? Math.max(a * a, b * b) : a > 0 ? a * a : b < 0 ? b * b : 0) / 2;
    for (let i = 1; i * dt <= T; i++) { const g = u.map((v, j) => F(u[(j + n - 1) % n], v)); u = u.map((v, j) => v - dt / h * (g[(j + 1) % n] - g[j])); if (i % 10 === 0) out.push([i * dt, E() / E0]); } return out;
  }
  function run({ cells, h, U, a = 0, cfl = 1, T, rate }) { const dt = cfl * h / (U + a), steps = T / dt; return { dt, steps, updates: steps * cells, hours: steps * cells / rate / 3600 }; }
  return { k, points, packet, asymptotic, burgers, shock, run, N };
})();
if (typeof module !== 'undefined') module.exports = SCHEMES;
