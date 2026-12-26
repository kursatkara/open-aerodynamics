/* Figures of the section on the complex potential and conformal mapping. Uses fig.js (FIG) and potential.js (PF). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, sinh, cosh, atan, log, exp, sqrt, min, max, abs, hypot } = Math, D = 180 / PI, mid = { at: 'middle' };
  const head = (l, t, c, w = 1.5, size = 9) => { const i = max(1, min(l.length - 2, Math.round(t * (l.length - 1)))), a = l[i - 1], b = l[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]); return d ? arrow([l[i][0] - 10 * (b[0] - a[0]) / d, l[i][1] - 10 * (b[1] - a[1]) / d], [l[i][0] + 4 * (b[0] - a[0]) / d, l[i][1] + 4 * (b[1] - a[1]) / d], c, w, size) : ''; };

  /* ---------- ellipse with the thickness ratio T at the angle al: circle of radius 1, z = zeta + q / zeta, stream speed 1 ---------- */
  function ellipse(T, al, lift = true) {
    const q = (1 - T) / (1 + T), G = lift ? 4 * PI * sin(al) : 0, A = 1 + q, B = 1 - q, k = G / (2 * PI), ca = cos(al), sa = sin(al);
    // complex velocity in the plane of the circle, [real, imaginary] = [u, -v]; 1 / zeta = (x - iy) / r2
    const dF = (x, y) => { const r = x * x + y * y, p = x / r, s = -y / r, p2 = p * p - s * s, s2 = 2 * p * s; return [ca - (ca * p2 - sa * s2) - k * s, -sa - (ca * s2 + sa * p2) + k * p]; };
    const g = (x, y) => { const r = x * x + y * y; return [x + q * x / r, y - q * y / r]; }, dg = (x, y) => { const r = (x * x + y * y) ** 2; return [1 - q * (x * x - y * y) / r, 2 * q * x * y / r]; };
    const W = (x, y) => { const [a, b] = dF(x, y), [c, d] = dg(x, y), n = c * c + d * d; return [(a * c + b * d) / n, (b * c - a * d) / n]; };
    const cp = t => { const [a, b] = W(cos(t), sin(t)); return 1 - a * a - b * b; };
    return { q, G, A, B, dF, g, dg, W, cp, vel: (x, y) => { const [a, b] = dF(x, y); return [a, -b]; }, cl: 2 * G / (2 * A), stag: [[cos(PI + 2 * al), sin(PI + 2 * al)], [1, 0]] };
  }
  // streamlines traced in the plane of the circle, drawn by P(zeta); seeds lie on a line far ahead, normal to the stream
  function lines(E, al, P, inside, hs, span = 5) {
    let s = ''; hs.forEach(h => { const p = [-span * cos(al) - h * sin(al), -span * sin(al) + h * cos(al)], l = PF.trace(E.vel, p, 0.04, r => hypot(...r) > span * 1.6 || hypot(...r) < 1.0008, 600).map(P).filter(inside); if (l.length > 12 && l[l.length - 1][0] - l[0][0] > 190) s += poly(l, 'stream', 1.4) + head(l, 0.14, 'stream') + head(l, 0.86, 'stream'); });
    E.stag.forEach((c, i) => { const l = PF.trace(E.vel, [c[0] * 1.003, c[1] * 1.003], i ? 0.03 : -0.03, r => hypot(...r) > span * 1.6, 600).map(P).filter(inside); if (l.length > 5) s += poly(l, 'accent', 1.8); });
    return s;
  }
  const outline = (E, P) => area(range(0, 119, 1).map(i => P([cos(PI * i / 60), sin(PI * i / 60)])), 'soft', 'body', 2.4);
  // the stream comes from the left, so the pictures are turned by -al
  const turn = ([x, y], a) => [x * cos(a) + y * sin(a), y * cos(a) - x * sin(a)];

  add('map', { w: 704, h: 196, label: 'The same flow with the same circulation in three planes: around a circle, around an ellipse, and around a flat plate at 10 degrees.', draw() {
    const al = 10 / D; let s = ''; [[1, 118, 'circle'], [0.3, 352, 'ellipse'], [0, 586, 'flat plate']].forEach(([T, x, name]) => { const E = ellipse(T, al), k = 27, c = [x, 86], P = p => { const [a, b] = turn(E.g(...p), al); return [c[0] + k * a, c[1] - k * b]; }, inside = p => abs(p[0] - x) <= 104 && abs(p[1] - 86) <= 76; s += lines(E, al, P, inside, range(-2.85, 2.85, 0.57)) + outline(E, P) + E.stag.map(q => dot(P(q), 'accent', 4)).join('') + text([x, 186], name, mid); });
    return s + arrow([226, 90], [244, 90], 'ink', 1.6, 8) + arrow([460, 90], [478, 90], 'ink', 1.6, 8); } });

  add('corner', { w: 704, h: 290, label: 'Flow between two walls that meet at the chosen angle, and the speed on the wall against the distance from the corner.',
    specs: [{ k: 'b', label: 'Angle filled with air', unit: '°', min: 60, max: 360, step: 10, v: 270, dec: 0 }],
    draw(S) {
      const n = 180 / S.b, B = S.b / D, c = [186, S.b < 180 ? 190 : 142], R = 122, P = (r, t) => [c[0] + r * cos(t), c[1] - r * sin(t)]; let s = '';
      const solid = range(0, 24, 1).map(i => P(R, B + (2 * PI - B) * i / 24)); if (S.b < 360) s += area([c, ...solid], 'soft', '', 0);
      s += line(c, P(R, 0), 'body', 3) + line(c, P(R, B), 'body', 3);
      // streamlines r^n sin(n t) = const, against the angle, so that the air arrives along the wall at the angle B
      [0.05, 0.16, 0.32, 0.52, 0.76].forEach(v => { const l = range(0, 200, 1).map(i => { const t = B * (1 - (i + 0.5) / 201), r = (v / sin(n * t)) ** (1 / n); return [r, t]; }).filter(([r]) => r <= 1).map(([r, t]) => P(R * r, t)); if (l.length > 6) s += poly(l, 'stream', 1.5) + head(l, 0.15, 'stream') + head(l, 0.85, 'stream'); });
      s += dot(c, 'accent', 5); const lab = S.b === 180 ? 'no corner' : S.b < 180 ? 'speed at the corner: 0' : 'speed at the corner: ∞';
      const A = frame({ x0: 408, y0: 14, w: 276, h: 156, xmin: 0, xmax: 1, ymin: 0, ymax: 3, xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 1, 2, 3], xlab: 'distance from the corner, r/r₁', ylab: 'V/V₁', dx: 30 });
      return s + A.svg + A.curve(range(0, 200, 1).map(i => { const r = max(1e-4, i / 200); return [r, r ** (n - 1)]; }), 'accent', 2.8) + rows(408, 232, 276, [['n = π/β', f(n, 3)], ['V changes as r to the power', f(n - 1, 3), 'accent'], [lab, '']], 25); } });

  /* ---------- a vortex beside a cylinder: free vortex at b, images at 1/b and at the center (radius 1, circulation 2 pi) ---------- */
  const images = b => (x, y) => { let u = 0, v = 0; [[b, 1], [1 / b, -1], [0, 1]].forEach(([a, g]) => { const X = x - a, r = X * X + y * y; u += g * y / r; v -= g * X / r; }); return [u, v]; };
  add('images', { w: 704, h: 214, label: 'Streamlines of a clockwise vortex beside a cylinder. Its images are an opposite vortex inside the cylinder near the wall and an equal vortex at the center. The vortex moves up.', draw() {
    const k = 50, c = [250, 106], P = ([x, y]) => [c[0] + k * x, c[1] - k * y], b = 1.6, vel = images(b); let s = '';
    [1.72, 1.86, 2.04, 2.3, 2.7, 3.3].forEach(x => { const l = PF.trace(vel, [x, 0], 0.03, ([X, Y], i) => i > 20 && hypot(X - x, Y) < 0.03, 1500).map(P), part = []; let q = []; l.forEach(p => { if (p[1] > 4 && p[1] < 208) q.push(p); else { part.push(q); q = []; } }); part.push(q); part.filter(a => a.length > 8).forEach(a => { s += poly(a, 'stream', 1.5) + head(a, 0.25, 'stream'); }); });
    s += area(range(0, 71, 1).map(i => P([cos(PI * i / 36), sin(PI * i / 36)])), 'soft', 'body', 2.4) + dot(P([b, 0]), 'exp', 6) + dot(P([1 / b, 0]), 'comp', 6) + dot(P([0, 0]), 'exp', 6) + arrow(P([b, 0]), P([b, 0.85]), 'accent', 3);
    return s + text([478, 58], 'vortex Γ at b', { c: 'exp' }) + text([478, 84], 'image −Γ at R²/b', { c: 'comp' }) + text([478, 110], 'image Γ at the center', { c: 'exp' }) + text([478, 136], 'velocity of the vortex', { c: 'accent' }); } });

  add('ellipse', { w: 704, h: 320, label: 'Flow around an ellipse with the chosen thickness and angle of attack, and the pressure coefficient on its upper and lower side.',
    specs: [{ k: 'T', label: 'Thickness ratio t/c', unit: '', min: 0, max: 1, step: 0.05, v: 0.2, dec: 2 }, { k: 'a', label: 'Angle of attack', unit: '°', min: 0, max: 15, step: 1, v: 5, dec: 0 }],
    draw(S) {
      const al = S.a / D, E = ellipse(S.T, al), k = 148 / (2 * E.A) * 1, c = [186, 150], P = p => { const [a, b] = turn(E.g(...p), al); return [c[0] + k * a, c[1] - k * b]; }, inside = p => p[0] >= 20 && p[0] <= 352 && p[1] >= 8 && p[1] <= 292, far = 170 / k; let s = `<rect x="20" y="8" width="332" height="284" style="fill:none;stroke:var(--line)" stroke-width="1"/>`;
      s += lines(E, al, P, inside, range(-far, far, far / 5).map(h => h + 0.02), far * 1.35) + outline(E, P); if (S.T === 0) s += line(P([1, 0]), P([-1, 0]), 'body', 3); s += E.stag.map(q => dot(P(q), 'accent', 5)).join('');
      const F = frame({ x0: 408, y0: 14, w: 280, h: 178, xmin: 0, xmax: 1, ymin: -4, ymax: 1, xt: [0, 0.25, 0.5, 0.75, 1], yt: [-4, -3, -2, -1, 0, 1], xlab: 'x/c', ylab: 'Cp', dx: 30 }), side = (g) => range(1, 179, 1).map(i => { const t = g * i / D; return [(1 + cos(t)) / 2, E.cp(t)]; }), lo = min(...range(1, 359, 1).map(i => E.cp(i / D)));
      return s + F.svg + F.curve(side(-1), 'comp', 2.6) + F.curve(side(1), 'exp', 2.6) + text([F.X(0.98), F.Y(-3.6)], 'upper side', { c: 'exp', at: 'end' }) + text([F.X(0.98), F.Y(-3.05)], 'lower side', { c: 'comp', at: 'end' }) + rows(408, 252, 280, [['lowest Cp', lo < -50 ? 'very low at the edge' : f(lo, 2), 'exp'], ['lift coefficient', f(E.cl, 3), 'accent'], ['plate: 2π sin α', f(2 * PI * sin(al), 3)]], 25); } });

  /* ---------- vortex in the middle between two walls at the distance 1: velocity without the stream, circulation 1 ---------- */
  // 1 / sinh(pi z) for z = x + iy; W = i / (2 sinh(pi z))
  const strip = (x, y) => { const a = sinh(PI * x) * cos(PI * y), b = cosh(PI * x) * sin(PI * y), n = a * a + b * b; return [b / (2 * n), -a / (2 * n)]; };
  const share = l => 2 / PI * atan(sinh(PI * l));
  add('channel', { w: 704, h: 252, label: 'Left: a stream with a clockwise vortex between two parallel walls, and the downward force on both walls. Right: the pressure difference between the lower and the upper wall against the distance from the vortex. Its area is the lift.', draw() {
    const k = 118, c = [196, 104], P = ([x, y]) => [c[0] + k * x, c[1] - k * y], G = 0.55, vel = (x, y) => { const [u, v] = strip(x, y); return [1 + G * u, G * v]; }; let s = '';
    range(-0.4, 0.4, 0.1).forEach(y => { const l = PF.trace(vel, [-1.45, y], 0.02, ([X, Y]) => X > 1.45 || hypot(X, Y) < 0.03, 400).map(P); s += poly(l, 'stream', 1.4) + head(l, 0.12, 'stream') + head(l, 0.88, 'stream'); });
    [0.5, -0.5].forEach(y => { const [a, b] = P([-1.45, y]), e = P([1.45, y])[0], d = y > 0 ? -12 : 0; s += `<rect x="${a}" y="${b + d}" width="${e - a}" height="12" style="fill:var(--soft);stroke:none"/>` + line([a, b], [e, b], 'body', 2.6); });
    s += dot(c, 'exp', 7) + text([c[0], 226], 'force of the air on the walls', { at: 'middle', cls: 'tick' }); range(-1.2, 1.2, 0.2).forEach(x => { const p = 40 / cosh(PI * x); if (p > 5) { const t = P([x, 0.5]), b = P([x, -0.5]); s += arrow([t[0], t[1] - p], t, 'exp', 2, 7) + arrow(b, [b[0], b[1] + p], 'comp', 2, 7); } });
    const A = frame({ x0: 446, y0: 14, w: 240, h: 176, xmin: -1.5, xmax: 1.5, ymin: 0, ymax: 1, xt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], yt: [0, 0.25, 0.5, 0.75, 1], xlab: 'x/h', ylab: 'Δp h / (ρV∞Γ)', dx: 38 }), l = range(-1.5, 1.5, 0.05).map(x => [x, 1 / cosh(PI * x)]);
    return s + area([[A.X(-1.5), A.Y(0)], ...l.map(([x, y]) => [A.X(x), A.Y(y)]), [A.X(1.5), A.Y(0)]], 'soft', '', 0) + A.svg + A.curve(l, 'accent', 2.8) + text([A.X(0), A.Y(0.2)], 'area: L′', { at: 'middle', c: 'accent' }); } });
  FIG.conf = { ellipse, images, strip, share };
})();
