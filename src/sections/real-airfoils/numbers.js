/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/real-airfoils.js compares them with independent calculations. */
module.exports = ({ AF, BL, POLARS, FIG }) => {
  const { f, real: { layers, FORCE } } = FIG, { sqrt, log10 } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const c = 1.2, V = 50, nu = 1.46e-5, Re = V * c / nu, d = c * BL.tur.delta(Re); put('e1.Re', Re / 1e6, 2); put('e1.x', 5e5 * nu / V, 3); put('e1.d', 1000 * d, 1); put('e1.ds', 1000 * d / 8, 1); put('e1.lam', 1000 * BL.lam.delta * c / sqrt(Re), 1); put('e1.p', 100 * d / c, 1); }
  { const Re = 6e6, L = layers(0, 0, Re, 0.05), e = L[0].end; put('e2.x', e.x, 3); put('e2.plate', 2 * BL.tur.CF(Re), 4); put('e2.th', e.t, 5); put('e2.H', e.H, 2); put('e2.u', e.u, 3); put('e2.n', (e.H + 5) / 2, 2); put('e2.cd', BL.drag(...L), 4); put('e2.f', BL.drag(...L) / (2 * BL.tur.CF(Re)), 2); }
  { const L = 1.30 * 0.7 / 0.38, x = BL.howarth.sep * L; put('e3.L', L, 2); put('e3.x', 0.3 + x, 2); put('e3.u', 1.3 * (1 - BL.howarth.sep), 2); put('how', BL.howarth.sep, 3); }
  { const T = POLARS.data['0012 6 trip']; for (const a of [0, 8, 14]) { put(`d.f${a}`, T['a' + a].cf, 4); put(`d.p${a}`, T['a' + a].cd - T['a' + a].cf, 4); } put('d.share', 100 * T.a0.cf / T.a0.cd, 0);
    const F = POLARS.data['2412 6 free'], G = POLARS.data['2412 6 trip']; put('b.free', F.a1.cd, 4); put('b.trip', G.a1.cd, 4); put('b.x', 100 * F.a1.xt[0], 0); put('b.gain', 100 * (1 - F.a1.cd / G.a1.cd), 0); put('b.x6', 100 * F.a6.xt[0], 0); }
  { const m = FORCE.reduce((a, b) => (b[1] > a[1] ? b : a)), n = FORCE[FORCE.indexOf(m) + 1]; put('s.max', m[1], 2); put('s.a', m[0], 1); put('s.after', n[1], 2); put('s.cd0', m[2], 3); put('s.cd1', n[2], 2); }
  // inviscid lift against the measured one, interpolated between the test points
  { const A = AF.panels(AF.naca(0, 0.4, 0.12).outline(140)); for (const a of [4, 8]) { const j = FORCE.findIndex(q => q[0] >= a), p = FORCE[j - 1], q = FORCE[j], cl = p[1] + (a - p[0]) / (q[0] - p[0]) * (q[1] - p[1]); put(`l.${a}`, 100 * (A.at(a * Math.PI / 180).cl / cl - 1), 0); } }
  for (const a of [8, 12, 16]) put(`sep.${a}`, 100 * layers(0.02, a, 1e6, 1)[0].off, 0);
  put('re.f', 100 * (1 - (1 / 6) ** 0.2), 0); { const y = 1 / (6e6 * sqrt(0.0035 / 2)); put('y1', y * 1e6, 0); put('y1n', 1 / y, 0); } put('c.wr', 10 ** (13 / 7), 0); put('c.dns', 10 ** (37 / 14), 0);
  // practice
  { const Re = 1e6; put('p1.l', BL.lam.delta * 500 / 1000, 2); put('p1.t', 0.37 * 500 / Re ** 0.2, 1); }
  { const Re = 3e6; put('p2.t', 2 * BL.tur.CF(Re), 5); put('p2.m', 2 * BL.mixed(Re, 5e5), 5); put('p2.C', BL.tur.CF(Re), 5); put('p2.D', 1743 / Re, 5); }
  { const a = 2 * 0.0018 * 0.93 ** 3.25, b = 2 * 0.0012 * 0.93 ** 3.225; put('p3.a', a, 5); put('p3.b', b, 5); put('p3.cd', a + b, 5); }
  put('p4.cp', 1 - (1 - BL.howarth.sep) ** 2, 3); put('p4.u', 1.6 * (1 - BL.howarth.sep), 2); put('p4.c', 1 - (1.6 * (1 - BL.howarth.sep)) ** 2, 2);
  put('p5.a', sqrt(2 * 1200 / (1.225 * 1.5)), 1); put('p5.b', sqrt(2 * 1200 / (1.225 * 1.2)), 1);
  { const q = 0.5 * 1.225 * 3600; put('p6.q', q, 0); put('p6.D', q * 1.2 * 0.0065, 1); put('p6.P', q * 1.2 * 0.002 * 60, 0); }
  put('p7.g', (1.3 / 0.9) ** 3.6, 2); put('p7.t', 0.0008 * (1.3 / 0.9) ** 3.6, 4);
  { const ue = 99, ut = ue * sqrt(0.0015); put('p8.ut', ut, 2); put('p8.y', 1.5e-5 / ut * 1e6, 1); put('p8.w', 30 * 1.5e-5 / ut * 1e3, 2); }
  return v;
};
