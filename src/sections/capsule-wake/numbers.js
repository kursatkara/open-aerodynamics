/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html, practice.json and
   concepts.json. tools/numbers/capsule-wake.js compares them with independent calculations. */
module.exports = ({ CW, FIG }) => {
  const { f, wk: { RANGE, FLIGHT, HTV, FORCED } } = FIG, { PI, sqrt, sin, abs, log } = Math, { rad } = CW, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  /* how slow a swing is: the range model of the section on dynamic stability, and a capsule in flight */
  const k = CW.kappaOf(RANGE, 1.2), St = CW.strouhal(k, RANGE.Cma); put('r.k', 1000 * k, 2); put('r.St', St, 4); put('r.L', 1 / St, 0); put('r.shed', 0.2 / St, 0); 
  const fl = rho => CW.strouhal(CW.kappaOf(FLIGHT, rho), FLIGHT.Cma), meet = s => 1.225 * (s / fl(1.225)) ** 2; put('f.hi', fl(0.02), 4); put('f.lo', fl(1.225), 4); put('f.meet', meet(0.0159), 2); put('f.meet2', meet(0.0136), 2);
  put('h.ph', 360 * HTV.St * 8, 0); put('r.ph', 360 * St * 8, 0);
  /* the published record of the capsule at rest */
  put('o.L', 3500 * 0.28, 0); put('o.n', 3500 * 0.28 * 0.0159, 1); put('o.df', 1 / (3500 * 0.28), 4); put('o.dSt', 0.0159 - 0.0136, 4);
  /* the loop of the forced swing, area traced from the graph */
  { const A = HTV.A * rad, C = -HTV.W / (PI * PI * HTV.St * A * A); put('l.A', A, 3); put('l.C', C, 2); put('l.e', -0.002 / (PI * HTV.St * A), 2); put('l.p', 100 * (1 - CW.perSwing(HTV.St, C, HTV.Cma)), 0); }
  /* averages over many swings */
  { const at = (A, N) => CW.sigma(N, { St: HTV.St, A: A * rad, size: 0.0025 }); put('n.1', at(13.2, 1), 3); put('n.30', at(13.2, 30), 3); put('n.a', at(2, 30), 3); put('n.N', 30 * (at(2, 30) / at(13.2, 30)) ** 2, 0); put('n.r', 13.2 / 2, 1); v['n.G'] = f(1e5 * CW.spectrum(HTV.St, 0.0025), 1) + '\\times10^{-5}'; put('n.%', 100 * (1 - CW.PART(HTV.St, 1) / CW.spectrum(HTV.St, 1)), 0); }
  /* pushed by the pulsation */
  { const c = sqrt(2) * 2e-4, A = c / (PI * HTV.St * 0.17), r = 0.0159 / HTV.St; put('p.c', 1e4 * c, 1); put('p.A', A / rad, 1); put('p.low', A * 0.17 / 0.03 / rad, 0); put('p.r', r, 2); put('p.off', c / 0.154 / rad / (r * r - 1), 2); }
  /* the delay */
  { const q = CW.late(8, HTV.St, -0.02); put('d.lin', 2 * 8 * 0.02, 2); put('d.C', q, 3); put('d.f', CW.fading(8, HTV.St, -0.02), 3); put('d.quart', 1 / (4 * HTV.St), 0); }
  /* the fit of Kazemba and others with our smooth curve */
  { const at = (A, M) => CW.lateAt(A * rad, { tau: CW.FIT.tau, St, P: CW.peak(M), as: CW.FIT.as }); put('k.P2', 1000 * CW.peak(2), 1); put('k.2', at(7.281, 2), 2); put('k.3', at(7.281, 3), 2); put('k.0', at(0.01, 2), 2); put('k.15', at(15, 2), 2); put('k.g0', CW.gain(0), 2); put('k.g1', CW.gain(1), 2); put('k.g2', CW.gain(2), 2); }
  v['t.tau'] = '7.32'; v['t.as'] = '7.28';
  /* the cost of a simulation */
  { const L = 30 / HTV.St; put('c.L', L, 0); put('c.n', L / 4.95e-3 / 1000, 0); put('c.r', 30 / St, 0); put('c.x', 30 / St / L, 1); }
  /* practice */
  { const S = PI * 4, kap = 0.02 * S * 64 / (2 * 9000), s = CW.strouhal(kap, -0.12); put('p1.S', S, 2); put('p1.k', 1000 * kap, 3); put('p1.St', s, 5); put('p1.n', 0.2 / s, 0); }
  { const A = 5 * rad, C = 1.5e-3 / (PI * 0.008 * A); put('p2.A', A, 4); put('p2.C', C, 3); put('p2.e', PI * PI * 0.008 * C / 0.12, 3); put('p2.p', 100 * (CW.perSwing(0.008, C, -0.12) - 1), 1); }
  { const n = A => 0.01 * 2e-5 / (PI * 0.01 * A * rad * 0.03) ** 2; put('p3.10', n(10), 2); put('p3.3', n(3), 1); }
  { const c = 4e-4; put('p4.A', c / (PI * 0.012 * 0.2) / rad, 2); put('p4.s', c / 0.12 / rad, 3); put('p4.o', c / 0.12 / 3 / rad, 4); }
  { const w = 2 * PI * 0.0125 * 10, C = CW.late(10, 0.0125, -0.02); put('p5.w', w, 4); put('p5.C', C, 3); put('p5.e', 100 * (0.4 / C - 1), 1); }
  { const a = X => 2 * 8 * 0.003 / (7 * rad) * CW.sinc(2 * PI * 0.01 * 8) * CW.gain(X), l = 7 * (1 + (a(1) - 0.2) / (a(1) - a(2))); put('p6.b', 16 * 0.003 / (7 * rad) * CW.sinc(0.16 * PI), 4); put('p6.0', a(0), 3); put('p6.1', a(1), 3); put('p6.2', a(2), 3); put('p6.l', l, 1); put('p6.x', CW.limit({ Cf: -0.2, tau: 8, St: 0.01, P: 0.003, as: 7 * rad, Cma: -0.1 }) / rad, 1); }
  { const r = 1.2 / 0.05 * 0.1 ** 5; put('p7.g', 9000 * r, 2); put('p7.s', 0.01 / sqrt(3), 5); }
  { const L = 20 / 0.005; put('p8.L', L, 0); put('p8.n', L / 0.004 / 1e6, 0); put('p8.d', L / 0.004 * 0.5 / 86400, 2); put('p8.c', L / 0.004 * 0.5 / 3600, 0); }
  return v;
};
