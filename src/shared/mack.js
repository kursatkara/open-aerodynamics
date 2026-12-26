/* ---------- laminar layers at high Mach number and the growth of their waves ---------- */
/* Lengths in l = sqrt(nu_e x/u_e), speeds in u_e, temperatures in T_e, pressure in rho_e u_e², R = sqrt(Re_x). A calorically perfect gas with
   gamma = 1.4 and Pr = 0.72 (or as given), viscosity after Sutherland, no pressure gradient, no dissociation. Complex numbers are pairs [re, im].
   layer({ M, Te, tw, Pr })     the similar solution; tw = wall temperature / recovery temperature, or null for an insulated wall
   wave(L, { R, al, be, om, por, a }) the function that vanishes for a wave exp(i(al x + be z - om t)) of the layer L
   space(L, { R, om, be, por }, guess)  the complex al of a wave with the real frequency om; it grows by exp(-al_i x)
   time(L, { R, al, be, por }, guess)   the complex om of a wave with the real wave number al
   Method: the linear equations as a system of first order, z' = A z with z = (a, b), a = (u, v, T[, w]), b = (u', p, T'[, w']). The solutions that
   decay outside satisfy a = S b. The matrix S follows from a Riccati equation from the edge to the wall, where det(S - K) = 0; K holds the
   admittance of a porous wall and is zero for a solid one. */
const MACK = (() => {
  const { sqrt, hypot, abs, exp, log, min, max, ceil, round, PI } = Math, G = 1.4;
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cs = (a, b) => [a[0] - b[0], a[1] - b[1]], ca = (a, b) => [a[0] + b[0], a[1] + b[1]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, k_ = (s, a) => [s * a[0], s * a[1]];
  const root = z => { const r = hypot(z[0], z[1]), a = sqrt(max(0, (r + z[0]) / 2)), b = sqrt(max(0, (r - z[0]) / 2)); return [a, z[1] < 0 ? -b : b]; };       // real part >= 0

  /* ---------- the layer: (C f'')' + f f'' = 0, (C g'/Pr)' + f g' + C (gamma - 1) M² f''² = 0, C = rho mu/(rho_e mu_e), d eta = rho dy/(rho_e l sqrt 2) ---------- */
  const memo = {};
  function layer({ M, Te = 60, tw = null, Pr = 0.72, S = 110.4 }) {
    const id = [M, Te, tw, Pr, S].join(); if (memo[id]) return memo[id];
    const s = S / Te, mu = T => T ** 1.5 * (1 + s) / (T + s), dmu = T => mu(T) * (1.5 / T - 1 / (T + s)), d2mu = T => { const q = 1.5 / T - 1 / (T + s); return mu(T) * (q * q - 1.5 / (T * T) + 1 / ((T + s) * (T + s))); }, e = (G - 1) * M * M;
    // y = [y/l, f, u, C u', T, C T'/Pr] in eta
    const rate = y => { const T = max(0.05, y[4]), C = mu(T) / T, w = y[3] / C, h = y[5] * Pr / C; return [T * Math.SQRT2, y[2], w, -y[1] * w, h, -y[1] * h - e * C * w * w]; };
    const N = 2400, top = 9, h = top / N, go = (y, k, c) => y.map((v, i) => v + c * k[i]);
    const march = (a, Tw, q, keep) => { let y = [0, 0, 0, a, Tw, q]; const l = [y]; for (let i = 0; i < N; i++) { const k = rate(y), m = rate(go(y, k, h / 2)), n = rate(go(y, m, h / 2)), p = rate(go(y, n, h)); y = y.map((v, j) => v + h / 6 * (k[j] + 2 * m[j] + 2 * n[j] + p[j])); if (keep) l.push(y); } return keep ? l : y; };
    // two unknowns at the wall: the shear, and the temperature (insulated) or the heat flux (given temperature); Newton with differences
    const run = (tw) => { const Trec = 1 + sqrt(Pr) * e / 2; let Tad = null, x; if (tw != null) Tad = run(null).Tw; const F = (x, keep) => march(x[0], tw == null ? x[1] : tw * Tad, tw == null ? 0 : x[1], keep), err = x => { const y = F(x); return [y[2] - 1, y[4] - 1]; }; x = tw == null ? [0.47, Trec] : [0.47, 0.47 * (1 - tw) * (Tad)];
      for (let i = 0; i < 60; i++) { const r = err(x), d = 1e-6, a = err([x[0] + d, x[1]]), b = err([x[0], x[1] + d]), j = [(a[0] - r[0]) / d, (b[0] - r[0]) / d, (a[1] - r[1]) / d, (b[1] - r[1]) / d], D = j[0] * j[3] - j[1] * j[2]; let s0 = (r[0] * j[3] - r[1] * j[1]) / D, s1 = (r[1] * j[0] - r[0] * j[2]) / D; const f = min(1, 0.2 / max(1e-9, abs(s0)), max(0.3, 0.3 * abs(x[1])) / max(1e-9, abs(s1))); x = [max(0.02, x[0] - f * s0), x[1] - f * s1]; if (abs(s0) + abs(s1) < 1e-11) break; }
      return { x, l: F(x, true), Tw: tw == null ? x[1] : tw * Tad, Tad: Tad == null ? x[1] : Tad }; };
    const q = run(tw), raw = q.l;
    // derivatives in y from the equations: d/dy = d/d eta/(T sqrt 2)
    const table = raw.map(y => { const T = y[4], C = mu(T) / T, w = y[3] / C, g = y[5] * Pr / C, c1 = dmu(T) / T - mu(T) / (T * T), Cy = c1 * g, w1 = (-y[1] * w - Cy * w) / C, g1 = Pr / C * (-y[1] * g - e * C * w * w) - Cy * g / C, k = 1 / (T * Math.SQRT2); return [y[0], y[2], w * k, k * k * (w1 - w * g / T), T, g * k, k * k * (g1 - g * g / T)]; });
    const at = (y, i0 = 0) => { let i = i0; while (i < table.length - 2 && table[i + 1][0] < y) i++; const a = table[i], b = table[i + 1], d = b[0] - a[0], t = min(1.5, (y - a[0]) / d), H = (p, dp, q, dq) => (1 + 2 * t) * (1 - t) ** 2 * p + t * (1 - t) ** 2 * d * dp + t * t * (3 - 2 * t) * q + t * t * (t - 1) * d * dq; if (y >= table[table.length - 1][0]) return { i, v: [1, 0, 0, 1, 0, 0] }; return { i, v: [H(a[1], a[2], b[1], b[2]), H(a[2], a[3], b[2], b[3]), a[3] + t * (b[3] - a[3]), H(a[4], a[5], b[4], b[5]), H(a[5], a[6], b[5], b[6]), a[6] + t * (b[6] - a[6])] }; };
    let edge = 0, th = 0, ds = 0; for (let i = 1; i < table.length; i++) { const a = table[i - 1], b = table[i], d = b[0] - a[0]; if (b[1] < 0.99) edge = b[0]; ds += d * (1 - (a[1] / a[4] + b[1] / b[4]) / 2); th += d / 2 * (a[1] * (1 - a[1]) / a[4] + b[1] * (1 - b[1]) / b[4]); }
    return (memo[id] = { M, Te, Pr, e, mu, dmu, d2mu, table, at: y => at(y).v, look: at, Tw: q.Tw, Tad: q.Tad, delta: edge, theta: th, dstar: ds, cf: 2 * mu(q.Tw) * table[0][2], grid: {} });    // cf = this / R
  }
  // values of the layer at the points of the integration, from the edge to the wall, half steps included. The steps are shorter near the wall
  function grid(L, n) {
    if (L.grid[n]) return L.grid[n]; const top = 1.35 * L.delta + 3, r = 3.2, Y = [], out = []; let i = 0;
    for (let k = 0; k <= 2 * n; k++) { const t = k / (2 * n); Y.push(top * (Math.exp(r * t * 0.6) - 1) / (Math.exp(r * 0.6) - 1)); }
    for (const y of Y) { const q = L.look(y, i); i = q.i; const [U, U1, U2, T, T1, T2] = q.v, m = L.mu(T), d = L.dmu(T), dd = L.d2mu(T); out.push({ y, U, U1, U2, T, T1, T2, m, d, dd }); }
    return (L.grid[n] = out);
  }
  /* the matrix A at one point as [re, im], rows for a' and b' of 2n numbers each. n = 3 for waves along the stream, 4 with w. Written out in real
     numbers, because the figures need thousands of these */
  function system(L, g, R, al, be, om, n, A) {
    const { U, U1, U2, T, T1, T2, m, d, dd } = g, N = 2 * n, ar = A[0], ai = A[1], uy = n * N, py = (n + 1) * N, ty = (n + 2) * N, wy = (n + 3) * N, vy = N, tt = 2 * N; ar.fill(0); ai.fill(0);
    const iar = -al[1], iai = al[0], xr = iar * U + om[1], xi = iai * U - om[0], kr = al[0] * al[0] - al[1] * al[1] + be * be, ki = 2 * al[0] * al[1], gm = G * L.M * L.M, e = L.e, my = d * T1, P = L.Pr, f = R / m, ft = f / T, t3 = -1 / 3;
    // v' = D - i al u - i be w, D = Dv v + Dp p + Dt T' (the divergence)
    const Dv = T1 / T, pr = -gm * xr, pi = -gm * xi, tr = xr / T, ti = xi / T;
    ar[n] = 1; ar[tt + n + 2] = 1; ar[vy] = -iar; ai[vy] = -iai; ar[vy + 1] = Dv; ar[vy + 2] = tr; ai[vy + 2] = ti; ar[vy + n + 1] = pr; ai[vy + n + 1] = pi; if (n > 3) { ar[3 * N + n + 3] = 1; ai[vy + 3] = -be; }
    const tauy = dd * T1 * U1 + d * U2, tau = d * U1, mm = my / m;
    ar[uy] = ft * xr + kr; ai[uy] = ft * xi + ki; ar[uy + 1] = ft * U1 - mm * iar + t3 * iar * Dv; ai[uy + 1] = -mm * iai + t3 * iai * Dv; ar[uy + 2] = -tauy / m + t3 * (iar * tr - iai * ti); ai[uy + 2] = t3 * (iar * ti + iai * tr); ar[uy + n] = -mm; ar[uy + n + 1] = f * iar + t3 * (iar * pr - iai * pi); ai[uy + n + 1] = f * iai + t3 * (iar * pi + iai * pr); ar[uy + n + 2] = -tau / m;
    if (n > 3) { ar[wy + 3] = ft * xr + kr; ai[wy + 3] = ft * xi + ki; ai[wy + 1] = -mm * be + t3 * be * Dv; ar[wy + 2] = -t3 * be * ti; ai[wy + 2] = t3 * be * tr; ar[wy + n + 1] = -t3 * be * pi; ai[wy + n + 1] = f * be + t3 * be * pr; ar[wy + n + 3] = -mm; }
    ar[ty] = 0; ar[ty + 1] = P * ft * T1 - 2 * P * e * U1 * iar; ai[ty + 1] = -2 * P * e * U1 * iai; ar[ty + 2] = P * ft * xr + kr - P * e * d * U1 * U1 / m - (dd * T1 * T1 + d * T2) / m; ai[ty + 2] = P * ft * xi + ki; ar[ty + n] = -2 * P * e * U1; ar[ty + n + 1] = -P * f * e * xr; ai[ty + n + 1] = -P * f * e * xi; ar[ty + n + 2] = -(my + d * T1) / m;
    // p': the terms with p' on the right go to the left as the factor q
    const c = 4 * m / (3 * R), qr = 1 + c * gm * xr, qi = c * gm * xi, q2 = qr * qr + qi * qi, yr = U1 * iar, yi = U1 * iai, vv = c * T1 / T + 2 * my / R, lam = -2 / 3 * my / R, r = Array(N).fill(0), s = Array(N).fill(0);
    r[1] = -xr / T - m / R * kr + c * (T2 / T - T1 * T1 / (T * T)) + lam * Dv; s[1] = -xi / T - m / R * ki; r[n] = -m / R * iar; s[n] = -m / R * iai; r[2] = tau / R * iar + c * (yr / T - T1 * xr / (T * T)) + lam * tr; s[2] = tau / R * iai + c * (yi / T - T1 * xi / (T * T)) + lam * ti; if (n > 3) s[n + 3] = -m / R * be; r[n + 1] = -c * gm * yr + lam * pr; s[n + 1] = -c * gm * yi + lam * pi; r[n + 2] = c / T * xr; s[n + 2] = c / T * xi;
    for (let j = 0; j < N; j++) { const x = r[j] + vv * ar[vy + j], y = s[j] + vv * ai[vy + j]; ar[py + j] = (x * qr + y * qi) / q2; ai[py + j] = (y * qr - x * qi) / q2; } return A;
  }
  // the start in the uniform stream: a = S b from the solutions that decay, one of vorticity (two for oblique waves), two of pressure and temperature
  function start(L, R, al, be, om, n) {
    const xi = cs([-al[1], al[0]], [-om[1], om[0]]), k2 = ca(cm(al, al), [be * be, 0]), gm = G * L.M * L.M, e = 1 / (R * L.Pr), k = 4 / (3 * R), ia = [-al[1], al[0]], x2 = cm(xi, xi), x3 = cm(x2, xi), P = ca([1, 0], k_(gm * k, xi)), Q = k_(-gm, x2), a = k_(-e, P), b = cs(cs(cm(P, xi), k_(e, Q)), k_(L.e * k, x2)), c = k_(-L.M * L.M, x3), disc = root(cs(cm(b, b), k_(4, cm(a, c)))), l1 = cd(cs(k_(-1, b), disc), k_(2, a)), l2 = cd(ca(k_(-1, b), disc), k_(2, a)), cols = [];
    const lamv = k_(-1, root(ca(k2, k_(R, xi)))); // vorticity: u and v with no divergence and no pressure
    cols.push({ a: [k_(-1, cd(lamv, ia)), [1, 0], [0, 0], [0, 0]], b: [k_(-1, cm(lamv, cd(lamv, ia))), [0, 0], [0, 0], [0, 0]] }); if (n > 3) cols.push({ a: [k_(-be, cd([1, 0], al)), [0, 0], [0, 0], [1, 0]], b: [k_(-be, cd(lamv, al)), [0, 0], [0, 0], lamv] });
    for (const l of [l1, l2]) { const la = k_(-1, root(ca(k2, l))), p = cs(k_(k, l), xi), T = cd(k_(L.e, cm(xi, p)), cs(xi, k_(e, l))); cols.push({ a: [ia, la, T, [0, be]], b: [cm(la, ia), p, cm(la, T), cm(la, [0, be])] }); }
    const X = Array.from({ length: n }, (_, i) => cols.map(q => q.a[i])), B = Array.from({ length: n }, (_, i) => cols.map(q => q.b[i])); return right(X, B, n);
  }
  // X B^-1
  function right(X, B, n) { const M = Array.from({ length: n }, (_, i) => [...B.map(r => r[i]), ...X.map(r => r[i])]); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (hypot(...M[r][i]) > hypot(...M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; for (let j = 2 * n - 1; j >= i; j--) M[i][j] = cd(M[i][j], M[i][i]); for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i]; if (f[0] || f[1]) for (let j = i; j < 2 * n; j++) M[r][j] = cs(M[r][j], cm(f, M[i][j])); } } return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => M[j][n + i])); }
  const det = (M, n) => { const A = M.map(r => r.slice()); let D = [1, 0]; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (hypot(...A[r][i]) > hypot(...A[p][i])) p = r; if (p !== i) { [A[i], A[p]] = [A[p], A[i]]; D = k_(-1, D); } D = cm(D, A[i][i]); for (let r = i + 1; r < n; r++) { const f = cd(A[r][i], A[i][i]); for (let j = i; j < n; j++) A[r][j] = cs(A[r][j], cm(f, A[i][j])); } } return D; };
  /* S' = A12 + A11 S - S A22 - S A21 S, on flat arrays of real and imaginary parts */
  const pair = n => [new Float64Array(n), new Float64Array(n)];
  function slope([ar, ai], sr, si, n, or, oi, wr, wi) {
    const N = 2 * n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = ar[N * (n + i) + n + j], q = ai[N * (n + i) + n + j]; for (let k = 0; k < n; k++) { const x = ar[N * (n + i) + k], y = ai[N * (n + i) + k], u = sr[n * k + j], v = si[n * k + j]; r += x * u - y * v; q += x * v + y * u; } wr[n * i + j] = r; wi[n * i + j] = q; }      // A22 + A21 S
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = ar[N * i + n + j], q = ai[N * i + n + j]; for (let k = 0; k < n; k++) { let x = ar[N * i + k], y = ai[N * i + k], u = sr[n * k + j], v = si[n * k + j]; r += x * u - y * v; q += x * v + y * u; x = sr[n * i + k]; y = si[n * i + k]; u = wr[n * k + j]; v = wi[n * k + j]; r -= x * u - y * v; q -= x * v + y * u; } or[n * i + j] = r; oi[n * i + j] = q; }
  }
  function toWall(L, { R, al, be = 0, om, steps = 0 }, keep) {
    const n = be ? 4 : 3, m = steps || min(700, max(200, ceil(6 * sqrt(R)))), g = grid(L, m), S0 = start(L, R, al, be, om, n), nn = n * n, N2 = 4 * nn, [sr, si] = pair(nn); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { sr[n * i + j] = S0[i][j][0]; si[n * i + j] = S0[i][j][1]; }
    const K = [0, 1, 2, 3].map(() => pair(nn)), [tr, ti] = pair(nn), [wr, wi] = pair(nn), rows = [], Am = pair(N2), to = (k, h) => { for (let j = 0; j < nn; j++) { tr[j] = sr[j] + h * k[0][j]; ti[j] = si[j] + h * k[1][j]; } }, save = (i, A) => rows.push({ y: g[2 * i].y, A: A.map(q => q.slice()), sr: sr.slice(), si: si.slice() }); let A = system(L, g[2 * m], R, al, be, om, n, pair(N2)), Ae = pair(N2); if (keep) save(m, A);
    for (let i = m; i > 0; i--) { const h = g[2 * i - 2].y - g[2 * i].y; system(L, midpoint(L, g, i), R, al, be, om, n, Am); system(L, g[2 * i - 2], R, al, be, om, n, Ae); slope(A, sr, si, n, ...K[0], wr, wi); to(K[0], h / 2); slope(Am, tr, ti, n, ...K[1], wr, wi); to(K[1], h / 2); slope(Am, tr, ti, n, ...K[2], wr, wi); to(K[2], h); slope(Ae, tr, ti, n, ...K[3], wr, wi); for (let q = 0; q < 2; q++) { const S = q ? si : sr; for (let j = 0; j < nn; j++) S[j] += h / 6 * (K[0][q][j] + 2 * K[1][q][j] + 2 * K[2][q][j] + K[3][q][j]); } [A, Ae] = [Ae, A]; if (keep) save(i - 1, A); }
    return { n, sr, si, rows };
  }
  // the exact middle of a step in y (the table of half steps is stretched, so its odd points are not the middle)
  function midpoint(L, g, i) { const c = g.mid || (g.mid = []); if (c[i]) return c[i]; const y = (g[2 * i].y + g[2 * i - 2].y) / 2, [U, U1, U2, T, T1, T2] = L.at(y); return (c[i] = { y, U, U1, U2, T, T1, T2, m: L.mu(T), d: L.dmu(T), dd: L.d2mu(T) }); }
  const wall = (L, q) => (q.por ? pores(L, q) : { A: [0, 0], B: [0, 0] });
  function wave(L, q) { const { n, sr, si } = toWall(L, q), K = wall(L, q), M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => [sr[n * i + j], si[n * i + j]])); M[1][1] = cs(M[1][1], K.A); M[2][1] = cs(M[2][1], K.B); return det(M, n); }
  /* a wall with blind round holes: v = A p and T = B p at the wall. por = { phi: open share of the area, r: radius, h: depth }, lengths in l.
     After Fedorov, Malmuth, Rasheed and Hornung (2001): sound in a narrow tube with friction and heat at its wall (Zwikker and Kosten) */
  function pores(L, { R, om, por }) {
    const Tw = L.Tw, rho = 1 / Tw, mu = L.mu(Tw), i = [0, 1], kv = root(cm([0, -rho * R / mu * por.r * por.r], om)), kt = k_(sqrt(L.Pr), kv);   // sqrt(-i om rho R/mu) r
    const F = z => { const q = ratio(z); return k_(2, cd(q, z)); };          // 2 I1(z)/(z I0(z))
    const fv = F(kv), ft = F(kt), Z = cd([rho, 0], cs([1, 0], fv)), Y = k_(L.M * L.M, ca([1, 0], k_(G - 1, ft)));      // series: -i om Z, shunt: -i om Y (p in rho_e u_e²)
    const Lam = root(cm(cm(cm([-1, 0], cm(om, om)), Z), Y)), Z0 = root(cd(Z, Y)), th = tanh(k_(por.h, Lam)), s = cd(cm(cm([0, -1], om), Z), Lam), Zc = s[0] < 0 ? k_(-1, s) : s; void Z0; void i;
    return { A: k_(-por.phi, cd(sg(s, th), Zc)), B: [0, 0] };
    function sg(s, th) { return s[0] < 0 ? k_(-1, th) : th; }
  }
  const cexp = z => { const e = exp(z[0]); return [e * Math.cos(z[1]), e * Math.sin(z[1])]; }, tanh = z => { if (z[0] > 18) return [1, 0]; const a = cexp(z), b = cexp(k_(-1, z)); return cd(cs(a, b), ca(a, b)); };
  // I1(z)/I0(z) by a continued fraction from below: I_{n+1}/I_n = 1/(2(n + 1)/z + I_{n+2}/I_{n+1})
  const ratio = z => { let r = [0, 0]; for (let n = 30 + ceil(hypot(...z)); n >= 0; n--) r = cd([1, 0], ca(k_(2 * (n + 1), cd([1, 0], z)), r)); return r; };
  // secant iteration in the complex plane
  function find(f, x0, x1, tol = 1e-9) { let a = x0, b = x1, fa = f(a), fb = f(b); for (let i = 0; i < 25; i++) { const d = cs(fb, fa); if (!(hypot(...d) > 0)) break; let s = cm(fb, cd(cs(b, a), d)); const big = hypot(...s), lim = 0.12 * hypot(...b); if (big > lim) s = k_(lim / big, s); a = b; fa = fb; b = cs(b, s); if (big < tol) return b; fb = f(b); if (!isFinite(fb[0])) return null; } return null; }
  const space = (L, q, guess) => find(al => wave(L, { ...q, al, om: [q.om, 0] }), guess, [guess[0] * 1.001, guess[1] - 2e-5]);
  const time = (L, q, guess) => find(om => wave(L, { ...q, al: [q.al, 0], om }), guess, [guess[0] * 1.001, guess[1] + 2e-5]);
  /* the shape of a wave: amplitudes at the points of the integration, the pressure at the wall set to 1 */
  function shape(L, q) {
    const { n, sr, si, rows } = toWall(L, q, true), K = wall(L, q), M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => [sr[n * i + j], si[n * i + j]])); M[1][1] = cs(M[1][1], K.A); M[2][1] = cs(M[2][1], K.B);
    // b at the wall: null vector with p = 1, from the first and third (and fourth) rows
    const id = [0, 2, 3].slice(0, n - 1), E = id.map(r => [...id.map(c => M[r][c]), k_(-1, M[r][1])]), m = n - 1; for (let i = 0; i < m; i++) { let p = i; for (let r = i + 1; r < m; r++) if (hypot(...E[r][i]) > hypot(...E[p][i])) p = r; [E[i], E[p]] = [E[p], E[i]]; for (let j = m; j >= i; j--) E[i][j] = cd(E[i][j], E[i][i]); for (let r = 0; r < m; r++) if (r !== i) { const f = E[r][i]; for (let j = i; j <= m; j++) E[r][j] = cs(E[r][j], cm(f, E[i][j])); } }
    let b = Array(n); b[1] = [1, 0]; id.forEach((c, k) => { b[c] = E[k][m]; }); const out = [], rowsUp = rows.reverse(), N = 2 * n, S = (r, i, j) => [r.sr[n * i + j], r.si[n * i + j]], aOf = (r, b) => b.map((_, i) => b.reduce((s, x, j) => ca(s, cm(S(r, i, j), x)), [0, 0])), dOf = (r, b) => { const a = aOf(r, b), [ar, ai] = r.A; return b.map((_, i) => { let s = [0, 0]; for (let j = 0; j < n; j++) { s = ca(s, cm([ar[N * (n + i) + j], ai[N * (n + i) + j]], a[j])); s = ca(s, cm([ar[N * (n + i) + n + j], ai[N * (n + i) + n + j]], b[j])); } return s; }); };
    rowsUp.forEach((r, i) => { const a = aOf(r, b); out.push({ y: r.y, u: a[0], v: a[1], T: a[2], p: b[1] }); const s = rowsUp[i + 1]; if (s) { const h = s.y - r.y, k1 = dOf(r, b), e = b.map((x, j) => ca(x, k_(h, k1[j]))), k2 = dOf(s, e); b = b.map((x, j) => ca(x, k_(h / 2, ca(k1[j], k2[j])))); } }); return out;
  }
  return { G, layer, wave, space, time, shape, pores, find, grid, cx: { cm, cs, ca, cd, root } };
})();
if (typeof module !== 'undefined') module.exports = MACK;
