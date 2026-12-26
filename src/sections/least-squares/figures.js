/* Figures of the section on least squares. Uses fig.js (FIG), numerics.js (NU) and ladson.js (LADSON). Drag in counts, 1 count = 0.0001. */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { sqrt, max, min, abs, PI } = Math, mid = { at: 'middle' };
  const pick = a => LADSON.filter(q => q[0] < a), T95 = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145];      // Student's t, two sides 95%, by degrees of freedom

  /* a polynomial of degree d through (x, y). The powers are those of z = (x - a)/b in -1..1, which keeps the numbers good. lam > 0 holds
     all coefficients but the first small. */
  function fit(x, y, d, lam = 0) {
    const a = (max(...x) + min(...x)) / 2, b = (max(...x) - min(...x)) / 2, row = v => Array.from({ length: d + 1 }, (_, k) => ((v - a) / b) ** k), A = x.map(row), m = y.length, p = d + 1;
    const more = lam ? range(1, d, 1).map(k => row(a).map((_, j) => (j === k ? sqrt(lam) : 0))) : [], R = NU.lsq([...A, ...more], [...y, ...more.map(() => 0)]), at = v => NU.dot(row(v), R.x), r = y.map((v, i) => v - at(x[i])), ss = NU.dot(r, r), lev = A.map(q => NU.dot(q, NU.mv(R.C, q)));
    const s = m > p ? sqrt(ss / (m - p)) : 0; return { x: R.x, at, r, rms: sqrt(ss / m), s, lev, loo: sqrt(r.reduce((q, e, i) => q + (e / (1 - lev[i])) ** 2, 0) / m), se: v => s * sqrt(NU.dot(row(v), NU.mv(R.C, row(v)))), m, p, size: sqrt(R.x.slice(1).reduce((q, v) => q + v * v, 0)) };
  }
  // the same in plain powers of x, with the covariance of the coefficients
  function plain(x, y, d) { const A = x.map(v => Array.from({ length: d + 1 }, (_, k) => v ** k)), R = NU.lsq(A, y), s = sqrt(R.ss / (y.length - d - 1)); return { ...R, s, se: R.C.map((r, i) => s * sqrt(r[i])) }; }
  const polar = a => { const P = pick(a); return [P.map(q => q[1]), P.map(q => 1e4 * q[2])]; };

  /* ---------- the drag polar and its residuals ---------- */
  add('residuals', { w: 704, h: 300, label: 'Measured drag coefficients of the NACA 0012 against the lift coefficient, a parabola fitted to them, and short vertical lines from each point to the parabola, the residuals.', draw() {
    const [x, y] = polar(12.5), F = fit(x, y, 2), P = frame({ x0: 66, y0: 20, w: 610, h: 236, xmin: -0.6, xmax: 1.4, ymin: 60, ymax: 140, xt: [-0.5, 0, 0.5, 1], yt: range(60, 140, 20), fx: v => f(v, 1), fy: v => f(v, 0), xlab: 'lift coefficient', ylab: 'drag, counts', dx: 44 });
    let s = P.svg + P.curve(range(-0.6, 1.4, 0.02).map(v => [v, F.at(v)]), 'accent', 2.8); x.forEach((v, i) => { s += line([P.X(v), P.Y(y[i])], [P.X(v), P.Y(F.at(v))], 'comp', 2.4) + dot([P.X(v), P.Y(y[i])], 'ink', 4.5, true); });
    const k = 5; s += text([P.X(x[k]) + 9, P.Y((y[k] + F.at(x[k])) / 2) + 4], 'a residual', { c: 'comp', halo: true }) + text([P.X(0.0), P.Y(118)], 'the parabola with the smallest sum of squared residuals', { c: 'accent', at: 'middle', halo: true });
    return s; } });

  /* ---------- the projection ---------- */
  add('projection', { w: 340, h: 236, label: 'A plane that stands for all vectors A c. The data vector y points out of the plane. Its projection onto the plane is A c hat, and the residual r stands at a right angle to the plane.', draw() {
    const O = [70, 176], q = [226, 150], y = [226, 48]; let s = area([[20, 206], [106, 116], [326, 116], [252, 206]], 'soft', 'mach', 1.3) + text([246, 226], 'all vectors A c', { at: 'middle', c: 'mach' });
    s += arrow(O, q, 'accent', 3) + arrow(O, y, 'ink', 3) + arrow(q, y, 'comp', 2.6) + poly([[212, 152.5], [212, 138.5], [226, 136]], 'mach', 1.4);
    return s + text([138, 98], 'y, the data', { at: 'end' }) + text([238, 100], 'r', { c: 'comp' }) + text([150, 184], 'A ĉ, the fit', { c: 'accent', at: 'middle' }); } });

  /* ---------- degree of the polynomial ---------- */
  add('degree', { w: 704, h: 400, label: 'Measured drag polar with a fitted polynomial of a chosen degree, and beside it the error at the points used for the fit and the leave-one-out error against the degree.',
    specs: [{ k: 'd', label: 'Degree of the polynomial', unit: '', min: 0, max: 7, step: 1, v: 2, dec: 0 }, { k: 'a', label: 'Use the data up to α', unit: '°', min: 10.5, max: 17.5, step: 1, v: 12.5, dec: 1 }],
    draw(S) {
      const [x, y] = polar(S.a), [X, Y] = polar(17.5), F = fit(x, y, S.d), P = frame({ x0: 54, y0: 40, w: 370, h: 300, xmin: -0.6, xmax: 1.8, ymin: 50, ymax: 260, xt: [-0.5, 0, 0.5, 1, 1.5], yt: range(50, 250, 50), fx: v => f(v, 1), fy: v => f(v, 0), xlab: 'lift coefficient', ylab: 'drag, counts', dx: 38 });
      let s = text([54, 24], `Degree ${S.d}: ${S.d + 1} coefficient${S.d ? 's' : ''} from ${x.length} points`, { cls: 'state' }) + P.svg + P.curve(range(-0.6, 1.8, 0.01).map(v => [v, F.at(v)]), 'accent', 2.8);
      X.forEach((v, i) => { s += dot([P.X(v), P.Y(Y[i])], i < x.length ? 'ink' : 'mach', 4.4, i >= x.length); }); s += dot([70, 60], 'ink', 4.4) + text([80, 64], 'used for the fit', { cls: 'axlab', halo: true }) + dot([70, 80], 'mach', 4.4, true) + text([80, 84], 'left out', { cls: 'axlab', halo: true });
      const top = min(7, x.length - 2), all = range(0, top, 1).map(d => fit(x, y, d)), lg = v => Math.log10(max(v, 0.1)), Q = frame({ x0: 498, y0: 40, w: 190, h: 200, xmin: -0.4, xmax: 7.4, ymin: 0, ymax: 3, xt: range(0, 7, 1), yt: [0, 1, 2, 3], fy: v => String(10 ** v), xlab: 'degree', ylab: 'error, counts', dx: 40 });
      s += Q.svg + Q.curve(all.map((q, d) => [d, lg(q.rms)]), 'exp', 2.2) + Q.curve(all.map((q, d) => [d, lg(q.loo)]), 'comp', 2.2, '7 5'); all.forEach((q, d) => { s += dot([Q.X(d), Q.Y(lg(q.rms))], 'exp', d === S.d ? 6 : 3.6) + (q.loo < 1000 ? dot([Q.X(d), Q.Y(lg(q.loo))], 'comp', d === S.d ? 6 : 3.6) : ''); });
      return s + rows(498, 306, 190, [['At the points used', `${f(F.rms, 1)} counts`, 'exp'], ['Leave one out', F.loo < 9999 ? `${f(F.loo, 1)} counts` : '> 9999', 'comp'], ['At cₗ = 1.5', abs(F.at(1.5)) < 9999 ? f(F.at(1.5), 0) + ' counts' : '—', 'accent']], 30);
    } });

  /* ---------- the confidence band ---------- */
  add('band', { w: 704, h: 282, label: 'The lift curve fitted to four measured points between 0 and 6 degrees, with a band for the 95% confidence interval that is narrow between the points and widens outside.', draw() {
    const x = [0, 2, 4, 6], y = [0.21, 0.44, 0.64, 0.87], F = fit(x, y, 1), P = frame({ x0: 60, y0: 16, w: 616, h: 222, xmin: -6, xmax: 14, ymin: -0.6, ymax: 1.9, xt: range(-5, 10, 5), yt: [-0.5, 0, 0.5, 1, 1.5], fx: v => f(v, 0), fy: v => f(v, 1), xlab: 'α (degrees)', ylab: 'lift coefficient', dx: 40 }), X = range(-6, 14, 0.5), t = T95[2];
    let s = P.svg + area([...X.map(v => [P.X(v), P.Y(F.at(v) + t * F.se(v))]), ...X.slice().reverse().map(v => [P.X(v), P.Y(F.at(v) - t * F.se(v))])], 'laminar', '', 0) + P.curve(X.map(v => [v, F.at(v)]), 'accent', 2.8); x.forEach((v, i) => { s += dot([P.X(v), P.Y(y[i])], 'ink', 4.5, true); });
    return s + text([P.X(6.6), P.Y(0.2)], '95% confidence band of the line', { c: 'exp', halo: true }) + line([P.X(8.9), P.Y(0.33)], [P.X(10.4), P.Y(1.26)], 'mach', 1.2); } });

  /* ---------- ridge ---------- */
  add('ridge', { w: 704, h: 360, label: 'A polynomial of degree seven fitted to the drag polar with a penalty on the size of its coefficients, and the error at the points and the leave-one-out error against the strength of the penalty.',
    specs: [{ k: 'l', label: 'Penalty, log₁₀ λ', unit: '', min: -6, max: 2, step: 0.1, v: -3, dec: 1 }],
    draw(S) {
      const [x, y] = polar(12.5), F = fit(x, y, 7, 10 ** S.l), O = fit(x, y, 7), P = frame({ x0: 54, y0: 40, w: 370, h: 262, xmin: -0.6, xmax: 1.4, ymin: 60, ymax: 140, xt: [-0.5, 0, 0.5, 1], yt: range(60, 140, 20), fx: v => f(v, 1), fy: v => f(v, 0), xlab: 'lift coefficient', ylab: 'drag, counts', dx: 38 }), X = range(-0.6, 1.4, 0.01);
      let s = text([54, 24], `Degree 7 with λ = ${10 ** S.l >= 0.01 ? f(10 ** S.l, 10 ** S.l < 1 ? 2 : 1) : (10 ** S.l).toExponential(0).replace('e-', ' × 10⁻').replace(/\d$/, q => '⁰¹²³⁴⁵⁶⁷⁸⁹'[q])}`, { cls: 'state' }) + P.svg + P.curve(X.map(v => [v, O.at(v)]), 'mach', 1.6, '6 5') + P.curve(X.map(v => [v, F.at(v)]), 'accent', 2.8); x.forEach((v, i) => { s += dot([P.X(v), P.Y(y[i])], 'ink', 4.4, true); });
      s += line([70, 58], [94, 58], 'mach', 1.6, '6 5') + text([100, 62], 'no penalty', { cls: 'axlab', halo: true }) + line([70, 78], [94, 78], 'accent', 2.8) + text([100, 82], 'with the penalty', { cls: 'axlab', halo: true });
      const lg = v => Math.log10(v), L = range(-6, 2, 0.25), all = L.map(l => fit(x, y, 7, 10 ** l)), Q = frame({ x0: 498, y0: 40, w: 190, h: 170, xmin: -6, xmax: 2, ymin: 0, ymax: 2, xt: [-6, -4, -2, 0, 2], yt: [0, 1, 2], fx: v => f(v, 0), fy: v => String(10 ** v), xlab: 'log₁₀ λ', ylab: 'error, counts', dx: 40 });
      s += Q.svg + Q.curve(all.map((q, i) => [L[i], lg(q.rms)]), 'exp', 2.2) + Q.curve(all.map((q, i) => [L[i], lg(q.loo)]), 'comp', 2.2, '7 5') + dot([Q.X(S.l), Q.Y(lg(F.rms))], 'exp', 5.5) + dot([Q.X(S.l), Q.Y(min(2, lg(F.loo)))], 'comp', 5.5);
      return s + rows(498, 274, 190, [['At the points', `${f(F.rms, 1)} counts`, 'exp'], ['Leave one out', `${f(F.loo, 1)} counts`, 'comp'], ['Size of the coefficients', f(F.size, 0)]], 30);
    } });

  FIG.ls = { fit, plain, polar, pick, T95 };
})();
