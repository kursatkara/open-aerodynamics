/* Similarity and the atmosphere: the pressure by integrating dp/dh = -ρ g with small steps instead of the closed formulas, inverse
   altitudes by stepping, and the tabulated values of the U.S. Standard Atmosphere, 1976. */
module.exports = ({ ATM, near, shown, num, answers }) => {
  const { sqrt, exp, log } = Math, g = 9.80665, R = 287.053, Tof = h => (h < 11000 ? 288.15 - 0.0065 * h : h < 20000 ? 216.65 : 216.65 + 0.001 * (h - 20000));
  const p = h => { const n = 4000, d = h / n; let s = 0; for (let i = 0; i < n; i++) s += d / Tof((i + 0.5) * d); return 101325 * exp(-g / R * s); }, rho = h => p(h) / (R * Tof(h)), mu = T => 1.458e-6 * T * sqrt(T) / (T + 110.4), snd = T => sqrt(1.4 * R * T);
  // table values, geopotential altitude: T, p, density
  for (const [h, T, P, r] of [[0, 288.15, 101325, 1.225], [5000, 255.65, 54020, 0.73612], [11000, 216.65, 22632, 0.36392], [20000, 216.65, 5474.9, 0.088035], [32000, 228.65, 868.02, 0.013225]]) { const A = ATM.at(h); near(A.T, T, 1e-6, 'T'); near(A.p / P, 1, 2e-5, 'p at ' + h); near(A.rho / r, 1, 2e-5, 'rho at ' + h); near(p(h) / A.p, 1, 1e-6, 'integral at ' + h); }
  near(ATM.at(0).mu, 1.7894e-5, 1e-9, 'viscosity at sea level'); near(ATM.at(0).a, 340.294, 0.01, 'speed of sound');
  shown('e1.Re', 30 * 1.5 / 14.61); shown('e1.V', 150); shown('e1.M', 150 / 340.3); { const q = 25 * 25 * 1.225 / 2, CL = 105 / q / (16 / 25); shown('e1.CL', CL); shown('e1.L', 105 * (30 / 25) ** 2 * 25); shown('e1.Rem', 7.5 / 14.61); }
  shown('geo', 11000 / (1 - 11000 / 6356766) - 11000);
  { const T = Tof(9000), P = p(9000), r = P / R / T, a = snd(T); shown('e2.T', T); shown('e2.p', P); shown('e2.rho', r); shown('e2.a', a); shown('e2.mu', mu(T) * 1e5); shown('e2.V', 0.8 * a); shown('e2.Re', r * 0.8 * a * 7 / mu(T) / 1e6); shown('e2.s%', r / 1.225 * 100); shown('e2.m%', 100 * (1 - mu(T) / mu(288.15))); shown('e2.nu', mu(T) / r / (mu(288.15) / 1.225)); }
  const find = (fn, x) => { let a = -1000, b = 11000; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (fn(c) > x) a = c; else b = c; } return a; };
  { const r = 84000 / R / 305.15, a = find(p, 84000), b = find(rho, r); shown('e3.rho', r); shown('e3.hp', a); shown('e3.hd', b); shown('e3.d', b - a); shown('e3.V', 35 * sqrt(1.225 / r)); shown('e3.v%', 100 * sqrt(1.225 / r) - 100); shown('e3.r%', 122.5 / r - 100); }
  { const m = T => 1.663e-5 * (T / 273) ** 1.5 * (273 + 107) / (T + 107), re = (T, P) => P / (296.8 * T) * 0.85 * sqrt(1.4 * 296.8 * T) * 0.2 / m(T); shown('e4.mu1', m(300) * 1e5); shown('e4.mu2', m(120) * 1e5); shown('e4.Re1', re(300, 1e5) / 1e6); shown('e4.Re2', re(120, 3e5) / 1e6); shown('e4.f', re(120, 3e5) / re(300, 1e5)); shown('e4.fT', re(120, 1) / re(300, 1)); }
  const Vw = 25 * 4.5 / 14.61 / 0.45, Dc = 24 / (998 * Vw * Vw * 0.45 ** 2) * 1.225 * 625 * 4.5 ** 2; shown('p1.P', 180 * 4 ** 5 / 3 ** 3); shown('p2.V', Vw); shown('p2.D', Dc);
  const x = p(15000) / p(11000); near(num('p3.x'), log(x), 1e-4, 'exponent'); shown('p3.r', x); near(num('p3.p'), 22632 * x, 1, 'pressure at 15 km'); near(num('p3.rho'), rho(15000), 1e-4, 'density at 15 km'); shown('p3.half', R * 216.65 * log(2) / g / 1000);
  const r4 = 61640 / R / 253.15, hp = find(p, 61640), hd = find(rho, r4); near(num('p4.hp'), hp, 1, 'pressure altitude'); near(num('p4.hd'), hd, 1, 'density altitude'); near(num('p4.rho'), r4, 1e-4, 'density'); shown('p4.t', Tof(hp) / 288.15); shown('p4.t2', Tof(hd) / 288.15); shown('p4.Ts', Tof(hp) - 273.15);
  const V5 = 90 * sqrt(1.225 / rho(8000)), a5 = snd(Tof(8000)); shown('p5.V', V5); shown('p5.a', a5); shown('p5.M', V5 / a5); shown('p5.M0', 90 / 340.29);
  const nu = (T, P) => mu(T) * R * T / P, P6 = (() => { const want = 0.8 * snd(216.65) * 5 / nu(216.65, 22632); shown('p6.Re', want / 1e6); let a = 1e5, b = 1e8; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (0.8 * snd(290) * 0.25 / nu(290, c) < want) a = c; else b = c; } return a; })(); shown('p6.p', P6 / 1e5); shown('p6.q', P6 / 22632); shown('p6.m1', mu(216.65) * 1e5); shown('p6.m2', mu(290) * 1e5);
  answers([[180 * 1024 / 27, 8], [Vw, Dc], [22632 * x, 0.3639 * x], [hp, hd], [V5, V5 / a5], [P6 / 1e5, P6 / 22632]], 1e-3);
};
