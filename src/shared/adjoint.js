/* Flow models with their adjoints, written out by hand, for the section on differentiable solvers.
   design: a camber line from a wanted loading, with N vortices at a quarter and control points at three quarters of N equal pieces (thin airfoil).
   burgers: u_t + (u²/2)_x = ν u_xx on a periodic length, central differences and forward Euler steps; the derivative goes back through all steps.
   lorenz: the Lorenz system with Runge-Kutta steps; derivative of the time average of z for the parameter r. */
const ADJ = (() => {
  const { PI, sin, cos, sqrt, log, max, abs } = Math, range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  // LU with row exchanges; solve(b) for A x = b, solveT(c) for Aᵀ x = c
  function lu(A0) {
    const n = A0.length, A = A0.map(r => r.slice()), p = range(n, i => i); for (let k = 0; k < n; k++) { let m = k; for (let i = k + 1; i < n; i++) if (abs(A[i][k]) > abs(A[m][k])) m = i; [A[k], A[m]] = [A[m], A[k]]; [p[k], p[m]] = [p[m], p[k]]; for (let i = k + 1; i < n; i++) { const q = A[i][k] /= A[k][k]; for (let j = k + 1; j < n; j++) A[i][j] -= q * A[k][j]; } }
    return { solve(b) { const x = p.map(i => b[i]); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) x[i] -= A[i][j] * x[j]; for (let i = n - 1; i >= 0; i--) { for (let j = i + 1; j < n; j++) x[i] -= A[i][j] * x[j]; x[i] /= A[i][i]; } return x; }, solveT(c) { const y = c.slice(), x = new Array(n); for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) y[i] -= A[j][i] * y[j]; y[i] /= A[i][i]; } for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j < n; j++) y[i] -= A[j][i] * y[j]; p.forEach((q, i) => { x[q] = y[i]; }); return x; } };
  }
  /* Unknown strengths g (per free-stream speed and chord): sum of g_j/(2π(x_i − x_j)) = α − z'(x_i). Loading l_j = 2 g_j N. Parameters: p[0] = α, and z = Σ p_k sin(kπx)/k.
     J = ½ Σ (l_j − goal_j)² / N. Adjoint: Aᵀ λ = ∂J/∂g, and dJ/dp = λᵀ ∂b/∂p. */
  function design(modes, goal, N = 40) {
    const xv = range(N, j => (j + 0.25) / N), xc = range(N, i => (i + 0.75) / N), M = lu(xc.map(x => xv.map(y => 1 / (2 * PI * (x - y))))), B = xc.map(x => range(modes + 1, k => (k ? -PI * cos(k * PI * x) : 1))), G = xv.map(goal); let runs = 0;
    const flow = p => { runs++; return M.solve(B.map(r => dot(r, p))); }, load = g => g.map(q => 2 * q * N), cost = g => load(g).reduce((s, l, j) => s + (l - G[j]) ** 2 / 2 / N, 0), camber = p => x => { let z = 0; for (let k = 1; k <= modes; k++) z += p[k] * sin(k * PI * x) / k; return z; };
    const adjoint = p => { const g = flow(p), l = load(g); runs++; const lam = M.solveT(l.map((q, j) => 2 * (q - G[j]))); return { g, lam, J: cost(g), d: range(modes + 1, k => lam.reduce((s, q, i) => s + q * B[i][k], 0)) }; }, differences = (p, h = 1e-4) => { const g = flow(p), J = cost(g); return { g, J, d: p.map((q, k) => { const r = p.slice(); r[k] += h; return (cost(flow(r)) - J) / h; }) }; };
    // conjugate gradients; J is quadratic here, so the best step along a direction comes from one more flow
    function descend(steps, how = 'adjoint', p = new Array(modes + 1).fill(0)) { runs = 0; const H = []; let s = null, old = 0; for (let i = 0; i <= steps; i++) { const a = how === 'adjoint' ? adjoint(p) : differences(p), n = dot(a.d, a.d); H.push({ p, runs, J: a.J, g: a.g, d: a.d }); if (i === steps || n < 1e-22) break; s = a.d.map((q, k) => -q + (s ? n / old * s[k] : 0)); old = n; const l = load(flow(s)), step = -dot(a.d, s) / (dot(l, l) / N); p = p.map((q, k) => q + step * s[k]); } return H; }
    return { N, modes, xv, xc, B, goal: G, flow, load, cost, camber, adjoint, differences, descend, cl: g => 2 * g.reduce((a, b) => a + b, 0) };
  }
  // the exact answer for a constant loading l: lift coefficient l, no angle of attack
  const meanline = (l, x) => (x <= 0 || x >= 1 ? 0 : -l / (4 * PI) * ((1 - x) * log(1 - x) + x * log(x)));
  function burgers({ n = 64, nu = 0.02, T = 0.3, steps = 300 } = {}) {
    const dx = 1 / n, dt = T / steps, a = dt / (4 * dx), b = nu * dt / dx / dx, up = i => (i + 1) % n, dn = i => (i + n - 1) % n, step = u => u.map((q, i) => q - a * (u[up(i)] ** 2 - u[dn(i)] ** 2) + b * (u[up(i)] - 2 * q + u[dn(i)]));
    const run = u0 => { const U = [u0]; for (let k = 0; k < steps; k++) U.push(step(U[k])); return U; }, cost = (u, goal) => u.reduce((s, q, i) => s + (q - goal[i]) ** 2 * dx / 2, 0);
    const back = (U, goal) => { let l = U[steps].map((q, i) => (q - goal[i]) * dx); const L = [l]; for (let k = steps - 1; k >= 0; k--) { const u = U[k], m = l; l = m.map((q, i) => q + 2 * a * u[i] * (m[up(i)] - m[dn(i)]) + b * (m[up(i)] - 2 * q + m[dn(i)])); L.push(l); } return L.reverse(); };
    // the same steps with complex numbers u + i w: the imaginary part of J divided by h is the derivative
    const complex = (u0, w0, goal) => { let u = u0, w = w0; for (let k = 0; k < steps; k++) { const U = u, W = w, re = i => U[i] ** 2 - W[i] ** 2, im = i => 2 * U[i] * W[i]; u = U.map((q, i) => q - a * (re(up(i)) - re(dn(i))) + b * (U[up(i)] - 2 * q + U[dn(i)])); w = W.map((q, i) => q - a * (im(up(i)) - im(dn(i))) + b * (W[up(i)] - 2 * q + W[dn(i)])); } return u.reduce((s, q, i) => s + (q - goal[i]) * w[i] * dx, 0); };
    return { n, dx, dt, steps, x: range(n, i => i * dx), step, run, cost, back, complex };
  }
  function lorenz(r, T, { dt = 0.005, start = [1, 1, 28], spin = 20 } = {}) {
    const f = (s, r) => [10 * (s[1] - s[0]), s[0] * (r - s[2]) - s[1], s[0] * s[1] - 8 / 3 * s[2]], ft = (s, d) => [10 * (d[1] - d[0]), d[0] * (r - s[2]) - s[0] * d[2] - d[1] + s[0], d[0] * s[1] + s[0] * d[1] - 8 / 3 * d[2]], ax = (a, h, b) => a.map((q, i) => q + h * b[i]);
    const go = (s, d) => { const k1 = f(s, r), e1 = ft(s, d), s2 = ax(s, dt / 2, k1), k2 = f(s2, r), e2 = ft(s2, ax(d, dt / 2, e1)), s3 = ax(s, dt / 2, k2), k3 = f(s3, r), e3 = ft(s3, ax(d, dt / 2, e2)), s4 = ax(s, dt, k3), k4 = f(s4, r), e4 = ft(s4, ax(d, dt, e3)); return [s.map((q, i) => q + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])), d.map((q, i) => q + dt / 6 * (e1[i] + 2 * e2[i] + 2 * e3[i] + e4[i]))]; };
    let s = start, d = [0, 0, 0]; for (let i = 0; i < Math.round(spin / dt); i++) s = go(s, d)[0]; const first = s; d = [0, 0, 0]; let I = 0, D = 0; const n = Math.round(T / dt), P = []; for (let i = 1; i <= n; i++) { const z = s[2], e = d[2]; [s, d] = go(s, d); I += dt * (z + s[2]) / 2; D += dt * (e + d[2]) / 2; P.push({ t: i * dt, s, mean: I / (i * dt), d: D / (i * dt) }); } return { P, first, mean: I / T, d: D / T };
  }
  // the average of z alone, over a long time
  function longMean(r, T, dt = 0.01) { let x = 1, y = 1, z = 25, S = 0; const n = Math.round(T / dt), skip = Math.round(30 / dt); for (let i = 0; i < n + skip; i++) { const a1 = 10 * (y - x), b1 = x * (r - z) - y, c1 = x * y - 8 / 3 * z, h = dt / 2, x2 = x + h * a1, y2 = y + h * b1, z2 = z + h * c1, a2 = 10 * (y2 - x2), b2 = x2 * (r - z2) - y2, c2 = x2 * y2 - 8 / 3 * z2, x3 = x + h * a2, y3 = y + h * b2, z3 = z + h * c2, a3 = 10 * (y3 - x3), b3 = x3 * (r - z3) - y3, c3 = x3 * y3 - 8 / 3 * z3, x4 = x + dt * a3, y4 = y + dt * b3, z4 = z + dt * c3; x += dt / 6 * (a1 + 2 * a2 + 2 * a3 + 10 * (y4 - x4)); y += dt / 6 * (b1 + 2 * b2 + 2 * b3 + x4 * (r - z4) - y4); z += dt / 6 * (c1 + 2 * c2 + 2 * c3 + x4 * y4 - 8 / 3 * z4); if (i >= skip) S += z; } return S / n; }
  return { longMean, range, dot, lu, design, meanline, burgers, lorenz };
})();
if (typeof module !== 'undefined') module.exports = ADJ;
