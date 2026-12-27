/* Figures of the section on compressibility corrections and transonic flow. Uses fig.js (FIG), gas.js (GAS) and airfoil.js (AF). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sqrt, abs, max, min } = Math, mid = { at: 'middle' }, G = 1.4;
  /* ---------- corrections of an incompressible pressure coefficient c for the Mach number M ---------- */
  const pg = (c, M) => c / sqrt(1 - M * M), kt = (c, M) => { const b = sqrt(1 - M * M); return c / (b + M * M / (1 + b) * c / 2); }, la = (c, M) => { const b = sqrt(1 - M * M), d = b + M * M * (1 + 0.2 * M * M) / (2 * b) * c; return d > 0 ? c / d : -Infinity; };
  const crit = M => (((1 + 0.2 * M * M) / 1.2) ** 3.5 - 1) / (0.7 * M * M), local = (cp, M) => sqrt(max(0, 5 * ((1 + 0.2 * M * M) / max(1e-9, 1 + 0.7 * M * M * cp) ** (2 / 7) - 1)));
  const mcr = (rule, c) => { let a = 0.05, b = 0.9999; for (let i = 0; i < 60; i++) { const m = (a + b) / 2, v = rule(c, m); if (v < 0 && v > crit(m)) a = m; else b = m; } return (a + b) / 2; };
  // lowest incompressible Cp of a symmetric NACA airfoil at zero angle, from the panel method; its error falls as 1/n, so two runs remove it
  const least = t => { const go = n => min(...AF.panels(AF.naca(0, 0, t).outline(n)).at(0).mid.map(q => q.cp)); return 2 * go(320) - go(160); };

  /* ---------- transonic small disturbance equation for a symmetric biconvex airfoil at zero angle ----------
     d/dx[(1 - M^2) u - (g + 1) M^2 u^2/2] + dv/dy = 0 with u = phi_x, v = phi_y, solved column by column in the direction of the flow
     (Murman and Cole): centered differences where the flow is subsonic, upwind ones where it is supersonic, and both at a shock. */
  const memo = {};
  function tsd(M, t, nb = 50, L = 8) {
    const key = [M, t, nb].join('|'); if (memo[key]) return memo[key];
    const A = 1 - M * M, B = (G + 1) * M * M, h = 1 / nb, X = [], y = [0], pre = []; let s = h, p = -0.1; while (p > -L) { s *= 1.22; p -= s; pre.unshift(p); } X.push(...pre); for (let i = 0; i <= 65 * nb / 50; i++) X.push(-0.1 + i * h); s = h; p = 1.2; while (p < 1 + L) { s *= 1.22; p += s; X.push(p); }
    s = 1.2 * h; while (y[y.length - 1] < 5 * L) { y.push(y[y.length - 1] + s); s *= 1.13; }
    const nx = X.length, ny = y.length, Yt = z => (z <= 0 || z >= 1 ? 0 : 2 * t * z * (1 - z)), slope = X.map((q, i) => { if (!i || i === nx - 1) return 0; const a = (q + X[i - 1]) / 2, b = (q + X[i + 1]) / 2; return (Yt(b) - Yt(a)) / (b - a); }), P = X.map(() => new Float64Array(ny)), up = new Float64Array(ny), dn = new Float64Array(ny), c = new Float64Array(ny), d = new Float64Array(ny), step = new Float64Array(ny);
    for (let j = 1; j < ny - 1; j++) { const a = y[j] - y[j - 1], b = y[j + 1] - y[j]; dn[j] = 2 / a / (a + b); up[j] = 2 / b / (a + b); } up[0] = 2 / y[1] ** 2;
    let err = 1, it = 0; for (; it < 60 * nb && err > 2e-6; it++) { err = 0; step.fill(0);
      for (let i = 2; i < nx - 1; i++) {
        const h0 = X[i - 1] - X[i - 2], h1 = X[i] - X[i - 1], h2 = X[i + 1] - X[i], D = (h1 + h2) / 2, D1 = (h0 + h1) / 2, q = P[i], l = P[i - 1], ll = P[i - 2], r = P[i + 1]; let cc = 0, dd = 0;
        for (let j = 0; j < ny - 1; j++) {
          const a = A - B * ((r[j] - q[j]) / h2 + (q[j] - l[j]) / h1) / 2, b = A - B * ((q[j] - l[j]) / h1 + (l[j] - ll[j]) / h0) / 2; let m = -(up[j] + dn[j]), z = j ? 0 : 2 / y[1] * slope[i];
          if (a >= 0) { m -= a / D * (1 / h1 + 1 / h2); z -= a / D * (l[j] / h1 + r[j] / h2); }                                  // subsonic part, here
          if (b < 0) { m += b / D1 / h1; z += b / D1 * (l[j] / h1 + (l[j] - ll[j]) / h0); }                                     // supersonic part, one column upstream
          if (a < 0 || b < 0) { const k = 0.3 * abs(b < 0 ? b : a) / h1 / h1; m -= k; z -= k * (q[j] + step[j]); }               // damping, gone when converged
          const e = m - (j ? dn[j] * cc : 0); cc = c[j] = up[j] / e; dd = d[j] = (z - (j ? dn[j] * dd : 0)) / e;
        }
        let v = 0; for (let j = ny - 2; j >= 0; j--) { v = d[j] - c[j] * v; const a = A - B * (r[j] - l[j]) / (h1 + h2), g = (a > 0 ? 1.7 : 1) * (v - q[j]); if (abs(g) > err) err = abs(g); step[j] = g; q[j] += g; }
      } }
    const u = (i, j) => (P[i + 1][j] - P[i - 1][j]) / (X[i + 1] - X[i - 1]), cp = X.map((q, i) => (i && i < nx - 1 ? -2 * u(i, 0) : 0)), cs = -2 * A / B; let cd = 0; for (let i = 1; i < nx - 1; i++) cd += 2 * cp[i] * slope[i] * (X[i + 1] - X[i - 1]) / 2;
    const zone = X.map((q, i) => { if (!i || i === nx - 1) return 0; let j = 0; while (j < ny - 1 && -2 * u(i, j) < cs) j++; if (!j) return 0; const a = -2 * u(i, j - 1), b = -2 * u(i, j); return y[j - 1] + (y[j] - y[j - 1]) * (cs - a) / (b - a); }), on = X.map((q, i) => i).filter(i => X[i] > 0.02 && X[i] < 1.05 && cp[i] < cs);
    return memo[key] = { X, y, P, cp, cs, cd, zone, u, A, B, it, err, on, from: on.length ? X[on[0]] : null, shock: on.length ? X[on[on.length - 1]] + h / 2 : null, low: min(...cp.slice(1, -1)) };
  }
  const pocket = (r, X, Y, side) => { const l = r.X.map((x, i) => [x, r.zone[i]]).filter(q => q[1] > 0 && q[0] > -0.02 && q[0] < 1.1); if (l.length < 2) return ''; const a = l[0][0], b = l[l.length - 1][0]; return area([[X(a), Y(0)], ...l.map(q => [X(q[0]), Y(side * q[1])]), [X(b), Y(0)]], 'line'); };
  const lens = (t, X, Y, c = 'soft') => area([...range(0, 1, 0.02).map(x => [X(x), Y(2 * t * x * (1 - x))]), ...range(0, 1, 0.02).reverse().map(x => [X(x), Y(-2 * t * x * (1 - x))])], c, 'body', 2.4);
  const front = (r, X, Y) => { if (!r.on.length) return ''; const i = r.on[r.on.length - 1], edge = [[r.shock, 0]]; for (let j = i; j > i - 4 && r.zone[j] > edge[edge.length - 1][1]; j--) { const [x, y] = edge[edge.length - 1], t = min(1, (0.5 - y) / (r.zone[j] - y)); edge.push([x + t * (r.X[j] - x), y + t * (r.zone[j] - y)]); if (t < 1) break; } return [1, -1].map(k => poly(edge.map(q => [X(q[0]), Y(k * q[1])]), 'comp', 4)).join(''); };      // the rear edge of the supersonic zone

  /* ---------- three Mach numbers ---------- */
  add('pockets', { w: 704, h: 214, label: 'A thin airfoil at three Mach numbers. At Mach 0.80 the flow is subsonic everywhere. At Mach 0.87 a region of supersonic flow stands over the middle and ends in a shock. At Mach 0.90 the region is much larger, and the shock is near the trailing edge.', draw() {
    return [0.8, 0.87, 0.9].map((M, i) => { const r = tsd(M, 0.06), x0 = 26 + i * 236, X = x => x0 + 172 * x, Y = y => 96 - 172 * min(0.5, max(-0.5, y)); return pocket(r, X, Y, 1) + pocket(r, X, Y, -1) + lens(0.06, X, Y) + front(r, X, Y) + text([X(0.5), 200], 'M∞ = ' + f(M, 2), mid); }).join('') + text([16, 14], 'gray: faster than sound, red: shock', { cls: 'axlab' }); } });

  /* ---------- live: from the incompressible pressure to the critical Mach number ---------- */
  const RULES = [['Prandtl–Glauert', pg, 'exp'], ['Kármán–Tsien', kt, 'accent'], ['Laitone', la, 'stream']];
  add('critical', { w: 704, h: 330, label: 'Lowest pressure coefficient against Mach number from three correction rules, and the critical pressure coefficient, which falls toward zero at Mach 1. Where a curve meets the critical one, the flow first reaches the speed of sound.',
    specs: [{ k: 'c', label: 'Lowest incompressible Cₚ', unit: '', min: -2, max: -0.1, step: 0.05, v: -0.5, dec: 2 }, { k: 'm', label: 'Mach number M∞', unit: '', min: 0.1, max: 0.9, step: 0.01, v: 0.6, dec: 2 }],
    draw(S) {
      const top = max(1, min(4, -2.2 * S.c)), P = frame({ x0: 52, y0: 14, w: 370, h: 270, xmin: 0, xmax: 1, ymin: 0, ymax: top, xt: range(0, 1, 0.2), yt: range(0, top, top > 2 ? 1 : top > 1.2 ? 0.5 : 0.2), fx: v => f(v, 1), fy: v => f(-v, 1), xlab: 'M∞', ylab: 'lowest Cₚ', dx: 38 }), ms = range(0.02, 0.985, 0.005); let q = P.svg + P.curve(ms.map(m => [m, -crit(m)]), 'ink', 2.4, '7 5');
      RULES.forEach(([n, r, c]) => { const m = mcr(r, S.c); q += P.curve(ms.filter(x => x <= min(0.97, m + 0.12)).map(x => [x, -r(S.c, x)]), c, 2.6) + dot([P.X(m), P.Y(-crit(m))], c, 5); }); q += line([P.X(S.m), P.Y(0)], [P.X(S.m), P.Y(top)], 'mach', 1.4, '4 4') + text([P.X(0.02), P.Y(0) - 8], 'dashed: speed of sound', { cls: 'axlab', halo: true });
      const val = r => { const v = r(S.c, S.m); return v < -1 / (0.7 * S.m * S.m) || v > 0 ? 'no answer' : f(v, 3); };
      return q + text([466, 36], `Lowest Cₚ at Mach ${f(S.m, 2)}`) + rows(466, 64, 228, [...RULES.map(([n, r, c]) => [n, val(r), c]), ['Speed of sound', f(crit(S.m), 3)]], 28) + text([466, 200], 'Critical Mach number') + rows(466, 228, 228, RULES.map(([n, r, c]) => [n, f(mcr(r, S.c), 3), c]), 28); } });

  /* ---------- live: the transonic airfoil ---------- */
  add('transonic', { w: 704, h: 404, label: 'A biconvex airfoil at zero angle in transonic flow: the region of supersonic flow, the shock, and the pressure along the chord with the pressure at the speed of sound as a dashed line. As the Mach number rises the region grows and the shock moves back and becomes stronger.',
    specs: [{ k: 'm', label: 'Mach number M∞', unit: '', min: 0.6, max: 0.92, step: 0.005, v: 0.87, dec: 3 }, { k: 't', label: 'Thickness t/c', unit: '%', min: 4, max: 12, step: 1, v: 6, dec: 0 }],
    draw(S) {
      const t = S.t / 100, r = tsd(S.m, t), x0 = 70, W = 340, X = x => x0 + W * x, Y = y => 108 - W * min(0.27, max(-0.27, y)), lo = max(0.6, -1.15 * r.low), P = frame({ x0, y0: 224, w: W, h: 142, xmin: 0, xmax: 1, ymin: -0.4, ymax: lo, xt: range(0, 1, 0.25), yt: range(-0.4, lo, 0.4), fx: v => f(v, 2), fy: v => f(-v, 1), xlab: 'x/c', ylab: 'Cₚ', dx: 40 });
      const l = r.X.map((x, i) => [x, -r.cp[i]]).filter(q => q[0] > 0.015 && q[0] < 0.985); let q = text([20, 16], `M∞ = ${f(S.m, 3)},  t/c = ${S.t}%`, { cls: 'state' }) + pocket(r, X, Y, 1) + pocket(r, X, Y, -1) + lens(t, X, Y) + front(r, X, Y) + arrow([16, 108], [58, 108], 'stream', 2.4) + P.svg + line([P.X(0), P.Y(-r.cs)], [P.X(1), P.Y(-r.cs)], 'ink', 1.8, '7 5') + P.curve(l, 'accent', 3);
      const i = r.on.length ? r.on.reduce((a, b) => (r.cp[b] < r.cp[a] ? b : a)) : 0, M1 = r.on.length ? local(r.cp[i], S.m) : 0;
      return q + rows(466, 48, 226, [['Lowest Cₚ', f(r.low, 3), 'accent'], ['Prandtl–Glauert', f(-8 * t / PI / sqrt(1 - S.m * S.m), 3)], ['Cₚ at the speed of sound', f(r.cs, 3)], ['Highest local Mach number', f(local(r.low, S.m), 2)], ['Supersonic from x/c', r.on.length ? f(max(0, r.from), 2) : '—'], ['Shock at x/c', r.on.length ? f(r.shock, 2) : '—', 'comp'], ['Wave drag coefficient', f(r.cd < 2e-4 ? 0 : r.cd, 4), 'comp']], 34) + text([466, 316], 'gray: faster than sound', { cls: 'axlab' }) + text([466, 338], 'red: shock', { cls: 'axlab', c: 'comp' }); } });

  /* ---------- drag rise: tsd() with 100 cells per chord, at the Mach numbers MS; tools/numbers computes some of them again ---------- */
  const RISE = { ms: [0.7, 0.71, 0.72, 0.73, 0.74, 0.75, 0.76, 0.77, 0.78, 0.79, 0.8, 0.81, 0.82, 0.83, 0.84, 0.85, 0.86, 0.87, 0.88, 0.89, 0.9, 0.91, 0.92, 0.93], cd: { 6: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0014, 0.005, 0.0124, 0.0243, 0.0365, 0.037, 0.0368], 9: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0003, 0.0014, 0.0049, 0.0122, 0.025, 0.0438, 0.0658, 0.0741, 0.0738, 0.0735, NaN, NaN], 12: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0005, 0.0022, 0.0068, 0.0159, 0.0313, 0.0542, 0.084, 0.1142, 0.1215, 0.121, 0.1204, 0.1197, NaN, NaN, NaN] } };
  add('rise', { w: 340, h: 268, label: 'Wave drag coefficient of biconvex airfoils with 6, 9 and 12 percent thickness against Mach number. The drag is almost zero up to a Mach number that is lower for thicker airfoils, and then rises steeply.', draw() {
    const P = frame({ x0: 50, y0: 12, w: 278, h: 210, xmin: 0.7, xmax: 0.95, ymin: 0, ymax: 0.05, xt: range(0.7, 0.95, 0.05), yt: range(0, 0.05, 0.01), fx: v => f(v, 2), fy: v => f(v, 2), xlab: 'M∞', ylab: 'wave drag coefficient', dx: 38 }); let q = P.svg;
    [[12, 'comp', 0.825], [9, 'exp', 0.862], [6, 'accent', 0.904]].forEach(([t, c, x]) => { q += P.curve(FIG.rise.ms.map((m, i) => [m, FIG.rise.cd[t][i]]), c, 2.8) + text([P.X(x), P.Y(t === 12 ? 0.031 : t === 9 ? 0.0405 : 0.021)], t + '%', { cls: 'axlab', c, at: t === 6 ? 'start' : 'end', halo: true }); }); return q; } });

  /* ---------- similarity ---------- */
  const simK = (M, t) => (1 - M * M) / ((G + 1) * M * M * t) ** (2 / 3), sameK = (K, t) => { let a = 0.3, b = 0.9999; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (simK(m, t) > K) a = m; else b = m; } return (a + b) / 2; };
  add('similar', { w: 340, h: 268, label: 'Scaled pressure along the chord for an airfoil of 6 percent at Mach 0.87 and one of 12 percent at Mach 0.807. The two computed curves fall on each other.', draw() {
    const P = frame({ x0: 44, y0: 12, w: 284, h: 210, xmin: 0, xmax: 1, ymin: -2, ymax: 5, xt: range(0, 1, 0.25), yt: range(-2, 5, 1), fx: v => f(v, 2), fy: v => f(-v, 0), xlab: 'x/c', ylab: 'scaled Cₚ', dx: 30 }), M2 = sameK(simK(0.87, 0.06), 0.12), go = (M, t) => { const r = tsd(M, t), k = (2.4 * M * M) ** (1 / 3) / t ** (2 / 3); return r.X.map((x, i) => [x, -k * r.cp[i]]).filter(q => q[0] > 0.015 && q[0] < 0.985); };
    return P.svg + P.curve(go(0.87, 0.06), 'accent', 5) + P.curve(go(M2, 0.12), 'ink', 1.8, '6 4') + text([P.X(0.24), P.Y(-0.9)], '6% at Mach 0.870', { cls: 'axlab', c: 'accent', halo: true }) + text([P.X(0.24), P.Y(-1.5)], `12% at Mach ${f(M2, 3)}, dashed`, { cls: 'axlab', halo: true }); } });

  /* ---------- shock and boundary layer ---------- */
  add('lambda', { w: 704, h: 232, label: 'Left: a weak shock on an airfoil surface with a boundary layer that stays attached. Middle: a stronger shock splits near the wall into two legs like the Greek letter lambda, over a separated region. Right: the shock moves forward and back while the separated region grows and shrinks.', draw() {
    const wall = (x, w) => area([[x, 178], [x + w, 178], [x + w, 190], [x, 190]], 'line') + line([x, 178], [x + w, 178], 'body', 2.6), bl = (x, l) => poly(l.map(([a, b]) => [x + a, 178 - b]), 'exp', 2.2); let q = '';
    q += wall(16, 200) + arrow([22, 70], [72, 70], 'stream', 2.4) + line([122, 34], [122, 168], 'comp', 4) + bl(16, [[0, 7], [80, 9], [104, 11], [120, 16], [140, 19], [200, 21]]) + text([116, 20], 'attached', mid) + text([116, 214], 'Mach number ahead below about 1.3', { cls: 'axlab', at: 'middle' });
    q += wall(254, 200) + area([[254 + 84, 178], [254 + 112, 164], [254 + 150, 158], [254 + 200, 158], [254 + 200, 178]], 'soft') + line([374, 34], [374, 118], 'comp', 4) + line([374, 118], [338, 170], 'comp', 3) + line([374, 118], [384, 156], 'comp', 3) + bl(254, [[0, 7], [70, 9], [84, 12], [112, 24], [150, 32], [200, 36]]) + text([354, 20], 'separated', { at: 'middle', c: 'comp' }) + text([354, 214], 'a stronger shock: λ-foot', { cls: 'axlab', at: 'middle' });
    q += wall(492, 200) + line([560, 34], [560, 160], 'comp', 2.2, '6 4') + line([624, 34], [624, 160], 'comp', 4) + arrow([596, 60], [566, 60], 'ink', 2) + arrow([588, 60], [618, 60], 'ink', 2) + bl(492, [[0, 7], [60, 10], [80, 26], [120, 40], [200, 54]]) + bl(492, [[0, 7], [124, 11], [140, 18], [200, 24]]) + text([592, 20], 'buffet', { at: 'middle', c: 'comp' }) + text([592, 214], 'shock and separation take turns', { cls: 'axlab', at: 'middle' }); return q; } });

  FIG.tr = { pg, kt, la, crit, local, mcr, least, tsd, simK, sameK }; FIG.rise = RISE;
})();
