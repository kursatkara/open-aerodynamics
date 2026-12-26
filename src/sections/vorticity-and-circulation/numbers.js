/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/vorticity-and-circulation.js compares them with independent calculations. */
module.exports = ({ FIG }) => {
  const { f, vort: { sm, core, near } } = FIG, { PI, sqrt, exp, log } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  put('e2.G', 40 * 0.01, 2); put('e3.G', 2 * PI * 8000, 0); put('e3.p', 1.1 * 6400 / 1000, 2);
  { const b = PI * 34 / 4, G = 60000 * 9.807 / (1.225 * 70 * b), w = G / (2 * PI * b); put('e4.b0', b, 1); put('e4.G', G, 0); put('e4.w', w, 2); put('e4.h', 60 * w, 0); }
  { const k = 2 * sqrt(sm), V = 1 - exp(-sm); put('g.k', k, 2); put('g.V', V, 3); put('g.p', sm * log(2) / (V * V), 2); put('g.rc', 1000 * k * sqrt(1.46e-5 * 60), 0); }
  put('p1.w', 2 * 12 * 0.01 / 4e-4, 0); put('p1.G', -1.2, 2); put('p2.V', 15 / PI, 2); put('p2.Vm', 30 / 8, 2);
  { const V = 250 / (1.6 * PI); put('p3.V', V, 1); put('p3.p', 1.225 * V * V / 1000, 2); }
  { const a = 300 / (48 * PI); put('p4.a', a, 2); put('p4.c', a / sqrt(2), 2); put('p4.d', a / 2, 2); put('p4.x', a / 2, 2); }
  { const r = sqrt(6e-5 * sm / 200); put('p5.r', r * 1000, 3); put('p5.V', core(0.02, r).V(r), 2); }
  put('p6.w', near(-90, 50).w, 0); put('p6.Q', 4100, 0);
  return v;
};
