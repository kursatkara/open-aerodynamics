/* Every number quoted in this section, written as {{v:name}}. tools/numbers/dynamic-stall.js checks them by another route. */
module.exports = ({ FIG, UN, AF }) => {
  const { f, stall: { DEEP, top, low, damp } } = FIG, { PI, sin, sqrt, max, min } = Math, RD = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, K = X => ((1 + sqrt(X)) / 2) ** 2;
  { const l = UN.beddoes(DEEP); put('cn', top(l, 'cn').cn, 2); put('cna', top(l, 'cn').al, 0); put('cm', low(l, 'cm').cm, 2); let s = 0; for (let a = 0; a < 30; a += 0.05) s = max(s, UN.steady(a)); put('cs', s, 2); put('more', 100 * (top(l, 'cn').cn / s - 1), 0); }
  // example 1: a rotor blade
  put('e1.r', 220 * 0.8 - 70, 0); put('e1.a', 220 * 0.8 + 70, 0); put('e1.w', 220 / 7.5, 1); put('e1.k', 220 / 7.5 * 0.5 / 2 / 106, 3); put('e1.q', (246 / 106) ** 2, 1);
  { const p = AF.panels(AF.naca(0, 0.4, 0.12).outline(160)).at(15 * RD); put('cpmin', p.mid.reduce((a, q) => min(a, q.cp), 0), 0); put('cpstar', 2 / 1.4 / 0.09 * (((1 + 0.2 * 0.09) / 1.2) ** 3.5 - 1), 1); }
  // example 2: point of separation
  put('e2.p', 2 * PI * sin(20 * RD), 2); put('e2.X0', UN.sep(20), 2); put('e2.s', UN.steady(20), 2); put('e2.K', K(0.8), 3); put('e2.d', 2 * PI * sin(20 * RD) * K(0.8), 2);
  [[0.02, 'a'], [0.05, 'b'], [0.1, 'c']].forEach(([k, n]) => { const l = UN.goman({ ...DEEP, k }), t = top(l, 'cl'); put('g.' + n, t.cl, 2); put('g.al' + n, t.al, 1); });
  // example 3: the delay
  { const r = 100 * RD * 0.3 / 2 / 12, T = 0.0815 * r ** (-7 / 9) + 4.24; put('e3.r', r, 4); put('e3.T', T, 1); put('e3.t', T * 0.3 / 12, 3); put('e3.d', 100 * T * 0.3 / 12, 0); }
  { const l = UN.beddoes(DEEP), n = UN.beddoes({ ...DEEP, vortex: false }); put('lb.cv', max(...l.map(q => q.cv)), 2); put('lb.no', top(n, 'cn').cn, 2); put('lb.t', 7 * 0.5, 1); }
  [[8, 'a'], [16, 'b']].forEach(([m, n]) => put('d.' + n, damp({ mean: m, amp: 3, k: 0.1 }), n === 'b' ? 1 : 2)); put('d.at', PI * 0.05, 2);
  { const W = PI * 5 * RD * 0.015; put('p5.W', W, 5); put('p5.E', 0.5 * 1.2 * 2500 * 0.25 * W, 2); put('p5.z', -0.015 / 5 / RD, 2); }
  { const V = 200 * 0.7 - 60, w = 200 / 6; put('p1.V', V, 0); put('p1.w', w, 2); put('p1.k', w * 0.4 / 2 / V, 4); put('p1.q', (200 / V) ** 2, 2); }
  { const c = 2 * PI * sin(17 * RD), X = (2 * sqrt(1.15 / c) - 1) ** 2; put('p2.c', c, 3); put('p2.X', X, 3); }
  { const t = 0.75 * 1.2 / (0.38 * 40), w = 2 * 0.1 * 40 / 1.2; put('p3.t', t, 4); put('p3.w', w, 2); put('p3.T', 2 * PI / w, 3); put('p3.f', t * w / 2 / PI, 4); }
  { const r = 60 * RD * 0.25 / 2 / 15, T = 0.0815 * r ** (-7 / 9) + 4.24; put('p4.r', r, 5); put('p4.T', T, 2); put('p4.t', T * 0.25 / 15, 4); put('p4.a', 13 + 60 * T * 0.25 / 15, 1); }
  { const t = 4.24 * Math.log(0.9 / 0.4); put('p6.t', t, 2); put('p6.K', K(0.5), 4); put('p6.c', 2 * PI * sin(20 * RD) * K(0.5), 3); put('p6.i', 2 * PI * sin(20 * RD) * K(0.1), 3); }
  return v;
};
