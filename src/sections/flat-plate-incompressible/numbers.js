/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html,
   practice.json and concepts.json. tools/numbers/flat-plate-incompressible.js compares them with independent calculations. */
module.exports = ({ FIG, PLATE }) => {
  const { f, flat: { error, at } } = FIG, { sqrt, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, A = PLATE.FLUID.air, S = PLATE.cold(A.Pr), F = PLATE.blasius(1, 14, 5600).U[5600];
  put('b.F', F, 4); put('b.a', F ** -0.5, 4); put('b.f', PLATE.FW, 5); put('b.H', S.H, 3); put('b.c', S.cf, 4); put('b.v', S.vinf, 4); put('b.far', 1e6 * (1 - S.at(8)[0]), 1);
  { const b = PLATE.blasius(PLATE.FW, 6, 2400); for (let k = 0; k <= 6; k++) { const i = 400 * k; put('t.f' + k, b.F[i], 4); put('t.u' + k, b.U[i], 4); put('t.w' + k, b.W[i], 4); put('t.v' + k, (k * b.U[i] - b.F[i]) / 2, 4); } }
  const V = 10, L = 0.5, x = 0.25, R = V * x / A.nu, r = sqrt(R), q = A.rho / 2 * V * V, RL = V * L / A.nu;
  put('e.R', R / 1e5, 2); put('e.r', r, 1); put('e.d', S.d99 * x / r * 1e3, 2); put('e.s', S.ds * x / r * 1e3, 2); put('e.c', S.cf / r * 1e3, 2); put('e.t', S.cf / r * q, 4); put('e.v', S.vinf * V / r * 1e3, 1); put('e.L', RL / 1e5, 2); put('e.C', 2 * S.cf / sqrt(RL) * 1e3, 2); put('e.D', 4 * S.cf / sqrt(RL) * q * L, 4);
  { const k = A.rho * A.nu * A.cp / A.Pr, N = S.nu * sqrt(RL); let e = 0; for (let p = Math.log10(0.6); p <= 3; p += 0.02) e = Math.max(e, Math.abs(0.332 * 10 ** (p / 3) / PLATE.cold(10 ** p).nu - 1)); put('h.err', 100 * e, 0); put('h.s', S.nu, 4); put('h.N', N, 1); put('h.k', k, 4); put('h.q', 2 * N * k * 20 / L, 0); put('h.Q', 4 * N * k * 20, 0); put('h.G', 9.81 * 20 / 293.15 * L ** 3 / A.nu ** 2 / RL ** 2, 3); }
  // the height of the domain
  { const b = PLATE.march({ N: 50 }).at(-1)[1], up = K => 100 * (PLATE.march({ N: 50, ue: s => 1 + sqrt(s) / K }).at(-1)[1] / b - 1); put('c.20', up(20), 0); v['c.1'] = f(Math.round(up(100) * 10) * 10, 0); }
  // the grid
  { put('g.10', -error(10), 1); put('g.20', -error(20), 1); put('g.40', -error(40), 1); let n = 8; while (-error(n) > 1) n++; put('g.n', n, 0); let s = 0; for (const N of [5, 10, 20, 40]) s = Math.max(s, Math.abs(error(N) - 100 * (PLATE.march({ N, nx: 400 }).at(-1)[1] / S.cf - 1))); put('g.s', Math.ceil(100 * s) / 100, 2); const h = 4.91 / 20; put('g.w', 100 * (1 - S.at(h)[0] / h / S.fw), 2); const d = S.d99 * sqrt(A.nu * 0.05 / V); put('g.d', d * 1e3, 3); put('g.y', d / 20 * 1e6, 0); put('g.e', 20 * sqrt(10), 0); put('g.l', 100 * (1 - PLATE.march({ N: 20, nx: 800, from: 200 }).at(-1)[1] / S.cf), 2); }
  { const C = PLATE.cold(0.005), a = sqrt(0.005 / PI), b = 0.332 * 0.005 ** (1 / 3); put('m.x', C.nu, 4); put('m.a', a, 4); put('m.p', 100 * (a / C.nu - 1), 0); put('m.b', b, 4); put('m.q', 100 * (b / C.nu - 1), 0); put('m.d', C.dT99 / C.d99, 1); put('m.e', PLATE.cold(100).dT99 / C.d99, 1); }
  put('s.l', A.nu / V * 1e6, 1); put('s.a', 200 * 1000 ** -0.375, 1); put('s.b', 200 * 4000 ** -0.375, 1); put('s.c', 100 ** (8 / 3) / 1e5, 2); put('s.d', 200 * RL ** -0.375, 1);
  // "Try this"
  { const a = at(10, 0.25, 10 ** -0.15), b = at(20, 0.25, 10 ** -0.15), c = at(10, 1, 10 ** -0.15), d = at(10, 0.25, 10 ** 0.85); put('y.a', a.d, 2); put('y.b', b.d, 2); put('y.c', b.tau / a.tau, 2); put('y.d', c.d, 2); put('y.t', a.tau, 3); put('y.T', c.tau, 3); put('y.r', d.dT / d.d, 2); put('y.p', 10 ** (-0.85 / 3), 2); }
  // problems
  { const R = 1e5, r = sqrt(R); put('p1.r', r, 1); put('p1.d', S.d99 * 250 / r, 2); put('p1.v', S.vinf * 400 / r, 2); put('p1.c', S.cf / r * 1e3, 2); }
  { const e = S.at(2); put('p2.u', 10 * e[0], 2); put('p2.v', 1e4 * e[2] / 250, 1); put('p2.a', 100 * e[2] / 250 / e[0], 2); }
  { const e = F * 2 ** (2 / 3); put('p3.F', e, 4); put('p3.a', e ** -0.5, 4); put('p3.f', 2 * e ** -1.5, 4); }
  { const N = 0.332 * 7 ** (1 / 3) * sqrt(1e5), h = 2 * N * 0.6 / 0.2; put('p4.N', N, 1); put('p4.h', h, 0); put('p4.Q', h * 0.2 * 0.1 * 5, 0); put('p4.d', S.d99 * 200 / sqrt(1e5), 1); put('p4.t', PLATE.cold(7).dT99 * 200 / sqrt(1e5), 1); }
  { const a = sqrt(0.01 / PI), b = 0.3387 * 0.01 ** (1 / 3), C = PLATE.cold(0.01); put('p5.a', a, 5); put('p5.N', a * 200, 2); put('p5.w', b * 200, 2); put('p5.r', b / a, 2); put('p5.x', C.nu * 200, 2); put('p5.d', C.dT99 / C.d99, 1); }
  { const R = 500, c = 1 + 2 * R ** -0.375, q = 500, B = 2 * 1.328 / sqrt(R); put('p6.C', B, 4); put('p6.k', c, 3); put('p6.D', B * c, 4); put('p6.p', 100 * (c - 1), 0); void q; }
  { const R = 4e5, ds = 1.721 * 0.3 / sqrt(R), d = 4.91 * 0.075 / sqrt(1e5); put('p7.r', sqrt(R), 1); put('p7.s', ds * 1e3, 3); put('p7.h', 4.1 * ds / 0.005, 3); put('p7.d', d * 1e3, 3); put('p7.y', d / 20 * 1e6, 1); put('p7.t', 4.91 * 0.3 / sqrt(R) * 1e3, 2); put('p7.n', 4.1 * ds / 0.005 / (d / 20), 0); }
  return v;
};
