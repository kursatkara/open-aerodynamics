/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/delta-wings-and-high-lift.js compares them with independent calculations. */
module.exports = ({ FIG }) => {
  const { f, delta: { delta, lift } } = FIG, { PI, sqrt, sin, cos, tan, acos, atan } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, flap = E => { const t = acos(1 - 2 * E); return 2 * (PI - t + sin(t)); };
  [0.5, 1, 1.5, 2].forEach((R, i) => { const k = delta(R), n = i + 1; put('t.s' + n, k.L * D, 1); put('t.p' + n, k.Kp, 2); put('t.v' + n, k.Kv, 2); put('t.a' + n, lift(R, 10 / D).C, 3); put('t.b' + n, lift(R, 20 / D).C, 3); });
  { const q = lift(2, 13 / D), V = C => sqrt(2 * 130e3 / (1.225 * 50 * C)); put('e1.p', q.p, 3); put('e1.v', q.v, 3); put('e1.C', q.C, 3); put('e1.V', V(q.C), 0); put('e1.W', V(q.p), 0); }
  { const V = C => sqrt(2 * 5000 / (1.225 * C)); put('e2.a', V(1.5), 1); put('e2.b', 1.23 * V(1.5), 0); put('e2.c', V(2.9), 1); put('e2.d', 1.23 * V(2.9), 0); put('e2.r', 1.5 / 2.9, 2); }
  put('f.p', 100 * flap(0.75) / (2 * PI), 0); put('e3.t', flap(0.75) * 15 / D, 2); put('e3.r', 0.7 * flap(0.75) * 15 / D, 2);
  { const q = lift(1, 15 / D); put('e4.s', PI / 2 * 15 / D, 3); put('e4.p', q.p, 3); put('e4.C', q.C, 3); put('e4.d', 100 * (PI / 2 / delta(1).Kp - 1), 0); }
  put('e5.w', 6 ** (13 / 7), 1);
  { const a = 25 / D, p = 1.29 * sin(a) * cos(a) ** 2, q = 3.12 * cos(a) * sin(a) ** 2; put('p1.p', p, 3); put('p1.v', q, 3); put('p1.C', p + q, 3); put('p1.s', 100 * q / (p + q), 0); }
  { const V = r => sqrt(2 * 65e3 / (r * 30 * 2.4)); put('p2.a', V(1.225), 1); put('p2.b', V(1.007), 1); } put('p3.t', acos(0.6), 4); put('p3.a', flap(0.8) * 20 / D, 3); put('p3.b', 0.6 * flap(0.8) * 20 / D, 3);
  { const V = 68 / 1.23; put('p4.V', V, 1); put('p4.C', 2 * 700e3 / (1.225 * V * V * 125), 2); { const C = 2 * 700e3 / (1.225 * V * V * 125), W = c => 68 * sqrt(C / c); put('p4.D', C, 3); put('p4.x', W(2.9), 1); put('p4.y', W(2.97), 1); put('p4.z', W(3.05), 1); } } { const C = PI / 2 * 0.6 * 5 / D; put('p5.C', C, 4); put('p5.D', C * 5 / D / 2, 5); } { const L = atan(4 / 1.5); put('p6.L', L * D, 1); put('p6.K', (1.78 - 1.78 ** 2 * 0.214) / cos(L), 2); }
  return v;
};
