/* Walls in large-eddy simulation, in the browser and in Node.
   profile(yp)            mean velocity in wall units, smooth wall: H. Reichardt's formula with kappa = 0.41 and B = 5.2
   log(yp)                the logarithmic law with the same constants
   friction(U, y, o)      friction velocity from the velocity U at the height y: { nu, z0 }, z0 > 0 for a rough wall, full = profile() instead of the log law
   model(U, y, o)         the wall layer with a pressure gradient (dpdx / density): shear stress at the wall and velocity profile, by integrating
                          (nu + nut) dU/dy = tau_w + y dpdx with nut = kappa y u_tau (1 - exp(-y+/17))^2
   pipe(n, how)           laminar flow in a round pipe on a square grid of n cells across the diameter: relative error of the volume flow. how = 'steps'
                          sets the velocity to zero in the cells outside, 'cut' uses the distance to the wall */
const WALLS = (() => {
  const { log, exp, sqrt, abs, max } = Math, K = 0.41, B = 5.2;
  const profile = y => log(1 + K * y) / K + (B - log(K) / K) * (1 - exp(-y / 11) - y / 11 * exp(-y / 3)), law = y => log(max(y, 1e-9)) / K + B;
  function friction(U, y, { nu = 1.5e-5, z0 = 0, full = false } = {}) {
    if (z0) return K * U / log(y / z0); let a = 1e-8, b = 10 * U + 1; for (let i = 0; i < 80; i++) { const m = sqrt(a * b), p = y * m / nu; if (m * (full ? profile(p) : p < 11.5 ? p : law(p)) > U) b = m; else a = m; } return sqrt(a * b);
  }
  function model(U, y, { nu = 1.5e-5, dpdx = 0, n = 400 } = {}) {
    const run = tw => { const ut = sqrt(abs(tw)) || 1e-9, us = max(ut, (nu * abs(dpdx)) ** (1 / 3)); let u = 0, a = 0; const l = [[0, 0]]; for (let i = 1; i <= n; i++) { const b = y * (i / n) ** 2.5, m = (a + b) / 2, s = tw + m * dpdx, t = K * m * us * (1 - exp(-m * us / nu / 17)) ** 2; u += s / (nu + t) * (b - a); a = b; l.push([b, u]); } return { u, l }; };
    let a = -U * U, b = U * U; for (let i = 0; i < 70; i++) { const m = (a + b) / 2; if (run(m).u > U) b = m; else a = m; } return { tw: (a + b) / 2, line: run((a + b) / 2).l };
  }
  const memo = {};
  function pipe(n, how) {
    const key = n + how; if (memo[key]) return memo[key]; const h = 2 / n, N = n + 3, u = new Float64Array(N * N), c = (N - 1) / 2, x = i => (i - c) * h + 0.17 * h, ins = [], w = 2 / (1 + Math.sin(Math.PI / n));     // the grid is not centered on the pipe
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const X = x(i), Y = x(j); if (X * X + Y * Y < 1) { const d = (a, b) => (how === 'cut' ? Math.min(1, max(1e-3, (sqrt(max(0, 1 - b * b)) - a) / h)) : 1); ins.push([j * N + i, d(X, Y), d(-X, Y), d(Y, X), d(-Y, X)]); } }
    for (let q = 0; q < 14 * n; q++) for (const [k, e, o, no, s] of ins) { const p = 2 / (e * (e + o)), r = 2 / (o * (e + o)), t = 2 / (no * (no + s)), v = 2 / (s * (no + s)), z = (h * h + (e === 1 ? p * u[k + 1] : 0) + (o === 1 ? r * u[k - 1] : 0) + (no === 1 ? t * u[k + N] : 0) + (s === 1 ? v * u[k - N] : 0)) / (p + r + t + v); u[k] += Math.min(w, 1.9) * (z - u[k]); }
    let Q = 0; u.forEach(z => { Q += z * h * h; }); return (memo[key] = Q / (Math.PI / 8) - 1);
  }
  return { K, B, profile, law, friction, model, pipe };
})();
if (typeof module !== 'undefined') module.exports = WALLS;
