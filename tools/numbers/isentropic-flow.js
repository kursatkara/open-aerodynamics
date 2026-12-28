/* Isentropic flow: the relations against integrations of dh = dp/rho, the speed of sound against a finite difference, the Mach cone
   against the first arrival of circular waves, and the answers once more from other forms of the relations. */
module.exports = ({ GAS, FIG, near, shown, mid, answers }) => {
  const { sqrt, log, exp, asin, PI, abs } = Math, R = 287, cp = 1004.5, root = (h, a, b) => { const s = h(a) > 0; for (let i = 0; i < 90; i++) { const c = (a + b) / 2; if ((h(c) > 0) === s) a = c; else b = c; } return (a + b) / 2; };
  // total pressure at M by integrating dp = rho dh along an isentrope from T = 1 to T0: d(ln p) = 3.5 dT/T
  const P0 = M => exp(mid(T => 3.5 / T, 1, 1 + 0.2 * M * M, 2000)), T0 = M => 1 + 0.2 * M * M, Mof = r => root(M => P0(M) - r, 0, 6), a = (T, g = 1.4, r = R) => { const p = r * T, e = 1e-5, q = d => p * d ** g; return sqrt((q(1 + e) - q(1 - e)) / (2 * e)); };
  for (const M of [0.3, 0.8, 1, 2, 4]) { near(GAS.p0p(M, 1.4) / P0(M), 1, 1e-6, 'total pressure'); near(GAS.T0T(M, 1.4), T0(M), 1e-12, 'total temperature'); near((P0(M) - 1) / (0.7 * M * M), FIG.isen.bern(M), 1e-5, 'pressure rise over q'); }
  near(FIG.isen.bern(0.4), 1 + 0.04 + 0.6 / 24 * 0.0256, 3e-6, 'series');
  shown('peak', Mof(P0(0.2) / (1 - 10 * 0.7 * 0.04))); shown('cp', 3.5 * R); shown('cv', 2.5 * R); for (const [k, M] of [['rho.3', 0.3], ['rho.5', 0.5]]) shown(k, 100 * (T0(M) ** 2.5 - 1)); shown('s.T', 1 / 1.2); shown('s.p', 1.2 ** -3.5); shown('s.r', 1.2 ** -2.5);
  { const T = 290 * exp(log(4) * R / cp); shown('e1.T', T); shown('e1.ds', cp * log(455 / T)); shown('e1.a', cp * log(455 / 290)); shown('e1.b', R * log(4)); shown('e1.eta', 100 * (T - 290) / 165); }
  { const e = T => 2.5 * R * T, pv = T => R * T, w = e(455) + pv(455) - e(290) - pv(290); shown('bal.w', w / 1000); shown('bal.P', w / 500); shown('bal.g', 9.81 * 100 / cp); }      // internal energy and the work of the pressure, counted apart
  { const u = 48 * PI; shown('e2.u', u); shown('e2.e', a(288)); shown('e2.m', a(210, 1.3, 189)); shown('e2.Me', u / a(288)); shown('e2.Mm', u / a(210, 1.3, 189)); shown('e2.rpm', 2400 * 0.8 * a(210, 1.3, 189) / u); }
  // the first sound to reach the observer, over all points where it was sent
  const first = (M, h, A) => { let t = 1e9; for (let x = -60000; x < 60000; x += 1) t = Math.min(t, x / (M * A) + sqrt(x * x + h * h) / A); return t; };
  { const A = a(216.7), t = first(1.6, 12000, A); shown('e3.t', t); shown('e3.x', t * 1.6 * A / 1000); shown('e3.a', A); shown('e3.mu', asin(1 / 1.6) * 180 / PI);
    // standard atmosphere: a ray that leaves the airplane normal to the cone, by Snell's law cos(angle)/a = 1/V, and its arrival time
    const V = 1.6 * A, T = z => (z > 11000 ? 216.65 : 288.15 - 0.0065 * z), n = z => a(T(z)), ray = q => mid(q, 0, 12000, 3000), s = z => sqrt(1 - (n(z) / V) ** 2), time = ray(z => 1 / (n(z) * s(z))), fwd = ray(z => n(z) / V / s(z)); shown('e3.ts', time - fwd / V); shown('e3.xs', (V * time - fwd) / 1000); }
  { const T = 216.7 * 2.25, V = 2.5 * a(216.7); shown('e4.r', 2.25); shown('e4.T0', T); near(V * V / 2 / cp + 216.7, T, 0.1, 'energy'); shown('e4.pr', P0(2.5)); shown('e4.p0', 12 * P0(2.5)); shown('e4.V', V); shown('e4.C', T - 273.15); shown('e4.ds', -R * log(0.9)); shown('e4.vm', sqrt(2 * cp * T)); shown('e4.V%', 100 * V / sqrt(2 * cp * T)); }
  { const r = 55.5 / 41.1, M = Mof(r), rho = 41100 / R / 242.7, B = sqrt(28800 / rho); shown('e5.r', r); shown('e5.M', M); shown('e5.a', a(242.7)); shown('e5.V', M * a(242.7)); shown('e5.rho', rho); shown('e5.B', B); shown('e5.err', 100 * (B / (M * a(242.7)) - 1)); }
  shown('b.3', (P0(0.3) - 1) / 0.063); shown('b.3%', 100 * ((P0(0.3) - 1) / 0.063 - 1)); shown('b.1', (P0(1) - 1) / 0.7); shown('b.v3', 100 * (sqrt((P0(0.3) - 1) / 0.063) - 1)); shown('b.8', 100 * (sqrt((P0(0.8) - 1) / 0.448) - 1)); shown('vac', -1 / 0.448); shown('vac2', -1 / 2.8);
  // vibration: enthalpy as the integral of cp, solved by Newton's method
  const cpR = T => 3.5 + [[0.79, 3390], [0.21, 2270]].reduce((s, [x, t]) => s + x * (t / T / 2 / Math.sinh(t / T / 2)) ** 2, 0), hot = M => { const g = cpR(220) / (cpR(220) - 1), want = g * M * M * 220 / 2; let T = 220 * T0(M); for (let i = 0; i < 12; i++) T -= (mid(cpR, 220, T, 3000) - want) / cpR(T); return T; };
  shown('h.c5', 1320); shown('h.v5', hot(5)); shown('h.c7', 2376); shown('h.v7', hot(7)); shown('h.g', cpR(1500) / (cpR(1500) - 1)); shown('h.1%', 100 * (1 - hot(3) / 616));
  const w = 500 * 2000 / 700, k = a(216.7) * 25 / 15000, M3 = root(M => first(M, 15000, a(216.7)) - 25, 1.05, 1.4), p6 = 1 + 0.7 * 0.36 * -1.5, M6 = Mof(P0(0.6) / p6);
  answers([[300 * exp(log(0.2) / 3.5), cp * log(215 / 300) + R * log(5)], [a(293.15), a(293.15, 5 / 3, 2077)], [M3, asin(1 / M3) * 180 / PI], [223.3 * T0(0.82), 26.5 * P0(0.82)], [P0(0.65), 100 * (1 - 0.29575 / (P0(0.65) - 1))], [p6, M6], [w, w / 100], [220 * 8.2, hot(6)]], 1.5e-3);
  shown('p1.T', 300 * exp(log(0.2) / 3.5)); shown('p1.x', exp(log(0.2) / 3.5)); shown('p1.ds', cp * log(215 / 300) + R * log(5)); shown('p2.a', a(293.15)); shown('p2.h', a(293.15, 5 / 3, 2077)); shown('p2.r', sqrt(5 / 3 * 2077 / 1.4 / 287)); shown('p3.s', k); shown('p3.a', a(216.7)); shown('p3.M', M3); shown('p3.mu', asin(1 / M3) * 180 / PI);
  shown('p4.r', T0(0.82)); shown('p4.T0', 223.3 * T0(0.82)); shown('p4.pr', P0(0.82)); shown('p4.p0', 26.5 * P0(0.82)); shown('p5.p', 1.29575); shown('p5.r', P0(0.65)); shown('p5.e', 100 * (1 - 0.29575 / (P0(0.65) - 1))); shown('p6.r', P0(0.6)); shown('p6.x', p6); shown('p6.q', P0(0.6) / p6); shown('p6.M', M6);
  shown('p7.w', 2000); shown('p7.g', w); shown('p7.l', w / 100); shown('p8.c', 8.2); shown('p8.T', 1804); shown('p8.v', hot(6)); shown('p8.p', 100 * (1 - hot(6) / 1804));
  // concepts.json: the numbers in the answers to "Try this" and in the questions of judgment
  { const M = (m, c) => Mof(P0(m) / (1 + 0.7 * m * m * c)); near(M(0.25, -8), 0.85, 6e-3, 'judge 1'); near(M(0.25, -10.2), 1, 6e-3, 'judge 1, speed of sound'); near((0.95 - 0.82) * a(223.3), 39, 0.5, 'judge 2'); }
};
