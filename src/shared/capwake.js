/* The wake of a swinging capsule: the moment of its back comes late, and the wake also has motions of its own.
   Lengths in diameters, time in d/V (the distance flown in diameters), angles in radians, frequencies as Strouhal numbers f d/V.
   C is the damping coefficient for the rate (d alpha/dt) d/(2V), as in entry.js. The capsule turns on an axle at constant speed.
   The curve of the back has one peak, -P at the angle as. This is a smooth form of our own for the first peak of the curve in Kazemba and others (2015);
   their second, smaller peak at 20 degrees is left out. tools/numbers/capsule-wake.js checks the functions. */
const CW = (() => {
  const { sin, cos, exp, sqrt, abs, PI, max, min, floor, round } = Math, rad = PI / 180;
  // a published fit to simulated range data of the Mars Exploration Rover shape, 13 shots: delay, factor per Mach number, angle and size of the peak
  const FIT = { tau: 7.321, beta: 0.736, as: 7.281 * rad, P: 5.704e-3 }, peak = M => FIT.P * FIT.beta ** M;
  const strouhal = (kappa, Cma) => sqrt(-kappa * Cma) / (2 * PI), kappaOf = (b, rho) => rho * b.S * b.d ** 3 / (2 * b.I);
  // modified Bessel functions I0 and I1 as series, for arguments up to about 30
  const bessel = (n, x) => { let t = n ? x / 2 : 1, s = t; for (let k = 1; k < 200 && t > 1e-17 * s; k++) { t *= x * x / 4 / (k * (k + n)); s += t; } return s; };
  const back = (a, P, as) => -P * a / as * exp(0.5 * (1 - (a / as) ** 2));
  // the slope of the straight line that acts like the curve over a swing of X = A/as, relative to P/as
  const gain = X => { const q = X * X / 4; return exp(0.5 - q) * (bessel(0, q) - bessel(1, q)); };
  const sinc = x => (abs(x) < 1e-6 ? 1 : sin(x) / x), late = (tau, St, slope) => -2 * tau * slope * sinc(2 * PI * St * tau), fading = (tau, St, slope) => -2 * tau * slope / (1 + (2 * PI * St * tau) ** 2);
  const lateAt = (A, { tau, St, P, as }) => late(tau, St, -P / as * gain(A / as));
  const perSwing = (St, C, Cma) => exp(PI * PI * St * C / abs(Cma));
  /* The first harmonic of the whole motion: the late moment also changes the stiffness, and so the frequency by the factor w. Returns w and the damping coefficient
     of the back for a swing of size A. For a back that is weak against the whole capsule w is 1 and C is that of lateAt(). */
  function balance(A, { tau, St, P, as, Cma }) { const m = P / as * gain(A / as), ph = 2 * PI * St * tau; let w = 1; for (let i = 0; i < 200; i++) w = 0.5 * (w + sqrt(max(0.01, 1 - m * (1 - cos(w * ph)) / abs(Cma)))); return { w, C: 2 * tau * m * sinc(w * ph) }; }
  // the swing at which the gain of the back equals the loss at the front, Cf < 0; 0 when small swings decay, Infinity when there is none below 60 degrees
  function limit(v) { const f = A => v.Cf + balance(A, v).C; if (f(1e-6) <= 0) return 0; let a = 1e-6, b = a; while (b < 60 * rad && f(b) > 0) { a = b; b += 0.25 * rad; } if (f(b) > 0) return Infinity; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return (a + b) / 2; }
  /* The motion with a true delay, by a fourth-order method; the angle at the earlier time comes from cubic interpolation. Before the start the angle is that of the start.
     v: St, Cma, Cf (damping of the front), P, as, tau, push (moment of the pulsation), Sb (its Strouhal number), a0. Returns the points [s, angle, rate, moment without that of the start]. */
  function fly(v, L, n) {
    const h = L / n, kap = (2 * PI * v.St) ** 2 / -v.Cma, a = new Float64Array(n + 1), w = new Float64Array(n + 1), o = []; a[0] = v.a0;
    const was = (s, i) => { if (s <= 0) return v.a0; const j = min(i - 1, floor(s / h)), t = s / h - j; if (j < 0 || i < 1) return v.a0; const h0 = 2 * t ** 3 - 3 * t * t + 1, h1 = t ** 3 - 2 * t * t + t; return h0 * a[j] + (1 - h0) * a[j + 1] + h * (h1 * w[j] + (t ** 3 - t * t) * w[j + 1]); };
    const m = (s, x, y, i) => v.Cma * x - back(x, v.P, v.as) + back(v.tau > 0 ? was(s - v.tau, i) : x, v.P, v.as) + v.Cf * y / 2 + v.push * sin(2 * PI * v.Sb * s);
    for (let i = 0; i < n; i++) { const s = i * h, x = a[i], y = w[i], k1 = kap * m(s, x, y, i), y2 = y + h / 2 * k1, k2 = kap * m(s + h / 2, x + h / 2 * y, y2, i), y3 = y + h / 2 * k2, k3 = kap * m(s + h / 2, x + h / 2 * y2, y3, i), y4 = y + h * k3, k4 = kap * m(s + h, x + h * y3, y4, i); a[i + 1] = x + h / 6 * (y + 2 * y2 + 2 * y3 + y4); w[i + 1] = y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); }
    for (let i = 0; i <= n; i++) o.push([i * h, a[i], w[i], m(i * h, a[i], w[i], i)]); return o;
  }
  const area = l => { let s = 0; for (let i = 1; i < l.length; i++) s += (l[i][1] + l[i - 1][1]) / 2 * (l[i][0] - l[i - 1][0]); return s; };       // integral of y dx along a line of points [x, y]
  // the largest angle in each half swing: [s, size]
  const peaks = l => { const o = []; for (let i = 1; i < l.length - 1; i++) { const a = abs(l[i][1]); if (a > abs(l[i - 1][1]) && a >= abs(l[i + 1][1])) o.push([l[i][0], a]); } return o; };
  /* A record of the moment in a forced swing alpha = A sin(phase): static part, damping C, a pulsation and shedding whose frequencies wander, and noise.
     Synthetic: the sizes are chosen, not measured. m points in each of N swings; returns fluctuation and moment. */
  const PARTS = [[0.016, 0.25, 0.25], [0.18, 0.12, 0.7], [0.6, 1, 0.67]];      // Strouhal number, damping ratio, share of the standard deviation
  function record({ St, A, Cma, C, size }, N, m, seed) {
    const u = rnd(seed), z = () => sqrt(-2 * Math.log(1 - u())) * cos(2 * PI * u()), ds = 1 / St / m, n = N * m, o = new Float64Array(n);
    // each part is a damped oscillator that is driven by noise, scaled to its share of the size
    PARTS.forEach(([f, zeta, share]) => { const wn = 2 * PI * f, k = max(1, Math.ceil(ds * wn / 0.15)), h = ds / k; let x = 0, y = 0; const l = new Float64Array(n), pre = Math.ceil(6 / (zeta * wn) / ds); for (let i = -pre; i < n; i++) { for (let j = 0; j < k; j++) { y += h * (-wn * wn * x - 2 * zeta * wn * y) + sqrt(h) * z(); x += h * y; } if (i >= 0) l[i] = x; } const sd = 1 / sqrt(4 * zeta * wn ** 3); l.forEach((x, i) => { o[i] += size * share * x / sd; }); });
    return { fluct: o, m: Array.from(o, (x, i) => { const p = 2 * PI * i / m; return Cma * A * sin(p) + PI * St * A * C * cos(p) + x; }) };
  }
  // the spectrum of this fluctuation per unit of Strouhal number, one-sided
  const spectrum = (f, size, parts = PARTS) => parts.reduce((s, [f0, zeta, share]) => { const w = 2 * PI * f, wn = 2 * PI * f0; return s + (size * share) ** 2 * 4 * zeta * wn ** 3 * 2 / ((wn * wn - w * w) ** 2 + (2 * zeta * wn * w) ** 2); }, 0);
  const rnd = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // damping coefficient from a record of N swings with m points each, by the part that is in phase with the rate
  const damping = (M, m, { St, A }) => { let b = 0; M.forEach((x, i) => { b += x * cos(2 * PI * i / m); }); return 2 * b / M.length / (PI * St * A); };
  const sigma = (N, { St, A, size }) => sqrt(spectrum(St, size) * St / N) / (PI * St * A);
  const PART = (f, size) => spectrum(f, size, PARTS.slice(1));      // without the pulsation
  return { rad, FIT, PART, peak, strouhal, kappaOf, bessel, back, gain, sinc, late, fading, lateAt, balance, perSwing, limit, fly, area, peaks, record, spectrum, damping, sigma, rnd };
})();
if (typeof module !== 'undefined') module.exports = CW;
