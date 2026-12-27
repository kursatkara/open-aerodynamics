/* Entry vehicles: the path through an exponential atmosphere, the pressure on blunt bodies from modified Newtonian theory, and the
   pitching motion of a capsule. SI units, angles in radians. The flight-path angle is negative below the horizon.
   tools/numbers/<section>.js of the sections on entry vehicles compares these functions with independent calculations. */
const ENTRY = (() => {
  const { sin, cos, tan, asin, atan2, exp, sqrt, log, abs, PI, max, min, hypot, E } = Math, rad = PI / 180;
  /* ---------- planets: density rho0 exp(-h/H), gravity g at the surface, radius R, constant k of the heating law, top of the atmosphere ---------- */
  const PLANET = {
    Earth: { rho0: 1.225, H: 7200, g: 9.81, R: 6371e3, k: 1.7415e-4, top: 125e3 },
    Mars: { rho0: 0.020, H: 11100, g: 3.71, R: 3390e3, k: 1.9027e-4, top: 125e3 }
  };
  const density = (P, h) => P.rho0 * exp(-h / P.H), altitude = (P, rho) => P.H * log(P.rho0 / rho);
  /* Allen and Eggers: a straight path and no gravity. gam = angle below the horizon as a positive number, B = m/(CD S) */
  function allen(P, B, V, gam) {
    const rs = B * sin(gam) / P.H, amax = V * V * sin(gam) / (2 * E * P.H);      // rs = the density at which the deceleration is largest
    return { rs, amax, Vof: rho => V * exp(-rho / (2 * rs)), aof: rho => rho * V * V * exp(-rho / rs) / (2 * B), ha: altitude(P, rs), Va: V * exp(-0.5), hq: altitude(P, rs / 3), Vq: V * exp(-1 / 6),
      qmax: Rn => P.k * V ** 3 * exp(-0.5) * sqrt(rs / (3 * Rn)), Q: Rn => P.k * V * V * sqrt(PI * B * P.H / (Rn * sin(gam))) };
  }
  /* Point mass over a sphere that does not turn, by the fourth-order Runge-Kutta method. gam < 0 downward, LD = lift over drag.
     Returns rows [t, h, V, gam, deceleration of drag and lift in m/s^2, distance]. Ends on the ground (h = 0), below Vend, or when it leaves the atmosphere. */
  function path(P, B, V, gam, { LD = 0, dt = 0.25, Vend = 150, tmax = 3000, gravity = true } = {}) {
    const rate = ([h, v, a]) => { const D = density(P, h) * v * v / (2 * B), r = P.R + h, g = gravity ? P.g * (P.R / r) ** 2 : 0; return [v * sin(a), -D - g * sin(a), gravity ? (LD * D - (g - v * v / r) * cos(a)) / v : LD * D / v, v * cos(a) * P.R / r]; };
    let y = [P.top, V, gam, 0], t = 0; const out = [], add = (a, b, h) => a.map((q, i) => q + h * b[i]), keep = () => out.push([t, y[0], y[1], y[2], density(P, y[0]) * y[1] * y[1] / (2 * B) * sqrt(1 + LD * LD), y[3]]); keep();
    while (t < tmax) { const a = rate(y), b = rate(add(y, a, dt / 2)), c = rate(add(y, b, dt / 2)), d = rate(add(y, c, dt)); y = y.map((q, i) => q + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); t += dt; keep();
      if (y[0] < 0) { const a = out[out.length - 2], b = out[out.length - 1], s = a[1] / (a[1] - b[1]); out[out.length - 1] = a.map((q, i) => q + s * (b[i] - q)); out[out.length - 1][1] = 0; break; }      // the last point lies on the ground
      if (y[1] < Vend || (y[0] > P.top + 1 && y[2] > 0)) break; }
    return out;
  }
  const heat = (P, Rn, rho, V) => P.k * sqrt(rho / Rn) * V ** 3;
  // the largest deceleration and heating along a path, with where they occur, and the heat load
  function peaks(P, Rn, l) { const o = { a: 0, q: 0, Q: 0 }; l.forEach((r, i) => { const q = heat(P, Rn, density(P, r[1]), r[2]); if (r[4] > o.a) Object.assign(o, { a: r[4], ha: r[1], Va: r[2], ta: r[0], ga: r[3] }); if (q > o.q) Object.assign(o, { q, hq: r[1], Vq: r[2], tq: r[0] }); if (i) o.Q += (q + o.was) / 2 * (r[0] - l[i - 1][0]); o.was = q; }); return o; }

  /* ---------- modified Newtonian theory: Cp = Cpm (V.n)^2 on faces that see the stream, 0 on the others ----------
     Lengths in base diameters d, area pi d^2/4. x runs from the nose toward the back, along the axis; the stream at the angle a comes
     toward +x and +z. CN is positive toward +z, Cm is positive nose up. */
  // sphere-cone: th = half angle, rn = nose radius over base radius
  const coneCA = (th, rn, Cpm) => Cpm * (0.5 * rn * rn * (1 - sin(th) ** 4) + sin(th) ** 2 * (1 - (rn * cos(th)) ** 2));      // at zero angle
  // outline [x, r] of a sphere-cone forebody, then a cone frustum as a back cover: ab = its angle to the axis, rb = radius of its flat end
  function outline(th, rn, back) {
    const R = 0.5, N = rn * R, l = [], n = 24; for (let i = 0; i <= n; i++) { const p = (PI / 2 - th) * i / n; l.push([N * (1 - cos(p)), N * sin(p)]); }
    const [x, r] = l[l.length - 1]; if (R > r + 1e-9) for (let i = 1; i <= 12; i++) l.push([x + (R - r) * i / 12 / tan(th), r + (R - r) * i / 12]);
    if (back) { const e = l[l.length - 1][0]; for (let i = 1; i <= 10; i++) l.push([e + (R - back.r) * i / 10 / tan(back.a), R + (back.r - R) * i / 10]); l.push([l[l.length - 1][0], 0]); } return l;
  }
  // a spherical heat shield of the radius Rs (in diameters)
  const cap = Rs => { const e = asin(0.5 / Rs), l = []; for (let i = 0; i <= 40; i++) l.push([Rs * (1 - cos(e * i / 40)), Rs * sin(e * i / 40)]); return l; };
  /* forces by adding up rings of a body of revolution, in body axes, with the moment about the nose */
  function newton(l, a, Cpm, m = 72) {
    let CA = 0, CN = 0, Cm = 0; const c = cos(a), s = sin(a);
    for (let i = 1; i < l.length; i++) {
      const [x0, r0] = l[i - 1], [x1, r1] = l[i], dx = x1 - x0, dr = r1 - r0, L = hypot(dx, dr); if (L < 1e-12) continue;
      const nx = -dr / L, nr = dx / L;                                    // the normal, out of the body
      for (const g of [0.5 - sqrt(3) / 6, 0.5 + sqrt(3) / 6]) {           // two Gauss points along the ring
        const x = x0 + g * dx, r = r0 + g * dr;
        for (let j = 0; j < m; j++) { const f = PI * (j + 0.5) / m, vn = c * nx + s * nr * cos(f); if (vn >= 0) continue; const w = Cpm * vn * vn * r * (L / 2) * (2 * PI / m) / (PI / 4); CA -= w * nx; CN -= w * nr * cos(f); Cm += w * (nr * cos(f) * x - nx * r * cos(f)); }
      }
    }
    return { CA, CN, Cm };
  }
  // about a center of gravity at x = xc, z = zc
  const about = (F, xc, zc = 0) => F.Cm + F.CN * xc - F.CA * zc;
  const wind = (F, a) => ({ CL: F.CN * cos(a) - F.CA * sin(a), CD: F.CA * cos(a) + F.CN * sin(a) });
  const slope = (l, Cpm, xc) => { const e = 0.01, F = newton(l, e, Cpm); return { CNa: F.CN / e, Cma: about(F, xc) / e }; };

  /* ---------- pitching motion ----------
     Values of a body: d, S, m, I, CA (= CD), CLa, Cma, damping C(a) = Cmq + Cma-dot for the rate a' d/(2V). mode 0: held at its center of
     gravity at a constant speed; 1: free to move sideways, constant speed; 2: free flight with drag. Rows [t, a, a', V]. */
  function swing(b, a0, w0, T, { mode = 2, n = 2000, rho = b.rho, V = b.V, lag = 0 } = {}) {
    const C = typeof b.C === 'function' ? b.C : () => b.C, h = T / n, out = [[0, a0, w0, V]];
    const f = ([a, w, v]) => { const q = rho * v * v * b.S * b.d / (2 * b.I); return [w, q * (b.Cma * a + C(a, v) * w * b.d / (2 * v)) - (mode ? rho * v * b.S * b.CLa / (2 * b.m) * w : 0), mode === 2 ? -rho * v * v * b.S * b.CA / (2 * b.m) : 0]; };
    let y = [a0, w0, V]; for (let i = 0; i < n; i++) { const add = (k, z) => y.map((q, j) => q + z * k[j]), k1 = f(y), k2 = f(add(k1, h / 2)), k3 = f(add(k2, h / 2)), k4 = f(add(k3, h)); y = y.map((q, j) => q + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); out.push([(i + 1) * h, ...y]); }
    return out;
  }
  /* the same motion per diameter flown, where the speed drops out: rows [distance/d, a, a']. The damping may depend on the angle. */
  function ride(b, a0, s, { mode = 2, n = 2000, w0 = 0, rho = b.rho } = {}) {
    const C = typeof b.C === 'function' ? b.C : () => b.C, k = rho * b.S * b.d / (2 * b.m), kI = rho * b.S * b.d ** 3 / (2 * b.I), g = (mode ? -k * b.CLa : 0) + (mode === 2 ? k * b.CA : 0), h = s / n, out = [[0, a0, w0]], f = (a, w) => (g + kI * C(a) / 2) * w + kI * b.Cma * a;
    let a = a0, w = w0; for (let i = 1; i <= n; i++) { const k1 = f(a, w), a2 = a + h / 2 * w, w2 = w + h / 2 * k1, k2 = f(a2, w2), a3 = a + h / 2 * w2, w3 = w + h / 2 * k2, k3 = f(a3, w3), a4 = a + h * w3, w4 = w + h * k3, k4 = f(a4, w4); a += h / 6 * (w + 2 * w2 + 2 * w3 + w4); w += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); out.push([i * h, a, w]); }
    return out;
  }
  // per diameter flown: k = rho S d/(2m), kI = rho S d^3/(2I), growth rate and wave number of a'' - 2 g a' + w^2 a = 0
  const perD = (b, rho = b.rho) => { const k = rho * b.S * b.d / (2 * b.m), kI = rho * b.S * b.d ** 3 / (2 * b.I); return { k, kI, w: sqrt(-kI * b.Cma), g: C => 0.5 * (k * (b.CA - b.CLa) + kI * C / 2), gT: C => kI * C / 4, gH: C => 0.5 * (-k * b.CLa + kI * C / 2) }; };
  // damping at which the amplitude neither grows nor shrinks: free to heave, and in free flight with drag
  const critical = b => ({ heave: 2 * b.I * b.CLa / (b.m * b.d * b.d), flight: -2 * b.I * (b.CA - b.CLa) / (b.m * b.d * b.d) });
  /* ---------- a shot in a ballistic range ----------
     p = [angle at the first station, its rate divided by w0, C_m-alpha, C0, C2], angles in degrees, C(a) = C0 + C2 (a/10 deg)^2. The other
     values of the body b are known. Stations at 0 ... s diameters, evenly spaced. Returns the angles at the stations in degrees. */
  function shoot(b, p, s, N) {
    const k = b.rho * b.S * b.d / (2 * b.m), kI = b.rho * b.S * b.d ** 3 / (2 * b.I), feed = k * (b.CA - b.CLa), w0 = sqrt(kI * -b.Cma), D = s / (N - 1), m = max(1, Math.ceil(D * w0 / 0.12)), h = D / m, [a0, r0, A, C0, C2] = p, f = (a, w) => (feed + kI * (C0 + C2 * a * a / 100) / 2) * w + kI * A * a, out = [a0];
    let a = a0, w = r0 * w0; for (let i = 1; i < N; i++) { for (let j = 0; j < m; j++) { const k1 = f(a, w), w2 = w + h / 2 * k1, k2 = f(a + h / 2 * w, w2), w3 = w + h / 2 * k2, k3 = f(a + h / 2 * w2, w3), w4 = w + h * k3, k4 = f(a + h * w3, w4); a += h / 6 * (w + 2 * w2 + 2 * w3 + w4); w += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); } out.push(a); } return out;
  }
  // inverse of a small symmetric matrix, by Gauss and Jordan
  function inverse(M) { const n = M.length, A = M.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]); for (let i = 0; i < n; i++) { let q = i; for (let r = i; r < n; r++) if (abs(A[r][i]) > abs(A[q][i])) q = r; [A[i], A[q]] = [A[q], A[i]]; const v = A[i][i]; A[i] = A[i].map(x => x / v); for (let r = 0; r < n; r++) if (r !== i) { const t = A[r][i]; if (t) A[r] = A[r].map((x, j) => x - t * A[i][j]); } } return A.map(r => r.slice(n)); }
  // derivatives of the angles at the stations by the parameters
  const EPS = [1e-4, 1e-4, 1e-6, 1e-4, 1e-4], jacobian = (b, p, s, N, use) => { const J = use.map(i => { const q = p.slice(), r = p.slice(); q[i] += EPS[i]; r[i] -= EPS[i]; const u = shoot(b, q, s, N), v = shoot(b, r, s, N); return u.map((x, j) => (x - v[j]) / (2 * EPS[i])); }); return J; };
  const normalM = J => J.map(a => J.map(b => a.reduce((t, x, i) => t + x * b[i], 0)));
  /* nonlinear least squares by the method of Gauss and Newton with step control; use = the parameters that are fitted.
     Returns p, the covariance for the noise sd, the residuals and the sum of their squares divided by sd^2 */
  function fitShot(b, y, s, sd, start, use = [0, 1, 2, 3, 4]) {
    const N = y.length, cost = p => shoot(b, p, s, N).reduce((t, x, i) => t + (y[i] - x) ** 2, 0); let p = start.slice(), c = cost(p), lam = 1e-3;
    for (let n = 0; n < 60; n++) { const J = jacobian(b, p, s, N, use), e = shoot(b, p, s, N).map((x, i) => y[i] - x), H = normalM(J), g = J.map(a => a.reduce((t, x, i) => t + x * e[i], 0)); let done = false; for (let k = 0; k < 12; k++) { const M = inverse(H.map((r, i) => r.map((x, j) => (i === j ? x * (1 + lam) : x)))), q = p.slice(); use.forEach((u, i) => { q[u] += M[i].reduce((t, x, j) => t + x * g[j], 0); }); const d = cost(q); if (d <= c) { done = c - d < 1e-10 * c; p = q; c = d; lam = max(1e-9, lam / 8); break; } lam *= 6; if (k === 11) done = true; } if (done) break; }
    const J = jacobian(b, p, s, N, use), cov = inverse(normalM(J)).map(r => r.map(x => x * sd * sd)); return { p, cov, use, chi2: c / sd / sd, J, res: shoot(b, p, s, N).map((x, i) => y[i] - x) };
  }
  // what a shot tells about [C_m-alpha, C0, C2] when its own first angle and rate are unknown: the Schur complement of the normal matrix
  function information(b, p, s, N, sd) { const H = normalM(jacobian(b, p, s, N, [0, 1, 2, 3, 4])), A = inverse([[H[0][0], H[0][1]], [H[1][0], H[1][1]]]); return [2, 3, 4].map(i => [2, 3, 4].map(j => { let t = H[i][j]; for (const u of [0, 1]) for (const v of [0, 1]) t -= H[i][u] * A[u][v] * H[v][j]; return t / sd / sd; })); }
  const rnd = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };      // the same numbers on every computer
  const normal = u => sqrt(-2 * log(1 - u())) * cos(2 * PI * u());
  return { rad, PLANET, density, altitude, allen, path, heat, peaks, coneCA, outline, cap, newton, about, wind, slope, swing, ride, perD, critical, shoot, fitShot, information, inverse, rnd, normal };
})();
if (typeof module !== 'undefined') module.exports = ENTRY;
