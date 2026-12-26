/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/capsule-shapes-and-stability.js compares them with independent calculations. */
module.exports = ({ ENTRY, FIG }) => {
  const { f, caps: { AIR, CNa, xcp, trim, cover, probe, C45, turn } } = FIG, { PI, sin, cos, tan, sqrt, atan, abs, log, exp } = Math, { rad, newton, about, wind, coneCA, outline } = ENTRY, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, t70 = 70 * rad, V = outline(t70, 0.5);
  put('air.lim', 2 - 1 / 6, 2); put('air.ex', 2 / 1.4 * (2.4 / 2) ** 3.5 * (2.4 / 2.8) ** 2.5, 2); put('co2', 2 - 0.055, 3);
  /* example 1: the Viking and Pathfinder forebody, 70 degrees, b = 0.5 */
  { const A = coneCA(t70, 0.5, AIR), N = CNa(t70, 0.5, AIR), x = xcp(t70, 0.5); put('e1.A', A, 3); put('e1.N', N, 3); put('e1.L', N - A, 2); put('e1.s2', sin(t70) ** 2, 4); put('e1.c4', cos(t70) ** 4 / 8, 4); put('e1.x', x, 3); put('e1.k', A / AIR, 4); put('e1.mars', 1.94 * A / AIR, 3); put('e1.10', (N - A) * 10 * rad, 2); }
  put('s.x30', 2 / 3 / sin(60 * rad), 2); put('s.l30', 0.5 / tan(30 * rad), 2); put('s.x60', 2 / 3 / sin(120 * rad), 2); put('s.l60', 0.5 / tan(60 * rad), 2); put('s.x70', 2 / 3 / sin(140 * rad), 2); put('s.l70', 0.5 / tan(t70), 2);
  /* example 2: trim of the Viking capsule */
  { const xc = 0.2209, zc = 0.0133, A = coneCA(t70, 0.5, AIR), N = CNa(t70, 0.5, AIR), m = -N * (xcp(t70, 0.5) - xc), al = A * zc / m, a = trim(V, AIR, xc, zc), F = newton(V, a, AIR), W = wind(F, a); put('e2.d', xcp(t70, 0.5) - xc, 3); put('e2.m', m, 4); put('e2.md', m * rad, 4); put('e2.mp', -m, 4); put('e2.lin', -al / rad, 1); put('e2.a', -a / rad, 1); put('e2.LD', W.CL / W.CD, 3); put('e2.z', zc * 3.5 * 1000, 0);
    put('e2.mm', 11.1 / (zc * 3500), 2); const G = newton(V, 11.05 * rad, AIR), g = wind(G, 11.05 * rad), e = 1e-3, sl = (about(newton(V, 11.05 * rad + e, AIR), xc, 0.0133 * -1) - about(newton(V, 11.05 * rad - e, AIR), xc, 0.0133 * -1)) / (2 * e) * rad; put('n.CA', G.CA, 3); put('n.CN', G.CN, 4); put('n.CD', g.CD, 3); put('n.CL', g.CL, 3); put('n.LD', g.CL / g.CD, 3); put('n.m', sl, 5); put('n.CN%', 100 * (G.CN / 0.0261 - 1), 0); put('n.m%', 100 * (sl / -0.00198 - 1), 0); put('n.CA%', 100 * (G.CA / 1.555 - 1), 0);
    put('n.fix', 1.555 * zc / 0.00198, 1); }
  /* example 3: two backs */
  { const a = turn(cover(t70), 0.25), z = a.findIndex((q, i) => i > 3 && a[i - 1][1] < 0 && q[1] >= 0), b = turn(probe(C45), C45); put('e3.turn', a[z - 1][0] + 3 * a[z - 1][1] / (a[z - 1][1] - a[z][1]), 0); put('e3.xc', C45, 3); }
  /* graduate */
  put('g.r', 100 * ((2 - 0.055) / (2 - 1 / 6) - 1), 0); put('g.45', sin(45 * rad) ** 2, 2); put('g.70', sin(t70) ** 2, 2); put('g.star', (2 / 2.4) ** 3.5, 3); put('g.th', Math.asin(sqrt((2 / 2.4) ** 3.5)) / rad, 0); 
  /* practice */
  { const C = 1.84 * sin(60 * rad) ** 2; put('p1.C', C, 2); put('p1.p', C * 0.5 * 1e-3 * 4000 ** 2 / 1000, 2); }
  { const t = 60 * rad, a = 15 * rad, N = 0.92 * cos(t) ** 2 * sin(2 * a), A = 0.92 * (2 * sin(t) ** 2 + sin(a) ** 2 * (1 - 3 * sin(t) ** 2)); put('p2.N', N, 3); put('p2.A', A, 3); put('p2.L', N * cos(a) - A * sin(a), 3); put('p2.D', A * cos(a) + N * sin(a), 3); put('p2.r', (N * cos(a) - A * sin(a)) / (A * cos(a) + N * sin(a)), 3); }
  { const x = 2 * 2 / (3 * sin(120 * rad)); put('p3.x', x, 2); put('p3.l', 1 / tan(60 * rad), 3); put('p3.m', 1.84 * 0.25 * (x / 2 - 0.25), 3); }
  { const z = 0.13 * 9 * rad * 2.6 / 1.5; put('p4.z', z * 1000, 1); put('p4.g', 9 / (z * 1000), 2); }
  { const ph = atan(0.19 / (4.69 - 1)); put('p5.ph', ph / rad, 2); put('p5.LD', tan(25 * rad - ph), 3); put('p5.0', tan(25 * rad), 3); }
  { const C = 0.92 * (0.174 / 0.175) ** 2; put('p6.C', C, 3); put('p6.m', C * 6 / 350, 4); }
  { put('p7.N', 1.84 - 1.39, 2); put('p7.L', 1.84 - 2.78, 2); put('p7.LD', 0.94 / 1.39 * 12 * rad, 3); }
  { put('p8.C', 2 - 0.055, 3); put('p8.b', 64 * (2 - 1 / 6) / (2 - 0.055), 1); put('p8.d', 11.1 * log((2 - 0.055) / (2 - 1 / 6)), 2); }
  return v;
};
