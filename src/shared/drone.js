/* ---------- drones in wind ---------- */
/* SI units, angles in radians. Turbulence with a given intensity and length, load factors, a drone that holds its place, the fastest route through a wind that
   changes with height, Weibull statistics. Needs no other script. */
const DRONE = (() => {
  const { PI, sqrt, abs, sin, cos, tan, atan, acos, exp, max, min, hypot, log, floor } = Math, G = 9.81, RHO = 1.225;
  // random numbers that are the same in every browser
  function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const normal = r => { let u = 0; for (let i = 0; i < 12; i++) u += r(); return u - 6; };
  /* A gust signal with the standard deviation s and the time scale T: autocorrelation exp(-t/T), the longitudinal Dryden spectrum. Exact update for the step dt. */
  function gusts(s, T, dt, n, seed = 1) { const r = random(seed), a = exp(-dt / T), b = s * sqrt(1 - a * a), o = new Array(n); let u = s * normal(r); for (let i = 0; i < n; i++) { o[i] = u; u = a * u + b * normal(r); } return o; }
  // extra load factor of a wing per m/s of a sudden vertical gust, wing loading q = m/S in kg/m²; time constant of the heave motion
  const sharp = (V, q, a = 5, rho = RHO) => rho * a * V / (2 * q * G), heave = (V, q, a = 5, rho = RHO) => 2 * q / (rho * a * V);
  // standard deviation of the load factor in turbulence (s, L): the high-pass part of the gusts that the aircraft does not follow
  const rmsLoad = (V, q, s, L, a = 5) => { const t = heave(V, q, a), T = L / V; return s / (G * t) * sqrt(t / (t + T)); };
  function fly(V, q, s, L, dt = 0.01, n = 3000, seed = 3, a = 5) { const t = heave(V, q, a), w = gusts(s, L / V, dt, n, seed), k = 1 - exp(-dt / t), o = []; let z = w[0]; for (let i = 0; i < n; i++) { o.push([i * dt, w[i], (w[i] - z) / t / G]); z += k * (w[i] - z); } return o; }
  /* A multirotor holds its place in the wind [u, v]. Mass m, drag area f, bandwidth wc of the position controller (rad/s, damping 0.8), slow integral part that finds the
     mean wind, largest tilt, lag of the tilt ta. Returns [t, x, y, tilt, u, v, 1 if at the limit]. The first 30 s are left out. */
  function hold({ m, f, wc, tilt = 0.6, ta = 0.12 }, wind, dt = 0.02) {
    const o = [], lim = G * tan(tilt), c = 0.5 * RHO * f / m, p = [0, 0], v = [0, 0], a = [0, 0], I = [0, 0], skip = floor(30 / dt); let U = wind[0];
    const drag = (u, w) => { const x = u - v[0], y = w - v[1], s = c * hypot(x, y); return [s * x, s * y]; }; { const d = drag(U[0], U[1]), q = min(1, lim / (hypot(...d) + 1e-9)); I[0] = -d[0] * q; I[1] = -d[1] * q; a[0] = I[0]; a[1] = I[1]; }
    for (let i = 0; i < wind.length; i++) {
      U = wind[i]; const d = drag(U[0], U[1]), w = [0, 1].map(k => I[k] - wc * wc * p[k] - 1.6 * wc * v[k]), s = hypot(w[0], w[1]), q = s > lim ? lim / s : 1, k = 1 - exp(-dt / ta);
      for (let j = 0; j < 2; j++) { if (q === 1) I[j] -= 0.15 * wc ** 3 * p[j] * dt; a[j] += k * (w[j] * q - a[j]); v[j] += dt * (a[j] + d[j]); p[j] += dt * v[j]; p[j] = max(-60, min(60, p[j])); if (abs(p[j]) === 60) v[j] = 0; }
      if (i >= skip) o.push([(i - skip) * dt, p[0], p[1], atan(hypot(a[0], a[1]) / G), U[0], U[1], q < 1 ? 1 : 0]);
    } return o;
  }
  // largest steady wind in which it can stay: horizontal part of the thrust against drag
  const most = (m, f, tilt) => sqrt(2 * m * G * tan(tilt) / (RHO * f));
  /* Fastest route over the distance D at the airspeed Va in a tailwind U(z) that grows with height, start and end at z0. cos θ/(Va + U cos θ) is constant along the route.
     Returns the points and the time; climb limited to zt ≤ top. */
  function route(U, Va, D, z0, top) {
    const path = zt => { const c = 1 / (Va + U(zt)), n = 400, up = []; let x = 0, t = 0; up.push([0, z0, 0]); for (let i = 0; i < n; i++) { const e = 1 - ((i + 0.5) / n), z = zt - (zt - z0) * e * e, dz = (zt - z0) * (((n - i) / n) ** 2 - ((n - i - 1) / n) ** 2), C = min(1, c * Va / (1 - c * U(z))), S = sqrt(max(1e-12, 1 - C * C)), dt = dz / (Va * S); x += (U(z) + Va * C) * dt; t += dt; up.push([x, z + dz / 2, t]); } return { x, t, up }; };
    let a = z0 + 1e-3, b = top; const e = path(b); if (2 * e.x < D) { const flat = D - 2 * e.x, tf = flat / (Va + U(top)); return { t: 2 * e.t + tf, pts: [...e.up.map(p => [p[0], p[1]]), ...e.up.slice().reverse().map(p => [D - p[0], p[1]])], zt: top }; }
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (2 * path(m).x < D) a = m; else b = m; } const q = path(a); return { t: 2 * q.t, pts: [...q.up.map(p => [p[0], p[1]]), ...q.up.slice().reverse().map(p => [2 * q.x - p[0], p[1]])], zt: a };
  }
  // Weibull distribution of the hourly wind: part of the time above u for the average U and the shape k
  const gam = x => { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; x -= 1; let a = c[0]; for (let i = 1; i < 9; i++) a += c[i] / (x + i); const t = x + g + 0.5; return sqrt(2 * PI) * t ** (x + 0.5) * exp(-t) * a; };
  const above = (u, U, k = 2) => exp(-((u * gam(1 + 1 / k) / U) ** k));
  return { G, RHO, random, gusts, sharp, heave, rmsLoad, fly, hold, most, route, gam, above };
})();
if (typeof module !== 'undefined') module.exports = DRONE;
