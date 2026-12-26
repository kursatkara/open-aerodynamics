/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/elementary-flows.js compares them with independent calculations. */
module.exports = ({ FIG, PF }) => {
  const { f, elementary: { plane } } = FIG, { PI, sqrt, asin, cos } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const p = -1.25 * 551.25; put('e1.cp', -1.25, 2); put('e1.p', p, 0); put('e1.r', -100 * p / 101325, 1); }
  let lo = 1, at = 0; for (let t = 1.5; t < 2.4; t += 1e-4) { const c = plane(t)[2]; if (c < lo) { lo = c; at = t; } }
  put('h.cp', lo, 3); put('h.beta', at * 180 / PI, 0); put('h.one', 1 - lo, 3); put('e2.L', 12, 1); put('e2.b', 300 / (2 * PI), 1); put('e2.V', 40 * sqrt(1 - lo), 1);
  { const B = PF.body(30, 6, 1), h = B.half; put('e3.m', 6 / (60 * PI), 4); put('e3.l', B.tail - B.nose, 3); put('e3.h', 2 * h, 3); put('e3.u', B.vel(0.5, h)[0], 1); put('e3.cp', B.cp(0.5, h), 3); }
  { const V = 100 / 3.6, q = 0.6 * V * V, c = -420 / q; put('p1.Vi', V, 2); put('p1.q', q, 0); put('p1.cp', c, 3); put('p1.one', 1 - c, 3); put('p1.V', V * sqrt(1 - c), 1); }
  put('p2.L', 2.4, 1); put('p2.b', 0.6 / PI, 3); put('p3.r', 3 / PI, 3); put('p3.cp', -3, 0); put('p4.V', 8 / PI, 2); put('p4.F', 1.225 * 160 / PI, 1);
  { const t = 2 * asin(sqrt(1 / 3)); put('p5.b', 1, 1); put('p5.t', t * 180 / PI, 1); put('p5.x', cos(t) * sqrt(3), 2); } put('p6.c', sqrt(1000), 1); put('p6.s', 10, 0);
  return v;
};
