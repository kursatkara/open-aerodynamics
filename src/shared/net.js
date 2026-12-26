/* A small autoencoder: inputs, one hidden layer with tanh, the code, one hidden layer with tanh, outputs. Used by the section on autoencoders.
     NET.make(d, h, c, seed)        random weights for d inputs, h hidden units and c codes: { d, h, c, p }, p = all weights in one list
     NET.encode(m, x), NET.decode(m, z), NET.run(m, x)      lists of numbers
     NET.train(m, X, n, decay)      n steps of the Levenberg-Marquardt method on the sum of squares over the points X; returns the losses
                                    (mean squared error per point), and changes m.p
     NET.loss(m, X) */
if (typeof module !== 'undefined' && module.exports) globalThis.NU = require('./numerics.js');
const NET = (() => {
  const { tanh, sqrt, max } = Math;
  // order of the weights: W1 (h x d), b1, W2 (c x h), b2, W3 (h x c), b3, W4 (d x h), b4
  const make = (d, h, c, seed = 1) => { const g = NU.normal(seed), p = [], put = (r, s, k) => { for (let i = 0; i < r * s; i++) p.push(k * g()); }; put(h, d, 1); put(h, 1, 0.5); put(c, h, 1 / sqrt(h)); put(c, 1, 0); put(h, c, 1); put(h, 1, 0.5); put(d, h, 1 / sqrt(h)); put(d, 1, 0); return { d, h, c, p }; };
  const spots = ({ d, h, c }) => { const n = [h * d, h, c * h, c, h * c, h, d * h, d], o = [0]; n.forEach(v => o.push(o[o.length - 1] + v)); return o; };
  const layer = (p, at, bt, r, s, x) => Array.from({ length: r }, (_, i) => { let q = p[bt + i]; for (let j = 0; j < s; j++) q += p[at + i * s + j] * x[j]; return q; });
  const encode = (m, x) => { const o = spots(m); return layer(m.p, o[2], o[3], m.c, m.h, layer(m.p, o[0], o[1], m.h, m.d, x).map(tanh)); }, decode = (m, z) => { const o = spots(m); return layer(m.p, o[6], o[7], m.d, m.h, layer(m.p, o[4], o[5], m.h, m.c, z).map(tanh)); }, run = (m, x) => decode(m, encode(m, x)), loss = (m, X) => X.reduce((s, x) => s + run(m, x).reduce((q, v, i) => q + (v - x[i]) ** 2, 0), 0) / X.length;
  function system(m, X, decay) {       // J^T J, J^T r with the rows of J by the chain rule from the output back
    const { d, h, c, p } = m, o = spots(m), n = p.length, G = Array.from({ length: n }, () => new Float64Array(n)), g = new Float64Array(n);
    for (const x of X) {
      const a = layer(p, o[0], o[1], h, d, x).map(tanh), z = layer(p, o[2], o[3], c, h, a), b = layer(p, o[4], o[5], h, c, z).map(tanh), y = layer(p, o[6], o[7], d, h, b);
      for (let k = 0; k < d; k++) {
        const J = new Float64Array(n), e = x[k] - y[k]; for (let i = 0; i < h; i++) J[o[6] + k * h + i] = b[i]; J[o[7] + k] = 1; const dz = new Float64Array(c), da = new Float64Array(h);
        for (let i = 0; i < h; i++) { const s = p[o[6] + k * h + i] * (1 - b[i] * b[i]); J[o[5] + i] = s; for (let j = 0; j < c; j++) { J[o[4] + i * c + j] = s * z[j]; dz[j] += s * p[o[4] + i * c + j]; } }
        for (let j = 0; j < c; j++) { J[o[3] + j] = dz[j]; for (let i = 0; i < h; i++) { J[o[2] + j * h + i] = dz[j] * a[i]; da[i] += dz[j] * p[o[2] + j * h + i]; } }
        for (let i = 0; i < h; i++) { const s = da[i] * (1 - a[i] * a[i]); J[o[1] + i] = s; for (let j = 0; j < d; j++) J[o[0] + i * d + j] = s * x[j]; }
        for (let i = 0; i < n; i++) { if (!J[i]) continue; g[i] += J[i] * e; const r = G[i]; for (let j = 0; j <= i; j++) r[j] += J[i] * J[j]; }
      }
    }
    for (let i = 0; i < n; i++) { g[i] -= decay * p[i]; G[i][i] += decay; for (let j = 0; j < i; j++) G[j][i] = G[i][j]; } return { G, g };
  }
  function train(m, X, n, decay = 1e-4) {
    const cost = () => loss(m, X) * X.length + decay * m.p.reduce((s, v) => s + v * v, 0), L = [loss(m, X)]; let mu = 1, e = cost();
    for (let k = 0; k < n; k++) { const { G, g } = system(m, X, decay); let ok = false; for (let t = 0; t < 12 && !ok; t++) { const A = G.map((r, i) => { const q = Float64Array.from(r); q[i] += mu; return q; }), s = NU.cholSolve(NU.chol(A), g), old = m.p; m.p = old.map((v, i) => v + s[i]); const f = cost(); if (f < e) { e = f; ok = true; mu = max(1e-9, mu / 3); } else { m.p = old; mu *= 4; } } L.push(loss(m, X)); if (!ok) break; } return L;
  }
  return { make, encode, decode, run, train, loss, spots };
})();
if (typeof module !== 'undefined') module.exports = NET;
