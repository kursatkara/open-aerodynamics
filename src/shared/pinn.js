/* Physics-informed networks in one variable: u(x) = sum v tanh(w x + b) + c, whose derivatives are known in closed form. Used by the section on
   physics-informed networks and its playground.
     PINN.make(h, seed, wide, q)   random weights for h units and x in about -1..1; q = first values of unknown coefficients of the equation
     PINN.at(m, x)                 [u, u', u'']
     PINN.fit(m, terms, n)         n steps of the Levenberg-Marquardt method on a sum of squares; returns the sums. Each term is { x, of }: of(u, u', u'', q)
                                   gives { r, d: [dr/du, dr/du', dr/du''], q: [dr/dq, ...] }, r already times the square root of its weight */
if (typeof module !== 'undefined' && module.exports) globalThis.NU = require('./numerics.js');
const PINN = (() => {
  const { tanh, max } = Math;
  function make(h, seed = 1, wide = 2, q = []) { const g = NU.normal(seed), r = NU.random(seed + 100), p = []; for (let i = 0; i < h; i++) p.push(wide * (1 + 0.5 * g())); for (let i = 0; i < h; i++) p.push(-p[i] * (2 * r() - 1)); for (let i = 0; i < h; i++) p.push(g() / h); p.push(0); return { h, p: [...p, ...q], q: q.length }; }
  // value, two derivatives, and their derivatives for all weights (written into room, if it is given)
  function full({ h, p }, x, want, room) {
    const u = [p[3 * h], 0, 0], n = p.length, J = want && (room || [new Float64Array(n), new Float64Array(n), new Float64Array(n)]); if (room) room.forEach(q => q.fill(0)); if (J) J[0][3 * h] = 1;
    for (let i = 0; i < h; i++) {
      const w = p[i], v = p[2 * h + i], t = tanh(w * x + p[h + i]), a = 1 - t * t, b = -2 * t * a, c = a * (6 * t * t - 2);      // tanh and its three derivatives
      u[0] += v * t; u[1] += v * w * a; u[2] += v * w * w * b; if (!J) continue;
      J[0][2 * h + i] = t; J[1][2 * h + i] = w * a; J[2][2 * h + i] = w * w * b;
      J[0][h + i] = v * a; J[1][h + i] = v * w * b; J[2][h + i] = v * w * w * c;
      J[0][i] = v * a * x; J[1][i] = v * (a + w * x * b); J[2][i] = v * (2 * w * b + w * w * x * c);
    } return { u, J };
  }
  const at = (m, x) => full(m, x).u, coef = m => m.p.slice(3 * m.h + 1), cost = (m, T) => T.reduce((s, t) => { const u = at(m, t.x); return s + t.of(u[0], u[1], u[2], coef(m)).r ** 2; }, 0);
  function fit(m, T, n, state = {}) {
    const N = m.p.length; let mu = state.mu || 1, e = cost(m, T); const out = [e];
    for (let k = 0; k < n; k++) {
      const G = Array.from({ length: N }, () => new Float64Array(N)), g = new Float64Array(N), r = new Float64Array(N), q = coef(m), room = [0, 1, 2].map(() => new Float64Array(N));
      for (const t of T) { const { u, J } = full(m, t.x, true, room), z = t.of(u[0], u[1], u[2], q); r.fill(0); for (let a = 0; a < N; a++) r[a] = z.d[0] * J[0][a] + z.d[1] * J[1][a] + z.d[2] * J[2][a]; if (z.q) z.q.forEach((v, i) => { r[3 * m.h + 1 + i] += v; }); for (let a = 0; a < N; a++) { const v = r[a]; if (!v) continue; g[a] -= v * z.r; const R = G[a]; for (let b = 0; b <= a; b++) R[b] += v * r[b]; } }
      for (let a = 0; a < N; a++) { G[a][a] += 1e-12; for (let b = 0; b < a; b++) G[b][a] = G[a][b]; }
      let ok = false; for (let t = 0; t < 16 && !ok; t++) { let s; try { s = NU.cholSolve(NU.chol(G.map((r, i) => { const z = Float64Array.from(r); z[i] += mu; return z; })), g); } catch (_) { mu *= 4; continue; } const old = m.p; m.p = old.map((v, i) => v + s[i]); const f = cost(m, T); if (f < e) { e = f; ok = true; mu = max(1e-10, mu / 3); } else { m.p = old; mu *= 4; } }
      out.push(e); if (!ok) break;
    } state.mu = mu; return out;
  }
  return { make, at, full, fit, coef, cost };
})();
if (typeof module !== 'undefined') module.exports = PINN;
