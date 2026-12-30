/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/circulation-and-kutta-condition.js compares them with independent calculations. */
module.exports = ({ AF, PF, FIG }) => {
  const { f, kutta: { wagner, when } } = FIG, { PI, sin, cos, tan, asin, hypot } = Math, D = PI / 180, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const G = 0.8 * 60 * 1.5 / 2; put('e1.G', G, 1); put('e1.L', 1.225 * 60 * G, 0); put('e1.du', G / 1.5, 0); put('e1.du%', 100 * G / 1.5 / 60, 0); }                                // example 1
  { const R = 0.3, V = 15, G = 9, s = G / (4 * PI * V * R); put('e2.s', s, 4); put('e2.th', asin(s) / D, 2); put('e2.L', 1.225 * V * G, 1); put('e2.cl', G / (V * R), 2); put('e2.cp', 1 - (2 + G / (2 * PI * R * V)) ** 2, 2); put('e2.cpb', 1 - (2 - G / (2 * PI * R * V)) ** 2, 2); put('e2.rpm', G / (2 * PI * R * R) * 60 / (2 * PI), 0); }      // example 2: cylinder
  const jk = (e, h, al) => { const J = AF.joukowski(e, h, al * D, 1, PF.cylinder); return J; };
  { const J = jk(0.1, 0, 5), c = 2 + 1.2 + 1 / 1.2; put('e3.a', 1.1, 1); put('e3.c', c, 3); put('e3.G', 4 * PI * 1.1 * sin(5 * D), 3); put('e3.cl', J.cl, 3); put('e3.flat', 2 * PI * sin(5 * D), 3); put('e3.gain%', 100 * (4.4 / c - 1), 0); put('e3.te', J.edge, 3); }
  { const J = jk(0.1, 0.1, 5); put('e3.a2', J.a, 4); put('e3.b', J.beta / D, 2); put('e3.cl2', J.cl, 2); }
  { const cl = 0.55, d = 5; put('e4.G', cl * 10 * 0.3 / 2, 3); put('e4.da', cl / (4 * PI * d) / D, 2); put('e4.w', cl * 10 * 0.3 / 2 / (2 * PI * d * 0.3), 3); }
  { put('w.1%', 100 * wagner(2), 0); put('w.10%', 100 * wagner(20), 0); const s = when(0.9); put('w.90', s / 2, 1); put('w.t', s * 1.5 / (2 * 50), 2); }
  // practice
  { const G = 1800 / 1.225 / 40; put('p1.G', G, 2); put('p1.cl', 2 * G / 40 / 1.2, 3); put('p3.c', 3.08 + 1 / 1.08 + 0.08 - 0.08, 4); }
  { const c = 2 + 1.16 + 1 / 1.16; put('p3.c', c, 4); put('p3.G', 4 * PI * 1.08 * sin(6 * D), 4); put('p3.cl', 8 * PI * 1.08 / c * sin(6 * D), 3); }
  { const G = 4 * PI * 10 * 0.5 * 0.5; put('p4.G', G, 1); put('p4.L', 1.225 * 10 * G, 0); put('p4.cl', G / 5, 2); }
  { put('p5.h', 1.1 * tan(4 * D), 4); put('p5.a', 1.1 / cos(4 * D), 4); put('p5.G', 4 * PI * 1.1 / cos(4 * D) * sin(7 * D), 3); }
  { put('p6.G', 0.6 * 70 * 2 / 2, 0); put('p6.w', 42 / (2 * PI * 10), 3); put('p7.r', -0.5 * 2500 * (0.98 ** 2 - 0.9 ** 2), 0); put('p7.d', -0.005 * 0.5 * 2500 * (0.98 ** 2 - 0.9 ** 2), 2); put('p7.G', 0.5 * 50 / 2, 1); put('p7.d%', 100 * 0.94 / 12.5, 0); }
  { put('p8.f', wagner(6), 3); put('p8.n', when(0.95) / 2, 1); }
  { const G = 1500 / 12.25, R = G / (40 * PI); put('p9.G', G, 1); put('p9.R', R, 3); put('p9.rpm', 20 / R * 30 / PI, 0); put('p9.c', G / 6, 1); put('p9.k', R / 0.97, 4); put('q.b', -Math.atan(0.05 / 1.1) * 180 / PI, 1); }
  return v;
};
