/* Neural networks with any number of layers, tanh between them and none after the last. Used by the sections on neural networks and on surrogate
   models. All weights are in one list m.p: for each layer the matrix by rows, then the vector b.
     MLP.make([1, 4, 1], seed)     random weights: { n, p }, n = the numbers of units, first the inputs, last the outputs
     MLP.run(m, x)                 the outputs for the inputs x                    MLP.layers(m, x)   the values after every layer
     MLP.back(m, x, e)             the chain rule from the output back: for e = dJ/dy, { g, x } = dJ/dp and dJ/dx
     MLP.loss(m, X, Y)             the mean squared error, summed over the outputs
     MLP.fit(m, X, Y, n, decay)    n steps of the Levenberg-Marquardt method; changes m.p and returns the losses. For few weights
     MLP.descend(m, X, Y, { n, rate, adam, each })   n steps of gradient descent, or of Adam, on all points; each(k, m) is called before step k */
if (typeof module !== 'undefined' && module.exports) globalThis.NU = require('./numerics.js');
const MLP = (() => {
  const { tanh, sqrt, max } = Math;
  const count = n => n.slice(1).reduce((s, v, i) => s + v * (n[i] + 1), 0);
  function make(n, seed = 1, wide = 1) { const g = NU.normal(seed), p = []; for (let l = 1; l < n.length; l++) { const last = l === n.length - 1; for (let i = 0; i < n[l] * n[l - 1]; i++) p.push(g() * (last ? 1 / sqrt(n[l - 1]) : wide / sqrt(n[l - 1]))); for (let i = 0; i < n[l]; i++) p.push(last ? 0 : wide * g()); } return { n, p }; }
  function layers({ n, p }, x) { const out = [x]; let o = 0; for (let l = 1; l < n.length; l++) { const a = out[l - 1], r = n[l], c = n[l - 1], y = new Array(r); for (let i = 0; i < r; i++) { let s = p[o + r * c + i]; for (let j = 0; j < c; j++) s += p[o + i * c + j] * a[j]; y[i] = l < n.length - 1 ? tanh(s) : s; } o += r * (c + 1); out.push(y); } return out; }
  const run = (m, x) => { const L = layers(m, x); return L[L.length - 1]; };
  function back(m, x, e, L = layers(m, x)) {
    const { n, p } = m, g = new Float64Array(p.length); let o = p.length, d = e;
    for (let l = n.length - 1; l > 0; l--) { const r = n[l], c = n[l - 1], a = L[l - 1]; o -= r * (c + 1); const q = l < n.length - 1 ? d.map((v, i) => v * (1 - L[l][i] ** 2)) : d, b = new Array(c).fill(0); for (let i = 0; i < r; i++) { g[o + r * c + i] = q[i]; for (let j = 0; j < c; j++) { g[o + i * c + j] = q[i] * a[j]; b[j] += q[i] * p[o + i * c + j]; } } d = b; } return { g, x: d };
  }
  const loss = (m, X, Y) => X.reduce((s, x, i) => s + run(m, x).reduce((q, v, k) => q + (v - Y[i][k]) ** 2, 0), 0) / X.length;
  function fit(m, X, Y, n, decay = 1e-4) {
    const N = m.p.length, q = m.n[m.n.length - 1], cost = () => loss(m, X, Y) * X.length + decay * m.p.reduce((s, v) => s + v * v, 0), out = [loss(m, X, Y)]; let mu = 1, e = cost();
    for (let k = 0; k < n; k++) {
      const G = Array.from({ length: N }, () => new Float64Array(N)), g = new Float64Array(N);
      X.forEach((x, i) => { const L = layers(m, x), y = L[L.length - 1]; for (let c = 0; c < q; c++) { const J = back(m, x, y.map((_, a) => +(a === c)), L).g, r = Y[i][c] - y[c]; for (let a = 0; a < N; a++) { const v = J[a]; if (!v) continue; g[a] += v * r; const R = G[a]; for (let b = 0; b <= a; b++) R[b] += v * J[b]; } } });
      for (let a = 0; a < N; a++) { g[a] -= decay * m.p[a]; G[a][a] += decay; for (let b = 0; b < a; b++) G[b][a] = G[a][b]; }
      let ok = false; for (let t = 0; t < 14 && !ok; t++) { const A = G.map((r, i) => { const z = Float64Array.from(r); z[i] += mu; return z; }), s = NU.cholSolve(NU.chol(A), g), old = m.p; m.p = old.map((v, i) => v + s[i]); const f = cost(); if (f < e) { e = f; ok = true; mu = max(1e-9, mu / 3); } else { m.p = old; mu *= 4; } }
      out.push(loss(m, X, Y)); if (!ok) break;
    } return out;
  }
  function descend(m, X, Y, { n, rate, adam = false, each }) {
    const N = m.p.length, a = new Float64Array(N), b = new Float64Array(N); m.p = Float64Array.from(m.p);
    for (let k = 0; k <= n; k++) { if (each) each(k, m); if (k === n) break; const g = new Float64Array(N); X.forEach((x, i) => { const L = layers(m, x), q = back(m, x, L[L.length - 1].map((v, c) => 2 * (v - Y[i][c]) / X.length), L).g; for (let j = 0; j < N; j++) g[j] += q[j]; });
      for (let j = 0; j < N; j++) { if (adam) { a[j] = 0.9 * a[j] + 0.1 * g[j]; b[j] = 0.999 * b[j] + 0.001 * g[j] * g[j]; m.p[j] -= rate * (a[j] / (1 - 0.9 ** (k + 1))) / (sqrt(b[j] / (1 - 0.999 ** (k + 1))) + 1e-8); } else m.p[j] -= rate * g[j]; } } return m;
  }
  return { make, count, run, layers, back, loss, fit, descend };
})();
if (typeof module !== 'undefined') module.exports = MLP;
