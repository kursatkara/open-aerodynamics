/* Figures of the section on conical flow and the method of characteristics. Uses fig.js (FIG) and gas.js (GAS). */
(() => {
  const { f, range, line, poly, area, text, dot, arrow, frame, rows, add } = FIG, { PI, sqrt, sin, cos, tan, asin, atan2, abs, min, max, hypot, exp } = Math, mid = { at: 'middle' }, G = 1.4, rad = PI / 180;
  const cone = (M, d) => GAS.coneShock(M, d, G, false, true);
  // direction of the flow from the axis on the ray t of a cone solution
  const dir = (r, t) => { const [a, b] = GAS.coneAt(r, t); return t + atan2(b, a); };
  // a streamline that meets the shock at the distance 1 from the tip: points [distance along the axis, distance from it]
  const stream = r => { let R = 1; const o = [[cos(r.beta), sin(r.beta)]]; for (let k = 1; k < r.path.length; k++) { const [t0, a, b] = r.path[k - 1], [t, c, d] = r.path[k]; if (d > -2e-3) break; R *= exp((t - t0) / 2 * (a / b + c / d)); o.push([R * cos(t), R * sin(t)]); if (R > 60) break; } const e = o[o.length - 1]; for (let l = 0.05; l < 60; l *= 1.05) o.push([e[0] + l * cos(r.cone), e[1] + l * sin(r.cone)]); return o; };

  // ---- characteristics, plane flow, throat half-height 1, uniform sonic flow at a sharp throat corner; n waves in the fan
  const net = (Me, n) => {
    const top = GAS.nu(Me, G) / 2, th = range(1, n, 1).map(i => top * i / n), P = {}, at = (t, v) => { const M = GAS.Mofnu(v, G); return { t, v, M, mu: asin(1 / M) }; };
    // two characteristics given by point and angle
    const meet = (a, p, b, q) => { const s = tan(p), r = tan(q), x = (b.y - a.y + s * a.x - r * b.x) / (s - r); return { x, y: a.y + s * (x - a.x) }; };
    const corner = th.map(t => ({ x: 0, y: 1, ...at(t, t) }));
    // C- number i leaves the corner and crosses the C+ that wave j < i has become after its reflection on the axis
    for (let j = 0; j < n; j++) for (let i = j; i < n; i++) {
      const q = at(th[i] - th[j], th[i] + th[j]), up = i === j ? null : P[(i - 1) + '-' + j], back = j ? P[i + '-' + (j - 1)] : corner[i], down = ((back.t - back.mu) + (q.t - q.mu)) / 2;
      if (i === j) { q.y = 0; q.x = back.x - back.y / tan(down); } else Object.assign(q, meet(back, down, up, ((up.t + up.mu) + (q.t + q.mu)) / 2)); P[i + '-' + j] = q; }
    // the wall cancels every wave that arrives
    const wall = [{ x: 0, y: 1, t: top }]; for (let j = 0; j < n; j++) { const a = wall[j], b = P[(n - 1) + '-' + j], t = b.t; wall.push({ ...meet(a, (a.t + t) / 2, b, b.t + b.mu), t, M: b.M }); }
    return { top, th, P, wall, L: wall[n].x, H: wall[n].y };
  };
  // ---- Busemann inlet: conical compression to one point. Terminal shock angle s from the axis, Mach number M3 of the uniform flow behind it
  const busemann = (M2, b) => { const w = GAS.shockFromBeta(M2, b, G), V = GAS.vOfM(M2, G), s = b - w.theta; let t = s, vr = V * cos(b), vt = -V * sin(b); const path = [[t, vr, vt]]; let r = 1; const pts = [[cos(t), sin(t)]];
    for (let k = 0; k < 20000; k++) { const h = 0.0005, q = GAS.tmStep(t, vr, vt, h, G), side = q[0] * sin(t + h) + q[1] * cos(t + h); r *= exp(h / 2 * (vr / vt + q[0] / q[1])); if (side >= 0) break; t += h; [vr, vt] = q; path.push([t, vr, vt]); pts.push([r * cos(t), r * sin(t)]); }
    const M1 = sqrt(5 * hypot(vr, vt) ** 2 / (1 - hypot(vr, vt) ** 2)); return { M1, M2, M3: w.M2, d: w.theta, s, end: t, path, pts, p0: w.p0r, CR: (pts[pts.length - 1][1] / pts[0][1]) ** 2, p: w.p21 * GAS.pp0(M2, G) / GAS.pp0(M1, G) }; };

  /* ---------- wedge and cone ---------- */
  add('two', { w: 704, h: 236, label: 'A wedge and a cone of the same half-angle, 20 degrees, at Mach 2. The shock on the wedge is much steeper. Behind it the streamlines are straight. Behind the shock on the cone they keep curving toward the surface.', draw() {
    const d = 20 * rad, w = GAS.oblique(2, d, G), c = cone(2, d), C = (r, x) => [r[0] + x[0], r[1] - x[1]]; let q = '';
    const o1 = [92, 200], o2 = [448, 200], L = 236, H = 186;
    const cut = (o, b) => { const x = min(L, H / tan(b)); return [o[0] + x, o[1] - x * tan(b)]; };
    [[o1, w.beta], [o2, c.beta]].forEach(([o, b], i) => { const y1 = L * tan(d); q += area([o, [o[0] + L, o[1] - y1], [o[0] + L, o[1]]], 'soft') + line(o, [o[0] + L, o[1] - y1], 'body', 3) + line([o[0] - 60, o[1]], [o[0] + L, o[1]], 'mach', 1.2, '8 4 2 4') + line(o, cut(o, b), 'comp', 3.6);
      [26, 62, 98].forEach(h => { const x = h / tan(b), a = [o[0] - 60, o[1] - h], p = [o[0] + x, o[1] - h]; q += line(a, p, 'stream', 2); if (!i) q += arrow(p, [o[0] + L, p[1] - (L - x) * tan(d)], 'stream', 2, 9); else { const s = stream(c), k = h / s[0][1], l = s.map(z => [o[0] + k * z[0], o[1] - k * z[1]]).filter(z => z[0] < o[0] + L); q += poly(l, 'stream', 2); const e = l[l.length - 1], g = l[max(0, l.length - 4)]; q += arrow([e[0] - 14, e[1] - 14 * (e[1] - g[1]) / (e[0] - g[0])], e, 'stream', 2, 9); } }); });
    return q + text([o1[0] + 176, 224], 'wedge: shock at ' + f(w.beta / rad, 1) + '°', mid) + text([o2[0] + 146, 224], 'cone: shock at ' + f(c.beta / rad, 1) + '°', mid) + text([o1[0] - 60, 30], 'M = 2', { c: 'stream' }) + text([o2[0] - 60, 30], 'M = 2', { c: 'stream' }); } });

  /* ---------- the velocity on a ray ---------- */
  add('ray', { w: 340, h: 250, label: 'A ray from the tip of a cone at the angle theta from the axis, between the surface and the shock. The velocity on it has a part along the ray and a part normal to it, which points toward the surface.', draw() {
    const o = [24, 214], at = (r, t) => [o[0] + r * cos(t), o[1] - r * sin(t)], d = 18 * rad, b = 46 * rad, t = 35 * rad, p = at(196, t), a = at(196 + 92, t), n = 38, e = [p[0] + n * sin(t), p[1] + n * cos(t)], v = [a[0] + n * sin(t), a[1] + n * cos(t)];
    let q = area([o, at(318, d), [at(318, d)[0], o[1]]], 'soft') + line(o, at(318, d), 'body', 3) + line([4, o[1]], [336, o[1]], 'mach', 1.2, '8 4 2 4') + line(o, at(276, b), 'comp', 3.4) + line(o, at(196, t), 'ink', 1.8) + arrow(p, a, 'exp', 2.6) + arrow(p, e, 'comp', 2.6) + arrow(p, v, 'stream', 3) + dot(p, 'ink', 4);
    q += poly(range(0, 35, 2.5).map(k => at(70, k * rad)), 'ink', 1.4);
    return q + text([a[0] - 6, a[1] - 8], 'vᵣ', { at: 'end', c: 'exp' }) + text([e[0] - 14, e[1] - 6], 'vθ', { c: 'comp', at: 'end', halo: true }) + text([v[0] + 2, v[1] + 18], 'V', { c: 'stream', at: 'middle' }) + text(at(80, 6 * rad), 'θ') + text(at(262, 51 * rad), 'shock', { c: 'comp', at: 'end' }) + text([o[0] + 250, o[1] - 26], 'cone', mid) + text([o[0] + 104, o[1] - 92], 'r', { at: 'end' }); } });

  /* ---------- live: the flow over a cone ---------- */
  add('cone', { w: 704, h: 330, label: 'Computed supersonic flow over a cone: the shock, streamlines that curve toward the surface, and the values behind the shock and on the surface next to those of a wedge with the same angle.',
    specs: [{ k: 'M', label: 'Mach number M∞', unit: '', min: 1.3, max: 6, step: 0.05, v: 2, dec: 2 }, { k: 'd', label: 'Cone half-angle', unit: '°', min: 3, max: 50, step: 1, v: 15, dec: 0 }],
    draw(S) {
      const d = S.d * rad, c = cone(S.M, d), w = GAS.oblique(S.M, d, G), ok = c.type === 'cone', wk = w && w.type === 'shock', o = [92, 292], W = 336, H = 262, deg = v => f(v / rad, 1) + '°'; let q = text([20, 18], `M∞ = ${f(S.M, 2)},  half-angle ${S.d}°`, { cls: 'state' });
      const x1 = min(W, H / tan(d)), end = b => { const x = min(W, H / tan(b)); return [o[0] + x, o[1] - x * tan(b)]; }; q += area([o, end(d), ...(x1 < W ? [[o[0] + W, o[1] - H]] : []), [o[0] + W, o[1]]], 'soft') + line(o, end(d), 'body', 3) + line([20, o[1]], [o[0] + W, o[1]], 'mach', 1.2, '8 4 2 4');
      if (!ok) q += text([o[0] + 20, 70], 'no attached shock at this angle', { c: 'comp' });
      else { q += line(o, end(c.beta), 'comp', 3.6); if (wk) q += line(o, end(w.beta), 'comp', 1.6, '6 5'); const s = stream(c);
        [40, 90, 140, 190].forEach(h => { const k = h / s[0][1], x = o[0] + k * s[0][0]; if (x > o[0] + W) { q += line([20, o[1] - h], [o[0] + W, o[1] - h], 'stream', 2); return; } const l = s.map(z => [o[0] + k * z[0], o[1] - k * z[1]]).filter(z => z[0] <= o[0] + W && z[1] >= o[1] - H); q += line([20, o[1] - h], [x, o[1] - h], 'stream', 2) + poly(l, 'stream', 2); }); }
      const no = '—', cp = p => 2 / (G * S.M * S.M) * (p - 1), v = (y, h, l) => text([466, y], h) + rows(466, y + 28, 226, l, 27);
      return q + v(36, 'Cone', [['Shock angle', ok ? deg(c.beta) : no, 'comp'], ['Mach number behind the shock', ok ? f(c.shock.M2, 3) : no], ['Mach number on the surface', ok ? f(c.Mc, 3) : no], ['Cₚ on the surface', ok ? f(c.cp, 3) : no, 'accent']]) + v(188, 'Wedge (dashed shock)', [['Shock angle', wk ? deg(w.beta) : no, 'comp'], ['Mach number', wk ? f(w.M2, 3) : no], ['Cₚ on the surface', wk ? f(cp(w.p21), 3) : no, 'accent']]) + text([466, 322], `Largest angles: ${deg(c.max.cone)} and ${deg(GAS.thetaMax(S.M, G))}`, { cls: 'axlab' }); } });

  /* ---------- the two families ---------- */
  add('families', { w: 340, h: 250, label: 'A streamline through a point, at the angle theta. The characteristic C plus leaves it at the angle theta plus mu, the characteristic C minus at theta minus mu.', draw() {
    const o = [96, 156], t = 14 * rad, m = 32 * rad, at = (r, a) => [o[0] + r * cos(a), o[1] - r * sin(a)]; let q = line([o[0] - 70, o[1]], [330, o[1]], 'mach', 1.2, '5 5') + arrow(at(-80, t), at(200, t), 'stream', 3) + line(at(-80, t + m), at(172, t + m), 'exp', 2.6) + line(at(-96, t - m), at(210, t - m), 'accent', 2.6) + dot(o, 'ink', 5);
    q += poly(range(0, 14, 2).map(a => at(150, a * rad)), 'ink', 1.4) + poly(range(14, 46, 4).map(a => at(80, a * rad)), 'ink', 1.4) + poly(range(-18, 14, 4).map(a => at(80, a * rad)), 'ink', 1.4);
    return q + text(at(160, 6 * rad), 'θ') + text(at(94, 30 * rad), 'μ') + text(at(94, -5 * rad), 'μ', { halo: true }) + text(at(206, t), 'V', { c: 'stream' }) + text(at(178, t + m), 'C⁺', { c: 'exp' }) + text(at(218, t - m), 'C⁻', { c: 'accent' }); } });

  /* ---------- one new point from two ---------- */
  add('unit', { w: 340, h: 220, label: 'Two known points 1 and 2. The characteristic C minus from point 1 and C plus from point 2 meet in the new point 3.', draw() {
    const a = [60, 48], b = [48, 176], c = [262, 108]; return line(a, c, 'accent', 2.8) + line(b, c, 'exp', 2.8) + dot(a, 'ink', 6) + dot(b, 'ink', 6) + dot(c, 'paper', 7) + dot(c, 'ink', 6, true) + text([a[0] - 12, a[1] - 12], '1', mid) + text([b[0] - 14, b[1] + 18], '2', mid) + text([c[0] + 18, c[1] + 5], '3') + text([168, 62], 'C⁻: θ + ν = K⁻', { c: 'accent' }) + text([160, 166], 'C⁺: θ − ν = K⁺', { c: 'exp' }); } });

  /* ---------- live: the shortest nozzle ---------- */
  add('nozzle', { w: 704, h: 392, label: 'Net of characteristics in the upper half of a nozzle of minimum length. Expansion waves leave the sharp corner of the throat, reflect on the axis and are cancelled by the wall, so the flow leaves uniform and parallel.',
    specs: [{ k: 'M', label: 'Exit Mach number', unit: '', min: 1.3, max: 3.2, step: 0.05, v: 2.2, dec: 2 }, { k: 'n', label: 'Number of waves', unit: '', min: 2, max: 16, step: 1, v: 6, dec: 0 }],
    draw(S) {
      const r = net(S.M, S.n), k = min(640 / r.L, 236 / r.H), X = x => 34 + k * x, Y = y => 274 - k * y, p = q => [X(q.x), Y(q.y)], P = (i, j) => r.P[i + '-' + j], n = S.n; let q = area([...r.wall.map(p), [X(r.L), Y(r.H) - 12], [X(0), Y(r.H) - 12]], 'soft') + line([14, Y(0)], [X(r.L) + 14, Y(0)], 'mach', 1.2, '8 4 2 4') + line([X(0), Y(0)], [X(0), Y(1)], 'ink', 2, '4 3');
      for (let i = 0; i < n; i++) { q += poly([[X(0), Y(1)], ...range(0, i, 1).map(j => p(P(i, j)))], 'accent', 1.6) + poly([...range(i, n - 1, 1).map(m => p(P(m, i))), p(r.wall[i + 1])], 'exp', 1.6); }
      q += poly(r.wall.map(p), 'body', 3.6); if (n <= 8) for (let j = 0; j < n; j++) for (let i = j; i < n; i++) q += dot(p(P(i, j)), 'ink', 2.4);
      const A = GAS.AoAs(S.M, G), z = [['Largest wall angle', f(r.top / rad, 2) + '°', 'accent'], ['Length / half-height of the throat', f(r.L, 2)]], y = [['Exit height / throat height, net', f(r.H, 4), 'accent'], ['Exact area ratio', f(A, 4)]];
      return q + text([X(0) + 8, Y(0) + 18], 'sonic throat', { cls: 'axlab' }) + text([X(r.L), Y(0) + 18], `uniform, Mach ${f(S.M, 2)}`, { cls: 'axlab', at: 'end' }) + rows(20, 344, 306, z, 30) + rows(372, 344, 314, y, 30); } });

  /* ---------- the compression inlet of Busemann ---------- */
  add('busemann', { w: 704, h: 164, label: 'Inlet of Busemann. The stream enters parallel to the axis, is compressed smoothly toward one point on the axis, passes a conical shock there and leaves parallel and uniform.', draw() {
    const r = busemann(2, 40 * rad), p = r.pts, k = 78, o = [548, 132], X = x => o[0] + k * x, Y = y => o[1] - k * y, w = p.map(([x, y]) => [X(x), Y(y)]), e = w[w.length - 1], c = w[0], end = [680, c[1]]; let q = area([e, ...[...w].reverse(), end, [680, 12], [e[0], 12]], 'soft') + poly([...w].reverse(), 'body', 3.4) + line(c, end, 'body', 3.4) + line([20, o[1]], [690, o[1]], 'mach', 1.2, '8 4 2 4') + line(e, o, 'exp', 2, '6 5') + line(o, c, 'comp', 3.6) + dot(o, 'ink', 4);
    [0.35, 0.7].forEach(h => { const l = p.map(([x, y]) => [X(h * x), Y(h * y)]).reverse(); q += line([20, l[0][1]], l[0], 'stream', 2) + poly(l, 'stream', 2) + arrow(l[l.length - 1], [676, l[l.length - 1][1]], 'stream', 2, 9); });
    return q + text([24, Y(0.35 * p[p.length - 1][1]) - 8], `M = ${f(r.M1, 2)}`, { c: 'stream' }) + text([(e[0] + o[0]) / 2, o[1] + 20], 'dashed: first Mach wave', { c: 'exp', at: 'middle' }) + text([o[0], o[1] + 20], 'shock', { c: 'comp', at: 'middle' }) + text([686, o[1] + 20], `M = ${f(r.M3, 2)}`, { c: 'stream', at: 'end' }); } });

  FIG.cm = { cone, dir, stream, net, busemann, cp: (p, M) => 2 / (G * M * M) * (p - 1) };
})();
