/* Figures of the section on the SVD. Uses fig.js (FIG), numerics.js (NU), airfoil.js (AF) and pressures.js (PRES). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { sqrt, max, min, abs, PI, sin, cos, log10, atan2, tanh, hypot } = Math, mid = { at: 'middle' }, RD = 180 / PI;
  const lg = (x, lo) => max(lo, log10(max(x, 1e-300))), sup = n => String(n).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]), pow = v => (v ? '10' + sup(v) : '1');
  const upper = P => P.x.map((x, i) => i).filter(i => P.up[i]), lower = P => P.x.map((x, i) => i).filter(i => !P.up[i]);
  const line2 = (F, P, g, c, w, d) => F.curve(upper(P).map(i => [P.x[i], g(i)]), c, w, d) + F.curve(lower(P).map(i => [P.x[i], g(i)]), c, w * 0.7, d);
  const CLEAN = PRES.matrix({}), SC = NU.svd(CLEAN.X);

  /* ---------- the matrix of pressures ---------- */
  add('stack', { w: 704, h: 300, label: 'Pressure coefficient along the chord of the NACA 2412 at five angles of attack, and the singular values of the matrix with 17 such distributions on a logarithmic scale. Three are large, all others are zero up to rounding.', draw() {
    const P = CLEAN, F = frame({ x0: 50, y0: 30, w: 340, h: 218, xmin: 0, xmax: 1, ymin: -5, ymax: 1.2, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(-5, 1, 1), fy: v => f(v, 0), xlab: 'x/c', ylab: 'pressure coefficient', dx: 28 }); let s = text([50, 20], 'Columns: the pressure at −4°, 0°, 4°, 8° and 12°', { cls: 'state' }) + F.svg;
    [0, 4, 8, 12, 16].forEach((j, k) => { s += line2(F, P, i => P.X[i][j], j === 16 ? 'accent' : k % 2 ? 'exp' : 'mach', 1.8); }); s += text([F.X(0.09), F.Y(-3.6)], '12°', { c: 'accent' });
    const Q = frame({ x0: 470, y0: 30, w: 216, h: 218, xmin: 0, xmax: 18, ymin: -17, ymax: 3, xt: [1, 5, 10, 15], yt: [-15, -10, -5, 0], fy: pow, xlab: 'number j', ylab: 'singular value', dx: 42 }); s += text([470, 20], 'Singular values', { cls: 'state' }) + Q.svg;
    SC.s.forEach((v, j) => { s += dot([Q.X(j + 1), Q.Y(lg(v, -17))], j < 3 ? 'accent' : 'mach', 4.4); }); return s + text([Q.X(4.2), Q.Y(0.6)], 'three patterns', { c: 'accent' }) + text([Q.X(9.5), Q.Y(-10.8)], 'rounding errors', { at: 'middle', c: 'mach' }); } });

  /* ---------- circle to ellipse ---------- */
  add('ellipse', { w: 704, h: 360, label: 'A unit circle with the two perpendicular vectors v1 and v2, and the ellipse into which the matrix turns it, with the half axes sigma 1 u1 and sigma 2 u2.',
    specs: [{ k: 'a', label: 'X₁₁', unit: '', min: -5, max: 5, step: 0.1, v: 4, dec: 1 }, { k: 'c', label: 'X₂₁', unit: '', min: -5, max: 5, step: 0.1, v: 3, dec: 1 }, { k: 'd', label: 'X₂₂', unit: '', min: -5, max: 5, step: 0.1, v: 5, dec: 1 }],
    draw(S) {
      const M = [[S.a, 0], [S.c, S.d]], R = NU.svd(M), C = [130, 172], O = [404, 172], k1 = 92, k2 = 20, U = q => [C[0] + k1 * q[0], C[1] - k1 * q[1]], W = q => [O[0] + k2 * q[0], O[1] - k2 * q[1]], ring = range(0, 72, 1).map(i => [cos(i * PI / 36), sin(i * PI / 36)]);
      const flip = R.V[0][0] < 0 ? -1 : 1, v = R.V.map((q, j) => q.map(x => x * (j ? 1 : flip))), im = q => NU.mv(M, q), u = v.map(im); let s = text([14, 22], `X = [ ${f(S.a, 1)}  0 ;  ${f(S.c, 1)}  ${f(S.d, 1)} ]`, { cls: 'state' });
      s += line([22, 172], [238, 172], 'line', 1.2) + line([130, 64], [130, 280], 'line', 1.2) + line([268, 172], [540, 172], 'line', 1.2) + line([404, 36], [404, 308], 'line', 1.2) + poly(ring.map(U), 'mach', 2) + poly(ring.map(q => W(im(q))), 'mach', 2);
      s += arrow(C, U(v[0]), 'accent', 3) + arrow(C, U(v[1]), 'exp', 3) + arrow(O, W(u[0]), 'accent', 3) + arrow(O, W(u[1]), 'exp', 3);
      const lab = (q, o, t, c, d) => { const l = hypot(q[0] - o[0], q[1] - o[1]) || 1; return text([q[0] + d * (q[0] - o[0]) / l, q[1] + d * (q[1] - o[1]) / l + 5], t, { c, at: 'middle', halo: true }); };
      s += lab(U(v[0]), C, 'v₁', 'accent', 15) + lab(U(v[1]), C, 'v₂', 'exp', 15) + (R.s[0] > 0.5 ? lab(W(u[0]), O, 'σ₁u₁', 'accent', 20) : '') + (R.s[1] > 0.5 ? lab(W(u[1]), O, 'σ₂u₂', 'exp', 20) : '');
      s += text([130, 312], 'unit circle', mid) + text([404, 330], 'its image under X', mid);
      const e = R.s[0] ** 2 + R.s[1] ** 2; return s + rows(566, 120, 126, [['σ₁', f(R.s[0], 3), 'accent'], ['σ₂', f(R.s[1], 3), 'exp'], ['σ₁σ₂ = |det X|', f(R.s[0] * R.s[1], 2)], ['share of σ₁²', e ? f(100 * R.s[0] ** 2 / e, 1) + '%' : '—'], ['κ = σ₁/σ₂', R.s[1] > 1e-6 ? f(R.s[0] / R.s[1], 2) : '∞']], 30);
    } });

  /* ---------- rank and noise ---------- */
  add('rank', { w: 704, h: 410, label: 'Noisy pressure distribution of the NACA 2412 at one angle of attack, its reconstruction from a chosen number of singular vectors, the true distribution, and the singular values with a threshold for noise.',
    specs: [{ k: 'r', label: 'Rank r', unit: '', min: 0, max: 8, step: 1, v: 3, dec: 0 }, { k: 'n', label: 'Noise in Cₚ, std. dev.', unit: '', min: 0, max: 0.4, step: 0.02, v: 0.2, dec: 2 }, { k: 'a', label: 'Angle shown', unit: '°', min: -4, max: 12, step: 1, v: 10, dec: 0 }],
    draw(S) {
      const P = PRES.matrix({ noise: S.n }), R = NU.svd(P.X), j = S.a + 4, rec = i => { let s = 0; for (let k = 0; k < S.r; k++) s += R.s[k] * R.U[k][i] * R.V[k][j]; return s; }, F = frame({ x0: 50, y0: 40, w: 390, h: 310, xmin: 0, xmax: 1, ymin: -5, ymax: 1.5, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(-5, 1, 1), fy: v => f(v, 0), xlab: 'x/c', ylab: 'pressure coefficient', dx: 28 });
      let s = text([50, 24], `α = ${f(S.a, 0)}°, ${S.r} singular vector${S.r === 1 ? '' : 's'}`, { cls: 'state' }) + F.svg; P.x.forEach((x, i) => { const y = P.X[i][j]; if (y > -5 && y < 1.5) s += dot([F.X(x), F.Y(y)], 'mach', 2.2); });
      s += line2(F, CLEAN, i => CLEAN.X[i][j], 'exp', 1.6, '6 5') + line2(F, P, rec, 'accent', 2.4);
      s += dot([232, 262], 'mach', 2.6) + text([244, 266], 'data with noise', { cls: 'axlab', halo: true }) + line([222, 282], [240, 282], 'exp', 1.6, '6 5') + text([244, 286], 'without noise', { cls: 'axlab', halo: true }) + line([222, 302], [240, 302], 'accent', 2.4) + text([244, 306], 'rebuilt from r vectors', { cls: 'axlab', halo: true });
      const lo = S.n ? -1 : -4, Q = frame({ x0: 512, y0: 40, w: 176, h: 190, xmin: 0, xmax: 18, ymin: lo, ymax: 2, xt: [1, 5, 10, 15], yt: range(lo, 2, 1), fy: pow, xlab: 'number j', ylab: 'singular value', dx: 40 }), th = S.n ? PRES.threshold(100, 17, S.n) : 0; s += Q.svg;
      if (th) s += line([Q.X(0), Q.Y(lg(th, lo))], [Q.X(18), Q.Y(lg(th, lo))], 'comp', 1.6, '6 5') + text([Q.X(17.6), Q.Y(lg(th, lo)) - 6], 'threshold', { cls: 'axlab', at: 'end', c: 'comp', halo: true });
      R.s.forEach((v, k) => { if (v > 10 ** lo) s += dot([Q.X(k + 1), Q.Y(lg(v, lo))], k < S.r ? 'accent' : 'mach', 4); });
      let e = 0, n0 = 0, nn = 0; P.X.forEach((q, i) => q.forEach((v, c) => { let z = 0; for (let k = 0; k < S.r; k++) z += R.s[k] * R.U[k][i] * R.V[k][c]; e += (z - CLEAN.X[i][c]) ** 2; n0 += (v - CLEAN.X[i][c]) ** 2; nn++; }));
      const tot = R.s.reduce((a, v) => a + v * v, 0), en = R.s.slice(0, S.r).reduce((a, v) => a + v * v, 0) / tot; return s + rows(498, 300, 190, [['Energy in r vectors', f(100 * en, 2) + '%'], ['Error of the data', f(sqrt(n0 / nn), 3), 'mach'], ['Error when rebuilt', f(sqrt(e / nn), 3), 'accent']], 30);
    } });

  /* ---------- principal axes of a cloud ---------- */
  const COV = [4, 1, -1.2];            // u'u', v'v', u'v' in m²/s²
  add('cloud', { w: 340, h: 260, label: 'A cloud of measured velocity fluctuations u prime and v prime, tilted, with its two principal axes as arrows and the ellipse of two standard deviations.', draw() {
    const [a, b, c] = COV, m = (a + b) / 2, h = sqrt(((a - b) / 2) ** 2 + c * c), l = [m + h, m - h], t = 0.5 * atan2(2 * c, a - b), g = NU.normal(12), O = [170, 124], k = 19, P = (x, y) => [O[0] + k * x, O[1] - k * y]; let s = line([20, 124], [320, 124], 'line', 1.2) + line([170, 14], [170, 234], 'line', 1.2);
    for (let i = 0; i < 260; i++) { const p = g() * sqrt(l[0]), q = g() * sqrt(l[1]), x = p * cos(t) - q * sin(t), y = p * sin(t) + q * cos(t); if (abs(x) < 7.8 && abs(y) < 5.6) s += dot(P(x, y), 'mach', 1.7); }
    s += poly(range(0, 60, 1).map(i => { const w = i * PI / 30, p = 2 * sqrt(l[0]) * cos(w), q = 2 * sqrt(l[1]) * sin(w); return P(p * cos(t) - q * sin(t), p * sin(t) + q * cos(t)); }), 'ink', 1.6);
    s += arrow(O, P(2 * sqrt(l[0]) * cos(t), 2 * sqrt(l[0]) * sin(t)), 'accent', 3) + arrow(O, P(-2 * sqrt(l[1]) * sin(t), 2 * sqrt(l[1]) * cos(t)), 'exp', 3);
    return s + text([256, 186], '1st component', { c: 'accent', at: 'middle', halo: true }) + text([196, 80], '2nd', { c: 'exp', halo: true }) + text([326, 118], 'u′', { at: 'end' }) + text([178, 24], 'v′') + text([170, 254], 'ellipse: two standard deviations', { cls: 'axlab', at: 'middle' }); } });

  /* ---------- a moving front ---------- */
  function front(w, n = 60, m = 200) { const X = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (__, j) => { const x = (i + 0.5) / m, c = 0.2 + 0.6 * j / (n - 1); return w ? 0.5 * (1 + tanh((x - c) / w)) : +(x > c); })); return { X, s: NU.svd(PRES.center(X).M).s }; }
  const FR = [0.1, 0.03, 0.003].map(w => front(w)), need = (s, e) => { const t = s.reduce((a, v) => a + v * v, 0); let k = 0, q = 0; while (q < e * t) q += s[k] ** 2, k++; return k; };
  add('front', { w: 704, h: 270, label: 'A front that moves to the right, drawn at five times, and the singular values of its snapshots for a thick, a thinner and a very thin front. The thinner the front, the slower they fall.', draw() {
    const F = frame({ x0: 50, y0: 30, w: 270, h: 184, xmin: 0, xmax: 1, ymin: -0.1, ymax: 1.1, xt: [0, 0.5, 1], yt: [0, 0.5, 1], fy: v => f(v, 1), xlab: 'x', ylab: 'pressure rise', dx: 34 }), c = ['exp', 'accent', 'comp']; let s = text([50, 20], 'One shape, many positions', { cls: 'state' }) + F.svg;
    [0, 15, 30, 44, 59].forEach(j => { s += F.curve(FR[1].X.map((r, i) => [(i + 0.5) / 200, r[j]]), j === 30 ? 'accent' : 'mach', j === 30 ? 2.6 : 1.6); });
    const Q = frame({ x0: 408, y0: 30, w: 278, h: 184, xmin: 0, xmax: 30, ymin: -5, ymax: 0, xt: [1, 10, 20, 30], yt: [-4, -2, 0], fy: pow, xlab: 'number j', ylab: 'σⱼ/σ₁', dx: 40 }); s += text([408, 20], 'Singular values', { cls: 'state' }) + Q.svg;
    FR.forEach((q, k) => { s += Q.curve(q.s.slice(0, 30).map((v, j) => [j + 1, log10(max(v / q.s[0], 1e-12))]), c[k], 2.4); }); return s + text([Q.X(4.9), Q.Y(-4.5)], 'thick', { c: 'exp' }) + text([Q.X(14), Q.Y(-3.3)], 'thinner', { c: 'accent' }) + text([Q.X(20), Q.Y(-0.9)], 'very thin', { c: 'comp' }); } });

  FIG.svd = { CLEAN, SC, FR, need, COV };
})();
