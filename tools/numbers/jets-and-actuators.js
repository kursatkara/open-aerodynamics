/* Checks of the section on jets and actuators: the jet flap again with another method (series on the airfoil, jet as a curve that is found by
   iteration of its slope at given points), and hand values. */
module.exports = ({ CT, near, num, shown, answers }) => {
  const { PI, sqrt, cos, sin, abs } = Math, RD = PI / 180;
  /* Glauert on the plate, γ/V = 2[A0 (1+cosθ)/sinθ + Σ An sin nθ], and the singular term of a jet angle at the trailing edge; the jet sheet has the slope as
     unknown at its nodes, γ = (cμ/2) dz'/dx constant on each piece. Conditions by least squares at the plate points and at the middle of the pieces */
  const solve = (cmu, al, de) => {
    const NA = 24, M = 90, X = [1]; let d = 2e-4 * Math.min(1, cmu), g = 1.13; for (let i = 0; i < M; i++) { X.push(X[i] + d); d = Math.min(d * g, 1.5); } const NP = 60, n = NA + 1 + M, rows = [], rhs = [];
    const plate = (k, x) => { const m = 1200; let s = 0; for (let i = 0; i < m; i++) { const t = PI * (i + 0.5) / m, xi = (1 - cos(t)) / 2, ga = k === 0 ? 2 * (1 + cos(t)) : 2 * sin(k * t) * sin(t); s += ga / (x - xi) * PI / m / 2; } return s / 2 / PI; }, piece = (j, x) => Math.log(abs((x - X[j]) / (x - X[j + 1]))) / 2 / PI;      // ∫dξ/(x-ξ) = ln|(x-a)/(x-b)|
    const add = (x, on) => { const r = new Array(n).fill(0); if (on < 0) { const t = Math.acos(1 - 2 * x); r[0] = 1; for (let k = 1; k <= NA; k++) r[k] = -cos(k * t); } else for (let k = 0; k <= NA; k++) r[k] = plate(k, x); for (let j = 0; j < M; j++) { const w = X[j + 1] - X[j]; r[NA + 1 + j] = cmu / 2 / w * piece(j, x); if (on >= 0) r[NA + 1 + j] += j < on ? 1 : j === on ? 0.5 : 0; } rows.push(r); rhs.push(on < 0 ? al : al + de); };
    for (let i = 0; i < NP; i++) add((1 - cos(PI * (i + 0.5) / NP)) / 2, -1); for (let j = 0; j < M; j++) add((X[j] + X[j + 1]) / 2, j);
    // normal equations with Gauss elimination; unknown of a piece: the change of slope over it
    const A = Array.from({ length: n }, (_, i) => { const r = new Array(n + 1).fill(0); for (let k = 0; k < rows.length; k++) { const q = rows[k][i]; if (q) { for (let j = 0; j < n; j++) r[j] += q * rows[k][j]; r[n] += q * rhs[k]; } } return r; });
    for (let c = 0; c < n; c++) { let b = c; for (let r = c + 1; r < n; r++) if (abs(A[r][c]) > abs(A[b][c])) b = r; [A[c], A[b]] = [A[b], A[c]]; for (let r = c + 1; r < n; r++) { const q = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= q * A[c][k]; } } const x = new Array(n); for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
    return 2 * PI * (x[0] + x[1] / 2) + cmu * (al + de); };
  near(num('e2.cl'), solve(1, 0, 45 * RD), 0.06, 'jet flap at 45°'); near(num('e2.la'), solve(1, 1, 0), 0.12, 'slope of the lift'); near(num('e2.g'), solve(1, 0, 45 * RD) / (PI / 4), 0.09, 'gain');
  shown('e2.s', 2 * sqrt(PI * 1.290) * PI / 4); shown('e2.ld', 2 * sqrt(PI * 1.290)); shown('e2.la', 2 * PI * 1.370); shown('e2.r', PI / 4);
  { let m = 0; [0.5, 1, 2, 3, 4].forEach(c => { const s = 2 * sqrt(PI * c * (1 + 0.151 * sqrt(c) + 0.139 * c)); m = Math.max(m, abs(CT.jet(c).ld / s - 1)); }); shown('t.err', 100 * m); shown('t.err1', 100 * (1 - CT.jet(0.1).ld / (2 * sqrt(0.1 * PI * (1 + 0.151 * sqrt(0.1) + 0.0139))))); }
  shown('e1.m', 0.24); shown('e1.J', 48); shown('e1.q', 2160); shown('e1.c', 48 / 2160); shown('e1.P', 0.24 * 4e4 / 2e3); shown('e1.def', 8.64); shown('e1.ex', 0.24 * 140); near(num('e1.cP'), 48 / 2160 / 2 * 200 / 60, 6e-4, 'power coefficient');
  shown('e3.dp', 2400); shown('e3.cp', 2400 / 2160);
  [0.0025, 0.005, 0.01].forEach((q, i) => shown('f.m' + i, q * 453.592)); shown('f.k', 263.5 / 4.53592); shown('f.22', 6.804); near(65.9 / 1.13398, 263.5 / 4.53592, 0.1, 'proportional');
  { const T = 293 - (0.627 * 330.3) ** 2 / 2 / 1004.5; const U = 0.627 * sqrt(1.4 * 287 * T); near(num('e4.U'), U, 1.1, 'speed in the throat'); shown('e4.St', 350 * 0.00635 / U); near(num('e4.n'), U / 350 / 0.00635, 0.7, 'widths'); }
  shown('p1.J', 38.4); shown('p1.U', 200); shown('p1.m', 0.192); shown('p2.la', 2 * PI * (1 + 0.151 * sqrt(0.5) + 0.1095)); shown('p2.ld', 2 * sqrt(PI / 2 * (1 + 0.151 * sqrt(0.5) + 0.0695)));
  const c2 = 2 * PI * (1 + 0.151 * sqrt(0.5) + 0.1095) * 4 * RD + 2 * sqrt(PI / 2 * (1 + 0.151 * sqrt(0.5) + 0.0695)) * 30 * RD; shown('p2.cl', c2); shown('p2.r', 17 * RD);
  shown('p3.R', 20); shown('p3.b', 30 / 1.2 / 22.5); shown('p4.f', 263.5 / 4.53592 * 3); shown('p4.F', 263.5 / 4.53592 * 3 / 200); shown('p5.cl', 0.4 * sqrt(PI) * 40 * RD); shown('p5.g', 10 * sqrt(PI)); shown('p6.a', 600 / 7); shown('p6.b', 300 / 7);
  answers([[200, 0.192], [c2, 17 * RD], [20, 30 / 1.2 / 22.5], [174, 0.87], [0.4 * sqrt(PI) * 40 * RD, 10 * sqrt(PI)], [600 / 7, 300 / 7]], 3e-3);
};
