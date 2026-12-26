/* ---------- a blunt cone at high Mach number: bow shock, entropy layer, edge of the boundary layer, N factors ---------- */
/* Lengths in nose radii or as Reynolds numbers of the free stream (x u_inf/nu_inf), angles in radians, a perfect gas with gamma = 1.4.
   A simple model in three steps. (1) The bow shock is a hyperbola after Billig (1967) that ends as the shock of the sharp cone. (2) The boundary
   layer at x has taken in a stream tube of the radius y. The gas at its edge crossed the shock at this height, so its loss of total
   pressure is known. With the pressure of the sharp cone this gives the Mach number at the edge. (3) The growth of waves is taken from the
   table for an insulated wall (waves.js) at the local Mach number and Reynolds number. Not included: the higher pressure near the nose, waves
   of the entropy layer, growth without modes. */
if (typeof module !== 'undefined' && module.exports) globalThis.WAVES = globalThis.WAVES || require('./waves.js');
const NOSE = (() => {
  const { sqrt, tan, sin, cos, atan, asin, exp, PI, max, min, floor } = Math, S = 110.4, mu = T => T ** 1.5 / (T + S), memo = {}, G1 = 3.5;
  const loss = m2 => (m2 <= 1 ? 1 : (2.4 * m2 / (2 + 0.4 * m2)) ** 3.5 * (2.4 / (2.8 * m2 - 0.4)) ** 2.5);      // p02/p01 across a shock with the normal Mach number squared m2
  // behind the conical shock b: the cone angle and the Mach number on the cone (Taylor and Maccoll)
  function shock(M, b) {
    const s = M * sin(b), r = 2.4 * s * s / (2 + 0.4 * s * s), d = b - atan(tan(b) / r), M2 = sqrt((1 + 0.2 * s * s) / (1.4 * s * s - 0.2)) / sin(b - d), V = sqrt(0.2 * M2 * M2 / (1 + 0.2 * M2 * M2)), h = -5e-4, f = (a, x, t) => { const c = 0.2 * (1 - x * x - t * t); return [t, (t * t * x - c * (2 * x + t / tan(a))) / (c - t * t)]; };
    let a = b, x = V * cos(b - d), t = -V * sin(b - d), A = a, X = x, U = t; while (t < 0 && a > 0.002) { const k = f(a, x, t), m = f(a + h / 2, x + h / 2 * k[0], t + h / 2 * k[1]); [A, X, U] = [a, x, t]; x += h * m[0]; t += h * m[1]; a += h; } const w = U / (U - t), q = X + w * (x - X); return { th: A + w * (a - A), M: sqrt(5 * q * q / (1 - q * q)) };
  }
  function flow({ M = 6, th = 5, T = 63.3 } = {}) {
    const id = [M, th, T].join(); if (memo[id]) return memo[id]; const t = th * PI / 180; let lo = asin(1 / M) + 1e-3, hi = 0.8; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; if (shock(M, m).th > t) hi = m; else lo = m; }
    const b = (lo + hi) / 2, Ms = shock(M, b).M, T0 = T * (1 + 0.2 * M * M), pc = loss((M * sin(b)) ** 2) * (1 + 0.2 * Ms * Ms) ** -G1, p = pc * (1 + 0.2 * M * M) ** G1;      // pc: cone pressure/total pressure of the stream, p: /its static pressure
    const at = l => { const m = sqrt(5 * ((l / pc) ** (1 / G1) - 1)), Te = T0 / (1 + 0.2 * m * m), u = m * sqrt(Te) / (M * sqrt(T)), rho = p * T / Te; return { M: m, T: Te, u, rho, re: rho * u * mu(T) / mu(Te), nu: mu(Te) / mu(T) / rho }; };
    // Billig: distance of the shock from a sphere and radius of curvature of its nose, for a sphere-cone
    const gap = 0.143 * exp(3.24 / (M * M)), Rc = 1.143 * exp(0.54 / (M - 1) ** 1.2), k = tan(b) / Rc, angle = y => atan(Rc * sqrt(1 + (y * k) ** 2) / max(1e-9, y)), xs = y => -gap + Rc / tan(b) ** 2 * (sqrt(1 + (y * k) ** 2) - 1);
    return (memo[id] = { M, th: t, b, T, T0, p, gap, Rc, angle, xs, sharp: at(loss((M * sin(b)) ** 2)), blunt: at(loss(M * M)), edge: y => at(loss((M * sin(angle(y))) ** 2)) });
  }
  const FLOW = 4.32;      // the mass that a laminar layer carries, integral of rho u/(rho_e u_e) dy/l up to u = 0.999 u_e; nearly the same from Mach 3 to 6
  /* the edge along the cone, from the nose to the Reynolds number Rx, for the nose Reynolds number Rn = u_inf r/nu_inf (0: sharp).
     The mass in the layer, 2 pi r_c rho_e u_e l FLOW, equals that of the stream tube, rho_inf u_inf pi y² */
  function along(q, Rn, Rx, n = 240) {
    const out = [], x0 = Rn ? max(2e4, 1.5 * Rn) : 2e4; let y = 0.05; for (let i = 0; i <= n; i++) { const X = x0 * (Rx / x0) ** (i / n); let e = q.sharp; if (Rn) for (let k = 0; k < 60; k++) { e = q.edge(y); const x = X / Rn, l = sqrt(x / (3 * Rn * e.re)), z = sqrt(2 * (cos(q.th) + x * sin(q.th)) * e.rho * e.u * l * FLOW), d = z - y; y += 0.6 * d; if (Math.abs(d) < 1e-4 * y) break; } out.push({ X, y: Rn ? y : Infinity, ...e }); } return out;
  }
  // growth per l between the Mach numbers of the table. The peak of the second mode moves with the Mach number, so the two neighbors are read at the same distance from their peaks
  const top = m => (memo['top' + m] = memo['top' + m] || (m < 4 ? 2.9 : GROWTH.s.reduce((a, s) => (s > 1.9 && s < 3.4 && WAVES.g(m, 1, 1600, s) > WAVES.g(m, 1, 1600, a) ? s : a), 2.4)));
  const growth = (M, R, F) => { const m = min(8, max(3, M)), i = min(9, floor((m - 3) * 2)), t = (m - 3) * 2 - i, a = 3 + i / 2, b = a + 0.5, mix = f => (1 - t) * f(a) + t * f(b), d = mix(k => WAVES.set(k, 1).d), s = F * R * d, p = mix(top); return mix(k => WAVES.g(k, 1, R, s * top(k) / p)) / d; };
  // N factors of the frequencies Fs = omega nu_inf/u_inf² along the places l from along(): dN = 3 R (-al_i l) dx/x
  const waves = (l, Fs) => Fs.map(F => { let N = 0, was = null; return l.map((e, i) => { const R = sqrt(e.X * e.re / 3), v = 3 * R * growth(e.M, R, F * e.nu / (e.u * e.u)); if (was != null) N = max(0, N + (v + was) / 2 * Math.log(e.X / l[i - 1].X)); was = v; return N; }); });
  // the first place where any of them reaches Ncr: { X, F }
  const reach = (l, Fs, N, Ncr) => { for (let i = 1; i < l.length; i++) { let b = 0; N.forEach((c, j) => { if (c[i] > N[b][i]) b = j; }); if (N[b][i] >= Ncr) { const p = N[b][i - 1], t = (Ncr - p) / (N[b][i] - p); return { i, X: l[i - 1].X * (l[i].X / l[i - 1].X) ** min(1, max(0, t)), F: Fs[b] }; } } return null; };
  const FS = Array.from({ length: 78 }, (_, i) => 0.2e-4 * 1.045 ** i);
  return { flow, along, waves, reach, FS, FLOW, loss, mu };
})();
if (typeof module !== 'undefined') module.exports = NOSE;
