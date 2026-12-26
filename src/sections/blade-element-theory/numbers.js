/* Every number quoted in this section, written as {{v:name}}. tools/numbers/blade-element-theory.js checks them by another route. */
module.exports = ({ FIG, ROTOR: R }) => {
  const { f, bet: { SA, TW, closed, match, cpi, ct, FF, DATA, ctr, fm } } = FIG, { PI, sqrt, exp, atan } = Math, RD = PI / 180, G = 9.81, RHO = 1.225, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const r = 5.6, vi = 10.6, Om = 28; put('e1.u', Om * r, 1); put('e1.p', atan(vi / Om / r) / RD, 1); put('e1.a', 9 - atan(vi / Om / r) / RD, 1); }
  { const A = PI * 56.25, T = 5000 * G, vt = 210, s = 4 * 0.45 / PI / 7.5, C = T / RHO / A / vt ** 2, l = sqrt(C / 2), a = 5.7; put('e2.s', s, 4); put('e2.CT', C, 5); put('e2.l', l, 4); put('e2.t', 3 * (2 * C / s / a + l / 2) / RD, 1); put('e2.cl', 6 * C / s, 2); put('e2.b', C / s, 3);
    const fast = RHO * A * vt * s * a / 4, slow = RHO * A * vt * 2 * s * a * l / (16 * l + s * a); put('g.f', fast / 1000, 1); put('g.s', slow / 1000, 1); put('g.fp', 100 * fast / T, 0); put('g.sp', 100 * slow / T, 0); put('g.r', slow / fast, 2); put('g.tau', 2 / 3 / PI * 7.5 / (l * vt), 2); put('g.b', 1 + s * a / 16 / l, 2); put('g.tf', 2 / 3 / PI * 7.5 / (l * vt) / (1 + s * a / 16 / l), 2); }
  TW.forEach(([, g], i) => { const t = match(g), l = closed(g(t)); put('k' + i, cpi(l) / (ct(l) ** 1.5 / Math.SQRT2), 2); put('t' + i, t / RD, 1); });
  put('F2', FF(2, 0.055, 0.95), 2); put('F4', FF(4, 0.055, 0.95), 2);
  DATA.forEach(([t, m]) => { put('c' + t, ctr(t), 4); put('n' + t, ctr(t, false), 4); put('m' + t, m, 4); put('r' + t, 100 * (ctr(t) / m - 1), 0); });
  put('fm1', fm(0.08, 0.1, 0.008), 2); put('fm2', fm(0.08, 0.1, 0.012), 2); put('fm3', fm(0.08, 0.1, 0.03), 2);
  { put('d.r', 1.1 ** 2, 2); put('d.p', 1.1 ** 3, 2); put('d.o', sqrt(1.5), 3); put('d.q', 1.5 ** 1.5, 2); }
  { const c = 343, vt = 210, V = 70; put('f.mu', V / vt, 2); put('f.a', (vt + V) / c, 2); put('f.r', (vt - V) / c, 2); put('f.q', ((vt + V) / (vt - V)) ** 2, 1); put('f.rr', V / vt * 7.5, 1); }
  // problems
  { const Om = 6000 * 2 * PI / 60; put('p1.u', Om * 0.09, 1); put('p1.p', atan(5.8 / Om / 0.09) / RD, 2); put('p1.a', 11 - atan(5.8 / Om / 0.09) / RD, 2); }
  { const s = 0.08, a = 5.7, C = 0.0064, l = sqrt(C / 2); put('p2.l', l, 4); put('p2.t', 3 * (2 * C / s / a + l / 2) / RD, 2); put('p2.c', 6 * C / s, 2); }
  { const x = 0.9, l = 0.06, q = 1 * (1 - x) / (x * Math.sin(atan(l / x))); put('p3.q', q, 3); put('p3.F', 2 / PI * Math.acos(exp(-q)), 3); put('p3.q3', 1.5 * q, 3); put('p3.F3', 2 / PI * Math.acos(exp(-1.5 * q)), 3); }
  { const i = 0.007 ** 1.5 / Math.SQRT2, P = 1.15 * i + 0.09 * 0.012 / 8; put('p4.i', i * 1e4, 2); put('p4.P', P * 1e4, 2); put('p4.fm', i / P, 3); }
  { put('p5.n', 5400 * sqrt(2.1 / 1.5), 0); put('p5.P', 140 * (2.1 / 1.5) ** 1.5, 0); }
  { const l = 0.05, sa = 0.09 * 5.7, F = RHO * PI * 9 * 200; put('p6.f', F * sa / 4, 0); put('p6.s', F * 2 * sa * l / (16 * l + sa), 0); }
  return v;
};
