/* Every number quoted in the notes, the slides and the solutions, computed here and written as {{v:name}} in section.html and
   practice.json. tools/numbers/normal-shock-waves.js compares them with independent calculations. */
module.exports = ({ GAS, FIG }) => {
  const { f, ns: { NS, tube, paths, root } } = FIG, { sqrt, log, PI } = Math, v = {}, put = (k, x, d) => { v[k] = f(x, d); }, a = T => sqrt(1.4 * 287 * T), p0 = M => GAS.p0p(M, 1.4), T0 = M => 1 + 0.2 * M * M, pit = M => GAS.pitot(M, 1.4);
  { const M = 2.4, n = NS(M); put('e1.M2', n.Mn2, 4); put('e1.p', n.p21, 3); put('e1.r', n.r21, 3); put('e1.T', n.T21, 3); put('e1.p2', 20 * n.p21, 1); put('e1.T2', 220 * n.T21, 0); put('e1.u1', M * a(220), 0); put('e1.u2', M * a(220) / n.r21, 0); put('e1.p0', n.p0r, 4); put('e1.loss', 100 * (1 - n.p0r), 0); put('e1.ds', -287 * log(n.p0r), 1); put('e1.a2', a(220 * n.T21), 0); put('e1.p01', 20 * p0(M), 0); put('e1.p02', 20 * p0(M) * n.p0r, 0); }      // example 1
  put('w.12', 100 * (1 - NS(1.2).p0r), 1); put('w.13', 100 * (1 - NS(1.3).p0r), 1); put('w.2', 100 * (1 - NS(2).p0r), 0); put('w.4', 100 * (1 - NS(4).p0r), 0); put('w.p12', NS(1.2).p21, 2);
  { const r = 5, rho = (1 + 6 * r) / (6 + r), ts = r ** (2 / 7); put('e2.r', rho, 3); put('e2.T', r / rho, 3); put('e2.rs', r ** (1 / 1.4), 3); put('e2.Ts', ts, 3); put('e2.dT', 300 * r / rho, 0); put('e2.dTs', 300 * ts, 0); put('e2.M', sqrt(1 + 6 / 7 * (r - 1)), 3); put('e2.eta', 100 * (ts - 1) / (r / rho - 1), 0); }      // example 2
  { const r = 110 / 12, M = root(m => pit(m) - r, 1, 6), wrong = sqrt(5 * (r ** (2 / 7) - 1)); put('e3.r', r, 3); put('e3.M', M, 3); put('e3.V', M * a(216.7), 0); put('e3.w', wrong, 3); put('e3.err', 100 * (1 - wrong / M), 1); put('pit1', pit(1), 3); }      // example 3
  { const r = 1 + 50 / 101.3, M = sqrt(1 + 6 / 7 * (r - 1)), A = a(288), u = A / 1.2 * (M - 1 / M); put('e4.r', r, 4); put('e4.M', M, 3); put('e4.W', M * A, 0); put('e4.u', u, 0); put('e4.T', 288 * NS(M).T21, 0); put('e4.a', A, 1); put('e4.kmh', 3.6 * u, 0); put('e4.5', (8 * r - 1) / (r + 6) * r * 101.3 - 101.3, 0); }      // example 4: blast
  { const q = tube(10, 1); put('e5.r', q.r, 3); put('e5.M', q.W, 3); put('e5.u', q.u, 3); put('e5.T2', 300 * q.T2, 0); put('e5.T3', 300 * q.T3, 0); put('e5.W', q.W * a(300), 0); put('e5.b', 1 - 0.2 * q.u, 4); put('e5.up', q.u * a(300), 0); put('e5.p5', q.r * q.r5, 2); }      // example 5: shock tube
  { put('g.d15', paths(1.5), 1); put('g.d11', paths(1.1), 0); put('g.d2', paths(2), 1); const mu = 1.79e-5, l = mu / 101325 * sqrt(PI * 287 * 288 / 2); put('g.l', l * 1e9, 0); put('g.um', paths(2) * l * 1e6, 2); }
  { const n = NS(2); put('d.r', n.r21, 3); put('d.p', n.p21, 1); put('d.T', n.T21, 4); put('d.M2', n.Mn2 ** 2, 4); put('d.M', n.Mn2, 3); }      // the steps between
  /* practice */
  { const n = NS(1.8); put('p1.M', n.Mn2, 4); put('p1.p', 30 * n.p21, 1); put('p1.pr', n.p21, 3); put('p1.Tr', n.T21, 3); put('p1.T', 230 * n.T21, 1); }
  { const M = sqrt(1 + 6 / 7 * 2.5); put('p2.M', M, 3); put('p2.l', 100 * (1 - NS(M).p0r), 1); put('p2.p0', NS(M).p0r, 4); }
  { const M = root(m => pit(m) - 8, 1, 6); put('p3.M', M, 3); put('p3.a', pit(2.4), 2); put('p3.b', pit(2.5), 2); }
  { const A = a(300), M = 500 / A, n = NS(M); put('p4.a', A, 1); put('p4.M', M, 3); put('p4.dp', 100 * (n.p21 - 1), 1); put('p4.u', 500 * (1 - 1 / n.r21), 1); put('p4.r', n.r21, 3); }
  { const r = Math.exp(-120 / 287), M = root(m => NS(m).p0r - r, 1, 5); put('p5.r', r, 4); put('p5.M', M, 3); }
  { const r = NS(1.5).p21, q = (8 * r - 1) / (r + 6); put('p6.r', r, 3); put('p6.q', q, 3); put('p6.p5', r * q, 2); put('p6.lin', 2 * (r - 1) + 1, 2); }
  { const e = -log(NS(1.1).p0r), w = 2.8 / 3 / 5.76 * (1.21 - 1) ** 3; put('p7.e', 1000 * e, 3); put('p7.w', 1000 * w, 3); put('p7.d', 100 * (w / e - 1), 0); }
  { const M = 1.2, T = 288, rho = 101325 / 287 / T, u1 = M * a(T), du = u1 * (1 - 1 / NS(M).r21), d = 32 * 1.4 / 3 / 2.4 * 1.79e-5 / rho / du; put('p8.rho', rho, 3); put('p8.u', u1, 1); put('p8.du', du, 1); put('p8.d', d * 1e6, 2); put('p8.x', paths(1.2), 1); put('p8.n', d / (1.79e-5 / 101325 * sqrt(PI * 287 * T / 2)), 0); }
  return v;
};
