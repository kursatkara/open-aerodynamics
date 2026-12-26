/* Receptivity and nose bluntness: the shock of the sharp cone and the edge of the blunt one from a calculation of its own, the modes from the
   solver at single places, the shift of transition against the stability equations solved at each place (blunt-cone-direct.js) and against the
   published values, and the rest by hand calculation. */
const MACK = require('../../src/shared/mack.js');
module.exports = ({ near, num, shown, answers, FIG }) => {
  const { sqrt, log, exp, sin, cos, tan, atan, asin, PI } = Math, D = PI / 180, mu = T => T ** 1.5 / (T + 110.4);
  /* modes: single solutions near the leading edge and at the peak */
  shown('m.f', 1 + 1 / 6); shown('m.s', 1 - 1 / 6);
  { const L = MACK.layer({ M: 6 }), at = (R, c, g) => { const a = MACK.space(L, { R, om: 1e-4 * R }, [1e-4 * R / c, g]); return [1e-4 * R / a[0], -a[1] * L.delta]; }, F = at(150, 1.165, 0), S = at(150, 0.87, 5e-4); shown('m.F', F[0]); shown('m.S', S[0]); const p = [1190, 1210, 1230].map(R => at(R, 0.926, -0.003)); near(+(p[1][1] >= p[0][1] - 1e-4 && p[1][1] >= p[2][1] - 1e-4), 1, 0, 'peak of mode S at R = 1210'); shown('m.R', 1210); shown('m.c', p[1][0]); }
  shown('e1.q', log(25000)); shown('e1.n', log(250)); shown('e1.d', log(100));
  // the places from the envelope of the figure, read by straight lines
  { const env = FIG.nb.cone(0).env, at = N => { const i = env.findIndex(q => q[1] >= N), a = env[i - 1], b = env[i]; return (a[0] + (N - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) / 1e6; }; shown('e1.x', at(log(25000))); shown('e1.y', at(log(250))); shown('e1.r', 100 * at(log(250)) / at(log(25000))); shown('t.x', at(10)); }
  /* the cone: Taylor and Maccoll from the shock inward with the velocity potential's equation in steps of 1e-5 rad */
  const loss = s2 => { const p = (2.8 * s2 - 0.4) / 2.4, r = 2.4 * s2 / (2 + 0.4 * s2); return (r ** 1.4 / p) ** 2.5; };        // exp(-delta s/R)
  const cone = b => { const s = 6 * sin(b), r = 2.4 * s * s / (2 + 0.4 * s * s), p = (2.8 * s * s - 0.4) / 2.4, H = 1 + 5 / 36, V = sqrt(1 / H); let a = b, x = V * cos(b), t = -V * sin(b) / r; const h = 1e-5; while (t < 0) { const c2 = 0.2 * (1 - x * x - t * t), y = -x - c2 * (x + t / tan(a)) / (c2 - t * t); x -= h * (t - h / 2 * y); t -= h * y; a -= h; } const M2 = 5 * x * x / (1 - x * x); return { a, M: sqrt(M2), pc: loss(s * s) * (1 + M2 / 5) ** -3.5, p }; };
  let lo = asin(1 / 6) + 1e-3, hi = 0.5; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (cone(m).a > 5 * D) hi = m; else lo = m; } const b = (lo + hi) / 2, C = cone(b), pc = C.pc, T1 = 63.3, T0 = 8.2 * T1;
  const edge = l => { const M = sqrt(5 * ((l / pc) ** (2 / 7) - 1)), T = T0 / (1 + M * M / 5), u = M / 6 * sqrt(T / T1), rho = pc * 8.2 ** 3.5 * T1 / T; return { M, u, rho, re: rho * u * mu(T1) / mu(T) }; }, N0 = edge(loss(36)), S0 = edge(loss((6 * sin(b)) ** 2));
  shown('b.l', loss(36)); shown('b.L', 1 / loss(36)); shown('b.M', N0.M); shown('b.S', S0.M); shown('b.p', pc * 8.2 ** 3.5); shown('b.u', N0.u); shown('b.r', N0.rho); shown('b.R', N0.re); shown('b.Q', S0.re); shown('b.k', S0.re / N0.re); shown('b.b', b / D);
  /* the hyperbola of Billig as a curve, its slope by differences; the mass of a laminar layer from its profile */
  const Rc = 1.143 * exp(0.54 / 5 ** 1.2), X = y => Rc / tan(b) ** 2 * (sqrt(1 + (y * tan(b) / Rc) ** 2) - 1), beta = y => atan(2e-4 / (X(y + 1e-4) - X(y - 1e-4))); let y = 1; while (edge(loss((6 * sin(beta(y))) ** 2)).M < 4.8) y += 1e-3; shown('w.y', y);
  const mass = M => { const t = MACK.layer({ M }).table; let m = 0; for (let i = 1; i < t.length && t[i][1] < 0.999; i++) m += (t[i][0] - t[i - 1][0]) * (t[i][1] / t[i][4] + t[i - 1][1] / t[i - 1][4]) / 2; return m; }; for (const M of [3, 4.5, 5.5]) near(mass(M), 4.32, 0.03, 'mass in the layer'); shown('w.m', 4.32);
  const e = edge(loss((6 * sin(beta(y))) ** 2)), xs = R => { let a = 1, z = 1e5; for (let i = 0; i < 80; i++) { const x = sqrt(a * z); if (2 * x * sin(5 * D) * e.rho * e.u * 4.32 * sqrt(x / (3 * R * e.re)) < y * y) a = x; else z = x; } return a; }; shown('w.K', xs(1000) / 10); const R2 = 25.6e3 * 1.27; shown('e2.n', R2 / 1000); near(num('e2.r'), xs(R2), 1.2, 'e2.r'); near(num('e2.x'), 1.27 * xs(R2), 1.5, 'e2.x'); near(num('e2.y'), 2.54 * xs(65000), 3, 'e2.y'); shown('e2.2', 2.5198);
  /* the shift of transition */
  const T = require('./receptivity-and-nose-bluntness.json'), P = [[2.23, 1.37], [4.11, 1.97], [8.25, 3.48]]; shown('d.x', T[0].N10);
  ['c', 'd', 'e'].forEach((k, i) => { const a = T[i + 1].N4 / T[0].N4, c = T[i + 1].N10 / T[0].N10; shown(`d.${k}4`, a); shown(`d.${k}10`, c); near(num(`t.${k}4`) / a, 1, 0.08, k + ' N = 4.5, table against equations'); near(num(`t.${k}10`) / c, 1, 0.08, k + ' N = 10, table against equations'); near(a / P[i][0], 1, 0.13, 'against the published value'); near(c / P[i][1], 1, 0.06, 'against the published value'); near(num(`t.${k}4`) / P[i][0], 1, 0.1, 'model against published'); near(num(`t.${k}10`) / P[i][1], 1, 0.1, 'model against published'); });
  shown('e3.a', log(0.1 / 4.23e-6)); shown('e3.b', log(0.1 / 1.85e-9)); shown('e3.k', 4.23 / 0.00185); shown('e3.d', log(4.23 / 0.00185));
  /* practice */
  const L8 = loss(64), P8 = L8 * 13.8 ** 3.5, g8 = (P8 / 1.9) ** (2 / 7); shown('p1.f', 8 / 7); shown('p1.s', 6 / 7); shown('p1.l', 36 / 7); shown('p1.k', 27 / 7); shown('p2.d', log(30)); shown('p2.n', 11 - log(30)); shown('p3.l', L8); shown('p3.P', P8); shown('p3.g', g8); shown('p3.M', sqrt(5 * g8 - 5)); shown('p4.a', 2.5198); shown('p4.b', 1.2599); shown('p5.n', log(1e7 / 1.85)); shown('p5.a', 1.85e-4 * exp(10)); shown('p6.a', 130 / 30); shown('p6.b', 130 / 5);
  answers([[8 / 7, 6 / 7, 36 / 7, 27 / 7], [log(30), 11 - log(30)], [L8, sqrt(5 * g8 - 5)], [2.5198, 1.2599], [log(1e7 / 1.85), 1.85e-4 * exp(10)], [130 / 30, 26]], 1.5e-3);
};
