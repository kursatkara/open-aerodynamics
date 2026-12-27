/* The bridges (heat, averages, matrices): their numbers, calculated in another way than in src/start/bridges.js. */
module.exports = ({ near, shown, mid, spread }) => {
  const { PI, sqrt, exp, log, cos, sin, abs } = Math, M = 0.0289647, Ru = 8.314463, R = 287;
  // the gas: density from the molar mass, energies from degrees of freedom (5/2 and 7/2)
  shown('h.rho', 101325 * M / (Ru * 288.15)); shown('h.cv', 2.5 * R); shown('h.cp', 3.5 * R); shown('h.e', 2.5 * R * 0.28815); shown('h.h', 3.5 * R * 0.28815); shown('h.pv', 101.325 / 1.2252);
  shown('h.rise', 31250 / 1004.5); shown('h.T0', 220 + 31.11); shown('h.r30', 450 / 1004.5);
  shown('h.valve', mid(p => R / p, 100, 300));      // ds = -R dp/p at constant temperature
  // isentropic compression in small steps, dT = v dp / cp
  { let T = 1, p = 1; const n = 200000, step = (to) => { const d = (to - p) / n; for (let i = 0; i < n; i++) { const T1 = T + 0.5 * d * T / (3.5 * p); T += d * T1 / (3.5 * (p + d / 2)); p += d; } }; step(2); shown('h.two', T); shown('h.T2', 288.15 * T); shown('h.r2', 2 / T); step(4.5); shown('h.Ti', T); }
  // the shock at Mach 2 from mass, momentum and energy, by bisection for the speed behind it (p1 = rho1 = 1, so u1 = 2 sqrt 1.4)
  { const u1 = 2 * sqrt(1.4), H = 3.5 + u1 * u1 / 2, g = u => 3.5 * (1 + u1 * u1 - u1 * u) * u / u1 + u * u / 2 - H; let a = 0.1, b = 0.9 * u1; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (g(a) * g(m) <= 0) b = m; else a = m; }
    const p = 1 + u1 * u1 - u1 * a, T = p * a / u1, ds = 3.5 * log(T) - log(p); shown('h.p', p); shown('h.Ts', T); shown('h.ds', R * ds); shown('h.p0', exp(-ds)); shown('h.lost', 100 * (1 - exp(-ds))); }
  // averages
  { const u = [9.8, 10.4, 10.1, 9.7, 10.5]; let pairs = 0; for (const a of u) for (const b of u) pairs += (a - b) ** 2 / 2; shown('a.m', 50.5 / 5); shown('a.sum', pairs / 5); shown('a.var', pairs / 20); shown('a.sd', sqrt(pairs / 20)); }
  { const n = 1000; let s = 0; for (let i = 0; i < n; i++) s += (10 + 2 * sqrt(2) * cos(2 * PI * i / n)) ** 2 / n; shown('a.sq', s); shown('a.sq%', s - 100); }
  shown('a.ind', sqrt(0.36 + 0.64)); shown('a.same', sqrt(0.36 + 0.64 + 2 * 0.48));
  shown('a.N', 60); shown('a.err', sqrt(2.25 * 10 / 600)); shown('a.naive', sqrt(2.25 / 6000)); shown('a.ratio', sqrt(6000 / 60)); shown('a.long', 10 * 2.25 / 0.01 / 60);
  const erf = x => { let s = x, t = x; for (let n = 1; n < 80; n++) { t *= -x * x / n; s += t / (2 * n + 1); } return 2 / sqrt(PI) * s; }, P = k => erf(k / sqrt(2)); [1, 2, 3].forEach(k => { shown('a.in' + k, 100 * P(k)); shown('a.out' + k, 1 / (1 - P(k))); });
  // the mean of the largest of N values: the integral of 1 - F^N above zero minus that of F^N below
  const F = x => (1 + (abs(x) < 5 ? erf(x / sqrt(2)) : Math.sign(x))) / 2, top = N => mid(x => 1 - F(x) ** N, 0, 8, 2000) - mid(x => F(x) ** N, -8, 0, 2000); shown('a.top100', top(100)); shown('a.top1000', top(1000));
  // the scatter of the computed means against the exact sum over all pairs of readings; 500 records know it to about 3%
  for (const [T, s] of spread) { const n = 10 * T, c = exp(-0.1); let v = n; for (let k = 1; k < n; k++) v += 2 * (n - k) * c ** k; near(s / sqrt(v / n / n), 1, 0.12, `scatter of the means for T = ${T}`); }
  // matrices: the singular values of [[2,1],[0,1]] as the largest and the smallest length of A x on the unit circle
  { let hi = 0, lo = 9; for (let i = 0; i < 100000; i++) { const t = PI * i / 1e5, l = Math.hypot(2 * cos(t) + sin(t), sin(t)); hi = Math.max(hi, l); lo = Math.min(lo, l); } shown('m.s1', hi); shown('m.s2', lo); shown('m.kappa', hi / lo); shown('m.sq', 4 + 1 + 1); shown('m.share', 100 * hi * hi / (4 + 1 + 1)); }
  shown('m.c', (3 + 1) / 1.41421356);
  { let best = 0, at = 0; for (let i = 0; i < 36000; i++) { const t = i / 100, x = 3 * cos(t * PI / 180) + 4 * sin(t * PI / 180); if (x > best) { best = x; at = t; } } shown('m.lag', at); near(best, 5, 1e-6, 'amplitude of 3 cos + 4 sin'); }
  // the damped oscillator, integrated in time (Runge–Kutta): its maxima give the period and the loss per cycle
  { const w = 2 * PI, f = ([x, y]) => [y, -0.1 * w * y - w * w * x], dt = 1e-4, peaks = []; let q = [1, 0], t = 0; const add = (a, b, h) => [a[0] + h * b[0], a[1] + h * b[1]]; while (peaks.length < 2) { const a = f(q), b = f(add(q, a, dt / 2)), c = f(add(q, b, dt / 2)), d = f(add(q, c, dt)), n = [0, 1].map(i => q[i] + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); if (q[1] > 0 && n[1] <= 0) { const k = q[1] / (q[1] - n[1]); peaks.push([t + k * dt, q[0] + k * (n[0] - q[0])]); } q = n; t += dt; }
    const T = peaks[1][0] - peaks[0][0], r = peaks[1][1] / peaks[0][1], g = log(r) / T; shown('m.per', r); shown('m.loss', 100 * (1 - r)); shown('m.w', 2 * PI / T); shown('m.g', g); shown('m.half', T * log(0.5) / log(r)); shown('m.mu', r ** (0.1 / T)); shown('m.arg', 36 / T); }
};
