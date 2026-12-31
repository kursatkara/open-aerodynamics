/* Conservation laws: momentum integrals by numbers, the disk by stepping along the axis with Bernoulli's equation, the channel by
   finite differences. */
module.exports = ({ FIG, near, shown, mid, answers }) => {
  const { PI, sin, cos, sqrt } = Math, th = (u, d) => mid(y => u(y / d) * (1 - u(y / d)), 0, d), t1 = th(x => x, 0.008); shown('e1.th', 1000 * t1); shown('e1.D', 1.225 * 225 * t1);
  // the disk: find v with thrust from the pressure jump that Bernoulli gives on both sides
  const find = (V, load) => { let a = 0, b = 100; for (let i = 0; i < 60; i++) { const v = (a + b) / 2, w = 2 * v; if (0.5 * 1.225 * ((V + w) ** 2 - V * V) < load) a = v; else b = v; } return a; }, v2 = find(50, 2000 / PI); near(1.225 * PI * (50 + v2) * 2 * v2, 2000, 1e-6, 'momentum'); shown('e2.v', v2); shown('e2.P', 2 * (50 + v2)); shown('e2.eta', 50 / (50 + v2)); near(FIG.disk.induced(0, 500), find(0, 500), 1e-9, 'hover');
  const A1 = PI * 0.025 ** 2, A2 = PI * 0.01 ** 2, V1 = 25 * A2 / A1, p1 = 499 * (625 - V1 * V1), md = 998 * A2 * 25, F = (p1 + 998 * V1 * V1) * A1 - md * 25; shown('p1.p', p1 / 1000); shown('p1.m', md); shown('p1.pA', p1 * A1); shown('p1.dm', md * (25 - V1)); shown('p1.F', F);
  shown('p2.mV', 19.6); shown('p2.x', 9.8); shown('p2.y', 19.6 * sqrt(3) / 2);
  const u = y => 30 - 6 * cos(PI * y / 0.1) ** 2, D3 = 1.225 * mid(y => u(y) * (30 - u(y)), -0.05, 0.05); shown('p3.D', D3); shown('p3.cd', D3 / 220.5); shown('p3.err', 100 * (1.225 * 9 / D3 - 1));
  const T = 19.614, v4 = find(0, T / (PI / 16)); near(PI / 16, 4 * PI * 0.125 ** 2, 1e-12, 'area'); shown('p4.T', T); shown('p4.A', PI / 16); shown('p4.v', v4); shown('p4.P', T * v4); near(1.1 ** 1.5, 1.15, 0.005, '15% more power');
  const t5 = th(x => sin(PI * x / 2), 5); shown('p5.k', t5 / 5); shown('p5.th', t5); shown('p5.D', 1.225 * 0.4 * t5);
  // the channel with dp/dx = 25 kPa/m by finite differences (exact for a parabola)
  const N = 200, h = 0.002, d = h / N, g = 25000 * d * d / 0.1, c = Array(N + 1).fill(0), e = Array(N + 1).fill(0); for (let i = 1; i < N; i++) { const m = 2 - (c[i - 1] || 0); c[i] = 1 / m; e[i] = (-g + e[i - 1]) / m; } const w = Array(N + 1).fill(0); w[N] = 0.5; for (let i = N - 1; i > 0; i--) w[i] = e[i] + c[i] * w[i + 1]; const Q = w.reduce((s, x, i) => s + x * (i === 0 || i === N ? 0.5 : 1), 0) * d; near((4 * w[1] - w[2]) / (2 * d), 0, 1e-6, 'no friction at the lower wall'); near(Q * 1e4, 10 / 3, 1e-3, 'flow rate'); shown('p6.dp', 25); shown('p6.Q', Q * 1e4); shown('p6.Qm', Q * 1e4);
  // the drone: power against diameter with the disk of above, until 150 W are reached
  const W7 = 3 * 9.80665, pw = (d, T = W7) => T * find(0, T / (PI * d * d)), v7 = 150 / W7; let d7 = 0.1; while (pw(d7) > 150) d7 += 2e-6; shown('p7.T', W7); shown('p7.v', v7); shown('p7.A', PI * d7 * d7); shown('p7.d', d7); shown('p7.e', d7); shown('p7.a', pw(0.36)); shown('p7.b', pw(0.38)); shown('p7.c', pw(0.4)); shown('p7.big', 100 * (1 - pw(1.1 * d7) / 150)); shown('p7.light', 100 * (1 - pw(d7, 0.9 * W7) / 150)); near(100 * (1 - sqrt(0.5)), 29, 0.5, 'power with twice the area'); near(sqrt(0.5), 0.71, 0.005, 'diameter of the wake in hover');
  answers([[p1 / 1000, F], [9.8, 19.6 * sqrt(3) / 2], [D3, D3 / 220.5], [v4, T * v4], [t5, 1.225 * 0.4 * t5], [25, 10 / 3], [v7, d7]]);
  // the terms of the Navier–Stokes equations: the thickness d with nu V/d^2 = V^2/c by bisection
  { let a = 1e-6, b = 1; for (let i = 0; i < 80; i++) { const d = (a + b) / 2; if (1.46e-5 * 50 / d ** 2 > 2500) a = d; else b = d; } shown('ns.d', 1000 * a); shown('ns.a', 50 * 50 / 1); shown('ns.f', 1.46e-5 * 50); shown('ns.Re', 2500 / (1.46e-5 * 50) / 1e6); }
  // the duct: the speed from equal volumes per second, by bisection
  { let a = 0, b = 100; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (0.2 * c < 0.5 * 10) a = c; else b = c; } shown('duct.V', a); shown('duct.Q', 0.2 * a); shown('duct.m', 1.225 * 0.2 * a); }
  // concepts.json: the numbers typed in the questions of judgment. The jet of a fan, the propeller of 0.25 m
  near(61, 0.5 * 1.225 * 100, 0.5, 'dynamic pressure of the jet'); near(91, 10 * find(0, 10 / (PI / 64)), 0.5, 'ideal power for 10 N');
};
