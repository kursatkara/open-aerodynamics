/* Checks of the section on delaying separation: another solver of the layer equations (physical coordinates, first order, u and v on a fixed grid),
   the images of the vortices one by one, and hand values. */
module.exports = ({ CT, near, num, shown, answers }) => {
  const { PI, sqrt, exp, tanh, abs } = Math, nu = 1.5e-5;
  // u ux + v uy = U U' + uyy, implicit in y, coefficients by iteration; y in L/√Re. Starts at x = 0.002 with a layer of a plate (a sine)
  const march = (U, vw, x1 = 1, dx = 5e-4) => {
    const N = 220, h = 11 / N, x0 = 0.002, D = 4.795 * sqrt(x0); let u = Array.from({ length: N + 1 }, (_, j) => U(x0) * Math.sin(PI / 2 * Math.min(1, j * h / D))), x = x0, was = 1, xw = x0; const all = [];
    while (x < x1) { const X = x + dx * Math.min(1, 0.05 + x * 12), d = X - x, Ue = U(X), P = Ue * (U(X + 1e-6) - U(X - 1e-6)) / 2e-6; let n = u.slice();
      for (let it = 0; it < 20; it++) { const v = [vw(X)]; for (let j = 1; j <= N; j++) v[j] = v[j - 1] - h * (n[j] - u[j] + n[j - 1] - u[j - 1]) / 2 / d; const c = [0], r = [0]; for (let j = 1; j < N; j++) { const a = -1 / h / h - v[j] / 2 / h, b = 2 / h / h + n[j] / d, e = -1 / h / h + v[j] / 2 / h, m = b - a * c[j - 1]; c[j] = e / m; r[j] = (P + n[j] * u[j] / d - a * r[j - 1]) / m; } const q = new Array(N + 1); q[N] = Ue; for (let j = N - 1; j >= 0; j--) q[j] = r[j] - c[j] * q[j + 1]; q[0] = 0; n = q; }
      const t = (4 * n[1] - n[2]) / 2 / h; if (!(t > 0.02)) { const p = all[all.length - 20] || [x0, 1], s = (p[1] ** 2 - was ** 2) / (xw - p[0]); return xw + was ** 2 / s; } u = n; x = X; was = t; xw = X; all.push([X, t]); }
    return null; };
  const U = x => { const d = x - 0.3; return 1 - 0.5 * (d < -0.05 ? 0 : d > 0.05 ? d : (d + 0.05) ** 2 / 0.2); }, slot = (q, a, b) => x => -q / 2 * (tanh((x - a) / 0.008) - tanh((x - b) / 0.008));
  // the end of the march: the place is an extrapolated zero of the wall shear stress, and a step that fails far from it is not called separation
  { const H = CT.layer({ U: x => 1 - x, dx: 5e-4 }); near(H.sep, 0.1198, 8e-4, 'separation in the flow of Howarth'); near(H.end !== 'end' && H.sep > H.out[H.out.length - 1].x, true, 0, 'the place lies behind the last station');
    const B = CT.layer({ U: x => (x < 0.5 ? 1 : NaN), dx: 5e-3 }); near(B.end === 'failed' && B.sep === null, true, 0, 'a failed step is not separation'); const N = CT.layer({ U: () => 1, dx: 5e-3 }); near(N.end === 'end' && N.sep === null, true, 0, 'a flat plate does not separate'); }
  near(1000 * march(x => 1 - x, () => 0), 119.8, 2, 'separation without suction (Howarth)'); near(num('e1.one'), 1000 * march(x => 1 - x, () => -1), 7, 'suction 1'); near(num('e1.two'), 1000 * march(x => 1 - x, () => -2), 12, 'suction 2');
  near(num('w.no'), march(U, () => 0), 0.012, 'no suction'); near(num('w.all'), march(U, () => -0.2), 0.012, 'whole wall'); near(num('w.best'), march(U, slot(1, 0.3, 0.5)), 0.015, 'best place'); near(num('w.late'), march(U, slot(2, 0.4, 0.5)), 0.012, 'too late');
  shown('e1.x', 1 - 2.2 ** (-1 / 6)); shown('e1.mm', 1000 * (1 - 2.2 ** (-1 / 6))); shown('e1.th', 0.3 * sqrt(nu / 20) * 1000); shown('e1.vw', 1000 * sqrt(3e-4)); shown('e1.part', 5 * sqrt(3e-4));
  shown('e2.d', 3); shown('e2.re', 1e4); shown('e2.cf', 2); shown('e2.Q', 5); shown('e2.min', 50000 / 54382);
  // downward speed in the middle: each vortex and each image by itself
  const down = (h, V, a, s) => { const G = 2 * h * V * a; let w = 0; [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([p, q]) => { const y = p * s / 2, dz = h - q * h, r2 = y * y + dz * dz; w += q * G / (2 * PI * sqrt(r2)) * abs(y) / sqrt(r2); }); return [G, w]; };
  { const [G, w] = down(0.02, 50, 16 * PI / 180, 0.05); shown('e3.G', G); shown('e3.w', w); shown('e3.x', 100 * 0.02 * 50 / w); shown('e3.n', 50 / w); }
  shown('e4.L', 0.77 * 34.6 / 138.5); shown('e4.c', 0.77 * 34.6 / 138.5 / 0.42);
  // zero wall shear: the least β that still has a solution, on both sides
  [['b0', 0], ['b1', 1], ['b2', 2]].forEach(([k, s]) => { const b = num(k), w = CT.similar(b + 0.012, s); near(w ? w.w : 9, 0.13, 0.13, 'small shear ' + k); near(CT.similar(b - 0.02, s) ? 1 : 0, 0, 0, 'no solution ' + k); }); near(num('b0'), -0.1988, 6e-4, 'Falkner and Skan');
  near(num('m0'), -0.0904, 6e-4, 'm'); near(num('m1'), num('b1') / (2 - num('b1')), 0.006, 'm');
  shown('e5.pump', 2 / 0.7); near(30 / (2 / 0.7), 10, 0.6, 'about ten times less'); shown('p1.x', 500 * (1 - 2.2 ** (-1 / 6))); shown('p1.th', 0.3 * sqrt(nu * 0.5 / 30) * 1000); shown('p2.d', 3.75); shown('p2.re', 10000); shown('p2.cf', 2);
  const [G, w] = down(0.005, 30, 0.25, 0.015); shown('p3.G', G); shown('p3.w', w); shown('p3.x', 1000 * 0.005 * 30 / w); shown('p4.f', 500 / 3); shown('p4.U', 50 / sqrt(2));
  { const s = num('p5.s'), a = CT.similar(-0.5, s + 0.02); near(a ? a.w : 9, 0.1, 0.1, 'p5'); near(CT.similar(-0.5, s - 0.02) ? 1 : 0, 0, 0, 'p5'); near(num('p5.v'), 1000 * s * sqrt(0.4 * nu * 40), 0.15, 'p5'); }
  shown('p6.c', 6); shown('p6.s', 24);
  answers([[500 * (1 - 2.2 ** (-1 / 6)), 0.15], [3.75, 2], [w, 150 / w], [500 / 3, 50 / sqrt(2)], [num('p5.s'), num('p5.v')], [6, 24]], 6e-3);
};
