/* Checks of the section on quantum lattice Boltzmann methods: the circuit gate by gate with complex amplitudes, the spread of a spot as a binomial sum, the flow
   with the linear system stored for all pairs, and the problems by plain arithmetic. */
module.exports = ({ QC, near, num, shown, answers, FIG }) => {
  const { sqrt, exp, abs, max, acos, PI, log2, ceil } = Math, R = QC.range, { ql } = FIG, sq = a => a.reduce((s, x) => s + x * x, 0);
  // the circuit: ancilla on top of n = 5 qubits, controlled shifts from X gates with controls, for several steps
  { const n = 5, N = 32, u = 0.2, T = 6, th = 2 * acos(sqrt((1 + u) / 2)), G = QC.GATES, phi = ql.spot(N, 2.5, 9), z = sqrt(sq(phi)); let a = phi.map(x => x / z), P = 1;
    const right = QC.shiftGates(n), left = right.slice().reverse(), con = l => l.map(g => ({ ...g, c: [...(g.c || []), n] })), flip = { m: G.X, q: n };
    for (let t = 0; t < T; t++) { let psi = [...a, ...R(N, () => 0)].map(x => [x, 0]); psi = QC.run(psi, [{ m: G.RY(th), q: n }, flip, ...con(right), flip, ...con(left), { m: G.RY(-th), q: n }]); const good = psi.slice(0, N), p = good.reduce((s, [r, i]) => s + r * r + i * i, 0); P *= p; a = good.map(([r]) => r / sqrt(p)); near(good.reduce((s, [, i]) => s + abs(i), 0), 0, 1e-12, 'real field'); }
    const S = QC.spread(phi, { u, T }), m = sqrt(sq(S.phi)); near(P, S.prob, 1e-10, 'success of the circuit'); R(N, i => near(a[i], S.phi[i] / m, 1e-10, 'field of the circuit')); }
  // after T steps: a binomial distribution of shifts
  const binom = (phi, u, T) => { const N = phi.length, o = R(N, () => 0); let w = ((1 - u) / 2) ** T; for (let k = 0; k <= T; k++) { const s = 2 * k - T; for (let i = 0; i < N; i++) o[(((i + s) % N) + N) % N] += w * phi[i]; w *= (T - k) / (k + 1) * (1 + u) / (1 - u); } return o; };
  const g = m => R(128, i => m + exp(-(((i - 40) / 4) ** 2) / 2)), p0 = sq(binom(g(0), 0.2, 100)) / sq(g(0));
  shown('p', 100 * p0); shown('pm', 100 * sq(binom(g(1), 0.2, 100)) / sq(g(1))); near(p0, 4 / sqrt(112), 1e-3, 'Gaussian formula'); shown('p3', 100 * (4 / sqrt(112)) ** 3);
  // the flow: f as 48 numbers, and all 48^2 products
  const N = 16, C = [0, 1, -1], W = [2 / 3, 1 / 6, 1 / 6], id = (i, x) => i * N + ((x + N) % N), sten = (tau) => { const L = R(3 * N, () => []), Q = R(3 * N, () => []); for (let x = 0; x < N; x++) for (let i = 0; i < 3; i++) { const to = id(i, x + C[i]); for (let j = 0; j < 3; j++) { L[to].push([id(j, x), (i === j ? 1 - 1 / tau : 0) + W[i] * (1 + 3 * C[i] * C[j]) / tau]); for (let k = 0; k < 3; k++) { const q = W[i] * (4.5 * C[i] ** 2 - 1.5) * C[j] * C[k] / tau; if (q) Q[to].push([id(j, x), id(k, x), q]); } } } return { L, Q }; };
  const errs = (tau, amp, T) => { const { L, Q } = sten(tau), D = 3 * N, us = R(N, x => amp * Math.sin(2 * PI * x / N)), start = []; R(3, i => us.forEach((u, x) => { start[id(i, x)] = W[i] * (1 + 3 * C[i] * u + (4.5 * C[i] ** 2 - 1.5) * u * u); })); let e = start.slice(), one = start.slice(), two = start.slice(), Y = R(D, a => R(D, b => start[a] * start[b])); const vel = f => R(N, x => f[id(1, x)] - f[id(2, x)]), n0 = sqrt(sq(vel(e))), out = []; let m1 = 0, m2 = 0; const lin = f => L.map(r => r.reduce((s, [j, c]) => s + c * f[j], 0));
    for (let t = 1; t <= T; t++) { const y1 = lin(two), qq = Q.map(r => r.reduce((s, [j, k, c]) => s + c * Y[j][k], 0)); two = y1.map((v, i) => v + qq[i]); const H = Y.map(r => lin(r)); Y = L.map(r => R(D, b => r.reduce((s, [j, c]) => s + c * H[j][b], 0))); one = lin(one); const el = lin(e), eq = Q.map(r => r.reduce((s, [j, k, c]) => s + c * e[j] * e[k], 0)); e = el.map((v, i) => v + eq[i]); const ue = vel(e), d = f => sqrt(sq(vel(f).map((v, i) => v - ue[i]))) / n0; m1 = max(m1, d(one)); m2 = max(m2, d(two)); out[t] = [m1, m2]; } return out; };
  for (const a of [0.05, 0.1, 0.2]) { const k = String(a).replace('.', ''), q = errs(0.8, a, 40)[40]; shown('o.' + k, 100 * q[0]); shown('t.' + k, 100 * q[1]); }
  for (const [tau, k] of [[0.8, 'a'], [0.55, 'b'], [0.51, 'c']]) { shown('r.' + k, 100 * errs(tau, 0.05, 200)[200][1]); shown('re.' + k, 0.05 * 16 * 3 / (tau - 0.5)); }
  for (const k of [2, 4]) { shown('m.' + k, 100 * errs(0.5 + 0.01 / k, 0.05 / k, 200 * k)[200 * k][1]); near(0.05 / k * 16 * 3 / (0.01 / k), 240, 1e-9, 'same Reynolds number'); }
  // equal times: 2 n 1e4 / 0.5 * 1e7 = 3 * 2^n
  { let n = 40; for (let i = 0; i < 50; i++) n = log2(4e11 * n / 3); shown('even', ceil(n)); shown('evenM', 2 ** ceil(n) / 1e12); }
  answers([[0.75 * 2, (0.25 + 0.0625 + 2.25 + 0.5625) / 5], [sqrt(0.64), 2 * acos(0.8) * 180 / PI], [75, 100 * 0.75 ** 3], [16 + 4, 40], [8 * 0.3, 1.6 * 0.09], [7 * 512 / (4 * 0.0004), 6 * 2.24]]);
};
