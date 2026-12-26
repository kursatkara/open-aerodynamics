/* Every number quoted in this section, written as {{v:name}}. tools/numbers/rotors-close-together.js checks them by another route. */
module.exports = ({ FIG, ROTOR: R }) => {
  const { f, duo: { pair, kover, overlap, sig, ge } } = FIG, { PI, sqrt } = Math, G = 9.81, RHO = 1.225, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, more = k => 100 * (k - 1), K = (1 + sqrt(17)) / 4;
  { const T = 8 * G / 8, A = PI * 0.04, vh = R.hover(T, A), P = 8 * T * vh; put('e1.T', T, 2); put('e1.v', vh, 2); put('e1.P', P, 0); put('e1.c', K * P, 0); put('e1.d', sqrt(2) * P, 0); put('e1.l', 100 * (1 - 1 / K), 0); }
  put('o1', kover(1), 2); put('m1', overlap(1), 2); put('z0', pair(0, [0, 0, -0.05]).k, 2); put('z3', pair(0, [0, 0, -3]).k, 2); put('s22', 100 * (1 - pair(0, [2.2, 0, 0]).k), 0);
  { const q = pair(3, [2.5, 0, 0]), h = pair(3, [2.5, 0, 0.5]), s = pair(3, [0, 2.2, 0]); put('c.v0', q.v0, 2); put('c.a', q.Pa, 2); put('c.b', q.Pb, 2); put('c.r', q.Pb / q.Pa, 1); put('c.k', more(q.k), 0); put('c.h', more(h.k), 0); put('c.s', -more(s.k), 0); }
  put('c8', pair(8, [2.5, 0, 0]).k, 2); put('c8h', pair(8, [2.5, 0, 0.5]).k, 2); put('c8s', pair(8, [0, 2.2, 0]).k, 2);
  put('g5', more(ge(0.5)), 0); put('g1', more(ge(1)), 0); put('g2', more(ge(2)), 1); { const t = 1 / ge(1); put('gp', 100 * (1 - t ** 1.5), 0); }
  { const vh = R.hover(2200 * G / 6, PI * 1.45 ** 2); put('w.v', vh, 1); put('w.w', 2 * vh, 0); put('w.k', 7.2 * vh, 0); put('w.m', 34.5 * 0.44704, 1); put('w.r', 2 * vh / (34.5 * 0.44704), 1); }
  { const d = 1.6 * 0.15 * 0.7 ** 2; put('d.d', 100 * d, 0); put('d.T', 100 * (1 / (1 - d) - 1), 0); put('d.P', 100 * ((1 - d) ** -1.5 - 1), 0); }
  put('sg0', sig(0, 0), 2); put('sg5', sig(0, 0.5), 2); put('sg1', sig(0, 1), 2); put('sgs', sig(2, 0), 2); put('sgs3', sig(3, 0), 3); put('sgsa', -1 / 18, 3);
  // problems
  { const T = 12 * G / 8, A = PI * 0.0625, vh = R.hover(T, A), P = 8 * T * vh; put('p1.v', vh, 2); put('p1.f', P, 0); put('p1.c', K * P, 0); }
  { put('p2.m', overlap(1.2), 3); put('p2.k', kover(1.2), 3); }
  { put('p3.r', ge(0.6), 3); put('p3.m', 1000 * ge(0.6), 0); }
  { const v1 = 20 / (2 * RHO * PI * 0.0625 * 20); put('p4.v', v1, 2); put('p4.a', 20 * v1, 1); put('p4.b', 60 * v1, 1); }
  { const d = 1.2 * 0.25 * 0.49; put('p5.d', d, 3); put('p5.P', 100 * ((1 - d) ** -1.5 - 1), 1); }
  { put('p6.s', -1 / 32, 4); put('p6.k', 1 - 1 / 32, 3); }
  return v;
};
