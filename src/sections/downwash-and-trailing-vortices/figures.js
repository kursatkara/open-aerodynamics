/* Figures of the section on downwash and trailing vortices. Uses fig.js (FIG) and wing.js (WG). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, sqrt, min, max, abs, hypot, atan2 } = Math, D = 180 / PI, mid = { at: 'middle' };
  // an arc with an arrow at its end; angles in radians, counterclockwise
  const arc = (c, r, a, b, col, w = 1.8) => { const l = range(0, 24, 1).map(i => { const t = a + (b - a) * i / 24; return [c[0] + r * cos(t), c[1] - r * sin(t)]; }), p = l[22], q = l[24], d = hypot(q[0] - p[0], q[1] - p[1]); return poly(l, col, w) + arrow([q[0] - 9 * (q[0] - p[0]) / d, q[1] - 9 * (q[1] - p[1]) / d], [q[0] + 3 * (q[0] - p[0]) / d, q[1] + 3 * (q[1] - p[1]) / d], col, w, 9); };

  add('behind', { w: 704, h: 236, label: 'A wing seen from behind, with a vortex at each tip. Between the vortices arrows point down, outside of the tips up. The left vortex turns clockwise and the right one counterclockwise.', draw() {
    const c = [352, 112], k = 158, P = (y, z) => [c[0] + k * y, c[1] - k * z]; let s = '';
    range(-1.95, 1.95, 0.15).forEach(y => { const w = WG.wake(y, 0.02)[1], a = abs(abs(y) - 1); if (a < 0.1) return; const L = 44 * max(-1, min(1.25, w)); s += arrow(P(y, 0), [P(y, 0)[0], c[1] - L], w < 0 ? 'exp' : 'comp', 2, 8); });
    s += area([P(-1, 0.012), P(-0.1, 0.05), P(0.1, 0.05), P(1, 0.012), P(1, -0.012), P(0.1, -0.03), P(-0.1, -0.03), P(-1, -0.012)], 'soft', 'body', 2) + ring(P(0, 0.01), 15, 'body', 2.4);
    [[-1, 1], [1, -1]].forEach(([y, g]) => { [14, 27].forEach(r => { s += arc(P(y, 0), r, g > 0 ? 5.6 : PI - 5.6, g > 0 ? 0.5 : PI - 0.5, 'accent', 2.2); }); });
    return s + text(P(0, -0.5), 'downwash', { at: 'middle', c: 'exp' }) + text(P(-1.62, -0.5), 'upwash', { at: 'middle', c: 'comp' }) + text(P(1.62, -0.5), 'upwash', { at: 'middle', c: 'comp' }) + text(P(-1, 0.32), 'tip vortex', { at: 'middle', c: 'accent' }) + text(P(1, 0.32), 'tip vortex', { at: 'middle', c: 'accent' }) + text(P(0, -0.68), 'seen from behind', { cls: 'tick', at: 'middle' }); } });

  // NACA 0012 outline, turned nose up by a around the quarter chord
  const foil = (c, L, a) => { const t = x => 0.6 * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), X = range(0, 30, 1).map(i => (1 - cos(PI * i / 30)) / 2), l = [...X.map(x => [x, t(x)]), ...X.reverse().map(x => [x, -t(x)])]; return area(l.map(([x, y]) => { const u = (x - 0.25) * L, v = y * L; return [c[0] + u * cos(a) + v * sin(a), c[1] + u * sin(a) - v * cos(a)]; }), 'soft', 'body', 2.2); };
  add('tilt', { w: 704, h: 316, label: 'A wing section with the free stream, the downwash and the inclined local wind, the lift tilted back by the induced angle, and values for the chosen aspect ratio and lift coefficient.',
    specs: [{ k: 'R', label: 'Aspect ratio AR', unit: '', min: 2, max: 30, step: 1, v: 6, dec: 0 }, { k: 'C', label: 'Lift coefficient CL', unit: '', min: 0.1, max: 1.5, step: 0.1, v: 0.9, dec: 1 }],
    draw(S) {
      const ai = S.C / (PI * S.R), ae = S.C / (2 * PI), a = ai + ae, m = 3, c = [236, 176], n = 150, u = [cos(m * ai), sin(m * ai)]; let s = '';
      s += line([c[0] - 200, c[1]], [c[0] + 185, c[1]], 'mach', 1.2, '5 5') + line([c[0] - 200 * u[0], c[1] - 200 * u[1]], [c[0] + 150 * u[0], c[1] + 150 * u[1]], 'exp', 1.2, '5 5') + foil(c, 210, m * a);
      const b = [c[0] - 62, c[1] - 62 * Math.tan(m * ai)], x0 = c[0] - 205, h = (b[0] - x0) * Math.tan(m * ai); s += arrow([x0, b[1] - h], [b[0], b[1] - h], 'stream', 2.6) + (h > 6 ? arrow([b[0], b[1] - h], b, 'exp', 2.6, 9) : '') + arrow([x0, b[1] - h], b, 'ink', 2.2) + text([x0, b[1] - h - 9], 'V∞', { c: 'stream' });
      const L = 70 + 42 * S.C, t = [c[0] + L * sin(m * ai), c[1] - L * cos(m * ai)]; s += arrow(c, t, 'accent', 3.4) + arrow(c, [t[0], c[1]], 'comp', 3.2) + line([t[0], c[1]], t, 'mach', 1.2, '4 4') + line(c, [c[0], c[1] - L - 8], 'mach', 1.2, '4 4') + text([t[0] + 9, t[1] + 12], 'L′', { c: 'accent', halo: true }) + text([max(t[0] + 6, c[0] + 34), c[1] + 18], 'Dᵢ′', { c: 'comp', halo: true });
      if (m * ai > 0.07) s += arc(c, L * 0.72, PI / 2, PI / 2 - m * ai, 'exp', 1.4) + text([c[0] - 9, c[1] - L * 0.72 + 4], 'αᵢ', { c: 'exp', at: 'end' });
      return s + text([24, 298], 'angles drawn three times as large', { cls: 'tick' }) + rows(446, 58, 240, [['induced angle αᵢ', f(ai * D, 2) + '°', 'exp'], ['effective angle', f(ae * D, 2) + '°'], ['geometric angle', f(a * D, 2) + '°'], ['downwash w/V∞', f(ai, 4)], ['induced drag coefficient', f(S.C * ai, 4), 'comp'], ['lift over induced drag', f(1 / ai, 0), 'accent']], 32) + text([446, 270], 'angles from zero lift,', { cls: 'tick' }) + text([446, 288], 'lift slope of the airfoil 2π', { cls: 'tick' }); } });

  add('filament', { w: 704, h: 186, label: 'A straight piece of a vortex line, a point at the distance h from it, and the angles A and B at both ends of the piece.', draw() {
    const a = [70, 140], b = [350, 140], p = [250, 40], d = 26; let s = arrow([30, 140], [420, 140], 'exp', 1.4, 9) + line(a, b, 'exp', 4) + line(a, p, 'mach', 1.4) + line(b, p, 'mach', 1.4) + line(p, [p[0], 140], 'ink', 1.4, '4 4') + dot(p, 'accent', 6) + dot(a, 'exp', 4) + dot(b, 'exp', 4);
    const A = atan2(100, 180), B = atan2(100, -100); s += poly(range(0, 12, 1).map(i => [a[0] + 40 * cos(A * i / 12), a[1] - 40 * sin(A * i / 12)]), 'ink', 1.6) + poly(range(0, 16, 1).map(i => [b[0] + d * cos(B * i / 16), b[1] - d * sin(B * i / 16)]), 'ink', 1.6);
    s += text([a[0] + 48, 130], 'A') + text([b[0] + 22, 116], 'B') + text([p[0] + 8, 100], 'h') + text([p[0] + 14, 38], 'V, out of the page', { c: 'accent' }) + text([a[0], 164], 'Γ', { c: 'exp' }) + ring(p, 11, 'accent', 1.6);
    return s + text([470, 66], 'V = Γ/(4πh) · (cos A − cos B)') + text([470, 92], 'whole line: A = 0°, B = 180°', { cls: 'tick' }) + text([470, 114], 'half line: A = 90°, B = 180°', { cls: 'tick' }); } });

  add('shoes', { w: 704, h: 330, label: 'Horseshoe vortices on a wing seen from above, the steps of the circulation along the span, and the downwash between the trailing vortices, compared with the elliptic distribution.',
    specs: [{ k: 'n', label: 'Number of vortices', unit: '', min: 1, max: 24, step: 1, v: 5, dec: 0 }],
    draw(S) {
      const H = WG.horseshoes(S.n), x0 = 30, w = 300, X = y => x0 + w * (y + 0.5), y0 = 60; let s = area([[X(-0.5), y0 - 8], [X(0), y0 - 18], [X(0.5), y0 - 8], [X(0.5), y0 + 14], [X(-0.5), y0 + 14]], 'soft', 'mach', 1.4);
      H.Y.forEach((y, j) => { const q = abs(H.D[j]); if (q < 1e-6) return; s += arrow([X(y), y0], [X(y), 250], 'exp', min(6, 0.8 + 5 * q), 9); }); s += line([X(-0.5), y0], [X(0.5), y0], 'exp', 3) + text([X(0), 24], 'wing from above', { at: 'middle', cls: 'tick' }) + text([X(0), 282], 'trailing vortices', { at: 'middle', c: 'exp' });
      const A = frame({ x0: 410, y0: 14, w: 270, h: 104, xmin: -0.5, xmax: 0.5, ymin: 0, ymax: 1.1, xt: [-0.5, -0.25, 0, 0.25, 0.5], yt: [0, 0.5, 1], xlab: '', ylab: 'Γ/Γ₀', dx: 34 }), B = frame({ x0: 410, y0: 152, w: 270, h: 104, xmin: -0.5, xmax: 0.5, ymin: 0, ymax: 1.2, xt: [-0.5, -0.25, 0, 0.25, 0.5], yt: [0, 0.5, 1], xlab: 'y/b', ylab: 'w b/Γ₀', dx: 34 }), step = [[H.Y[0], 0]]; H.G.forEach((g, j) => step.push([H.Y[j], g], [H.Y[j + 1], g])); step.push([0.5, 0]);
      s += A.svg + A.curve(range(0, 60, 1).map(i => { const t = PI * i / 60; return [-cos(t) / 2, sin(t)]; }), 'mach', 1.8, '5 4') + poly(step.map(([a, b]) => [A.X(a), A.Y(b)]), 'accent', 2.4);
      s += B.svg + line([B.X(-0.5), B.Y(0.5)], [B.X(0.5), B.Y(0.5)], 'mach', 1.8, '5 4') + H.mid.map(y => { const v = -H.w(y); return v < 1.2 ? dot([B.X(y), B.Y(v)], 'accent', 4) : ''; }).join('');
      return s + text([410, 324], 'dashed: elliptic load', { cls: 'tick' }) + text([680, 324], 'middle: w = ' + f(-H.w(H.mid[Math.floor(S.n / 2)]), 3) + ' Γ₀/b', { cls: 'tick', at: 'end' }); } });

  const prandtl = g => (1 - 0.66 * g) / (1.05 + 3.7 * g);
  add('ground', { w: 704, h: 246, label: 'Left: a wing above the ground and its image below, with vortices of opposite sign. Right: induced drag near the ground over that without ground, against the height over the span.', draw() {
    const c = [160, 62], k = 88; let s = `<rect x="24" y="116" width="272" height="8" style="fill:var(--soft);stroke:none"/>` + line([24, 116], [296, 116], 'body', 2.6);
    [[62, 1], [170, -1]].forEach(([y, g]) => { s += line([c[0] - k, y], [c[0] + k, y], g > 0 ? 'body' : 'mach', 4, g > 0 ? '' : '6 4'); [[-1, 1], [1, -1]].forEach(([q, h]) => { const cw = h * g > 0; s += arc([c[0] + k * q, y], 17, cw ? 5.6 : PI - 5.6, cw ? 0.5 : PI - 0.5, g > 0 ? 'accent' : 'mach', 2.2); }); });
    s += arrow([c[0], 72], [c[0], 110], 'exp', 2.4, 9) + arrow([c[0] + 26, 110], [c[0] + 26, 82], 'comp', 2.4, 9) + text([c[0] - 12, 98], 'own', { at: 'end', c: 'exp' }) + text([c[0] + 38, 98], 'image', { c: 'comp' }) + text([c[0], 40], 'wing', mid) + text([c[0], 204], 'image', { at: 'middle', cls: 'tick' }) + text([30, 142], 'ground', { cls: 'tick' });
    const A = frame({ x0: 390, y0: 14, w: 294, h: 186, xmin: 0, xmax: 1, ymin: 0, ymax: 1, xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 0.25, 0.5, 0.75, 1], xlab: 'height over span, h/b', ylab: 'Dᵢ near ground / Dᵢ', dx: 40 });
    return s + A.svg + A.curve(range(0.02, 1, 0.02).map(h => [h, 1 - WG.mutual(0, 4 * h)]), 'accent', 2.8) + A.curve(range(0.025, 0.25, 0.025).map(h => [h, 1 - prandtl(2 * h)]), 'exp', 2.2, '6 4') + text([A.X(0.45), A.Y(0.42)], 'elliptic load', { c: 'accent' }) + text([A.X(0.45), A.Y(0.3)], 'Prandtl’s formula', { c: 'exp' }); } });

  add('formation', { w: 704, h: 246, label: 'Left: two wings side by side, one behind the other. Right: induced drag of the follower over that of a single wing, against the lateral distance of the two wings, with a minimum near a distance of 0.9 spans.', draw() {
    const wing = (x, y, c) => area([[x - 62, y + 4], [x, y - 12], [x + 62, y + 4], [x + 62, y + 12], [x, y + 10], [x - 62, y + 12]], 'soft', c, 2); let s = '';
    [[42, -1], [166, 1]].forEach(([x]) => { s += line([x, 58], [x, 216], 'exp', 2.6, '7 4'); }); s += wing(104, 46, 'body') + wing(230, 158, 'accent') + arrow([104, 74], [104, 106], 'exp', 2.2, 8) + arrow([230, 142], [230, 112], 'comp', 2.4, 9);
    s += text([104, 24], 'leader', mid) + text([230, 192], 'follower', { at: 'middle', c: 'accent' }) + text([242, 124], 'upwash', { c: 'comp' }) + text([114, 124], 'downwash', { at: 'middle', c: 'exp', halo: true }) + line([104, 230], [230, 230], 'ink', 1.2) + text([176, 226], 'Y', { at: 'middle', halo: true }) + line([104, 224], [104, 236], 'ink', 1.2) + line([230, 224], [230, 236], 'ink', 1.2);
    const A = frame({ x0: 400, y0: 14, w: 284, h: 186, xmin: 0, xmax: 2, ymin: 0, ymax: 3, xt: [0, 0.5, 1, 1.5, 2], yt: [0, 1, 2, 3], xlab: 'lateral distance Y/b', ylab: 'Dᵢ of the follower / Dᵢ', dx: 30 });
    return s + A.svg + line([A.X(0), A.Y(1)], [A.X(2), A.Y(1)], 'mach', 1.4, '5 4') + A.curve(range(0, 2, 0.02).map(y => [y, 1 + 2 * WG.mutual(2 * y, 0.01, 3000)]), 'accent', 2.8) + A.curve(range(0, 2, 0.04).map(y => [y, 1 + 2 * WG.mutual(2 * y, 0.2)]), 'exp', 2.2, '6 4') + text([A.X(1.95), A.Y(2.4)], 'same height', { at: 'end', c: 'accent' }) + text([A.X(1.95), A.Y(2.05)], '0.1 b higher', { at: 'end', c: 'exp' }) + text([A.X(0.12), A.Y(1.16)], 'alone', { cls: 'tick', halo: true }); } });
  FIG.wake = { prandtl };
})();
