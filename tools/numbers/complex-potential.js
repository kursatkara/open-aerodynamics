/* Complex potential: velocities by differences of the potential, forces, moments and the edge force by contour integrals around the
   mapped shapes, the vortex between walls by a sum over its images, wall forces by integration. */
module.exports = ({ FIG, PF, near, shown, mid, answers }) => {
  const { PI, sin, cos, sqrt, hypot, log, atan2, exp } = Math, D = 180 / PI, el = PF.elem, { ellipse, images, strip } = FIG.conf;
  const C = (a, b = 0) => [a, b], mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  // velocity from the elementary flows in potential.js
  const add = l => (x, y) => l.reduce((s, [t, k]) => { const e = el[t](k, x, y); return [s[0] + e.u, s[1] + e.v]; }, [0, 0]);
  const a1 = add([['uniform', 8], ['source', 4], ['vortex', 9]])(1, 1); shown('e1.a', a1[0]); shown('e1.b', -a1[1]); shown('e1.v', a1[1]);
  // the example with images: wall condition on the circle, and the velocity of the vortex by its two images
  { const b = 1.5, F = images(b); let flux = 0; for (let i = 0; i < 48; i++) { const t = (i + 0.3) * PI / 24, [u, v] = F(cos(t), sin(t)); flux = Math.max(flux, Math.abs(u * cos(t) + v * sin(t))); } near(flux, 0, 1e-12, 'no flow through the cylinder');
    const own = (x, y) => { const [u, v] = F(x, y), X = x - b, r = X * X + y * y; return [u - y / r, v + X / r]; }, V = own(b + 1e-5, 0)[1] * 15 / (2 * PI) / 2; shown('e2.V', V); shown('e2.T', 6 * PI / V); near(PF.circulation(F, 0, 0, 1.2), 0, 1e-9, 'circulation of the cylinder'); }
  // X, Y and M by integrating the pressure on the mapped ellipse (circle radius 1, V = 1, rho = 1)
  const force = (T, al, lift, n = 7200) => { const E = ellipse(T, al, lift); let X = 0, Y = 0, M = 0; for (let i = 0; i < n; i++) { const t = 2 * PI * (i + 0.5) / n, h = PI / n, [x, y] = E.g(cos(t), sin(t)), a = E.g(cos(t - h), sin(t - h)), b = E.g(cos(t + h), sin(t + h)), nx = b[1] - a[1], ny = a[0] - b[0], p = E.cp(t) / 2; X -= p * nx; Y -= p * ny; M -= p * (x * ny - y * nx); } return { E, X, Y, M }; };
  [[0.2, 5], [0.5, 12], [1, 8]].forEach(([T, a]) => { const al = a / D, { E, X, Y } = force(T, al, true); near(-X * sin(al) + Y * cos(al), E.G, 1e-4, 'lift of the ellipse'); near(X * cos(al) + Y * sin(al), 0, 1e-4, 'drag of the ellipse'); near(E.G / E.A, 2 * PI * (1 + T) * sin(al), 1e-12, 'lift coefficient'); near(hypot(...E.dF(1, 0)), 0, 1e-12, 'rear stagnation point'); near(hypot(...E.dF(...E.stag[0])), 0, 1e-12, 'front stagnation point'); });
  { const { E, M } = force(0.2, 5 / D, false), s = 0.15 / E.A; shown('e3.M', M * s * s * 1.225 * 1600); }
  [0.1, 0.25, 0.6].forEach(T => near(sqrt(1 - ellipse(T, 0).cp(PI / 2)), 1 + T, 1e-12, 'highest speed'));
  // plate: normal force by integration of the pressure difference, suction by the contour integral of W^2 around the edge
  const plate = al => { const E = ellipse(0, al), N = mid(t => (E.cp(-t) - E.cp(t)) / 2 * 2 * sin(t), 1e-6, PI - 1e-6, 20000); let S = 0; const n = 4000, r = 0.05; for (let i = 0; i < n; i++) { const at = t => [-1 + r * cos(t), r * sin(t)], t = 2 * PI * (i + 0.5) / n, h = PI / n, p = at(t); if (hypot(...p) < 1) { continue; } const W = E.W(...p), a = E.g(...at(t - h)), b = E.g(...at(t + h)); S += mul(mul(W, W), [b[0] - a[0], b[1] - a[1]])[1]; } return { N, S: S / 2, L: E.G }; };
  { const al = 6 / D, { N, S, L } = plate(al), k = 1.225 * 900 * 0.5 / 4; shown('e4.L', L * k); shown('e4.N', N * k); near(S / (L * sin(al)), 1, 0.12, 'suction from a contour near the edge'); shown('e4.S', sqrt(L * L - N * N) * k); shown('e4.D', N * sin(al) * k); near(N / L, cos(al), 1e-5, 'normal force'); }
  // vortex between walls: sum over images of alternating sign, and the pressure on the walls
  const row = (x, y, n = 4000) => { let u = 0, v = 0; for (let m = -n; m <= n; m++) { const Y = y - m, r = x * x + Y * Y, g = (m % 2 ? -1 : 1) / (2 * PI); u += g * Y / r; v -= g * x / r; } return [u, v]; };
  [[0.3, 0.2], [0.7, -0.4], [-0.5, 0.5]].forEach(([x, y]) => { const a = strip(x, y), b = row(x, y); near(a[0], b[0], 1e-3, 'channel u'); near(a[1], b[1], 1e-3, 'channel v'); });
  const wall = l => 2 * mid(x => strip(x, 0.5)[0], -l, l, 4000); near(wall(8), 1, 1e-6, 'walls carry the lift'); shown('e5.a', 100 * wall(0.5)); shown('e5.b', 100 * wall(1.5));
  const p1 = add([['uniform', 12], ['source', 6], ['vortex', 10]])(1, -1); shown('p1.u', p1[0]); shown('p1.v', p1[1]);
  // corner: speed from differences of the potential r^n cos(n t)
  const speed = (n, r) => ((r + 1e-6) ** n - (r - 1e-6) ** n) / 2e-6; const c1 = 10 * speed(1.5, 0.05) / speed(1.5, 0.2), c2 = 10 * speed(2 / 3, 0.05) / speed(2 / 3, 0.2); shown('p2.a', c1); shown('p2.b', c2);
  const p3 = 0.6125 * 3600 * ellipse(0.25, 0).cp(PI / 2); shown('p3.V', 75); shown('p3.p', p3); const V4 = 20 / (2 * PI) * (1 / (1.5 - 1 / 1.5) - 1 / 1.5); shown('p4.x', 1 / 1.5); shown('p4.V', V4);
  const c5 = ellipse(0, 4 / D).cl, L5 = 1.225 * 625 / 2 * 0.8 * c5; shown('p5.c', c5); shown('p5.L', L5); shown('p5.S', L5 * sin(4 / D)); const s6 = wall(0.75); shown('p6.s', (exp(0.75 * PI) - exp(-0.75 * PI)) / 2); shown('p6.a', 100 * s6); shown('p6.f', s6); shown('p6.L', 310 / s6);
  answers([p1, [c1, c2], [75, p3], [2 / 3, V4], [L5, L5 * sin(4 / D)], [100 * s6, 310 / s6]]);
};
