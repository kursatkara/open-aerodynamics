/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/lifting-line-theory.js compares them with independent calculations. */
module.exports = ({ FIG, WG }) => {
  const { f, span: { jones, bell } } = FIG, { PI, sqrt } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const R = 121 / 16.2, C = 10500 / (0.6125 * 3025 * 16.2), a = C / (PI * R); put('e1.R', R, 2); put('e1.C', C, 3); put('e1.r', a, 4); put('e1.a', a * D, 2); put('e1.D', 10500 * a, 0); }
  { const k = 16 / PI, r = sqrt(2), al = 6 / D, det = (k + 1) * (k + 3 * r) + (k + 3) * (k + r), A = (al * (k + 3 * r) + (k + 3) * r * al) / det, B = ((k + 1) * r * al - (k + r) * al) / det, w = WG.wing({ AR: 8 }).at(al); put('e2.k', k, 3); put('e2.a', A, 5); put('e2.b', B, 5); put('e2.C', 8 * PI * A, 3); put('e2.d', 3 * (B / A) ** 2, 3); put('e2.CC', w.CL, 3); put('e2.dd', w.delta, 3); }
  { const w = WG.wing({ AR: 9, taper: 0.4, a0: 6.1, N: 60 }), r = w.at(7.5 / D); put('e3.t', w.tau, 3); put('e3.d', r.delta, 3); put('e3.a', w.slope, 3); put('e3.C', r.CL, 3); put('e3.c', 6.1 * 7.5 / D, 3); put('e3.D', r.CDi, 4); }
  { const C = sqrt(PI * 30 * 0.9 * 0.01); put('e4.C', C, 3); put('e4.E', C / 0.02, 0); put('e4.x', C / 0.02, 0); put('e4.V', sqrt(9000 / (1.225 * 10.8 * C)), 1); }
  put('o.b', 100 * (sqrt(1.5) - 1), 0); put('o.d', 100 * (1 - bell(sqrt(1.5))), 0); put('o.j', 100 * (1 - jones(4 / 3)), 0); put('o.k', 100 * (1 - jones(1.15)), 0);
  put('e5.r', 0.72 ** 2, 3); put('e5.p', 40 * (1 - 0.72 ** 2), 0);
  put('p1.r', 0.6 / (7 * PI), 5); put('p1.a', 0.6 / (7 * PI) * D, 2); put('p1.D', 0.36 / (7 * PI), 4); { const d = 2.25e8 / (PI * 0.92 * 2205 * 144); put('p2.q', 2205, 0); put('p2.a', d, 0); put('p2.b', 2.25 * d, 0); }
  { const a = 6 / (1 + 1.05 / PI); put('p3.r', a, 3); put('p3.a', a / D, 4); put('p3.C', 8 * a / D, 3); } { const C = sqrt(PI * 0.78 * 7.4 * 0.027); put('p4.C', C, 3); put('p4.E', C / 0.054, 1); }
  { const d = 3 * 0.06 ** 2 + 5 * 0.016 ** 2; put('p5.d', d, 4); put('p5.D', 8 * PI * 0.025 ** 2 * (1 + d), 5); } put('p6.a', jones(1.1), 3); put('p6.b', 1 / 1.21, 3);
  { const q = 0.5 * 1.225 * 2025, b2 = 3.6e7 / (q * PI * 48), D0 = q * 0.165; put('p7.q', q, 0); put('p7.b', sqrt(b2), 1); put('p7.AR', b2 / 11, 1); put('p7.D0', D0, 0); put('p7.LD', 6000 / (D0 + 60), 1); put('p7.V', 45 * (60 / D0) ** 0.25, 1); put('p7.x', 60 * b2 / 13.8 ** 2, 1); put('p7.y', 60 * b2 / 13.9 ** 2, 1); put('p7.z', 60 * b2 / 14.5 ** 2, 1); put('q.d', WG.wing({ AR: 8, taper: 0.375 }).at(0.1).delta, 3); }
  return v;
};
