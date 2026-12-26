/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/complex-potential.js compares them with independent calculations. */
module.exports = ({ FIG }) => {
  const { f, conf } = FIG, { PI, sin, cos, sinh, sqrt } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('e1.a', 8 + 13 / (4 * PI), 2); put('e1.b', 5 / (4 * PI), 2); put('e1.v', -5 / (4 * PI), 2);
  { const V = 15 * 4 / (2 * PI * 3 * 5); put('e2.V', V, 2); put('e2.T', 2 * PI * 3 / V, 0); }
  put('e3.M', -PI / 2 * 1.225 * 1600 * (0.0225 - 0.0009) * sin(10 / D), 1);
  { const a = 6 / D, L = 0.6125 * 900 * 0.5 * 2 * PI * sin(a); put('e4.L', L, 0); put('e4.N', L * cos(a), 0); put('e4.S', L * sin(a), 1); put('e4.D', L * cos(a) * sin(a), 1); }
  put('e5.a', 100 * conf.share(0.5), 1); put('e5.b', 100 * conf.share(1.5), 1);
  put('p1.u', 12 - 1 / PI, 2); put('p1.v', -4 / PI, 2); put('p2.a', 5, 1); put('p2.b', 10 * 4 ** (1 / 3), 1); put('p3.V', 75, 0); put('p3.p', 0.6125 * (3600 - 5625), 0);
  put('p4.x', 2 / 3, 3); put('p4.V', 20 / (2 * PI * 1.5 * 1.25), 2);
  { const a = 4 / D, c = 2 * PI * sin(a), L = 0.6125 * 500 * c; put('p5.c', c, 4); put('p5.L', L, 1); put('p5.S', L * sin(a), 2); }
  { const s = conf.share(0.75); put('p6.s', sinh(0.75 * PI), 2); put('p6.a', 100 * s, 1); put('p6.f', s, 3); put('p6.L', 310 / s, 0); }
  return v;
};
