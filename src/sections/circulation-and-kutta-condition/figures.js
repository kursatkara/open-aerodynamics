/* Figures of the section on circulation. Uses fig.js (FIG), airfoil.js (AF) and potential.js (PF). Lengths in chords, speeds in V∞. */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, sqrt, abs, min, max, hypot, exp } = Math, RD = 180 / PI, mid = { at: 'middle' };
  /* lift after a sudden start: H. Wagner's function in the approximation of R. T. Jones, s = distance traveled in half chords */
  const wagner = s => 1 - 0.165 * exp(-0.0455 * s) - 0.335 * exp(-0.3 * s), when = y => { let a = 0, b = 200; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (wagner(c) < y) a = c; else b = c; } return a; };

  /* streamlines around a Joukowski airfoil in a window: put maps [x, y] in chords from the quarter chord to the figure, k = fraction of
     the Kutta circulation, box = [x0, y0, x1, y1] in the figure */
  function flow(J, put, box, n, width = 1.4) {
    const { C, a } = J, X0 = -5.2 * a, R = 5.2 * a; let s = ''; const seen = q => q[0] >= box[0] && q[0] <= box[2] && q[1] >= box[1] && q[1] <= box[3];
    const show = (l, c, w) => { let part = []; const go = () => { if (part.length > 1) s += poly(part, c, w); part = []; }; l.forEach(q => { const p = put(J.place(...q)); if (seen(p)) part.push(p); else go(); }); go(); };
    const dy = 7.2 * a / n; for (let i = 0; i < n; i++) { const want = (i + 0.5 - n / 2) * dy; let lo = -9 * a, hi = 9 * a; for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; if (C.psi(X0, m) < want) lo = m; else hi = m; } show(PF.trace(C.vel, [X0, (lo + hi) / 2], 0.09 * a, q => q[0] > R, 260).filter(q => hypot(...q) > a * 1.0005), 'stream', width); }
    J.stag.forEach((t, i) => { const d = i ? 1 : -1, p = [1.012 * a * cos(t), 1.012 * a * sin(t)]; show([[a * cos(t), a * sin(t)], ...PF.trace(C.vel, p, d * 0.05 * a, q => abs(q[0]) > R, 200).filter(q => hypot(...q) > a * 1.0005)], 'accent', 2.2); });
    return s;
  }
  const outline = (J, put) => range(0, 180, 1).map(i => put(J.place(J.a * cos(PI * i / 90), J.a * sin(PI * i / 90))));

  /* ---------- three flows, one airfoil ---------- */
  add('three', { w: 704, h: 226, label: 'The same airfoil at the same angle of attack in three possible flows. Without circulation the rear dividing streamline leaves from the upper surface. With one certain circulation it leaves from the trailing edge. With more, it leaves from the lower surface.', draw() {
    let s = ''; [[0, 'Γ = 0', 'the air turns around the edge'], [1, 'Γ of the Kutta condition', 'it leaves the edge smoothly'], [2, 'twice as much', 'it turns around the edge again']].forEach(([k, t, u], i) => { const J = AF.joukowski(0.1, 0.05, 15 / RD, k, PF.cylinder), o = [68 + 238 * i, 96], put = ([x, y]) => [o[0] + 128 * x, o[1] - 128 * y], b = [4 + 238 * i, 10, 224 + 238 * i, 172];
      s += flow(J, put, b, 13, 1.2) + area(outline(J, put), 'soft', 'body', 2); const r = put(J.place(J.a * cos(J.stag[1]), J.a * sin(J.stag[1]))); s += dot(r, 'accent', 4.5) + text([114 + 238 * i, 196], t, { at: 'middle', c: k === 1 ? 'accent' : '' }) + text([114 + 238 * i, 216], u, { cls: 'tick', at: 'middle' }); });
    return s; } });

  /* ---------- the closed curve ---------- */
  add('loop', { w: 340, h: 214, label: 'A closed curve C around an airfoil. At a point of the curve the velocity V and the element ds are drawn. The positive sense of the circulation is clockwise.', draw() {
    const F = AF.naca(0.03, 0.4, 0.13), a = 6 / RD, P = ([x, z]) => [92 + 150 * (x * cos(a) + z * sin(a)), 104 - 150 * (z * cos(a) - x * sin(a))], C = t => [168 + (134 + 12 * cos(3 * t)) * cos(t), 110 - (84 + 8 * sin(2 * t)) * sin(t)]; let s = area(F.outline(70).map(P), 'soft', 'body', 2.2) + poly(range(0, 72, 1).map(i => C(PI * i / 36)), 'accent', 2, '7 5');
    const t = 1.95, p = C(t), q = C(t + 0.02), L = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; s += arrow(p, [p[0] + 58 * u[0], p[1] + 58 * u[1]], 'accent', 3) + arrow(p, [p[0] + 74, p[1] + 14], 'exp', 2.4) + dot(p, 'ink', 4) + text([p[0] + 60 * u[0], p[1] + 60 * u[1] - 6], 'ds', { c: 'accent', at: 'middle' }) + text([p[0] + 80, p[1] + 24], 'V', { c: 'exp' });
    return s + text([300, 60], 'C', { c: 'accent' }) + text([170, 210], 'Γ is positive when the flow runs clockwise', mid); } });

  /* ---------- the two kinds of trailing edge ---------- */
  add('edge', { w: 340, h: 214, label: 'Two trailing edges. At an edge with an angle the velocities along both sides have different directions, so both must be zero at the edge. At a cusp both sides are parallel and the velocities are equal.', draw() {
    const part = (x, a, t, u) => { const T = [x, 88], g = a / RD, U = [x - 120, 88 - 120 * Math.tan(g) - 6], L = [x - 120, 88 + 120 * Math.tan(g)], up = r => (a ? [T[0] - 120 * r, T[1] - 120 * r * Math.tan(g)] : [T[0] - 120 * r, T[1] - 34 * r * r]), lo = r => (a ? [T[0] - 120 * r, T[1] + 120 * r * Math.tan(g)] : [T[0] - 120 * r, T[1] + 6 * r * r]), R = range(0, 10, 1).map(i => i / 10);
      let s = area([...R.map(up), ...R.map(lo).reverse()], 'soft') + poly(R.map(up), 'body', 2.4) + poly(R.map(lo), 'body', 2.4) + dot(T, 'accent', 4.5); const n = a ? [[0.75, 34], [0.45, 24], [0.22, 14]] : [[0.75, 34], [0.4, 32]]; for (const [r, l] of n) for (const [h, k] of [[up, -1], [lo, 1]]) { const p = h(r), q = h(r - 0.05), d = hypot(q[0] - p[0], q[1] - p[1]); s += arrow([p[0], p[1] + 7 * k], [p[0] + l * (q[0] - p[0]) / d, p[1] + 7 * k + l * (q[1] - p[1]) / d], k < 0 ? 'exp' : 'comp', 2); }
      if (!a) s += arrow([T[0] + 5, T[1]], [T[0] + 36, T[1] + 1], 'accent', 2.2); return s + text([x - 60, 160], t, mid) + text([x - 60, 180], u, { cls: 'tick', at: 'middle' }); };
    return part(134, 17, 'edge with an angle', 'V = 0 on both sides') + part(296, 0, 'cusp', 'equal speeds, not zero') + text([170, 208], 'in both: equal pressure at the edge', { at: 'middle', c: 'accent' }); } });

  /* ---------- the circle and the airfoil ---------- */
  add('map', { w: 704, h: 250, label: 'Left: a circle in the zeta plane with its center up and to the left of the origin. It passes through the point b on the real axis, at the angle beta below the horizontal through the center. Right: the airfoil that the transformation makes of it; b becomes the trailing edge.', draw() {
    const e = 0.12, h = 0.14, a = hypot(1 + e, h), k = 84, o = [180, 128], P = ([x, y]) => [o[0] + k * x, o[1] - k * y], c = P([-e, h]), b = P([1, 0]); let s = line(P([-1.8, 0]), P([1.75, 0]), 'mach', 1.2, '5 4') + line(P([0, -1.35]), P([0, 1.4]), 'mach', 1.2, '5 4') + `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(a * k).toFixed(1)}" style="fill:none;stroke:var(--body)" stroke-width="2.4"/>`;
    s += line(c, b, 'accent', 2) + line(c, [c[0] + 70, c[1]], 'mach', 1.2) + text([(c[0] + b[0]) / 2 + 2, c[1] + 25], 'a', { c: 'accent' }) + text([c[0] + 50, c[1] - 5], 'β', { c: 'accent' }) + dot(c, 'accent', 4) + dot(b, 'comp', 5) + text([b[0] + 9, b[1] + 19], 'b', { c: 'comp' }) + text([c[0] - 6, c[1] - 9], '(−ε, h)', { at: 'end' }) + text([28, 20], 'ζ plane');
    s += arrow([338, 110], [400, 110], 'ink', 2.2) + text([369, 98], 'z = ζ + b²/ζ', mid); const q = [560, 134], Z = t => { const x = -e + a * cos(t), y = h + a * sin(t), r = x * x + y * y; return [q[0] + 62 * (x + x / r), q[1] - 62 * (y - y / r)]; }; s += line([q[0] - 140, q[1]], [q[0] + 140, q[1]], 'mach', 1.2, '5 4') + area(range(0, 180, 1).map(i => Z(PI * i / 90)), 'soft', 'body', 2.4) + dot([q[0] + 124, q[1]], 'comp', 5) + text([q[0] + 126, q[1] + 24], '2b', { c: 'comp', at: 'middle' }) + text([440, 20], 'z plane') + text([560, 190], 'ε gives thickness, h gives camber', mid);
    return s; } });

  /* ---------- live: the airfoil, its circulation and the pressures ---------- */
  add('kutta', { w: 704, h: 440, label: 'Streamlines around a Joukowski airfoil for a chosen share of the circulation of the Kutta condition, with both stagnation points marked, and the pressure coefficient along the chord.',
    specs: [{ k: 'k', label: 'Circulation', unit: '% of Kutta', min: 0, max: 150, step: 5, v: 40, dec: 0 }, { k: 'a', label: 'Angle of attack α', unit: '°', min: -4, max: 12, step: 0.5, v: 8, dec: 1 }, { k: 'h', label: 'Camber: center up, h/b', unit: '', min: 0, max: 0.2, step: 0.01, v: 0.05, dec: 2 }],
    draw(S) {
      const J = AF.joukowski(0.1, S.h, S.a / RD, S.k / 100, PF.cylinder), put = ([x, y]) => [120 + 250 * x, 160 - 250 * y], box = [8, 14, 428, 306]; let s = flow(J, put, box, 17) + area(outline(J, put), 'soft', 'body', 2.4);
      J.stag.forEach(t => { s += dot(put(J.place(J.a * cos(t), J.a * sin(t))), 'accent', 5.5); }); s += `<rect x="8" y="14" width="420" height="292" style="fill:none;stroke:var(--line)" stroke-width="1"/>`;
      const G = frame({ x0: 490, y0: 14, w: 200, h: 292, xmin: 0, xmax: 1, ymin: -1, ymax: 5, xt: [0, 0.5, 1], yt: range(-1, 5, 1), fy: y => f(-y, 0), xlab: 'x/c', ylab: 'Cₚ', dx: 34 }); s += G.svg;
      const list = range(1, 359, 1).map(i => { const t = J.te + 2 * PI * i / 360, [x] = J.foil(J.a * cos(t), J.a * sin(t)), v = J.speed(t); return [x, v * v - 1]; }), n = list.reduce((m, q, i) => (q[0] < list[m][0] ? i : m), 0); s += G.curve(list.slice(0, n + 1), 'exp') + G.curve(list.slice(n), 'comp');
      s += text([680, 34], 'upper', { c: 'exp', at: 'end', halo: true }) + text([680, 54], 'lower', { c: 'comp', at: 'end', halo: true }); const full = abs(S.k - 100) < 0.5 || abs(J.circ) < 1e-9 && S.k === 100;
      s += rows(20, 344, 180, [['Γ/(V∞c)', f(J.circ, 3)], ['cₗ = 2Γ/(V∞c)', f(J.cl, 3), 'accent']]) + rows(232, 344, 200, [['speed at the edge, V/V∞', full ? f(J.edge, 2) : '∞', full ? '' : 'comp'], ['cₗ with the Kutta condition', f(AF.joukowski(0.1, S.h, S.a / RD, 1, PF.cylinder).cl, 3)]]);
      return s + text([20, 418], full ? 'The rear stagnation streamline leaves from the trailing edge.' : S.k < 100 ? 'Too little: the air from below turns around the sharp edge.' : 'Too much: the air from above turns around the sharp edge.', { c: full ? 'accent' : 'comp' }); } });

  /* ---------- the starting vortex ---------- */
  add('start', { w: 704, h: 246, label: 'An airfoil that has moved to the left after starting from rest. It carries a clockwise circulation gamma. Where it started, a counterclockwise vortex of the same strength was left behind. A large curve around both has the circulation zero.', draw() {
    const F = AF.naca(0.02, 0.4, 0.12), a = 8 / RD, P = ([x, z]) => [110 + 170 * (x * cos(a) + z * sin(a)), 104 - 170 * (z * cos(a) - x * sin(a))]; let s = `<rect x="34" y="22" width="636" height="180" rx="20" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="7 5"/>` + line([360, 22], [360, 202], 'accent', 1.6, '7 5') + area(F.outline(70).map(P), 'soft', 'body', 2.4);
    s += poly(range(0, 40, 1).map(i => [283 + 260 * i / 40, 128 + 3 * sin(i / 3)]), 'mach', 1.4, '3 4'); const spiral = range(0, 150, 1).map(i => { const t = i / 150 * 7 * PI, r = 44 * (1 - i / 165); return [562 + r * cos(t + PI * 0.9), 116 + r * sin(t + PI * 0.9) * 0.92]; }); s += poly(spiral, 'comp', 2.2);
    const c = (x, y, r, a0, a1, col) => { const l = range(0, 20, 1).map(i => { const t = a0 + (a1 - a0) * i / 20; return [x + r * cos(t), y - r * sin(t)]; }); return poly(l.slice(0, 20), col, 2.4) + arrow(l[17], l[20], col, 2.4, 11); }; s += c(190, 110, 74, 2.4, 0.7, 'exp') + c(562, 116, 58, 0.5, 2.3, 'comp');
    s += arrow([98, 60], [46, 60], 'stream', 2.6) + text([72, 48], 'V∞', { c: 'stream', at: 'middle' }) + text([190, 186], 'Γ, clockwise', { c: 'exp', at: 'middle' }) + text([562, 186], '−Γ, starting vortex', { c: 'comp', at: 'middle' });
    return s + text([352, 228], 'around both: Γ − Γ = 0, as before the start', { at: 'middle', c: 'accent' }); } });

  /* ---------- live: how fast the lift builds up ---------- */
  add('build', { w: 704, h: 360, label: 'Lift after a sudden start against the distance traveled in chords. It begins at one half of its final value and approaches it slowly. Above, the airfoil and the starting vortex at the chosen distance.',
    specs: [{ k: 'd', label: 'Distance traveled', unit: 'chords', min: 0, max: 20, step: 0.1, v: 3, dec: 1 }, { k: 'a', label: 'Angle of attack α', unit: '°', min: 1, max: 10, step: 0.5, v: 5, dec: 1 }],
    draw(S) {
      const u = 26, x0 = 60, w = wagner(2 * S.d), cl = 2 * PI * sin(S.a / RD), a = S.a / RD; let s = line([x0, 50], [x0 + u * cos(a), 50 + u * sin(a)], 'body', 4) + arrow([x0 - 10, 30], [x0 - 44, 30], 'stream', 2.2), v = x0 + u * (S.d + 1); s += line([x0 + u, 52], [v, 52], 'mach', 1.2, '3 4') + ring([v, 52], 13, 'comp', 2.2) + arrow([v + 4, 39.5], [v - 5, 39.5], 'comp', 1.6, 7) + text([v + 20, 57], 'starting vortex', { c: 'comp' });
      const G = frame({ x0: 60, y0: 92, w: 400, h: 214, xmin: 0, xmax: 20, ymin: 0, ymax: 1, xt: range(0, 20, 5), yt: [0, 0.25, 0.5, 0.75, 1], xlab: 'distance traveled, chords', ylab: 'lift, share of the final value', dx: 42 }); s += G.svg + G.curve(range(0, 100, 1).map(i => [i / 5, wagner(2 * i / 5)]), 'accent', 2.8) + dot([G.X(S.d), G.Y(w)], 'accent', 6);
      return s + rows(490, 122, 200, [['share of the lift', f(100 * w, 0) + '%', 'accent'], ['cₗ now', f(cl * w, 3)], ['cₗ in the end', f(cl, 3)], ['at V∞ = 50 m/s, c = 1.5 m', f(S.d * 1.5 / 50, 2) + ' s']], 28) + text([490, 252], 'Flat plate, sudden start,', { cls: 'tick' }) + text([490, 268], 'small angle, flat wake', { cls: 'tick' }); } });
  FIG.kutta = { wagner, when, flow };
})();
