/* ---------- hypersonic flow: atmosphere to 84 km, air that dissociates, slender-body shocks, heating of plates, cones and noses ---------- */
/* SI units, angles in radians. Needs gas.js. */
if (typeof module !== 'undefined' && module.exports) globalThis.GAS = require('./gas.js');
const HYP = (() => {
  const { sqrt, exp, log, sin, cos, tan, PI, min, max, abs, asin } = Math, G = 1.4, RA = 287.053, CP = 3.5 * RA, SB = 5.670374e-8;
  /* U.S. Standard Atmosphere, 1976; h = geopotential altitude in m, up to 84.852 km. No change of the composition. */
  const LAY = [[0, 288.15, -0.0065], [11e3, 216.65, 0], [20e3, 216.65, 0.001], [32e3, 228.65, 0.0028], [47e3, 270.65, 0], [51e3, 270.65, -0.0028], [71e3, 214.65, -0.002]], P0 = [101325], law = (i, h) => { const [h0, T, L] = LAY[i], d = h - h0; return L ? (1 + L * d / T) ** (-9.80665 / (RA * L)) : exp(-9.80665 * d / (RA * T)); };
  for (let i = 1; i < LAY.length; i++) P0[i] = P0[i - 1] * law(i - 1, LAY[i][0]);
  const mu = T => 1.458e-6 * T ** 1.5 / (T + 110.4), sound = T => sqrt(G * RA * T);
  function air(h) { let i = 0; while (i < LAY.length - 1 && h > LAY[i + 1][0]) i++; const [h0, T0, L] = LAY[i], T = T0 + L * (h - h0), p = P0[i] * law(i, h), rho = p / (RA * T); return { h, T, p, rho, a: sound(T), mu: mu(T) }; }
  const altitude = (M, q) => { let a = 0, b = 84e3; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (0.7 * air(c).p * M * M > q) a = c; else b = c; } return a; };     // where the dynamic pressure is q at the Mach number M

  /* ---------- slender wedge at high Mach number, K = M theta ---------- */
  const Kbeta = K => (G + 1) / 4 + sqrt(((G + 1) / 4) ** 2 + 1 / (K * K)), Kcp = K => 2 * Kbeta(K);                  // beta/theta and Cp/theta²; both follow from the limit M >> 1, theta << 1
  const Kexp = K => (K >= 2 / (G - 1) ? 2 / (G * K * K) : 2 / (G * K * K) * (1 - (1 - (G - 1) / 2 * K) ** (2 * G / (G - 1))));     // -Cp/theta² behind an expansion
  // flat plate at the angle a: the exact pressures of shock and expansion
  function plate(M, a) { const s = GAS.oblique(M, a, G, false), e = GAS.pm(M, a, G); if (s.type !== 'shock') return null; const q = 2 / (G * M * M), up = e.p21 == null ? 0 : e.p21; return { low: q * (s.p21 - 1), up: q * (up - 1), cn: q * (s.p21 - up) }; }

  /* ---------- air in chemical equilibrium: N2, O2, NO, N, O ----------
     Partition functions of rigid rotators and harmonic oscillators with the lowest electronic levels; constants from Vincenti and Kruger (1965).
     No ions, so not for more than about 9000 K. Fractions of the atoms: 21% oxygen, 79% nitrogen; argon is left out. */
  const kB = 1.380649e-23, hP = 6.62607015e-34, NA = 6.02214076e23, RU = kB * NA, SP = {
    N2: { m: 28.0134, r: 2.88, v: 3390, s: 2, g: [[1, 0]], f: 0 }, O2: { m: 31.9988, r: 2.07, v: 2270, s: 2, g: [[3, 0], [2, 11390], [1, 18990]], f: 0 }, NO: { m: 30.0061, r: 2.44, v: 2740, s: 1, g: [[2, 0], [2, 174]], f: (59500 + 113000) / 2 - 75500 },
    N: { m: 14.0067, g: [[4, 0], [10, 27700], [6, 41500]], f: 56500 }, O: { m: 15.9994, g: [[5, 0], [3, 228], [1, 326], [5, 22800], [1, 48600]], f: 29750 } }, NAME = Object.keys(SP);
  const el = (s, T) => { let q = 0, e = 0; for (const [g, t] of s.g) { const x = g * exp(-t / T); q += x; e += t * x; } return [q, e / q]; };
  const qs = (n, T) => { const s = SP[n], m = s.m * 1e-3 / NA; return (2 * PI * m * kB * T / (hP * hP)) ** 1.5 * kB * T * el(s, T)[0] * (s.v ? T / (s.s * s.r) / (1 - exp(-s.v / T)) : 1); };           // times 1/p: particles per state, in Pa
  const hs = (n, T) => { const s = SP[n]; return RU * (2.5 * T + el(s, T)[1] + s.f + (s.v ? T + s.v / (exp(s.v / T) - 1) : 0)); };                    // J/mol, zero for N2 and O2 at 0 K
  function mix(T, p) {
    const KO = qs('O', T) ** 2 / qs('O2', T) * exp(-59500 / T), KN = qs('N', T) ** 2 / qs('N2', T) * exp(-113000 / T), KX = qs('N', T) * qs('O', T) / qs('NO', T) * exp(-75500 / T);
    // unknown: x = sqrt(p_O2), y = sqrt(p_N2); atoms in the ratio 21:79 and the sum of the partial pressures
    const sO = sqrt(KO), sN = sqrt(KN), kx = sO * sN / KX, w = 79 / 21, yOf = x => { const b = sN + kx * x * (1 - w), c = w * (2 * x * x + sO * x), d = sqrt(b * b + 8 * c); return b > 0 ? 2 * c / (b + d) : (d - b) / 4; };
    let lo = 0, hi = sqrt(p); for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2, y = yOf(x); if (x * x + y * y + sO * x + sN * y + kx * x * y > p) hi = x; else lo = x; } const x = (lo + hi) / 2, y = yOf(x), P = { N2: y * y, O2: x * x, NO: kx * x * y, N: sN * y, O: sO * x }; let m = 0, h = 0; for (const n of NAME) { m += P[n] / p * SP[n].m * 1e-3; h += P[n] / p * hs(n, T); }
    return { T, p, x: Object.fromEntries(NAME.map(n => [n, P[n] / p])), W: m, h: h / m, rho: p * m / (RU * T), z: (0.21 * SP.O2.m + 0.79 * SP.N2.m) * 1e-3 / m };
  }
  const T_of = (h, p) => { let a = 100, b = 15000; for (let i = 0; i < 45; i++) { const c = (a + b) / 2; if (mix(c, p).h > h) b = c; else a = c; } return (a + b) / 2; }, seen = {};
  // normal shock into air of the state { T, p, rho } at the speed u, with equilibrium behind it
  function hot(u, s) { const id = [u, s.T, s.p].join(); if (seen[id]) return seen[id]; const h1 = mix(s.T, s.p).h, r1 = mix(s.T, s.p).rho; let e = 0.1, m; for (let i = 0; i < 40; i++) { const p2 = s.p + r1 * u * u * (1 - e), h2 = h1 + u * u / 2 * (1 - e * e); m = mix(T_of(h2, p2), p2); const n = r1 / m.rho; if (abs(n - e) < 1e-7) break; e = n; } return (seen[id] = { ...m, e, ratio: 1 / e }); }

  /* ---------- heating ----------
     Reference temperature (E. R. G. Eckert): the formulas of a constant-density layer with the properties of air at T* */
  const Tref = (Te, Tw, Taw) => 0.5 * (Te + Tw) + 0.22 * (Taw - Te);
  /* heat flux and friction at the distance x on a plate (cone = false) or a sharp cone; e = { T, p, u } at the edge */
  function panel(e, x, Tw, { cone = false, turb = false, Pr = 0.72 } = {}) {
    const r = turb ? Pr ** (1 / 3) : sqrt(Pr), Taw = e.T + r * e.u * e.u / (2 * CP), Ts = Tref(e.T, Tw, Taw), rs = e.p / (RA * Ts), Re = rs * e.u * x / mu(Ts), cf = (turb ? 0.0592 * Re ** -0.2 : 0.664 / sqrt(Re)) * (cone ? (turb ? 1.176 : sqrt(3)) : 1), St = cf / 2 * Pr ** (-2 / 3);
    return { Taw, Ts, Re, cf, St, q: St * rs * e.u * CP * (Taw - Tw), tau: cf / 2 * rs * e.u * e.u };
  }
  // wall temperature at which the heat brought by the air equals the heat radiated
  const glow = (q, eps = 0.85, T0 = 0) => { let a = 50, b = 8000; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (q(c) > eps * SB * (c ** 4 - T0 ** 4)) a = c; else b = c; } return a; };
  // stagnation point of a sphere: Sutton and Graves with the enthalpies of a perfect gas; SI
  const nose = (s, u, R, Tw = 300) => 1.7415e-4 * sqrt(s.rho / R) * u ** 3 * max(0, 1 - CP * Tw / (CP * s.T + u * u / 2));
  // the state at the edge of the layer on a wedge of the angle t in flight at the Mach number M and the altitude h
  function edge(M, h, t = 0) { const a = air(h), w = t > 1e-6 ? GAS.oblique(M, t, G, false) : { p21: 1, T21: 1, M2: M }; if (w.type === 'detached') return null; const T = a.T * w.T21; return { T, p: a.p * w.p21, M: w.M2, u: w.M2 * sound(T), a, V: M * a.a }; }
  /* pressure on a plate whose boundary layer pushes the stream away: tangent wedge on the displacement thickness, d = D sqrt(int P dx)/P
     with the coefficient D of a layer at constant pressure. x and d in nu/u (x is a Reynolds number); returns [x, P] */
  function push(M, D, x0, x1, n = 240) {
    const out = [], wedgeP = K => 1 + G * (G + 1) / 4 * K * K + G * K * sqrt(((G + 1) / 4) ** 2 * K * K + 1);
    // start in the strong limit P = a/sqrt(x), then march in log x: d' from P, P' from d = D sqrt(I)/P
    const a0 = sqrt(G * (G + 1) / 2 * 9 / 8) * M * D, KofP = P => { let a = 0, b = 1e4; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (wedgeP(c) < P) a = c; else b = c; } return a; }; let x = x0 / 50, P = max(1.0001, wedgeP(M * 0.75 * D * sqrt(2 / a0) * x ** -0.25)), I = 2 * a0 * sqrt(x); const N = n * 8, r = (x1 / x) ** (1 / N);
    for (let i = 0; i <= N; i++) { if (x >= x0) out.push([x, P]); const f = (x, P, I) => { const d = D * sqrt(I) / P, s = KofP(P) / M; return [P * (P / (2 * I) - s / d), P]; }, h = x * (r - 1), k = f(x, P, I), m = f(x + h / 2, max(1, P + h / 2 * k[0]), I + h / 2 * k[1]); P = max(1, P + h * m[0]); I += h * m[1]; x += h; } return out;
  }
  return { edge, push, G, RA, CP, SB, air, altitude, mu, sound, Kbeta, Kcp, Kexp, plate, mix, hot, T_of, Tref, panel, glow, nose, SP: NAME };
})();
if (typeof module !== 'undefined') module.exports = HYP;
