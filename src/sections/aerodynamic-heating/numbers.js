/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/aerodynamic-heating.js compares them with independent calculations. */
module.exports = ({ GAS, HYP, MACK, FIG }) => {
  const { f, heat: { skin, noseT } } = FIG, { PI, sqrt, cbrt } = Math, rad = PI / 180, Pr = 0.72, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const e = HYP.edge(7, 28e3, 5 * rad); put('i.r', HYP.panel(e, 1.5, 1000, { turb: true }).q / HYP.panel(e, 1.5, 1000).q, 1); const Re = 1 / (e.p / (HYP.RA * e.T) * e.u / HYP.mu(e.T)), k = R => HYP.panel(e, R * Re, 1000, { turb: true }).q / HYP.panel(e, R * Re, 1000).q; put('q.a', k(1e6), 1); put('q.b', k(1e7), 1); }
  put('t.rl', sqrt(Pr), 3); put('t.rt', cbrt(Pr), 3);
  [2, 4, 6, 8].forEach(M => { const k = 0.2 * M * M; put(`t${M}.l`, 220 * (1 + sqrt(Pr) * k), 0); put(`t${M}.t`, 220 * (1 + cbrt(Pr) * k), 0); put(`t${M}.0`, 220 * (1 + k), 0); });
  /* the full laminar layer against the reference temperature, both with cf from values at the edge */
  [['r3a', 3, null], ['r6a', 6, null], ['r6c', 6, 0.3], ['r10c', 10, 0.3]].forEach(([k, M, tw]) => { const L = MACK.layer({ M, Te: 220, tw, Pr }), u = M * HYP.sound(220), p = 1000, rho = p / (HYP.RA * 220), x = 1, q = HYP.panel({ T: 220, p, u }, x, L.Tw * 220, { Pr }), cf = q.tau / (0.5 * rho * u * u) * sqrt(rho * u * x / HYP.mu(220)); put(k + '.x', L.cf, 3); put(k + '.r', cf, 3); put(k + '.d', 100 * (cf / L.cf - 1), 1); });
  /* examples 1 and 2 */
  { const a = HYP.air(25e3), e = HYP.edge(6, 25e3), l = HYP.panel(e, 2, 800), t = HYP.panel(e, 2, 800, { turb: true }); put('e1.T', a.T, 1); put('e1.p', a.p, 0); put('e1.a', a.a, 1); put('e1.u', e.u, 0);
    [['l', l], ['t', t]].forEach(([k, q]) => { put('e1.Tw' + k, q.Taw, 0); put('e1.Ts' + k, q.Ts, 0); put('e1.r' + k, a.p / (HYP.RA * q.Ts), 4); put('e1.m' + k, HYP.mu(q.Ts) * 1e5, 2); put('e1.R' + k, q.Re / 1e6, 2); put('e1.S' + k, q.St * 1e3, 3); put('e1.q' + k, q.q / 1000, 1); }); put('e1.k', t.q / l.q, 1);
    put('e2.r', 0.85 * HYP.SB * 800 ** 4 / 1000, 1); put('e2.l', skin(e, 2, {}), 0); put('e2.t', skin(e, 2, { turb: true }), 0); }
  { const e = HYP.edge(7, 28e3); [0.001, 0.01, 0.1].forEach((R, i) => { put('n.q' + (i + 1), HYP.nose(e.a, e.V, R) / 1e6, 2); put('n.T' + (i + 1), noseT(e, R), 0); }); put('n.g', 100 * (1 - noseT(e, 0.1) / noseT(e, 0.01)), 0); }
  /* viscous interaction: p = 1 + gamma K with K = M D/(2 sqrt(Re)) */
  [['a', null], ['c', 0.1]].forEach(([k, tw]) => { const L = MACK.layer({ M: 12, Te: 60, tw }), C = L.mu(L.Tw) / L.Tw; put('w.' + k, 1.4 * L.dstar / (2 * 144 * sqrt(C)), 2); });
  put('p.t', 10 ** 0.8, 1);
  /* practice */
  { const T = 226.5; put('p1.l', T * (1 + 5 * sqrt(Pr)), 0); put('p1.t', T * (1 + 5 * cbrt(Pr)), 0); put('p1.0', T * 6, 0); }
  { put('p2.q', 0.8 * HYP.SB * 1000 ** 4 / 1000, 1); put('p2.T', 1000 * 3 ** 0.25, 0); }
  { put('p3.R', 5 * (1900 / 1600) ** 8, 1); put('p3.k', (1900 / 1600) ** 8, 2); }
  { put('p4.q', 12 * sqrt(3), 1); put('p4.t', 12 * sqrt(3) / sqrt(2), 1); }
  { put('p5.k', (10 / 6) ** 2, 2); put('p5.T', (10 / 6) ** 0.5, 2); put('p5.r', (6 / 10) ** 2, 2); }
  { const Taw = 250 * (1 + 5 * sqrt(Pr)), Ts = HYP.Tref(250, 600, Taw); put('p6.w', Taw, 0); put('p6.s', Ts, 0); put('p6.r', 250 / Ts, 3); put('p6.m', HYP.mu(Ts) / HYP.mu(250), 2); put('p6.c', sqrt(250 / Ts * HYP.mu(Ts) / HYP.mu(250)), 3); }
  { const q = x => 10 / sqrt(x), Q = 10 * 2 * sqrt(3), l = 10 * 2 * sqrt(1) + 40 * (3 ** 0.8 - 1) / 0.8; void q; put('p7.a', Q, 1); put('p7.b', l, 1); put('p7.k', l / Q, 1); put('p7.t', 40 * (3 ** 0.8 - 1) / 0.8, 1); }
  { put('p8.R', 15 ** 6 * 0.5 / 1e6, 2); put('p8.c', 3375 * sqrt(0.5 / 1e6), 2); }
  return v;
};
