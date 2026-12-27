/* Figures of the section on damping from free-flight data. Uses fig.js (FIG) and entry.js (ENTRY).
   All data are made here: the motion of the range model with known coefficients, plus random errors. */
(() => {
  const { f, range, line, poly, area, text, dot, frame, rows, add, DASHED } = FIG, { PI, sin, cos, sqrt, abs, log, min, max } = Math, { shoot, fitShot, information, inverse, rnd, normal } = ENTRY, memo = {}, once = (k, h) => (k in memo ? memo[k] : (memo[k] = h()));
  const MODEL = { m: 0.584, I: 1.55e-4, d: 0.07, S: 0.00385, rho: 1.2, V: 858, Cma: -0.09, CA: 1.58, CLa: -1.58 }, TRUE = [5, 0, -0.09, 0.3, -0.47], LONG = 2143, crit = ENTRY.critical(MODEL).flight;
  const errors = (seed, N) => { const u = rnd(seed * 101); return range(1, N, 1).map(() => normal(u)); };
  // the sum of squares has several minima: begin with several values of the static stability and keep the best fit
  const best = (y, sd) => [-0.08, -0.09, -0.1].map(c => fitShot(MODEL, y, LONG, sd, [y[0], 0, c, 0, 0])).reduce((a, b) => (b.chi2 < a.chi2 ? b : a));
  // one shot with random errors, and its fit
  const shot = (N, sd, seed, p = TRUE) => { const e = errors(seed, N), y = shoot(MODEL, p, LONG, N).map((x, i) => x + sd * e[i]); return { y, fit: best(y, sd) }; }, dev = (fit, i) => sqrt(fit.cov[i][i]);
  // the ellipse around m that holds the fraction q of a normal distribution with the 2 x 2 covariance S
  const oval = (m, S, q) => { const r = sqrt(-2 * log(1 - q)), a = sqrt(S[0][0]), b = S[0][1] / a, c = sqrt(max(0, S[1][1] - b * b)); return range(0, 720, 1).map(i => { const t = i * PI / 360; return [m[0] + r * a * cos(t), m[1] + r * (b * cos(t) + c * sin(t))]; }); };
  const inside = (G, o, l, c, w) => { let r = '', part = []; const go = () => { if (part.length > 1) r += poly(part, c, w); part = []; }; l.forEach(([x, y]) => { if (x >= o[0] && x <= o[1] && y >= o[2] && y <= o[3]) part.push([G.X(x), G.Y(y)]); else go(); }); go(); return r; };
  const sub = (C, i, j) => [[C[i][i], C[i][j]], [C[j][i], C[j][j]]];

  /* ---------- a shot ---------- */
  add('shot', { w: 704, h: 340, label: 'A shot in a ballistic range that is made in the computer. Points show the measured angles at the stations, a gray line the true motion, an orange line the motion fitted to the points. The table lists the fitted coefficients with their uncertainty and the true ones.',
    specs: [{ k: 'N', label: 'Stations', unit: '', min: 20, max: 48, step: 1, v: 30, dec: 0 }, { k: 'e', label: 'Error of one angle', unit: '°', min: 0.1, max: 1.5, step: 0.1, v: 0.5, dec: 1 }, { k: 'n', label: 'Shot number', unit: '', min: 1, max: 20, step: 1, v: 3, dec: 0 }],
    draw(S) {
      const { y, fit } = shot(S.N, S.e, S.n), G = frame({ x0: 54, y0: 14, w: 400, h: 262, xmin: 0, xmax: 150, ymin: -24, ymax: 24, xt: range(0, 150, 25), yt: range(-20, 20, 10), xlab: 'distance flown, m', ylab: 'angle of attack α, degrees', zero: true }), X = i => i * 150 / (S.N - 1), c = p => shoot(MODEL, p, LONG, 301).map((a, i) => [i / 2, a]); let s = G.svg + G.curve(c(TRUE), 'mach', 3.4) + G.curve(c(fit.p), 'accent', 2); y.forEach((a, i) => { if (abs(a) < 24) s += dot([G.X(X(i)), G.Y(a)], 'ink', 3.6); });
      const v = (n, i, d, t) => [[n, `${f(fit.p[i], d)} ± ${f(dev(fit, i), d)}`, 'accent'], ['  true value', f(t, d)]]; return s + rows(476, 46, 214, [...v('Small angles, C₀', 3, 2, 0.3), ...v('Change to 10°, C₂', 4, 2, -0.47), ...v('Static stability', 2, 4, -0.09), ['Misfit χ²', f(fit.chi2, 1)], ['  expected', `${S.N - 5} ± ${f(sqrt(2 * (S.N - 5)), 0)}`]], 31); } });

  /* ---------- what one and two shots tell ---------- */
  const info = (a, sd = 0.5) => once('i' + a, () => information(MODEL, [a, 0, -0.09, 0.3, -0.47], LONG, 30, sd)), plus = (A, B) => A.map((r, i) => r.map((x, j) => x + B[i][j]));
  add('pair', { w: 704, h: 340, label: 'Regions that hold 95 percent of the estimates of the two damping coefficients. A shot with a small amplitude and a shot with a large amplitude each give a long narrow region, with different directions. Together they give a small one.',
    specs: [{ k: 'a', label: 'First angle of shot 1', unit: '°', min: 1, max: 8, step: 0.5, v: 4, dec: 1 }, { k: 'b', label: 'First angle of shot 2', unit: '°', min: 8, max: 26, step: 0.5, v: 20, dec: 1 }],
    draw(S) {
      const A = info(S.a), B = info(S.b), l = [[A, 'exp', 'shot 1'], [B, 'mach', 'shot 2'], [plus(A, B), 'accent', 'both']].map(([I, c, n]) => [inverse(I), c, n]), G = frame({ x0: 60, y0: 14, w: 370, h: 270, xmin: -0.1, xmax: 0.7, ymin: -1.2, ymax: 0.3, xt: range(0, 0.6, 0.2), yt: range(-1.2, 0.3, 0.3), fx: v => f(v, 1), fy: v => f(v, 1), xlab: 'C₀, small angles', ylab: 'C₂, change to 10°', dx: 42 }); let s = G.svg; l.forEach(([C, c], i) => { s += inside(G, [-0.1, 0.7, -1.2, 0.3], oval([0.3, -0.47], sub(C, 1, 2), 0.95).filter((q, k) => k % (i === 1 ? 1 : 8) === 0), c, i === 2 ? 3.4 : 2.4); });
      s += dot([G.X(0.3), G.Y(-0.47)], 'ink', 4.5); l.forEach(([C, c, n], i) => { const y = 48 + 88 * i; s += line([452, y - 5], [476, y - 5], c, 3) + text([484, y], n, { cls: 'axlab', c }) + rows(484, y + 25, 206, [['error of C₀', '± ' + f(sqrt(C[1][1]), 3)], ['error of C₂', '± ' + f(sqrt(C[2][2]), 3)]], 25); }); return s; } });

  /* ---------- samples of the posterior ---------- */
  function sample(sd, seed, n = 5000) {
    const N = 20, { y, fit } = shot(N, sd, seed), u = rnd(77 + seed), C = fit.cov, L = C.map(r => r.map(() => 0)); for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) { let t = C[i][j]; for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k]; L[i][j] = i === j ? sqrt(max(t, 1e-18)) : t / L[j][j]; }
    const cost = p => (abs(p[3]) > 2 || p[4] > 3 || p[4] < -5 ? Infinity : shoot(MODEL, p, LONG, N).reduce((t, x, i) => t + (y[i] - x) ** 2, 0) / sd / sd); let p = fit.p.slice(), c = cost(p), ok = 0; const out = [], step = 2.38 / sqrt(5);
    for (let k = 0; k < n; k++) { const z = [0, 1, 2, 3, 4].map(() => normal(u)), q = p.map((x, i) => x + step * L[i].reduce((t, a, j) => t + a * z[j], 0)), d = cost(q); if (log(1 - u()) < (c - d) / 2) { p = q; c = d; ok++; } if (k >= n / 10) out.push(p); } return { out, fit, rate: ok / n };
  }
  const cycle = p => (p[3] <= crit ? 0 : p[4] >= 0 ? Infinity : 20 * sqrt((p[3] - crit) / -p[4])), part = (l, q) => { const s = [...l].sort((a, b) => a - b); return s[min(s.length - 1, Math.floor(q * s.length))]; };
  const chain = (e, n) => once(`c${e}|${n}`, () => sample(e, n));
  add('post', { w: 704, h: 340, label: 'Left, five hundred samples of the two damping coefficients that agree with one shot of 20 stations, with the ellipse of the linear estimate. Right, the distribution of the limit cycle amplitude that follows from the samples. It is not symmetric.',
    specs: [{ k: 'e', label: 'Error of one angle', unit: '°', min: 0.2, max: 1, step: 0.1, v: 0.5, dec: 1 }, { k: 'n', label: 'Shot number', unit: '', min: 1, max: 10, step: 1, v: 3, dec: 0 }],
    draw(S) {
      const c = chain(S.e, S.n), G = frame({ x0: 56, y0: 14, w: 290, h: 270, xmin: -0.4, xmax: 1, ymin: -2, ymax: 1, xt: range(-0.4, 1, 0.2).filter((v, i) => i % 2 === 0), yt: range(-2, 1, 0.5), fx: v => f(v, 1), fy: v => f(v, 1), xlab: 'C₀, small angles', ylab: 'C₂, change to 10°', dx: 40 }); let s = G.svg; for (let i = 0; i < c.out.length; i += 9) { const p = c.out[i]; if (p[3] > -0.4 && p[3] < 1 && abs(p[4] + 0.5) < 1.5) s += dot([G.X(p[3]), G.Y(p[4])], 'exp', 1.6); } s += inside(G, [-0.4, 1, -2, 1], oval([c.fit.p[3], c.fit.p[4]], sub(c.fit.cov, 3, 4), 0.95).filter((q, k) => k % 8 === 0), 'accent', 2.4) + dot([G.X(0.3), G.Y(-0.47)], 'ink', 5);
      const A = c.out.map(cycle), bins = Array(20).fill(0); A.forEach(a => { const k = Math.floor((a - 10) / 2); if (k >= 0 && k < 20) bins[k]++; }); const top = max(...bins) / A.length, up = top > 0.4 ? 0.8 : top > 0.2 ? 0.4 : 0.2, H = frame({ x0: 408, y0: 14, w: 282, h: 176, xmin: 10, xmax: 50, ymin: 0, ymax: up, xt: range(10, 50, 10), yt: [0, up / 2, up], fy: v => f(v, 1), xlab: 'amplitude of the limit cycle, degrees', ylab: 'share of samples', dx: 34 }); s += H.svg; bins.forEach((b, i) => { const x = H.X(10 + 2 * i), y = H.Y(b / A.length); if (b) s += area([[x + 1, H.Y(0)], [x + 1, y], [x + H.X(12) - H.X(10) - 1, y], [x + H.X(12) - H.X(10) - 1, H.Y(0)]], 'exp'); }); s += line([H.X(cycle(TRUE)), H.Y(0)], [H.X(cycle(TRUE)), H.Y(up)], 'ink', 2, '6 4');
      const q = x => (isFinite(x) ? f(x, 1) + '°' : 'none'); return s + rows(408, 258, 282, [['middle of the samples', q(part(A, 0.5)), 'exp'], ['95% between', `${q(part(A, 0.025))} and ${q(part(A, 0.975))}`], ['true value', q(cycle(TRUE))]], 30); } });

  /* ---------- error of the estimate against the noise and the flight ---------- */
  const about = (N, sd, A, L) => 4 / ENTRY.perD(MODEL).kI * sqrt(24 / N) * sd / (A * L);
  add('sure', { w: 340, h: 230, label: 'Uncertainty of a constant damping coefficient against the length of the flight, for amplitudes of 4, 8 and 16 degrees. It falls with the length and with the amplitude.', draw() {
    const G = frame({ x0: 48, y0: 12, w: 278, h: 172, xmin: 25, xmax: 200, ymin: 0, ymax: 0.1, xt: [50, 100, 150, 200], yt: [0, 0.05, 0.1], fy: v => f(v, 2), xlab: 'length of the flight, m', ylab: 'error of C, ±', dx: 36 }); return G.svg + [[4, 'comp'], [8, 'accent'], [16, 'exp']].map(([A, c]) => G.curve(range(25, 200, 5).map(L => [L, about(30, 0.5, A, L / 0.07)]), c, 2.8)).join('') + text([G.X(118), G.Y(0.066)], 'A = 4°', { c: 'comp', halo: true }) + text([G.X(76), G.Y(0.052)], '8°', { c: 'accent', halo: true }) + text([G.X(30), G.Y(0.012)], '16°', { c: 'exp', halo: true }); } });

  /* ---------- measurement and simulation together ---------- */
  const mix = (sr, ss, sb, b) => { const w = 1 / (ss * ss + sb * sb) / (1 / (sr * sr) + 1 / (ss * ss + sb * sb)); return sqrt((w * b) ** 2 + ((1 - w) * sr) ** 2 + (w * ss) ** 2); };
  add('fuse', { w: 704, h: 330, label: 'Mean error of the estimated damping coefficient against the bias of the simulation for three ways to use the data. The measurement alone does not depend on the bias. An average that ignores the bias becomes worse in proportion to it. An estimate that allows for a bias stays good.',
    specs: [{ k: 'r', label: 'Error of the measurement', unit: '', min: 0.02, max: 0.15, step: 0.01, v: 0.08, dec: 2 }, { k: 'b', label: 'Bias allowed for, σ_b', unit: '', min: 0.01, max: 0.2, step: 0.01, v: 0.06, dec: 2 }],
    draw(S) {
      const G = frame({ x0: 58, y0: 14, w: 380, h: 262, xmin: 0, xmax: 0.2, ymin: 0, ymax: 0.2, xt: range(0, 0.2, 0.05), yt: range(0, 0.2, 0.05), fx: v => f(v, 2), fy: v => f(v, 2), xlab: 'actual bias of the simulation', ylab: 'mean error of C', dx: 42 }), c = sb => range(0, 0.2, 0.005).map(b => [b, mix(S.r, 0.01, sb, b)]), w = 1 / (1e-4 + S.b ** 2) / (1 / S.r ** 2 + 1 / (1e-4 + S.b ** 2)), a = S.r ** 2, z = sqrt(max(0, a - ((1 - w) ** 2 * a + (w * 0.01) ** 2))) / w;
      return G.svg + line([G.X(0), G.Y(S.r)], [G.X(0.2), G.Y(S.r)], 'mach', 2.6, '7 5') + G.curve(c(0), 'comp', 2.6, DASHED) + G.curve(c(S.b), 'accent', 3.2) + [['measurement alone', 'mach', 0], ['average, bias ignored', 'comp', 1], ['bias allowed for', 'accent', 2]].map(([t, k, i]) => line([462, 40 + 26 * i], [486, 40 + 26 * i], k, 3, i === 1 ? DASHED : i ? '' : '7 5') + text([494, 45 + 26 * i], t, { cls: 'axlab', c: k })).join('') + rows(462, 146, 228, [['Weight of the simulation', f(100 * w, 0) + '%'], ['Stated error of the result', '± ' + f(1 / sqrt(1 / a + 1 / (1e-4 + S.b ** 2)), 3), 'accent'], ['Better than measuring', ''], ['  alone up to a bias of', f(z, 3)]], 32); } });

  FIG.data = { best, MODEL, TRUE, LONG, crit, shot, dev, info, plus, chain, cycle, part, about, mix };
})();
