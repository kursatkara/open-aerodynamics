/* ---------- flow control: laminar boundary layer with suction, airfoil with a jet at its trailing edge, a wake with feedback ---------- */
/* Needs no other script. */
const CT = (() => {
  const { PI, sin, cos, sqrt, exp, abs, max, min, hypot, atan2 } = Math;
  /* Laminar boundary layer in the outer flow U(x), by an implicit march. Lengths over L, speeds over V, y in L/√Re. vw(x) = velocity at the wall
     times √Re, negative = suction. It starts at x0 with the profile of a plate, whose thickness is that of a plate of length x0.
     Ends where the wall shear, which falls like the root of the distance, reaches zero.
     Returns stations { x, tau, d1, th, u } with tau = ∂u/∂y at the wall, sep = the place of separation or null, and end = how the march ended: 'end' (at x1), 'zero', 'estimate' or 'failed' (then stop = the last station) */
  function layer({ U, vw = () => 0, x0 = 1e-3, x1 = 1, dx = 1e-3, N = 160, ymax = 9, keep = [] }) {
    // the coordinate η = y / δ(x) with δ = √x keeps the grid on the layer: u ux + v uy = U U' + uyy. Stream function ψ = √x F(x, η), u = F_η
    const h = ymax / N, U1 = x => (U(x + 1e-5) - U(x - 1e-5)) / 2e-5, out = [], shots = [];
    // Blasius by shooting, F''' + F F''/2 = 0
    let u = new Float64Array(N + 1), F = new Float64Array(N + 1); { let q = [0, 0, 0.332057]; const d = p => [p[1], p[2], -p[0] * p[2] / 2]; for (let j = 0; j <= N; j++) { u[j] = q[1]; F[j] = q[0]; const a = d(q), b = d(q.map((v, i) => v + h / 2 * a[i])), c = d(q.map((v, i) => v + h / 2 * b[i])), e = d(q.map((v, i) => v + h * c[i])); q = q.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + e[i])); } }
    { const s = U(x0) / u[N]; u = u.map(v => v * s); F = F.map(v => v * s + wall(x0) / sqrt(x0)); }
    const note = x => { const D = sqrt(x), Ue = U(x); let d1 = 0, th = 0; for (let j = 0; j < N; j++) { const a = (u[j] + u[j + 1]) / 2 / Ue; d1 += (1 - a) * h * D; th += a * (1 - a) * h * D; } return { x, tau: (-3 * u[0] + 4 * u[1] - u[2]) / (2 * h * D), d1, th }; };
    out.push(note(x0)); let x = x0, sep = null, end = 'end', stop = null; let ks = keep.slice().sort((a, b) => a - b); let P = null, dp = 0;
    const a = new Float64Array(N + 1), b = new Float64Array(N + 1), c = new Float64Array(N + 1), r = new Float64Array(N + 1);
    while (x < x1 - 1e-9) {
      const d = min(dx, max(x * 0.05, 1e-5), x1 - x), X = x + d, Ue = U(X), dU = U1(X), old = u, Fo = F, w = P ? d / dp : 0; const Q = P; let v = Q ? old.map((q, j) => q + w * (q - Q.u[j])) : Float64Array.from(old), G = Float64Array.from(F), ok = false;      // the first guess continues the change of the last step; if that does not converge, the last profile is the guess
      // second order backward differences in x after the first step
      const c0 = Q ? (1 + 2 * w) / (1 + w) : 1, c1 = Q ? -(1 + w) : -1, c2 = Q ? w * w / (1 + w) : 0;
      for (let it = 0, again = !!Q; it < 120; it++) {
        c[0] = 0; b[0] = 1; r[0] = 0; a[N] = 0; b[N] = 1; r[N] = Ue;
        for (let j = 1; j < N; j++) {
          // x u u_x - (F/2 + x F_x) u_η = x U U' + u_ηη + (wall) ; F(0) carries the suction: ψ_w = -∫ vw dx
          const Fx = (c0 * G[j] + c1 * Fo[j] + c2 * (Q ? Q.F[j] : 0)) / d, A = G[j] / 2 + X * Fx, m = X * max(v[j], 0) / d;
          a[j] = -1 / (h * h) + A / (2 * h); c[j] = -1 / (h * h) - A / (2 * h); b[j] = 2 / (h * h) + m * c0; r[j] = X * Ue * dU - m * (c1 * old[j] + c2 * (Q ? Q.u[j] : 0));
        }
        for (let j = 1; j <= N; j++) { const f = a[j] / b[j - 1]; b[j] -= f * c[j - 1]; r[j] -= f * r[j - 1]; } const n = new Float64Array(N + 1); n[N] = r[N] / b[N]; for (let j = N - 1; j >= 0; j--) n[j] = (r[j] - c[j] * n[j + 1]) / b[j];
        let e = 0; for (let j = 0; j <= N; j++) e = max(e, abs(n[j] - v[j])); v = it < 10 ? n : v.map((q, j) => 0.5 * (q + n[j]));
        // stream function at the wall from the suction so far
        const g = new Float64Array(N + 1); g[0] = wall(X) / sqrt(X); for (let j = 1; j <= N; j++) g[j] = g[j - 1] + h * (v[j] + v[j - 1]) / 2; G = g; if (e < 1e-8) { ok = true; break; } if (again && (it === 119 || !(e < 1e3))) { again = false; it = -1; v = Float64Array.from(old); G = Float64Array.from(F); continue; } if (!(e < 1e3)) break;
      }
      const was = out[out.length - 1]; P = { u: old, F: Fo }; dp = d; u = v; F = G; const now = ok ? note(X) : null;
      /* The layer ends in one of two ways. end = 'zero': the shear stress is zero or negative after a converged step. end = 'estimate': the step does not
         converge, as the equations are singular at separation (Goldstein). Both times τ² falls linearly near the end, and its zero is taken as the place.
         If that zero is not close, end = 'failed' and sep stays null: this says nothing about separation. */
      if (!now || !(now.tau > 0)) {
        const b = out[max(0, out.length - 6)], t2 = (b.tau ** 2 - was.tau ** 2) / (was.x - b.x), zero = t2 > 0 ? was.x + was.tau ** 2 / t2 : Infinity;
        if (now) { end = 'zero'; sep = min(zero, X); } else if (zero - was.x <= max(4 * dx, 0.03 * was.x)) { end = 'estimate'; sep = zero; } else { end = 'failed'; stop = was.x; } break;
      }
      out.push(now); x = X; while (ks.length && ks[0] <= x + 1e-9) shots.push({ x: ks.shift(), at: x, y: [...u].map((q, j) => j * h * sqrt(x)), u: [...u].map(q => q / Ue) });
    }
    return { out, sep, end, stop, shots };
    function wall(X) { return -integral(X); }
    function integral(X) { const c = layer.memo; if (c && c.f === vw && c.x <= X) { c.s += quad(c.x, X); c.x = X; return c.s; } layer.memo = { f: vw, x: X, s: quad(0, X) }; return layer.memo.s; }
    function quad(p, q) { const n = max(4, Math.ceil((q - p) / 2e-3)); let s = 0; for (let i = 0; i < n; i++) s += vw(p + (i + 0.5) * (q - p) / n); return s * (q - p) / n; }
  }

  /* Similar layers with suction: f''' + f f'' + β(1 - f'²) = 0, f(0) = s (s > 0 suction), f'(0) = 0, f'(∞) = 1. Returns f''(0) or null */
  function similar(beta, s = 0, Y = 8, n = 400) {
    const h = Y / n, run = (w, keep) => { let q = [s, 0, w], l = keep && [[0, 0, w]]; const d = p => [p[1], p[2], -p[0] * p[2] - beta * (1 - p[1] * p[1])]; for (let i = 1; i <= n; i++) { const a = d(q), b = d(q.map((v, i) => v + h / 2 * a[i])), c = d(q.map((v, i) => v + h / 2 * b[i])), e = d(q.map((v, i) => v + h * c[i])); q = q.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + e[i])); if (keep) l.push([i * h, q[1], q[2]]); if (q[1] > 1.5) return keep ? l : 1; if (q[1] < -0.5) return keep ? l : -1; } return keep ? l : q[1] - 1; };
    let a = 0, b = 6; if (run(0) > 0) return null; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (run(m) > 0) b = m; else a = m; } return { w: (a + b) / 2, profile: run((a + b) / 2, true) };
  }

  /* Thin airfoil (a flat plate, 0 < x < 1) whose jet leaves the trailing edge, linear theory. The jet is a vortex sheet with the momentum J per span,
     γ/V = (Cμ/2) z''(x), where cμ = J/(q c). Unknown: the vortices of plate and jet. alpha and delta (the jet's angle to the chord, down) in radians.
     Returns cl, the share of it that is the reaction of the jet, and the path of the jet */
  const jets = {};
  function jet(cmu) {
    const key = cmu.toFixed(4); if (jets[key]) return jets[key]; const N = 60, M = 110, n = N + M, xb = [], xc = [], ed = [];
    // plate: x = (1 - cos)/2, fine at both ends; jet: from 1 to about 60 chords, growing steps
    for (let i = 0; i <= N; i++) ed.push((1 - cos(PI * i / N)) / 2); let d = ed[N] - ed[N - 1]; const Lf = 60; let g = 1.05; { let a = 1.0001, b = 2; for (let i = 0; i < 80; i++) { g = (a + b) / 2; if (d * (g ** M - 1) / (g - 1) > Lf) b = g; else a = g; } } for (let i = 1; i <= M; i++) ed.push(ed[N + i - 1] + d * g ** (i - 1));
    for (let i = 0; i < n; i++) { const w = ed[i + 1] - ed[i]; xb.push(ed[i] + w / 4); xc.push(ed[i] + 3 * w / 4); }
    /* z'(x) = w/V with w = -(1/2π)∫γ/(x - x')dx' + α V. On the plate z' = 0 in body axes: α = (1/2π)ΣΓ/(xc - xb). On the jet with slope θ = z' (measured from the chord):
       θ(xc) = α - (1/2π)ΣΓ/(xc - xb), and Γ_j = (Cμ/2)(θ at the end of the piece - θ at its beginning), θ = -δ at the edge */
    const A = Array.from({ length: n }, () => new Float64Array(n + 2));
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = 1 / (2 * PI * (xc[i] - xb[j])); A[i][n] = 1; A[i][n + 1] = 0;
      if (i >= N) { for (let j = N; j < i; j++) A[i][j] += 2 / cmu; A[i][i] += 0.75 * 2 / cmu; A[i][n + 1] = 1; } }      // θ(xc) = -δ + (2/Cμ)ΣΓ up to xc; so ΣΓ/(2π..) + (2/Cμ)ΣΓ = α + δ
    for (let c = 0; c < n; c++) { let b = c; for (let r = c + 1; r < n; r++) if (abs(A[r][c]) > abs(A[b][c])) b = r; [A[c], A[b]] = [A[b], A[c]]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k < n + 2; k++) A[r][k] -= f * A[c][k]; } }
    const S = [0, 1].map(m => { const x = new Float64Array(n); for (let r = n - 1; r >= 0; r--) { let s = A[r][n + m]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; } return x; });
    const plate = S.map((x, m) => { let s = 0; for (let j = 0; j < N; j++) s += x[j]; return 2 * s; });      // pressure lift for α = 1 and δ = 1
    return (jets[key] = { N, M, ed, xb, G: S, plate, la: plate[0] + cmu, ld: plate[1] + cmu, cmu });          // the reaction of the jet: cμ(α + δ)
  }
  function flapped(cmu, alpha, delta) { const q = jet(cmu), { N, M, ed } = q, g = j => q.G[0][j] * alpha + q.G[1][j] * delta; let th = -delta, z = 0; const path = [[1, 0]]; for (let j = N; j < N + M; j++) { const a = th; th += 2 / cmu * g(j); z += (a + th) / 2 * (ed[j + 1] - ed[j]); path.push([ed[j + 1], z]); } return { cl: q.la * alpha + q.ld * delta, react: cmu * (alpha + delta), path, load: Array.from({ length: N }, (_, j) => [(ed[j] + ed[j + 1]) / 2, 2 * g(j) / (ed[j + 1] - ed[j])]) }; }
  const spence = c => [2 * PI * (1 + 0.151 * sqrt(c) + 0.219 * c), 2 * sqrt(PI * c) * sqrt(1 + 0.151 * sqrt(c) + 0.139 * c)];

  /* A wake as an oscillator: dA/dt = (σ + iω)A - l|A|²A + b u, with u = -K Re(e^{iφ} A(t - τ)), |u| <= umax. A complex. Classical Runge-Kutta steps, the
     control held over each. returns [t, Re A, Im A, u] */
  function wake({ sg = 0.1, om = 1, l = 0.1, b = 1, K = 0, phi = 0, tau = 0, umax = Infinity, T = 100, dt = 0.05, on = 0, A0 = [1, 0], ctrl }) {
    let [x, y] = A0; const out = [[0, x, y, 0]], lag = Math.round(tau / dt), f = (x, y, u) => { const g = sg - l * (x * x + y * y); return [g * x - om * y + b * u, g * y + om * x]; };
    for (let i = 0; i < T / dt; i++) {
      const t = i * dt, p = out[max(0, i - lag)]; let u = 0; if (t >= on) u = ctrl ? ctrl(p[1], p[2], t) : -K * (cos(phi) * p[1] - sin(phi) * p[2]); u = max(-umax, min(umax, u));
      const a = f(x, y, u), q = f(x + dt / 2 * a[0], y + dt / 2 * a[1], u), c = f(x + dt / 2 * q[0], y + dt / 2 * q[1], u), d = f(x + dt * c[0], y + dt * c[1], u); x += dt / 6 * (a[0] + 2 * q[0] + 2 * c[0] + d[0]); y += dt / 6 * (a[1] + 2 * q[1] + 2 * c[1] + d[1]); out.push([t + dt, x, y, u]);
    } return out;
  }
  // growth rate of small disturbances with feedback and delay: the roots s of (s - σ)² + ω² + bK e^{-sτ}[(s - σ)cosφ - ω sinφ] = 0, by Newton from the free one
  function growth({ sg = 0.1, om = 1, b = 1, K = 0, phi = 0, tau = 0 }) {
    let best = -Infinity; const F = (r, i) => { const a = r - sg, e = exp(-r * tau), c = b * K * e * cos(i * tau), d = -b * K * e * sin(i * tau), p = a * cos(phi) - om * sin(phi), q = i * cos(phi); return [a * a - i * i + om * om + c * p - d * q, 2 * a * i + c * q + d * p]; };
    for (let s0 = 0; s0 < 60; s0++) { let r = -1 + 0.35 * (s0 % 6), i = 0.25 * om * Math.floor(s0 / 6), ok = false; for (let n = 0; n < 60; n++) { const [f, g] = F(r, i), e = 1e-6, [a, c] = F(r + e, i), p = (a - f) / e, q = (c - g) / e, D = p * p + q * q; if (!(D > 1e-20)) break; const u = (f * p + g * q) / D, v = (g * p - f * q) / D; r -= u; i -= v; if (hypot(u, v) < 1e-11) { ok = true; break; } if (!(hypot(r, i) < 50)) break; } if (ok && r > best) best = r; } return best;
  }
  return { layer, similar, jet, flapped, spence, wake, growth };
})();
if (typeof module !== 'undefined') module.exports = CT;
