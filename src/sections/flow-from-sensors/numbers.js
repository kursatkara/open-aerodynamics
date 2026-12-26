/* Every number quoted in this section, written as {{v:name}}. tools/numbers/flow-from-sensors.js checks them by another route. */
module.exports = ({ FIG, WAKE, SENS }) => {
  const { f, few } = FIG, { sqrt, PI, sin, hypot, atan2 } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const R = few.rebuild(few.best(8, 6), 6, 0.02, 3); put('i.e', 100 * R.error, 0); put('i.n', 2 * WAKE.n, 0); }
  { const inv = (a, b, c, d) => sqrt(a * a + b * b + c * c + d * d) / Math.abs(a * d - b * c); put('e1.ab', inv(0.5, 0.5, 0.5, -0.5), 1); put('e1.ac', inv(0.5, 0.5, 0.5, 0.4), 1); put('p2.n', inv(0.6, 0.2, 0.3, -0.4), 3); put('p2.e', 0.02 * inv(0.6, 0.2, 0.3, -0.4), 4); }
  { const T = few.tests(); put('r.best', 100 * T.best, 0); put('r.med', T.median, 1); put('r.bad', 100 * T.bad, 0); put('r.better', T.better, 0); }
  { const c = SENS.modes, ph = i => atan2(c[1][SENS.place([i, 16])], c[0][SENS.place([i, 16])]); let s = 0; for (let i = 32; i < 56; i++) { let d = ph(i + 1) - ph(i); d -= 2 * PI * Math.round(d / 2 / PI); s += d; } put('L', 2 * PI * 3 / Math.abs(s), 1); const P = SENS.pivots(2, 2); put('d2', hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) * WAKE.h, 1); }
  { const T = few.tap(); T.good.I.forEach((i, k) => { put('t.x' + (k + 1), T.W.x[i], 3); }); put('t.g', T.good.amp, 2); put('t.b', 100 * Math.round(T.bad.amp / 100), 0); }
  { const E = few.eight(); put('g.6', 100 * E[5].ls, 0); put('g.8', 100 * E[7].ls, 0); put('g.p', 100 * E[11].pr, 0); }
  { const W = few.watch(); put('k.i', 100 * W.inst, 0); put('k.l', 100 * W.late, 0); put('k.t', 100 * W.trust, 0); }
  put('p1.a', 0.16 / 0.3, 3); put('p1.b', 0.9, 2); put('p3.a', 1 / sin(PI / 5), 3); put('p4.a', 0.7 / 8 * 180 / PI, 2); put('p4.c', 2 * PI * 0.7 / 8, 2); put('p4.e', 0.02 * sqrt(2) / 8 * 180 / PI, 2); put('p5.k', 1.5 / 1.75, 3); put('p5.v', 3 / 1.75, 3); put('p6.k', 0.02 / 0.03, 3); put('p6.c', 0.02 * 0.01 / 0.03, 5);
  return v;
};
