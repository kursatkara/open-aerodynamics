/* Figures of the section on shapes, names and forces. Uses fig.js (FIG) and airfoil.js (AF). Lengths in chords, speeds in V∞. */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add, arrowKey } = FIG, { PI, sin, cos, atan, atan2, abs, min, max, hypot } = Math, RD = 180 / PI, mid = { at: 'middle' }, solved = {};
  const foil = (m, p, t, n = 100) => { const k = [m, p, t, n].join(); return solved[k] || (solved[k] = AF.panels(AF.naca(m, p, t).outline(n))); };

  /* C. L. Ladson, NASA TM 4074 (1988): NACA 0012, Re = 6 million, M = 0.15, transition fixed with 120 grit: [α in degrees, cl, cd] */
  const FORCE = [[-4.01, -0.4466, 0.00843], [-2.12, -0.2425, 0.00789], [-0.01, -0.0120, 0.00811], [2.15, 0.2236, 0.00823], [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995], [10.10, 1.0775, 0.01175], [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628], [15.27, 1.5280, 0.01790], [16.16, 1.5838, 0.02093], [17.24, 1.6347, 0.02519], [18.18, 1.1886, 0.25194], [19.25, 1.1888, 0.28015]];

  /* ---------- the names ---------- */
  add('names', { w: 704, h: 216, label: 'A cambered airfoil with its names: leading edge, trailing edge, chord line, camber line above it, largest camber m at the position p, thickness t, and the angle of attack alpha between the freestream and the chord line.', draw() {
    const F = AF.naca(0.06, 0.4, 0.16), P = ([x, z]) => [120 + 480 * x, 98 - 480 * z]; let s = area(F.outline(90).map(P), 'soft', 'body', 2.4);
    s += line(P([-0.02, 0]), P([1.02, 0]), 'mach', 1.4, '6 5') + poly(range(0, 1, 0.02).map(x => P([x, F.zc(x)])), 'accent', 2.8);
    const a = P([0.4, 0]), b = P([0.4, F.zc(0.4)]); s += line(a, b, 'comp', 2.4) + dot(b, 'comp', 4) + text([a[0] + 9, a[1] - 6], 'm', { c: 'comp', halo: true });
    const u = P(F.side(0.25, 1)), l = P(F.side(0.25, -1)); s += arrow([(u[0] + l[0]) / 2, (u[1] + l[1]) / 2], u, 'exp', 1.8, 7) + arrow([(u[0] + l[0]) / 2, (u[1] + l[1]) / 2], l, 'exp', 1.8, 7) + text([u[0] - 12, u[1] + 54], 't', { c: 'exp', at: 'end', halo: true });
    s += line([120, 154], [312, 154], 'mach', 1.2) + line([120, 148], [120, 160], 'mach', 1.2) + line([312, 148], [312, 160], 'mach', 1.2) + text([216, 172], 'p', mid) + line([120, 188], [600, 188], 'mach', 1.2) + line([120, 182], [120, 194], 'mach', 1.2) + line([600, 182], [600, 194], 'mach', 1.2) + text([360, 208], 'chord c', mid);
    s += text([112, 76], 'leading edge', { at: 'end' }) + text([608, 82], 'trailing edge') + text([470, 36], 'camber line', { c: 'accent' }) + text([430, 120], 'chord line', { c: 'muted', halo: true });
    s += arrow([22, 144], [104, 112], 'stream', 2.6) + text([18, 168], 'V∞', { c: 'stream' }) + text([60, 106], 'α', { c: 'stream' });
    return s; } });

  /* ---------- thickness laid off at right angles to the camber line ---------- */
  add('build', { w: 340, h: 214, label: 'A piece of the camber line. At one point the half thickness is laid off at right angles to the camber line, upward to the upper surface and downward to the lower surface.', draw() {
    const F = AF.naca(0.14, 0.45, 0.3), P = ([x, z]) => [20 + 560 * x, 176 - 380 * z], X = 0.22, sl = F.slope(X) * 380 / 560, n = [-sl / hypot(1, sl), 1 / hypot(1, sl)], c = P([X, F.zc(X)]), L = 62, u = [c[0] + L * n[0], c[1] - L * n[1]], l = [c[0] - L * n[0], c[1] + L * n[1]];
    const xs = range(0, 26, 0.5).map(i => 0.52 * (i / 26) ** 2), cam = xs.map(x => P([x, F.zc(x)])), off = k => cam.map((q, i) => { const x = xs[i], s0 = F.slope(x) * 380 / 560, h = L * F.half(x) / F.half(X), d = hypot(1, s0); return [q[0] - k * h * s0 / d, q[1] - k * h / d]; });
    let s = area([...off(1), ...off(-1).reverse()], 'soft') + poly(off(1), 'body', 2.4) + poly(off(-1), 'body', 2.4) + poly(cam, 'accent', 2.6) + line(P([0, 0]), [330, 176], 'mach', 1.4, '6 5');
    s += arrow(c, u, 'exp', 2) + arrow(c, l, 'exp', 2) + dot(c, 'accent', 4.5) + dot(u, 'body', 4) + dot(l, 'body', 4) + text([(c[0] + u[0]) / 2 - 8, (c[1] + u[1]) / 2 + 2], 'yₜ', { c: 'exp', at: 'end', halo: true }) + text([(c[0] + l[0]) / 2 + 10, (c[1] + l[1]) / 2 + 8], 'yₜ', { c: 'exp', halo: true });
    return s + text([u[0] - 10, u[1] - 8], '(xᵤ, zᵤ)', mid) + text([322, 92], 'camber line', { c: 'accent', at: 'end', halo: true }) + text([322, 196], 'chord line', { c: 'muted', at: 'end' }); } });

  /* ---------- pressure and shear on a piece of the surface ---------- */
  add('stress', { w: 340, h: 214, label: 'A piece ds of the upper surface. The pressure p pushes at right angles into it, the shear stress tau pulls along it in the direction of the flow.', draw() {
    const c = x => [x, 176 - 0.0036 * (x - 20) * (320 - x)], l = range(20, 320, 10).map(c); let s = area([...l, [320, 190], [20, 190]], 'soft') + poly(l, 'body', 2.6);
    const a = c(196), b = c(236), t = atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [sin(t), -cos(t)]; s += line(a, b, 'accent', 5) + text([m[0] - 14, m[1] + 24], 'ds', { c: 'accent', at: 'middle' });
    s += arrow([m[0] + 74 * n[0], m[1] + 74 * n[1]], [m[0] + 4 * n[0], m[1] + 4 * n[1]], 'comp', 2.6) + text([m[0] + 84 * n[0] + 6, m[1] + 84 * n[1] + 6], 'p', { c: 'comp' }) + arrow([m[0] + 5 * n[0], m[1] + 5 * n[1]], [m[0] + 5 * n[0] + 74 * cos(t), m[1] + 5 * n[1] + 74 * sin(t)], 'exp', 2.4) + text([m[0] + 76 * cos(t) + 8, m[1] + 76 * sin(t) - 8], 'τ', { c: 'exp' });
    return s + arrow([20, 34], [100, 34], 'stream', 2.4) + text([20, 22], 'V∞', { c: 'stream' }) + text([170, 208], 'forces of the air on the surface', mid); } });

  /* ---------- the resultant and its two pairs of components ---------- */
  add('resultant', { w: 340, h: 250, label: 'The resultant force R on an airfoil, split once into the normal force N and the axial force A along the chord, and once into the lift L and the drag D along the freestream. The two pairs are turned by the angle alpha.', draw() {
    const a = 12 / RD, F = AF.naca(0.03, 0.4, 0.12), o = [150, 178], P = ([x, z]) => [o[0] + 250 * ((x - 0.3) * cos(a) + z * sin(a)), o[1] - 250 * (z * cos(a) - (x - 0.3) * sin(a))]; let s = area(F.outline(70).map(P), 'soft', 'body', 2.2) + line(P([-0.12, 0]), P([1.05, 0]), 'mach', 1.3, '6 5');
    const R = [44, -150], N = [sin(a), -cos(a)], A = [cos(a), sin(a)], n = R[0] * N[0] + R[1] * N[1], x = R[0] * A[0] + R[1] * A[1], at = (k, v) => [o[0] + k * v[0], o[1] + k * v[1]], tip = [o[0] + R[0], o[1] + R[1]];
    s += line(at(n, N), tip, 'exp', 1.2, '4 4') + line([o[0], tip[1]], tip, 'accent', 1.2, '4 4') + arrow(o, [o[0], tip[1]], 'accent', 2.8) + arrow(o, [tip[0], o[1]], 'accent', 2.8) + arrow(o, at(n, N), 'exp', 2) + arrow(o, at(x, A), 'exp', 2) + arrow(o, tip, 'ink', 2.8);
    s += text([o[0] - 8, tip[1] + 10], 'L′', { c: 'accent', at: 'end' }) + text([tip[0] + 6, o[1] + 1], 'D′', { c: 'accent', halo: true }) + text([at(n, N)[0] + 1, at(n, N)[1] - 7], 'N′', { c: 'exp', at: 'middle' }) + text([at(x, A)[0] + 6, at(x, A)[1] + 19], 'A′', { c: 'exp', halo: true }) + text([tip[0] + 8, tip[1] + 6], 'R′');
    return s + arrow([10, 128], [76, 128], 'stream', 2.4) + text([10, 116], 'V∞', { c: 'stream' }) + text([170, 246], 'one force, two pairs of components', mid); } });

  /* ---------- live: the pressure around an airfoil ---------- */
  add('pressure', { w: 704, h: 440, label: 'An airfoil with arrows for the pressure on its surface, blue and outward where it is below the freestream pressure, red and inward where it is above; the pressure coefficient along the chord on the upper and the lower surface; and the lift coefficient, the moment coefficient and the center of pressure.',
    specs: [{ k: 'a', label: 'Angle of attack α', unit: '°', min: -4, max: 12, step: 0.5, v: 4, dec: 1 }, { k: 'm', label: 'Largest camber m', unit: '% of c', min: 0, max: 6, step: 0.5, v: 2, dec: 1 }, { k: 't', label: 'Thickness t', unit: '% of c', min: 6, max: 20, step: 1, v: 12, dec: 0 }],
    draw(S) {
      const a = S.a / RD, B = foil(S.m / 100, 0.4, S.t / 100).at(a), F = AF.naca(S.m / 100, 0.4, S.t / 100), c = 260, o = [120, 150], P = ([x, z]) => [o[0] + c * (0.25 + (x - 0.25) * cos(a) + z * sin(a)), o[1] - c * (z * cos(a) - (x - 0.25) * sin(a))];
      let s = area(F.outline(80).map(P), 'soft', 'body', 2.2); const peak = max(...B.mid.map(q => abs(q.cp))), k = min(34, 92 / peak);
      B.mid.forEach((q, i) => { if (i % 3 || abs(q.cp) * k < 3) return; const p = P([q.x, q.y]), e = [q.n * cos(a) + -q.c * sin(a), 0], nx = -q.n, nz = q.c, n = [nx * cos(a) + nz * sin(a), -(nz * cos(a) - nx * sin(a))], L = abs(q.cp) * k, t = [p[0] + (L + 3) * n[0], p[1] + (L + 3) * n[1]], b = [p[0] + 3 * n[0], p[1] + 3 * n[1]]; s += q.cp < 0 ? arrow(b, t, 'exp', 1.3, 6) : arrow(t, b, 'comp', 1.3, 6); });
      s += arrowKey([20, 240], k, 'Cₚ = ±1', 'exp', 1.3, 6) + arrowKey([20, 264], 24, 'cₗ = 1', 'accent', 4) + arrow([12, 150], [70, 150], 'stream', 2.6) + text([12, 138], 'V∞', { c: 'stream' });
      const xcp = 0.25 - B.cm / B.cl; if (abs(B.cl) > 0.05 && xcp > -0.1 && xcp < 1.1) { const q = P([xcp, 0]), L = 24 * B.cl; s += arrow([q[0], 268], [q[0], 268 - L], 'accent', 4) + text([q[0] + 10, 262], 'L′', { c: 'accent' }); }
      const top = max(1.5, Math.ceil(peak + 0.2)), st = top > 6 ? 2 : top > 3 ? 1 : 0.5, G = frame({ x0: 462, y0: 34, w: 224, h: 330, xmin: 0, xmax: 1, ymin: -1, ymax: top, xt: [0, 0.25, 0.5, 0.75, 1], yt: range(-1, top, st), fy: y => f(-y, st < 1 ? 1 : 0), xlab: 'x/c', ylab: 'Cₚ', dx: 44 }); s += G.svg;
      const up = B.mid.filter(q => q.up), lo = B.mid.filter(q => !q.up); s += area([...lo.map(q => [G.X(q.x), G.Y(-q.cp)]), ...up.map(q => [G.X(q.x), G.Y(-q.cp)])], 'soft') + G.curve(lo.map(q => [q.x, -q.cp]), 'comp') + G.curve(up.map(q => [q.x, -q.cp]), 'exp');
      s += text([676, 54], 'upper surface', { c: 'exp', at: 'end', halo: true }) + text([676, 74], 'lower surface', { c: 'comp', at: 'end', halo: true });
      s += rows(20, 318, 180, [['cₗ', f(B.cl, 3), 'accent'], ['cₘ about c/4', f(B.cm, 3)], ['center of pressure x/c', abs(B.cl) > 0.05 ? f(xcp, 2) : '—']]) + rows(230, 318, 170, [['lowest Cₚ', f(min(...B.mid.map(q => q.cp)), 2), 'exp'], ['largest speed V/V∞', f(Math.sqrt(1 - min(...B.mid.map(q => q.cp))), 2)]]);
      return s + text([20, 404], 'Inviscid flow, vortex panel method: no friction, no stall.', { cls: 'tick' }) + text([20, 24], `NACA-type section, m = ${f(S.m, 1)}%, p = 0.4, t = ${f(S.t, 0)}%`); } });

  /* ---------- measured characteristics ---------- */
  add('measured', { w: 704, h: 330, label: 'Measured characteristics of the NACA 0012 airfoil at a Reynolds number of 6 million. Left: the lift coefficient rises in a straight line with the angle of attack, bends, reaches a maximum of 1.63 near 17 degrees and drops. Right: the drag polar, lift coefficient against drag coefficient.', draw() {
    const A = frame({ x0: 58, y0: 18, w: 280, h: 260, xmin: -5, xmax: 20, ymin: -0.5, ymax: 2, xt: range(-5, 20, 5), yt: range(-0.5, 2, 0.5), fy: y => f(y, 1), xlab: 'α (degrees)', ylab: 'cₗ' }), B = frame({ x0: 412, y0: 18, w: 274, h: 260, xmin: 0, xmax: 0.03, ymin: -0.5, ymax: 2, xt: range(0, 0.03, 0.01), yt: range(-0.5, 2, 0.5), fx: x => f(x, 2), fy: y => f(y, 1), xlab: 'drag coefficient', ylab: 'cₗ' });
    let s = A.svg + A.curve(FORCE.map(q => [q[0], q[1]]), 'exp', 1.6) + FORCE.map(q => dot([A.X(q[0]), A.Y(q[1])], 'ink', 4, true)).join('') + B.svg + B.curve(FORCE.slice(0, 15).map(q => [q[2], q[1]]), 'exp', 1.6) + FORCE.slice(0, 15).map(q => dot([B.X(q[2]), B.Y(q[1])], 'ink', 4, true)).join('');
    s += text([A.X(12.6), A.Y(1.8)], 'cₗ,ₘₐₓ', { c: 'comp', at: 'end', halo: true }) + arrow([A.X(12.9), A.Y(1.79)], [A.X(16.7), A.Y(1.67)], 'comp', 1.4, 7) + text([A.X(19.6), A.Y(1.02)], 'stall', { c: 'comp', at: 'end', halo: true });
    s += text([B.X(0.0145), B.Y(0.3)], 'low drag: thin', { halo: true }) + text([B.X(0.0145), B.Y(0.3) + 19], 'boundary layers', { halo: true }) + text([B.X(0.0165), B.Y(1.0)], 'separation', { halo: true }) + text([B.X(0.0165), B.Y(1.0) + 19], 'begins', { halo: true });
    return s; } });

  /* ---------- the control volume ---------- */
  add('wake', { w: 340, h: 214, label: 'An airfoil inside a large control volume. The velocity enters uniform at the left. At the right, behind the airfoil, the velocity profile has a dent, the wake.', draw() {
    const F = AF.naca(0.02, 0.4, 0.14), P = ([x, z]) => [104 + 80 * x, 104 - 80 * z]; let s = `<rect x="44" y="22" width="226" height="164" style="fill:none;stroke:var(--mach)" stroke-width="1.4" stroke-dasharray="6 5"/>` + area(F.outline(50).map(P), 'soft', 'body', 2);
    for (let y = 34; y <= 178; y += 18) { s += arrow([8, y], [42, y], 'stream', 1.6, 7); const u = 1 - 0.62 * Math.exp(-(((y - 106) / 17) ** 2)); s += arrow([271, y], [271 + 50 * u, y], 'exp', 1.6, 7); }
    s += poly(range(26, 184, 2).map(y => [271 + 50 * (1 - 0.62 * Math.exp(-(((y - 106) / 17) ** 2))), y]), 'exp', 1.8) + text([8, 16], 'V∞', { c: 'stream' }) + text([274, 16], 'u(y)', { c: 'exp' }) + line([186, 100], [268, 88], 'mach', 1, '3 4') + line([186, 108], [268, 124], 'mach', 1, '3 4') + text([226, 144], 'wake', mid);
    return s + text([157, 206], 'control volume', { c: 'muted', at: 'middle' }); } });
  FIG.forces = { FORCE, foil };
})();
