/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html,
   practice.json and concepts.json. tools/numbers/airplane-drag.js compares them with independent calculations. */
module.exports = ({ FIG, FLY, LADSON }) => {
  const { f, air: { REAL, fit, trim, SC } } = FIG, { PI, sqrt, log10 } = Math, P = FLY.CAR, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, FT = 0.3048;
  const B = FLY.build(), lift = FLY.K(P) * FLY.lift(P, 55) ** 2 * P.S;
  put('t.cd', 2 * FLY.cf(6e6) * FLY.lifting(0.12), 4); put('t.m', LADSON[2][2], 4);
  { const p = B.parts[0]; put('e1.R', p.Re / 1e6, 2); put('e1.c', p.cf, 5); put('e1.F', p.F, 3); put('e1.f', p.f, 3); }
  B.parts.forEach((p, i) => { put(`b${i}.S`, p.wet, 1); put(`b${i}.R`, p.Re / 1e6, 1); put(`b${i}.c`, p.cf, 5); put(`b${i}.F`, p.F, 3); put(`b${i}.f`, p.f, 3); });
  put('b.S', B.wet, 1); put('b.c', B.clean, 3); put('b.g', B.gear, 3); put('b.m', B.leak, 3); put('b.f', B.f, 3); put('b.C', B.CD0, 4); put('b.e', B.Cfe, 4);
  put('x.p', 100 * (0.0275 / 0.0166 - 1), 0); { const c = 0.0166 * 1.291; put('x.C', c, 4); put('x.d', 100 * (1 - c / 0.0275), 0); put('x.s', 100 * ((0.0275 / c) ** (1 / 3) - 1), 0); put('x.V', (0.0275 / c) ** (1 / 3), 3); }
  { const kr = (1 / P.e0 - 1 / 0.97) / (PI * FLY.AR(P)) - fit.k, i = 1 / 0.97 + PI * FLY.AR(P) * fit.k; put('o.k', fit.k, 5); put('o.i', i, 3); put('o.e', 1 / i, 2); put('o.r', kr, 4); put('o.m', kr / fit.k, 1); }
  [['B', REAL.B47], ['U', REAL.VUL]].forEach(([k, r]) => { put(k + '.b', r.b * FT, 1); put(k + '.S', r.S * FT ** 2, 0); put(k + '.R', r.b ** 2 / r.S, 1); put(k + '.w', r.wet * FT ** 2, 0); put(k + '.c', r.Cfe, 4); put(k + '.a', r.ARw, 2); });
  { const t = trim(0.25); put('t.h', t.hn, 4); put('t.L', t.Lt, 0); put('t.d', t.dD, 1); put('t.p', 100 * t.dD / t.D, 1); }
  put('c.f', 40000 / 270, 0); { const s = SC(); put('s.a', FLY.cf(5e6), 5); put('s.b', FLY.cf(4e7), 5); put('s.d', s.tun - s.fl, 4); put('s.n', 1e4 * (s.tun - s.fl), 0); put('s.e', 500 * (s.tun - s.fl), 0); }
  // "Try this"
  { const n = (o, b = P.b) => { const q = { ...P, b, CD0: FLY.build(o).CD0 }; return [q.CD0, FLY.best(q).E]; }, a = n({}), g = n({ gear: 0 }), l = n({ xt: 0.5 }), z = n({ gear: 0, xt: 0.5, leak: 0.1 }, 15); put('y.g', 100 * (1 - g[0] / a[0]), 0); put('y.G', 100 * (g[1] / a[1] - 1), 0); put('y.l', 100 * (1 - l[0] / a[0]), 0); put('y.b', 18 / a[1] * P.b, 1); put('y.z', z[0], 4); put('y.Z', z[1], 0); }
  // problems
  { const Re = 70 * 9 / 1.5e-5, c = FLY.cf(Re), F = FLY.body(1.5 / 9); put('p1.R', Re / 1e6, 0); put('p1.c', c, 5); put('p1.F', F, 3); put('p1.f', c * F * 32, 4); put('p1.D', 0.5 * 1.225 * 4900 * c * F * 32, 0); }
  { const C = 0.36 / 12, R = 10.5 ** 2 / 12; put('p2.C', C, 3); put('p2.R', R, 2); put('p2.e', 0.36 / 48, 4); put('p2.E', 0.5 * sqrt(PI * 0.8 * R / C), 1); }
  { const q1 = 0.55 * 32 ** 2, q2 = 0.55 * 55 ** 2, c1 = 9000 / q1 / 15, c2 = 9000 / q2 / 15, d1 = c1 * 2.71 / 32, d2 = c2 * 5.63 / 55, K = (d1 - d2) / (c1 ** 2 - c2 ** 2), C = d1 - K * c1 ** 2; put('p3.a', c1, 3); put('p3.b', c2, 3); put('p3.c', d1, 4); put('p3.d', d2, 4); put('p3.K', K, 4); put('p3.C', C, 4); put('p3.e', 1 / (PI * 8 * K), 2); }
  { const a = 0.319 / 0.439; let x = 1; for (let i = 0; i < 200; i++) x = ((1 - 0.1 / x) / (0.9 * a)) ** (1 / 3); put('p4.a', a, 3); put('p4.x', x, 3); put('p4.V', 66 * x, 1); put('p4.s', a ** (-1 / 3), 3); }
  { const d = 9e8 / (PI * 10500) * (1 / 13.5 ** 2 - 1 / 34 ** 2); put('p5.d', d, 0); put('p5.D', 6e5 / 17, 0); put('p5.p', 100 * d * 17 / 6e5, 2); }
  { const a = FLY.cf(3e6), b = FLY.cf(2.5e7); put('p6.a', a, 5); put('p6.b', b, 5); put('p6.d', 1.3 * 5.8 * (a - b), 5); put('p6.n', 1e4 * 1.3 * 5.8 * (a - b), 1); put('p6.C', 0.0235 - 1.3 * 5.8 * (a - b), 4); }
  { const b2 = c => 40 * c * (2 * 25) ** 2 / (PI * 0.8), b = sqrt(b2(0.0045)), CL = 2 * 25 * 0.18 / 12; put('p7.r', b2(0.0045) / 40, 2); put('p7.b', b, 1); put('p7.C', 0.18 / 12, 3); put('p7.L', CL, 2); put('p7.V', sqrt(2 * 8000 / (1.225 * 12 * CL)), 1); put('p7.s', sqrt(b2(0.0038)), 1); put('p7.R', b * b / 12, 1); put('p7.x', 25 * 13.2 / b, 1); put('p7.y', 25 * 13.4 / b, 2); put('p7.z', 25 * 14 / b, 1); }
  return v;
};
