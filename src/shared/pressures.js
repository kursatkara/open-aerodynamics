/* Pressure distributions of one airfoil at many angles of attack as a matrix: a row for each panel, a column for each angle. From the
   panel method of airfoil.js. Used by the section on the SVD and its playground.
     PRES.matrix({ m, p, t, a0, a1, step, noise, N })   { X, x, up, A }: X = rows, x = x/c of each row, up = upper side, A = the angles in degrees
     PRES.center(X)       { M, mean }: the matrix without the mean of each row
     PRES.threshold(m, n, s)     Gavish and Donoho's threshold for noise with the standard deviation s, m >= n */
if (typeof module !== 'undefined' && module.exports) { globalThis.AF = require('./airfoil.js'); globalThis.NU = require('./numerics.js'); }
const PRES = (() => {
  const D = Math.PI / 180, { sqrt, max, min } = Math, solved = {};
  function matrix({ m = 0.02, p = 0.4, t = 0.12, a0 = -4, a1 = 12, step = 1, noise = 0, N = 100 }) {
    const key = [m, p, t, N].join(), B = solved[key] || (solved[key] = AF.panels(AF.naca(m, p, t).outline(N))), A = []; for (let a = a0; a <= a1 + 1e-9; a += step) A.push(a);
    const one = B.at(0).mid;
    const cols = A.map(a => B.at(a * D).mid.map(q => q.cp)), g = NU.normal(7), X = one.map((_, i) => cols.map(c => c[i])); if (noise) X.forEach(r => r.forEach((v, j) => { r[j] = v + noise * g(); }));
    return { X, x: one.map(q => q.x), up: one.map(q => q.up), A, y: one.map(q => q.y) };
  }
  const center = X => { const mean = X.map(r => r.reduce((s, v) => s + v, 0) / r.length); return { M: X.map((r, i) => r.map(v => v - mean[i])), mean }; };
  const omega = b => sqrt(2 * (b + 1) + 8 * b / (b + 1 + sqrt(b * b + 14 * b + 1))), threshold = (m, n, s) => omega(min(m, n) / max(m, n)) * sqrt(max(m, n)) * s;
  return { matrix, center, omega, threshold };
})();
if (typeof module !== 'undefined') module.exports = PRES;
