/* Checks of the section on blade elements: the thrust integral added up element by element, inflow by bisection of the ring balance, a second BEMT
   that iterates on the angle, gust derivatives by differences. */
module.exports = ({ v, near, num, shown, mid, answers }) => {
  const { PI, sqrt, atan, acos, exp, sin, cos, hypot } = Math, RD = PI / 180, g = 9.81, rho = 1.225;
  { const phi = Math.atan2(10.6, 28 * 5.6) / RD; shown('e1.u', 156.8); shown('e1.p', phi); shown('e1.a', 9 - phi); }
  // helicopter: raise the pitch until the elements carry the weight
  const A = PI * 7.5 ** 2, T = 5000 * g, vt = 210, s = 4 * 0.45 * 7.5 / A, a = 5.7, C = T / rho / A / vt / vt, l = sqrt(T / 2 / rho / A) / vt, CT = (th, l, tw = 0) => mid(x => 0.5 * s * a * ((th - tw * (x - 0.75)) * x * x - l * x), 0, 1);
  let p = 0, q = 0.5; for (let i = 0; i < 50; i++) { const m = (p + q) / 2; if (CT(m, l) < C) p = m; else q = m; } shown('e2.s', s); shown('e2.CT', C); shown('e2.l', l); shown('e2.t', p / RD); near(CT(p, l, 0.2), C, 1e-8, 'twist cancels at 0.75R'); shown('e2.b', C / s); near(num('e2.cl'), C / mid(x => 0.5 * s * x * x, 0, 1), 0.006, 'mean lift coefficient');
  // gusts: fast with the inflow kept, slow with the momentum law solved again
  const N = rho * A * vt * vt, w = 0.01; shown('g.f', N * (CT(p, l - w / vt) - C) / w / 1000); const slow = w => { let a = 0, b = 0.2; for (let i = 0; i < 60; i++) { const li = (a + b) / 2, c = CT(p, li - w / vt); if (c > 2 * li * (li - w / vt)) a = li; else b = li; } return N * CT(p, a - w / vt); };
  const S = (slow(w) - slow(-w)) / 2 / w; shown('g.s', S / 1000); near(num('g.fp'), 100 * N * s * a / 4 / vt / T, 0.6, 'fast, percent'); near(num('g.sp'), 100 * S / T, 0.6, 'slow, percent'); near(num('g.r'), S / (N * s * a / 4 / vt), 0.006, 'ratio'); shown('g.tau', 8 / 3 * 7.5 ** 3 / (4 * PI * 7.5 ** 2 * l * vt));
  // inflow without tip loss, solved ring by ring with 0.1 = σ
  const lam = (th, x) => { let a = 0, b = 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (0.05 * 5.7 * (th * x * x - m * x) > 4 * m * m * x) a = m; else b = m; } return a; };
  [x => t => t, x => t => t - 10 * RD * (x - 0.75), x => t => t * 0.75 / x].forEach((f, k) => { let a = 0, b = 0.6; const M = 400, ct = t => mid(x => 4 * lam(f(x)(t), x) ** 2 * x, 0, 1, M); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (ct(m) < 0.006) a = m; else b = m; } shown('t' + k, a / RD); near(num('k' + k), mid(x => 4 * lam(f(x)(a), x) ** 3 * x, 0, 1, M) / (0.006 ** 1.5 / sqrt(2)), 0.006, 'κ ' + k); });
  const F = (B, l, x) => { const h = hypot(l, x); return 2 / PI * acos(exp(-B / 2 * (1 - x) * h / (x * l))); }; shown('F2', F(2, 0.055, 0.95)); shown('F4', F(4, 0.055, 0.95));
  // second BEMT: damped iteration on the inflow, no small angles
  const bemt = (th, loss) => { const M = 400, sg = 2 / 6 / PI; let CT = 0; for (let i = 0; i < M; i++) { const x = 0.17 + 0.83 * (i + 0.5) / M; let l = 0.03; for (let k = 0; k < 400; k++) { const ph = atan(l / x), cl = 5.7 * (th - ph), t = sg / 2 * (x * x + l * l) * (cl * cos(ph) - (0.011 + 0.01 * cl * cl) * sin(ph)); l += 0.2 * (sqrt(Math.max(t, 0) / 4 / x / (loss ? F(2, l, x) : 1)) - l); if (k === 399) CT += t * 0.83 / M; } } return CT; };
  [[5, 0.0021], [8, 0.0046], [12, 0.008]].forEach(([t, m]) => { const c = bemt(t * RD, true); near(num('c' + t), c, 1.1e-4, 'thrust with loss ' + t); near(num('n' + t), bemt(t * RD, false), 1.1e-4, 'thrust without loss ' + t); shown('m' + t, m); near(num('r' + t), 100 * (c / m - 1), 2, 'excess ' + t); });
  [0.008, 0.012, 0.03].forEach((cd, i) => { const P = 1.15 * 0.008 * sqrt(0.004) + mid(x => 0.05 * cd * x ** 3, 0, 1); shown('fm' + (i + 1), 0.008 * sqrt(0.004) / P); });
  shown('d.r', 1.21); shown('d.p', 1.331); near(num('d.o') ** 2, 1.5, 0.002, 'speed'); near(num('d.q'), 1.5 * sqrt(1.5), 0.006, 'power');
  shown('f.mu', 70 / 210); shown('f.a', 280 / 343); shown('f.r', 140 / 343); shown('f.q', 4); shown('f.rr', 2.5);
  // the optimum rotor: figure of merit by integration against the closed formula on the page
  { const l = 0.055, c = 0.8, d = 0.01, sg = x => 8 * l * l / c / x, ct = mid(x => 0.5 * sg(x) * c * x * x, 0, 1), P = ct * l + mid(x => 0.5 * sg(x) * d * x ** 3, 0, 1); near(ct ** 1.5 / sqrt(2) / P, 1 / (1 + 2 / 3 / l * d / c), 1e-6, 'optimum rotor'); }
  { const u = 200 * PI * 0.09, ph = atan(5.8 / u) / RD; shown('p1.u', u); shown('p1.p', ph); shown('p1.a', 11 - ph); const L = sqrt(0.0032), t = (0.0064 + 0.04 * 5.7 * L / 2) / (0.04 * 5.7 / 3) / RD; shown('p2.l', L); shown('p2.t', t); shown('p2.c', 0.48); const f = 0.1 / 0.9 * hypot(1, 15), FF = f => 2 / PI * acos(exp(-f)); shown('p3.q', f); shown('p3.F', FF(f)); shown('p3.q3', 1.5 * f); shown('p3.F3', FF(1.5 * f)); const i = 0.007 * sqrt(0.0035), P = 1.15 * i + 1.35e-4; shown('p4.i', 1e4 * i); shown('p4.P', 1e4 * P); shown('p4.fm', i / P); const k = sqrt(1.4); shown('p5.n', 5400 * k); shown('p5.P', 140 * 1.4 * k); const M = rho * PI * 9 * 200, sa = 0.513; shown('p6.f', M * sa / 4); shown('p6.s', M * 2 * sa * 0.05 / (0.8 + sa));
    answers([[ph, 11 - ph], [t, 0.48], [FF(f), FF(1.5 * f)], [1e4 * P, i / P], [5400 * k, 196 * k], [M * sa / 4, M * 0.0513 / 1.313]]); }
};
