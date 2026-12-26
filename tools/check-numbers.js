#!/usr/bin/env node
/* Compares the numbers on the pages with independent calculations: the coefficients of thin airfoil theory by numerical integration,
   the lift and the moment from the load itself, the fundamental equation at points of the chord, and the answers of the practice
   problems by a route other than that of numbers.js. */
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..'), dir = path.join(ROOT, 'src/sections/thin-airfoil-theory');
const AF = require('../src/shared/airfoil.js'), FIG = require('../src/shared/fig.js'); vm.runInNewContext(fs.readFileSync(path.join(dir, 'figures.js'), 'utf8'), { FIG, AF, Math, isFinite, Object, Array });
const v = require(path.join(dir, 'numbers.js'))({ AF, FIG }), P = JSON.parse(fs.readFileSync(path.join(dir, 'practice.json'), 'utf8')), { PI, sin, cos, sqrt, abs, acos } = Math, D = PI / 180, bad = []; let n = 0;
const near = (a, b, tol, t) => { n++; if (!(abs(a - b) <= tol)) bad.push(`${t}: ${a}, expected ${b}`); }, num = k => { if (!(k in v)) throw new Error('no number ' + k); return parseFloat(v[k].replace('−', '-')); };
// a printed number has to be the value rounded to its digits
const shown = (k, x) => { const d = (v[k].split('.')[1] || '').length; near(num(k), x, 0.501 * 10 ** -d, k); };
const mid = (f, a, b, N = 4000) => { let s = 0; const h = (b - a) / N; for (let i = 0; i < N; i++) s += f(a + (i + 0.5) * h); return s * h; };
// coefficients of a camber line with the slope s(X), split at the angle k where the slope may jump
function fourier(s, k = PI / 2) { const I = g => mid(t => g(t) * s((1 - cos(t)) / 2), 0, k) + mid(t => g(t) * s((1 - cos(t)) / 2), k, PI), J = m => 2 / PI * I(t => cos(m * t)); return { I0: I(() => 1) / PI, A1: J(1), A2: J(2), a0: -I(t => cos(t) - 1) / PI }; }
const naca = (m, p) => X => (X < p ? 2 * m / p ** 2 * (p - X) : 2 * m / (1 - p) ** 2 * (p - X)), th = X => acos(1 - 2 * X);

for (const [m, p] of [[0.02, 0.4], [0.04, 0.3], [0.06, 0.7]]) for (const a of [-3, 4, 9]) {
  const F = fourier(naca(m, p), th(p)), T = AF.thin(a * D, m, p), A0 = a * D - F.I0; near(T.A[0], A0, 1e-6, 'A0'); near(T.A[1], F.A1, 1e-6, 'A1'); near(T.A[2], F.A2, 1e-6, 'A2'); near(T.a0, F.a0, 1e-6, 'zero-lift angle'); near(T.cl, PI * (2 * A0 + F.A1), 1e-6, 'cl'); near(T.cm, PI / 4 * (F.A2 - F.A1), 1e-6, 'cm');
  // the load integrated along the chord gives the same lift and moment, and it satisfies the fundamental equation
  const g = t => T.gamma(t) * sin(t), cl = mid(g, 1e-9, PI - 1e-9), mle = -mid(t => g(t) * (1 - cos(t)) / 2, 1e-9, PI - 1e-9); near(cl, T.cl, 3e-3, 'lift from the load'); near(mle + cl / 4, T.cm, 3e-3, 'moment from the load');
  for (const X of [0.15, 0.55, 0.9]) { const t0 = th(X), N = 2000, h = PI / N, off = t0 / h - Math.floor(t0 / h); let s = 0; for (let i = 0; i < N; i++) { const t = (i + ((off + 0.5) % 1)) * h; if (t > 0 && t < PI) s += g(t) / (cos(t) - cos(t0)); } near(s * h / (2 * PI), a * D - naca(m, p)(X), 6e-3, `fundamental equation at x/c = ${X}`); }      // the points lie evenly on both sides of t0: the principal value
}
{ const F = fourier(naca(0.02, 0.4), th(0.4)), A0 = 4 * D - F.I0, cl = PI * (2 * A0 + F.A1), cm = PI / 4 * (F.A2 - F.A1); shown('e2.A0', A0); shown('e2.A1', F.A1); shown('e2.A2', F.A2); shown('e2.a0', F.a0 / D); shown('e2.cl', cl); shown('e2.cm', cm); shown('e2.xcp', 0.25 - cm / cl); shown('e2.ideal', F.I0 / D); shown('e2.tp', th(0.4)); shown('e2.gain', 100 * (cl / (2 * PI * 4 * D) - 1)); }
const flap = (xh, d) => { const F = fourier(X => (X > xh ? -d : 0), th(xh)); return { cl: PI * (-2 * F.I0 + F.A1), cm: PI / 4 * (F.A2 - F.A1) }; };
{ const f = flap(0.8, 10 * D); shown('e3.dcl', f.cl); shown('e3.cm', f.cm); shown('e3.tau', f.cl / (2 * PI * 10 * D)); shown('e3.xcp', 0.25 - f.cm / f.cl); shown('e3.th', th(0.8)); shown('e3.eq', f.cl / (2 * PI * D));
  for (const xh of [0.5, 0.7, 0.9]) { const T = FIG.thin.flapTheory(0.03, xh, 0.1), g = t => T.gamma(t) * sin(t), N = 20000, load = mid(g, 1e-9, th(xh), N) + mid(g, th(xh), PI - 1e-9, N); near(load, T.cl, 3e-3, 'lift from the load of the flap'); } }
{ const q = 0.5 * 1.225 * 2500, cl = 2 * PI * 4 * D; shown('e1.q', q); shown('e1.cl', cl); shown('e1.L', q * 2 * cl); shown('e1.M', -q * 4 * cl / 4); const g = 2 * 4 * D * 50 * sqrt(3); shown('e1.g', g); shown('e1.dp', 1.225 * 50 * g); shown('half%', 100 * mid(t => 1 + cos(t), 0, PI / 2) / PI); }      // (1 + cos 60°)/sin 60° = √3
{ const F = FIG.thin.FORCE.filter(q => abs(q[0] - 2) < 6.5), k = F.length, sx = F.reduce((s, q) => s + q[0], 0), sy = F.reduce((s, q) => s + q[1], 0), sxy = F.reduce((s, q) => s + q[0] * q[1], 0), sxx = F.reduce((s, q) => s + q[0] ** 2, 0), m = (k * sxy - sx * sy) / (k * sxx - sx * sx); shown('d.meas', m); shown('d.th%', 100 * (2 * PI * D / m - 1)); shown('d.pan%', 100 * (num('d.pan') / m - 1)); shown('d.ten', 100 * (2 * PI * 10.10 * D / F.concat(FIG.thin.FORCE).find(q => q[0] === 10.10)[1] - 1)); }
// Joukowski airfoil: the exact lift slope is 2π(1 + e) with the thickness t/c = (3√3/4)e to first order
{ const e = 1e-3, z = Array.from({ length: 4001 }, (_, i) => { const t = PI * i / 4000, x = -e + (1 + e) * cos(t), y = (1 + e) * sin(t), r = x * x + y * y; return [x * (1 + 1 / r), y * (1 - 1 / r)]; }), xs = z.map(q => q[0]), c = Math.max(...xs) - Math.min(...xs), t = 2 * Math.max(...z.map(q => q[1])) / c, slope = 8 * PI * (1 + e) / c; near((slope / (2 * PI) - 1) / (t), num('d.jk'), 0.01, 'thickness term of the lift slope'); }
// leading-edge suction of the flat plate: normal force times α, to second order
near(2 * PI * (5 * D) ** 2, 2 * PI * sin(5 * D) * sin(5 * D), 3e-4, 'suction');

/* practice: every answer once more */
const cub = b => fourier(X => b - 2 * (1 + b) * X + 3 * X * X), root = () => { let a = 0.5, b = 1.2; for (let i = 0; i < 50; i++) { const c = (a + b) / 2, F = cub(c); if (F.A2 - F.A1 > 0) a = c; else b = c; } return (a + b) / 2; }, par = fourier(X => 0.12 * (1 - 2 * X)), al = flap(0.75, 10 * D), q = 0.5 * 1.225 * 1600;
const answers = [[q * 1.2 * 2 * PI * 3 * D, -q * 1.44 * PI / 2 * 3 * D], [0.8 / (2 * PI * D) - 2.4, 2 * PI * 2.4 * D], [100 * mid(X => sqrt((1 - X) / X), 0, 0.25, 4e6) / (PI / 2)], [par.a0 / D, PI / 4 * (par.A2 - par.A1)], [al.cl, al.cm], [root()], [2 * PI * (5 * D) ** 2, 2 * PI * (5 * D) ** 2], [0.25 + 0.5, 0.12 * (1 - 1.5) / D]];
P.forEach((p, i) => p.parts.forEach((a, j) => near(a.ans, answers[i][j], 6e-4 * abs(answers[i][j]) + 1e-6, `problem ${i + 1}, part ${j + 1}`)));
{ const l = [['p1.L', answers[0][0]], ['p1.M', answers[0][1]], ['p2.a', answers[1][0]], ['p2.cl0', answers[1][1]], ['p3.r%', answers[2][0]], ['p4.a0', answers[3][0]], ['p4.cm', answers[3][1]], ['p5.dcl', answers[4][0]], ['p5.cm', answers[4][1]], ['p7.cs', answers[6][0]]]; l.forEach(([k, x]) => shown(k, x)); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-numbers: ${n} comparisons passed`);
