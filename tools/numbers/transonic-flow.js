/* Transonic flow: the critical pressure from the speeds, airfoil pressures from a source panel method of its own, and the transonic solver
   against three results it does not contain: the linear solution, the drag from the losses in the shock, and similarity. */
module.exports = ({ GAS, FIG, near, num, shown, answers }) => {
  const { sqrt, PI, cos, sin, log, atan2, abs, min, max, hypot } = Math, rad = PI / 180, T = FIG.tr, root = (h, a, b) => { const s = h(a) > 0; for (let i = 0; i < 80; i++) { const c = (a + b) / 2; if ((h(c) > 0) === s) a = c; else b = c; } return (a + b) / 2; };
  // Cp where the local speed is M times the local speed of sound: energy equation, then p ~ T^3.5; a = 1 in the free stream
  const cpAt = (M0, M) => { const h = 2.5 + M0 * M0 / 2, a2 = h / (2.5 + M * M / 2); return (a2 ** 3.5 - 1) / (0.7 * M0 * M0); }, crit = M => cpAt(M, 1);
  const pg = (c, M) => c / sqrt(1 - M * M), kt = (c, M) => { const b = sqrt(1 - M * M); return 1 / (b / c + (1 - b) / 2); };      // M^2/(1 + b) = 1 - b
  const la = (c, M) => { const b = sqrt(1 - M * M); return 1 / (b / c + M * M * (1 + M * M / 5) / 2 / b); }, first = (rule, c) => root(m => rule(c, m) - crit(m), 0.2, 0.95);
  // sources on straight panels, a symmetric airfoil at zero angle
  const least = t => { const n = 120, half = x => 5 * t * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), Q = []; for (let i = 0; i <= n; i++) { const x = (1 + cos(2 * PI * i / n)) / 2; Q.push([x, (i <= n / 2 ? -1 : 1) * half(x)]); }
    const P = Q.slice(1).map(([x, y], i) => { const [a, b] = Q[i], s = hypot(x - a, y - b); return { a, b, s, c: (x - a) / s, n: (y - b) / s, x: (x + a) / 2, y: (y + b) / 2 }; }), vel = (p, q) => { const X = (q.x - p.a) * p.c + (q.y - p.b) * p.n, Y = -(q.x - p.a) * p.n + (q.y - p.b) * p.c, u = p === q ? 0 : log((X * X + Y * Y) / ((X - p.s) ** 2 + Y * Y)) / 4 / PI, w = p === q ? 0.5 : (atan2(Y, X - p.s) - atan2(Y, X)) / 2 / PI; return [u * p.c - w * p.n, u * p.n + w * p.c]; };
    // the outline runs clockwise: the outer normal is (-n, c)
    const A = P.map(q => [...P.map(p => { const [u, v] = vel(p, q); return -u * q.n + v * q.c; }), q.n]); for (let c = 0; c < n; c++) { let b = c; for (let r = c + 1; r < n; r++) if (abs(A[r][c]) > abs(A[b][c])) b = r; [A[c], A[b]] = [A[b], A[c]]; for (let r = c + 1; r < n; r++) { const k = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= k * A[c][j]; } }
    const g = []; for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let j = r + 1; j < n; j++) s -= A[r][j] * g[j]; g[r] = s / A[r][r]; } return min(...P.map(q => { let u = 1, v = 0; P.forEach((p, j) => { const w = vel(p, q); u += g[j] * w[0]; v += g[j] * w[1]; }); return 1 - (u * q.c + v * q.n) ** 2; })); };
  shown('c.6', crit(0.6)); shown('c.7', crit(0.7)); shown('c.8', crit(0.8)); shown('k.m0', 0.8); shown('k.m1', 0.87); shown('k.m2', 0.9);
  shown('e1.cl', 0.5625); shown('e1.pg', -0.875); shown('e1.kt', kt(-0.7, 0.6)); shown('e1.la', la(-0.7, 0.6));
  for (const t of [6, 12, 18]) { const c = least(t / 100); near(c, num('e2.c' + t), 4e-3, 'lowest pressure'); near(first(pg, c), num('e2.p' + t), 2e-3, 'critical Mach number'); near(first(kt, c), num('e2.k' + t), 2e-3, 'critical Mach number'); }
  const korn = (k, L, t, c) => { const a = cos(L * rad); return (k - (t + c / 10 / a) / a) / a; }, thick = (k, L, M, c) => root(t => korn(k, L, t, c) - M, 0, 0.4), d0 = root(x => 80 * x ** 3 - 0.1, 0, 1);
  shown('e3.a', 0.95 / cos(27 * rad)); shown('e3.b', 0.055 / cos(27 * rad) ** 3); shown('e3.t', thick(0.95, 27, 0.8, 0.55)); shown('e3.t0', thick(0.95, 0, 0.8, 0.55)); shown('e4.s', d0); shown('e4.m', 0.8 - d0); shown('e4.d', 20 * (0.02 + d0) ** 4); shown('e4.d0', 20 * d0 ** 4);
  const K = (M, t) => (1 / M / M - 1) * (M * M) ** (1 / 3) / (2.4 * t) ** (2 / 3), same = (M, t, s) => root(m => K(m, s) - K(M, t), 0.3, 0.999), M12 = same(0.87, 0.06, 0.12);
  shown('e5.K', K(0.87, 0.06)); shown('e5.M', M12); shown('e5.r', 2 ** (5 / 3) * (0.87 / M12) ** (2 / 3));
  { // the solver: linear theory far below the critical Mach number, Cp = -(8/pi) t/beta at the middle
    const r = T.tsd(0.3, 0.02); near(r.low, -0.16 / PI / sqrt(0.91), 1.5e-3, 'linear flow');
    const a = T.tsd(0.87, 0.06, 100), b = T.tsd(M12, 0.12, 100), k = (M, t) => (2.4 * M * M) ** (1 / 3) / t ** (5 / 3); near(b.cd * k(M12, 0.12) / (a.cd * k(0.87, 0.06)), 1, 4e-2, 'similar drag'); near(b.cd / a.cd, num('e5.r'), 0.08, 'ratio of the drags');
    // drag from the shock: (g + 1) M^2/3 times the integral of the cube of the jump of u, both sides
    for (const [M, t, cd] of [[0.89, 0.06], [0.84, 0.09]]) { const q = T.tsd(M, t, 100); let D = 0; for (let j = 0; j < q.y.length - 1; j++) { let hi = 0, at = 0; for (let i = 2; i < q.X.length - 2; i++) if (q.X[i] > 0 && q.X[i] < 1.1 && q.u(i, j) > hi) { hi = q.u(i, j); at = i; } if (-2 * hi >= q.cs) break; let lo = hi; for (let i = at; i < at + 6; i++) lo = min(lo, q.u(i, j)); D += (hi - lo) ** 3 * (j ? (q.y[j + 1] - q.y[j - 1]) / 2 : q.y[1] / 2); } near(q.B / 3 * D / q.cd, 1, 0.12, 'drag from the shock'); const i = FIG.rise.ms.indexOf(M); near(q.cd, FIG.rise.cd[100 * t][i], 2e-4, 'drag rise in the figure'); } }
  shown('g.f', 0.07 * 60); shown('g.p', GAS.nsFromMn(1.3, 1.4).p21);
  const b1 = sqrt(1 - 0.4225), b2 = sqrt(0.51), M7 = same(0.82, 0.1, 0.05);
  answers([[0.5 / b1, 2 * PI / b1 * rad], [-0.9 / b2, kt(-0.9, 0.7)], [crit(0.75), crit(0.75) * sqrt(0.4375)], [first(pg, -0.8)], [0.71, 20 * (0.05 + d0) ** 4], [thick(0.95, 35, 0.85, 0.5), 0.85 * cos(35 * rad)], [M7, 2 ** (-5 / 3) * (0.82 / M7) ** (2 / 3)], [GAS.nsFromMn(1.35, 1.4).p21, 0.065 * 235 / 3.5]], 3e-3);
  shown('p1.b', b1); shown('p1.cl', 0.5 / b1); shown('p1.s', 2 * PI / b1); shown('p1.d', 2 * PI / b1 * rad); shown('p2.b', b2); shown('p2.p', -0.9 / b2); shown('p2.k', kt(-0.9, 0.7)); shown('p2.c', crit(0.7)); shown('p3.c', crit(0.75)); shown('p3.i', crit(0.75) * sqrt(0.4375));
  shown('p4.M', first(pg, -0.8)); shown('p4.k', first(kt, -0.8)); shown('p4.a', pg(-0.8, 0.6)); shown('p4.b', crit(0.6)); shown('p4.c', pg(-0.8, 0.65)); shown('p4.d', crit(0.65)); shown('p5.a', 0.71); shown('p5.b', 0.79); shown('p5.d', 20 * (0.05 + d0) ** 4);
  shown('p6.a', 0.95 / cos(35 * rad)); shown('p6.b', 0.05 / cos(35 * rad) ** 3); shown('p6.t', thick(0.95, 35, 0.85, 0.5)); shown('p6.n', 0.85 * cos(35 * rad)); shown('p7.K', K(0.82, 0.1)); shown('p7.M', M7); shown('p7.r', 2 ** (-5 / 3) * (0.82 / M7) ** (2 / 3)); shown('p8.p', GAS.nsFromMn(1.35, 1.4).p21); shown('p8.f', 0.065 * 235 / 3.5); shown('p8.T', 3.5 / 0.065 / 235);
};
