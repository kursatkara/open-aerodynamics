/* Figures of the section on the lifting cylinder. Uses fig.js (FIG) and potential.js (PF). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add, arrowKey } = FIG, { PI, sin, cos, sqrt, min, max, abs, hypot } = Math, mid = { at: 'middle' };
  const head = (l, t, c, w = 1.5, size = 9) => { const i = max(1, min(l.length - 2, Math.round(t * (l.length - 1)))), a = l[i - 1], b = l[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]); return d ? arrow([l[i][0] - 10 * (b[0] - a[0]) / d, l[i][1] - 10 * (b[1] - a[1]) / d], [l[i][0] + 4 * (b[0] - a[0]) / d, l[i][1] + 4 * (b[1] - a[1]) / d], c, w, size) : ''; };
  const disk = (c, r) => area(range(0, 71, 1).map(i => [c[0] + r * cos(PI * i / 36), c[1] + r * sin(PI * i / 36)]), 'soft', 'body', 2.4);
  // streamlines around a cylinder of radius 1 in a stream of speed 1, g = circulation / (4 pi V R), with both ends of each line inside the window
  function lines(C, g, P, W, H, ys) {
    let s = ''; const stop = p => p[0] > W || p[0] < -W || abs(p[1]) > H, vel = C.vel;
    ys.forEach(y => { const l = PF.trace(vel, [-W, y], 0.05, p => stop(p) && p[0] > -W + 0.1 || hypot(...p) < 1.0005, 700).filter(p => abs(p[1]) <= H && abs(p[0]) <= W); if (l.length < 12) return; const q = l.map(P); s += poly(q, 'stream', 1.5) + head(q, 0.12, 'stream') + head(q, 0.88, 'stream'); });
    if (g < 1) C.stag.forEach(p => { const d = p[0] < 0 ? -1 : 1, n = hypot(...p) || 1, l = PF.trace(vel, [p[0] * 1.002, p[1] * 1.002], d * 0.03, stop, 600).filter(q => abs(q[0]) <= W && abs(q[1]) <= H); if (l.length > 5) s += poly(l.map(P), 'accent', 1.8); });
    return s;
  }

  /* ---------- three flows make one ---------- */
  add('three', { w: 704, h: 190, label: 'Left: a stream and a doublet give the symmetric flow around a cylinder. Middle: a clockwise vortex. Right: their sum, with the stagnation points moved down and the lift upward.', draw() {
    const k = 24, y0 = 84, at = x => ([a, b]) => [x + k * a, y0 - k * b]; let s = ''; [[118, 0], [586, 0.45]].forEach(([x, g]) => { const C = PF.cylinder(1, 1, 4 * PI * g), P = at(x); s += lines(C, g, P, 4.4, 3, range(-2.8, 2.8, 0.56).filter(y => abs(y) > 0.1)) + disk([x, y0], k); C.stag.forEach(p => { s += dot(P(p), 'accent', 4); }); });
    [1.35, 1.8, 2.4, 3].forEach(r => { s += ring([352, y0], k * r, 'stream', 1.5) + arrow([350, y0 - k * r], [360, y0 - k * r], 'stream', 1.5, 9); }); s += disk([352, y0], k) + text([243, y0 + 7], '+', mid) + text([462, y0 + 7], '=', mid) + arrow([586, y0], [586, y0 - 62], 'accent', 3.4) + text([596, y0 - 46], 'L′', { c: 'accent', halo: true });
    return s + text([118, 178], 'stream and doublet', mid) + text([352, 178], 'vortex Γ', mid) + text([586, 178], 'lifting flow', mid); } });

  /* ---------- pressure, theory and a sketch of the real flow ---------- */
  add('cp', { w: 704, h: 262, label: 'Pressure coefficient around a cylinder against the angle from the front. Theory falls from 1 to minus 3 at 90 degrees and returns to 1 at 180 degrees. In a real laminar flow it stays near minus 1.2 behind the separation at about 80 degrees.', draw() {
    const A = frame({ x0: 58, y0: 16, w: 400, h: 200, xmin: 0, xmax: 180, ymin: -3, ymax: 1, xt: [0, 30, 60, 90, 120, 150, 180], yt: range(-3, 1, 1), xlab: 'angle from the front, °', ylab: 'Cp', dx: 32 }), real = t => { const w = 1 - 4 * sin(min(t, 71) * PI / 180) ** 2 * (1 - 0.36 * (min(t, 71) / 71) ** 2); return t < 71 ? w : -1.2 - 0.11 * Math.exp(-((t - 71) / 7)); };
    return A.svg + A.curve(range(0, 180, 2).map(t => [t, 1 - 4 * sin(t * PI / 180) ** 2]), 'accent', 2.8) + A.curve(range(0, 180, 1).map(t => [t, real(t)]), 'exp', 2.4, '7 5') + text([486, 60], 'theory: 1 − 4 sin² θ', { c: 'accent' }) + text([486, 94], 'real flow, laminar', { c: 'exp' }) + text([486, 114], 'boundary layer (sketch)', { cls: 'tick' }) + arrow([A.X(80), A.Y(-2.35)], [A.X(80), A.Y(-1.4)], 'ink', 1.4, 8) + text([A.X(80), A.Y(-2.55)], 'separation', { at: 'middle', halo: true, cls: 'tick' }) + text([A.X(8), A.Y(-2.75)], 'front', { cls: 'tick' }) + text([A.X(172), A.Y(-2.75)], 'back', { cls: 'tick', at: 'end' }); } });

  /* ---------- live ---------- */
  add('lift', { w: 704, h: 330, label: 'Streamlines around a cylinder with the chosen circulation, its stagnation points, the pressure on the surface as arrows, and the pressure coefficient against the angle.',
    specs: [{ k: 'g', label: 'Circulation Γ/(4πV∞R)', unit: '', min: 0, max: 1.5, step: 0.05, v: 0.4, dec: 2 }],
    draw(S) {
      const C = PF.cylinder(1, 1, 4 * PI * S.g), k = 42, c = [186, 160], P = ([x, y]) => [c[0] + k * x, c[1] - k * y]; let s = `<rect x="20" y="8" width="332" height="304" style="fill:none;stroke:var(--line)" stroke-width="1"/>` + lines(C, S.g, P, 3.95, 3.6, range(-3.3, 3.3, 0.6).concat(S.g > 0.9 ? [-3.55] : [])); s += disk(c, k);
      if (S.g > 1.001) { const p = C.stag[0], l = PF.trace(C.vel, [1e-3, p[1] + 1e-3], 0.03, ([x, y], i) => i > 60 && hypot(x, y - p[1]) < 0.05, 900); if (l.length < 890) s += poly(l.map(P), 'accent', 1.8); }
      const low = -C.cp(PI / 2), room = low > 16 ? 25 : low > 8 ? 16 : 8; range(0, 23, 1).forEach(i => { const t = PI * i / 12, q = C.cp(t), L = 44 / room * abs(q), n = [cos(t), sin(t)], a = P(n), b = [a[0] + L * n[0], a[1] - L * n[1]]; if (L > 4) s += q > 0 ? arrow(b, a, 'comp', 2, 8) : arrow(a, b, 'exp', 2, 8); }); C.stag.forEach(p => { if (p[1] > -3.6) s += dot(P(p), 'accent', 6); });
      s += arrowKey([24, 324], 44, `Cp = −${room}`, 'exp', 2, 8); const lo = C.cp(PI / 2), bot = lo < -16 ? -25 : lo < -8 ? -16 : -8, A = frame({ x0: 408, y0: 14, w: 280, h: 150, xmin: -180, xmax: 180, ymin: bot, ymax: 1, xt: [-180, -90, 0, 90, 180], yt: bot === -8 ? [-8, -6, -4, -2, 0] : bot === -16 ? [-16, -12, -8, -4, 0] : [-25, -20, -15, -10, -5, 0], xlab: 'θ, °  (−90: bottom, 90: top)', ylab: 'Cp', dx: 34 }); s += A.svg + A.curve(range(-180, 180, 3).map(t => [t, 1 - 4 * sin(t * PI / 180) ** 2]), 'mach', 1.6, '5 4') + A.curve(range(-180, 180, 3).map(t => [t, C.cp(t * PI / 180)]), 'accent', 2.8);
      return s + rows(408, 226, 280, [['stagnation points at', S.g < 1 ? f(-Math.asin(S.g) * 180 / PI, 0) + '° and ' + f(180 + Math.asin(S.g) * 180 / PI, 0) + '°' : 'r = ' + f(-C.stag[0][1], 2) + ' R, below'], ['speed at the top', f(2 + 2 * S.g, 2) + ' V∞'], ['lowest Cp', f(lo, 1), 'exp'], ['lift coefficient Γ/(RV∞)', f(4 * PI * S.g, 2), 'accent']], 25); } });

  /* ---------- where the lift appears on a circle around the body ---------- */
  // pressure and momentum parts of the lift on the circle r (in radii), divided by rho V Gamma
  const shares = (r, g = 0.3, n = 720) => { const G = 4 * PI * g, C = PF.cylinder(1, 1, G); let p = 0, m = 0; for (let i = 0; i < n; i++) { const t = 2 * PI * (i + 0.5) / n, [u, v] = C.vel(r * cos(t), r * sin(t)), d = r * 2 * PI / n; p -= 0.5 * (1 - u * u - v * v) * sin(t) * d; m -= (u * cos(t) + v * sin(t)) * v * d; } return [p / G, m / G]; };
  add('shares', { w: 704, h: 236, label: 'Share of the lift that appears as pressure and as momentum on a circle around the cylinder, against the radius of the circle. On the surface all of it is pressure. Far away each share is one half.', draw() {
    const A = frame({ x0: 58, y0: 14, w: 400, h: 176, xmin: 1, xmax: 6, ymin: 0, ymax: 1, xt: range(1, 6, 1), yt: [0, 0.25, 0.5, 0.75, 1], xlab: 'radius of the control surface, r/R', ylab: 'share of the lift', dx: 40 }), R = range(1, 6, 0.1), q = R.map(r => shares(r, 0.3, 180));
    return A.svg + A.curve(R.map((r, i) => [r, q[i][0]]), 'exp', 2.8) + A.curve(R.map((r, i) => [r, q[i][1]]), 'stream', 2.8) + A.curve([[1, 1], [6, 1]], 'accent', 2) + text([A.X(2.2), A.Y(0.72)], 'pressure', { c: 'exp' }) + text([A.X(2.2), A.Y(0.26)], 'momentum', { c: 'stream' }) + text([486, 50], 'sum = ρV∞Γ', { c: 'accent' }) + text([486, 84], 'any circulation,', { cls: 'tick' }) + text([486, 104], 'any circle around the body', { cls: 'tick' }); } });
  FIG.lifting = { shares };
})();
