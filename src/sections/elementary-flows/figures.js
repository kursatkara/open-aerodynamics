/* Figures of the section on elementary flows. Uses fig.js (FIG) and potential.js (PF). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, sqrt, exp, min, max, abs, hypot, atan2, asin } = Math, mid = { at: 'middle' };
  // arrowhead on the polyline l (points in the figure) at the fraction t
  const head = (l, t, c, w = 1.5, size = 9) => { const i = max(1, min(l.length - 2, Math.round(t * (l.length - 1)))), a = l[i - 1], b = l[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]); return d ? arrow([l[i][0] - 10 * (b[0] - a[0]) / d, l[i][1] - 10 * (b[1] - a[1]) / d], [l[i][0] + 4 * (b[0] - a[0]) / d, l[i][1] + 4 * (b[1] - a[1]) / d], c, w, size) : ''; };

  /* ---------- the four flows ---------- */
  add('four', { w: 704, h: 200, label: 'Streamlines of the four elementary flows: a uniform stream with parallel lines, a source with rays, a vortex with circles, and a doublet with circles through one point.', draw() {
    let s = ''; const cy = 82; range(0, 5, 1).forEach(i => { const y = cy - 60 + 24 * i, l = [[20, y], [160, y]]; s += poly(l, 'stream', 1.8) + arrow([96, y], [106, y], 'stream', 1.8, 10); });
    range(0, 11, 1).forEach(i => { const a = PI * i / 6, c = [268, cy]; s += arrow([c[0] + 7 * cos(a), cy + 7 * sin(a)], [c[0] + 66 * cos(a), cy + 66 * sin(a)], 'stream', 1.8); }); s += dot([268, cy], 'accent', 5);
    [16, 32, 48, 64].forEach(r => { s += ring([440, cy], r, 'stream', 1.8) + arrow([438, cy - r], [447, cy - r], 'stream', 1.8, 10) + arrow([442, cy + r], [433, cy + r], 'stream', 1.8, 10); }); s += dot([440, cy], 'exp', 5);
    [10, 18, 32].forEach(r => { [1, -1].forEach(d => { s += ring([616, cy - d * r], r, 'stream', 1.8) + arrow([614, cy - 2 * d * r], [623, cy - 2 * d * r], 'stream', 1.8, 9); }); }); s += line([546, cy], [686, cy], 'stream', 1.8) + arrow([586, cy], [576, cy], 'stream', 1.8, 9) + arrow([662, cy], [652, cy], 'stream', 1.8, 9) + dot([616, cy], 'accent', 5);
    [[90, 'uniform stream', 'V∞'], [268, 'source', 'Λ'], [440, 'vortex', 'Γ, clockwise'], [616, 'doublet', 'κ']].forEach(([x, a, b]) => { s += text([x, 170], a, mid) + text([x, 190], b, { at: 'middle', cls: 'tick' }); }); return s; } });

  /* ---------- live: source and sink in a stream ---------- */
  add('body', { w: 704, h: 462, label: 'Streamlines around the body that a source, and a sink behind it, make in a uniform stream, and the pressure coefficient along the body.',
    specs: [{ k: 'm', label: 'Source strength Λ/V∞', unit: 'm', min: 0.2, max: 1.6, step: 0.05, v: 1, dec: 2 }, { k: 'L', label: 'Distance of the sink L (0: no sink)', unit: 'm', min: 0, max: 3, step: 0.1, v: 0, dec: 1 }],
    draw(S) {
      const B = PF.body(1, S.m, S.L < 0.05 ? 0 : S.L), x0 = -1.5, x1 = 4, k = 80, X = x => 52 + k * (x - x0), Y = y => 128 - k * y, xs = range(x0, x1, 0.04), top = xs.map(x => [x, B.top(x)]); let s = '';
      const nose = B.nose, tail = min(B.tail, x1), sh = [[nose, 0], ...range(0, 80, 1).map(i => { const x = nose + (tail - nose) * (1 - cos(PI * i / 80)) / 2; return [x, B.top(x)]; }), [tail, B.tail > x1 ? B.top(x1) : 0]];
      s += area([...sh.map(([x, y]) => [X(x), Y(y)]), ...sh.slice().reverse().map(([x, y]) => [X(x), Y(-y)])], 'soft', 'accent', 2.6);
      [0.18, 0.45, 0.8].forEach(c => { const l = xs.map(x => [x, B.line(x, c)]).filter(p => p[1] < 1.5); [1, -1].forEach(d => { const q = l.map(([x, y]) => [X(x), Y(d * y)]); if (q.length > 8) s += poly(q, 'stream', 1.5) + head(q, 0.12, 'stream') + head(q, 0.86, 'stream'); }); });
      s += poly([[X(x0), Y(0)], [X(nose), Y(0)]], 'stream', 1.5) + head([[X(x0), Y(0)], [X((x0 + nose) / 2), Y(0)], [X(nose), Y(0)]], 0.5, 'stream') + dot([X(0), Y(0)], 'comp', 5) + text([X(0) + 9, Y(0) + 5], 'source', { cls: 'tick' }) + dot([X(nose), Y(0)], 'accent', 5); if (B.oval) s += dot([X(S.L), Y(0)], 'exp', 5) + text([X(S.L) - 9, Y(0) + 5], 'sink', { cls: 'tick', at: 'end' }) + dot([X(B.tail), Y(0)], 'accent', 5);
      const cps = sh.slice(1).map(([x, y]) => [x, y < 1e-7 ? 1 : B.cp(x, y)]), lo = min(...cps.map(q => q[1])), bot = lo < -2 ? -3 : lo < -1 ? -2 : -1, A = frame({ x0: 52, y0: 262, w: 440, h: 150, xmin: x0, xmax: x1, ymin: bot, ymax: 1, xt: range(-1, 4, 1), yt: bot < -1.5 ? range(bot, 1, 1) : range(bot, 1, 0.5), fy: y => f(y, 1), xlab: 'x, m', ylab: 'Cp on the body', dx: 41 }); s += A.svg + A.curve([[nose, 1], ...cps.filter(q => q[0] > nose + 1e-6)], 'exp', 2.8);
      return s + rows(520, 60, 178, [['nose at x', f(nose, 3) + ' m'], ['height', f(2 * B.half, 2) + ' m'], ['length', B.oval ? f(B.tail - nose, 2) + ' m' : 'open'], ['lowest Cp', f(lo, 2), 'exp'], ['highest speed', f(sqrt(1 - lo), 2) + ' V∞', 'accent']], 30); } });

  /* ---------- images ---------- */
  add('images', { w: 704, h: 214, label: 'Left: a source above a wall and its image below. The streamlines above the wall do not cross it. Right: a clockwise vortex above a wall and its counterclockwise image. The vortex moves to the right along the wall.', draw() {
    const k = 40, y0 = 118; let s = ''; const cut = p => p[1] < 0.004 || abs(p[0]) > 3.7 || p[1] > 2.6;
    { const c = 170, P = ([x, y]) => [c + k * x, y0 - k * y], vel = (x, y) => { const a = x * x + (y - 1) ** 2, b = x * x + (y + 1) ** 2; return [x / a + x / b, (y - 1) / a + (y + 1) / b]; };
      range(0, 15, 1).forEach(i => { const t = 2 * PI * (i + 0.5) / 16, l = PF.trace(vel, [0.12 * cos(t), 1 + 0.12 * sin(t)], 0.04, cut).filter(p => !cut(p)).map(P); s += poly(l, 'stream', 1.6) + head(l, 0.45, 'stream'); });
      s += line([20, y0], [320, y0], 'body', 5) + dot(P([0, 1]), 'comp', 6) + dot(P([0, -1]), 'comp', 6, true) + text([c + 14, y0 + 45], 'image: same sign', { cls: 'tick' }) + text([c, 206], 'source near a wall', mid) + line([c - 26, y0 - 3], [c - 26, y0 - 38], 'ink', 1.2) + text([c - 32, y0 - 14], 'h', { at: 'end', halo: true }); }
    { const c = 534, P = ([x, y]) => [c + k * x, y0 - k * y]; [0.35, 0.8, 1.35].forEach(e => { const a = Math.cosh(e), r = Math.sinh(e), q = 1 / Math.sinh(e); const yc = a / r, R = q; s += R < 1.6 ? ring(P([0, yc]), k * R, 'stream', 1.6) : ''; }); const C = Math.cosh(1.35) / Math.sinh(1.35), R = 1 / Math.sinh(1.35); s += arrow([c - 2, y0 - k * (C + R)], [c + 8, y0 - k * (C + R)], 'stream', 1.6, 10);
      s += line([384, y0], [684, y0], 'body', 5) + dot(P([0, 1]), 'exp', 6) + dot(P([0, -1]), 'comp', 6, true) + arrow([c + 8, y0 - k], [c + 62, y0 - k], 'accent', 3) + text([c + 70, y0 - k + 5], 'Γ/(4πh)', { c: 'accent', halo: true }) + text([c + 14, y0 + 45], 'image: opposite sign', { cls: 'tick' }) + text([c, 206], 'vortex near a wall', mid); }
    return s; } });

  /* ---------- plane and axisymmetric half-body, circle and sphere ---------- */
  // plane: r = b beta / sin beta; axisymmetric: r = b / sin(theta / 2), both with the final half height 1
  const plane = t => { const b = 1 / PI, r = b * t / sin(t); return [-r * cos(t), r * sin(t), sin(2 * t) / t - (sin(t) / t) ** 2]; }, axi = t => { const s = cos(t / 2), r = 0.5 / s; return [-r * cos(t), r * sin(t), 3 * s ** 4 - 2 * s * s]; };
  add('three', { w: 704, h: 250, label: 'Pressure coefficient on a plane and an axisymmetric half-body of the same height, and on a circular cylinder and a sphere. In both cases the suction is much weaker in space than in the plane.', draw() {
    const T = range(0.02, 3, 0.02), A = frame({ x0: 52, y0: 16, w: 280, h: 180, xmin: -0.5, xmax: 3.5, ymin: -0.8, ymax: 1, xt: range(0, 3, 1), yt: range(-0.5, 1, 0.5), fy: y => f(y, 1), xlab: 'x / half height', ylab: 'Cp', dx: 34 }), t = range(0, 180, 2), B = frame({ x0: 400, y0: 16, w: 280, h: 180, xmin: 0, xmax: 180, ymin: -3, ymax: 1, xt: [0, 45, 90, 135, 180], yt: range(-3, 1, 1), xlab: 'angle from the front, °', ylab: 'Cp', dx: 30 }), q = c => t.map(d => [d, 1 - c * sin(d * PI / 180) ** 2]);
    return A.svg + A.curve(T.map(plane).map(p => [p[0], p[2]]).filter(p => p[0] < 3.5), 'exp', 2.6) + A.curve(T.map(axi).map(p => [p[0], p[2]]).filter(p => p[0] < 3.5), 'accent', 2.6) + text([A.X(1.2), A.Y(0.62)], 'half-bodies') + text([A.X(1.05), A.Y(-0.6)], 'plane', { c: 'exp', halo: true }) + text([A.X(1.05), A.Y(-0.02)], 'axisymmetric', { c: 'accent', halo: true }) + B.svg + B.curve(q(4), 'exp', 2.6) + B.curve(q(9 / 4), 'accent', 2.6) + text([B.X(90), B.Y(-2.6)], 'cylinder', { at: 'middle', c: 'exp', halo: true }) + text([B.X(90), B.Y(-0.85)], 'sphere', { at: 'middle', c: 'accent', halo: true }); } });
  FIG.elementary = { plane, axi };
})();
