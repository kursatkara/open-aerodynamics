/* Downwash and trailing vortices: vortex lines by numerical integration of the law of Biot and Savart, wakes as rows of many plane
   vortices, the drag from the kinetic energy in the wake plane, and the interference factors from sums over vortex pairs. */
module.exports = ({ FIG, WG, near, shown, mid, answers }) => {
  const { PI, sin, cos, sqrt, hypot } = Math, D = 180 / PI;
  { const w = 1.1 / 70, a = 5 / D - Math.atan(w) + 1.5 / D, cl = 2 * PI * a, L = 1.225 / 2 * 70 * 70 * 1.6 * cl; shown('e1.ai', Math.atan(w) * D); shown('e1.cl', cl); shown('e1.c0', 2 * PI * 6.5 / D); shown('e1.L', L, 1); shown('e1.D', L * w); shown('e1.p', 100 * w / (6.5 / D)); }
  // line along x from a to b, point at the distance h from x = 0
  const line = (G, h, a, b) => mid(s => { const u = Math.sinh(s); return G / (4 * PI) * h / hypot(u, h) ** 3 * Math.cosh(s); }, Math.asinh(a), Math.asinh(b), 20000);
  shown('e2.w', 2 * line(20, 5, 0, 1e6)); shown('e2.f', 2 * line(20, 5, -1e6, 1e6)); const p2 = [line(12, 1.5, -2, 2), line(12, 1.5, -1e6, 1e6)]; shown('p2.V', p2[0]); shown('p2.I', p2[1]);
  near(WG.filament(20, 5, PI / 2, PI), line(20, 5, 0, 1e6), 1e-6, 'filament');
  // center of the trailing vorticity of one half of an elliptic load, in half-spans: its distance from the middle is pi/4
  const load = t => sin(t), c0 = mid(t => cos(t) * cos(t), 0, PI / 2); near(c0, PI / 4, 1e-6, 'distance of the rolled-up vortices');
  const pair = (W, b, V) => { const G = W / (1.225 * V * b * mid(t => load(t) * sin(t) / 2, 0, PI)), d = c0 * b; return [d, G, G / (2 * PI * d)]; }; { const [b, G, s] = pair(2.2e6, 64.8, 72); shown('e3.b', b); shown('e3.G', G); shown('e3.s', s); shown('e3.w', 2 * G / (PI * b)); shown('e3.d', 120 * s); } const p3 = pair(7e5, 36, 68); shown('p3.b', p3[0]); shown('p3.G', p3[1]); shown('p3.s', p3[2]);
  // the wake as 600 vortices per span: velocity against the closed form, and interference as a sum over all pairs
  const N = 600, T = Array.from({ length: N }, (_, i) => (i + 0.5) * PI / N), sheet = (y, z) => { let v = 0, w = 0; T.forEach(t => { const g = cos(t) * PI / N / (2 * PI), Y = y + cos(t), r = Y * Y + z * z; v += g * z / r; w -= g * Y / r; }); return [2 * v, 2 * w]; };   // Γ0 = 1 on the span 2, so 2 w0 = 1/2
  [[0.3, 0.4], [1.6, 0], [-1.4, -0.5], [0, 1], [2.5, 0.3]].forEach(([y, z]) => { const a = sheet(y, z), b = WG.wake(y, z); near(a[0], b[0], 1e-3, 'wake v'); near(a[1], b[1], 1e-3, 'wake w'); });
  const sigma = (Y, Z, n = 300) => { let s = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * PI / n; s -= sin(t) ** 2 * sheet(Y - cos(t), Z)[1]; } return 2 * s / n; };
  [[0, 0.4], [0, 1], [2.4, 0.1], [3, 0]].forEach(([Y, Z]) => near(sigma(Y, Z), WG.mutual(Y, Z), 2e-3, 'interference')); near(WG.mutual(0, 1e-7), 1, 1e-3, 'two wings in the same place');
  { const s = WG.mutual(2 + 1e-8, 0, 40000), e = [0.15, 0.25, 0.4].map(g => Math.abs(FIG.wake.prandtl(g) - sigma(0, 2 * g))); e.forEach(x => near(x, 0, 0.004, 'Prandtl’s formula')); shown('e5.s', s); shown('e5.f', -200 * s); shown('e5.t', -80 * s); shown('e5.a', -40 * s); near(WG.mutual(4, 0), -0.035, 5e-4, 'sigma of the outer pair'); }
  { const Di = (W, b, V) => W * W / (PI * 1.225 / 2 * V * V * b * b), s = 0.868 / 1.79, q = 0.736 / 2.53; shown('e4.D', Di(6e4, 15, 55)); shown('e4.s', s); shown('e4.g', Di(6e4, 15, 55) * (1 - s)); shown('p4.s', q); shown('p4.D', Di(4e4, 12, 50)); shown('p4.g', Di(4e4, 12, 50) * (1 - q)); shown('p1.a', 324 / 10.8); shown('p1.r', 0.21 / 28); shown('p1.d', 0.21 / 28 * D);
    // kinetic energy in the wake plane, in elliptic coordinates y + iz = cosh(m + it), where the area element is |sinh|^2
    let E = 0; const n = 240; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const m = (i + 0.5) * 12 / n, t = (j + 0.5) * 2 * PI / n, [a, b] = WG.wake(Math.cosh(m) * cos(t), Math.sinh(m) * sin(t)); E += (a * a + b * b) * (Math.sinh(m) ** 2 + sin(t) ** 2) * 12 / n * 2 * PI / n; }
    const w = 150 / 30, De = 1.225 / 2 * E * w * w * 225; near(E, PI, 2e-3, 'energy of the wake'); shown('p5.w', w); shown('p5.D', PI / 8 * 1.225 * 22500); near(De / (PI / 8 * 1.225 * 22500), 1, 1e-3, 'drag from the energy');
    const S3 = [[0, -0.273, -0.035], [-0.273, 0, -0.273], [-0.035, -0.273, 0]], t3 = 3 + S3.flat().reduce((a, b) => a + b, 0); shown('p6.t', t3); shown('p6.r', 100 * (3 - t3) / 3);
    answers([[30, 0.0075 * D], p2, [p3[1], p3[2]], [q, Di(4e4, 12, 50) * (1 - q)], [5, De], [t3, 100 * (3 - t3) / 3]]); }
  // concepts.json: the numbers in the answers to "Try this" and in the questions of judgment
  { const ai = (C, R) => { let s = 0; const n = 400; for (let i = 0; i < n; i++) { const t = (i + 0.5) * PI / n; s += sin(t) ** 2 * 2 / n; } return C / (PI * R) * s; };      // angle averaged over an elliptic load
    near(ai(0.6, 12) / ai(0.6, 6), 0.5, 1e-9, 'try 1'); near(1.2 * ai(1.2, 6) / (0.6 * ai(0.6, 6)), 4, 1e-9, 'try 2'); let R = 2; while (ai(0.5, R) >= 0.01) R++; near(R, 16, 0, 'try 3'); near(ai(1, 5) * D, 3.6, 0.051, 'try 4, induced'); near(D / 2 / PI, 9.1, 0.051, 'try 4, effective'); near((ai(1, 5) + 1 / 2 / PI) * D, 12.8, 0.051, 'try 4');
    near(0.5 * ai(0.5, 8), 0.0099, 6e-5, 'judge 1'); near(120 * pair(2.2e6, 64.8, 72)[2] - 60, 124, 0.6, 'judge 2'); near(pair(2.2e6, 64.8, 72)[2], 1.53, 6e-3, 'judge 2, sinking speed'); }
};
