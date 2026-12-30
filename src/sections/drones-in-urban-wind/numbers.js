/* Every number quoted in this section, written as {{v:name}}. tools/numbers/drones-in-urban-wind.js checks them by another route. */
module.exports = ({ FIG, DRONE: D }) => {
  const { f, dr: { CRAFT, trip, QUAD, stay, rms, RT } } = FIG, { PI, sqrt, asin, cos, tan, atan, exp, hypot, max, log } = Math, RD = PI / 180, G = 9.81, RHO = 1.225, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  const below = z => { let s = 0; for (let i = 0; i < 4000; i++) { const x = z - 10 * (i + 0.5) / 4000; s += exp(-x * x / 2) * 10 / 4000; } return s / sqrt(2 * PI); };      // share of a normal distribution below z
  { const b = asin(6 / 15); put('t.b', b / RD, 1); put('t.v', 15 * cos(b), 1); put('t.8', trip(0.8), 1); put('t.5', trip(0.5), 2); put('t.o', 2000 / 15 * trip(10 / 15) / 60, 1); put('t.0', 2000 / 15 / 60, 1); }
  CRAFT.forEach(([, q, V], i) => { put('n' + i, D.sharp(V, q), i > 2 ? 3 : 2); put('h' + i, D.heave(V, q), 2); });
  { const A = 4 * PI * 0.0144, k = RHO * A * 75 * 0.1 * 5.7 / 4; put('r.k', k, 1); put('r.n', k / 1.5 / G, 2); }
  { const a = D.rmsLoad(15, 5, 1.5, 20), b = D.rmsLoad(45, 60, 1.5, 20); put('s.t', 20 / 15, 2); put('s.0', a, 2); put('s.3', 3 * a, 1); put('s.2', b, 2); put('s.r', D.sharp(15, 5) / D.sharp(45, 60), 1); put('s.rr', a / b, 1); put('s.min', 1 - 3 * a, 1); put('s.two', 200 * below(-3), 2); put('s.one', 100 * below(-3), 3); put('s.zero', 100 * below(-1 / a), 2); }
  { const { m, f: F, wc } = QUAD, c = 0.5 * RHO * F / m; put('w.m', D.most(m, F, 35 * RD), 0); put('w.t', atan(c * 64 / G) / RD, 1); put('w.a', c * (144 - 64), 2); put('w.x', c * (144 - 64) / wc ** 2, 2); const r = stay(8, 0.3, 20); put('w.s', rms(r.map(p => p[1])), 2); put('w.y', rms(r.map(p => p[2])), 2); put('w.p', max(...r.map(p => hypot(p[1], p[2]))), 2); }
  { const q = D.route(RT.U, RT.Va, RT.D, RT.z0, RT.top); put('u.t', q.t, 0); put('u.z', q.zt, 0); put('u.g', RT.D / (RT.Va + RT.U(20)), 0); put('u.s', 100 * (1 - q.t * (RT.Va + RT.U(20)) / RT.D), 0); put('u.a', RT.D / (RT.Va - RT.U(20)), 0); put('u.h', RT.D / (RT.Va - RT.U(120)), 0); put('u.20', RT.U(20), 1); put('u.120', RT.U(120), 1); }
  [4, 5, 7].forEach(U => put('p' + U, 100 * D.above(12, U), U === 4 ? 2 : 1)); put('p7d', 365 * D.above(12, 7), 0); put('p5d', 365 * D.above(12, 5), 0);
  put('e3', exp(-4.5) * 100, 1); put('e4', exp(-8) * 1e4, 1); put('eh', sqrt(2 * log(2 * 3600)), 1);
  // problems
  { const b = asin(8 / 20); put('q1.b', b / RD, 1); put('q1.v', 20 * cos(b), 2); }
  { const n = 1.225 * 5 * 18 / (2 * 8 * G) * 3; put('q2.t', 16 / (1.225 * 5 * 18), 3); put('q2.n', n, 2); }
  { const x = 2 * 2.2 * G * tan(30 * RD) / (RHO * 0.045); put('q3.w', sqrt(x), 1); const a = 0.5 * RHO * 0.045 * (100 - 25) / 2.2; put('q3.a', a, 3); put('q3.x', a / 4, 2); }
  { const t = 2 * 10 / (1.225 * 5 * 20), T = 1.5; put('q4.t', t, 3); put('q4.s', 1.2 / G / t * sqrt(t / (t + T)), 3); }
  { put('q5.a', 100 * exp(-PI / 4 * (10 / 6) ** 2), 1); put('q5.b', 100 * exp(-PI / 4 * (10 / 7.5) ** 2), 1); put('q5.c', 7.5 / 1.25, 0); }
  { const c = 1 / 22; put('q6.c', Math.acos(c * 15 / (1 - c * 4)) / RD, 1); }
  return v;
};
