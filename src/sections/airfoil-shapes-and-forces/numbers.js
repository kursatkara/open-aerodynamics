/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/airfoil-shapes-and-forces.js compares them with independent calculations. */
module.exports = ({ AF, FIG }) => {
  const { f, forces: { FORCE } } = FIG, { PI, sin, cos, atan, sqrt, exp } = Math, D = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const F = AF.naca(0.02, 0.4, 0.12), X = 0.3, u = F.side(X, 1), l = F.side(X, -1), th = atan(F.slope(X));                              // example 1: NACA 2412 at x/c = 0.3
    put('e1.zc', F.zc(X), 5); put('e1.yt', F.half(X), 5); put('e1.sl', F.slope(X), 4); put('e1.th', th / D, 2); put('e1.xu', u[0], 4); put('e1.zu', u[1], 4); put('e1.xl', l[0], 4); put('e1.zl', l[1], 4); put('e1.r%', 100 * F.nose, 2); put('e1.simple', F.zc(X) + F.half(X), 4); put('e1.te%', 100 * 2 * 5 * 0.12 * (0.2969 - 0.126 - 0.3516 + 0.2843 - 0.1015), 2); }
  { const cn = 1.4 / 2, mle = -1.4 / 6, ca = -0.04, a = 4 * D;                                                                              // example 2: a load that falls linearly
    put('e2.cn', cn, 3); put('e2.mle', mle, 4); put('e2.xcp', -mle / cn, 3); put('e2.cl', cn * cos(a) - ca * sin(a), 3); put('e2.cd', cn * sin(a) + ca * cos(a), 4); put('e2.n', cn * sin(a), 4); put('e2.a', -ca * cos(a), 4); put('e2.cd0', cn * sin(a), 3); }
  { const s = (-0.01 + 0.04) / 0.6; put('e3.s', s, 3); put('e3.xac', 0.3 - s, 3); put('e3.cm', -0.04 - 0.2 * s, 3); put('e3.x1', 0.25 + 0.05 / 0.2, 3); put('e3.x2', 0.25 + 0.05 / 0.8, 3); }
  { const q = 0.5 * 1.225 * 3600, W = 10000, S = 16, ql = 0.5 * 1.225 * 28 ** 2; put('e4.q', q, 0); put('e4.cl', W / q / S, 3); put('e4.Re', 60 * 1.5 / 1.46e-5 / 1e6, 1); put('e4.ql', ql, 0); put('e4.cll', W / ql / S, 2); put('e4.Rel', 28 * 1.5 / 1.46e-5 / 1e6, 1); }
  { const s = FORCE.reduce((a, b) => (b[1] > a[1] ? b : a)), n = FORCE[FORCE.indexOf(s) + 1], m = FORCE.reduce((a, b) => (b[1] / b[2] > a[1] / a[2] ? b : a)); put('d.max', s[1], 2); put('d.amax', s[0], 1); put('d.after', n[1], 2); put('d.cd0', FORCE[2][2], 4); put('d.cd1', n[2], 3); put('d.ld', m[1] / m[2], 0); put('d.lda', m[0], 0); }
  { const d = 0.1, b = 0.05, th = b * sqrt(PI) * (d - d * d / sqrt(2)); put('g.th', th, 5); put('g.cd', 2 * th, 4); put('g.lin', 2 * b * sqrt(PI) * d, 4); }
  // practice
  { put('p1.zc', 0.03, 3); put('p1.th', atan(0.1) / D, 2); }
  { const cn = 0.75 + 0.5 / 3, m = -(1.5 / 6 + 0.5 / 12); put('p2.cn', cn, 4); put('p2.m', m, 4); put('p2.xcp', -m / cn, 3); }
  { const a = 6 * D; put('p3.L', 1200 * cos(a) + 60 * sin(a), 0); put('p3.D', 1200 * sin(a) - 60 * cos(a), 1); put('p3.n', 1200 * sin(a), 1); put('p3.a', 60 * cos(a), 1); }
  { put('p4.m', -0.08 - 0.9 / 4, 3); put('p4.x', 0.25 + 0.08 / 0.9, 3); put('p5.s', 0.144 / 0.6, 2); put('p5.x', 0.5 - 0.24, 2); put('p5.m', 0.04 - 0.3 * 0.24, 3); }
  { put('p6.V', 150, 0); put('p6.M', 150 / 340, 2); put('p6.Mf', 30 / 340, 2); }
  { put('p7.th', 0.17 * 0.03, 4); put('p7.cd', 0.34 * 0.03, 4); put('p8.s%', 200 / PI * atan(3), 1); put('p8.r', Math.tan(0.95 * PI / 2), 1); }
  { const q = 0.5 * 1.225 * 900; put('p9.q', q, 1); put('p9.S', 12000 / q / 1.5, 1); put('p9.cl', 1.5 * (30 / 65) ** 2, 3); put('p9.a', 12000 / q / 14.4, 3); put('p9.b', 12000 / q / 14.6, 3); put('p9.c', 12000 / q / 16, 2); }
  // the questions: the share of the two sides in the normal force, and the lowest pressure for two thicknesses
  { const at = (t, a) => AF.panels(AF.naca(0.02, 0.4, t).outline(200)).at(a * D).mid, l = at(0.12, 4), up = l.filter(q => q.up).reduce((s, q) => s - q.cp * q.s * Math.abs(q.c), 0), low = l.filter(q => !q.up).reduce((s, q) => s + q.cp * q.s * Math.abs(q.c), 0), least = t => Math.min(...at(t, 10).map(q => q.cp));
    put('q.up', 100 * up / (up + low), 0); put('q.low', 100 * low / (up + low), 0); put('q.t6', least(0.06), 0); put('q.t18', least(0.18), 1); }
  return v;
};
