/* Figures of the section on stability and transition. Uses fig.js (FIG), boundary.js (BL) and stability.js (TS). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { sqrt, PI, sin, cos, exp, log10, max, abs } = Math, mid = { at: 'middle' }, DS = 1.7208;
  // the largest N over all frequencies at Re_x in millions, computed with TS.amplify for F = 14 to 150 x 10^-6 (checked in tools/numbers)
  const ENV = [[0.1, 0], [0.15, 0.07], [0.2, 0.35], [0.3, 0.83], [0.4, 1.29], [0.6, 2.16], [0.8, 2.92], [1, 3.6], [1.3, 4.54], [1.6, 5.35], [2, 6.42], [2.5, 7.53], [3, 8.57], [3.5, 9.52], [4, 10.4], [4.5, 11.2], [5, 11.89]];
  const top = l => l.reduce((a, q) => (q.N > a.N ? q : a));

  add('stages', { w: 704, h: 236, label: 'A boundary layer on a plate from left to right: laminar flow, regular waves that grow, vortices in three dimensions, turbulent spots, and a turbulent layer that is much thicker.', draw() {
    const Y = 176, X0 = 74, X = x => X0 + 600 * x, h = x => (x < 0.62 ? 44 * sqrt(x) : 44 * sqrt(0.62) + 78 * (x - 0.62) ** 0.8 / 0.38 ** 0.8 * 0.9); let s = area([[X(0), Y], ...range(0, 1, 0.01).map(x => [X(x), Y - h(x)]), [X(1), Y]], 'soft', null) + line([X(0), Y], [X(1), Y], 'ink', 4) + poly(range(0, 1, 0.01).map(x => [X(x), Y - h(x)]), 'body', 1.8);
    for (const y of [60, 100, 140]) s += arrow([14, y], [60, y], 'stream', 2, 9);
    s += poly(range(0.14, 0.44, 0.002).map(x => [X(x), Y - 0.55 * h(x) - 0.6 * exp(9 * (x - 0.14)) * sin(2 * PI * (x - 0.14) / 0.05)]), 'exp', 2.4);
    for (let i = 0; i < 4; i++) { const x = 0.46 + 0.04 * i, a = 7 + 2.6 * i; s += poly(range(-1, 1, 0.1).map(t => [X(x) + 13 * (1 - t * t), Y - 0.5 * h(x) + a * t]), 'accent', 2.4); }
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const x = 0.63 + 0.36 * rnd() ** 0.8, y = h(x) * (0.12 + 0.76 * rnd()), q = 3 + 9 * rnd() * (x - 0.5) * 2, a = 6 * rnd(), k = rnd() > 0.35 ? 1 : -1; s += poly(range(0, 1, 0.05).map(t => [X(x) + q * (1 - 0.8 * t) * cos(a + k * 8 * t), Y - y - q * (1 - 0.8 * t) * sin(a + k * 8 * t)]), 'comp', 1.5); }
    return s + [[0.06, 'laminar'], [0.29, 'waves'], [0.525, '3-D vortices'], [0.665, 'spots'], [0.87, 'turbulent']].map(([x, t]) => text([X(x), 204], t, mid)).join('') + text([X(0), 228], 'the waves are drawn much larger than they are', { cls: 'tick' }); } });

  add('neutral', { w: 420, h: 300, label: 'The neutral curve of the flat plate: wave number against the Reynolds number of the displacement thickness. Waves inside the curve grow. The curve begins at a Reynolds number of 520.', draw() {
    const { up, low, crit } = TS.curve(0), A = frame({ x0: 54, y0: 14, w: 348, h: 236, xmin: 0, xmax: 4000, ymin: 0, ymax: 0.4, xt: range(0, 4000, 1000), yt: range(0, 0.4, 0.1), fy: v => f(v, 1), xlab: 'Re of δ*', ylab: 'wave number αδ*', dx: 34 }), P = l => { const o = []; for (const q of l) { if (q.R > 4000) break; o.push([A.X(q.R), A.Y(q.al)]); } return o; }, u = P(up), w = P(low), all = [...u.reverse(), ...w];
    return A.svg + area([...all, [A.X(4000), w[w.length - 1][1]], [A.X(4000), u[0][1]]], 'soft', null) + poly(all, 'accent', 3) + dot([A.X(crit.R), A.Y(crit.al)], 'ink', 5) + text([A.X(crit.R) + 12, A.Y(crit.al) + 5], 'Re = 520') + text([A.X(2100), A.Y(0.19)], 'waves grow', { ...mid, c: 'accent' }) + text([A.X(2900), A.Y(0.35)], 'waves decay', { ...mid, c: 'exp' }) + text([A.X(420), A.Y(0.06)], 'decay', { ...mid, c: 'exp' }); } });

  add('grow', { w: 704, h: 330, label: 'Left: growth rate of a wave of the chosen frequency along the plate. Right: the logarithm of its amplitude, N, with the envelope of all frequencies and the chosen limit for transition.',
    specs: [{ k: 'F', label: 'Frequency F × 10⁶', unit: '', min: 16, max: 100, step: 2, v: 40, dec: 0 }, { k: 'n', label: 'N at transition', unit: '', min: 3, max: 11, step: 0.5, v: 9, dec: 1 }],
    draw(S) {
      const l = TS.amplify(S.F * 1e-6), t = top(l), o = { y0: 14, xmin: 0, xmax: 5, xt: range(0, 5, 1), xlab: 'Reₓ, millions' }, A = frame({ ...o, x0: 62, w: 250, h: 170, ymin: -0.005, ymax: 0.015, yt: [-0.005, 0, 0.005, 0.01, 0.015], fy: v => f(v, 3), ylab: 'growth −αᵢδ*', dx: 48 }), C = frame({ ...o, x0: 400, w: 282, h: 170, ymin: 0, ymax: 12, yt: range(0, 12, 3), ylab: 'N', dx: 26 });
      let s = A.svg + A.curve(l.map(q => [q.Re / 1e6, q.g]), 'exp', 2.8) + C.svg + C.curve(ENV, 'mach', 2.2, '6 4') + C.curve(l.map(q => [q.Re / 1e6, q.N]), 'accent', 3) + line([C.X(0), C.Y(S.n)], [C.X(5), C.Y(S.n)], 'comp', 1.8, '4 4');
      const i = ENV.findIndex(q => q[1] >= S.n), a = ENV[i - 1], b = ENV[i], x = a[0] + (S.n - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); s += dot([C.X(x), C.Y(S.n)], 'comp', 5) + text([C.X(4.9), C.Y(0.6)], 'dashed: envelope of all waves', { cls: 'tick', at: 'end' });
      return s + rows(62, 262, 280, [['this wave grows from Reₓ', f(l[0].Re / 1e6, 2) + ' million'], ['until', t === l[l.length - 1] ? 'beyond the plot' : f(t.Re / 1e6, 2) + ' million']], 30) + rows(400, 262, 282, [['its largest N', f(t.N, 1), 'accent'], ['transition, first wave with N', f(x, 2) + ' million', 'comp']], 30); } });

  // critical wave for a list of m, each started from its neighbor
  let list = null; const critical = () => { if (list) return list; list = []; let g; for (const m of [0, 0.02, 0.05, 0.0803, 0.111, 0.15, 0.2, 0.3, 0.45, 0.65, 1]) { g = TS.critical(m, g); list.push({ m, H: TS.base(m).H, R: g.R }); } g = undefined; for (const m of [-0.02, -0.035, -0.05, -0.065, -0.08, BL.SEP]) { g = TS.critical(m, g); list.unshift({ m, H: TS.base(m).H, R: g.R }); } return list; };
  add('critical', { w: 340, h: 300, label: 'Critical Reynolds number of the displacement thickness against the shape factor, on a logarithmic scale. It falls from more than ten thousand at a stagnation point over 520 on the plate to 67 at separation.', draw() {
    const A = frame({ x0: 56, y0: 14, w: 266, h: 236, xmin: 2, xmax: 4.2, ymin: 1.5, ymax: 4.5, xt: [2, 2.5, 3, 3.5, 4], yt: [2, 3, 4], fy: v => ({ 2: '100', 3: '1000', 4: '10⁴' })[v], xlab: 'shape factor H', ylab: 'critical Re of δ*', dx: 40 }), l = critical();
    return A.svg + A.curve(l.map(q => [q.H, log10(q.R)]), 'accent', 3) + [[1, 'stagnation point', 'exp', 10, -4], [0, 'plate', 'ink', 10, -4], [BL.SEP, 'separation', 'comp', -4, -14]].map(([m, n, c, dx, dy]) => { const q = l.find(e => e.m === m), p = [A.X(q.H), A.Y(log10(q.R))]; return dot(p, c, 5) + text([p[0] + dx, p[1] + dy], n, { c, at: m < 0 ? 'end' : 'start' }); }).join('') + text([A.X(2.75), A.Y(3.6)], 'pressure falls: left', { cls: 'tick' }) + text([A.X(2.75), A.Y(3.42)], 'pressure rises: right', { cls: 'tick' }); } });

  add('cross', { w: 380, h: 290, label: 'A swept wing from above. The outer streamline is curved, the streamline at the wall is curved more toward the inside. A small plot shows the crossflow velocity with a point of inflection.', draw() {
    const P = (x, y) => [30 + 200 * y, 40 + 92 * y + 150 * x]; let s = area([P(0, 0), P(0, 1), P(1, 1), P(1, 0)], 'soft', 'body', 2.2) + arrow([44, 8], [44, 36], 'stream', 2.4);
    const curve = (y0, a, c, w) => { const l = range(0, 1, 0.04).map(x => { const [X, Y] = P(x, y0); return [X + a * (sin(PI * x) * 0.9 - 0.5 * x), Y]; }); return poly(l, c, w) + arrow(l[l.length - 2], l[l.length - 1], c, w, 9); };
    s += curve(0.62, -14, 'exp', 2.8) + curve(0.62, -44, 'accent', 2.6) + text([252, 226], 'outer streamline', { c: 'exp' }) + text([252, 246], 'near the wall', { c: 'accent' });
    const A = frame({ x0: 282, y0: 14, w: 84, h: 140, xmin: 0, xmax: 1, ymin: 0, ymax: 1, xt: [], yt: [], xlab: '', ylab: 'y/δ', dx: 12 }), g = y => 6.75 * y * (1 - y) ** 2; s += A.svg + poly(range(0, 1, 0.02).map(y => [A.X(g(y)), A.Y(y)]), 'accent', 2.6) + dot([A.X(g(2 / 3)), A.Y(2 / 3)], 'comp', 4.5) + text([324, 172], 'crossflow', mid) + text([324, 190], 'dot: inflection', { ...mid, cls: 'tick' });
    return s; } });
  FIG.waves = { ENV, top, critical, DS };
})();
