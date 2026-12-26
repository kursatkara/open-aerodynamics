/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/lifting-cylinder.js compares them with independent calculations. */
module.exports = ({ FIG, PF }) => {
  const { f } = FIG, { PI, sin, asin, sqrt } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('e1.q', 0.6125 * 625, 0); put('e1.s', -3 * 0.6125 * 625, 0);
  { const C = PF.cylinder(20, 0.25, 30), a = asin(C.g) * D; put('e2.s', -C.g, 3); put('e2.t', -a, 1); put('e2.t2', 180 + a, 1); put('e2.a', a, 1); put('e2.v', 30 / (0.5 * PI), 1); put('e2.V', 40 + 30 / (0.5 * PI), 1); put('e2.b', 40 - 30 / (0.5 * PI), 1); put('e2.cp', C.cp(PI / 2), 2); put('e2.cb', C.cp(-PI / 2), 2); put('e2.L', 1.225 * 600, 0); }
  { const G = 1100 / (1.225 * 55); put('e3.G', G, 1); put('e3.cl', 2 * G / 82.5, 3); put('e3.dV', G / 1.5, 1); put('e3.pc', 100 * G / 82.5, 0); }
  { const G = 54 * PI, L = 1.225 * 12 * G; put('e4.G', G, 1); put('e4.Lp', L, 0); put('e4.L', L * 20 / 1000, 1); put('e4.cl', 3 * PI, 2); put('e4.r', 0.4 * L * 20 / 1000, 1); put('e4.n', 6 / PI, 2); }
  put('e5.a', 2 * 9.807, 1);
  { const c = 1 - 4 * sin(50 / D) ** 2, q = 0.6125 * 1225; put('p1.cp', c, 3); put('p1.q', q, 0); put('p1.p', c * q, 0); }
  put('p2.t', asin(1 / PI) * D, 1); put('p2.V', 2 + 2 / PI, 3); put('p3.G', 62.4, 1); put('p3.L', 0.905 * 80 * 62.4, 0);
  { const w = 100 * PI, u = 0.04 * w, G = 0.35 * 2 * PI * 0.04 * u; put('p4.w', w, 1); put('p4.u', u, 2); put('p4.cl', 2 * PI * u / 10, 2); put('p4.G', G, 3); put('p4.L', 12.25 * G, 1); }
  put('p5.s', 62.5, 1); put('p5.r', sqrt(50), 2);
  { const m = PI / 6 * 0.027 * 1200, F = (m - 6) * 9.807; put('p6.m', m, 2); put('p6.F', F, 1); put('p6.h', m / 2, 2); put('p6.a', F / (6 + m / 2), 2); put('p6.b', F / 6, 1); }
  return v;
};
