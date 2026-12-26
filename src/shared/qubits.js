/* Small quantum computers, computed exactly, for the sections of part 17 and their playgrounds. Amplitudes here are real or pairs [re, im].
     QC.profile(name, M)            velocities at M points: 'shear', 'jet', 'wave', 'vortex'
     QC.encode(u)                   { a, norm }: amplitudes u / |u| and the length |u|
     QC.shots(p, n, seed)           how often each result appears when a state with the probabilities p is measured n times
     QC.read(u, n, seed)            { v, err }: the profile estimated from n shots (its size only) and its error, relative to the root mean square of u
     QC.run(psi, gates)             applies gates to a state [[re, im], ...]; a gate is { m: 2x2 matrix, q: qubit, c: [controls] }, qubit 0 changes fastest
     QC.GATES                       X, Z, H, RY(t), PH(t)
     QC.shiftGates(n)               the circuit that moves every amplitude one point to the right, x -> x + 1
     QC.ampl(p, M)                  probabilities of the results of amplitude estimation with M points: [[estimate, probability], ...]
     QC.sine(K, o)                  Burgers' equation in K sine waves: { f(a) } and the Carleman system of a given order
     QC.carleman(a0, o)             { exact, lin }: both solutions at the time T; o: K, order, nu, T
     QC.spread(phi, o)              drift and spread of a scalar with two directions, one ancilla: { phi, prob } after T steps
     QC.lbm(o)                      one-dimensional lattice Boltzmann flow, exact and Carleman of first and second order */
const QC = (() => {
  const { sin, cos, sqrt, PI, exp, abs, floor, round, max, min, log, log2 } = Math, range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), sum = l => l.reduce((a, b) => a + b, 0);
  const rng = seed => { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const SHAPES = { shear: x => Math.tanh(3 * x), jet: x => exp(-((4 * (x - 0.5)) ** 2)), wave: x => sin(2 * PI * x), vortex: x => { const r = 10 * (x - 0.5); return abs(r) < 1e-9 ? 0 : (1 - exp(-r * r)) / r / 0.6382; } };
  const profile = (name, M) => range(M, i => SHAPES[name]((i + 0.5) / M)), encode = u => { const norm = sqrt(sum(u.map(x => x * x))); return { a: u.map(x => x / norm), norm }; };
  function shots(p, n, seed = 1) { const g = rng(seed), c = []; let s = 0; p.forEach(q => c.push(s += q)); const h = new Array(p.length).fill(0); if (n > 2e5) return p.map(q => { const z = sqrt(-2 * log(1 - g())) * cos(2 * PI * g()); return max(0, round(n * q + z * sqrt(n * q * (1 - q)))); }); for (let i = 0; i < n; i++) { const r = g() * s; let a = 0, b = p.length - 1; while (a < b) { const m = (a + b) >> 1; if (c[m] > r) b = m; else a = m + 1; } h[a]++; } return h; }
  function read(u, n, seed) { const { a, norm } = encode(u), h = shots(a.map(x => x * x), n, seed), v = h.map(k => norm * sqrt(k / n)), rms = norm / sqrt(u.length); return { h, v, err: sqrt(sum(v.map((x, i) => (x - abs(u[i])) ** 2)) / u.length) / rms }; }
  const GATES = { X: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]], Z: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]], H: [[[Math.SQRT1_2, 0], [Math.SQRT1_2, 0]], [[Math.SQRT1_2, 0], [-Math.SQRT1_2, 0]]], RY: t => [[[cos(t / 2), 0], [-sin(t / 2), 0]], [[sin(t / 2), 0], [cos(t / 2), 0]]], PH: t => [[[1, 0], [0, 0]], [[0, 0], [cos(t), sin(t)]]] };
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  function run(psi, gates) { let s = psi.map(q => (Array.isArray(q) ? q : [q, 0])); gates.forEach(({ m, q, c = [] }) => { const o = s.slice(), b = 1 << q; for (let i = 0; i < s.length; i++) if (!(i & b) && c.every(k => i & (1 << k))) { const x = s[i], y = s[i | b]; o[i] = add(mul(m[0][0], x), mul(m[0][1], y)); o[i | b] = add(mul(m[1][0], x), mul(m[1][1], y)); } s = o; }); return s; }
  const shiftGates = n => range(n, k => ({ m: GATES.X, q: n - 1 - k, c: range(n - 1 - k, i => i) }));
  // canonical amplitude estimation of a = sin^2(theta): results sin^2(pi j / M)
  function ampl(p, M) { const th = Math.asin(sqrt(p)) / PI, K = x => { const d = x - round(x), s = sin(PI * d); return abs(s) < 1e-12 ? 1 : (sin(M * PI * d) / (M * s)) ** 2; }, o = {}; for (let j = 0; j < M; j++) { const w = (K(th - j / M) + K(-th - j / M)) / 2, e = min(j, M - j); o[e] = (o[e] || 0) + w; } return Object.entries(o).map(([j, w]) => [sin(PI * j / M) ** 2, w]).sort((a, b) => a[0] - b[0]); }

  // u = sum a_k sin(k x) on 0..2 pi: da_k/dt = -nu k^2 a_k + sum_ij B[k][i,j] a_i a_j
  function sine(K, nu) { const B = []; for (let i = 1; i <= K; i++) for (let j = 1; j <= K; j++) { if (i + j <= K) B.push([i + j - 1, i - 1, j - 1, -j / 2]); if (i !== j) { const d = i - j; if (abs(d) <= K) B.push([abs(d) - 1, i - 1, j - 1, -j / 2 * (d > 0 ? 1 : -1)]); } } const D = range(K, k => -nu * (k + 1) ** 2); return { K, D, B, f: a => { const o = a.map((x, k) => D[k] * x); B.forEach(([k, i, j, b]) => { o[k] += b * a[i] * a[j]; }); return o; } }; }
  const rk = (f, y, T, n) => { const h = T / n, go = (a, b, c) => { const o = new Float64Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] + c * b[i]; return o; }; for (let s = 0; s < n; s++) { const a = f(y), b = f(go(y, a, h / 2)), c = f(go(y, b, h / 2)), d = f(go(y, c, h)), o = new Float64Array(y.length); for (let i = 0; i < y.length; i++) o[i] = y[i] + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]); y = o; } return y; };
  // products of degree m are stored once per sorted set of indices: the same solution as the full tensor, with fewer numbers
  function carleman(a0, { nu = 0.1, T = 1, order = 2, steps = 0 } = {}) {
    const K = a0.length, S = sine(K, nu), sets = [], id = {}; const make = (l, from, m) => { if (m === 0) { id[l.join()] = sets.length; sets.push(l); return; } for (let k = from; k < K; k++) make([...l, k], k, m - 1); }; for (let m = 1; m <= order; m++) make([], 0, m);
    const R = [], C = [], V = []; sets.forEach((l, r) => { V.push(sum(l.map(k => S.D[k]))); R.push(r); C.push(r); if (l.length < order) l.forEach((k, p) => { const rest = l.filter((_, q) => q !== p); S.B.forEach(([a, i, j, b]) => { if (a === k) { R.push(r); C.push(id[[...rest, i, j].sort((x, y) => x - y).join()]); V.push(b); } }); }); });
    const n = steps || max(60, Math.ceil(T * nu * K * K * order / 2)), f = y => { const o = new Float64Array(sets.length); for (let q = 0; q < R.length; q++) o[R[q]] += V[q] * y[C[q]]; return o; }, y0 = Float64Array.from(sets, l => l.reduce((s, k) => s * a0[k], 1));
    return { exact: Array.from(rk(a => Float64Array.from(S.f(Array.from(a))), Float64Array.from(a0), T, max(n, 200))), lin: Array.from(rk(f, y0, T, n)).slice(0, K), size: sum(range(order, m => K ** (m + 1))), S };
  }
  const wave = (a, x) => a.reduce((s, q, k) => s + q * sin((k + 1) * x), 0);

  // phi' = k+ phi(x - 1) + k- phi(x + 1), with k+- = (1 +- u) / 2: prepare the ancilla, shift by it, undo it, keep the result 0
  function spread(phi, { u = 0.2, T = 1 } = {}) { let a = phi.slice(), prob = 1; const N = a.length, P = [1]; for (let t = 0; t < T; t++) { const n0 = sum(a.map(x => x * x)), b = a.map((_, i) => (1 + u) / 2 * a[(i + N - 1) % N] + (1 - u) / 2 * a[(i + 1) % N]); prob *= sum(b.map(x => x * x)) / n0; a = b; P.push(prob); } return { phi: a, prob, P }; }

  // D1Q3 flow, f = rho w (1 + 3 c u + 9/2 c^2 u^2 - 3/2 u^2) with 1/rho replaced by 2 - rho, so the collision is quadratic after dropping cubic terms
  const W3 = [2 / 3, 1 / 6, 1 / 6], CX = [0, 1, -1];
  function lbm({ N = 16, tau = 0.8, amp = 0.1, T = 20, wave = 1 } = {}) {
    const Q = 3, n = N * Q, eq = (r, j) => W3.map((w, i) => w * (r + 3 * CX[i] * j + (4.5 * CX[i] ** 2 - 1.5) * j * j)), at = (x, i) => ((x + N) % N) * Q + i;
    let f = []; range(N, x => eq(1, amp * sin(2 * PI * wave * (x + 0.5) / N)).forEach(v => f.push(v)));
    const move = g => { const o = new Array(n); for (let x = 0; x < N; x++) for (let i = 0; i < Q; i++) o[at(x + CX[i], i)] = g[at(x, i)]; return o; }, hit = (g, sq) => { const o = g.slice(); for (let x = 0; x < N; x++) { const a = at(x, 0), r = g[a] + g[a + 1] + g[a + 2], j = g[a + 1] - g[a + 2]; for (let i = 0; i < Q; i++) o[a + i] = g[a + i] + (W3[i] * (r + 3 * CX[i] * j + (4.5 * CX[i] ** 2 - 1.5) * sq(x, j)) - g[a + i]) / tau; } return o; }, L = g => hit(g, () => 0);
    let one = f.slice(), two = f.slice(), F = f.map(a => f.map(b => a * b)); const vel = g => range(N, x => g[at(x, 1)] - g[at(x, 2)]), out = [{ t: 0, u: vel(f), one: vel(f), two: vel(f) }], err = (a, b) => sqrt(sum(a.map((v, i) => (v - b[i]) ** 2)) / sum(b.map(v => v * v)));
    for (let t = 1; t <= T; t++) { f = move(hit(f, (x, j) => j * j)); one = move(L(one)); const G = F; two = move(hit(two, x => { const p = at(x, 1), q = at(x, 2); return G[p][p] - 2 * G[p][q] + G[q][q]; })); F = F.map(r => move(L(r))); F = range(n, j => F.map(r => r[j])).map(c => move(L(c))); F = range(n, i => F.map(c => c[i])); out.push({ t, u: vel(f), one: vel(one), two: vel(two), rho: f }); }
    out.forEach(o => { o.e1 = err(o.one, o.u); o.e2 = err(o.two, o.u); }); return out;
  }
  return { profile, SHAPES, encode, shots, read, run, GATES, shiftGates, ampl, sine, carleman, wave, spread, lbm, rng, range, rk };
})();
if (typeof module !== 'undefined') module.exports = QC;
