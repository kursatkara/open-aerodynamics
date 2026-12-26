/* Turbulence in numbers. Used in the browser and in Node.
   spectrum(R)   the model spectrum of S. B. Pope (Turbulent Flows, 2000, section 6.5) for the Reynolds number R = k^(1/2) L / nu with L = k^(3/2)/eps.
                 Lengths in units of L and k = 1, so eps = 1 and nu = 1/R: { E(q), E11(q), eta, upTo(q) = share of k below the wavenumber q,
                 lost(q) = share of the dissipation above q }
   signal(o)     a velocity record with this spectrum: a sum of waves with fixed random phases, u(t) in units of its rms value
   rho(r)        its correlation along a line; psd(u, dt, n, hann) the spectrum of a record from pieces of n values; ar(f, r, dt) that of first(r)
   first(r)      the correlated record u[n+1] = r u[n] + sqrt(1-r^2) random, whose correlation is exp(-t/T) */
const TURB = (() => {
  const { exp, sqrt, log, cos, PI, min, max } = Math, C = 1.5, P0 = 2, BETA = 5.2, cache = {};
  const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  // integral of g(q) dq over a logarithmic range by Simpson's rule
  const integ = (g, a, b, n = 400) => { const A = log(a), h = (log(b) - A) / n; let s = 0; for (let i = 0; i <= n; i++) { const q = exp(A + i * h); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * g(q) * q; } return s * h / 3; };
  function spectrum(R) {
    const key = R.toPrecision(6); if (cache[key]) return cache[key]; const nu = 1 / R, eta = nu ** 0.75, top = 40 / eta; let cL = 6.78, ce = 0.4;
    const E = q => C * q ** (-5 / 3) * (q / sqrt(q * q + cL)) ** (5 / 3 + P0) * exp(-BETA * (((q * eta) ** 4 + ce ** 4) ** 0.25 - ce));
    // the two constants follow from the energy 1 and the dissipation 1
    for (let i = 0; i < 30; i++) { const k = integ(E, 1e-3, top), d = integ(q => 2 * nu * q * q * E(q), 1e-3, top); cL *= k ** 1.5; ce *= d ** -0.6; }
    const o = { R, nu, eta, cL, ce, E, top, upTo: q => (q <= 1e-3 ? 0 : integ(E, 1e-3, min(q, top))), lost: q => (q >= top ? 0 : integ(z => 2 * nu * z * z * E(z), max(q, 1e-3), top)), E11: q => integ(z => E(z) / z * (1 - q * q / z / z), q, max(top, 2 * q), 200), Rl: sqrt(20 / 3 * R) };
    return (cache[key] = o);
  }
  const random = seed => { let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
  const normal = seed => { const r = random(seed); return () => sqrt(-2 * log(r())) * cos(2 * PI * r()); };
  // waves of E11 from q0 to q1 (in 1/L), their phases fixed by the seed; the sum of the squares is 1 for the full range
  function signal({ R = 1e4, q0 = 0.05, q1 = 300, n = 220, seed = 7 } = {}) {
    const s = spectrum(R), r = random(seed), w = []; for (let i = 0; i < 20; i++) r(); const g = Math.pow(q1 / q0, 1 / n); let q = q0; for (let i = 0; i < n; i++) { const b = q * g, m = q * (1 + (g - 1) * r()), a = sqrt(2 * s.E11(sqrt(q * b)) * (b - q) / (2 / 3)); w.push([m, a, 2 * PI * r()]); q = b; }
    return { w, at: (x, cut = 1e9) => { let u = 0; for (const [k, a, p] of w) { if (k > cut) break; u += a * cos(k * x + p); } return u; } };
  }
  function first(r, n, seed = 5) { const z = normal(seed); let u = z(); return Array.from({ length: n }, () => { const o = u; u = r * u + sqrt(1 - r * r) * z(); return o; }); }
  // correlation along a line for a high Reynolds number, r in units of L, from the line spectrum
  let tab = null; const rho = r => { const s = spectrum(1e5); if (!tab) { tab = []; let q = 1e-3; while (q < 3e3) { const b = q * 1.03; tab.push([(q + b) / 2, s.E11(sqrt(q * b)) * (b - q) * 1.5]); q = b; } } return tab.reduce((a, [k, e]) => a + e * cos(k * r), 1e-3 * 1.5 * s.E11(1e-3)); };
  // fast Fourier transform, n a power of two: re and im are changed in place
  function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let l = 2; l <= n; l <<= 1) for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const a = -2 * PI * k / l, c = cos(a), s = Math.sin(a), p = i + k, q = p + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
  // one-sided spectrum of pieces of length n, half overlapping with a Hann window (hann = true), as [f, S]
  function psd(u, dt, n, hann) { const S = new Float64Array(n / 2 + 1); let m = 0; const w = Array.from({ length: n }, (_, i) => (hann ? 0.5 - 0.5 * cos(2 * PI * i / n) : 1)), W = w.reduce((s, z) => s + z * z, 0); for (let a = 0; a + n <= u.length; a += hann ? n / 2 : n) { const re = Float64Array.from(w, (z, i) => z * u[a + i]), im = new Float64Array(n); fft(re, im); for (let i = 0; i <= n / 2; i++) S[i] += (re[i] ** 2 + im[i] ** 2) * dt / W * (i && i < n / 2 ? 2 : 1); m++; } return Array.from(S, (s, i) => [i / n / dt, s / m]).slice(1); }
  const ar = (f, r, dt) => 2 * dt * (1 - r * r) / (1 + r * r - 2 * r * cos(2 * PI * f * dt));
  // the cell size in units of L that keeps the share a of the energy at a high Reynolds number
  const cell = (a, R = 1e8) => { const s = spectrum(R); let lo = 1e-4, hi = 10; for (let i = 0; i < 50; i++) { const m = sqrt(lo * hi); if (s.upTo(PI / m) > a) lo = m; else hi = m; } return sqrt(lo * hi); };
  /* Cells on a plate of length 1 and span b, turbulent from x0, with delta = 0.16 x Re^(-1/7) and cf = 0.027 Re^(-1/7).
     wm: n cells per delta^3; wall: ny layers of dx+ dz+ cells; dns: cells of twice the Kolmogorov length, near the wall 10 x 1 x 5 wall units */
  const plate = (Re, { b = 0.25, x0 = 0.05, n = 2500, ny = 30, dx = 50, dz = 20 } = {}) => { const wm = 0.16 ** -2 * 7 / 5 * n * b * Re ** (2 / 7) * (x0 ** (-5 / 7) - 1), area = 0.0135 * 7 / 6 * b * Re ** (13 / 7), wall = ny / dx / dz * area; let dns = 0; const m = 200; for (let i = 0; i < m; i++) { const x = x0 + (1 - x0) * (i + 0.5) / m, c = 0.027 * (x * Re) ** (-1 / 7), p = Re * sqrt(c / 2), T = 0.16 * x * (x * Re) ** (-1 / 7) * p; dns += b * (1 - x0) / m * p * p * (0.6 + 0.5 * 0.41 ** -0.75 * (T ** 0.25 - 30 ** 0.25)); } return { wm, wall, wr: wm + wall, dns }; };
  let shown = null; const demo = () => { if (shown) return shown; const dt = 0.25, r = exp(-dt), u = first(r, 8192, 77); return (shown = { dt, r, P: psd(u, dt, 8192), W: psd(u, dt, 512, true) }); };
  return { spectrum, rho, cell, plate, fft, psd, ar, demo, signal, first, normal, random, integ, lin };
})();
if (typeof module !== 'undefined') module.exports = TURB;
