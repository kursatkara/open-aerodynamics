/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/nozzles-and-wind-tunnels.js compares them with independent calculations. */
module.exports = ({ GAS, FIG }) => {
  const { f, nz: { ar, sub, sup, pp0, CF } } = FIG, { sqrt, PI } = Math, G = 1.4, R = 287, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, C = sqrt(1.4 / R) / 1.2 ** 3, flow = (p0, A, T0) => C * p0 * A / sqrt(T0), T = M => 1 / (1 + 0.2 * M * M), V = (M, T0, r = R) => M * sqrt(1.4 * r * T0 * T(M)), n = M => GAS.nsFromMn(M, G), root = (h, a, b) => { const s = h(a) > 0; for (let i = 0; i < 70; i++) { const c = (a + b) / 2; if ((h(c) > 0) === s) a = c; else b = c; } return (a + b) / 2; };
  put('C', C, 4); put('a2s', sub(2), 3); put('a2p', sup(2), 3); put('pcrit', pp0(1), 4);
  { const A = PI * 0.012 ** 2 / 4, m = flow(600e3, A, 290); put('e1.A', A * 1e6, 1); put('e1.r', 101.3 / 600, 3); put('e1.m', m, 3); put('e1.T', 290 / 1.2, 0); put('e1.V', V(1, 290), 0); put('e1.p', 101.3 / pp0(1), 0); put('e1.pt', 600 * pp0(1), 0); }      // example 1: a tank
  { const c = GAS.critical(2.5, G); put('e2.Ms', c.Msub, 4); put('e2.Mp', c.Msup, 3); put('e2.p1', c.p1, 3); put('e2.p5', c.p5, 3); put('e2.p6', c.p6, 4); put('e2.j', n(c.Msup).p21, 3); }      // example 2: critical pressures
  { const s = GAS.nozzle(2.5, 0.6, G); put('e3.k', 1 / 1.728 / 1.5, 4); put('e3.Me', s.Me, 3); put('e3.p0', s.p02, 3); put('e3.Ms', s.Ms, 3); put('e3.As', s.As, 2); }      // example 3: shock inside
  { const r = 296.8, A = PI * 0.004 ** 2 / 4, p0 = 1.5e6, m = sqrt(1.4 / r) / 1.728 * p0 * A / sqrt(290), M = sup(10), W = V(M, 290, r), pe = p0 * pp0(M), F = m * W + pe * 10 * A; put('e4.A', A * 1e6, 2); put('e4.m', m * 1e3, 1); put('e4.M', M, 3); put('e4.V', W, 0); put('e4.pe', pe / 1e3, 2); put('e4.F1', m * W, 1); put('e4.F2', pe * 10 * A, 1); put('e4.F', F, 1); put('e4.I', F / m / 9.81, 0); const F1 = 2.4 * pp0(1) * p0 * A; put('e4.c', F1, 1); put('e4.g', 100 * (F / F1 - 1), 0); }      // example 4: thruster
  { const M = 2.2, t = n(M).p0r; put('e5.a', ar(M), 3); put('e5.At', 900 / ar(M), 0); put('e5.p0', t, 4); put('e5.r', 1 / t, 3); put('e5.A2', 900 / ar(M) / t, 0); put('e5.T', 300 * T(M), 0); put('e5.p', 200 * pp0(M), 1); put('e5.pd', 1 / pp0(M), 1); put('e5.start', 1 / t, 2); put('e5.m', flow(200e3, 0.09 / ar(M), 300), 1); put('e5.M2', sup(1 / t), 2); put('e5.run', 1 / n(sup(1 / t)).p0r, 2); }      // example 5: tunnel
  { put('g.x', 1.4 * 0.02 * 9 / 4, 3); put('g.f5', GAS.fanno(0.5, G).fL, 3); put('g.f3', GAS.fanno(3, G).fL, 3); put('g.finf', GAS.fanno(1e5, G).fL, 3); put('g.L', GAS.fanno(3, G).fL / 0.02, 0); put('g.Mt', 1 / sqrt(1.4), 3); put('g.r2', 1 / GAS.rayleigh(0.2, G).T0, 1); }
  /* practice */
  put('p1.s', sub(3), 3); put('p1.p', sup(3), 3); put('p1.ps', pp0(sub(3)), 3); put('p1.pp', pp0(sup(3)), 4);
  { const A = 2 * sqrt(320) / C / 400e3; put('p2.A', A * 1e4, 2); put('p2.d', 1000 * sqrt(4 * A / PI), 1); }
  { const M = 3; put('p3.a', ar(M), 3); put('p3.p6', pp0(M), 5); put('p3.j', n(M).p21, 2); put('p3.p5', pp0(M) * n(M).p21, 3); put('p3.p1', pp0(sub(ar(M))), 3); }
  { const M = sup(1.8), q = n(M).p0r, Me = sub(3 * q); put('p4.M', M, 3); put('p4.q', q, 4); put('p4.a', 3 * q, 3); put('p4.Me', Me, 3); put('p4.e', pp0(Me), 4); put('p4.p', q * pp0(Me), 3); }
  { const A = 0.01, p0 = 2e6, M = sup(4), m = flow(p0, A, 900), F = m * V(M, 900) + p0 * pp0(M) * 4 * A; put('p5.m', m, 2); put('p5.M', M, 3); put('p5.V', V(M, 900), 0); put('p5.pe', p0 * pp0(M) / 1e3, 1); put('p5.vac', F / 1e3, 2); put('p5.sl', (F - 101.3e3 * 0.04) / 1e3, 2); put('p5.d', 101.3 * 0.04, 2); }
  { const t = n(1.8).p0r; put('p6.r', t, 4); put('p6.a', 1 / t, 3); put('p6.p', 101.3 / t, 1); put('p6.x', 124 * t, 1); put('p6.y', 125 * t, 1); }
  { const L = GAS.fanno(0.25, G); put('p7.fL', L.fL, 3); put('p7.L', L.fL / 0.02 * 0.05, 1); put('p7.p', L.p, 3); put('p7.pe', 300 / L.p, 1); }
  { const q = GAS.rayleigh(0.3, G), t = 1500 / 600 * q.T0, M = root(m => GAS.rayleigh(m, G).T0 - t, 0.3, 1), z = GAS.rayleigh(M, G); put('p8.t', q.T0, 4); put('p8.max', 600 / q.T0, 0); put('p8.t2', t, 4); put('p8.M', M, 3); put('p8.l', 100 * (1 - z.p0 / q.p0), 1); }
  return v;
};
