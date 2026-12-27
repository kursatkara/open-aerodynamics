/* Vorticity: gradients by finite differences, pressure by integration, the wake by the Biot-Savart sum over a long vortex,
   Burgers' solution put into the equation of motion. */
module.exports = ({ FIG, v, near, shown, mid, answers }) => {
  const { PI, sqrt, exp, hypot } = Math, num = k => parseFloat(v[k].replace('−', '-')); shown('e2.G', mid(x => 40, 0, 0.01));
  shown('e3.G', 80 * 2 * PI * 100); shown('e3.p', (mid(r => 1.1 * (0.8 * r) ** 2 / r, 0, 100) + mid(s => 1.1 * (8000 * s) ** 2 / s, 1e-9, 0.01)) / 1000);
  // speed from pieces of a vortex line (Biot-Savart), compared with the formula for a segment
  const piece = (h, a, b, N = 200000) => mid(x => h / Math.pow(x * x + h * h, 1.5), a, b, N) / (4 * PI); near(piece(1, -400, 400), 1 / (2 * PI), 1e-4, 'long vortex'); near(piece(1, 0, 400), 1 / (4 * PI), 1e-4, 'half vortex'); near(piece(2, -1, 3), (1 / hypot(1, 2) + 3 / hypot(3, 2)) / (8 * PI), 1e-7, 'segment');
  const b0 = 34 * mid(x => sqrt(1 - x * x), 0, 1, 1e5), G4 = 588420 / (1.225 * 70 * b0), w4 = G4 * piece(b0, -20000, 20000, 400000); shown('e4.b0', b0); shown('e4.G', G4); shown('e4.w', w4); shown('e4.h', 60 * w4);
  // the core: largest speed by search, pressure by integration
  let r1 = 0, V1 = 0; const U = r => (1 - exp(-r * r / 4)) / r; for (let r = 1; r < 4; r += 1e-5) if (U(r) > V1) { V1 = U(r); r1 = r; } shown('g.k', r1); shown('g.V', V1 * r1); shown('g.p', (mid(r => U(r) ** 2 / r, 0, 60, 60000) + 1 / 7200) / V1 ** 2); shown('g.rc', 1000 * r1 * sqrt(1.46e-5 * 60));
  { const rs = Array.from({ length: 251 }, (_, i) => i * 0.02), { V, R } = FIG.vort.core(260, 1); near(FIG.vort.pressure(R, rs)[0], -1.225 * (260 / (2 * PI)) ** 2, 1, 'Rankine center'); near(FIG.vort.pressure(V, rs)[0] / (-1.225 * V(1) ** 2), num('g.p'), 0.006, 'center of the smooth core'); }
  // Burgers: V_r dV/dr + V_r V/r = nu (V'' + V'/r - V/r^2) with V_r = -ar/2, and the dissipation
  { const a = 3, nu = 0.2, B = r => (1 - exp(-a * r * r / (4 * nu))) / r, h = 1e-4; [0.3, 0.7, 1.5].forEach(r => { const d = (B(r + h) - B(r - h)) / (2 * h), dd = (B(r + h) - 2 * B(r) + B(r - h)) / (h * h); near(-a * r / 2 * (d + B(r) / r), nu * (dd + d / r - B(r) / (r * r)), 1e-5, 'Burgers at ' + r); }); near(mid(s => ((1 - (1 + s) * exp(-s)) / s) ** 2, 0, 400, 400000) + 1 / 400, 0.5, 1e-5, 'integral of the dissipation'); }
  { const u = y => 12 * (1 - y * y / 4e-4), h = 1e-6, wz = -(u(0.01 + h) - u(0.01 - h)) / (2 * h), G = -0.1 * mid(y => 24 * y / 4e-4, 0, 0.02); shown('p1.w', wz); shown('p1.G', G); near(-u(0) * 0.1, G, 1e-9, 'around the rectangle, clockwise positive'); }
  const side = mid(x => 30 / (2 * PI) / (1 + x * x), -1, 1) / 2; shown('p2.V', 30 / (2 * PI)); shown('p2.Vm', side); const V3 = 250 / (2 * PI * 0.8), p3 = 1.225 * V3 * V3 / 1000; shown('p3.V', V3); shown('p3.p', p3);
  // vortices at (+-12, 12) and images below: velocity at (12, 12)
  const at = [[-12, 12, 1], [12, -12, 1], [-12, -12, -1]], q = at.reduce((s, [x, z, g]) => { const dx = 12 - x, dz = 12 - z, r2 = dx * dx + dz * dz, k = 300 * g / (2 * PI * r2); return [s[0] + k * dz, s[1] - k * dx]; }, [0, 0]); shown('p4.a', 300 / (2 * PI * 24)); shown('p4.c', 300 / (2 * PI * hypot(24, 24))); shown('p4.d', 300 / (2 * PI * hypot(24, 24)) / sqrt(2)); shown('p4.x', q[0]); near(q[0], -q[1], 1e-9, 'pair');
  const r5 = r1 * sqrt(1.5e-5 / 200), V5 = 0.02 / (2 * PI) * V1 * r1 / r5; shown('p5.r', 1000 * r5); shown('p5.V', V5);
  { const A = [[20, -90], [50, -20]]; let S2 = 0, O2 = 0; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { S2 += ((A[i][j] + A[j][i]) / 2) ** 2; O2 += ((A[i][j] - A[j][i]) / 2) ** 2; } shown('p6.w', A[1][0] - A[0][1]); shown('p6.Q', (O2 - S2) / 2); near(S2, 1600, 1e-9, 'S squared'); near((O2 - S2) / 2, 20 * -20 + 90 * 50, 1e-9, 'determinant'); }
  answers([[600, -1.2], [30 / (2 * PI), 3.75], [V3, p3], [q[0], -q[1]], [1000 * r5, V5], [140, 4100]]);
  // concepts.json: the numbers typed in the answers to "Try this". The element u = ay, v = bx with a = 1, b = 0; two cores; the distance at which the models agree
  { near(-1, FIG.vort.near(1, 0).w, 1e-9, 'vorticity of the shear flow'); near(0, FIG.vort.near(1, 1).w, 1e-9, 'no rotation for a = b'); near(29.6, 260 / (2 * PI) * (1 - exp(-r1 * r1 / 4)), 0.05, 'largest speed, core 1 m'); near(59.2, 260 / (2 * PI * 0.5) * (1 - exp(-r1 * r1 / 4)), 0.05, 'largest speed, core 0.5 m'); near(exp(-r1 * r1), 0, 0.01, 'difference of the models at two core radii');
    const drop = rc => { const { V } = FIG.vort.core(260, rc); return 1.225 * (mid(r => V(r) ** 2 / r, 1e-9, 100, 400000) + (260 / (2 * PI)) ** 2 / 2e4); }; near(drop(0.5) / drop(1), 4, 0.01, 'pressure drop with half the core'); }
};
