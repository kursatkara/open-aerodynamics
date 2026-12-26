/* Figures of the section on vorticity and circulation. Uses fig.js (FIG). */
(() => {
  const { f, range, line, poly, area, text, dot, ring, arrow, frame, rows, add } = FIG, { PI, sin, cos, sqrt, exp, min, max, abs, hypot, atan2, sinh, cosh, log } = Math, mid = { at: 'middle' };
  // part of a circle around c from the angle a to b (degrees, y down) with an arrowhead at the end
  const turn = (c, r, a, b, col, w = 2.2) => { const P = t => [c[0] + r * cos(t * PI / 180), c[1] + r * sin(t * PI / 180)], n = 24, l = range(0, n, 1).map(i => P(a + (b - a) * i / n)); return poly(l.slice(0, -2), col, w) + arrow(P(a + (b - a) * 0.86), P(b), col, w, 11); };

  /* ---------- how an element moves ---------- */
  add('motions', { w: 704, h: 196, label: 'Four pictures of a square element, dashed at the start and solid a moment later: it is moved, stretched along one side and shortened along the other, turned, and sheared into a rhombus.', draw() {
    const sq = (c, m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [c[0] + 34 * (m[0] * x + m[1] * y), c[1] - 34 * (m[2] * x + m[3] * y)]), dash = p => poly([...p, p[0]], 'mach', 1.6, '5 4'), k = 20 * PI / 180, I = [1, 0, 0, 1]; let s = '';
    const card = (x, m, name, sub, from, to) => dash(sq(from, I)) + area(sq(to, m), 'soft', 'accent', 2.4) + text([x, 166], name, mid) + text([x, 186], sub, { at: 'middle', cls: 'tick' });
    s += card(92, I, 'translation', 'the place changes', [62, 100], [118, 76]) + arrow([62, 100], [116, 77], 'stream', 2.2);
    s += card(268, [1.4, 0, 0, 1 / 1.4], 'stretching', 'the sides change', [268, 88], [268, 88]);
    s += card(440, [cos(k), -sin(k), sin(k), cos(k)], 'rotation', 'vorticity', [440, 88], [440, 88]) + turn([440, 88], 17, 40, -240, 'exp');
    return s + card(612, [1, 0.36, 0.36, 1], 'shear strain', 'the angles change', [612, 88], [612, 88]); } });

  /* ---------- live: the flow near a point, u = ay, v = bx ---------- */
  const near = (a, b) => ({ w: b - a, e: (a + b) / 2, Q: -a * b });
  add('linear', { w: 704, h: 330, label: 'Streamlines of the flow u equals a y, v equals b x, with a square element at the start and the same element a moment later, and its vorticity, shear strain and Q.',
    specs: [{ k: 'a', label: 'a = ∂u/∂y', unit: '1/s', min: -2, max: 2, step: 0.1, v: 1, dec: 1 }, { k: 'b', label: 'b = ∂v/∂x', unit: '1/s', min: -2, max: 2, step: 0.1, v: 0, dec: 1 }],
    draw(S) {
      const { a, b } = S, c = [180, 166], k = 74, H = 150, P = ([x, y]) => [c[0] + k * x, c[1] - k * y], L = H / k, still = abs(a) + abs(b) < 0.05; let s = `<rect x="${c[0] - H}" y="${c[1] - H}" width="${2 * H}" height="${2 * H}" style="fill:none;stroke:var(--line)" stroke-width="1.2"/>`;
      // streamlines: from points on two rays, followed both ways
      const go = (p, d) => { const l = [p]; let [x, y] = p; for (let i = 0; i < 400; i++) { const v = hypot(a * y, b * x); if (v < 1e-3) break; const h = d * 0.03 / v, mx = x + h / 2 * a * y, my = y + h / 2 * b * x, vm = hypot(a * my, b * mx) || 1, g = d * 0.03 / vm; x += g * a * my; y += g * b * mx; if (abs(x) > L || abs(y) > L) break; l.push([x, y]); if (i > 20 && hypot(x - p[0], y - p[1]) < 0.02) break; } return l; };
      if (!still) { const seeds = []; if (a * b < -1e-6) [0.4, 0.8, 1.2, 1.6, 1.95].forEach(r => seeds.push(abs(a) > abs(b) ? [r, 0] : [0, r])); else { [-1.75, -1.25, -0.75, -0.3, 0.3, 0.75, 1.25, 1.75].forEach(r => { if (abs(a) > 0.04) seeds.push([0, r]); if (abs(b) > 0.04) seeds.push([r, 0]); }); }
        seeds.forEach(p => { const back = go(p, -1), fwd = go(p, 1); s += poly([...back.reverse(), ...fwd.slice(1)].map(P), 'stream', 1.4); const q = P(p), v = [a * p[1], b * p[0]], n = hypot(...v); s += arrow([q[0] - 8 * v[0] / n, q[1] + 8 * v[1] / n], [q[0] + 9 * v[0] / n, q[1] - 9 * v[1] / n], 'stream', 1.6, 10); }); }
      // the element after the time t: exp(t [[0, a], [b, 0]])
      const t = 0.45, q = a * b, r = sqrt(abs(q)), C = q > 0 ? cosh(r * t) : cos(r * t), D = r < 1e-6 ? t : q > 0 ? sinh(r * t) / r : sin(r * t) / r, sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [0.55 * x, 0.55 * y]);
      s += poly([...sq, sq[0]].map(P), 'ink', 1.8, '6 4') + area(sq.map(([x, y]) => P([C * x + a * D * y, b * D * x + C * y])), 'soft', 'accent', 2.6) + dot(P([0, 0]), 'ink', 3); const N = near(a, b);
      return s + rows(384, 60, 300, [['vorticity ω = b − a', f(N.w, 1) + ' 1/s', 'accent'], ['angular velocity ω/2', f(N.w / 2, 2) + ' 1/s'], ['shear strain (a + b)/2', f(N.e, 2) + ' 1/s'], ['Q = −ab', f(N.Q, 2) + ' 1/s²', N.Q > 0.005 ? 'exp' : N.Q < -0.005 ? 'comp' : '']], 30)
        + text([384, 212], still ? 'no motion' : N.Q > 0.005 ? 'Rotation is stronger than strain.' : N.Q < -0.005 ? 'Strain is stronger than rotation.' : 'Rotation and strain are equal: a shear flow.', { c: 'accent' }) + text([384, 238], N.w > 0.05 ? 'The element turns counterclockwise.' : N.w < -0.05 ? 'The element turns clockwise.' : 'The element does not turn.') + text([384, 272], 'dashed: at the start; orange: 0.45 s later', { cls: 'tick' }); } });

  /* ---------- Stokes' theorem ---------- */
  add('stokes', { w: 704, h: 190, label: 'Left: a closed curve divided into cells, each with a small circulation. On inner edges the contributions of neighbors cancel. Right: a rectangle on a wall that contains a piece of a boundary layer.', draw() {
    let s = ''; const x0 = 60, y0 = 22, d = 46; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { s += `<rect x="${x0 + d * i}" y="${y0 + d * j}" width="${d}" height="${d}" style="fill:var(--soft);stroke:var(--line)" stroke-width="1.2"/>` + turn([x0 + d * (i + 0.5), y0 + d * (j + 0.5)], 13, -200, 80, 'exp', 1.6); }
    s += `<rect x="${x0}" y="${y0}" width="${5 * d}" height="${3 * d}" style="fill:none;stroke:var(--accent)" stroke-width="2.8"/>` + arrow([x0 + 90, y0], [x0 + 130, y0], 'accent', 2.8) + arrow([x0 + 140, y0 + 3 * d], [x0 + 100, y0 + 3 * d], 'accent', 2.8) + text([x0 + 2.5 * d, 182], 'inner edges cancel', { at: 'middle', cls: 'tick' }) + text([x0 - 12, y0 + 74], 'C', { c: 'accent', at: 'end' });
    const a = 400, w = 230, b = 160; s += line([a - 20, b + 2], [a + w + 40, b + 2], 'body', 5); range(0, 6, 1).forEach(i => { const y = 12 + 19 * i, u = 78 * min(1, Math.pow(y / 90, 0.45)); s += arrow([a + 22, b - y], [a + 22 + u, b - y], 'exp', 2); });
    s += `<rect x="${a}" y="${b - 132}" width="${w}" height="132" style="fill:none;stroke:var(--accent)" stroke-width="2.8"/>` + arrow([a + 90, b - 132], [a + 140, b - 132], 'accent', 2.8) + text([a + 118, b - 60], 'boundary layer', { cls: 'tick' }) + text([a + w + 10, b - 122], 'Ve', { c: 'exp' });
    return s + text([a + w / 2, 184], '10 mm', { at: 'middle', cls: 'tick' }); } });

  /* ---------- live: a vortex with a core ---------- */
  // largest speed of 1 - exp(-s) over sqrt(s): 1 + 2s = exp(s)
  const sm = 1.2564312086, core = (G, rc) => ({ V: r => (r < 1e-9 ? 0 : G / (2 * PI * r) * (1 - exp(-sm * r * r / (rc * rc)))), R: r => (r < rc ? G * r / (2 * PI * rc * rc) : G / (2 * PI * r)) });
  // p - p_inf by the trapezoidal rule from far away, where Bernoulli's equation holds
  const pressure = (V, rs, rho = 1.225) => { const p = Array(rs.length); let i = rs.length - 1; p[i] = -0.5 * rho * V(rs[i]) ** 2; for (; i > 0; i--) { const h = rs[i] - rs[i - 1], m = (rs[i] + rs[i - 1]) / 2; p[i - 1] = p[i] - rho * V(m) ** 2 / m * h; } return p; };
  add('core', { w: 704, h: 440, label: 'Tangential speed and pressure along a line through a vortex with a core, compared with the Rankine vortex.',
    specs: [{ k: 'G', label: 'Circulation Γ', unit: 'm²/s', min: 50, max: 600, step: 10, v: 260, dec: 0 }, { k: 'rc', label: 'Core radius', unit: 'm', min: 0.3, max: 2, step: 0.05, v: 1, dec: 2 }],
    draw(S) {
      const { V, R } = core(S.G, S.rc), rs = range(0, 5, 0.02), vm = V(S.rc), vr = R(S.rc), st = vr > 160 ? 80 : vr > 80 ? 40 : vr > 40 ? 20 : vr > 16 ? 10 : 5, top = Math.ceil(vr / st) * st, A = frame({ x0: 60, y0: 20, w: 400, h: 160, xmin: -5, xmax: 5, ymin: 0, ymax: top, xt: range(-5, 5, 1), yt: range(0, top, st), ylab: 'speed, m/s', dx: 44 });
      const two = g => [...rs.slice(1).reverse().map((r, i) => [-r, g(rs.length - 1 - i)]), ...rs.map((r, i) => [r, g(i)])]; let s = `<rect x="${A.X(-S.rc)}" y="20" width="${A.X(S.rc) - A.X(-S.rc)}" height="160" style="fill:var(--soft);stroke:none"/>` + A.svg + A.curve(two(i => R(rs[i])), 'mach', 1.8, '5 4') + A.curve(two(i => V(rs[i])), 'accent', 2.8) + text([A.X(0), 36], 'core', { cls: 'tick', at: 'middle' });
      const p = pressure(V, rs), q = pressure(R, rs), lo = -q[0] / 1000, k = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find(k => lo / k <= 5) || 100, bot = -Math.ceil(lo / k) * k, B = frame({ x0: 60, y0: 226, w: 400, h: 160, xmin: -5, xmax: 5, ymin: bot, ymax: 0, xt: range(-5, 5, 1), yt: range(bot, 0, k), fy: y => f(y, k < 1 ? 1 : 0), xlab: 'distance from the center, m', ylab: 'p − p∞, kPa', dx: 44 });
      s += B.svg + B.curve(two(i => q[i] / 1000), 'mach', 1.8, '5 4') + B.curve(two(i => p[i] / 1000), 'exp', 2.8);
      return s + rows(490, 50, 204, [['largest speed', f(vm, 1) + ' m/s', 'accent'], ['Rankine model', f(vr, 1) + ' m/s'], ['center, p − p∞', f(p[0] / 1000, 2) + ' kPa', 'exp'], ['Rankine model', f(q[0] / 1000, 2) + ' kPa'], ['speed at r = 5 m', f(V(5), 1) + ' m/s']], 30) + text([490, 222], 'Sea-level air.', { cls: 'tick' }) + text([490, 246], 'dashed: Rankine vortex', { cls: 'tick' }); } });

  /* ---------- a straight piece of a vortex ---------- */
  add('segment', { w: 704, h: 170, label: 'A straight piece of a vortex with the circulation gamma, a point P at the distance h, and the angles beta 1 and beta 2 at the two ends.', draw() {
    const A = [190, 130], B = [500, 130], P = [330, 34]; let s = arrow(A, B, 'exp', 3.4) + line(A, P, 'mach', 1.6, '5 4') + line(B, P, 'mach', 1.6, '5 4') + line(P, [330, 130], 'ink', 1.6) + dot(P, 'accent', 5) + turn(A, 46, 0, -34, 'ink', 1.4) + turn(B, 60, 180, 209, 'ink', 1.4);
    return s + text([244, 118], 'β₁') + text([420, 118], 'β₂', { at: 'end' }) + text([338, 92], 'h') + text([344, 32], 'P', { c: 'accent' }) + text([516, 135], 'Γ', { c: 'exp' }) + text([530, 48], 'V is normal to the page', { cls: 'tick' }); } });

  /* ---------- two vortices seen by an observer who sinks with them ---------- */
  add('pair', { w: 704, h: 300, label: 'Streamlines around a pair of vortices with opposite circulation, seen by an observer who sinks with them. An oval of air stays with the pair. The other air flows around it from below.', draw() {
    // lengths in b0/2; psi of the pair and of the stream from below with the speed 1/2 (vortices of strength 1 at x = -1 and 1)
    const c = [352, 150], k = 62, P = ([x, y]) => [c[0] + k * x, c[1] - k * y], vel = (x, y) => { const g = (x0, s) => { const dx = x - x0, r2 = dx * dx + y * y; return [-s * y / r2, s * dx / r2]; }, a = g(-1, -1), b = g(1, 1); return [a[0] + b[0], a[1] + b[1] + 0.5]; };
    const go = (p, d, n = 1500, stop) => { let [x, y] = p; const l = [p]; for (let i = 0; i < n; i++) { const v = vel(x, y), m = hypot(...v); if (m < 1e-3) break; const h = d * 0.02 / m, q = vel(x + h / 2 * v[0], y + h / 2 * v[1]), mm = hypot(...q), g = d * 0.02 / mm; x += g * q[0]; y += g * q[1]; if (abs(x) > 5.6 || abs(y) > 2.35) break; l.push([x, y]); if (stop && i > 30 && hypot(x - p[0], y - p[1]) < 0.025) { l.push(p); break; } } return l; };
    let s = ''; const yo = sqrt(3), o = go([0.02, yo - 0.01], -1, 900), i0 = o.findIndex(q => q[1] < -yo + 0.02), side = i0 > 0 ? o.slice(0, i0) : o; s += area([[0, yo], ...side, [0, -yo], ...side.slice().reverse().map(([x, y]) => [-x, y])].map(P), 'soft');
    [0.06, 0.3, 0.7, 1.2, 1.8, 2.6, 3.5, 4.5].forEach(x => { [x, -x].forEach(q => { const l = go([q, -2.34], 1).map(P); s += poly(l, 'stream', 1.5); const m = l[Math.floor(l.length * 0.12)], n = l[Math.floor(l.length * 0.12) + 5]; if (m && n && x > 0.5) s += arrow(m, [m[0] + 14 * (n[0] - m[0]) / hypot(n[0] - m[0], n[1] - m[1]), m[1] + 14 * (n[1] - m[1]) / hypot(n[0] - m[0], n[1] - m[1])], 'stream', 1.6, 10); }); });
    s += poly([[0, yo], ...side, [0, -yo], ...side.slice().reverse().map(([x, y]) => [-x, y]), [0, yo]].map(P), 'accent', 2.4);
    [1.2, 1.45, 1.7].forEach(x => { [1, -1].forEach(q => { s += poly(go([q * x, 0], 1, 1500, true).map(P), 'stream', 1.5); }); });
    s += dot(P([-1, 0]), 'exp', 6) + dot(P([1, 0]), 'comp', 6) + arrow([c[0], 128], [c[0], 184], 'accent', 3) + text([c[0] + 10, 178], 'w', { c: 'accent' }) + line([P([-1, 0])[0], 88], [P([1, 0])[0], 88], 'ink', 1.4) + line([P([-1, 0])[0], 82], [P([-1, 0])[0], 94], 'ink', 1.4) + line([P([1, 0])[0], 82], [P([1, 0])[0], 94], 'ink', 1.4) + text([c[0], 80], 'b₀', { at: 'middle', halo: true });
    return s + text([P([-1, 0])[0], 134], 'Γ', { c: 'exp', at: 'middle', halo: true }) + text([P([1, 0])[0], 134], '−Γ', { c: 'comp', at: 'middle', halo: true }); } });

  /* ---------- live: the Burgers vortex ---------- */
  add('burgers', { w: 704, h: 300, label: 'Speed around a stretched vortex over the radius, for a chosen rate of stretching, with the core radius, the largest speed and the dissipation.',
    specs: [{ k: 'a', label: 'Rate of stretching a', unit: '1/s', min: 1, max: 60, step: 1, v: 10, dec: 0 }, { k: 'nu', label: 'Viscosity ν', unit: 'mm²/s', min: 2, max: 60, step: 1, v: 15, dec: 0 }],
    draw(S) {
      const G = 0.05, rc = sqrt(4 * sm * S.nu * 1e-6 / S.a), { V } = core(G, rc), vm = V(rc), st = vm > 10 ? 5 : vm > 5 ? 2 : vm > 2 ? 1 : 0.5, top = Math.ceil(vm * 1.02 / st) * st, A = frame({ x0: 60, y0: 20, w: 390, h: 226, xmin: 0, xmax: 12, ymin: 0, ymax: top, xt: range(0, 12, 2), yt: range(0, top, st), xlab: 'radius, mm', ylab: 'speed Vθ, m/s', dx: 42 });
      let s = A.svg + A.curve(range(0.1, 12, 0.05).map(r => [r, G / (2 * PI * r / 1000)]), 'mach', 1.8, '5 4') + A.curve(range(0, 12, 0.05).map(r => [r, V(r / 1000)]), 'accent', 2.8) + line([A.X(rc * 1000), 20], [A.X(rc * 1000), 246], 'exp', 1.4, '4 4');
      return s + rows(484, 52, 208, [['core radius', f(rc * 1000, 2) + ' mm', 'exp'], ['largest speed', f(vm, 2) + ' m/s', 'accent'], ['circulation Γ', '0.050 m²/s'], ['dissipation', f(1.2 * S.a * G * G / (8 * PI) * 1000, 2) + ' mW/m']], 30) + text([484, 196], 'dashed: line vortex', { cls: 'tick' }) + text([484, 220], 'Change ν: the dissipation stays.', { cls: 'tick' }); } });
  FIG.vort = { sm, core, pressure, near };
})();
