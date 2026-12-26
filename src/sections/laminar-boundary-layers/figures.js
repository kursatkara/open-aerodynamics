/* Figures of the section on laminar boundary layers. Uses fig.js (FIG) and boundary.js (BL). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { sqrt, PI, sin, cos, tan, min, max } = Math, mid = { at: 'middle' };
  const memo = {}, sol = m => memo[m] || (memo[m] = BL.similar(m)), B = sol(0);
  // a profile with arrows: foot at p, height h for y = top, length w for u = ue
  const profile = (p, u, top, h, w, c, n = 6) => { const at = y => [p[0] + w * u(y), p[1] - h * y / top]; let s = line(p, [p[0], p[1] - h], 'body', 1.4) + poly(range(0, top, top / 40).map(at), c, 2.4); for (let i = 1; i <= n; i++) { const y = top * i / n, q = at(y); s += arrow([p[0], q[1]], q, c, 1.4, 7); } return s; };

  add('layer', { w: 704, h: 236, label: 'A flat plate in a stream. A layer grows from the leading edge like the square root of the distance. Three velocity profiles have the same shape, with zero velocity at the plate and the full speed at the edge of the layer.', draw() {
    const X = 130, Y = 190, L = 520, h = x => 112 * sqrt(x); let s = area([[X, Y], ...range(0, 1, 0.02).map(x => [X + L * x, Y - h(x)]), [X + L, Y]], 'soft', null) + poly(range(0, 1, 0.01).map(x => [X + L * x, Y - h(x)]), 'accent', 2.6) + line([X, Y], [X + L, Y], 'ink', 4);
    for (const y of [70, 106, 142, 178]) s += arrow([30, y], [92, y], 'stream', 2, 9); s += text([30, 56], 'V∞', { c: 'stream' });
    for (const x of [0.2, 0.52, 0.86]) s += profile([X + L * x, Y], e => B.u(e), 4.91 * 1.18, h(x) * 1.18, 54, 'exp');
    return s + text([X + L * 0.36, Y - h(0.36) - 22], 'edge of the layer, δ ~ √x', { at: 'end', c: 'accent' }) + text([X, 214], 'leading edge', { cls: 'tick' }) + text([X + L, 214], 'height stretched about 40 times', { cls: 'tick', at: 'end' }); } });

  add('thick', { w: 704, h: 250, label: 'Two plots of the Blasius profile. Left: the area between the profile and the full speed is equal to a rectangle of the height of the displacement thickness. Right: the lost momentum, u times one minus u, and the momentum thickness as a rectangle.', draw() {
    const o = { y0: 14, h: 190, ymin: 0, ymax: 6, yt: range(0, 6, 1), xt: [0, 0.25, 0.5, 0.75, 1], xmin: 0, xmax: 1 }, A = frame({ ...o, x0: 56, w: 260, xlab: 'u/uₑ', ylab: 'y √(uₑ/νx)', dx: 30 }), C = frame({ ...o, x0: 416, w: 260, xlab: '(u/uₑ)(1 − u/uₑ)' }), y = range(0, 6, 0.1), P = (F, g) => y.map(e => [F.X(g(e)), F.Y(e)]);
    let s = A.svg + area([...P(A, B.u), [A.X(1), A.Y(6)], [A.X(1), A.Y(0)]], 'soft', null) + poly(P(A, B.u), 'exp', 2.8) + poly([[A.X(0), A.Y(0)], [A.X(1), A.Y(0)], [A.X(1), A.Y(B.ds)], [A.X(0), A.Y(B.ds)], [A.X(0), A.Y(0)]], 'accent', 2.6) + text([A.X(0.04), A.Y(B.ds) - 8], 'δ* = ' + f(B.ds, 2), { c: 'accent' }) + text([A.X(0.62), A.Y(4.2)], 'missing mass', { cls: 'tick', at: 'end' });
    const g = e => B.u(e) * (1 - B.u(e)); s += C.svg + area([[C.X(0), C.Y(0)], ...P(C, g), [C.X(0), C.Y(6)]], 'soft', null) + poly(P(C, g), 'exp', 2.8) + poly([[C.X(0), C.Y(0)], [C.X(1), C.Y(0)], [C.X(1), C.Y(B.th)], [C.X(0), C.Y(B.th)], [C.X(0), C.Y(0)]], 'accent', 2.6) + text([C.X(0.96), C.Y(B.th) - 8], 'θ = ' + f(B.th, 2), { at: 'end', c: 'accent' }) + text([C.X(0.3), C.Y(3.1)], 'missing momentum', { cls: 'tick' }); return s; } });

  add('blasius', { w: 340, h: 290, label: 'The velocity profile of Blasius against the similarity variable. It reaches 99 percent of the outer speed at 4.91.', draw() {
    const A = frame({ x0: 50, y0: 14, w: 272, h: 230, xmin: 0, xmax: 1, ymin: 0, ymax: 7, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(0, 7, 1), xlab: 'u/V∞', ylab: 'η = y √(V∞/νx)', dx: 28 }), y = range(0, 7, 0.1);
    return A.svg + line([A.X(0), A.Y(0)], [A.X(1), A.Y(1 / B.fw)], 'mach', 1.8, '5 4') + poly(y.map(e => [A.X(B.u(e)), A.Y(e)]), 'accent', 3) + line([A.X(0), A.Y(B.d99)], [A.X(0.99), A.Y(B.d99)], 'exp', 1.6, '5 4') + dot([A.X(0.99), A.Y(B.d99)], 'exp', 5) + text([A.X(0.04), A.Y(B.d99) - 8], 'u = 0.99 V∞ at η = ' + f(B.d99, 2), { c: 'exp' }) + text([A.X(0.52), A.Y(1.0)], 'slope at the wall 0.332', { cls: 'tick' }); } });

  const M = m => +m.toFixed(3);
  add('wedge', { w: 704, h: 330, label: 'The laminar profile for an outer flow that grows with a power m of the distance, with the Blasius profile for comparison, a sketch of the wall, and values of friction and shape.',
    specs: [{ k: 'm', label: 'Exponent m', unit: '', min: -0.09, max: 1, step: 0.01, v: 0.2, dec: 2 }],
    draw(S) {
      const m = M(S.m), q = sol(m), be = q.beta, A = frame({ x0: 300, y0: 14, w: 190, h: 262, xmin: 0, xmax: 1, ymin: 0, ymax: 8, xt: [0, 0.5, 1], yt: range(0, 8, 1), xlab: 'u/uₑ', ylab: 'y √(uₑ/νx)', dx: 28 }), y = range(0, 8, 0.1);
      const O = [110, 150], a = be * PI / 2, R = 128, e = [O[0] + R * cos(a), O[1] - R * sin(a)]; let s = '';
      if (m >= 0) { s += area([O, e, [e[0], 2 * O[1] - e[1]]], 'soft', null) + line(O, e, 'ink', 3.4) + line(O, [e[0], 2 * O[1] - e[1]], 'ink', 3.4); } else s += line([30, 150], O, 'ink', 3.4) + line(O, [O[0] + R * cos(a), O[1] - R * sin(a)], 'ink', 3.4);
      for (const d of [-60, -30, ...(m >= 0 ? [30, 60] : [])]) s += arrow([22, 150 + d], [74, 150 + d], 'stream', 1.8, 8);
      s += text([22, 262], m > 0.99 ? 'stagnation point' : m > 0 ? 'wedge, full angle ' + f(be * 180, 0) + '°' : m === 0 ? 'flat plate' : 'corner, wall turns by ' + f(-be * 90, 0) + '°', {}) + text([22, 284], m > 0 ? 'the outer flow speeds up' : m === 0 ? 'constant outer flow' : 'the outer flow slows down', { cls: 'tick' });
      s += A.svg + poly(y.map(v => [A.X(B.u(v)), A.Y(v)]), 'mach', 2, '6 4') + poly(y.map(v => [A.X(q.u(v)), A.Y(v)]), 'accent', 3) + text([A.X(0.06), A.Y(7.4)], 'dashed: plate', { cls: 'tick' });
      return s + rows(514, 44, 180, [['f″(0)', f(q.fw, 3), 'accent'], ['cf √Reₓ', f(2 * q.fw, 3)], ['H', f(q.H, 2), 'comp'], ['δ √Reₓ / x', f(q.d99, 2)], ['δ* √Reₓ / x', f(q.ds, 2)], ['θ √Reₓ / x', f(q.th, 3)]], 32); } });

  add('howarth', { w: 704, h: 214, label: 'For an outer speed that falls linearly: the speed, and the friction by the method of Thwaites, which falls to zero at x over L of 0.12, compared with the friction of a plate.', draw() {
    const { theta2, lambda, sep } = BL.howarth, S = l => (l >= 0 ? 0.22 + 1.57 * l - 1.8 * l * l : 0.22 + 1.402 * l + 0.018 * l / (0.107 + l)), A = frame({ x0: 62, y0: 12, w: 400, h: 158, xmin: 0, xmax: 0.16, ymin: 0, ymax: 4, xt: [0, 0.04, 0.08, 0.12, 0.16], yt: range(0, 4, 1), xlab: 'x/L', ylab: 'friction', dx: 30 }), x = range(0.002, sep, 0.002);
    return A.svg + A.curve(range(0.004, 0.16, 0.002).map(v => [v, 0.332 / sqrt(v)]), 'mach', 2, '6 4') + A.curve(x.map(v => [v, S(lambda(v)) * (1 - v) / sqrt(theta2(v))]), 'accent', 3) + A.curve([[0, 4 * 0.9], [0.16, 0.84 * 4 * 0.9]], 'exp', 2) + line([A.X(sep), A.Y(0)], [A.X(sep), A.Y(4)], 'comp', 1.6, '4 4') + text([486, 40], 'outer speed uₑ/U (× 3.6)', { c: 'exp' }) + text([486, 74], 'friction of a plate', { c: 'mach' }) + text([486, 108], 'friction, Thwaites', { c: 'accent' }) + text([486, 142], 'separation, x/L = ' + f(sep, 3), { c: 'comp' }) + text([486, 170], 'friction: τw √(L/U³ρμ)', { cls: 'tick' }); } });

  add('mach', { w: 340, h: 280, label: 'Velocity profiles of a compressible laminar layer on an adiabatic wall at Mach 0, 3 and 6. The layer becomes much thicker with the Mach number.', draw() {
    const A = frame({ x0: 50, y0: 14, w: 272, h: 220, xmin: 0, xmax: 1, ymin: 0, ymax: 24, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(0, 24, 4), xlab: 'u/uₑ', ylab: '(y/x) √Reₓ', dx: 30 }); let s = A.svg;
    [[0, 'mach'], [3, 'exp'], [6, 'accent']].forEach(([Ma, c]) => { let y = 0; const p = [[A.X(0), A.Y(0)]]; for (let e = 0.05; e < 9 && y < 24; e += 0.05) { const u = B.u(e - 0.025); y += 0.05 * (1 + 0.2 * Ma * Ma * (1 - u * u)); if (y < 24) p.push([A.X(B.u(e)), A.Y(y)]); } s += poly(p, c, 2.8); s += text([A.X([0.42, 0.62, 0.36][Ma / 3]), A.Y([0.7, 7.2, 14][Ma / 3])], 'M = ' + Ma, { c, halo: true }); }); return s; } });
  FIG.sol = sol;
})();
