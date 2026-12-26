/* Checks of the section on sound: levels from pressures, the power of several sources by integration over a sphere, the tone of the rod from its
   force, and the scaling laws from the formulas of the sources. */
module.exports = ({ SN, near, num, shown, answers }) => {
  const { PI, sqrt, sin, cos, hypot, log10 } = Math, lv = p => 20 * log10(p / 2e-5), pr = L => 2e-5 * 10 ** (L / 20), both = (...l) => lv(sqrt(l.reduce((s, L) => s + pr(L) ** 2, 0)));
  shown('l.94', lv(1)); shown('l.u', 1000 / 1.2 / 343); shown('e1.two', both(70, 70)); shown('e1.mix', both(70, 60)); shown('e1.far', lv(pr(both(70, 70)) * 5 / 40));
  near(num('a100'), -19.1, 0.6, 'A-weighting'); near(num('a4'), 1.0, 0.3, 'A-weighting');      // table of IEC 61672
  // power of the sources: mean of |p|² over the sphere, listener direction n = (sinφ cosψ, sinφ sinψ, cosφ), sources in the plane z = 0
  const W = S => { let w = 0; const N = 120; for (let i = 0; i < N; i++) { const c = -1 + 2 * (i + 0.5) / N, s = sqrt(1 - c * c); for (let j = 0; j < N; j++) { const b = 2 * PI * (j + 0.5) / N; let x = 0, y = 0; for (const q of S) { const p = 2 * PI * s * (q[0] * cos(b) + q[1] * sin(b)); x += q[2] * cos(p); y += q[2] * sin(p); } w += (x * x + y * y) / N / N; } } return w; };
  { const h = 0.025, d = W([[-h, 0, 1], [h, 0, -1]]), q = W([[-h, -h, 1], [h, -h, -1], [h, h, 1], [-h, h, -1]]); near(num('d.db'), 10 * log10(d), 0.5, 'dipole'); near(num('q.db'), 10 * log10(q), 0.5, 'quadrupole'); }
  // scaling: monopole p ~ (V L²)(V/L), dipole p ~ V²L²(V/L)/c, quadrupole p ~ V²L³(V/L)²/c²
  { const p = [V => V * V, V => V ** 3 / 343, V => V ** 4 / 343 ** 2]; [4, 6, 8].forEach((n, i) => shown('half' + n, lv(p[i](20)) - lv(p[i](10)))); shown('e2.6', lv(p[1](85)) - lv(p[1](100))); shown('e2.8', lv(p[2](85)) - lv(p[2](100))); }
  { const rod = (V, d, l, cl, lc, r) => { const f = 0.2 * V / d, F = 0.6 * V * V * d * cl * sqrt(l * lc), A = sqrt(2) * F, dt = 1e-7, w = 2 * PI * f, rate = (A * sin(w * dt) - A * sin(-w * dt)) / 2 / dt; return [f, F, rate / sqrt(2) / (4 * PI * 343 * r)]; }, a = rod(30, 0.02, 0.5, 0.5, 0.06, 5), b = rod(60, 0.02, 0.5, 0.5, 0.06, 5), c = rod(20, 0.004, 1, 0.2, 0.012, 3);
    shown('e3.f', a[0]); shown('e3.F', a[1]); shown('e3.p', a[2]); shown('e3.L', lv(a[2])); shown('e3.Re', 4); shown('e3.lam', 343 / 300); shown('e3.up', lv(b[2]) - lv(a[2])); shown('p2.f', c[0]); shown('p2.F', c[1]); shown('p2.p', c[2]); shown('p2.L', lv(c[2]));
    const four = both(68, 68, 68, 68), x = 0.2 * PI, w = W([[-0.05, 0, 1], [0.05, 0, -1]]); shown('p1.a', four); shown('p1.b', four - 20 * log10(8)); const root = (n, a = 0.5, b = 1) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (m ** n < 10 ** -0.3) a = m; else b = m; } return 100 * (1 - a); }; shown('p3.v', root(6)); shown('p3.w', root(8)); shown('p4.k', x); near(num('p4.w'), w, 5e-4, 'pair'); near(num('p4.db'), 10 * log10(w), 0.06, 'pair');
    const jet = (V, D) => V ** 8 * D * D, dj = 10 * log10(jet(200, 1.4) / jet(280, 1)); shown('p5.t', dj); shown('p5.a', 11.69); shown('p5.d', 2.923); const l = 343 / 8; shown('p6.l', l); shown('p6.d', l / 12); shown('p6.n', (500 / (l / 12)) ** 3 / 1e6);
    answers([[four, four - 20 * log10(8)], [1000, lv(c[2])], [root(6), root(8)], [w, 10 * log10(w)], [dj], [l / 12, (500 / (l / 12)) ** 3 / 1e6]], 4e-3); }
  shown('ed', lv(1.2 ** 2.5) - lv(1));
};
