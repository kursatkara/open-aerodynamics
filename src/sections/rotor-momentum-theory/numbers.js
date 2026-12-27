/* Every number quoted in this section, written as {{v:name}}. tools/numbers/rotor-momentum-theory.js checks them by another route. */
module.exports = ({ FIG, ROTOR: R }) => {
  const { f, rot: { CRAFT, calc, DRONE, speeds, stay, kap, DIST } } = FIG, { PI, sqrt, asin } = Math, G = 9.81, RHO = 1.225, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  CRAFT.forEach((c, i) => { const q = calc(c); put('A' + i, q.A, i ? 1 : 3); put('D' + i, q.DL, 0); put('v' + i, q.v, 1); put('w' + i, 2 * q.v, 1); put('P' + i, i ? q.P / 1000 : q.P, 0); put('m' + i, q.pm, 0); });
  { const T = 1.5 * G / 4, A = PI * 0.12 ** 2, id = T * R.hover(T, A), n = 100, D = 0.24, om = 2 * PI * n, P = 38; put('e2.T', T, 2); put('e2.i', id, 1); put('e2.fm', id / P, 2); put('e2.vt', om * 0.12, 1); put('e2.CT', T / (RHO * A * (om * 0.12) ** 2), 4); put('e2.CP', P / (RHO * A * (om * 0.12) ** 3), 5); put('e2.pt', T / (RHO * n * n * D ** 4), 3); put('e2.pp', P / (RHO * n ** 3 * D ** 5), 3); put('c', PI ** 3 / 4, 2); put('cp', PI ** 4 / 4, 2); }
  { const o = m => m * 200 * 3600 * 0.7 / (((1 + m) * G) ** 1.5 / sqrt(2 * RHO * 4 * PI * 0.12 ** 2) / 0.6) / 60; put('b.5', o(0.5), 0); put('b1', o(1), 0); put('b2', o(2), 0); put('b1r', 100 * stay(1) / stay(2), 0); put('b.5r', 100 * stay(0.5) / stay(2), 0); }
  { const vh = R.hover(1.5 * G, 4 * PI * 0.0144); put('vh', vh, 2); put('e4.x', 5 / vh, 3); put('e4.v', R.climb(5 / vh) * vh, 2); put('e4.P', 1.5 * G * (5 + R.climb(5 / vh) * vh), 0); put('e4.h', 1.5 * G * vh, 0); put('e4.r', (5 + R.climb(5 / vh) * vh) / vh, 2); put('vrs', R.VRS.from * vh, 1); put('vrs2', R.VRS.to * vh, 1); put('vr0', R.VRS.first, 1); put('vr1', R.VRS.from, 2); put('vr2', R.VRS.to, 1); }
  { const S = speeds(DRONE), q = R.level(DRONE, 12); put('f.h', S.hover.P, 0); put('f.e', S.end.P, 0); put('f.ev', S.end.V, 0); put('f.fv', S.far.V, 0); put('f.fp', S.far.P, 0); put('e5.al', q.al * 180 / PI, 1); put('e5.v', q.v, 2); put('e5.f', q.vh ** 2 / 12, 2); put('e5.i', q.ind, 0); put('e5.0', q.prof, 0); put('e5.p', q.par, 0); put('e5.P', q.P, 0); put('save', 100 * (1 - S.end.P / S.hover.P), 0); }
  put('k1', kap(DIST[1][1]), 2); put('k2', kap(DIST[2][1]), 2);
  put('t0', 2 / 3 / PI * 0.12 / calc(CRAFT[0]).v * 1000, 1); put('t2', 2 / 3 / PI * 7.5 / calc(CRAFT[2]).v, 2);
  // problems
  { const T = 900 * G, A = 8 * PI * 0.8 ** 2, vh = R.hover(T, A); put('p1.D', T / A, 0); put('p1.v', vh, 2); put('p1.w', 2 * vh, 1); put('p1.k', 2 * vh * 3.6, 0); }
  { const T = 20, A = PI * 0.19 ** 2, vh = R.hover(T, A); put('p2.v', vh, 2); put('p2.i', T * vh, 0); put('p2.P', T * vh / 0.65, 0); put('p2.r', T / (T * vh / 0.65) * 1000 / G, 1); }
  { const E = 0.8 * 220 * 3600 * 0.75, P = (2 * G) ** 1.5 / sqrt(2 * RHO * 4 * PI * 0.15 ** 2) / 0.6; put('p3.P', P, 0); put('p3.t', E / P / 60, 1); put('p3.E', E / 1000, 0); }
  { const x = 8 / 10; put('p4.v', R.climb(x) * 10, 2); put('p4.r', x + R.climb(x), 3); }
  { put('p5.v', 81 / 20, 2); put('p5.P', 30 * 81 / 20 * 1.2, 0); put('p5.h', 30 * 9 * 1.2, 0); }
  { put('p6.t', 2 / 3 / PI * 1.5 / 14, 4); put('p6.v', 14 * sqrt(1.21), 1); }
  return v;
};
