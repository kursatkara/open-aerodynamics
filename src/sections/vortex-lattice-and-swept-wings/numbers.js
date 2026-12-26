/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/vortex-lattice-and-swept-wings.js compares them with independent calculations. */
module.exports = ({ FIG, WG }) => {
  const { f, lattice: { one, kue, half } } = FIG, { PI, sqrt, cos, tan, acos, atan } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const b = WG.swept({ AR: 5, nx: 4, ny: 14 }).slope; put('e1.a', one(5), 3); put('e1.b', b, 3); put('e1.p', 100 * (one(5) / b - 1), 0); } put('c.a', WG.swept({ AR: 6, nx: 1, ny: 4 }).slope, 3); put('c.b', WG.swept({ AR: 6, nx: 4, ny: 8 }).slope, 3); put('c.c', WG.swept({ AR: 6, nx: 8, ny: 32 }).slope, 3);
  { const h = half(9, 0.3, 28 / D), w = WG.swept({ AR: 9, taper: 0.3, sweep: 28 / D, nx: 4, ny: 14 }); put('e2.h', h * D, 1); put('e2.a', kue(9, h), 3); put('e2.b', w.slope, 3); put('e2.c', WG.swept({ AR: 9, taper: 0.3, nx: 4, ny: 14 }).slope, 3); put('t.d', 100 * (w.xac - w.xq) / w.mac, 0);
    const i = kue(5.4, atan(tan(h) / 0.6)); put('e4.h', atan(tan(h) / 0.6) * D, 1); put('e4.i', i, 3); put('e4.a', i / 0.6, 2); put('e4.p', 100 * (i / 0.6 / kue(9, h) - 1), 0); }
  put('e3.m', 0.82 * cos(PI / 6), 3); put('e3.L', acos(0.68 / 0.82) * D, 1); put('e5.m', 72, 0); put('e5.o', 1.8, 1); put('e5.t', 0.36, 2);
  put('p1.a', one(4), 3); put('p1.C', one(4) * 5 / D, 3); put('p2.V', 245 * cos(33 / D), 1); put('p2.M', 0.82 * cos(33 / D), 3); put('p3.a', 2 * PI * cos(40 / D) / D, 4); put('p3.p', 100 * (1 - cos(40 / D)), 1);
  put('p4.c', 4 * 1.56 / 1.4, 2); put('p4.y', 9 / 1.4, 2); put('p4.x', 9 / 1.4 * tan(25 / D), 2); { const b = sqrt(0.51); put('p5.a', kue(8), 3); put('p5.b', b, 3); put('p5.R', 8 * b, 3); put('p5.c', kue(8, 0, b), 3); } put('p6.t', 0.015 * 216, 2); put('p6.m', 288, 0);
  return v;
};
