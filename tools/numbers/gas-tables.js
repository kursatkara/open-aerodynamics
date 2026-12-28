/* The page "Gas Tables": every cell a second time, without gas.js. Isentropic flow from the energy equation, shocks from the conservation laws solved
   for the speed behind the shock, the Prandtl–Meyer function by integrating its differential; and a few rows of NACA Report 1135. */
module.exports = ({ near }) => {
  const { list } = require('../../src/shared/tables.js'), g = 1.4, cp = g / (g - 1), T = id => list.find(t => t.id === id), rows = t => t.sheets.flat(2), read = s => (s === '∞' ? Infinity : +s.replace(/×10<sup>−(\d+)<\/sup>/, 'e-$1'));
  const same = (t, M, i, x, tol) => { const [, f, w] = t.columns[i], s = read(w(f(M))); if (x === Infinity) near(+(s === Infinity), 1, 0, `${t.id} at ${M}, column ${i}`); else near(x ? s / x : s + 1, 1, tol, `${t.id} at ${M}, column ${i}`); };
  const still = M => { const V = M * Math.sqrt(g), T0 = 1 + V * V / 2 / cp, p0 = T0 ** cp; return { T0, p0 }; };      // total values for p = ρ = T = 1
  const star = (() => { const a2 = 2 * (g - 1) / (g + 1) * cp; return M => { const { T0, p0 } = still(M), Ts = T0 * 2 / (g + 1), V = Math.sqrt(a2 * T0), rho = p0 * (Ts / T0) ** cp / Ts; return rho * V / (M * Math.sqrt(g)); }; })();
  let t = T('isentropic'); for (const M of rows(t)) { const { T0, p0 } = still(M); same(t, M, 1, 1 / p0, 5.1e-4); same(t, M, 2, T0 / p0, 5.1e-4); same(t, M, 3, 1 / T0, 5.1e-4); same(t, M, 4, M ? star(M) : Infinity, 5.1e-4); }
  // mass, momentum and energy across the shock for ρ1 = p1 = 1: a quadratic for the speed behind it, whose other root is the speed ahead
  t = T('normal-shock'); for (const M of rows(t)) { const V = M * Math.sqrt(g), F = 1 + V * V, H = cp + V * V / 2, a = 0.5 - cp, b = cp * F / V, U = M === 1 ? V : -H / a / V, r = V / U, p = F - V * U, M2 = U / Math.sqrt(g * p / r), a0 = still(M), b0 = p * still(M2).p0; near(a * U * U + b * U, H, 1e-9 * H, 'energy across the shock'); [M2, p, r, p / r, b0 / a0.p0, b0].forEach((x, i) => same(t, M, i + 1, x, 5.1e-4)); }
  // dν = sqrt(M² - 1) / (1 + 0.2 M²) dM / M, with M = 1 + s² so that the start is smooth
  const nu = M => { const n = 400, e = Math.sqrt(M - 1), f = s => { const m = 1 + s * s; return Math.sqrt(m * m - 1) / (1 + 0.2 * m * m) / m * 2 * s; }; let q = f(0) + f(e); for (let i = 1; i < n; i++) q += (i % 2 ? 4 : 2) * f(i * e / n); return q * e / n / 3 * 180 / Math.PI; };
  t = T('prandtl-meyer'); for (const M of rows(t)) { near(read(t.columns[1][2](t.columns[1][1](M))), nu(M), 0.0051, `ν at ${M}`); near(Math.sin(read(t.columns[2][2](t.columns[2][1](M))) * Math.PI / 180), 1 / M, 1e-4, `μ at ${M}`); }
  // NACA Report 1135
  [['isentropic', 2, [0.1278, 0.2300, 0.5556, 1.688]], ['normal-shock', 2, [0.5774, 4.5, 2.667, 1.688, 0.7209, 5.640]], ['prandtl-meyer', 2, [26.38, 30]]].forEach(([id, M, l]) => l.forEach((x, i) => same(T(id), M, i + 1, x, 7e-4)));
  // the sentence on interpolation: the largest error half-way between two rows up to M = 5
  for (const [id, from] of [['isentropic', 0.2], ['normal-shock', 1], ['prandtl-meyer', 1.1]]) T(id).columns.slice(1).forEach(([n, f]) => { const l = rows(T(id)); for (let i = 1; i < l.length; i++) if (l[i - 1] >= from && l[i] <= 5) near((f(l[i - 1]) + f(l[i])) / 2 / f((l[i - 1] + l[i]) / 2), 1, 0.003, `interpolation in ${id}, ${n}, at ${l[i]}`); });
  for (const n of [1, 2, 3]) near(T('isentropic').columns[n][1](0.01) / ((T('isentropic').columns[n][1](0) + T('isentropic').columns[n][1](0.02)) / 2), 1, 0.003, 'interpolation near M = 0');
};
