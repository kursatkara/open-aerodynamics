/* Figures of the section on supersonic airfoils. Uses fig.js (FIG) and gas.js (GAS). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sqrt, sin, cos, tan, abs, max, min, hypot, log } = Math, mid = { at: 'middle' }, G = 1.4, rad = PI / 180, SUB = '₁₂₃₄';
  const beta = M => sqrt(M * M - 1);
  // shock-expansion theory of a diamond with the half-angle e (e = 0: flat plate) at the angle of attack a; faces 1, 2 above, 3, 4 below
  const diamond = (M, a, e) => {
    const ok = w => w && w.type !== 'detached' && w.type !== 'vacuum' && w.type !== 'sonic', th = [e - a, -2 * e, e + a, -2 * e], w = [], F = [];
    for (const i of [0, 1, 2, 3]) { const up = i % 2 ? F[i - 1] : { M, p: 1 }, x = GAS.turn(up.M, th[i], G); if (!ok(x) || !(x.M2 > 1)) return null; w.push(x); F.push({ M: x.M2, p: up.p * x.p21 }); }
    const cp = F.map(q => (q.p - 1) / (0.7 * M * M)), cn = (cp[2] + cp[3] - cp[0] - cp[1]) / 2, ca = tan(e) * (cp[0] - cp[1] + cp[2] - cp[3]) / 2, z = tan(e) / 4;
    // each face carries its force at its middle: moment about the nose, nose up positive
    let m = 0; [[0.25, 1, -1, 1], [0.75, 1, -1, -1], [0.25, -1, 1, 1], [0.75, -1, 1, -1]].forEach(([x, side, n, s], i) => { m += side * z * s * tan(e) * cp[i] / 2 - x * n * cp[i] / 2; });
    return { w, F, cp, cn, ca, th, cl: cn * cos(a) - ca * sin(a), cd: cn * sin(a) + ca * cos(a), xcp: abs(cn) > 1e-9 ? -m / cn : null };
  };
  const linear = (M, a, e) => { const B = beta(M), t = tan(e); return { cp: [2 * (t - a) / B, -2 * (t + a) / B, 2 * (t + a) / B, 2 * (a - t) / B], cl: 4 * a / B, cd: 4 * (a * a + t * t) / B }; };
  // one wave from the point p: k = 1 above, -1 below; dir = direction of the flow ahead, measured away from the airfoil
  const wave = (p, k, w, dir, L) => { const ray = (q, c, s) => line(p, [p[0] + L * cos(q), p[1] - k * L * sin(q)], c, s); if (w.type === 'shock') return ray(dir + w.beta, 'comp', 3.4); if (w.type === 'exp') return [0, 0.5, 1].map(t => ray((dir + w.mu1) * (1 - t) + (dir + w.theta + w.mu2) * t, 'exp', 1.8)).join(''); return ''; };

  /* ---------- the flat plate ---------- */
  add('plate', { w: 704, h: 214, label: 'A flat plate at an angle of attack in a supersonic stream. An expansion fan above the nose and a shock below it; at the trailing edge a shock above and a fan below. The pressure is low above and high below, and the force is normal to the plate, so it leans backward.', draw() {
    const a = 8 * rad, r = diamond(2, a, 0), C = 260, n = [200, 78], t = [n[0] + C * cos(a), n[1] + C * sin(a)], s = GAS.slip(r.F[0].M, r.F[0].p, -a, r.F[2].M, r.F[2].p, -a, G), m = [(n[0] + t[0]) / 2, (n[1] + t[1]) / 2], L = 150;
    let q = [40, 78, 116].map(y => arrow([20, y], [92, y], 'stream', 2.4)).join('') + text([20, 26], 'M > 1', { c: 'stream' });
    q += wave(n, 1, r.w[0], 0, 74) + wave(n, -1, r.w[2], 0, L) + wave(t, 1, s.wU, -a, 92) + wave(t, -1, s.wL, a, 80) + line(n, t, 'body', 5);
    q += text([m[0] + 26, m[1] - 30], 'low pressure', { c: 'exp', at: 'middle', halo: true }) + text([m[0] + 10, m[1] + 52], 'high pressure', { c: 'comp', at: 'middle', halo: true });
    const O = [612, 150], N = 104; q += arrow(O, [O[0] + N * sin(a), O[1] - N * cos(a)], 'accent', 4) + arrow(O, [O[0], O[1] - N * cos(a)], 'ink', 2) + arrow([O[0], O[1] - N * cos(a)], [O[0] + N * sin(a) + 2, O[1] - N * cos(a)], 'ink', 2, 7) + line([O[0] - 60 * cos(a), O[1] - 60 * sin(a)], [O[0] + 60 * cos(a), O[1] + 60 * sin(a)], 'body', 5);
    return q + text([O[0] - 10, O[1] - 60], 'lift', { at: 'end' }) + text([O[0] + 24, O[1] - N * cos(a) + 4], 'wave drag') + text([O[0], O[1] + 44], 'force normal to the plate', { cls: 'axlab', at: 'middle' }); } });

  /* ---------- lift-curve slope below and above Mach 1 ---------- */
  add('slope', { w: 340, h: 268, label: 'Lift-curve slope of a thin airfoil against Mach number. Below Mach 1 it rises from 2 pi, above Mach 1 it falls. Both linear results grow without limit at Mach 1, where they do not hold.', draw() {
    const P = frame({ x0: 40, y0: 12, w: 290, h: 210, xmin: 0, xmax: 3, ymin: 0, ymax: 12, xt: range(0, 3, 0.5), yt: range(0, 12, 2), fx: v => f(v, 1), xlab: 'M∞', ylab: 'dcₗ/dα, per radian', dx: 28 });
    return `<rect x="${f(P.X(0.8), 1)}" y="12" width="${f(P.X(1.25) - P.X(0.8), 1)}" height="210" style="fill:var(--soft);stroke:none"/>` + P.svg + P.curve(range(0, 0.8, 0.02).map(m => [m, 2 * PI / sqrt(1 - m * m)]), 'exp', 2.8) + P.curve(range(1.25, 3, 0.02).map(m => [m, 4 / beta(m)]), 'accent', 2.8) + text([P.X(0.06), P.Y(5.2)], '2π/√(1 − M²)', { cls: 'axlab', c: 'exp', halo: true }) + text([P.X(1.75), P.Y(3.9)], '4/√(M² − 1)', { cls: 'axlab', c: 'accent', halo: true }) + text([P.X(1.025), P.Y(11)], 'transonic', { cls: 'axlab', at: 'middle' }) + text([P.X(1.025), P.Y(1)], 'fails', { cls: 'axlab', at: 'middle' }); } });

  /* ---------- shapes of the same thickness ---------- */
  const SHAPES = [['diamond', 4, x => 1 - abs(2 * x - 1)], ['two arcs (biconvex)', 16 / 3, x => 4 * x * (1 - x)], ['flat middle third', 6, x => min(1, 3 * x, 3 * (1 - x))], ['round nose', null, x => (x < 0.3 ? sqrt(max(0, 1 - ((0.3 - x) / 0.3) ** 2)) : 1 - ((x - 0.3) / 0.7) ** 2)]];
  add('shapes', { w: 704, h: 120, label: 'Four symmetric sections with the same thickness. The drag factor K is 4 for the diamond, 5.33 for the biconvex section and 6 for the section with a flat middle third. Linear theory does not hold for a round nose.', draw() {
    return SHAPES.map(([n, k, y], i) => { const x0 = 16 + i * 176, xs = range(0, 1, 1 / 60), up = xs.map(x => [x0 + 144 * x, 38 - 13 * y(x)]), lo = xs.map(x => [x0 + 144 * x, 38 + 13 * y(x)]); return area([...up, ...lo.reverse()], 'soft', 'body', 2.2) + text([x0 + 72, 82], n, { cls: 'axlab', at: 'middle' }) + text([x0 + 72, 106], k ? 'K = ' + f(k, k % 1 ? 2 : 0) : 'detached shock', { at: 'middle', c: k === 4 ? 'accent' : k ? '' : 'comp' }); }).join(''); } });

  /* ---------- live: a diamond in shock-expansion theory ---------- */
  add('airfoil', { w: 704, h: 392, label: 'A diamond airfoil with its shocks and expansion fans, the pressure coefficient along the chord, and a table of lift and wave drag, from shock-expansion theory and from linear theory. Both sets agree for thin airfoils at small angles.',
    specs: [{ k: 'm', label: 'Mach number M∞', unit: '', min: 1.5, max: 4, step: 0.1, v: 2.4, dec: 1 }, { k: 'a', label: 'Angle of attack α', unit: '°', min: 0, max: 12, step: 0.5, v: 3, dec: 1 }, { k: 'e', label: 'Half-angle ε', unit: '°', min: 0, max: 12, step: 0.5, v: 4, dec: 1 }],
    draw(S) {
      const a = S.a * rad, e = S.e * rad, r = diamond(S.m, a, e), l = linear(S.m, a, e), C = 210, O = [220, 108], at = (x, h) => [O[0] + C * (x * cos(a) + h * sin(a)), O[1] + C * (x * sin(a) - h * cos(a))], z = tan(e) / 2, n = at(-0.5, 0), u = at(0, z), b = at(0, -z), t = at(0.5, 0);
      let q = text([20, 18], `M∞ = ${f(S.m, 1)},  α = ${f(S.a, 1)}°,  ε = ${f(S.e, 1)}°`, { cls: 'state' }) + arrow([20, 108], [74, 108], 'stream', 2.4);
      const body = S.e ? area([n, u, t, b], 'soft', 'body', 2.6) : line(n, t, 'body', 5);
      if (!r) return q + body + text([220, 190], 'The turn is too large: the shock is detached, or the flow', { at: 'middle', c: 'comp' }) + text([220, 212], 'behind it is subsonic. The theory does not hold.', { at: 'middle', c: 'comp' }) + rows(470, 44, 222, [['Lift, linear theory', f(l.cl, 4)], ['Wave drag, linear theory', f(l.cd, 4)]], 34);
      const s = GAS.slip(r.F[1].M, r.F[1].p, -e - a, r.F[3].M, r.F[3].p, e - a, G), L = 74; q += wave(n, 1, r.w[0], 0, L) + wave(n, -1, r.w[2], 0, L) + wave(u, 1, r.w[1], e - a, L) + wave(b, -1, r.w[3], e + a, L) + (s ? wave(t, 1, s.wU, -e - a, L) + wave(t, -1, s.wL, a - e, L) : '') + body;
      const all = [...r.cp, ...l.cp], hi = max(0.05, ...all), lo = min(-0.05, ...all), st = [0.05, 0.1, 0.2, 0.5].find(v => (hi - lo) / v < 6) || 0.5, P = frame({ x0: 60, y0: 214, w: 360, h: 136, xmin: 0, xmax: 1, ymin: -hi * 1.1, ymax: -lo * 1.1, xt: [0, 0.5, 1], yt: range(-hi * 1.1, -lo * 1.1, st), fx: v => f(v, 1), fy: v => f(-v, 2), xlab: 'x/c', ylab: 'Cₚ', dx: 46 }), step = c => [[0, -c[0]], [0.5, -c[0]], [0.5, -c[1]], [1, -c[1]]];
      q += P.svg + P.curve(step(l.cp), 'exp', 1.4, '5 4') + P.curve(step(l.cp.slice(2)), 'comp', 1.4, '5 4') + P.curve(step(r.cp), 'exp', 2.8) + P.curve(step(r.cp.slice(2)), 'comp', 2.8);
      return q + rows(470, 36, 222, [['Lift coefficient', f(r.cl, 4), 'accent'], ['Linear theory', f(l.cl, 4)], ['Wave drag coefficient', f(r.cd, 4), 'accent'], ['Linear theory', f(l.cd, 4)], ['Lift to drag', r.cd > 1e-9 ? f(r.cl / r.cd, 1) : '—'], ['Center of pressure x/c', r.xcp == null ? '—' : f(r.xcp, 3)]], 30) + r.cp.map((c, i) => text([470, 236 + 30 * i], `${['Upper front', 'Upper rear', 'Lower front', 'Lower rear'][i]} Cₚ${SUB[i]}`, { cls: 'rowq' }) + text([692, 236 + 30 * i], f(c, 3), { cls: 'rowa', at: 'end', c: i < 2 ? 'exp' : 'comp' })).join('') + text([470, 356], 'dashed: linear theory', { cls: 'axlab' }); } });

  /* ---------- where the lift acts ---------- */
  add('load', { w: 340, h: 268, label: 'Load along the chord of a flat plate. In subsonic flow it is concentrated at the nose, and its center is at the quarter chord. In supersonic flow it is constant, and its center is at half chord.', draw() {
    const P = frame({ x0: 40, y0: 12, w: 282, h: 210, xmin: 0, xmax: 1, ymin: 0, ymax: 4, xt: range(0, 1, 0.25), yt: range(0, 4, 1), fx: v => f(v, 2), xlab: 'x/c', ylab: 'load / mean load', dx: 26 });
    return P.svg + P.curve(range(0.005, 1, 0.005).map(x => [x, 2 / PI * sqrt((1 - x) / x)]), 'exp', 2.8) + P.curve([[0, 1], [1, 1]], 'accent', 2.8) + arrow([P.X(0.25), P.Y(3)], [P.X(0.25), P.Y(1.35)], 'exp', 3) + arrow([P.X(0.5), P.Y(3)], [P.X(0.5), P.Y(1.1)], 'accent', 3) + text([P.X(0.25), P.Y(3.15)], 'M < 1', { cls: 'axlab', c: 'exp', at: 'middle', halo: true }) + text([P.X(0.5), P.Y(3.15)], 'M > 1', { cls: 'axlab', c: 'accent', at: 'middle', halo: true }); } });

  /* ---------- wings in the Mach cone ---------- */
  add('planform', { w: 704, h: 236, label: 'Three wings seen from above. A rectangular wing: only the parts inside the Mach cones of the tips lose lift. A swept wing whose leading edge lies behind the Mach cone of its nose: a subsonic leading edge. A less swept wing whose leading edge lies ahead of the Mach cone: a supersonic leading edge.', draw() {
    let q = arrow([10, 40], [10, 104], 'stream', 2.4) + text([18, 60], 'M∞', { c: 'stream', cls: 'axlab' }); const mu = 33.75 * rad;
    { const x0 = 58, x1 = 218, y = 60, c = 74, d = c * tan(mu); q += area([[x0, y], [x1, y], [x1, y + c], [x0, y + c]], 'soft', 'body', 2.4) + area([[x0, y], [x0 + d, y + c], [x0, y + c]], 'line') + area([[x1, y], [x1 - d, y + c], [x1, y + c]], 'line') + line([x0, y], [x0 + d * 1.35, y + c * 1.35], 'mach', 2, '6 4') + line([x1, y], [x1 - d * 1.35, y + c * 1.35], 'mach', 2, '6 4') + text([138, 192], 'tips lose lift', mid) + text([138, 214], 'only inside the Mach cones', { cls: 'axlab', at: 'middle' }); }
    const swept = (cx, L, t1, t2, c) => { const h = 70, y = 34, d = h * tan(L * rad), w = 58; return area([[cx, y], [cx + h, y + d], [cx + h, y + d + 16], [cx, y + w + 40], [cx - h, y + d + 16], [cx - h, y + d]], 'soft', 'body', 2.4) + [1, -1].map(k => line([cx, y], [cx + k * 150 * sin(mu), y + 150 * cos(mu)], 'mach', 2, '6 4')).join('') + text([cx, 214], t2, { cls: 'axlab', at: 'middle' }) + text([cx, 192], t1, { at: 'middle', c }); };
    return q + swept(382, 60, 'subsonic leading edge', 'edge behind the Mach cone', 'exp') + swept(598, 40, 'supersonic leading edge', 'edge ahead of the Mach cone', 'comp'); } });

  /* ---------- second order: the center of pressure ---------- */
  const C12 = M => { const s = M * M - 1; return [2 / sqrt(s), ((M * M - 2) ** 2 + G * M ** 4) / (2 * s * s)]; };
  add('second', { w: 340, h: 268, label: 'Center of pressure of a diamond at Mach 2 and a small angle of attack against its thickness. Linear theory gives one half for every thickness. Second-order theory and shock-expansion theory move it forward, to about 0.43 at 12 percent.', draw() {
    const M = 2, [a, b] = C12(M), P = frame({ x0: 46, y0: 12, w: 276, h: 210, xmin: 0, xmax: 0.12, ymin: 0.4, ymax: 0.52, xt: range(0, 0.12, 0.02), yt: range(0.4, 0.52, 0.02), fx: v => f(v, 2), fy: v => f(v, 2), xlab: 'thickness t/c', ylab: 'center of pressure x/c', dx: 34 }), ts = range(0, 0.12, 0.004);
    return P.svg + line([P.X(0), P.Y(0.5)], [P.X(0.12), P.Y(0.5)], 'mach', 2, '6 4') + P.curve(ts.map(t => [t, 0.5 - b / a * t / 2]), 'exp', 2.4, '6 4') + P.curve(ts.map(t => [t, diamond(M, 0.5 * rad, Math.atan(t)).xcp]), 'accent', 2.8) + text([P.X(0.118), P.Y(0.505)], 'linear', { cls: 'axlab', at: 'end', halo: true }) + text([P.X(0.066), P.Y(0.472)], 'second order', { cls: 'axlab', c: 'exp', halo: true }) + text([P.X(0.052), P.Y(0.442)], 'shock-expansion', { cls: 'axlab', c: 'accent', at: 'end', halo: true }); } });

  /* ---------- the area rule ---------- */
  // slender body: S'(x) = l sum a_n sin(n t), x = l (1 - cos t)/2, D/q = pi l^2/4 sum n a_n^2 (here l = 1)
  const drag = (dS, N = 300, K = 2400) => { let D = 0; const v = range(0, K - 1, 1).map(i => { const t = PI * (i + 0.5) / K; return [t, dS((1 - cos(t)) / 2)]; }); for (let n = 1; n <= N; n++) { let a = 0; for (const [t, g] of v) a += g * sin(n * t); a *= 2 / K; D += n * a * a; } return PI / 4 * D; };
  // Sears-Haack body of unit volume, and a wing of unit volume from x = 0.4 to 0.75
  const haack = x => 128 / (3 * PI) * (x * (1 - x)) ** 1.5, dHaack = x => 64 / PI * sqrt(max(0, x * (1 - x))) * (1 - 2 * x), A0 = 0.4, W = 0.35, wing = x => { const s = (x - A0) / W; return s > 0 && s < 1 ? 30 * (s * (1 - s)) ** 2 / W : 0; }, dWing = x => { const s = (x - A0) / W; return s > 0 && s < 1 ? 60 * s * (1 - s) * (1 - 2 * s) / W / W : 0; };
  add('areas', { w: 704, h: 246, label: 'Left: cross-section area along an airplane. The wing added to the best body makes a bump. A narrower fuselage at the wing gives a smooth total area again. Right: the outlines of the two fuselages, the second with a waist.', draw() {
    const v = 1 / 6, tot = x => (1 + v) * haack(x), xs = range(0, 1, 0.01), P = frame({ x0: 44, y0: 14, w: 330, h: 176, xmin: 0, xmax: 1, ymin: 0, ymax: 2.6, xt: range(0, 1, 0.25), yt: range(0, 2.5, 0.5), fx: v => f(v, 2), fy: v => f(v, 1), xlab: 'x/l', ylab: 'S l/V', dx: 32 });
    let q = P.svg + P.curve(xs.map(x => [x, haack(x) + v * wing(x)]), 'comp', 2.8) + P.curve(xs.map(x => [x, tot(x)]), 'accent', 2.8) + P.curve(xs.map(x => [x, haack(x)]), 'mach', 1.6, '6 4') + text([P.X(0.72), P.Y(2.36)], 'body + wing', { cls: 'axlab', c: 'comp', halo: true }) + text([P.X(0.03), P.Y(1.9)], 'with the area rule', { cls: 'axlab', c: 'accent', halo: true }) + text([P.X(0.5), P.Y(0.9)], 'body alone', { cls: 'axlab', at: 'middle', halo: true });
    const plane = (y, S, t, c) => { const X = x => 420 + 268 * x, R = x => 17 * sqrt(max(0, S(x))), w = [[A0, 6], [0.62, 50], [0.75, 50], [0.7, 6]]; return [1, -1].map(k => area(w.map(([x, h]) => [X(x), y + k * h]), 'line', 'muted', 1.4)).join('') + area([...xs.map(x => [X(x), y - R(x)]), ...xs.slice().reverse().map(x => [X(x), y + R(x)])], 'soft', c, 2.4) + text([X(0), y - 34], t, { cls: 'axlab', c }); };
    return q + plane(62, haack, 'bump in the area', 'comp') + plane(184, x => tot(x) - v * wing(x), 'waist', 'accent'); } });

  FIG.sa = { diamond, linear, C12, drag, haack, dHaack, wing, dWing, beta };
})();
