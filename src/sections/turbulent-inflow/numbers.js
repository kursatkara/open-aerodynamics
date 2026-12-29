/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/turbulent-inflow.js compares them with independent calculations. */
module.exports = ({ FIG, INLES, SIMERR }) => {
  const { f } = FIG, { sqrt, exp, log, PI, SQRT2 } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, at = (r, x) => { const i = INLES.x.findIndex(q => q > x), t = (x - INLES.x[i - 1]) / (INLES.x[i] - INLES.x[i - 1]), u = INLES[r].uu[1]; return u[i - 1] + t * (u[i] - u[i - 1]); };
  put('l.km', 9, 0); [['s0', 's0'], ['s1', 's1'], ['s2', 's2'], ['s3', 's3'], ['s4', 's3a']].forEach(([k, r]) => { put(`r.${k}a`, at(r, 5), 2); put(`r.${k}b`, at(r, 14), 2); }); v['r.lost'] = f(100 * (1 - at('s2', 1)), 0) + '%';
  put('e1.t', 250, 0); put('e1.f', 0.004, 3); { const a = sqrt(1.2 - 0.25); put('e2.a', a, 3); put('e2.u', 3, 1); put('e2.w', -0.75 + 0.4 * a, 2); }
  { const k = 3 * (SQRT2 - 1) / 0.15; put('e3.a', 5 * k, 0); put('e3.b', 100 * k, 0); } { const h = 1.39 * 1.2 / 1.125; put('e4.h', h, 2); put('e4.s', h / 2, 2); put('e4.x', 6 * h, 1); put('e4.k', 500 / 1.2, 0); put('e4.m', 24, 0); }
  { const g = q => 1 / sqrt(1 + (2 * PI * q * 0.25) ** 2); put('e5.a', g(1), 2); put('e5.l', 8, 0); put('e5.b', g(2), 2); put('e5.c', g(20), 2); } { const t = 5 * log(120) / log(20); put('e6.t', t, 2); put('e6.b', t * log(40) / log(1200), 1); put('e6.a', 5 * log(4) / log(20), 1); }
  put('p1.a', 1.5, 1); put('p1.b', -0.4, 1); put('p1.c', sqrt(0.65), 3); put('p2.t', 400, 0); put('p2.g', 2.88, 2); put('p3.x', 3 * (SQRT2 - 1) * 60 / 0.16, 0); put('p3.r', 100 / (1 + 0.16 * 1000 / 180) ** 2, 0); put('p4.c', exp(-PI * 0.1 / 16), 4); put('p4.t', 16 / PI, 1); { const h = 1.39 * 0.9 / 1.08; put('p5.h', h, 2); put('p5.x', 6 * h, 1); } { const q = sqrt(3) / (2 * PI * 0.2); put('p6.f', q, 2); put('p6.l', 10 / q, 1); }
  put('r.e', Math.max(...SIMERR.s0.s, ...SIMERR.s3.s), 2);
  return v;
};
