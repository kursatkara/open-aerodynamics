/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/downwash-and-trailing-vortices.js compares them with independent calculations. */
module.exports = ({ FIG, WG }) => {
  const { f, wake: { prandtl } } = FIG, { PI } = Math, D = 180 / PI, v = {}, put = (k, x, d) => { v[k] = f(x, d); };
  { const ai = 1.1 / 70, cl = 2 * PI * (6.5 / D - ai), c0 = 2 * PI * 6.5 / D, L = 0.6125 * 4900 * 1.6 * cl; put('e1.ai', ai * D, 2); put('e1.cl', cl, 3); put('e1.c0', c0, 3); put('e1.L', L, 0); put('e1.D', L * ai, 1); put('e1.p', 100 * (1 - cl / c0), 0); }
  put('e2.w', 20 / (4 * PI * 5) * 2, 2); put('e2.f', 20 / (2 * PI * 5) * 2, 2);
  { const b = PI / 4 * 64.8, G = 2.2e6 / (1.225 * 72 * b), s = G / (2 * PI * b); put('e3.b', b, 1); put('e3.G', G, 0); put('e3.s', s, 2); put('e3.w', 4 * s, 1); put('e3.d', 120 * s, 0); }
  { const Di = 3.6e9 / (PI * 0.6125 * 3025 * 225), s = prandtl(0.2); put('e4.D', Di, 0); put('e4.s', s, 3); put('e4.g', Di * (1 - s), 0); }
  { const s = WG.mutual(2, 0, 4000); put('e5.s', s, 3); put('e5.f', -200 * s, 1); put('e5.t', -80 * s, 1); put('e5.a', -40 * s, 1); }
  put('p1.a', 30, 0); put('p1.r', 0.0075, 4); put('p1.d', 0.0075 * D, 2); put('p2.V', 12 / (4 * PI * 1.5) * 1.6, 3); put('p2.I', 12 / (2 * PI * 1.5), 3);
  { const b = PI * 9, G = 7e5 / (1.225 * 68 * b); put('p3.b', b, 1); put('p3.G', G, 0); put('p3.s', G / (2 * PI * b), 2); }
  { const s = prandtl(0.4), Di = 1.6e9 / (PI * 0.6125 * 2500 * 144); put('p4.s', s, 3); put('p4.D', Di, 0); put('p4.g', Di * (1 - s), 0); }
  put('p5.w', 5, 1); put('p5.D', PI / 8 * 1.225 * 22500, 0); { const t = 3 - 2 * (0.546 + 0.035); put('p6.t', t, 3); put('p6.r', 100 * (1 - t / 3), 1); }
  return v;
};
