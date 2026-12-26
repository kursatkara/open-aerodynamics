/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/panel-methods.js compares them with independent calculations. */
module.exports = ({ AF, FIG }) => {
  const { f, panel: { at, REF, lumps, CP } } = FIG, { PI, sin, cos, sqrt, log2, abs, min } = Math, D = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const a = 5 * D; put('e1.cl', 2 * PI * sin(a), 4); }
  { const { G } = lumps([0, 0]); put('e2.G1', G[0] / PI, 2); put('e2.G2', G[1] / PI, 2); }
  for (const N of [10, 20, 40, 80, 160]) { const r = at(0.02, 0.12, N, 4); put(`c${N}.cl`, r.cl, 4); put(`c${N}.cp`, r.clp, 4); put(`c${N}.cd`, r.cd, 4); put(`c${N}.min`, min(...r.mid.map(q => q.cp)), 2); if (N === 40) put(`c${N}.e%`, 100 * abs(r.cl / REF - 1), 2); }
  put('ref', REF, 4); put('ord', log2((REF - at(0.02, 0.12, 40, 4).cl) / (REF - at(0.02, 0.12, 80, 4).cl)), 1);
  put('c40.x', (REF - at(0.02, 0.12, 40, 4).clp) / (REF - at(0.02, 0.12, 40, 4).cl), 1); put('c40.v', at(0.02, 0.12, 40, 4).clv, 4); put('e2.front', 100 * (0.5 + 1 / PI), 0);
  put('ordp', log2((REF - at(0.02, 0.12, 40, 4).clp) / (REF - at(0.02, 0.12, 80, 4).clp)), 1);
  { const p = a => min(...at(0, 0.12, 400, a).mid.map(q => q.cp)), m = a => min(...CP[a].map(q => q[1])); put('d.p10', p(10), 1); put('d.m10', m(10), 1); put('d.p15', p(15), 1); put('d.m15', m(15), 1); }
  { const c0 = at(0.02, 0.12, 160, 0).cl, c9 = at(0.02, 0.12, 160, 90).cl, z = Math.atan(-c0 / c9) / D, r = 6 * D; put('e3.c0', c0, 4); put('e3.c9', c9, 3); put('e3.z', z, 2); put('e3.cl', c0 * cos(r) + c9 * sin(r), 3); put('e3.r', c9 / (2 * PI), 3); }
  // practice
  put('p1.a', 15, 0); put('p1.b', 30 / 4, 1); put('p2.cl', PI * sin(5 * D), 4); put('p2.ex', 2 * PI * sin(5 * D), 4);
  { const { G } = lumps([-0.02, 0.06]), cl = 2 * (G[0] + G[1]), cm = -2 * (G[0] * -0.125 + G[1] * 0.375); put('p3.G1', G[0], 5); put('p3.G2', G[1], 5); put('p3.cl', cl, 4); put('p3.cm', cm, 4); put('p3.ex', -PI * 0.02, 4); }
  put('p4.cp', 1 - 1.6 ** 2, 2); put('p4.q', 0.5 * 1.225 * 1600, 0); put('p4.p', -1.56 * 980, 0);
  put('p5.gb', 5e4 ** 2 * 8 / 1e9, 0); put('p5.r', 8, 0); put('p6.o', log2(0.0116 / 0.0030), 2); put('p6.e', 0.0030 / 16, 5);
  put('p7.a', 1 + 1 / (16 * 0.25), 3); put('p7.b', 1 + 1 / 16, 4); put('p8.g', 0.16 - 0.10, 2); put('p8.w', 0.35 + 0.10, 2); put('p8.cl', 0.9, 2);
  return v;
};
