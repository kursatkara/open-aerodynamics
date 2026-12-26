/* Checks of the section on unsteady airfoils. Theodorsen's function is found again from its integrals over the wake, the lift from a vortex method,
   the thrust from a time average, and Wagner's function from the vortex method. */
module.exports = ({ UN, FIG, near, num, shown, mid, answers }) => {
  const { PI, sqrt, cos, sin, hypot, atan2, atan, exp } = Math, RD = PI / 180;
  // H0 and H1 from ∫ e^{-ikξ}/√(ξ²-1) dξ on the path ξ = 1 - iy, where they converge quickly: the integrand is e^{-ik} e^{-ky} / √(-2iy - y²)
  const C = k => {
    let a = [0, 0], b = [0, 0]; const N = 40000, Y = 40 / k; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, y = Y * t * t, w = 2 * Y * t / N * exp(-k * y), r = hypot(y * y, 2 * y), th = atan2(-2 * y, -y * y), m = 1 / sqrt(r), p = -th / 2; const g = [m * cos(p) * w, m * sin(p) * w]; a[0] += g[0]; a[1] += g[1]; b[0] += g[0] + y * g[1]; b[1] += g[1] - y * g[0]; }
    return UN.div(b, UN.add(a, b));      // ∫ξ/√ over ∫(ξ + 1)/√
  }, size = z => hypot(...z), lag = z => -atan2(z[1], z[0]) / RD;
  [0.05, 0.2, 0.5, 1].forEach(k => { const a = C(k), b = UN.theodorsen(k); near(b[0], a[0], 2e-3, 'F ' + k); near(b[1], a[1], 2e-3, 'G ' + k); });
  [0.05, 0.1, 0.2, 0.5, 1].forEach(k => { const a = C(k); near(num('c' + k), size(a), 2e-3, 'size ' + k); near(num('l' + k), lag(a), 0.15, 'lag ' + k); }); near(num('c0.01'), 0.982, 2e-3, 'small k'); near(num('l0.01'), 2.66, 0.05, 'small k');
  { const l = [0.2, 0.25, 0.3, 0.35, 0.45].map(k => lag(C(k))); near(num('lm.l'), Math.max(...l), 0.15, 'largest lag'); near(num('lm.k'), 0.3, 0.05, 'where'); }
  shown('e1.V', 162); shown('e1.k', 0.25 / 6); shown('e1.w', 6 * PI / 0.25 / 1);
  shown('e2.q', 0.05 * 180 / PI); shown('e2.h', 9 / PI); shown('e2.r', 0.15); shown('e2.a', 4.15 + 9 / PI); shown('e2.cl', PI * PI / 90 * (4.15 + 9 / PI)); shown('e2.s', 4 * PI * PI / 90);
  near(num('e3.k'), 0.2 * num('e3.c'), 0.008, 'example 3'); near(size(C(num('e3.k'))), num('e3.c'), 0.01, 'example 3');
  // example 4 against a vortex method in time
  { const k = 0.2, A = 5 * RD, per = PI / k, r = UN.plate({ up: (x, t) => A * cos(2 * k * t) - A * 2 * k * sin(2 * k * t) * (x - 0.25), T: 3 * per, N: 30, dt: per / 400, roll: false }); let a = 0, b = 0, n = 0; r.t.forEach((t, i) => { if (t > 2 * per) { a += r.cl[i] * cos(2 * k * t); b -= r.cl[i] * sin(2 * k * t); n++; } }); a *= 2 / n; b *= 2 / n; near(num('e4.re'), a, 0.01, 'real part'); near(num('e4.im'), b, 0.01, 'imaginary part'); near(num('e4.cl'), hypot(a, b), 0.01, 'amplitude'); near(num('e4.p'), atan2(b, a) / RD, 1, 'phase'); }
  { const c = C(0.2), A = 2 * PI * 5 * RD, q = UN.mul(c, [A, 0.2 * A]); near(num('e4.F'), c[0], 1e-3, 'F'); near(num('e4.G'), c[1], 1e-3, 'G'); near(num('e4.cr'), q[0], 1e-3, 'circ'); near(num('e4.ci'), q[1], 1e-3, 'circ'); near(num('e4.circ'), size(q), 1e-3, 'circ'); near(num('e4.cp'), atan2(q[1], q[0]) / RD, 0.1, 'circ'); shown('e4.Q', 5 * sqrt(1.04)); shown('e4.Qp', atan(0.2) / RD); shown('e4.s', A); shown('e4.ar', -A * 0.01); shown('e4.ai', A * 0.1); near(num('e4.am'), A * hypot(0.01, 0.1), 1e-3, 'added mass'); near(num('e4.C'), size(c), 1e-3, 'C'); near(num('e4.L'), lag(c), 0.1, 'lag'); near(num('e4.re'), num('e4.cr') + num('e4.ar'), 2e-3, 'sum'); near(num('e4.im'), num('e4.ci') + num('e4.ai'), 2e-3, 'sum'); }
  // the ramp by summing small steps with the exact function of Wagner
  { const P = s => { let y = 0.5 / 4 * 0 + 1 / 4 * UN.wagnerExact(s); const n = 40; for (let i = 0; i < n; i++) y += UN.wagnerExact(s - (i + 0.5) * 4 / n) / n; return y - UN.wagnerExact(s - 4) / 4; }; near(num('r.4') / 100, P(4.1), 0.015, 'ramp'); near(num('r.20') / 100, P(20), 0.015, 'ramp'); }
  // thrust and power: averages over a period with the leading-edge suction 2π A0²
  const garrick = (k, h) => { const c = C(k), ct = mid(p => { const a = k * h * (c[0] * cos(p) - c[1] * sin(p)); return 2 * PI * a * a / (2 * PI); }, 0, 2 * PI), cp = mid(p => 2 * PI * k * h * (c[0] * cos(p) - c[1] * sin(p)) * k * h * cos(p) / (2 * PI), 0, 2 * PI); return [ct, ct / cp, c]; };
  { const [ct, e, c] = garrick(0.3, 0.5); near(num('t.ct'), ct, 1e-4, 'thrust'); near(num('t.eta'), e, 6e-3, 'efficiency'); near(num('t.F'), c[0], 1e-3, 'F'); near(num('t.C2'), size(c) ** 2, 1e-3, 'C2'); shown('t.a', atan(0.15) / RD); }
  shown('p1.k', 0.0375 * PI); shown('p1.w', 80 / 3); shown('p2.q', 0.125); shown('p2.h', 9 / PI); shown('p2.a', 2.875 + 9 / PI); shown('p2.cl', PI * PI / 90 * (2.875 + 9 / PI)); shown('p3.m', 2.5 * PI); shown('p3.a', 15 * PI);
  { const c = C(0.1); shown('p4.Q', 0.04); near(num('p4.C'), size(c), 1e-3, 'p4'); near(num('p4.cl'), 0.08 * PI * size(c), 1e-3, 'p4'); near(num('p4.l'), lag(c), 0.1, 'p4'); }
  { const F = s => 1 - 0.165 * exp(-0.0455 * s) - 0.335 * exp(-0.3 * s); shown('p5.p', F(6)); shown('p5.a', F(10)); shown('p5.b', F(4)); shown('p5.one', PI * PI / 90 * (2 * F(10) + 3 * F(4))); shown('p5.inf', PI * PI / 18); }
  const [ct, e, c] = garrick(0.5, 0.4); near(num('p6.F'), c[0], 1e-3, 'p6'); near(num('p6.G'), c[1], 1e-3, 'p6'); near(num('p6.C2'), size(c) ** 2, 1e-3, 'p6'); near(num('p6.ct'), ct, 1e-4, 'p6'); near(num('p6.eta'), e, 2e-3, 'p6');
  answers([[0.0375 * PI, 80 / 3], [2.875 + 9 / PI, PI * PI / 90 * (2.875 + 9 / PI)], [2.5 * PI, 15 * PI], [0.08 * PI * 0.8496, 11.70], [0.4436], [0.0478, 0.6359]], 3e-3);
};
