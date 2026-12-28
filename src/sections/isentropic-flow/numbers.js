/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/isentropic-flow.js compares them with independent calculations. */
module.exports = ({ GAS, FIG }) => {
  const { f, isen: { bern, hot, gam } } = FIG, { PI, sin, asin, sqrt, log, tan } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, G = 1.4, R = 287, CP = 3.5 * R, a = (T, g = G, r = R) => sqrt(g * r * T), T0 = M => GAS.T0T(M, G), p0 = M => GAS.p0p(M, G), Mof = r => sqrt(5 * (r ** (2 / 7) - 1));
  put('peak', sqrt(5 * ((p0(0.2) / (1 - 10 * 0.7 * 0.04)) ** (2 / 7) - 1)), 1); put('cp', CP, 1); put('cv', 2.5 * R, 1); put('rho.3', 100 * (p0(0.3) / T0(0.3) - 1), 1); put('rho.5', 100 * (p0(0.5) / T0(0.5) - 1), 0); put('s.T', 1 / T0(1), 4); put('s.p', 1 / p0(1), 4); put('s.r', T0(1) / p0(1), 4);
  { const t = 290 * 4 ** (2 / 7), d = CP * log(455 / 290) - R * log(4); put('e1.T', t, 1); put('e1.ds', d, 1); put('e1.a', CP * log(455 / 290), 1); put('e1.b', R * log(4), 1); put('e1.eta', 100 * (t - 290) / (455 - 290), 0); }      // example 1: compressor
  { const u = PI * 1.2 * 2400 / 60, e = a(288), m = a(210, 1.3, 189); put('e2.u', u, 1); put('e2.e', e, 1); put('e2.m', m, 1); put('e2.Me', u / e, 2); put('e2.Mm', u / m, 2); put('e2.rpm', 0.8 * m / (PI * 1.2) * 60, 0); }      // example 2: a rotor on Earth and on Mars
  { const M = 1.6, h = 12, A = a(216.7), x = h * sqrt(M * M - 1); put('e3.mu', asin(1 / M) * 180 / PI, 1); put('e3.x', x, 1); put('e3.a', A, 0); put('e3.t', x * 1000 / (M * A), 0);
    let d = 0; for (let z = 5; z < 12000; z += 10) d += 10 * sqrt((M * M * 216.7) / (z > 11000 ? 216.65 : 288.15 - 0.0065 * z) - 1); put('e3.xs', d / 1000, 1); put('e3.ts', d / (M * A), 0); }      // example 3: cone over the ground
  { const M = 2.5, T = 216.7, p = 12; put('e4.r', T0(M), 3); put('e4.T0', T * T0(M), 0); put('e4.pr', p0(M), 2); put('e4.p0', p * p0(M), 0); put('e4.V', M * a(T), 0); put('e4.C', T * T0(M) - 273.15, 0); put('e4.ds', -R * log(0.9), 1); put('e4.vm', sqrt(2 * CP * T * T0(M)), 0); put('e4.V%', 100 * M * a(T) / sqrt(2 * CP * T * T0(M)), 0); }      // example 4
  { const p = 41.1, d = 14.4, T = 242.7, r = 1 + d / p, M = Mof(r), V = M * a(T), rho = p * 1000 / R / T, B = sqrt(2 * d * 1000 / rho); put('e5.r', r, 4); put('e5.M', M, 3); put('e5.a', a(T), 1); put('e5.V', V, 1); put('e5.rho', rho, 4); put('e5.B', B, 1); put('e5.err', 100 * (B / V - 1), 1); }      // example 5: airspeed
  put('b.3', bern(0.3), 3); put('b.3%', 100 * (bern(0.3) - 1), 1); put('b.1', bern(1), 3); put('b.v3', 100 * (sqrt(bern(0.3)) - 1), 1); put('b.8', 100 * (sqrt(bern(0.8)) - 1), 1); put('vac', -2 / (G * 0.64), 2); put('vac2', -2 / (G * 4), 2);
  put('h.c5', 220 * T0(5), 0); put('h.v5', hot(5, 220), 0); put('h.c7', 220 * T0(7), 0); put('h.v7', hot(7, 220), 0); put('h.g', gam(1500), 2); put('h.1%', 100 * (1 - hot(3, 220) / (220 * T0(3))), 1);
  put('bal.g', 981 / CP, 1); put('bal.w', CP * 165 / 1000, 1); put('bal.P', 2 * CP * 165 / 1000, 0);      // the energy balance
  /* practice */
  { const T2 = 300 * 0.2 ** (2 / 7); put('p1.T', T2, 1); put('p1.ds', CP * log(215 / 300) - R * log(0.2), 1); put('p1.x', 0.2 ** (2 / 7), 4); }
  { const A = a(293.15), H = a(293.15, 5 / 3, 2077); put('p2.a', A, 1); put('p2.h', H, 0); put('p2.r', H / A, 2); }
  { const t = 25, h = 15, A = a(216.7), M = 1 / sqrt(1 - (A * t / (h * 1000)) ** 2); put('p3.s', A * t / (h * 1000), 4); put('p3.a', A, 1); put('p3.M', M, 3); put('p3.mu', asin(1 / M) * 180 / PI, 1); }
  { put('p4.r', T0(0.82), 4); put('p4.T0', 223.3 * T0(0.82), 1); put('p4.pr', p0(0.82), 4); put('p4.p0', 26.5 * p0(0.82), 1); }
  { const M = 0.65, r = p0(M), rh = r / T0(M); put('p5.p', 1 + 0.7 * M * M, 4); put('p5.r', r, 4); put('p5.e', 100 * (1 - (0.7 * M * M) / (r - 1)), 1); }
  { const r = p0(0.6) * 0.55 ** -1; put('p6.r', p0(0.6), 4); put('p6.x', 1 + 0.7 * 0.36 * -1.5, 3); put('p6.q', p0(0.6) / (1 + 0.7 * 0.36 * -1.5), 4); put('p6.M', Mof(p0(0.6) / (1 + 0.7 * 0.36 * -1.5)), 3); }
  { const w = 500 / 700 * 100 / 0.05; put('p7.w', 100 / 0.05, 0); put('p7.g', w, 0); put('p7.l', w * 0.01, 1); }
  { put('p8.c', 1 + 0.2 * 36, 1); put('p8.T', 220 * T0(6), 0); put('p8.v', hot(6, 220), 0); put('p8.p', 100 * (1 - hot(6, 220) / (220 * T0(6))), 1); }
  return v;
};
