/* The wake of wake.js from a few sensors. A sensor gives v' at one point of the grid. The basis is the proper orthogonal decomposition of
   one period, which has 12 modes: the mean and six harmonics were kept. Used by the section on sensors and its playground.
     SENS.modes, SENS.var      the modes (unit length) and the variance of the coefficient of each
     SENS.at(t)                the 12 coefficients at the time t in D/U
     SENS.rows(P, r)           the matrix from r coefficients to the sensors at P = [[i, j], ...]
     SENS.gain(P, r, s, prior) the matrix K from the values of the sensors to the coefficients: least squares, or with prior = true
                               weighted with the variances and the noise s (in U)
     SENS.error(P, r, s, K)    the error of the rebuilt field over a period, over all noise, as a fraction of the rms fluctuation. No random
                               numbers: the mean square of a linear estimate is known exactly
     SENS.step(dt)             the matrix that takes the 12 coefficients a time dt further
     SENS.pivots(p, r)         p places (at most 12) by a QR factorization with column pivoting of the first r modes, or of p modes if p is
                               larger: after as many places as modes nothing is left to decide by */
if (typeof module !== 'undefined' && module.exports) { globalThis.NU = require('./numerics.js'); globalThis.WAKE = require('./wake.js'); }
const SENS = (() => {
  const Z = WAKE, { sqrt, PI, cos, sin, floor, hypot } = Math, R = 12, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // POD of a whole period: X = H c(t) with c = cos, sin of the harmonics, whose mean squares are 1/2 and which are not correlated
  const G = range(R, i => range(R, j => NU.dot(Z.H[i], Z.H[j]) / 2)), E = NU.symmetric(G), lam = E.l;
  const modes = range(R, k => { const x = NU.mix(Z.H, range(R, i => E.V[i][k])), l = sqrt(NU.dot(x, x)); return x.map(v => v / l); }), va = range(R, k => lam[k]);
  const B = range(R, k => range(R, i => NU.dot(modes[k], Z.H[i]))), at = t => { const c = range(R, q => (q % 2 ? sin : cos)(2 * PI * (floor(q / 2) + 1) * Z.St * t)); return NU.mv(B, c); };
  const place = ([i, j]) => 2 * (j * Z.nx + i) + 1, all = va.reduce((a, b) => a + b, 0), rows = (P, r, from = 0) => P.map(q => range(r - from, k => modes[from + k][place(q)]));
  function gain(P, r, s = 0, prior = false) {
    const M = rows(P, r); if (prior) { const L = NU.t(M).map((q, k) => q.map(v => v * va[k])), C = NU.chol(NU.mul(M, L).map((q, i) => q.map((v, j) => v + (i === j ? s * s + 1e-9 * va[0] / Z.n : 0)))); return L.map(l => Array.from(NU.cholSolve(C, l))); }
    const { U, s: sv, V } = NU.svd(M), keep = sv.filter(x => x > 1e-9 * sv[0]).length; return range(r, k => range(P.length, i => { let z = 0; for (let q = 0; q < keep; q++) z += V[q][k] * U[q][i] / sv[q]; return z; }));      // the smallest solution if the sensors do not fix all coefficients
  }
  function parts(P, r, s, K) {          // mean squares: modes left out, coefficients that the sensors do not see or see wrongly, noise
    const A = NU.mul(K, rows(P, R)); let left = 0, wrong = 0, noise = 0; for (let k = r; k < R; k++) left += va[k]; A.forEach((q, i) => q.forEach((v, k) => { wrong += (v - (i === k ? 1 : 0)) ** 2 * va[k]; })); K.forEach(q => q.forEach(v => { noise += v * v * s * s; })); return { left: left / all, wrong: wrong / all, noise: noise / all };
  }
  const error = (P, r, s, K = gain(P, r, s)) => { const e = parts(P, r, s, K); return sqrt(e.left + e.wrong + e.noise); };
  function step(dt) {                 // c turns by the angle k w dt, a = B c, and B B' / 2 is the diagonal matrix of the variances
    const c = range(R, () => range(R, () => 0)); for (let k = 0; k < 6; k++) { const w = 2 * PI * (k + 1) * Z.St * dt; c[2 * k][2 * k] = c[2 * k + 1][2 * k + 1] = cos(w); c[2 * k][2 * k + 1] = -sin(w); c[2 * k + 1][2 * k] = sin(w); }
    return NU.mul(NU.mul(B, c), range(R, i => range(R, k => B[k][i] / 2 / va[k])));
  }
  const solid = ([i, j]) => hypot(Z.x0 + i * Z.h, Z.y0 + j * Z.h) < 0.55, free = range(Z.n, q => [q % Z.nx, floor(q / Z.nx)]).filter(q => !solid(q)), pivots = (p, r) => NU.pivots(rows(free, Math.min(R, Math.max(p, r))), Math.min(p, R)).map(i => free[i]);
  /* Kalman filter: the coefficients of r modes from the values y[n] at the times n dt of the sensors P with the noise s. The model may be
     wrong by q times the standard deviation of each coefficient in every step. trust[n] = the root of the expected mean square error. */
  function filter(P, r, s, dt, y, q = 0.01) {
    const A = step(dt).slice(0, r).map(a => a.slice(0, r)), At = NU.t(A), M = rows(P, r), Mt = NU.t(M), eye = range(r, i => range(r, j => +(i === j))), out = [], trust = []; let a = new Array(r).fill(0), C = eye.map((e, i) => e.map(v => v * va[i]));
    y.forEach((z, n) => {
      if (n) { a = NU.mv(A, a); C = NU.mul(NU.mul(A, C), At).map((c, i) => c.map((v, j) => v + (i === j ? q * q * va[i] : 0))); }
      const CM = NU.mul(C, Mt), L = NU.chol(NU.mul(M, CM).map((c, i) => c.map((v, j) => v + (i === j ? s * s : 0)))), K = CM.map(c => Array.from(NU.cholSolve(L, c))), e = NU.mv(M, a).map((v, i) => z[i] - v);
      a = a.map((v, k) => v + K[k].reduce((b, w, i) => b + w * e[i], 0)); C = NU.mul(eye.map((c, i) => c.map((v, j) => v - K[i].reduce((b, w, m) => b + w * M[m][j], 0))), C); out.push(a); trust.push(sqrt(C.reduce((b, c, i) => b + c[i], 0) / all));
    }); return { a: out, trust };
  }
  const miss = (a, t) => { const x = at(t); return sqrt(x.reduce((s, v, k) => s + (v - (a[k] || 0)) ** 2, 0) / all); };      // error of one estimate at one time
  return { modes, filter, miss, var: va, all, at, rows, gain, parts, error, step, pivots, place, free, solid, R };
})();
if (typeof module !== 'undefined') module.exports = SENS;
