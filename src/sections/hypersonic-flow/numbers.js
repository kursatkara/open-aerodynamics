/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/hypersonic-flow.js compares them with independent calculations. */
module.exports = ({ GAS, HYP, FIG }) => {
  const { f, hyp: { wedge, coneCp, share, kn } } = FIG, { PI, sin, cos, sqrt } = Math, rad = PI / 180, g = 1.4, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  [2, 5, 10, 25].forEach(M => { const n = GAS.nsFromMn(M, g); put(`s${M}.r`, n.r21, 2); put(`s${M}.p`, n.p21, M > 5 ? 0 : 1); put(`s${M}.T`, n.T21, M > 5 ? 1 : 2); put(`s${M}.d`, 100 * n.r21 / 6, 0); });
  /* example 1: a wedge of 10 degrees at Mach 8 */
  { const th = 10 * rad, K = 8 * th, w = wedge(8, th); put('e1.K', K, 3); put('e1.r', HYP.Kbeta(K), 3); put('e1.b', HYP.Kbeta(K) * 10, 1); put('e1.c', HYP.Kcp(K) * th * th, 4); put('e1.bx', w.b / rad, 1); put('e1.cx', w.cp, 4); put('e1.l', 2 * th / sqrt(63), 4); put('e1.n', 2 * sin(th) ** 2, 4); put('e1.lp', 100 * (1 - 2 * th / sqrt(63) / w.cp), 0); put('e1.np', 100 * (1 - 2 * sin(th) ** 2 / w.cp), 0); }
  { const c = coneCp(20, 15 * rad), w = wedge(20, 15 * rad).cp, n = 2 * sin(15 * rad) ** 2; put('n.c', c, 3); put('n.w', w, 3); put('n.n', n, 3); put('n.cp', 100 * (c / n - 1), 0); put('n.wp', 100 * (w / n - 1), 0); }
  /* example 2: the best glide of a plate with C_D0 = 0.003 */
  { const c = 0.003, a = Math.cbrt(c); put('e2.a', a / rad, 1); put('e2.r', a, 4); put('e2.l', 2 / (3 * a), 2); put('e2.CL', 2 * sin(a) ** 2 * cos(a), 4);
    let b = [0, 0]; for (let d = 1; d < 25; d += 0.01) { const p = HYP.plate(10, d * rad), r = p.cn * cos(d * rad) / (p.cn * sin(d * rad) + c); if (r > b[1]) b = [d, r]; } put('e2.xa', b[0], 1); put('e2.xl', b[1], 2); put('e2.up', 100 * share(10, b[0] * rad), 0); let e = 0; for (let d = 1; d < 25; d += 0.01) { const p = HYP.plate(20, d * rad); if (p) e = Math.max(e, p.cn * cos(d * rad) / (p.cn * sin(d * rad) + c)); } put('e2.x20', e, 2); }
  [6, 10].forEach(M => put('k' + M, 4 * (M + 3) / M, 1));
  /* example 3: X-43A at Mach 9.6 and 33.5 km */
  { const a = HYP.air(33.5e3), u = 9.6 * a.a, h0 = HYP.mix(a.T, a.p).h + u * u / 2, p0 = a.p * GAS.pitot(9.6, g); put('e3.p', a.p, 0); put('e3.T', a.T, 0); put('e3.a', a.a, 0); put('e3.u', u / 1000, 2); put('e3.q', 0.7 * a.p * 9.6 ** 2 / 1000, 1); put('e3.T0', a.T * GAS.T0T(9.6, g), 0); put('e3.Te', HYP.T_of(h0, p0), 0); put('e3.h', u * u / 2e6, 2); }
  put('x51.q', 0.7 * HYP.air(60000 * 0.3048).p * 5.1 ** 2 / 1000, 0);
  /* hot gas */
  { const a = HYP.air(60e3), h = HYP.hot(6000, a), n = GAS.nsFromMn(6000 / a.a, g); put('h.M', 6000 / a.a, 1); put('h.T', h.T / 100, 0); v['h.T'] = String(+v['h.T'] * 100); put('h.T1', a.T * n.T21 / 100, 0); v['h.T1'] = String(+v['h.T1'] * 100); put('h.r', h.ratio, 1); put('h.r1', n.r21, 1); put('h.p', 100 * (h.p / (a.p * n.p21) - 1), 0); put('h.N', 100 * h.x.N, 0); put('h.O', 100 * h.x.O, 0); put('h.d', 100 * 0.78 / h.ratio, 0); put('h.g', (h.ratio + 1) / (h.ratio - 1), 2); put('h.d1', 100 * 0.78 / n.r21, 0); }
  { const u = 7500, a = HYP.air(70e3); put('r.k', kn(u, 70e3, 1) * 1e3, 1); put('r.n', kn(u, 70e3, 0.01), 2); }
  /* practice */
  { const n = GAS.nsFromMn(8, g); put('p1.r', n.r21, 3); put('p1.T', 220 * n.T21, 0); put('p1.p', n.p21, 1); put('p1.d', 100 * n.r21 / 6, 0); }
  { const th = 8 * rad, K = 12 * th; put('p2.K', K, 3); put('p2.b', HYP.Kbeta(K) * 8, 2); put('p2.c', HYP.Kcp(K) * th * th, 4); put('p2.bx', wedge(12, th).b / rad, 2); put('p2.cx', wedge(12, th).cp, 4); }
  { const p = 60e3 / (0.7 * 49); put('p3.p', p, 0); put('p3.h', 20 + 6.5 * Math.log(5475 / p), 1); put('p3.x', HYP.altitude(7, 60e3) / 1000, 1); put('p3.T0', 224 * (1 + 0.2 * 49), 0); }
  { const c = 0.005, a = Math.cbrt(c); put('p4.a', a / rad, 2); put('p4.l', 2 / (3 * a), 2); put('p4.r', Math.cbrt(2), 2); }
  { const K = 6 * 12 * rad; put('p5.K', K, 3); put('p5.c', -HYP.Kexp(K) * (12 * rad) ** 2, 4); put('p5.v', -2 / (g * 36), 4); const e = GAS.pm(6, 12 * rad, g); put('p5.x', 2 / (g * 36) * (e.p21 - 1), 4); put('p5.s', 100 * HYP.Kexp(K) * (12 * rad) ** 2 / (2 / (g * 36)), 0); }
  { put('p6.a', 100 * 0.78 / 6 * 0.5, 1); put('p6.b', 100 * 0.78 / 16 * 0.5, 1); }
  { const k = sqrt(PI * g / 2) * 20 / 2e4; put('p7.k', k * 1e3, 2); put('p7.L', 0.5 * k / 0.01 * 100, 1); }
  return v;
};
