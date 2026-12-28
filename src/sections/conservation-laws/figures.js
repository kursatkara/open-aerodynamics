/* Figures of the section on conservation laws. Uses fig.js (FIG). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sin, cos, sqrt, exp, min, max, abs } = Math, mid = { at: 'middle' };
  const sub = ([x, y], i, c) => text([x, y], 'σ', { c }) + text([x + 10, y + 5], i, { c, cls: 'tick' });

  /* ---------- a body in a control volume ---------- */
  add('volume', { w: 704, h: 236, label: 'A control volume around a body. Air enters on the left with uniform speed. On the right the speed is lower in the wake of the body. The missing momentum is the drag D on the body.', draw() {
    let s = `<rect x="120" y="20" width="440" height="176" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="7 5"/>`;
    range(0, 8, 1).forEach(i => { const y = 28 + 20 * i, d = abs(y - 108) / 34, u = 74 * (1 - 0.6 * exp(-d * d)); s += arrow([40, y], [114, y], 'stream', 2) + arrow([566, y], [566 + u, y], 'stream', 2); });
    s += poly(range(20, 196, 4).map(y => { const d = (y - 108) / 34; return [566 + 74 * (1 - 0.6 * exp(-d * d)), y]; }), 'exp', 2.2) + line([640, 20], [640, 196], 'mach', 1.2, '5 4');
    // a blunt body and its wake
    s += area(range(0, 40, 1).map(i => { const t = PI / 2 + PI * i / 40; return [262 + 44 * cos(t), 108 - 30 * sin(t)]; }).concat([[318, 126], [318, 90]]), 'soft', 'body', 2.4);
    s += poly([[318, 90], [380, 84], [470, 78], [556, 72]], 'mach', 1.4, '4 4') + poly([[318, 126], [380, 132], [470, 138], [556, 144]], 'mach', 1.4, '4 4') + text([440, 112], 'wake', { at: 'middle', cls: 'tick' }) + arrow([262, 108], [330, 108], 'accent', 3.4) + text([268, 100], 'D', { c: 'accent' });
    return s + text([77, 220], 'V∞', { c: 'stream', at: 'middle' }) + text([602, 220], 'u(y)', { c: 'exp', at: 'middle' }) + text([340, 220], 'control volume', { at: 'middle', c: 'accent' }); } });

  /* ---------- a duct that narrows: equal volumes in equal times ---------- */
  add('duct', { w: 704, h: 198, label: 'A duct that becomes narrower. A thick, short slab of air enters at section 1 while a thin, long slab leaves at section 2. Both have the same volume. The unit normals point out of the duct at both ends.', draw() {
    // half heights 65 and 26 (areas 5 to 2), lengths of the slabs 40 and 100 (speeds 2 to 5)
    const y0 = 80, a = 65, b = 26, x1 = 190, x2 = 500, h = x => { const t = max(0, min(1, (x - x1 - 50) / 180)); return a + (b - a) * t * t * (3 - 2 * t); }, X = range(0, 62, 1).map(i => x1 + (x2 - x1) * i / 62), up = X.map(x => [x, y0 - h(x)]), lo = X.map(x => [x, y0 + h(x)]);
    let s = area([...up, ...lo.slice().reverse()], 'soft') + area([[x1, y0 - a], [x1 + 40, y0 - a], [x1 + 40, y0 + a], [x1, y0 + a]], 'soft', 'exp', 2) + area([[x2, y0 - b], [x2 + 100, y0 - b], [x2 + 100, y0 + b], [x2, y0 + b]], 'soft', 'exp', 2) + poly(up, 'body', 4) + poly(lo, 'body', 4) + line([x1, y0 - a], [x1, y0 + a], 'accent', 2, '7 5') + line([x2, y0 - b], [x2, y0 + b], 'accent', 2, '7 5');
    s += arrow([x1, y0 + 30], [x1 + 40, y0 + 30], 'exp', 3) + arrow([x2, y0 + 8], [x2 + 100, y0 + 8], 'exp', 3) + arrow([x1, y0 - 30], [x1 - 46, y0 - 30], 'ink', 2) + text([x1 - 52, y0 - 25], 'n', { at: 'end' }) + arrow([x2, y0 - 12], [x2 + 46, y0 - 12], 'ink', 2) + text([x2 + 54, y0 - 7], 'n');
    return s + text([x1 - 10, y0 + 35], 'V₁', { c: 'exp', at: 'end' }) + text([x2 + 110, y0 + 13], 'V₂', { c: 'exp' }) + text([x1, 168], 'section 1, area A₁', { at: 'middle', c: 'accent' }) + text([x2, 168], 'section 2, area A₂', { at: 'middle', c: 'accent' }) + text([x1 + 20, 190], 'length V₁Δt', { at: 'middle', cls: 'tick' }) + text([x2 + 50, 190], 'length V₂Δt', { at: 'middle', cls: 'tick' }); } });

  /* ---------- the boundary layer on a plate ---------- */
  add('plate', { w: 704, h: 208, label: 'Boundary layer on a flat plate. The control volume lies between the plate and a streamline that enters at the height h above the leading edge and ends at the edge of the layer, at the height delta. At the end of the plate the velocity rises from zero at the wall to the freestream value.', draw() {
    const x0 = 160, x1 = 560, y0 = 168, d = x => 110 * sqrt((x - x0) / (x1 - x0)), top = x => 55 + 55 * sqrt((x - x0) / (x1 - x0)), R = range(0, 40, 1).map(i => x0 + (x1 - x0) * i / 40); let s = area([[x0, y0], [x1, y0], ...R.map(x => [x, y0 - top(x)]).reverse()], 'soft');
    s += poly(R.map(x => [x, y0 - top(x)]), 'accent', 2, '7 5') + line([x0, y0], [x0, y0 - 55], 'accent', 2, '7 5') + line([x1, y0], [x1, y0 - 110], 'accent', 2, '7 5') + poly(R.map(x => [x, y0 - d(x)]), 'mach', 1.6, '3 4') + line([x0, y0 + 2], [x1, y0 + 2], 'body', 5);
    range(0, 4, 1).forEach(i => { const y = y0 - 10 - 30 * i; s += arrow([70, y], [146, y], 'stream', 2); }); [12, 34, 56, 78, 100, 118].forEach(y => { const u = min(1, y / 110); s += arrow([x1 + 4, y0 - y], [x1 + 4 + 76 * u, y0 - y], 'exp', 2); }); s += line([x1 + 4, y0], [x1 + 80, y0 - 110], 'exp', 1.6) + line([x1 + 80, y0 - 110], [x1 + 80, y0 - 128], 'exp', 1.6);
    s += arrow([x0 - 8, y0 - 24], [x0 - 8, y0 - 54], 'ink', 1.4, 7) + arrow([x0 - 8, y0 - 30], [x0 - 8, y0 - 1], 'ink', 1.4, 7) + text([x0 + 6, y0 - 24], 'h') + text([x1 - 8, y0 - 60], 'δ', { at: 'end' }) + arrow([x1 - 4, y0 - 60], [x1 - 4, y0 - 109], 'ink', 1.4, 7) + arrow([x1 - 4, y0 - 50], [x1 - 4, y0 - 1], 'ink', 1.4, 7);
    return s + text([108, 24], 'V∞', { c: 'stream', at: 'middle' }) + text([x1 + 60, 24], 'u(y)', { c: 'exp', at: 'middle' }) + text([300, 72], 'streamline', { c: 'accent', at: 'middle', halo: true }) + text([420, 118], 'edge of the layer', { cls: 'tick', at: 'middle', halo: true }) + arrow([330, y0 + 20], [400, y0 + 20], 'accent', 3) + text([410, y0 + 25], 'D′ on the plate', { c: 'accent' }); } });

  /* ---------- a stream tube ---------- */
  add('tube', { w: 340, h: 214, label: 'A short piece of a stream tube that widens slightly and rises. The pressure p acts on its lower end and p plus dp on its upper end. The weight acts down.', draw() {
    const a = 0.42, P = (s, n) => [60 + s * cos(a) + n * sin(a), 150 - s * sin(a) + n * cos(a)]; let s = area([P(20, -20), P(190, -30), P(190, 30), P(20, 20)], 'soft', 'body', 2) + poly([P(-50, 0), P(260, 0)], 'stream', 1.8, '6 4');
    s += arrow(P(-24, 10), P(16, 10), 'comp', 2.6) + arrow(P(234, 12), P(194, 12), 'comp', 2.6) + arrow(P(100, 0), P(150, 0), 'exp', 2.6) + text(P(150, -8), 'V', { c: 'exp', halo: true }) + arrow(P(96, 0), [P(96, 0)[0], P(96, 0)[1] + 60], 'accent', 2.6);
    return s + text([P(96, 0)[0] + 8, P(96, 0)[1] + 60], 'ρgA ds', { c: 'accent' }) + text([14, 190], 'p', { c: 'comp' }) + text([300, 92], 'p + dp', { c: 'comp', at: 'middle' }) + text([P(100, -34)[0], P(100, -34)[1]], 'area A, length ds', { at: 'end' }); } });

  /* ---------- live: the actuator disk ---------- */
  const induced = (V, load, rho = 1.225) => -V / 2 + sqrt(V * V / 4 + load / (2 * rho));
  add('disk', { w: 704, h: 452, label: 'Stream tube through a propeller disk, the speed along its axis, and the pressure along its axis with the jump at the disk.',
    specs: [{ k: 'V', label: 'Speed of flight V∞', unit: 'm/s', min: 0, max: 80, step: 1, v: 30, dec: 0 }, { k: 'q', label: 'Disk loading T/A', unit: 'N/m²', min: 50, max: 1500, step: 10, v: 640, dec: 0 }],
    draw(S) {
      const rho = 1.225, v = induced(S.V, S.q), u = x => S.V + v * (1 + x / sqrt(1 + x * x)), X = x => 250 + 66 * x, R = 40, r = x => R * sqrt((S.V + v) / max(1e-6, u(x))), xs = range(-3, 3, 0.1), tube = xs.map(x => [x, min(64, r(x))]); let s = area([...tube.map(([x, y]) => [X(x), 72 - y]), ...tube.slice().reverse().map(([x, y]) => [X(x), 72 + y])], 'soft');
      s += poly(tube.map(([x, y]) => [X(x), 72 - y]), 'stream', 2) + poly(tube.map(([x, y]) => [X(x), 72 + y]), 'stream', 2) + line([X(0), 72 - R], [X(0), 72 + R], 'accent', 5) + arrow([X(-2.6), 72], [X(-2.6) + 12 + 34 * S.V / (S.V + 2 * v), 72], 'stream', 2.4) + arrow([X(2), 72], [X(2) + 46, 72], 'stream', 2.4) + arrow([X(0) - 6, 72], [X(0) - 50, 72], 'accent', 3.2) + text([X(0) - 40, 62], 'T', { c: 'accent', at: 'middle' });
      const top = S.V + 2 * v, st = top > 80 ? 40 : top > 30 ? 20 : 5, A = frame({ x0: 52, y0: 154, w: 396, h: 104, xmin: -3, xmax: 3, ymin: 0, ymax: Math.ceil(top / st) * st, xt: range(-3, 3, 1), yt: range(0, Math.ceil(top / st) * st, st), ylab: 'speed, m/s', dx: 38 }); s += A.svg + A.curve(xs.map(x => [x, u(x)]), 'exp', 2.8) + line([A.X(0), 154], [A.X(0), 258], 'accent', 1.4, '5 4');
      const p = x => 0.5 * rho * (S.V ** 2 - u(x) ** 2) + (x > 0 ? S.q : 0), lo = p(-1e-9), hi = p(1e-9), k = [100, 200, 500, 1000].find(k => (hi - lo) / k < 5) || 500, ya = Math.floor(lo / k) * k, yb = Math.ceil(hi / k) * k, B = frame({ x0: 52, y0: 296, w: 396, h: 104, xmin: -3, xmax: 3, ymin: ya, ymax: yb, xt: range(-3, 3, 1), yt: range(ya, yb, k), fy: y => f(y, 0), xlab: 'distance from the disk, in radii', ylab: 'p − p∞, Pa', dx: 42 });
      s += B.svg + B.curve(range(-3, 0, 0.1).map(x => [x, p(min(x, -1e-9))]), 'comp', 2.8) + B.curve(range(0, 3, 0.1).map(x => [x, p(max(x, 1e-9))]), 'comp', 2.8) + line([B.X(0), B.Y(lo)], [B.X(0), B.Y(hi)], 'accent', 3);
      return s + rows(476, 172, 214, [['induced velocity v', f(v, 1) + ' m/s', 'exp'], ['speed at the disk', f(S.V + v, 1) + ' m/s'], ['speed far behind', f(S.V + 2 * v, 1) + ' m/s'], ['ahead of the disk, p − p∞', f(lo, 0) + ' Pa', 'comp'], ['behind the disk, p − p∞', f(hi, 0) + ' Pa', 'comp'], ['radius far behind / R', f(sqrt((S.V + v) / (S.V + 2 * v)), 2)], ['power per thrust', f(S.V + v, 1) + ' W/N'], ['ideal efficiency η', f(S.V / (S.V + v), 2), 'accent']], 27) + text([476, 398], 'Sea-level air.', { cls: 'tick' }); } });

  /* ---------- stresses on an element ---------- */
  add('stress', { w: 340, h: 214, label: 'A small square element of fluid with the normal stresses sigma xx and sigma yy on its faces and the shear stresses sigma xy along them.', draw() {
    const a = [110, 60], b = [230, 160], cx = 170, cy = 110; let s = area([a, [b[0], a[1]], b, [a[0], b[1]]], 'soft', 'body', 2.2);
    s += arrow([b[0], cy], [b[0] + 50, cy], 'comp', 2.6) + arrow([a[0], cy], [a[0] - 50, cy], 'comp', 2.6) + arrow([cx, a[1]], [cx, a[1] - 46], 'comp', 2.6) + arrow([cx, b[1]], [cx, b[1] + 46], 'comp', 2.6);
    s += arrow([b[0] + 8, b[1] - 8], [b[0] + 8, a[1] + 8], 'exp', 2.4) + arrow([a[0] - 8, a[1] + 8], [a[0] - 8, b[1] - 8], 'exp', 2.4) + arrow([a[0] + 8, a[1] - 8], [b[0] - 8, a[1] - 8], 'exp', 2.4) + arrow([b[0] - 8, b[1] + 8], [a[0] + 8, b[1] + 8], 'exp', 2.4);
    return s + sub([290, 106], 'xx', 'comp') + sub([180, 26], 'yy', 'comp') + sub([246, 70], 'xy', 'exp') + text([cx, cy + 5], 'dx dy', mid); } });

  /* ---------- the forces along x on a small box ---------- */
  add('element', { w: 340, h: 214, label: 'A small box of air of the size dx by dy. The pressure p pushes on its left face, p plus a small change on its right face. The shear stress tau acts backward on its lower face and, a little larger, forward on its upper face.', draw() {
    const a = [115, 62], b = [225, 152], cx = 170, cy = 107; let s = area([a, [b[0], a[1]], b, [a[0], b[1]]], 'soft', 'body', 2.2);
    s += arrow([a[0] - 56, cy], [a[0] - 3, cy], 'comp', 2.8) + arrow([b[0] + 44, cy], [b[0] + 3, cy], 'comp', 2.8) + arrow([a[0] + 10, a[1] - 9], [b[0] + 6, a[1] - 9], 'exp', 2.8) + arrow([b[0] - 16, b[1] + 9], [a[0] + 12, b[1] + 9], 'exp', 2.8);
    s += text([a[0] - 56, cy - 12], 'p', { c: 'comp' }) + text([b[0] + 12, cy - 12], 'p + (∂p/∂x) dx', { c: 'comp', cls: 'tick' }) + text([cx, a[1] - 24], 'τ + (∂τ/∂y) dy', { c: 'exp', at: 'middle', cls: 'tick' }) + text([cx, b[1] + 32], 'τ', { c: 'exp', at: 'middle' });
    return s + text([cx, b[1] - 8], 'dx', mid) + text([a[0] + 8, cy + 5], 'dy') + arrow([20, 200], [64, 200], 'ink', 1.6, 7) + text([70, 204], 'x') + arrow([20, 200], [20, 160], 'ink', 1.6, 7) + text([26, 166], 'y'); } });

  /* ---------- live: flow between two walls ---------- */
  add('channel', { w: 704, h: 282, label: 'Velocity profile between a fixed lower wall and a moving upper wall for a chosen pressure gradient, with the shear stress on both walls and the flow rate.',
    specs: [{ k: 'P', label: 'Pressure gradient P (P > 0 helps)', unit: '', min: -4, max: 4, step: 0.1, v: -2, dec: 1 }],
    draw(S) {
      const G = frame({ x0: 60, y0: 26, w: 390, h: 200, xmin: -1, xmax: 2, ymin: 0, ymax: 1, xt: [-1, -0.5, 0, 0.5, 1, 1.5, 2], yt: [0, 0.25, 0.5, 0.75, 1], xlab: 'u/U', ylab: 'y/h', dx: 38 }), u = y => y + S.P * y * (1 - y); let s = G.svg + line([G.X(-1), G.Y(0) + 2], [G.X(2), G.Y(0) + 2], 'body', 5) + line([G.X(-1), G.Y(1) - 2], [G.X(2), G.Y(1) - 2], 'body', 5) + arrow([G.X(0), 14], [G.X(1), 14], 'body', 2.4) + text([G.X(1) + 8, 18], 'U');
      range(0.1, 0.9, 0.1).forEach(y => { s += arrow([G.X(0), G.Y(y)], [G.X(u(y)), G.Y(y)], u(y) < 0 ? 'comp' : 'exp', 2); }); s += line([G.X(0), G.Y(0)], [G.X(0), G.Y(1)], 'mach', 1.4) + line([G.X(0), G.Y(0)], [G.X(1), G.Y(1)], 'mach', 1.4, '5 4') + G.curve(range(0, 1, 0.02).map(y => [u(y), y]).map(q => q), 'accent', 2.8);
      return s + rows(484, 56, 206, [['τ₀ h/(μU), lower wall', f(1 + S.P, 1), 1 + S.P < 0 ? 'comp' : 'accent'], ['τₕ h/(μU), upper wall', f(1 - S.P, 1)], ['flow rate Q/(Uh)', f(0.5 + S.P / 6, 3)]], 30) + text([484, 172], S.P < -1.0001 ? 'Backflow at the lower wall' : S.P < -0.9999 ? 'No friction at the lower wall' : S.P > 1.0001 ? 'The fluid pulls the upper wall along' : 'All of the fluid moves forward', { c: S.P < -1.0001 ? 'comp' : 'accent' }) + text([484, 196], 'dashed: no pressure gradient', { cls: 'tick' }); } });
  FIG.disk = { induced };
})();
