/* Every number quoted in this section, written as {{v:name}}. tools/numbers/unsteady-airfoils.js checks them by another route. */
module.exports = ({ FIG, UN }) => {
  const { f, unst: { motion, ramp } } = FIG, { PI, hypot, atan2, cos, sin, exp } = Math, RD = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, C = UN.theodorsen, size = z => hypot(...z), lag = z => -atan2(z[1], z[0]) / RD;
  // example 1: rotor blade
  { const om = 27, V = 27 * 6, k = om * 0.25 / V; put('e1.V', V, 0); put('e1.k', k, 3); put('e1.w', PI / k, 0); }
  // example 2: a wing that sinks and pitches
  { put('e2.q', 0.05 / RD, 2); put('e2.h', 1 / 20 / RD, 2); put('e2.r', 20 * RD * 0.15 / 20 / RD, 2); put('e2.a', 4 + 1 / 20 / RD + 20 * 0.15 / 20, 2); put('e2.cl', 2 * PI * (4 + 1 / 20 / RD + 20 * 0.15 / 20) * RD, 3); put('e2.s', 2 * PI * 4 * RD, 3); }
  // example 3: when does the added mass of a plunging airfoil reach a tenth of the lift with circulation
  { let a = 0.01, b = 1; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (m / 2 / size(C(m)) < 0.1) a = m; else b = m; } put('e3.k', a, 2); put('e3.c', size(C(a)), 2); }
  // example 4: a pitching airfoil at k = 0.2
  { const k = 0.2, c = C(k), o = motion(k, 5, 0); put('e4.F', c[0], 3); put('e4.G', c[1], 3); put('e4.Q', 5 * hypot(1, k), 2); put('e4.Qp', atan2(k, 1) / RD, 1); put('e4.C', size(c), 3); put('e4.L', lag(c), 1); put('e4.circ', size(o.circ), 3); put('e4.cp', atan2(o.circ[1], o.circ[0]) / RD, 1); put('e4.am', size(o.am), 3); put('e4.cl', size(o.cl), 3); put('e4.p', atan2(o.cl[1], o.cl[0]) / RD, 1); put('e4.s', 2 * PI * 5 * RD, 3); put('e4.re', o.cl[0], 3); put('e4.im', o.cl[1], 3); put('e4.cr', o.circ[0], 3); put('e4.ci', o.circ[1], 3); put('e4.ar', o.am[0], 4); put('e4.ai', o.am[1], 3); }
  [0.01, 0.05, 0.1, 0.2, 0.5, 1].forEach(k => { put('c' + k, size(C(k)), 3); put('l' + k, lag(C(k)), 1); });
  { let K = 0, L = 0; for (let k = 0.05; k < 1; k += 0.001) if (lag(C(k)) > L) { L = lag(C(k)); K = k; } put('lm.k', K, 1); put('lm.l', L, 1); }
  { const R = ramp(4), at = s => R.total[Math.round(s / 0.05)]; put('r.4', 100 * at(4.1), 0); put('r.20', 100 * at(20), 0); }
  // thrust
  { const k = 0.3, c = C(k), h = 0.5; put('t.F', c[0], 3); put('t.C2', size(c) ** 2, 3); put('t.ct', PI * (k * h) ** 2 * size(c) ** 2, 4); put('t.eta', size(c) ** 2 / c[0], 2); put('t.a', Math.atan(k * h) / RD, 1); }
  // practice
  { put('p1.k', 2 * PI * 3 * 0.05 / 8, 3); put('p1.w', 8 / 3 / 0.1, 0); }
  { const q = 3 + 2 / 40 / RD - 10 * 0.5 / 40; put('p2.q', 10 * 0.5 / 40, 3); put('p2.a', q, 2); put('p2.cl', 2 * PI * q * RD, 3); put('p2.h', 2 / 40 / RD, 2); }
  { put('p3.a', PI * 1000 * 0.05 ** 2 * 6, 1); put('p3.m', PI * 1000 * 0.05 ** 2, 2); }
  { const k = 0.1, c = C(k), Q = 0.1 * 0.4; put('p4.Q', Q, 3); put('p4.C', size(c), 3); put('p4.cl', 2 * PI * Q * size(c), 3); put('p4.l', lag(c), 1); }
  { const s = 6, P = UN.wagner(s); put('p5.p', P, 3); put('p5.one', 2 * PI * (2 * UN.wagner(10) + 3 * UN.wagner(4)) * RD, 3); put('p5.a', UN.wagner(10), 3); put('p5.b', UN.wagner(4), 3); put('p5.inf', 2 * PI * 5 * RD, 3); }
  { const k = 0.5, c = C(k); put('p6.F', c[0], 3); put('p6.G', c[1], 3); put('p6.C2', size(c) ** 2, 3); put('p6.ct', PI * (k * 0.4) ** 2 * size(c) ** 2, 4); put('p6.eta', size(c) ** 2 / c[0], 3); }
  return v;
};
